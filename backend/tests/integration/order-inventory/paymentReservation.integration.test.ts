import crypto from "crypto";
import mongoose from "mongoose";
import request from "supertest";

import app from "../../../src/app";
import { Order } from "../../../src/models/Order";
import { Product } from "../../../src/models/Product";
import { InventoryReservation } from "../../../src/models/InventoryReservation";
import { PaymentIntent } from "../../../src/domains/payments/models/PaymentIntent";
import { inventoryReservationService } from "../../../src/domains/orders/services/inventoryReservationService";
import { runStuckPaymentScanOnce } from "../../../src/domains/payments/services/stuckPaymentScanner";
import { assertIsolatedMongoConnection } from "../../helpers/isolatedMongoReplSet";

type ReservedOrder = {
  product: any;
  order: any;
  gatewayOrderId: string;
  quantity: number;
};

const previousWebhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;

beforeAll(() => {
  process.env.RAZORPAY_WEBHOOK_SECRET = "phase2-inventory-test-secret";
});

afterAll(() => {
  if (previousWebhookSecret === undefined) delete process.env.RAZORPAY_WEBHOOK_SECRET;
  else process.env.RAZORPAY_WEBHOOK_SECRET = previousWebhookSecret;
});

async function createReservedOrder(suffix: string, quantity = 2): Promise<ReservedOrder> {
  const user = await (global as any).createTestUser({
    email: `inventory-payment-${suffix}@example.test`,
  });
  const product = await (global as any).createTestProduct({
    name: `Inventory payment ${suffix}`,
    price: 100,
    stock: 8,
    reservedStock: 0,
  });
  const order = await (global as any).createTestOrder(user, product, {
    items: [{ productId: product._id, name: product.name, price: 100, qty: quantity }],
    itemsTotal: 100 * quantity,
    grandTotal: 100 * quantity,
    totalAmount: 100 * quantity,
    paymentStatus: "PENDING",
    orderStatus: "PENDING_PAYMENT",
  });
  const gatewayOrderId = `order_phase2_${suffix}`;

  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      await inventoryReservationService.reserveForOrder({
        session,
        orderId: order._id,
        ttlMs: 15 * 60_000,
        items: [{ productId: product._id, qty: quantity }],
      });
    });
  } finally {
    await session.endSession();
  }

  await PaymentIntent.create({
    orderId: order._id,
    attemptNo: 1,
    idempotencyKey: `phase2-${suffix}`,
    gateway: "RAZORPAY",
    amount: 100 * quantity,
    currency: "INR",
    status: "GATEWAY_ORDER_CREATED",
    expiresAt: new Date(Date.now() + 15 * 60_000),
    gatewayOrderId,
    checkoutPayload: { razorpayOrderId: gatewayOrderId, amount: 10_000 * quantity, currency: "INR" },
    isLocked: false,
  });

  const reservedProduct = await Product.findById(product._id).select("stock reservedStock").lean();
  expect(Number((reservedProduct as any)?.reservedStock)).toBe(quantity);

  return { product, order, gatewayOrderId, quantity };
}

function signedWebhook(event: "payment.captured" | "payment.failed", gatewayOrderId: string, suffix: string, amount: number) {
  const payload = {
    event,
    payload: {
      payment: {
        entity: {
          id: `pay_phase2_${suffix}`,
          order_id: gatewayOrderId,
          amount: amount * 100,
          currency: "INR",
          created_at: Math.floor(Date.now() / 1000),
        },
      },
    },
  };
  const body = JSON.stringify(payload);
  const signature = crypto
    .createHmac("sha256", String(process.env.RAZORPAY_WEBHOOK_SECRET))
    .update(Buffer.from(body))
    .digest("hex");
  return { body, signature };
}

async function postWebhook(event: "payment.captured" | "payment.failed", order: ReservedOrder, suffix: string) {
  const { body, signature } = signedWebhook(
    event,
    order.gatewayOrderId,
    suffix,
    100 * order.quantity,
  );
  return request(app)
    .post("/api/webhooks/razorpay")
    .set("Content-Type", "application/json")
    .set("x-razorpay-signature", signature)
    .send(body);
}

describe("order payment inventory integration (isolated Mongo replica set)", () => {
  beforeAll(() => {
    const context = assertIsolatedMongoConnection();
    expect(context.databaseName).toMatch(/^vyaparasetu_test_[a-f0-9]+$/i);
  });

  it("releases active reservations after a payment failure webhook", async () => {
    const scenario = await createReservedOrder("failure");

    const response = await postWebhook("payment.failed", scenario, "failure");
    expect(response.status).toBe(200);

    const [product, reservation, intent] = await Promise.all([
      Product.findById(scenario.product._id).select("stock reservedStock").lean(),
      InventoryReservation.findOne({ orderId: scenario.order._id, productId: scenario.product._id }).lean(),
      PaymentIntent.findOne({ orderId: scenario.order._id }).select("status").lean(),
    ]);
    expect(Number((product as any)?.stock)).toBe(8);
    expect(Number((product as any)?.reservedStock)).toBe(0);
    expect((reservation as any)?.status).toBe("RELEASED");
    expect((intent as any)?.status).toBe("FAILED");
  });

  it("expires a stale payment intent and releases its reservation atomically", async () => {
    const scenario = await createReservedOrder("expiry");
    await PaymentIntent.updateOne(
      { orderId: scenario.order._id },
      { $set: { expiresAt: new Date(Date.now() - 1_000), updatedAt: new Date(Date.now() - 20 * 60_000) } },
    );

    const result = await runStuckPaymentScanOnce({ now: new Date() });
    const [product, reservation, intent, order] = await Promise.all([
      Product.findById(scenario.product._id).select("stock reservedStock").lean(),
      InventoryReservation.findOne({ orderId: scenario.order._id, productId: scenario.product._id }).lean(),
      PaymentIntent.findOne({ orderId: scenario.order._id }).select("status").lean(),
      Order.findById(scenario.order._id).select("paymentStatus").lean(),
    ]);

    expect(result.expired).toBe(1);
    expect(Number((product as any)?.stock)).toBe(8);
    expect(Number((product as any)?.reservedStock)).toBe(0);
    expect((reservation as any)?.status).toBe("RELEASED");
    expect((intent as any)?.status).toBe("EXPIRED");
    expect((order as any)?.paymentStatus).toBe("FAILED");
  });

  it("commits stock once when payment succeeds and ignores a duplicate capture", async () => {
    const scenario = await createReservedOrder("capture", 2);

    const first = await postWebhook("payment.captured", scenario, "capture");
    const duplicate = await postWebhook("payment.captured", scenario, "capture");
    expect(first.status).toBe(200);
    expect(duplicate.status).toBe(200);

    const [product, reservation, order] = await Promise.all([
      Product.findById(scenario.product._id).select("stock reservedStock").lean(),
      InventoryReservation.findOne({ orderId: scenario.order._id, productId: scenario.product._id }).lean(),
      Order.findById(scenario.order._id).select("paymentStatus").lean(),
    ]);
    expect(Number((product as any)?.stock)).toBe(6);
    expect(Number((product as any)?.reservedStock)).toBe(0);
    expect((reservation as any)?.status).toBe("COMMITTED");
    expect((order as any)?.paymentStatus).toBe("PAID");
  });
});

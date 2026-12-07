import crypto from "crypto";
import mongoose from "mongoose";
import request from "supertest";

import app from "../../src/app";
import { Order } from "../../src/models/Order";
import { PaymentIntent } from "../../src/domains/payments/models/PaymentIntent";
import { LedgerEntry } from "../../src/domains/payments/models/LedgerEntry";
import { WebhookEventInbox } from "../../src/domains/payments/models/WebhookEventInbox";
import { Product } from "../../src/models/Product";
import { inventoryReservationService } from "../../src/domains/orders/services/inventoryReservationService";

describe("Webhook capture idempotency (canonical truth pipeline)", () => {
  const prevWebhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;

  beforeAll(() => {
    process.env.RAZORPAY_WEBHOOK_SECRET = "test-webhook-secret";
  });

  afterAll(() => {
    process.env.RAZORPAY_WEBHOOK_SECRET = prevWebhookSecret;
  });

  it("processes payment.captured exactly once: inbox dedupe prevents reprocessing; ledger remains append-only", async () => {
    const user = await (global as any).createTestUser({ email: "wh-user@example.com" });
    const product = await (global as any).createTestProduct({ price: 100, stock: 10, reservedStock: 0 });
    const order = await (global as any).createTestOrder(user, product, { paymentStatus: "PENDING", totalAmount: 100 });
    const reservationSession = await mongoose.startSession();
    try {
      await reservationSession.withTransaction(async () => {
        await inventoryReservationService.reserveForOrder({
          session: reservationSession,
          orderId: order._id,
          items: [{ productId: product._id, qty: 1 }],
        });
      });
    } finally {
      reservationSession.endSession();
    }

    const gatewayOrderId = "order_test_123";
    const gatewayPaymentId = "pay_test_123";

    const pi = await PaymentIntent.create({
      orderId: order._id,
      attemptNo: 1,
      idempotencyKey: "wh_pi_1",
      gateway: "RAZORPAY",
      amount: 100,
      currency: "INR",
      status: "GATEWAY_ORDER_CREATED",
      expiresAt: new Date(Date.now() + 60 * 60_000),
      gatewayOrderId,
      checkoutPayload: { keyId: "rzp_test_key", razorpayOrderId: gatewayOrderId, amount: 100, currency: "INR" },
      isLocked: false,
    });

    const payload = (event: string, eventId: string) => ({
      event,
      // Razorpay may redeliver one capture with a distinct event ID. The
      // capture itself remains the business idempotency boundary.
      account_id: "acct_test",
      contains: ["payment"],
      created_at: 1767139200,
      id: eventId,
      payload: {
        payment: {
          entity: {
            id: gatewayPaymentId,
            order_id: gatewayOrderId,
            amount: 10000,
            currency: "INR",
            created_at: 1767139200,
          },
        },
      },
    });

    const signedBody = (eventId: string) => {
      const bodyString = JSON.stringify(payload("payment.captured", eventId));
      const signature = crypto
        .createHmac("sha256", String(process.env.RAZORPAY_WEBHOOK_SECRET))
        .update(Buffer.from(bodyString))
        .digest("hex");
      return { bodyString, signature };
    };

    const sendWebhook = async (eventId: string) => {
      const { bodyString, signature } = signedBody(eventId);
      return request(app)
        .post("/api/webhooks/razorpay")
        .set("Content-Type", "application/json")
        .set("x-razorpay-signature", signature)
        .send(bodyString);
    };

    const dedupeKey = `razorpay:payment.captured:${gatewayPaymentId}`;

    const res1 = await sendWebhook("evt_capture_first");

    expect(res1.status).toBe(200);
    expect(res1.body).toEqual({ ok: true });

    const ledgerAfter1 = await LedgerEntry.find({
      orderId: order._id,
      paymentIntentId: pi._id,
      eventType: "CAPTURE",
      dedupeKey,
    }).lean();

    expect(ledgerAfter1.length).toBe(1);

    const firstEventDedupeKey = "razorpay:payment.captured:evt_capture_first";
    const secondEventDedupeKey = "razorpay:payment.captured:evt_capture_second";
    const inboxAfter1 = await WebhookEventInbox.find({ dedupeKey: firstEventDedupeKey }).lean();
    expect(inboxAfter1.length).toBe(1);

    const orderAfter1 = await Order.findById(order._id).select("paymentStatus razorpayOrderId razorpayPaymentId").lean();
    expect(String((orderAfter1 as any)?.paymentStatus || "").toUpperCase()).toBe("PAID");

    const piAfter1 = await PaymentIntent.findById(pi._id).select("status").lean();
    expect(String((piAfter1 as any)?.status || "").toUpperCase()).toBe("CAPTURED");

    const res2 = await sendWebhook("evt_capture_first");

    expect(res2.status).toBe(200);
    expect(res2.body).toEqual({ ok: true });

    const ledgerAfter2 = await LedgerEntry.find({
      orderId: order._id,
      paymentIntentId: pi._id,
      eventType: "CAPTURE",
      dedupeKey,
    }).lean();

    expect(ledgerAfter2.length).toBe(1);

    const inboxAfter2 = await WebhookEventInbox.find({ dedupeKey: firstEventDedupeKey }).lean();
    expect(inboxAfter2.length).toBe(1);

    const orderAfter2 = await Order.findById(order._id).select("paymentStatus").lean();
    expect(String((orderAfter2 as any)?.paymentStatus || "").toUpperCase()).toBe("PAID");

    const piAfter2 = await PaymentIntent.findById(pi._id).select("status").lean();
    expect(String((piAfter2 as any)?.status || "").toUpperCase()).toBe("CAPTURED");

    // A distinct gateway event ID bypasses inbox event-ID dedupe, but must
    // still be acknowledged without a second financial or inventory effect.
    const res3 = await sendWebhook("evt_capture_second");
    expect(res3.status).toBe(200);
    expect(res3.body).toEqual({ ok: true });

    const inboxRows = await WebhookEventInbox.find({
      dedupeKey: { $in: [firstEventDedupeKey, secondEventDedupeKey] },
    }).lean();
    expect(inboxRows).toHaveLength(2);
    expect(inboxRows.map((row: any) => row.status).sort()).toEqual(["PROCESSED", "PROCESSED"]);

    const allCaptureRows = await LedgerEntry.find({
      orderId: order._id,
      paymentIntentId: pi._id,
      eventType: "CAPTURE",
    }).lean();
    expect(allCaptureRows).toHaveLength(1);

    const productAfter = await Product.findById(product._id).select("stock reservedStock").lean();
    expect(Number((productAfter as any)?.stock)).toBe(9);
    expect(Number((productAfter as any)?.reservedStock || 0)).toBe(0);
  });
});

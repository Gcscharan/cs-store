import crypto from "crypto";
import mongoose from "mongoose";

jest.mock("razorpay", () =>
  jest.fn().mockImplementation(() => ({
    orders: {
      fetchPayments: (_orderId: string, callback: (error: unknown, result?: unknown) => void) =>
        callback(null, {
          items: [{
            id: "pay_reconcile_test",
            status: "captured",
            amount: 10000,
            currency: "INR",
            created_at: Math.floor(Date.now() / 1000),
          }],
        }),
    },
  }))
);

jest.mock("../webhookProcessor", () => ({
  processRazorpayWebhook: jest.fn(),
}));

import { Order } from "../../../../models/Order";
import { PaymentIntent } from "../../models/PaymentIntent";
import { processRazorpayWebhook } from "../webhookProcessor";
import { runReconciliationScanOnce } from "../paymentReconciliationService";

const processWebhookMock = processRazorpayWebhook as jest.MockedFunction<typeof processRazorpayWebhook>;

describe("Payment reconciliation transaction boundary", () => {
  const originalEnv = {
    keyId: process.env.RAZORPAY_KEY_ID,
    keySecret: process.env.RAZORPAY_KEY_SECRET,
    webhookSecret: process.env.RAZORPAY_WEBHOOK_SECRET,
  };

  beforeEach(() => {
    process.env.RAZORPAY_KEY_ID = "rzp_test_key";
    process.env.RAZORPAY_KEY_SECRET = "rzp_test_secret";
    process.env.RAZORPAY_WEBHOOK_SECRET = "test-webhook-secret";
    processWebhookMock.mockReset();
  });

  afterAll(() => {
    process.env.RAZORPAY_KEY_ID = originalEnv.keyId;
    process.env.RAZORPAY_KEY_SECRET = originalEnv.keySecret;
    process.env.RAZORPAY_WEBHOOK_SECRET = originalEnv.webhookSecret;
  });

  async function seedStuckIntent() {
    const user = await (global as any).createTestUser();
    const product = await (global as any).createTestProduct({ price: 100, stock: 10, reservedStock: 0 });
    const order = await (global as any).createTestOrder(user, product, {
      paymentStatus: "PENDING",
      totalAmount: 100,
    });
    const intent = await PaymentIntent.create({
      orderId: order._id,
      attemptNo: 1,
      idempotencyKey: `reconcile-${new mongoose.Types.ObjectId()}`,
      gateway: "RAZORPAY",
      amount: 100,
      currency: "INR",
      status: "GATEWAY_ORDER_CREATED",
      expiresAt: new Date(Date.now() + 60 * 60_000),
      gatewayOrderId: `order_reconcile_${new mongoose.Types.ObjectId()}`,
    });
    const oldDate = new Date(Date.now() - 20 * 60_000);
    await PaymentIntent.updateOne({ _id: intent._id }, { $set: { updatedAt: oldDate } }, { timestamps: false });
    return { intent, order };
  }

  it("delegates capture without opening an outer transaction and scans only after canonical success", async () => {
    const { intent, order } = await seedStuckIntent();
    processWebhookMock.mockResolvedValue({ ok: true });
    const startSession = jest.spyOn(mongoose, "startSession");

    const result = await runReconciliationScanOnce();

    expect(result.reconciled_success).toBe(1);
    expect(startSession).not.toHaveBeenCalled();
    expect(processWebhookMock).toHaveBeenCalledTimes(1);
    const args = processWebhookMock.mock.calls[0][0];
    const raw = JSON.parse(args.rawBody.toString("utf8"));
    expect(raw.event).toBe("payment.captured");
    expect(raw.payload.payment.entity.id).toBe("pay_reconcile_test");
    expect(args.headers["x-razorpay-signature"]).toBe(
      crypto.createHmac("sha256", "test-webhook-secret").update(args.rawBody).digest("hex")
    );
    const updatedIntent = await PaymentIntent.findById(intent._id).lean();
    expect(updatedIntent?.lastScannedAt).toBeInstanceOf(Date);
    expect(String((await Order.findById(order._id).lean())?.paymentStatus).toUpperCase()).toBe("PENDING");
    startSession.mockRestore();
  });

  it("does not advance lastScannedAt when canonical capture processing fails", async () => {
    const { intent } = await seedStuckIntent();
    processWebhookMock.mockResolvedValue({ ok: false, statusCode: 500, message: "transaction failed" });

    const result = await runReconciliationScanOnce();

    expect(result.errors).toBe(1);
    expect((await PaymentIntent.findById(intent._id).lean())?.lastScannedAt).toBeUndefined();
  });
});

import { appendLedgerEntry } from "../../src/domains/payments/services/ledgerService";
import { LedgerEntry } from "../../src/domains/payments/models/LedgerEntry";

describe("LedgerEntry deduplication (dedupeKey)", () => {
  it("returns created=false and does not create a second row when dedupeKey is reused", async () => {
    const user = await (global as any).createTestUser({ email: "ledger-dedupe@example.com" });
    const order = await (global as any).createTestOrder(user, { paymentStatus: "PENDING", totalAmount: 100 });

    const dedupeKey = "dedupe:test:one";

    const r1 = await appendLedgerEntry({
      paymentIntentId: "507f191e810c19729de860ea",
      orderId: String(order._id),
      gateway: "RAZORPAY",
      eventType: "CAPTURE",
      amount: 100,
      currency: "INR",
      gatewayEventId: "pay_dedupe_1",
      dedupeKey,
      occurredAt: new Date("2026-01-01T00:00:00.000Z"),
      raw: { status: "captured" },
    });

    const r2 = await appendLedgerEntry({
      paymentIntentId: "507f191e810c19729de860ea",
      orderId: String(order._id),
      gateway: "RAZORPAY",
      eventType: "CAPTURE",
      amount: 100,
      currency: "INR",
      gatewayEventId: "pay_dedupe_1_dup",
      dedupeKey,
      occurredAt: new Date("2026-01-01T00:00:00.000Z"),
      raw: { status: "captured" },
    });

    expect(r1).toEqual({ created: true });
    expect(r2).toEqual({ created: false });

    const count = await LedgerEntry.countDocuments({ dedupeKey });
    expect(count).toBe(1);
  });

  it("allows appends but rejects Mongoose updates and deletes", async () => {
    const user = await (global as any).createTestUser({ email: "ledger-immutable@example.com" });
    const order = await (global as any).createTestOrder(user, { paymentStatus: "PENDING", totalAmount: 50 });
    const appended = await appendLedgerEntry({
      paymentIntentId: "507f191e810c19729de860eb",
      orderId: String(order._id),
      gateway: "RAZORPAY",
      eventType: "CAPTURE",
      amount: 50,
      currency: "INR",
      gatewayEventId: "pay_immutable_1",
      dedupeKey: "dedupe:immutable:one",
    });
    expect(appended).toEqual({ created: true });

    const row = await LedgerEntry.findOne({ dedupeKey: "dedupe:immutable:one" });
    expect(row).not.toBeNull();
    await expect(LedgerEntry.updateOne({ _id: row!._id }, { $set: { amount: 999 } }))
      .rejects.toThrow("LedgerEntry is append-only");
    await expect(LedgerEntry.findOneAndUpdate({ _id: row!._id }, { $set: { amount: 999 } }))
      .rejects.toThrow("LedgerEntry is append-only");
    await expect(LedgerEntry.findOneAndReplace({ _id: row!._id }, { amount: 999 }))
      .rejects.toThrow("LedgerEntry is append-only");
    await expect(LedgerEntry.deleteOne({ _id: row!._id }))
      .rejects.toThrow("LedgerEntry is append-only");
    await expect(row!.deleteOne()).rejects.toThrow("LedgerEntry is append-only");
    row!.amount = 999;
    await expect(row!.save()).rejects.toThrow("LedgerEntry is append-only");
    await expect(LedgerEntry.bulkWrite([{ updateOne: { filter: { _id: row!._id }, update: { $set: { amount: 999 } } } }] as any))
      .rejects.toThrow("LedgerEntry is append-only");

    await expect(LedgerEntry.findById(row!._id)).resolves.toMatchObject({ amount: 50 });
  });
});

import request from "supertest";

import app from "../../src/app";
import mongoose from "mongoose";
import { LedgerEntry } from "../../src/domains/payments/models/LedgerEntry";
import { CodCollection } from "../../src/models/CodCollection";

describe("Internal finance reports (read-only)", () => {
  it("rejects non-admin users", async () => {
    const user = await (global as any).createTestUser({ role: "customer" });
    const token = await (global as any).getAuthToken(user);

    const res = await request(app)
      .get("/api/internal/finance/net-revenue")
      .query({
        from: "2026-01-01T00:00:00.000Z",
        to: "2026-01-02T00:00:00.000Z",
        currency: "INR",
      })
      .set("Authorization", `Bearer ${token}`);

    expect([401, 403]).toContain(res.status);
  });

  it("requires from/to range", async () => {
    const admin = await (global as any).createTestUser({ role: "admin", email: "finance-admin@example.com" });
    const token = await (global as any).getAuthToken(admin);

    const res = await request(app)
      .get("/api/internal/finance/net-revenue")
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(400);
  });

  it("returns stable CSV headers", async () => {
    const admin = await (global as any).createTestUser({ role: "admin", email: "finance-admin2@example.com" });
    const token = await (global as any).getAuthToken(admin);

    const res = await request(app)
      .get("/api/internal/finance/net-revenue.csv")
      .query({
        from: "2026-01-01T00:00:00.000Z",
        to: "2026-01-02T00:00:00.000Z",
        currency: "INR",
      })
      .set("Authorization", `Bearer ${token}`)
      .expect(200);

    expect(String(res.headers["content-type"] || "")).toContain("text/csv");

    const text = String(res.text || "");
    const firstLine = text.split("\n")[0];

    expect(firstLine).toBe(
      [
        "schema_version",
        "currency",
        "gross_revenue",
        "captured_revenue",
        "refunded_amount",
        "net_revenue",
        "refund_rate",
      ].join(",")
    );
  });

  it("uses the same authoritative totals in JSON and CSV with a half-open UTC date range", async () => {
    const admin = await (global as any).createTestUser({ role: "admin", email: "finance-parity@example.com" });
    const token = await (global as any).getAuthToken(admin);
    const from = new Date("2031-03-01T00:00:00.000Z");
    const to = new Date("2031-03-02T00:00:00.000Z");
    const paymentIntentId = new mongoose.Types.ObjectId();
    const actorId = new mongoose.Types.ObjectId();
    const orderInside = new mongoose.Types.ObjectId();
    const orderAtEnd = new mongoose.Types.ObjectId();

    await LedgerEntry.create([
      {
        paymentIntentId,
        orderId: orderInside,
        gateway: "RAZORPAY",
        eventType: "CAPTURE",
        amount: 100,
        currency: "INR",
        gatewayEventId: `finance-capture-${orderInside}`,
        dedupeKey: `finance-capture-${orderInside}`,
        occurredAt: from,
        recordedAt: from,
      },
      {
        paymentIntentId: new mongoose.Types.ObjectId(),
        orderId: orderInside,
        gateway: "RAZORPAY",
        eventType: "REFUND",
        amount: -20,
        currency: "INR",
        gatewayEventId: `finance-refund-${orderInside}`,
        dedupeKey: `finance-refund-${orderInside}`,
        occurredAt: new Date("2031-03-01T12:00:00.000Z"),
        recordedAt: new Date("2031-03-01T12:00:00.000Z"),
      },
      {
        paymentIntentId: new mongoose.Types.ObjectId(),
        orderId: orderAtEnd,
        gateway: "RAZORPAY",
        eventType: "CAPTURE",
        amount: 900,
        currency: "INR",
        gatewayEventId: `finance-boundary-${orderAtEnd}`,
        dedupeKey: `finance-boundary-${orderAtEnd}`,
        occurredAt: to,
        recordedAt: to,
      },
    ]);
    await CodCollection.create({
      orderId: new mongoose.Types.ObjectId(),
      mode: "CASH",
      amount: 50,
      currency: "INR",
      collectedByActorId: actorId,
      collectedAt: new Date("2031-03-01T18:00:00.000Z"),
      idempotencyKey: `finance-cod-${new mongoose.Types.ObjectId()}`,
    });

    const query = { from: from.toISOString(), to: to.toISOString(), currency: "INR", limit: "100" };
    const json = await request(app)
      .get("/api/internal/finance/net-revenue")
      .query(query)
      .set("Authorization", `Bearer ${token}`)
      .expect(200);
    const csv = await request(app)
      .get("/api/internal/finance/net-revenue.csv")
      .query(query)
      .set("Authorization", `Bearer ${token}`)
      .expect(200);

    expect(json.body.totals).toMatchObject({
      currency: "INR",
      grossRevenue: 150,
      capturedRevenue: 100,
      refundedAmount: 20,
      netRevenue: 130,
    });
    const [, csvRow] = String(csv.text).trim().split("\n");
    const [schemaVersion, currency, gross, captured, refunded, net, refundRate] = csvRow.split(",");
    expect(schemaVersion).toBe("finance_net_revenue_statement_v1");
    expect([currency, Number(gross), Number(captured), Number(refunded), Number(net), Number(refundRate)])
      .toEqual([
        json.body.totals.currency,
        json.body.totals.grossRevenue,
        json.body.totals.capturedRevenue,
        json.body.totals.refundedAmount,
        json.body.totals.netRevenue,
        json.body.totals.refundRate,
      ]);
  });

  it("returns zero-valued totals for an empty date range", async () => {
    const admin = await (global as any).createTestUser({ role: "admin", email: "finance-empty@example.com" });
    const token = await (global as any).getAuthToken(admin);
    const res = await request(app)
      .get("/api/internal/finance/net-revenue")
      .query({ from: "2041-03-01T00:00:00.000Z", to: "2041-03-02T00:00:00.000Z", currency: "INR" })
      .set("Authorization", `Bearer ${token}`)
      .expect(200);

    expect(res.body.totals).toMatchObject({
      currency: "INR",
      grossRevenue: 0,
      capturedRevenue: 0,
      refundedAmount: 0,
      netRevenue: 0,
      refundRate: 0,
    });
  });

  it("keeps statement totals complete when row exports are truncated by their limit", async () => {
    const admin = await (global as any).createTestUser({ role: "admin", email: "finance-truncation@example.com" });
    const token = await (global as any).getAuthToken(admin);
    const from = new Date("2051-03-01T00:00:00.000Z");
    const to = new Date("2051-03-02T00:00:00.000Z");
    const orderIds = [new mongoose.Types.ObjectId(), new mongoose.Types.ObjectId()];

    await LedgerEntry.create([
      ...[
        { type: "CAPTURE", amount: 100, event: "capture-a" },
        { type: "CAPTURE", amount: 200, event: "capture-b" },
        { type: "REFUND", amount: -10, event: "refund-a" },
        { type: "REFUND", amount: -20, event: "refund-b" },
      ].map((entry, index) => ({
        paymentIntentId: new mongoose.Types.ObjectId(),
        orderId: orderIds[index % orderIds.length],
        gateway: "RAZORPAY",
        eventType: entry.type,
        amount: entry.amount,
        currency: "INR",
        gatewayEventId: `finance-limit-${entry.event}`,
        dedupeKey: `finance-limit-${entry.event}`,
        occurredAt: new Date("2051-03-01T12:00:00.000Z"),
        recordedAt: new Date("2051-03-01T12:00:00.000Z"),
      })),
    ]);
    await CodCollection.create([
      {
        orderId: new mongoose.Types.ObjectId(), mode: "CASH", amount: 50, currency: "INR",
        collectedByActorId: new mongoose.Types.ObjectId(), collectedAt: new Date("2051-03-01T13:00:00.000Z"),
        idempotencyKey: `finance-limit-cod-a-${new mongoose.Types.ObjectId()}`,
      },
      {
        orderId: new mongoose.Types.ObjectId(), mode: "CASH", amount: 75, currency: "INR",
        collectedByActorId: new mongoose.Types.ObjectId(), collectedAt: new Date("2051-03-01T14:00:00.000Z"),
        idempotencyKey: `finance-limit-cod-b-${new mongoose.Types.ObjectId()}`,
      },
    ]);

    const query = { from: from.toISOString(), to: to.toISOString(), currency: "INR", limit: "1" };
    const statement = await request(app)
      .get("/api/internal/finance/net-revenue")
      .query(query)
      .set("Authorization", `Bearer ${token}`)
      .expect(200);
    expect(statement.body.totals).toMatchObject({
      grossRevenue: 425,
      capturedRevenue: 300,
      refundedAmount: 30,
      netRevenue: 395,
    });

    const ledger = await request(app)
      .get("/api/internal/finance/revenue-ledger")
      .query(query)
      .set("Authorization", `Bearer ${token}`)
      .expect(200);
    expect(ledger.body.rows).toHaveLength(1);
    expect(ledger.body.truncated).toBe(true);

    const csv = await request(app)
      .get("/api/internal/finance/revenue-ledger.csv")
      .query(query)
      .set("Authorization", `Bearer ${token}`)
      .expect(200);
    expect(csv.headers["x-results-truncated"]).toBe("true");

    const refunds = await request(app)
      .get("/api/internal/finance/refund-ledger")
      .query(query)
      .set("Authorization", `Bearer ${token}`)
      .expect(200);
    expect(refunds.body.rows).toHaveLength(1);
    expect(refunds.body.truncated).toBe(true);

    const refundCsv = await request(app)
      .get("/api/internal/finance/refund-ledger.csv")
      .query(query)
      .set("Authorization", `Bearer ${token}`)
      .expect(200);
    expect(refundCsv.headers["x-results-truncated"]).toBe("true");
  });
});

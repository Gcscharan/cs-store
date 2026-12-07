jest.mock("../../../payments/models/LedgerEntry", () => ({ LedgerEntry: { find: jest.fn(), aggregate: jest.fn() } }));
jest.mock("../../../payments/models/PaymentIntent", () => ({ PaymentIntent: { find: jest.fn() } }));
jest.mock("../../../../models/CodCollection", () => ({ CodCollection: { find: jest.fn(), aggregate: jest.fn() } }));

import { LedgerEntry } from "../../../payments/models/LedgerEntry";
import { PaymentIntent } from "../../../payments/models/PaymentIntent";
import { CodCollection } from "../../../../models/CodCollection";
import { getNetRevenueStatement, getRefundLedger, getRevenueLedger } from "../financeReportsService";

const ledgerFind = LedgerEntry.find as jest.Mock;
const ledgerAggregate = LedgerEntry.aggregate as jest.Mock;
const codFind = CodCollection.find as jest.Mock;
const codAggregate = CodCollection.aggregate as jest.Mock;

function queryChain(rows: any[]) {
  return {
    sort: jest.fn().mockReturnThis(),
    limit: jest.fn().mockReturnThis(),
    lean: jest.fn().mockResolvedValue(rows),
  };
}

const query = {
  from: new Date("2026-01-01T00:00:00.000Z"),
  to: new Date("2026-02-01T00:00:00.000Z"),
  currency: "INR",
  limit: 100,
};

describe("financeReportsService", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (PaymentIntent.find as jest.Mock).mockReturnValue(queryChain([]));
    ledgerAggregate.mockResolvedValue([{ captured: 1000, refunded: 0 }]);
    codAggregate.mockResolvedValue([{ amount: 400 }]);
  });

  it("exports refund entity ID, not the webhook delivery event ID", async () => {
    ledgerFind.mockReturnValue(queryChain([{
      eventType: "REFUND",
      refundId: "rfnd_entity_123",
      gatewayEventId: "evt_delivery_456",
      orderId: "order_1",
      paymentIntentId: "pi_1",
      gateway: "RAZORPAY",
      amount: -250,
      currency: "INR",
      occurredAt: new Date("2026-01-10T12:00:00.000Z"),
    }]));

    const out = await getRefundLedger(query);

    expect(out.rows).toHaveLength(1);
    expect(out.rows[0].refundId).toBe("rfnd_entity_123");
    expect(ledgerFind.mock.calls[0][0].currency).toEqual({ $in: ["INR", null] });
  });

  it("does not mix COD collections into a Razorpay-only revenue ledger", async () => {
    ledgerFind.mockReturnValue(queryChain([]));
    codFind.mockReturnValue(queryChain([{
      orderId: "cod_order",
      amount: 400,
      currency: "INR",
      collectedAt: new Date("2026-01-10T12:00:00.000Z"),
    }]));

    const out = await getRevenueLedger({ ...query, gateway: "RAZORPAY" });

    expect(out.rows).toEqual([]);
    expect(codFind).not.toHaveBeenCalled();
  });

  it("keeps COD out of Razorpay-only net revenue and includes matching currency in DB filters", async () => {
    ledgerFind.mockReturnValue(queryChain([{
      eventType: "CAPTURE",
      orderId: "razorpay_order",
      paymentIntentId: "pi_1",
      gateway: "RAZORPAY",
      amount: 1000,
      currency: "INR",
      occurredAt: new Date("2026-01-10T12:00:00.000Z"),
    }]));
    codFind.mockReturnValue(queryChain([{
      orderId: "cod_order",
      amount: 400,
      currency: "INR",
      collectedAt: new Date("2026-01-10T12:00:00.000Z"),
    }]));

    const out = await getNetRevenueStatement({ ...query, gateway: "RAZORPAY" });

    expect(out.totals.grossRevenue).toBe(1000);
    expect(out.totals.capturedRevenue).toBe(1000);
    expect(codFind).not.toHaveBeenCalled();
    expect(ledgerAggregate.mock.calls[0][0][0].$match.currency).toEqual({ $in: ["INR", null] });
  });
});

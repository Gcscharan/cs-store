import { LedgerEntry } from "../models/LedgerEntry";
import type { LedgerEventType, PaymentGateway } from "../types";
import type mongoose from "mongoose";

export async function appendLedgerEntry(args: {
  paymentIntentId: string;
  orderId: string;
  gateway: PaymentGateway;
  eventType: LedgerEventType;
  refundId?: string;
  amount: number;
  currency: string;
  gatewayEventId: string;
  dedupeKey: string;
  occurredAt?: Date;
  raw?: any;
  // Optional transaction session so we can atomically finalize (ledger + inventory + order status)
  // in the same webhook processing transaction.
  session?: mongoose.ClientSession;
}): Promise<{ created: boolean }>{
  // Check the ledger's logical uniqueness constraints before inserting. A
  // second capture notification may use a different gateway event ID/dedupe
  // key, but the ledger allows only one CAPTURE per PaymentIntent.
  const duplicateFilter = args.eventType === "CAPTURE"
    ? { paymentIntentId: args.paymentIntentId, eventType: "CAPTURE" }
    : { dedupeKey: args.dedupeKey };
  const existing = await LedgerEntry.findOne(duplicateFilter)
    .session(args.session || null)
    .select("_id")
    .lean();
  if (existing) return { created: false };

  try {
    const doc = {
      paymentIntentId: args.paymentIntentId,
      orderId: args.orderId,
      gateway: args.gateway,
      eventType: args.eventType,
      refundId: args.refundId,
      amount: args.amount,
      currency: args.currency,
      gatewayEventId: args.gatewayEventId,
      dedupeKey: args.dedupeKey,
      occurredAt: args.occurredAt,
      raw: args.raw,
    };

    if (args.session) {
      // Mongoose requires array form when using sessions.
      await LedgerEntry.create([doc] as any, { session: args.session } as any);
    } else {
      await LedgerEntry.create(doc as any);
    }

    return { created: true };
  } catch (e: any) {
    // Mongo duplicate key error
    if (e && (e.code === 11000 || String(e.message || "").includes("E11000"))) {
      // A duplicate-key write aborts the current Mongo transaction even if
      // caught. Do not report success to callers that may continue writing in
      // that transaction; let it roll back so the retried operation can observe
      // the winning ledger row through the preflight check above.
      if (args.session) throw e;
      return { created: false };
    }
    throw e;
  }
}

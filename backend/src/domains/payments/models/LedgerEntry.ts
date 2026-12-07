import mongoose, { Document, Schema } from "mongoose";

import { LedgerEventType, LEDGER_EVENT_TYPES, PaymentGateway, PAYMENT_GATEWAYS } from "../types";

export interface ILedgerEntry extends Document {
  _id: mongoose.Types.ObjectId;
  paymentIntentId: mongoose.Types.ObjectId;
  orderId: mongoose.Types.ObjectId;
  gateway: PaymentGateway;
  eventType: LedgerEventType;
  refundId?: string;
  amount: number;
  currency: string;
  gatewayEventId: string;
  dedupeKey: string;
  occurredAt?: Date;
  recordedAt: Date;
  raw?: any;
  createdAt: Date;
  updatedAt: Date;
}

const LedgerEntrySchema = new Schema<ILedgerEntry>(
  {
    paymentIntentId: { type: Schema.Types.ObjectId, ref: "PaymentIntent", required: true, index: true },
    orderId: { type: Schema.Types.ObjectId, ref: "Order", required: true, index: true },
    gateway: { type: String, enum: [...PAYMENT_GATEWAYS], required: true },
    eventType: { type: String, enum: [...LEDGER_EVENT_TYPES], required: true },
    refundId: { type: String, trim: true },
    amount: {
      type: Number,
      required: true,
      validate: {
        validator: function (this: any, v: number) {
          const eventType = String(this?.eventType || "").toUpperCase();
          const n = Number(v);
          if (!Number.isFinite(n)) return false;
          if (eventType === "REFUND") return n < 0;
          return n >= 0;
        },
      },
    },
    currency: { type: String, required: true, default: "INR" },
    gatewayEventId: { type: String, required: true, trim: true },
    dedupeKey: { type: String, required: true, trim: true },
    occurredAt: { type: Date },
    recordedAt: { type: Date, required: true, default: Date.now },
    raw: { type: Schema.Types.Mixed },
  },
  {
    timestamps: true,
  }
);

LedgerEntrySchema.index({ dedupeKey: 1 }, { unique: true });
LedgerEntrySchema.index({ orderId: 1, recordedAt: -1 });
LedgerEntrySchema.index({ paymentIntentId: 1, recordedAt: -1 });

LedgerEntrySchema.index({ refundId: 1 }, { sparse: true });

// Belt-and-suspenders guard: only one CAPTURE entry per PaymentIntent
// Partial unique index — only applies where eventType = 'CAPTURE'
LedgerEntrySchema.index(
  { paymentIntentId: 1, eventType: 1 },
  {
    unique: true,
    partialFilterExpression: { eventType: 'CAPTURE' },
  }
);

// Ledger rows represent observed gateway money events and are append-only.
// Keep creation paths (including create/insertMany) available; block mutation
// through Mongoose query APIs so application code cannot rewrite history.
const immutableLedgerError = () => new Error("LedgerEntry is append-only");
for (const operation of ["updateOne", "updateMany", "findOneAndUpdate", "findOneAndReplace", "replaceOne"] as const) {
  LedgerEntrySchema.pre(operation, function () {
    throw immutableLedgerError();
  });
}
for (const operation of ["deleteOne", "deleteMany", "findOneAndDelete"] as const) {
  LedgerEntrySchema.pre(operation, function () {
    throw immutableLedgerError();
  });
}
LedgerEntrySchema.pre("deleteOne", { document: true, query: false }, function () {
  throw immutableLedgerError();
});
LedgerEntrySchema.pre("save", function () {
  if (!this.isNew && this.isModified()) throw immutableLedgerError();
});
LedgerEntrySchema.pre("bulkWrite", function () {
  throw immutableLedgerError();
});

export const LedgerEntry = mongoose.model<ILedgerEntry>("LedgerEntry", LedgerEntrySchema);

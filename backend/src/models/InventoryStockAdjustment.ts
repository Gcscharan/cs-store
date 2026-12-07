import mongoose, { Document, Schema } from "mongoose";

export interface IInventoryStockAdjustment extends Document {
  productId: mongoose.Types.ObjectId;
  idempotencyKey: string;
  delta: number;
  beforeStock: number;
  afterStock: number;
  reservedStock: number;
  reason: string;
  actorId: string;
  createdAt: Date;
  updatedAt: Date;
}

const InventoryStockAdjustmentSchema = new Schema<IInventoryStockAdjustment>(
  {
    productId: { type: Schema.Types.ObjectId, ref: "Product", required: true, index: true },
    idempotencyKey: { type: String, required: true, trim: true },
    delta: { type: Number, required: true, validate: Number.isFinite },
    beforeStock: { type: Number, required: true, min: 0 },
    afterStock: { type: Number, required: true, min: 0 },
    reservedStock: { type: Number, required: true, min: 0 },
    reason: { type: String, required: true, trim: true, maxlength: 200 },
    actorId: { type: String, required: true, trim: true },
  },
  { timestamps: true }
);

InventoryStockAdjustmentSchema.index({ idempotencyKey: 1 }, { unique: true });
InventoryStockAdjustmentSchema.index({ productId: 1, createdAt: -1 });

export const InventoryStockAdjustment =
  mongoose.models.InventoryStockAdjustment ||
  mongoose.model<IInventoryStockAdjustment>("InventoryStockAdjustment", InventoryStockAdjustmentSchema);

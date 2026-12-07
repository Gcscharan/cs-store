import mongoose from "mongoose";
import { Wishlist } from "../../../models/Wishlist";

export interface IWishlistRepository {
  ensureUser(userId: mongoose.Types.ObjectId): Promise<void>;
  addProduct(userId: mongoose.Types.ObjectId, productId: mongoose.Types.ObjectId): Promise<boolean>;
  removeProduct(userId: mongoose.Types.ObjectId, productId: mongoose.Types.ObjectId): Promise<boolean>;
  getProductIds(userId: mongoose.Types.ObjectId): Promise<mongoose.Types.ObjectId[]>;
}

function isDuplicateKey(error: unknown): boolean {
  return Boolean(error && typeof error === "object" && "code" in error && (error as { code?: number }).code === 11000);
}

export class WishlistRepository implements IWishlistRepository {
  /** Create the per-user container. A concurrent first request may win the unique index race. */
  async ensureUser(userId: mongoose.Types.ObjectId): Promise<void> {
    try {
      await Wishlist.updateOne(
        { userId },
        { $setOnInsert: { userId, productIds: [] } },
        { upsert: true, setDefaultsOnInsert: true }
      );
    } catch (error) {
      if (!isDuplicateKey(error)) throw error;
      // Concurrent upsert for the same user: the unique index guarantees a single document.
      const winner = await Wishlist.exists({ userId });
      if (!winner) throw error;
    }
  }

  /** Add is idempotent and reports whether this call inserted the product ID. */
  async addProduct(userId: mongoose.Types.ObjectId, productId: mongoose.Types.ObjectId): Promise<boolean> {
    await this.ensureUser(userId);
    const result = await Wishlist.updateOne(
      { userId, productIds: { $ne: productId } },
      { $addToSet: { productIds: productId } }
    );
    return (result.modifiedCount ?? (result as any).nModified ?? 0) > 0;
  }

  /** Removing an absent item is a successful no-op. */
  async removeProduct(userId: mongoose.Types.ObjectId, productId: mongoose.Types.ObjectId): Promise<boolean> {
    const result = await Wishlist.updateOne(
      { userId, productIds: productId },
      { $pull: { productIds: productId } }
    );
    return (result.modifiedCount ?? (result as any).nModified ?? 0) > 0;
  }

  async getProductIds(userId: mongoose.Types.ObjectId): Promise<mongoose.Types.ObjectId[]> {
    const wishlist = await Wishlist.findOne({ userId }).select({ productIds: 1 }).lean();
    return (wishlist?.productIds || []).map((id: any) => new mongoose.Types.ObjectId(id));
  }
}


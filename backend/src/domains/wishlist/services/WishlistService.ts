import mongoose from "mongoose";
import { Product } from "../../../models/Product";
import { WishlistRepository } from "../repositories/WishlistRepository";

export type WishlistProduct = {
  _id: string;
  name: string;
  category: string;
  price: number;
  image: string | null;
  stock: number;
  reservedStock: number;
  availableStock: number;
  isAvailable: boolean;
};

export type WishlistItem = {
  productId: string;
  product: WishlistProduct | null;
  isAvailable: boolean;
};

export class WishlistService {
  private readonly repository = new WishlistRepository();

  private asObjectId(value: string): mongoose.Types.ObjectId {
    if (!/^[0-9a-fA-F]{24}$/.test(value)) {
      const error: any = new Error("Invalid product ID");
      error.statusCode = 400;
      error.code = "INVALID_PRODUCT_ID";
      throw error;
    }
    return new mongoose.Types.ObjectId(value);
  }

  private toPublicProduct(product: any): WishlistProduct {
    const stock = Number.isFinite(Number(product.stock)) ? Math.max(0, Number(product.stock)) : 0;
    const reservedStock = Number.isFinite(Number(product.reservedStock))
      ? Math.max(0, Number(product.reservedStock))
      : 0;
    const availableStock = Math.max(0, stock - reservedStock);
    const deleted = Boolean(product.deletedAt);
    const isAvailable = !deleted
      && product.isActive !== false
      && product.isSellable !== false
      && product.status !== "draft"
      && availableStock > 0;
    const images = Array.isArray(product.images) ? product.images : [];
    const firstImage = images[0] || {};
    const image = firstImage.variants?.thumb
      || firstImage.variants?.small
      || firstImage.variants?.medium
      || firstImage.variants?.original
      || firstImage.formats?.webp
      || firstImage.formats?.jpg
      || null;

    return {
      _id: String(product._id),
      name: String(product.name || ""),
      category: String(product.category || ""),
      price: Number.isFinite(Number(product.price)) ? Number(product.price) : 0,
      image,
      stock,
      reservedStock,
      availableStock,
      isAvailable,
    };
  }

  private async hydrate(productIds: mongoose.Types.ObjectId[]): Promise<WishlistItem[]> {
    if (!productIds.length) return [];
    const products = await Product.find({ _id: { $in: productIds } })
      .select("_id name category price images stock reservedStock isActive isSellable status deletedAt")
      .lean();
    const byId = new Map(products.map((product: any) => [String(product._id), product]));
    return productIds.map((productId) => {
      const id = String(productId);
      const product = byId.get(id);
      if (!product) return { productId: id, product: null, isAvailable: false };
      const publicProduct = this.toPublicProduct(product);
      return { productId: id, product: publicProduct, isAvailable: publicProduct.isAvailable };
    });
  }

  async get(userId: string): Promise<{ items: WishlistItem[]; count: number }> {
    const ownerId = this.asObjectId(userId);
    const productIds = await this.repository.getProductIds(ownerId);
    const items = await this.hydrate(productIds);
    return { items, count: items.length };
  }

  async add(userId: string, rawProductId: string): Promise<{ added: boolean; item: WishlistItem }> {
    const ownerId = this.asObjectId(userId);
    const productId = this.asObjectId(rawProductId);
    const exists = await Product.exists({ _id: productId });
    if (!exists) {
      const error: any = new Error("Product not found");
      error.statusCode = 404;
      error.code = "PRODUCT_NOT_FOUND";
      throw error;
    }

    const added = await this.repository.addProduct(ownerId, productId);
    const [item] = await this.hydrate([productId]);
    return { added, item };
  }

  async remove(userId: string, rawProductId: string): Promise<{ removed: boolean }> {
    const ownerId = this.asObjectId(userId);
    const productId = this.asObjectId(rawProductId);
    const removed = await this.repository.removeProduct(ownerId, productId);
    return { removed };
  }
}

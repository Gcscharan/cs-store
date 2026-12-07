export type WishlistProduct = {
  _id: string;
  name?: string;
  price?: number;
  image?: string | { url?: string; thumb?: string; secure_url?: string };
  images?: Array<string | { url?: string; thumb?: string; secure_url?: string }>;
  availableStock?: number;
  stock?: number;
  reservedStock?: number;
  isAvailable?: boolean;
};

export type WishlistItem = {
  productId: string;
  isAvailable?: boolean;
  product: WishlistProduct | null;
};

export function getWishlistImageUrl(product: WishlistProduct | null): string {
  const image = product?.image || product?.images?.[0];
  if (typeof image === "string") return image;
  return image?.thumb || image?.url || image?.secure_url || "/placeholder-product.svg";
}

export function isWishlistItemAvailable(item: WishlistItem): boolean {
  const product = item.product;
  if (!product || item.isAvailable === false || product.isAvailable === false) return false;
  return Number(product.availableStock ?? product.stock ?? 0) > 0;
}

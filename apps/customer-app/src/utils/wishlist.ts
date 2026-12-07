export interface WishlistProduct {
  _id: string;
  name: string;
  price: number;
  image?: string | null;
  stock?: number;
  reservedStock?: number;
  availableStock?: number;
  isAvailable: boolean;
}

export interface WishlistItem {
  productId: string;
  product: WishlistProduct | null;
  isAvailable: boolean;
}

export interface WishlistResponse {
  items: WishlistItem[];
  count: number;
}

type WishlistEnvelope = {
  success?: boolean;
  data?: Partial<WishlistResponse>;
  items?: WishlistItem[];
  count?: number;
};

export function normalizeWishlistResponse(response: unknown): WishlistResponse {
  const envelope = (response && typeof response === 'object' ? response : {}) as WishlistEnvelope;
  const payload = envelope.data && typeof envelope.data === 'object' ? envelope.data : envelope;
  const items = Array.isArray(payload.items) ? payload.items : [];
  return {
    items: items.filter((item): item is WishlistItem => !!item && typeof item.productId === 'string'),
    count: Number.isFinite(payload.count) ? Number(payload.count) : items.length,
  };
}

export function isWishlistItemAvailable(item: WishlistItem): boolean {
  return !!item.product && item.isAvailable === true && item.product.isAvailable === true;
}

export interface CartItem {
  productId: string;
  name: string;
  price: number;
  image: string;
  quantity: number;
  /** Physical Product.stock from the authoritative backend record. */
  stock?: number;
  /** Product quantity reserved by active order reservations. */
  reservedStock?: number;
  /** max(0, stock - reservedStock), used for customer availability. */
  availableStock?: number;
  isOutOfStock?: boolean;
  hasInsufficientStock?: boolean;
}

export interface Cart {
  items: CartItem[];
  totalAmount: number;
  itemCount: number;
}

export interface AddToCartRequest {
  productId: string;
  quantity?: number;
}

export interface UpdateCartItemRequest {
  productId: string;
  quantity: number;
}

export interface RemoveFromCartRequest {
  productId: string;
}

export interface CartResponse {
  cart: Cart;
}

export interface CartItemResponse {
  message: string;
  cart: Cart;
}

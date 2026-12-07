import { logger } from '../../../utils/logger';
import { CartRepository } from "../repositories/CartRepository";
import { ProductRepository } from "../repositories/ProductRepository";
import { Cart, CartItem, AddToCartRequest, UpdateCartItemRequest, RemoveFromCartRequest, CartResponse, CartItemResponse } from "../types/CartTypes";
import { formatCartItem, calculateCartTotals } from "../utils/CartUtils";

export class CartService {
  private cartRepository: CartRepository;
  private productRepository: ProductRepository;

  constructor() {
    this.cartRepository = new CartRepository();
    this.productRepository = new ProductRepository();
  }

  private invalidQuantity(message = "Quantity must be a finite number greater than 0") {
    const err: any = new Error(message);
    err.statusCode = 400;
    return err;
  }

  private cartResponseItems(populatedCart: any): CartItem[] {
    return (populatedCart?.items || []).map(formatCartItem);
  }

  async getCart(userId: string): Promise<CartResponse> {
    logger.info('[CartService] getCart - userId:', userId);
    
    // Validate userId before proceeding
    if (!userId || userId === 'undefined' || userId === 'null') {
      logger.info('[CartService] getCart - invalid userId, throwing error');
      throw new Error("Invalid user identifier");
    }

    let cart = await this.cartRepository.findByUserIdWithPopulate(userId);
    logger.info('[CartService] getCart - cart found:', !!cart);
    if (cart) {
      logger.info('[CartService] getCart - cart items count:', cart.items?.length || 0);
    }

    // For GET requests, return empty cart response without creating DB record
    if (!cart) {
      logger.info('[CartService] getCart - no cart found, returning empty response');
      return {
        cart: {
          items: [],
          totalAmount: 0,
          itemCount: 0,
        },
      };
    }

    // First format all items (this will handle out-of-stock products, etc.)
    const originalItems: any[] = cart.items || [];
    const formattedItems: CartItem[] = originalItems.map((item: any) =>
      formatCartItem(item)
    );

    // Treat items whose formatted name is empty as invalid (product deleted by admin)
    const validIndexes: number[] = [];
    const cleanedFormattedItems: CartItem[] = [];

    formattedItems.forEach((fItem: CartItem, index: number) => {
      if (fItem.name) {
        validIndexes.push(index);
        cleanedFormattedItems.push(fItem);
      }
    });

    const hadDeletedItems = cleanedFormattedItems.length !== formattedItems.length;

    if (hadDeletedItems) {
      logger.info('[CartService] getCart - removing items whose products were deleted by admin');
      cart.items = originalItems.filter((_: any, index: number) =>
        validIndexes.includes(index)
      );
    }

    const totals = calculateCartTotals(cleanedFormattedItems);
    cart.total = totals.total;
    cart.itemCount = totals.itemCount;

    if (hadDeletedItems) {
      await this.cartRepository.save(cart);
    }

    const result = {
      cart: {
        items: cleanedFormattedItems,
        totalAmount: totals.total,
        itemCount: totals.itemCount,
      },
    };
    logger.info('[CartService] getCart - returning result with items:', result.cart.items.length);
    logger.info('[CartService] getCart - totalAmount:', result.cart.totalAmount);
    return result;
  }

  async addToCart(userId: string, request: AddToCartRequest): Promise<CartItemResponse> {
    const { productId, quantity = 1 } = request;

    // Validate required fields
    if (!productId) {
      const err: any = new Error("Product ID is required");
      err.statusCode = 400;
      throw err;
    }

    if (typeof quantity !== "number" || !Number.isFinite(quantity) || quantity <= 0) {
      throw this.invalidQuantity();
    }

    // Verify product exists and is available for purchase
    const product = await this.productRepository.findById(productId);
    logger.info("[CART VALIDATION]", {
      productId,
      productFound: !!product,
      isSellable: product?.isSellable,
      deletedAt: product?.deletedAt,
      isActive: product?.isActive,
    });
    if (!product) {
      // Check if product exists but is unavailable
      const { Product } = await import("../../../models/Product");
      const rawProduct = await Product.findById(productId);
      logger.info("[CART VALIDATION] Raw product check:", {
        found: !!rawProduct,
        isSellable: rawProduct?.isSellable,
        deletedAt: rawProduct?.deletedAt,
        isActive: rawProduct?.isActive,
      });
      if (rawProduct) {
        if (rawProduct.deletedAt) {
          const err: any = new Error("Product has been removed");
          err.statusCode = 400;
          throw err;
        }
        if (rawProduct.isSellable === false) {
          const err: any = new Error("Product is currently unavailable");
          err.statusCode = 400;
          throw err;
        }
        if (rawProduct.isActive === false) {
          const err: any = new Error("Product is currently inactive");
          err.statusCode = 400;
          throw err;
        }
      }
      const err: any = new Error("Product not found");
      err.statusCode = 400;
      throw err;
    }

    if ((product as any).isActive === false) {
      const err: any = new Error("Product is currently inactive");
      err.statusCode = 400;
      throw err;
    }

    const stock = Number((product as any).stock || 0);
    const reservedStock = Number((product as any).reservedStock || 0);
    const availableStock = stock - reservedStock;
    // The cart quantity is not a stock reservation, but it must be included in
    // the customer-facing limit so successive adds cannot exceed available stock.
    const existingCart = await this.cartRepository.findByUserId(userId);
    const currentQuantity = (existingCart?.items || []).reduce((sum: number, item: any) =>
      String(item.productId) === String(product._id) ? sum + Number(item.quantity || 0) : sum, 0);
    if (availableStock < currentQuantity + quantity) {
      const err: any = new Error("Insufficient stock");
      err.statusCode = 400;
      throw err;
    }

    // Atomic add to cart
    const cart = await this.cartRepository.atomicAddToCart(
      userId,
      product._id.toString(),
      product.name,
      product.pricePerUnit || product.price, // Use pricePerUnit if available, fallback to price
      typeof product.images[0] === 'string' 
        ? product.images[0] 
        : (product.images[0] as any)?.variants?.thumb 
          || (product.images[0] as any)?.variants?.small 
          || (product.images[0] as any)?.variants?.medium
          || (product.images[0] as any)?.variants?.original
          || "/placeholder-product.svg",
      quantity,
      availableStock
    );

    if (!cart) {
      const err: any = new Error("Insufficient stock");
      err.statusCode = 400;
      throw err;
    }

    // Get cart with populated product details for response
    const populatedCart = await this.cartRepository.findByUserIdWithPopulate(userId);
    const responseItems = this.cartResponseItems(populatedCart);
    const responseTotals = calculateCartTotals(responseItems);

    return {
      message: "Item added to cart",
      cart: {
        items: responseItems,
        totalAmount: responseTotals.total,
        itemCount: responseTotals.itemCount,
      },
    };
  }

  async updateCartItem(userId: string, request: UpdateCartItemRequest): Promise<CartItemResponse> {
    const { productId, quantity } = request;

    // Validate required fields
    if (!productId) {
      const err: any = new Error("Product ID is required");
      err.statusCode = 400;
      throw err;
    }

    if (quantity === undefined || quantity === null) {
      const err: any = new Error("Quantity is required");
      err.statusCode = 400;
      throw err;
    }

    if (typeof quantity !== "number" || !Number.isFinite(quantity)) {
      throw this.invalidQuantity("Quantity must be a finite number");
    }

    // Ensure cart exists and item is present before validating the product
    const existingCart = await this.cartRepository.findByUserId(userId);
    if (!existingCart) {
      const err: any = new Error("Cart not found");
      err.statusCode = 404;
      throw err;
    }

    const existingItem = (existingCart.items || []).find((it: any) =>
      String(it.productId) === String(productId)
    );

    if (!existingItem) {
      const err: any = new Error("Item not found in cart");
      err.statusCode = 404;
      throw err;
    }

    // Verify product exists and has stock (only if quantity > 0)
    if (quantity > 0) {
      const product = await this.productRepository.findById(productId);
      if (!product) {
        const err: any = new Error("Product not found");
        err.statusCode = 400;
        throw err;
      }

      if ((product as any).isActive === false) {
        const err: any = new Error("Product is currently inactive");
        err.statusCode = 400;
        throw err;
      }

      const stock = Number((product as any).stock || 0);
      const reservedStock = Number((product as any).reservedStock || 0);
      const availableStock = stock - reservedStock;
      if (availableStock < quantity) {
        const err: any = new Error("Insufficient stock");
        err.statusCode = 400;
        throw err;
      }
    }

    // Atomic update cart item
    const cart = await this.cartRepository.atomicUpdateCartItem(userId, productId, quantity);
    if (!cart) {
      const err: any = new Error("Cart not found");
      err.statusCode = 404;
      throw err;
    }

    // Get cart with populated product details for response
    const populatedCart = await this.cartRepository.findByUserIdWithPopulate(userId);
    const responseItems = this.cartResponseItems(populatedCart);
    const responseTotals = calculateCartTotals(responseItems);

    return {
      message: "Cart updated",
      cart: {
        items: responseItems,
        totalAmount: responseTotals.total,
        itemCount: responseTotals.itemCount,
      },
    };
  }

  async removeFromCart(userId: string, request: RemoveFromCartRequest): Promise<CartItemResponse> {
    const { productId } = request;

    if (!productId) {
      const err: any = new Error("Product ID is required");
      err.statusCode = 400;
      throw err;
    }

    const existingCart = await this.cartRepository.findByUserId(userId);
    if (!existingCart) {
      const err: any = new Error("Cart not found");
      err.statusCode = 404;
      throw err;
    }

    const hasItem = (existingCart.items || []).some((it: any) =>
      String(it.productId) === String(productId)
    );

    if (!hasItem) {
      const err: any = new Error("Item not found in cart");
      err.statusCode = 404;
      throw err;
    }

    // Atomic remove from cart
    const cart = await this.cartRepository.atomicRemoveFromCart(userId, productId);
    if (!cart) {
      const err: any = new Error("Cart not found");
      err.statusCode = 404;
      throw err;
    }

    // Get cart with populated product details for response
    const populatedCart = await this.cartRepository.findByUserIdWithPopulate(userId);
    const responseItems = this.cartResponseItems(populatedCart);
    const responseTotals = calculateCartTotals(responseItems);

    return {
      message: "Item removed from cart",
      cart: {
        items: responseItems,
        totalAmount: responseTotals.total,
        itemCount: responseTotals.itemCount,
      },
    };
  }

  async clearCart(userId: string): Promise<CartItemResponse> {
    const existingCart = await this.cartRepository.findByUserId(userId);
    if (!existingCart) {
      const err: any = new Error("Cart not found");
      err.statusCode = 404;
      throw err;
    }

    // Atomic clear cart
    const cart = await this.cartRepository.atomicClearCart(userId);
    if (!cart) {
      const err: any = new Error("Cart not found");
      err.statusCode = 404;
      throw err;
    }

    // Get cart with populated product details for response (will be empty after clear)
    const populatedCart = await this.cartRepository.findByUserIdWithPopulate(userId);
    const responseItems = this.cartResponseItems(populatedCart);
    const responseTotals = calculateCartTotals(responseItems);

    return {
      message: "Cart cleared",
      cart: {
        items: responseItems,
        totalAmount: responseTotals.total,
        itemCount: responseTotals.itemCount,
      },
    };
  }
}

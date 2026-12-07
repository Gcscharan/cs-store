import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { RootState } from "../store";
import { setCart } from "../store/slices/cartSlice";
import { useGetCartQuery } from "../store/api";

export const useCartPersistence = () => {
  const dispatch = useDispatch();
  const { isAuthenticated, user } = useSelector(
    (state: RootState) => state.auth
  );

  // Only fetch cart for customer and admin roles, not delivery
  const shouldFetchCart = isAuthenticated && user?.role === "customer" && !user?.isAdmin;

  // Fetch cart from backend for authenticated users (not delivery users)
  const {
    data: backendCart,
    isLoading: isLoadingCart,
    error: cartError,
  } = useGetCartQuery(undefined, {
    skip: !shouldFetchCart,
  });

  // Load cart from backend when data is available
  useEffect(() => {
    if (isAuthenticated && backendCart && !isLoadingCart) {
      console.log("🛒 Loading cart from MongoDB backend:", backendCart);
      
      // Backend returns { cart: { items, totalAmount, itemCount } }. Keep the
      // server's availability fields: cart and checkout must account for
      // reserved stock, not only physical stock.
      const cartData = backendCart.cart || backendCart;
      
      dispatch(
        setCart({
          items: (cartData.items || []).map((item: any) => {
            const productId = item?.productId;
            const id = productId && typeof productId === "object"
              ? productId._id || productId.id
              : productId;
            const numericField = (value: unknown): number | undefined => {
              if (value === null || value === undefined || value === "") return undefined;
              const parsed = Number(value);
              return Number.isFinite(parsed) && parsed >= 0 ? parsed : undefined;
            };
            return {
              id: String(id || ""),
              name: String(item?.name || productId?.name || "Product"),
              price: Number.isFinite(Number(item?.price)) ? Number(item.price) : 0,
              quantity: Number.isFinite(Number(item?.quantity)) ? Number(item.quantity) : 0,
              // Backend sends image as string URL; normalize if needed.
              image: item?.image || "/placeholder-product.svg",
              stock: numericField(item?.stock),
              reservedStock: numericField(item?.reservedStock),
              availableStock: numericField(item?.availableStock),
              isOutOfStock: typeof item?.isOutOfStock === "boolean" ? item.isOutOfStock : undefined,
              hasInsufficientStock: typeof item?.hasInsufficientStock === "boolean" ? item.hasInsufficientStock : undefined,
            };
          }).filter((item: any) => item.id),
          total: cartData.totalAmount || 0,
          itemCount: cartData.itemCount || 0,
        })
      );
    }
  }, [isAuthenticated, backendCart, isLoadingCart, dispatch]);

  return {
    isLoadingCart,
    cartError,
  };
};

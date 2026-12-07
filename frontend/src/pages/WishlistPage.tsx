import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Heart, ShoppingCart, Trash2 } from "lucide-react";
import {
  useAddToCartMutation,
  useGetWishlistQuery,
  useRemoveWishlistItemMutation,
} from "../store/api";
import { useToast } from "../components/AccessibleToast";
import { getWishlistImageUrl, isWishlistItemAvailable, type WishlistItem } from "../utils/wishlist";

const WishlistPage = () => {
  const navigate = useNavigate();
  const { success, error } = useToast();
  const { currentData, isLoading, isFetching, isError, refetch } = useGetWishlistQuery();
  const [removeWishlistItem, { isLoading: isRemoving }] = useRemoveWishlistItemMutation();
  const [addToCart, { isLoading: isAdding }] = useAddToCartMutation();
  const [pendingProductId, setPendingProductId] = useState<string | null>(null);

  const items = (currentData?.items || []) as WishlistItem[];

  const removeItem = async (productId: string) => {
    setPendingProductId(productId);
    try {
      await removeWishlistItem(productId).unwrap();
      success("Removed from wishlist");
    } catch {
      error("Unable to remove item", "Please try again.");
    } finally {
      setPendingProductId(null);
    }
  };

  const addItemToCart = async (item: WishlistItem) => {
    const product = item.product;
    if (!product || !isWishlistItemAvailable(item)) return;
    setPendingProductId(item.productId);
    try {
      await addToCart({ productId: item.productId, quantity: 1 }).unwrap();
      success(`${product.name || "Product"} added to cart`);
    } catch (cartError: any) {
      const message = cartError?.data?.message || cartError?.data?.error;
      error("Unable to add to cart", message || "Please try again.");
    } finally {
      setPendingProductId(null);
    }
  };

  return (
    <main className="min-h-screen bg-gray-50 px-4 py-8 pb-24">
      <div className="mx-auto max-w-5xl">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="mb-5 inline-flex items-center gap-2 text-sm font-medium text-gray-600 hover:text-gray-900"
        >
          <ArrowLeft className="h-4 w-4" /> Back
        </button>
        <header className="mb-6 flex items-center gap-3">
          <Heart className="h-7 w-7 fill-red-500 text-red-500" aria-hidden="true" />
          <div>
            <h1 className="text-2xl font-bold text-gray-900">My Wishlist</h1>
            <p className="text-sm text-gray-600">Products saved to your account</p>
          </div>
          {typeof currentData?.count === "number" && (
            <span className="ml-auto rounded-full bg-white px-3 py-1 text-sm text-gray-700 shadow-sm">
              {currentData.count} {currentData.count === 1 ? "item" : "items"}
            </span>
          )}
        </header>

        {(isLoading || (isFetching && !currentData)) && (
          <div className="rounded-xl bg-white p-8 text-center text-gray-600" role="status">
            Loading wishlist…
          </div>
        )}

        {isError && (
          <div className="rounded-xl bg-white p-8 text-center shadow-sm" role="alert">
            <p className="text-gray-700">Your wishlist could not be loaded.</p>
            <button type="button" onClick={() => void refetch()} className="mt-4 rounded-lg bg-blue-600 px-4 py-2 font-medium text-white hover:bg-blue-700">
              Retry
            </button>
          </div>
        )}

        {!isLoading && !isError && items.length === 0 && (
          <div className="rounded-xl bg-white px-6 py-14 text-center shadow-sm">
            <Heart className="mx-auto mb-4 h-12 w-12 text-gray-300" aria-hidden="true" />
            <h2 className="text-lg font-semibold text-gray-900">Your wishlist is empty</h2>
            <p className="mt-2 text-gray-600">Save products from their product pages to find them here.</p>
            <Link to="/products" className="mt-5 inline-flex rounded-lg bg-blue-600 px-5 py-2.5 font-medium text-white hover:bg-blue-700">
              Browse products
            </Link>
          </div>
        )}

        {!isError && items.length > 0 && (
          <ul className="space-y-3" aria-busy={isFetching}>
            {items.map((item) => {
              const product = item.product;
              const available = isWishlistItemAvailable(item);
              const busy = pendingProductId === item.productId && (isRemoving || isAdding);
              return (
                <li key={item.productId} className="flex flex-col gap-4 rounded-xl bg-white p-4 shadow-sm sm:flex-row sm:items-center">
                  <Link to={product ? `/product/${product._id}` : "/products"} className="flex min-w-0 flex-1 items-center gap-4">
                    <img
                      src={getWishlistImageUrl(product)}
                      alt={product?.name || "Unavailable product"}
                      className="h-20 w-20 shrink-0 rounded-lg bg-gray-100 object-cover"
                      loading="lazy"
                    />
                    <div className="min-w-0">
                      <h2 className="truncate font-semibold text-gray-900">{product?.name || "Product no longer available"}</h2>
                      {product ? (
                        <>
                          <p className="mt-1 font-semibold text-gray-900">₹{Number(product.price || 0).toFixed(2)}</p>
                          <p className={`mt-1 text-sm ${available ? "text-green-700" : "text-amber-700"}`}>
                            {available ? `${Number(product.availableStock ?? product.stock)} available` : "Currently unavailable"}
                          </p>
                        </>
                      ) : (
                        <p className="mt-1 text-sm text-amber-700">This product is no longer available.</p>
                      )}
                    </div>
                  </Link>
                  <div className="flex gap-2 sm:justify-end">
                    <button
                      type="button"
                      onClick={() => void addItemToCart(item)}
                      disabled={!available || busy}
                      className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-gray-300 sm:flex-none"
                    >
                      <ShoppingCart className="h-4 w-4" />
                      {busy && isAdding ? "Adding…" : "Add to cart"}
                    </button>
                    <button
                      type="button"
                      onClick={() => void removeItem(item.productId)}
                      disabled={busy}
                      aria-label={`Remove ${product?.name || "product"} from wishlist`}
                      className="inline-flex items-center justify-center rounded-lg border border-gray-300 px-3 py-2 text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </main>
  );
};

export default WishlistPage;

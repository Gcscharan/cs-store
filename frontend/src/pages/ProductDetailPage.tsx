import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { useParams, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ShoppingCart,
  Heart,
  Send,
  Share2,
  Star,
  Truck,
  RotateCcw,
  CreditCard,
  Shield,
} from "lucide-react";
import { useGetProductByIdQuery } from "../store/api";
import { useAddToCartMutation, useGetSimilarProductsQuery, useGetProductReviewsQuery, useCreateProductReviewMutation, useGetWishlistQuery, useAddWishlistItemMutation, useRemoveWishlistItemMutation } from "../store/api";
import { useSelector, useDispatch } from "react-redux";
import { RootState } from "../store";
import { addToCart, setCart } from "../store/slices/cartSlice";
import { useToast } from "../components/AccessibleToast";
import { useCartFeedback } from "../contexts/CartFeedbackContext";
import OptimizedImage from "../components/OptimizedImage";
import SkeletonProductDetail from "../components/SkeletonProductDetail";
import { useLanguage } from "../contexts/LanguageContext";
import { getAvailableProductQuantity } from "../utils/productAvailability";

const ProductDetailPage = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const cart = useSelector((state: RootState) => state.cart);
  const auth = useSelector((state: RootState) => state.auth);
  const { language } = useLanguage();
  const [addToCartMutation, { isLoading: isAddingToCart }] =
    useAddToCartMutation();
  const { success, error: showError } = useToast();
  const [quantity, setQuantity] = useState(1);
  const [showLoginPopup, setShowLoginPopup] = useState(false);
  
  // Helper to get translated product name with fallback
  const getTranslatedName = (product: any): string => {
    if (product?.nameTranslations && product.nameTranslations[language]) {
      return product.nameTranslations[language];
    }
    return product?.nameTranslations?.en || product?.name || "Product";
  };
  
  // Cart feedback
  const { triggerGlobalConfirmation } = useCartFeedback();

  // Review state — real reviews from the backend (GET /products/:id/reviews).
  const [reviewPage, setReviewPage] = useState(1);
  useEffect(() => setReviewPage(1), [id]);
  const {
    currentData: reviewsData,
    isLoading: isLoadingReviews,
    isFetching: isFetchingReviews,
    isError: isReviewsError,
    refetch: refetchReviews,
  } = useGetProductReviewsQuery(
    { productId: id || "", page: reviewPage, limit: 10 },
    { skip: !id },
  );
  const [createProductReview] = useCreateProductReviewMutation();
  const reviews = (reviewsData?.reviews || []).map((r: any) => ({
    id: r._id,
    customerName: r.user?.name || "Customer",
    rating: r.rating,
    text: r.comment || "",
    images: Array.isArray(r.images) ? r.images : [],
    date: r.createdAt ? new Date(r.createdAt).toLocaleDateString() : "",
  }));
  const reviewStats = reviewsData?.stats;

  const [newReview, setNewReview] = useState({
    rating: 0,
    text: "",
  });

  const [isSubmitting, setIsSubmitting] = useState(false);

  // Check if it's a fallback product ID (starts with "fallback-")
  const isFallbackProduct = id?.startsWith("fallback-") || false;
  const isCustomer = auth.user?.role === "customer";
  const { currentData: wishlistData, isFetching: isLoadingWishlist } = useGetWishlistQuery(undefined, {
    skip: !auth.isAuthenticated || !isCustomer || isFallbackProduct,
  });
  const [addWishlistItem, { isLoading: isAddingWishlistItem }] = useAddWishlistItemMutation();
  const [removeWishlistItem, { isLoading: isRemovingWishlistItem }] = useRemoveWishlistItemMutation();
  const wishlistProductIds = new Set((wishlistData?.items || []).map((item: any) => String(item.productId)));
  const isWishlisted = Boolean(id && wishlistProductIds.has(String(id)));

  // Debug logging
  console.log("ProductDetailPage - Product ID:", id);
  console.log("ProductDetailPage - Is fallback product:", isFallbackProduct);

  // Fetch product from API (skip if fallback product)
  const {
    data: product,
    isLoading,
    error,
  } = useGetProductByIdQuery(id!, {
    skip: !id,
  });

  // Debug logging for product payload
  useEffect(() => {
    console.log("[ProductDetailPage] product payload:", product);
    if (product && (!product.name || !product.images || product.images.length === 0)) {
      console.warn("[ProductDetailPage] Missing critical product data:", {
        hasName: !!product?.name,
        hasImages: !!product?.images,
        imageCount: product?.images?.length,
        productId: id
      });
    }
  }, [product, id]);

  // Debug logging for API response
  console.log("ProductDetailPage - API Response:", {
    product,
    isLoading,
    error,
  });

  // Fetch similar products from API (skip if fallback product)
  const {
    data: similarProductsData,
    isLoading: isLoadingSimilar,
    error: similarError,
  } = useGetSimilarProductsQuery(
    { id: id || "", limit: 4 },
    {
      skip: !id || isFallbackProduct,
    }
  );

  // Safe similar products with defaults
  const similarProducts = similarProductsData?.products || [];
  const availableQuantity = product ? getAvailableProductQuantity(product) : 0;

  const handleAddToCart = async () => {
    if (!product) return;

    // Block adding to cart when product is out of stock
    if (availableQuantity <= 0) {
      showError("Out of Stock", "This item is currently out of stock.");
      return;
    }

    // Check if user is authenticated
    if (!auth.isAuthenticated) {
      navigate("/login");
      return;
    }

    try {
      // Add to Redux store immediately for UI feedback
      const translatedName = getTranslatedName(product);
      dispatch(
        addToCart({
          id: product?._id || product?.id || "",
          name: translatedName,
          price: product?.price || 0,
          quantity: quantity,
          image: product?.images?.[0]?.thumb || "/placeholder-product.svg",
        })
      );

      // Call backend API
      const result = await addToCartMutation({
        productId: product?._id || product?.id || "",
        quantity: quantity,
      }).unwrap();

      // Update Redux store with backend response
      if (result.cart) {
        dispatch(
          setCart({
            items: result.cart.items,
            total: result.cart.total,
            itemCount: result.cart.itemCount,
          })
        );
      }

      // ✅ Trigger Global Amazon-style confirmation bar
      const productImage = product?.images?.[0]?.thumb || "/placeholder-product.svg";
      const updatedCartCount = result.cart?.items?.length || cart.items.length;
      const updatedCartTotal = result.cart?.total || (cart.total + ((product?.price || 0) * quantity));
      triggerGlobalConfirmation(translatedName, productImage, updatedCartCount, updatedCartTotal);
      
      // Show success toast
      success(`✅ Successfully added ${translatedName} to cart`);
      console.log(`Successfully added ${quantity} ${translatedName} to cart`);
    } catch (error: any) {
      console.error("Failed to add to cart:", error);

      // Handle specific error cases with toast notifications
      if (
        error?.data?.error === "Access token required" ||
        error?.status === 401
      ) {
        setShowLoginPopup(true);
      } else if (
        error?.data?.error === "Product not found" ||
        error?.status === 404
      ) {
        showError("Product Not Found", "This product is no longer available.");
      } else if (
        error?.data?.error === "Insufficient stock" ||
        error?.data?.error === "Insufficient stock available" ||
        error?.data?.message?.includes("available") ||
        error?.data?.message?.includes("stock")
      ) {
        const available = error?.data?.availableStock;
        showError("Out of Stock", available !== undefined
          ? `Only ${available} item(s) available`
          : "This item is currently out of stock.");
        if (available !== undefined) setQuantity(Math.min(quantity, available));
      } else if (error?.status === 403) {
        showError(
          "Access Denied",
          "You don't have permission to perform this action."
        );
      } else {
        showError("Unable to add to cart", "Please try again.");
      }
    }
  };

  const handleWishlist = async () => {
    if (!id || !product || isFallbackProduct) return;
    if (!auth.isAuthenticated) {
      setShowLoginPopup(true);
      return;
    }
    if (!isCustomer) {
      showError("Wishlist unavailable", "Only customer accounts can save products.");
      return;
    }
    try {
      if (isWishlisted) {
        await removeWishlistItem(String(id)).unwrap();
        success("Removed from wishlist");
      } else {
        await addWishlistItem(String(id)).unwrap();
        success("Added to wishlist");
      }
    } catch (wishlistError: any) {
      if (wishlistError?.status === 401) {
        setShowLoginPopup(true);
        return;
      }
      showError(
        isWishlisted ? "Unable to remove from wishlist" : "Unable to save product",
        "Please try again."
      );
    }
  };

  const handleShare = () => {
    const translatedName = getTranslatedName(product);
    console.log(`Sharing ${translatedName}!`);
    // Implement share functionality here
    if (navigator.share) {
      navigator.share({
        title: translatedName,
        text: `Check out this ${translatedName} from Vyapara Setu!`,
        url: window.location.href,
      });
    } else {
      // Fallback for browsers that don't support Web Share API
      navigator.clipboard.writeText(window.location.href);
      alert("Link copied to clipboard!");
    }
  };

  // Review handling — submits to the real reviews API (POST /products/:id/reviews).
  const handleSubmitReview = async () => {
    if (newReview.rating === 0 || !newReview.text.trim()) {
      showError("Incomplete review", "Please select a rating and write a review.");
      return;
    }

    if (!auth.isAuthenticated) {
      setShowLoginPopup(true);
      return;
    }

    setIsSubmitting(true);
    try {
      await createProductReview({
        productId: id || "",
        rating: newReview.rating,
        comment: newReview.text.trim(),
      }).unwrap();

      setNewReview({ rating: 0, text: "" });
      success("Review submitted", "Thanks for sharing your feedback!");
      // RTK invalidates the Review tag → the list refetches automatically.
    } catch (err: any) {
      console.error("Error submitting review:", err);
      if (err?.status === 401) {
        setShowLoginPopup(true);
      } else if (err?.status === 409 || err?.data?.error?.code === "DUPLICATE_REVIEW") {
        showError("Already reviewed", "You've already reviewed this product.");
      } else {
        showError("Could not submit review", err?.data?.error?.message || "Please try again.");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSimilarProductClick = (similarProduct: any) => {
    const productId = similarProduct.id || similarProduct._id;
    if (productId) {
      window.location.assign(`/product/${productId}`);
    }
  };

  // Show skeleton while loading
  if (isLoading) {
    return <SkeletonProductDetail />;
  }

  // Show fallback product message
  if (isFallbackProduct) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center max-w-md mx-auto p-6">
          <div className="mb-6">
            <div className="w-24 h-24 mx-auto mb-4 bg-gray-200 rounded-full flex items-center justify-center">
              <span className="text-4xl">🔍</span>
            </div>
            <h1 className="text-2xl font-bold text-gray-900 mb-2">
              Product Not Available
            </h1>
            <p className="text-gray-600 mb-6">
              This product is currently unavailable. Please check out our other
              amazing products.
            </p>
          </div>
          <button
            onClick={() => navigate("/products")}
            className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition-colors"
          >
            Browse Products
          </button>
        </div>
      </div>
    );
  }

  // Show loading state
  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading product...</p>
        </div>
      </div>
    );
  }

  // Show error state
  if (error || !product) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-600">Product not found or failed to load.</p>
          <button
            onClick={() => navigate("/")}
            className="mt-4 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
          >
            Go Back Home
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex items-center space-x-4">
            <button
              onClick={() => navigate(-1)}
              className="p-2 hover:bg-gray-100 rounded-full transition-colors"
            >
              <ArrowLeft className="h-6 w-6 text-gray-600" />
            </button>
            <h1 className="text-xl font-semibold text-gray-900">
              Product Details
            </h1>
          </div>
        </div>
      </div>

      {/* Product Content */}
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Product Media */}
          <div className="space-y-4">
            <div className="relative">
              {(() => {
                const firstImage = product?.images?.[0];
                return firstImage ? (
                  <OptimizedImage
                    image={firstImage}
                    size="large"
                    alt={getTranslatedName(product)}
                    className="w-full aspect-square rounded-xl"
                    priority={true}
                    productId={product?._id}
                    debug={false}
                  />
                ) : (
                  <div className="aspect-square bg-gray-200 rounded-xl flex items-center justify-center">
                    <span className="text-gray-500">No Image Available</span>
                  </div>
                );
              })()}

              {/* Overlay Icons */}
              <div className="absolute top-4 right-4 flex space-x-2">
                <motion.button
                  type="button"
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                  onClick={() => void handleWishlist()}
                  disabled={!product || isLoadingWishlist || isAddingWishlistItem || isRemovingWishlistItem || isFallbackProduct}
                  aria-label={isWishlisted ? "Remove from wishlist" : "Add to wishlist"}
                  title={isWishlisted ? "Remove from wishlist" : "Add to wishlist"}
                  aria-pressed={isWishlisted}
                  className="p-2 bg-white/80 backdrop-blur-sm rounded-full shadow-lg hover:bg-white transition-colors disabled:opacity-60"
                >
                  <Heart className={`h-5 w-5 transition-colors ${isWishlisted ? "fill-red-500 text-red-500" : "text-gray-600 hover:text-red-500"}`} />
                </motion.button>

                <motion.button
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                  onClick={handleShare}
                  className="p-2 bg-white/80 backdrop-blur-sm rounded-full shadow-lg hover:bg-white transition-colors"
                >
                  <Share2 className="h-5 w-5 text-gray-600 hover:text-blue-500 transition-colors" />
                </motion.button>
              </div>
            </div>

            {/* Add to Cart Section - Below product image */}
            <div className="bg-white rounded-xl shadow-lg p-6">

            {/* Product Videos */}
            {(() => {
              const videos = product?.videos || (product?.video ? [product.video] : []);
              if (!videos.length) return null;
              return (
                <div className="mb-4">
                  <h3 className="text-sm font-semibold text-gray-700 mb-2">Product Videos</h3>
                  <div className="space-y-3">
                    {videos.map((v: any, i: number) => {
                      const url = typeof v === 'string' ? v : v?.url;
                      if (!url) return null;
                      return (
                        <video
                          key={i}
                          src={url}
                          controls
                          muted
                          playsInline
                          className="w-full rounded-lg border border-gray-200 max-h-64 object-cover bg-black"
                          poster={typeof v === 'object' ? v?.thumbnail : undefined}
                        />
                      );
                    })}
                  </div>
                </div>
              );
            })()}

              <div className="space-y-4">
                {/* Quantity Input */}
                <div className="flex items-center space-x-4">
                  <span className="text-sm font-medium text-gray-700">
                    Quantity:
                  </span>
                  <input
                    type="number"
                    min="1"
                    max={availableQuantity || 1}
                    value={quantity}
                    onChange={(e) => {
                      const value = parseInt(e.target.value) || 1;
                      const maxStock = availableQuantity || 1;
                      setQuantity(Math.min(Math.max(1, value), maxStock));
                    }}
                    className="w-16 px-3 py-2 text-center border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                  />
                  {availableQuantity > 0 && availableQuantity <= 5 && (
                    <span className="text-xs font-medium text-orange-600 bg-orange-50 px-2 py-1 rounded-full">
                      Only {availableQuantity} left!
                    </span>
                  )}
                </div>

                {/* Action Buttons */}
                <div className="flex flex-col sm:flex-row gap-3">
                  {/* Add to Cart Button */}
                  <button
                    onClick={handleAddToCart}
                    disabled={availableQuantity <= 0 || isAddingToCart}
                    className="bg-blue-600 text-white py-4 px-8 rounded-xl hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center space-x-3 shadow-lg hover:shadow-xl font-semibold text-lg flex-1"
                  >
                    <ShoppingCart className="h-6 w-6" />
                    <span>
                      {availableQuantity <= 0
                        ? "Out of Stock"
                        : isAddingToCart
                        ? "Adding..."
                        : "Add to Cart"}
                    </span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Product Info */}
          <div className="space-y-6">
            {/* Product Name */}
            <div>
              <h1 className="text-3xl font-bold text-gray-900 mb-2">
                {getTranslatedName(product)}
              </h1>

              {/* Rating */}
              <div className="flex items-center space-x-2 mb-4">
                <div className="flex items-center">
                  {[...Array(5)].map((_, i) => (
                    <Star
                      key={i}
                      className={`h-5 w-5 ${
                        i < Math.floor(product?.rating || 4.5)
                          ? "text-yellow-400 fill-current"
                          : "text-gray-300"
                      }`}
                    />
                  ))}
                </div>
                <span className="text-sm text-gray-600">
                  {(product?.rating || 4.5)} ({product?.reviews || 128} reviews)
                </span>
              </div>
            </div>

            {/* Price */}
            <div className="flex items-center space-x-4">
              <span className="text-3xl font-bold text-gray-900">
                ₹{product?.price || 0}
              </span>
              {(product?.mrp || 0) > (product?.price || 0) && (
                <>
                  <span className="text-xl text-gray-500 line-through">
                    ₹{product?.mrp || 0}
                  </span>
                  <span className="bg-green-100 text-green-800 px-3 py-1 rounded-full text-sm font-medium">
                    Save ₹{(product?.mrp || 0) - (product?.price || 0)}
                  </span>
                </>
              )}
            </div>

            {/* Weight */}
            {(product?.weight || 0) > 0 && (
              <div className="text-lg text-gray-600">
                <span className="font-medium">Weight:</span> {product?.weight || 0}g
              </div>
            )}

            {/* Description */}
            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                Description
              </h3>
              <p className="text-gray-700 leading-relaxed">
                {product?.description || "No description available"}
              </p>
            </div>

            {/* Delivery Info */}
            <div className="bg-green-50 border border-green-200 rounded-lg p-4">
              <div className="flex items-center space-x-3">
                <Truck className="h-6 w-6 text-green-600" />
                <div>
                  <p className="font-medium text-green-900">Free Delivery</p>
                  <p className="text-sm text-green-700">
                    Estimated delivery: {product?.deliveryDate || "2-3 days"}
                  </p>
                </div>
              </div>
            </div>

            {/* Policy Info */}
            <div className="space-y-3">
              <div className="flex items-center space-x-3">
                <RotateCcw className="h-5 w-5 text-gray-500" />
                <span className="text-gray-700">No Return</span>
              </div>
              <div className="flex items-center space-x-3">
                <CreditCard className="h-5 w-5 text-gray-500" />
                <span className="text-gray-700">Cash on Delivery</span>
              </div>
              <div className="flex items-center space-x-3">
                <Shield className="h-5 w-5 text-blue-500" />
                <span className="text-gray-700 font-medium">
                  Vyapara Setu Assured
                </span>
              </div>
            </div>

            {/* Stock Status */}
            <div className="flex items-center space-x-2">
              <div
                className={`w-3 h-3 rounded-full ${
                  availableQuantity > 0 ? "bg-green-500" : "bg-red-500"
                }`}
              ></div>
              <span
                className={`text-sm font-medium ${
                  availableQuantity > 0 ? "text-green-700" : "text-red-700"
                }`}
              >
                {availableQuantity > 0 ? `In Stock (${availableQuantity})` : "Out of Stock"}
              </span>
            </div>
          </div>
        </div>

        {/* Customer Reviews */}
        <div className="mt-16">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">
            Customer Reviews
            {reviewStats && reviewStats.totalReviews > 0 && (
              <span className="ml-3 text-base font-normal text-gray-600">
                ★ {Number(reviewStats.averageRating).toFixed(1)} ·{" "}
                {reviewStats.totalReviews} review
                {reviewStats.totalReviews === 1 ? "" : "s"}
              </span>
            )}
          </h2>

          {/* Review Submission Form */}
          <div className="bg-white rounded-xl shadow-lg p-6 mb-8">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              Write a Review
            </h3>

            <div className="space-y-4">
              {/* Rating */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Rating *
                </label>
                <div className="flex space-x-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      onClick={() =>
                        setNewReview((prev) => ({ ...prev, rating: star }))
                      }
                      className="p-1"
                    >
                      <Star
                        className={`h-6 w-6 ${
                          star <= newReview.rating
                            ? "text-yellow-400 fill-current"
                            : "text-gray-300"
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>

              {/* Review Text */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Your Review *
                </label>
                <textarea
                  value={newReview.text}
                  onChange={(e) =>
                    setNewReview((prev) => ({ ...prev, text: e.target.value }))
                  }
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                  rows={4}
                  placeholder="Share your experience with this product..."
                />
              </div>

              {/* Submit Button */}
              <div className="flex justify-end">
                <button
                  onClick={handleSubmitReview}
                  disabled={isSubmitting}
                  className="flex items-center space-x-2 bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
                >
                  <Send className="h-4 w-4" />
                  <span>
                    {isSubmitting ? "Submitting..." : "Submit Review"}
                  </span>
                </button>
              </div>
            </div>
          </div>

          {/* Existing Reviews */}
          <div className="space-y-6">
            {isLoadingReviews || isFetchingReviews ? (
              <div className="text-center py-8 text-gray-500">Loading reviews...</div>
            ) : isReviewsError ? (
              <div className="bg-white rounded-xl shadow p-6 text-center text-gray-600">
                <p>Reviews could not be loaded.</p>
                <button
                  type="button"
                  onClick={() => void refetchReviews()}
                  className="mt-3 text-blue-600 hover:text-blue-800 font-medium"
                >
                  Retry
                </button>
              </div>
            ) : reviews.length === 0 ? (
              <div className="bg-white rounded-xl shadow p-6 text-center text-gray-500">
                No reviews yet. Be the first to review this product!
              </div>
            ) : (
              reviews.map((review: any) => (
              <div
                key={review.id}
                className="bg-white rounded-xl shadow-lg p-6"
              >
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <h4 className="font-semibold text-gray-900">
                      {review.customerName}
                    </h4>
                    <div className="flex items-center space-x-1 mt-1">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <Star
                          key={star}
                          className={`h-4 w-4 ${
                            star <= review.rating
                              ? "text-yellow-400 fill-current"
                              : "text-gray-300"
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                  <span className="text-sm text-gray-500">{review.date}</span>
                </div>

                <p className="text-gray-700 mb-4">{review.text}</p>

                {/* Review Images */}
                {review.images.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {review.images.map((image: string, index: number) => (
                      <img
                        key={index}
                        src={image}
                        alt={`Review image ${index + 1}`}
                        className="w-20 h-20 object-cover rounded-lg"
                      />
                    ))}
                  </div>
                )}
              </div>
              ))
            )}
          </div>
          {reviewsData?.pagination?.totalPages > 1 && !isReviewsError && (
            <nav className="mt-6 flex items-center justify-center gap-4" aria-label="Review pages">
              <button
                type="button"
                onClick={() => setReviewPage((page) => Math.max(1, page - 1))}
                disabled={reviewPage <= 1 || isFetchingReviews}
                className="rounded border px-4 py-2 disabled:opacity-50"
              >
                Previous
              </button>
              <span className="text-sm text-gray-600">
                Page {reviewsData.pagination.currentPage} of {reviewsData.pagination.totalPages}
              </span>
              <button
                type="button"
                onClick={() => setReviewPage((page) => Math.min(reviewsData.pagination.totalPages, page + 1))}
                disabled={reviewPage >= reviewsData.pagination.totalPages || isFetchingReviews}
                className="rounded border px-4 py-2 disabled:opacity-50"
              >
                Next
              </button>
            </nav>
          )}
        </div>

        {/* Similar Products */}
        <div className="mt-16">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">
            Similar Products
          </h2>

          {isLoadingSimilar ? (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[...Array(4)].map((_, index) => (
                <div
                  key={index}
                  className="bg-white rounded-xl shadow-lg overflow-hidden animate-pulse"
                >
                  <div className="aspect-square bg-gray-200"></div>
                  <div className="p-4">
                    <div className="h-4 bg-gray-200 rounded mb-2"></div>
                    <div className="h-4 bg-gray-200 rounded w-1/2"></div>
                  </div>
                </div>
              ))}
            </div>
          ) : similarError ? (
            <div className="text-center py-8">
              <p className="text-gray-500 text-lg">
                Failed to load similar products. Please try again later.
              </p>
            </div>
          ) : similarProducts.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-gray-500 text-lg">
                No similar products found.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {similarProducts.map((similarProduct: any) => (
                <motion.div
                  key={similarProduct.id || similarProduct._id}
                  whileHover={{ scale: 1.05, y: -5 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => handleSimilarProductClick(similarProduct)}
                  className="bg-white rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 cursor-pointer overflow-hidden group"
                >
                  <div className="aspect-square bg-gray-200 overflow-hidden">
                    <OptimizedImage
                      image={similarProduct.images?.[0] || {
                        variants: {
                          micro: '/placeholder-product.svg',
                          thumb: '/placeholder-product.svg',
                          small: '/placeholder-product.svg',
                          medium: '/placeholder-product.svg',
                          large: '/placeholder-product.svg',
                          original: '/placeholder-product.svg'
                        }
                      }}
                      size="small"
                      alt={similarProduct.name || "Product"}
                      className="w-full h-full"
                      productId={similarProduct.id || similarProduct._id}
                      debug={false}
                    />
                  </div>
                  <div className="p-4">
                    <h3 className="font-semibold text-gray-900 text-sm line-clamp-2 group-hover:text-blue-600 transition-colors">
                      {similarProduct.name || "Unknown Product"}
                    </h3>
                    <div className="flex items-center justify-between mt-2">
                      <span className="text-lg font-bold text-gray-900">
                        ₹{similarProduct.price || 0}
                      </span>
                      <div className="flex items-center">
                        <Star className="h-4 w-4 text-yellow-400 fill-current" />
                        <span className="text-sm text-gray-600 ml-1">
                          {similarProduct.rating || 4.0}
                        </span>
                      </div>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Login Popup Modal */}
      {showLoginPopup && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            className="bg-white rounded-lg p-6 max-w-md w-full mx-4"
          >
            <div className="text-center">
              <div className="text-6xl mb-4">🔒</div>
              <h3 className="text-xl font-semibold text-gray-900 mb-2">
                Login Required
              </h3>
              <p className="text-gray-600 mb-6">
                Please log in to add items to your cart.
              </p>
              <div className="flex space-x-3">
                <button
                  onClick={() => setShowLoginPopup(false)}
                  className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={() => {
                    setShowLoginPopup(false);
                    navigate("/login");
                  }}
                  className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  Login
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
};

export default ProductDetailPage;

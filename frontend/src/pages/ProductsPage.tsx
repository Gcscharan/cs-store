import React, { useState } from "react";
import { useGetProductsQuery } from "../store/api";
import ProductCard from "../components/ProductCard";
import VirtualizedProductGrid from "../components/VirtualizedProductGrid";
import ProductFilters from "../components/ProductFilters";
import SortingDropdown, { SortOption } from "../components/SortingDropdown";
import SkeletonBox from "../components/SkeletonBox";
import { ProductGridSkeleton } from "../components/PageSkeletons";
import { motion } from "framer-motion";
import { useLanguage } from "../contexts/LanguageContext";

const ProductsPage: React.FC = () => {
  const { t } = useLanguage();
  const [sortBy, setSortBy] = useState<SortOption>("newest");
  const [page, setPage] = useState(1);
  const pageSize = 12;
  const [filters, setFilters] = useState({
    category: "",
    minPrice: "",
    maxPrice: "",
    search: "",
    sortBy: "createdAt",
    sortOrder: "desc",
  });
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");

  const { data: productsData, error, isLoading, isFetching, refetch } = useGetProductsQuery({
  search: filters.search || "",
  category: filters.category || "",
  sortBy: filters.sortBy || "createdAt",
  sortOrder: filters.sortOrder || "desc",
  minPrice: filters.minPrice || "",
  maxPrice: filters.maxPrice || "",
  page,
  limit: pageSize,
});

  const products = productsData?.products || [];
  const totalProducts = productsData?.total ?? products.length;
  const totalPages = Math.max(1, productsData?.pagination?.pages ?? productsData?.totalPages ?? 1);

  const handleFiltersChange = (newFilters: any) => {
    setPage(1);
    if (newFilters.sortBy !== filters.sortBy || newFilters.sortOrder !== filters.sortOrder) {
      const mapped: SortOption = newFilters.sortBy === "price"
        ? newFilters.sortOrder === "asc" ? "price_low_high" : "price_high_low"
        : newFilters.sortBy === "-price" ? "price_high_low"
        : newFilters.sortBy === "name" ? "name_asc"
        : newFilters.sortBy === "-name" ? "name_desc"
        : "newest";
      setSortBy(mapped);
    }
    setFilters(newFilters);
  };

  const handleSortChange = (nextSort: SortOption) => {
    setSortBy(nextSort);
    setPage(1);
    const [field, direction] = nextSort === "price_low_high" ? ["price", "asc"]
      : nextSort === "price_high_low" ? ["price", "desc"]
      : nextSort === "popularity" || nextSort === "best_selling" ? ["sales", "desc"]
      : nextSort === "name_asc" ? ["name", "asc"]
      : nextSort === "name_desc" ? ["name", "desc"]
      : nextSort === "rating" ? ["rating", "desc"]
      : ["createdAt", "desc"];
    setFilters((current) => ({ ...current, sortBy: field, sortOrder: direction }));
  };

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center py-12">
            <div className="text-red-500 text-lg font-medium mb-4">
              {t("products.failedToLoad")}
            </div>
            <p className="text-gray-600 mb-6">
              {t("products.errorLoading")}
            </p>
            <button
              onClick={() => refetch()}
              className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition-colors"
            >
              {t("common.retry")}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">{t("products.title")}</h1>
          <p className="text-gray-600">{t("products.subtitle")}</p>
        </div>

        {/* Filters and Search */}
        <div className="mb-8">
          <ProductFilters
            filters={filters}
            onFiltersChange={handleFiltersChange}
          />
        </div>

        {/* Results Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-6">
          <div className="mb-4 sm:mb-0">
            {/* div (not p) so the loading SkeletonBox <div> is valid HTML nesting */}
            <div className="text-sm text-gray-600">
              {isLoading ? <SkeletonBox height={14} width={140} /> : t("products.productsFound", { count: totalProducts })}
            </div>
          </div>
          <div className="flex items-center space-x-4">
            <SortingDropdown
              currentSort={sortBy}
              onSortChange={handleSortChange}
            />
            <div className="flex border border-gray-300 rounded-lg">
              <button
                onClick={() => setViewMode("grid")}
                className={`p-2 ${
                  viewMode === "grid"
                    ? "bg-blue-600 text-white"
                    : "text-gray-600 hover:bg-gray-100"
                }`}
              >
                <svg
                  className="w-5 h-5"
                  fill="currentColor"
                  viewBox="0 0 20 20"
                >
                  <path d="M5 3a2 2 0 00-2 2v2a2 2 0 002 2h2a2 2 0 002-2V5a2 2 0 00-2-2H5zM5 11a2 2 0 00-2 2v2a2 2 0 002 2h2a2 2 0 002-2v-2a2 2 0 00-2-2H5zM11 5a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V5zM11 13a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
                </svg>
              </button>
              <button
                onClick={() => setViewMode("list")}
                className={`p-2 ${
                  viewMode === "list"
                    ? "bg-blue-600 text-white"
                    : "text-gray-600 hover:bg-gray-100"
                }`}
              >
                <svg
                  className="w-5 h-5"
                  fill="currentColor"
                  viewBox="0 0 20 20"
                >
                  <path
                    fillRule="evenodd"
                    d="M3 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1z"
                    clipRule="evenodd"
                  />
                </svg>
              </button>
            </div>
          </div>
        </div>

        {/* Products Grid/List */}
        {isLoading ? (
          <ProductGridSkeleton count={8} />
        ) : products.length === 0 ? (
          <div className="text-center py-12">
            <div className="text-gray-400 text-6xl mb-4">📦</div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              {t("products.noProducts")}
            </h3>
            <p className="text-gray-600 mb-6">
              {filters.search ||
              filters.category ||
              filters.minPrice ||
              filters.maxPrice
                ? t("products.tryAdjusting")
                : t("products.noProductsAvailable")}
            </p>
            {(filters.search ||
              filters.category ||
              filters.minPrice ||
              filters.maxPrice) && (
              <button
                onClick={() => {
                  setPage(1);
                  setSortBy("newest");
                  setFilters({
                    category: "",
                    minPrice: "",
                    maxPrice: "",
                    search: "",
                    sortBy: "createdAt",
                    sortOrder: "desc",
                  });
                }}
                className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition-colors"
              >
                {t("products.clearFilters")}
              </button>
            )}
          </div>
        ) : (
          viewMode === "grid" ? (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.3 }}
            >
              <VirtualizedProductGrid products={products} />
            </motion.div>
          ) : (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.3 }}
              className="space-y-4"
            >
              {products.map((product: any, index: number) => (
                <ProductCard key={product._id} product={product} imagePriority={index === 0} />
              ))}
            </motion.div>
          )
        )}
        {!isLoading && totalPages > 1 && (
          <nav className="mt-8 flex items-center justify-center gap-4" aria-label="Product pages">
            <button type="button" onClick={() => setPage((current) => Math.max(1, current - 1))} disabled={page <= 1 || isFetching} className="rounded border px-4 py-2 disabled:opacity-50">
              Previous
            </button>
            <span aria-live="polite">Page {page} of {totalPages}</span>
            <button type="button" onClick={() => setPage((current) => Math.min(totalPages, current + 1))} disabled={page >= totalPages || isFetching} className="rounded border px-4 py-2 disabled:opacity-50">
              Next
            </button>
          </nav>
        )}
      </div>
    </div>
  );
};

export default ProductsPage;

jest.mock("../../../catalog/controllers/productController", () => ({
  normalizeProductImages: jest.fn(async (product: Record<string, unknown>) => ({ ...product, images: [] })),
}));

import { Product } from "../../../../models/Product";
import { SearchService } from "../SearchService";
import { SearchFallbackService } from "../../../../services/searchFallbackService";

describe("active customer search rating contract", () => {
  afterEach(() => jest.restoreAllMocks());

  it("forwards the requested rating through the mounted search service", async () => {
    const fallbackSearch = jest.fn().mockResolvedValue({ products: [], total: 0 });
    const service = new SearchService();
    (service as any).fallback = { searchProducts: fallbackSearch };

    await service.search({ q: "tea", rating: 4 });

    expect(fallbackSearch).toHaveBeenCalledWith(expect.objectContaining({ q: "tea", rating: 4 }));
  });

  it("filters and sorts by review-derived average rating", async () => {
    const aggregate = jest.spyOn(Product, "aggregate").mockResolvedValue([{
      metadata: [{ total: 1 }],
      data: [{ _id: "product-1", name: "Tea", price: 100, averageRating: 4.5, totalReviews: 2 }],
    }] as any);

    const result = await new SearchFallbackService().searchProducts({ q: "tea", rating: 4, sortBy: "rating" });
    const pipeline = aggregate.mock.calls[0][0] as any[];
    const lookup = pipeline.find((stage) => stage.$lookup)?.$lookup;
    const ratingMatch = pipeline.find((stage) => stage.$match?.averageRating);
    const sort = pipeline.find((stage) => stage.$sort)?.$sort;

    expect(lookup.from).toBe("reviews");
    expect(lookup.pipeline).toContainEqual({ $match: { $expr: { $eq: ["$productId", "$$productId"] } } });
    expect(ratingMatch).toEqual({ $match: { averageRating: { $gte: 4 } } });
    expect(sort).toEqual({ averageRating: -1 });
    expect(result.products[0]).toMatchObject({ rating: 4.5, totalReviews: 2 });
  });

  it("avoids joining reviews when neither filtering nor sorting by rating", async () => {
    const aggregate = jest.spyOn(Product, "aggregate").mockResolvedValue([{
      metadata: [{ total: 0 }],
      data: [],
    }] as any);

    await new SearchFallbackService().searchProducts({ q: "tea" });

    const pipeline = aggregate.mock.calls[0][0] as any[];
    expect(pipeline.some((stage) => stage.$lookup)).toBe(false);
  });
});

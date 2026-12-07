jest.mock("../../../catalog/controllers/productController", () => ({
  normalizeProductImages: jest.fn(async (product: Record<string, unknown>) => ({ ...product, images: [] })),
}));

import { Product } from "../../../../models/Product";
import { SearchFallbackService } from "../../../../services/searchFallbackService";
import { SearchService } from "../SearchService";

describe("search fallback API contract", () => {
  afterEach(() => jest.restoreAllMocks());

  it("keeps the requested page and limit, returning total metadata and only the selected result page", async () => {
    const aggregate = jest.spyOn(Product, "aggregate").mockResolvedValue([{
      metadata: [{ total: 13 }],
      data: [{ _id: "p-9", name: "Tea 9", price: 30, category: "Pantry", description: "Tea" }],
    }] as any);

    const result = await new SearchFallbackService().searchProducts({ q: "tea", page: 3, limit: 4 });
    const pipeline = aggregate.mock.calls[0][0] as any[];
    const facet = pipeline.find((stage) => stage.$facet).$facet;

    expect(facet.metadata).toEqual([{ $count: "total" }]);
    expect(facet.data).toContainEqual({ $skip: 8 });
    expect(facet.data).toContainEqual({ $limit: 4 });
    expect(result).toMatchObject({ total: 13, page: 3, limit: 4 });
    expect(result.products).toHaveLength(1);
    expect(result.products[0]).toMatchObject({ _id: "p-9", name: "Tea 9" });
  });

  it("treats regex metacharacters literally in regex-based scoring", async () => {
    const aggregate = jest.spyOn(Product, "aggregate").mockResolvedValue([{
      metadata: [{ total: 0 }],
      data: [],
    }] as any);

    await new SearchFallbackService().searchProducts({ q: "a.*(b)" });

    const pipeline = aggregate.mock.calls[0][0] as any[];
    const addFields = pipeline.find((stage) => stage.$addFields?.isSubstring).$addFields;
    expect(addFields.isSubstring.$cond[0].$regexMatch.regex.source).toBe("a\\.\\*\\(b\\)");
    expect(pipeline[0]).toEqual({ $match: expect.objectContaining({
      deletedAt: null,
      isSellable: { $ne: false },
      $text: { $search: "a.*(b)" },
    }) });
  });

  it("uses the regex fallback when the aggregate search pipeline fails", async () => {
    const aggregate = jest.spyOn(Product, "aggregate")
      .mockRejectedValueOnce(new Error("text index unavailable"))
      .mockResolvedValueOnce([{
        metadata: [{ total: 1 }],
        data: [{ _id: "p-1", name: "Green Tea", price: 20, category: "Pantry", description: "Green tea leaves" }],
      }] as any);

    const result = await new SearchFallbackService().searchProducts({ q: "tea", page: 1, limit: 12 });

    expect(aggregate).toHaveBeenCalledTimes(2);
    const fallbackMatch = aggregate.mock.calls[1][0][0].$match;
    expect(fallbackMatch.deletedAt).toBeNull();
    expect(fallbackMatch.isSellable).toEqual({ $ne: false });
    for (const field of ["name", "description", "category", "tags"]) {
      expect(fallbackMatch.$or).toContainEqual({ [field]: { $regex: "tea", $options: "i" } });
    }
    expect(result.total).toBe(1);
    expect(result.products[0].name).toBe("Green Tea");
  });

  it("returns an explicit empty search failure result without leaking the internal exception", async () => {
    const service = new SearchService();
    (service as any).fallback = { searchProducts: jest.fn().mockRejectedValue(new Error("database secret")) };

    await expect(service.search({ q: "tea", page: 2, limit: 5 })).resolves.toEqual({
      products: [],
      total: 0,
      message: "Search failed due to an internal error.",
      query: "tea",
    });
  });
});

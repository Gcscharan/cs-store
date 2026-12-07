jest.mock("../../../search/services/SearchService", () => ({
  SearchService: jest.fn().mockImplementation(() => ({ search: jest.fn(), suggestions: jest.fn() })),
}));
jest.mock("../../../../utils/logger", () => ({ logger: { info: jest.fn(), error: jest.fn() } }));

import { searchProducts, getSearchSuggestions } from "../searchController";
import { SearchService } from "../../../search/services/SearchService";
import { logger } from "../../../../utils/logger";

function makeResponse() {
  const response: any = { status: jest.fn(), json: jest.fn() };
  response.status.mockReturnValue(response);
  response.json.mockReturnValue(response);
  return response;
}

describe("search controller input and response contract", () => {
  const searchService = (SearchService as unknown as jest.Mock).mock.results[0].value;
  const searchSpy = searchService.search as jest.Mock;
  const suggestionsSpy = searchService.suggestions as jest.Mock;
  const loggerInfoSpy = logger.info as jest.Mock;

  beforeEach(() => {
    searchSpy.mockReset();
    suggestionsSpy.mockReset();
    loggerInfoSpy.mockClear();
  });

  afterAll(() => jest.restoreAllMocks());

  it("trims a scalar query, forwards bounded pagination and returns matching metadata", async () => {
    searchSpy.mockResolvedValue({ products: [{ _id: "p1" }], total: 21, message: "ok", query: "tea" });
    const req: any = { query: { q: "  tea ", page: "2", limit: "10", sortBy: "price", sortOrder: "asc" } };
    const res = makeResponse();

    await searchProducts(req, res);

    expect(searchSpy).toHaveBeenCalledWith(expect.objectContaining({ q: "tea", page: 2, limit: 10, sortBy: "price", sortOrder: "asc" }));
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ data: [{ _id: "p1" }], total: 21, page: 2, limit: 10, query: "tea" }));
  });

  it.each([
    [{ q: ["tea", "coffee"] }, "q"],
    [{ q: "tea", page: "0" }, "page"],
    [{ q: "tea", page: "1.5" }, "page"],
    [{ q: "tea", limit: "101" }, "limit"],
    [{ q: "tea", limit: "-1" }, "limit"],
    [{ q: "tea", minPrice: "NaN" }, "minPrice"],
    [{ q: "tea", minPrice: "50", maxPrice: "20" }, "price range"],
    [{ q: "tea", sortBy: "$where" }, "sort options"],
    [{ q: "tea", sortOrder: "sideways" }, "sort options"],
    [{ q: "tea", rating: "6" }, "rating"],
    [{ q: "x".repeat(201) }, "q"],
  ])("rejects malformed or out-of-range search params with 400 (%j)", async (query, errorPart) => {
    const res = makeResponse();
    await searchProducts({ query } as any, res);
    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ error: expect.stringContaining(errorPart) }));
    expect(searchSpy).not.toHaveBeenCalled();
  });

  it("keeps empty-query behavior as an empty successful page without querying search", async () => {
    const res = makeResponse();
    await searchProducts({ query: { q: "   ", page: "3", limit: "7" } } as any, res);
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ data: [], total: 0, page: 3, limit: 7 }));
    expect(searchSpy).not.toHaveBeenCalled();
  });

  it("does not log free-form query text", async () => {
    searchSpy.mockResolvedValue({ products: [], total: 0, message: "ok", query: "person@example.com" });
    await searchProducts({ query: { q: "person@example.com" } } as any, makeResponse());
    const serializedLogs = JSON.stringify(loggerInfoSpy.mock.calls);
    expect(serializedLogs).not.toContain("person@example.com");
    expect(serializedLogs).toContain("queryLength");
  });

  it("validates suggestion query shape and length, and does not disclose raw query in logs", async () => {
    const bad = makeResponse();
    await getSearchSuggestions({ query: { q: ["one", "two"] } } as any, bad);
    expect(bad.status).toHaveBeenCalledWith(400);
    expect(suggestionsSpy).not.toHaveBeenCalled();

    const tooLong = makeResponse();
    await getSearchSuggestions({ query: { q: "q".repeat(201) } } as any, tooLong);
    expect(tooLong.status).toHaveBeenCalledWith(400);

    suggestionsSpy.mockResolvedValue({ suggestions: [] });
    const ok = makeResponse();
    await getSearchSuggestions({ query: { q: "person@example.com" } } as any, ok);
    expect(ok.json).toHaveBeenCalledWith({ suggestions: [] });
    expect(JSON.stringify(loggerInfoSpy.mock.calls)).not.toContain("person@example.com");
  });
});

import { logger } from '../../../utils/logger';
import { Request, Response } from "express";
import { SearchService } from "../../search/services/SearchService";

const searchService = new SearchService();

const SEARCH_SORT_FIELDS = new Set(["relevance", "price", "newest", "sales", "rating"]);

function singleQueryString(value: unknown, field: string): string | undefined {
  if (value === undefined) return undefined;
  if (typeof value !== "string") throw new Error(`Invalid ${field}`);
  return value;
}

function optionalNumber(value: unknown, field: string): number | undefined {
  if (value === undefined) return undefined;
  if (typeof value !== "string" || value.trim() === "") throw new Error(`Invalid ${field}`);
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) throw new Error(`Invalid ${field}`);
  return parsed;
}

function positiveInteger(value: unknown, field: string, fallback: number, max: number): number {
  if (value === undefined) return fallback;
  if (typeof value !== "string" || !/^\d+$/.test(value)) throw new Error(`Invalid ${field}`);
  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed) || parsed < 1 || parsed > max) throw new Error(`Invalid ${field}`);
  return parsed;
}

export const searchProducts = async (req: Request, res: Response): Promise<void> => {
  try {
    const q = singleQueryString(req.query.q, "q") ?? "";
    if (q.length > 200) throw new Error("Invalid q");
    const page = positiveInteger(req.query.page, "page", 1, 100000);
    const limit = positiveInteger(req.query.limit, "limit", 12, 100);
    const sortBy = singleQueryString(req.query.sortBy, "sortBy") || "relevance";
    const sortOrder = singleQueryString(req.query.sortOrder, "sortOrder") || "desc";
    if (!SEARCH_SORT_FIELDS.has(sortBy) || !["asc", "desc"].includes(sortOrder)) {
      throw new Error("Invalid sort options");
    }
    const minPrice = optionalNumber(req.query.minPrice, "minPrice");
    const maxPrice = optionalNumber(req.query.maxPrice, "maxPrice");
    if ((minPrice !== undefined && minPrice < 0) || (maxPrice !== undefined && maxPrice < 0) ||
        (minPrice !== undefined && maxPrice !== undefined && minPrice > maxPrice)) {
      throw new Error("Invalid price range");
    }
    const category = singleQueryString(req.query.category, "category");
    const rating = optionalNumber(req.query.rating, "rating");
    if (rating !== undefined && (rating < 1 || rating > 5)) throw new Error("Invalid rating");

    // If no query provided, don't treat it as an error – just return no results
    if (!q || q.trim().length === 0) {
      res.status(200).json({
        data: [],
        total: 0,
        page,
        limit,
        message: "No search query provided; returning empty results.",
        query: ""
      });
      return;
    }

    const searchQuery = q.trim();
      // Do not persist free-form customer search text (which may contain PII).
      logger.info("Search request", { queryLength: searchQuery.length });

    const result = await searchService.search({ 
      q: searchQuery,
      page,
      limit,
      sortBy: sortBy as any,
      sortOrder: sortOrder as any,
      minPrice,
      maxPrice,
      category,
      rating
    });

    logger.info("Search results", {
      queryLength: result.query.length,
      hits: result.products.length,
      message: result.message
    });

    // Final result mapping to match frontend expectation (PaginatedResponse)
    res.json({
      data: result.products || [],
      total: result.total,
      page,
      limit,
      message: result.message,
      query: result.query
    });

  } catch (error) {
    if (error instanceof Error && error.message.startsWith("Invalid ")) {
      res.status(400).json({ error: error.message });
      return;
    }
    logger.error("❌ Search error:", error);
    res.status(500).json({
      error: "Internal server error during search",
      message: process.env.NODE_ENV === 'development' ? (error as Error).message : undefined
    });
  }
};

export const getSearchSuggestions = async (req: Request, res: Response): Promise<void> => {
  try {
    const rawQ = singleQueryString(req.query.q, "q") ?? "";
    if (rawQ.length > 200) {
      res.status(400).json({ suggestions: [], error: "Invalid q" });
      return;
    }

    const { suggestions } = await searchService.suggestions({ q: rawQ });

    logger.info(`[SEARCH SUGGESTIONS] returning ${suggestions.length} suggestions (top scores):`, suggestions.map(s => ({ name: s.name, score: s.score })));

    res.json({ suggestions });
  } catch (err) {
    if (err instanceof Error && err.message.startsWith("Invalid ")) {
      res.status(400).json({ suggestions: [], error: err.message });
      return;
    }
    logger.error("[SEARCH SUGGESTIONS] error:", err);
    res.status(500).json({ suggestions: [] });
  }
};

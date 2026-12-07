import { logger } from '../../../utils/logger';
import { Request, Response } from "express";
import { Product } from "../../../models/Product";
import { AuthRequest } from "../../../middleware/auth";
import { dispatchToAllUsers } from "../../communication/services/notificationService";
import multer from "multer";
import { MediaImageService } from "../../media/services/MediaImageService";
import { invalidateCache } from "../../../middleware/cache";
import {
  buildCategoriesCacheKey,
  buildProductDetailCacheKey,
  buildProductsListCacheKey,
  cacheGetJson,
  cacheSetJson,
} from "../../../utils/productReadCache";
import { translateProduct } from "../../../services/autoTranslateService";
import { parseProductStock, updateProductWithStockGuard } from "../services/productStockUpdate";
import { isProductSkuConflict, isValidProductPricePair, PRODUCT_CATEGORIES, validateProductWrite } from "../services/productLifecycle";
import { versionService } from '../../../services/versionService';
import { stockMonitorService } from '../../../services/stockMonitorService';
import { getPostgresPool } from '../../../postgres/pool';
import { PostgresMediaRepository } from '../../media/repositories/PostgresMediaRepository';
import { MediaStorageService } from '../../media/services/PostgresMediaStorageService';
import { assertPostgresProductMediaUnreferenced } from '../../media/services/productMediaOwnership';
import { validateAndProcessProductImage } from '../../../utils/productImageValidation';

const mediaService = new MediaImageService();

const SELLABLE_PRODUCT_FILTER: any = {
  deletedAt: null,
  isSellable: { $ne: false },
  isActive: { $ne: false },
  status: { $ne: "draft" },
};

const VALID_CATEGORIES = PRODUCT_CATEGORIES;

// Helper to normalize legacy images to ProductImage
export async function normalizeProductImages(product: any): Promise<any> {
  return await mediaService.normalizeProductImages(product);
}

export const getCategories = async (
  req: Request,
  res: Response
): Promise<Response | void> => {
  try {
    const cacheKey = buildCategoriesCacheKey();
    const cached = await cacheGetJson<{ categories: any[] }>(cacheKey);
    if (cached && cached.categories) {
      return res.json(cached);
    }

    // Get product counts by category
    const categoryCounts = await Product.aggregate([
      { $match: SELLABLE_PRODUCT_FILTER },
      { $group: { _id: "$category", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]);

    const categories = VALID_CATEGORIES.map(category => {
      const categoryData = categoryCounts.find(c => c._id === category);
      return {
        name: category,
        count: categoryData ? categoryData.count : 0,
      };
    });

    const responseData = { categories };
    void cacheSetJson(cacheKey, responseData, 60);
    return res.json(responseData);
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch categories" });
  }
};

export const getProducts = async (
  req: Request,
  res: Response
): Promise<Response | void> => {
  try {
    const {
      limit = 10,
      page = 1,
      category,
      minPrice,
      maxPrice,
      sortBy,
      sortOrder,
      search,
      tags,
      rating,
    } = req.query;

    logger.info('🔍 [GetProducts] Request received:', {
      limit,
      page,
      category,
      minPrice,
      maxPrice,
      sortBy,
      sortOrder,
      search,
      tags,
      rating,
    });

    // Parse and validate pagination
    const parsedLimit = Math.min(Number(limit) || 10, 50);
    const parsedPage = Math.max(Number(page) || 1, 1);
    const skip = (parsedPage - 1) * parsedLimit;

    const hasSearch = typeof search === "string" && String(search).trim().length > 0;

    // Build filter
    const filter: any = { ...SELLABLE_PRODUCT_FILTER };
    if (category) filter.category = category;
    if (minPrice || maxPrice) {
      filter.price = {};
      if (minPrice) filter.price.$gte = Number(minPrice);
      if (maxPrice) filter.price.$lte = Number(maxPrice);
    }
    if (search) {
      filter.name = { $regex: search, $options: "i" };
    }
    if (tags && typeof tags === "string") {
      const tagArray = tags.split(",").map((tag) => tag.trim());
      filter.tags = { $in: tagArray };
    }
    if (rating) {
      filter.rating = { $gte: Number(rating) };
    }

    // Build sort
    const sort: any = { createdAt: -1 }; // default sort
    if (sortBy) {
      sort[sortBy as string] = sortOrder === "asc" ? 1 : -1;
    }

    const lifecycleOk =
      filter?.deletedAt === null &&
      filter?.isSellable &&
      typeof filter.isSellable === "object" &&
      (filter.isSellable as any).$ne === false;

    const cacheEligible = !hasSearch && lifecycleOk;
    const cacheKey = cacheEligible
      ? buildProductsListCacheKey({
          page: parsedPage,
          limit: parsedLimit,
          category,
          minPrice,
          maxPrice,
          sortBy,
          sortOrder,
          tags,
          rating,
        })
      : "";

    if (cacheEligible) {
      const cached = await cacheGetJson<any>(cacheKey);
      if (cached && cached.products && cached.pagination) {
        return res.json(cached);
      }
    }

    logger.info('📊 [GetProducts] Query built:', { filter, sort });

    // Execute query
    const products = await Product.find(filter)
      .sort(sort)
      .skip(skip)
      .limit(parsedLimit);

    const total = await Product.countDocuments(filter);

    const normalized = [];
    for (const p of products) {
      const clean = p.toObject ? p.toObject() : p;
      const norm = await normalizeProductImages(clean);
      normalized.push({
        ...norm,
        id: norm._id
      });
    }

    const safeProducts = normalized;

    const responseData = {
      products: safeProducts,
      pagination: {
        page: parsedPage,
        limit: parsedLimit,
        total,
        pages: Math.ceil(total / parsedLimit),
      },
    };

    if (cacheEligible) {
      void cacheSetJson(cacheKey, responseData, 30);
    }

    return res.json(responseData);
  } catch (error) {
    logger.error("❌ [GetProducts] Error:", error);
    const err = error as any;
    res.status(500).json({ message: "Server error", error: err?.message || String(err) });
  }
};

export const getProductById = async (
  req: Request,
  res: Response
): Promise<Response | void> => {
  try {
    const { id } = req.params;

    const cacheKey = buildProductDetailCacheKey(id);
    const cached = await cacheGetJson<any>(cacheKey);
    if (cached && cached._id) {
      return res.json(cached);
    }

    logger.info('🔍 [GetProductById] Request received:', { id });

    // Validate ID using mongoose.isValidObjectId
    const mongoose = require("mongoose");
    if (!mongoose.isValidObjectId(id)) {
      return res.status(404).json({ message: "Product not found" });
    }

    // Fetch from MongoDB
    const product = await Product.findOne({ _id: id, ...SELLABLE_PRODUCT_FILTER });

    if (!product) {
      logger.info('❌ [GetProductById] Product not found in DB:', id);
      return res.status(404).json({ message: "Product not found" });
    }

    // Analyze image structure
    const images = product.images || [];
    logger.info('🖼️ [GetProductById] Product images analysis:', {
      productId: id,
      productName: product.name,
      imagesCount: images.length,
      imageTypes: images.map(img => typeof img),
      firstImageStructure: images[0]
    });

    // Normalize images using the same function as debug endpoint
    const clean = product.toObject ? product.toObject() : product;
    const normalizedProduct = await normalizeProductImages(clean);

    void cacheSetJson(cacheKey, normalizedProduct, 120);

    logger.info('✅ [GetProductById] Response prepared:', {
      productId: id,
      normalizedImagesCount: normalizedProduct.images.length,
      firstImage: normalizedProduct.images[0] || null
    });

    res.json(normalizedProduct);
  } catch (error) {
    logger.error("❌ [GetProductById] Error:", error);
    res.status(500).json({ message: "Failed to fetch product" });
  }
};

// CREATE PRODUCT — product image bytes are persisted in PostgreSQL
export const createProduct = async (
  req: Request,
  res: Response
): Promise<any> => {
  const newlyStoredMediaIds: string[] = [];
  let productPersisted = false;
  const cleanupUnattachedMedia = async () => {
    if (newlyStoredMediaIds.length === 0) return;
    try {
      const storage = new MediaStorageService(new PostgresMediaRepository(getPostgresPool()));
      await Promise.allSettled(newlyStoredMediaIds.map(async (id) => {
        await assertPostgresProductMediaUnreferenced(id);
        await storage.softDelete(id);
      }));
    } catch {
      // Cleanup is best-effort; retain the original product request outcome.
    }
  };
  try {
    const files = (req.files as Express.Multer.File[]) || [];
    const validation = validateProductWrite(req.body || {}, "create");
    if ("errors" in validation) {
      return res.status(400).json({ success: false, message: "Invalid product data", errors: validation.errors });
    }
    const values = validation.values;
    const name = values.name as string;
    const description = values.description as string;

    const filtered = files.filter(f => f && (f.size ?? 0) > 0 && /^image\/(jpeg|png|webp|avif)$/.test((f.mimetype ?? '')));

    if (filtered.length === 0) {
      return res.status(400).json({ message: 'No valid images uploaded (empty or invalid mimetype)' });
    }

    // Upload via PostgreSQL media storage / bypass in tests
    const buffers = filtered
      .filter((f) => f.buffer && f.buffer.length > 0)
      .map((f) => f.buffer);

    if (buffers.length === 0) {
      return res.status(400).json({ message: 'No images could be uploaded' });
    }

    let imageDocs: any[] = [];
    if (process.env.NODE_ENV === "test") {
      // In test environment, avoid depending on Cloudinary/Sharp pipeline.
      // Keep the same API surface by storing a minimal image doc.
      imageDocs = filtered.slice(0, 1).map((f) => ({
        publicId: `test-${Date.now()}`,
        variants: {
          original: `https://example.com/${encodeURIComponent(f.originalname || "test-image")}`,
        },
      }));
    } else {
      try {
        const user = (req as AuthRequest).user;
        if (!user?._id) return res.status(401).json({ message: 'Admin authentication required for image storage' });
        const storage = new MediaStorageService(new PostgresMediaRepository(getPostgresPool()));
        const persisted: any[] = [];
        for (const file of filtered.slice(0, 5)) {
          const processed = await validateAndProcessProductImage(file.buffer, file.mimetype);
          if (!processed.valid || !processed.processedBuffer) {
            await cleanupUnattachedMedia();
            return res.status(422).json({ message: 'Product image does not meet image standards', errors: processed.errors });
          }
          const media = await storage.store({
            bytes: processed.processedBuffer,
            originalFilename: file.originalname || 'product.webp',
            claimedMimeType: 'image/webp',
            purpose: 'product_image',
            ownerType: 'admin',
            ownerId: String(user._id),
          });
          const imageUrl = `/api/media/${media.media.id}`;
          if (!media.duplicate) newlyStoredMediaIds.push(media.media.id);
          persisted.push({
            mediaId: media.media.id,
            publicId: media.media.id,
            variants: { micro: imageUrl, thumb: imageUrl, small: imageUrl, medium: imageUrl, large: imageUrl, original: imageUrl },
            formats: { webp: imageUrl },
            metadata: { width: processed.width, height: processed.height, aspectRatio: processed.width && processed.height ? processed.width / processed.height : undefined },
          });
        }
        imageDocs = persisted;
      } catch (err: any) {
        await cleanupUnattachedMedia();
        logger.error('❌ PostgreSQL media upload failed:', err);
        return res.status(503).json({ message: 'PostgreSQL image storage failed' });
      }
    }

    const product = new Product({
      ...values,
      pricePerUnit: values.pricePerUnit ?? values.price,
      tags: values.tags ?? [],
      images: imageDocs,
    });

    const saved = await product.save();
    productPersisted = true;

    // Auto-translate product name and description to all languages
    try {
      const { nameTranslations, descriptionTranslations } = await translateProduct(name, description);
      saved.nameTranslations = nameTranslations;
      saved.descriptionTranslations = descriptionTranslations;
      await saved.save();
      logger.info('✅ Product translations saved:', { productId: saved._id });
    } catch (translateError) {
      // Log but don't fail - translations can be added later
      logger.warn('⚠️ Product translation failed (non-blocking):', translateError);
    }

    await invalidateCache.products();

    // Normalize before sending to frontend
    const clean = saved.toObject ? saved.toObject() : saved;
    const normalized = await normalizeProductImages(clean);

    return res.status(201).json({
      success: true,
      product: normalized,
    });
  } catch (error: any) {
    if (!productPersisted) await cleanupUnattachedMedia();
    logger.error("CREATE PRODUCT ERROR:", error);

    if (isProductSkuConflict(error)) {
      return res.status(409).json({ success: false, message: "SKU already exists", field: "sku" });
    }

    if (error?.name === "ValidationError" && error?.errors) {
      const fieldErrors: Record<string, string> = {};
      for (const [field, err] of Object.entries<any>(error.errors)) {
        const msg = err?.message;
        if (msg) fieldErrors[field] = msg;
      }
      return res.status(400).json({
        success: false,
        message: "Validation failed",
        errors: fieldErrors,
      });
    }

    return res.status(500).json({
      success: false,
      message: "Server error while creating product",
    });
  }
};

export const updateProduct = async (
  req: AuthRequest,
  res: Response
): Promise<Response | void> => {
  try {
    const { id } = req.params;
    const input = req.body || {};

    // Validate ID using mongoose.isValidObjectId
    const mongoose = require("mongoose");
    if (!mongoose.isValidObjectId(id)) {
      return res.status(404).json({ message: "Product not found" });
    }

    const validation = validateProductWrite(input, "update");
    if ("errors" in validation) {
      return res.status(400).json({ message: "Invalid product data", errors: validation.errors });
    }
    const updateFields: Record<string, unknown> = { ...validation.values };
    if (input.price !== undefined || input.pricePerUnit !== undefined) {
      const current = await Product.findOne({ _id: id, deletedAt: null }).select("price pricePerUnit").lean();
      if (!current) return res.status(404).json({ message: "Product not found" });
      const nextPrice = validation.values.price ?? current.price;
      const nextPricePerUnit = validation.values.pricePerUnit ?? current.pricePerUnit ?? nextPrice;
      if (!isValidProductPricePair(nextPrice, nextPricePerUnit)) {
        return res.status(400).json({ message: "Price per unit must be greater than zero and cannot exceed base price" });
      }
    }
    if (input.images !== undefined) {
      if (!Array.isArray(input.images)) return res.status(400).json({ message: "Images must be an array" });
      updateFields.images = input.images;
    }

    const hasStockUpdate = Object.prototype.hasOwnProperty.call(req.body, "stock");
    const stockUpdate = hasStockUpdate ? parseProductStock(req.body.stock) : undefined;
    if (hasStockUpdate && stockUpdate === undefined) {
      return res.status(400).json({ message: "Stock must be a finite, non-negative number" });
    }
    if (hasStockUpdate) updateFields.stock = stockUpdate;

    const update: Record<string, unknown> = { $set: updateFields };
    if (validation.unsetSku) update.$unset = { sku: "" };

    const beforeUpdate = await Product.findOne({ _id: id, deletedAt: null });
    if (!beforeUpdate) return res.status(404).json({ message: "Product not found" });

    const updateResult = await updateProductWithStockGuard(
      Product,
      { _id: id, deletedAt: null },
      update,
      stockUpdate
    );

    if (updateResult.kind === "below-reserved") {
      return res.status(409).json({ message: "Stock cannot be lower than reserved stock" });
    }
    if (updateResult.kind === "not-found") {
      logger.info('❌ [UpdateProduct] Product not found:', id);
      return res.status(404).json({ message: "Product not found" });
    }
    const product = updateResult.product;

    if (stockUpdate !== undefined) {
      const availableStock = Math.max(0, Number(product.stock || 0) - Number(product.reservedStock || 0));
      try {
        await stockMonitorService.evaluateStockLevel(String(product._id), availableStock);
      } catch (monitorError: any) {
        logger.warn('[UpdateProduct] Low-stock monitoring failed (non-blocking)', {
          productId: String(product._id),
          error: monitorError?.message || String(monitorError),
        });
      }
    }

    const previousSnapshot = versionService.extractSnapshot(beforeUpdate);
    const currentSnapshot = versionService.extractSnapshot(product);
    const changedFields = versionService.calculateDiff(previousSnapshot, currentSnapshot);
    if (changedFields.length > 0 && req.user?._id) {
      await versionService.createVersion(
        String(product._id),
        currentSnapshot,
        changedFields,
        'update',
        String(req.user._id)
      );
    }

    // Re-translate if name or description changed
    if (input.name !== undefined || input.description !== undefined) {
      try {
        const { nameTranslations, descriptionTranslations } = await translateProduct(
          product.name,
          product.description
        );
        product.nameTranslations = nameTranslations;
        product.descriptionTranslations = descriptionTranslations;
        await product.save();
        logger.info('✅ [UpdateProduct] Product translations updated:', { productId: id });
      } catch (translateError) {
        logger.warn('⚠️ [UpdateProduct] Translation failed (non-blocking):', translateError);
      }
    }

    logger.info('✅ [UpdateProduct] Product updated successfully:', {
      productId: id,
      imagesCount: (product.images || []).length
    });

    // Search indexing disabled (Algolia not configured)
    logger.info('📝 [UpdateProduct] Search indexing disabled');

    await invalidateCache.product(id);
    await invalidateCache.products();

    res.json({
      message: "Product updated successfully",
      product
    });
  } catch (error) {
    logger.error("❌ [UpdateProduct] Error:", error);
    if (isProductSkuConflict(error)) {
      return res.status(409).json({ message: "SKU already exists", field: "sku" });
    }
    const err = error as any;
    if (err?.name === "ValidationError") {
      return res.status(400).json({ message: "Product validation failed" });
    }
    res.status(500).json({ message: "Server error", error: err?.message || String(err) });
  }
};

export const deleteProduct = async (
  req: AuthRequest,
  res: Response
): Promise<Response | void> => {
  try {
    const { id } = req.params;

    logger.info('🔍 [DeleteProduct] Request received:', { productId: id });

    // Validate ID using mongoose.isValidObjectId
    const mongoose = require("mongoose");
    if (!mongoose.isValidObjectId(id)) {
      return res.status(404).json({ message: "Product not found" });
    }

    const product = await Product.findOneAndUpdate(
      { _id: id, deletedAt: null },
      { $set: { isSellable: false, isActive: false, deletedAt: new Date() } },
      { new: true }
    );

    if (!product) {
      logger.info('❌ [DeleteProduct] Product not found:', id);
      return res.status(404).json({ message: "Product not found" });
    }

    logger.info('✅ [DeleteProduct] Product deleted successfully:', {
      productId: id,
      productName: product.name
    });

    // Search indexing disabled (Algolia not configured)
    logger.info('🗑️ [DeleteProduct] Search indexing disabled');

    await invalidateCache.product(id);
    await invalidateCache.products();

    res.json({
      message: "Product deleted successfully",
      productId: id
    });
  } catch (error) {
    logger.error("❌ [DeleteProduct] Error:", error);
    const err = error as any;
    res.status(500).json({ message: "Server error", error: err?.message || String(err) });
  }
};

// Helper function to escape regex special characters
const escapeRegex = (str: string): string => {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
};

export const getSimilarProducts = async (
  req: Request,
  res: Response
): Promise<Response | void> => {
  try {
    const { id } = req.params;
    const { limit = 4 } = req.query;

    // Validate ID using mongoose.isValidObjectId
    const mongoose = require("mongoose");
    if (!mongoose.isValidObjectId(id)) {
      return res.status(404).json({ message: "Product not found" });
    }

    // Check if it's a fallback product ID (starts with "fallback-")
    if (id.startsWith("fallback-")) {
      return res.json({
        products: [],
        total: 0,
        message: "Product not found - fallback product",
      });
    }

    // First, get the current product to find similar ones
    const currentProduct = await Product.findOne({ _id: id, ...SELLABLE_PRODUCT_FILTER });
    if (!currentProduct) {
      return res.status(404).json({ message: "Product not found" });
    }

    // Find similar products based on category, excluding the current product
    const similarProducts = await Product.find({
      ...SELLABLE_PRODUCT_FILTER,
      _id: { $ne: id }, // Exclude current product
      category: currentProduct.category,
    })
      .limit(Number(limit))
      .select("_id name price images category weight stock tags")
      .lean();

    // If no similar products found in same category, try to find any products
    let fallbackProducts: any[] = [];
    if (similarProducts.length === 0) {
      fallbackProducts = await Product.find({
        ...SELLABLE_PRODUCT_FILTER,
        _id: { $ne: id },
      })
        .limit(Number(limit))
        .select("_id name price images category weight stock tags")
        .lean();
    }

    const products =
      similarProducts.length > 0 ? similarProducts : fallbackProducts;

    // Normalize all products using the same function as other endpoints
    const normalizedProducts = await Promise.all(
      products.map(async (product) => {
        const clean = product.toObject ? product.toObject() : product;
        const normalized = await normalizeProductImages(clean);
        return {
          _id: normalized._id,
          id: normalized._id,
          name: normalized.name || "Unknown Product",
          price: normalized.price || 0,
          images: normalized.images || [],
          category: normalized.category || "other",
          weight: normalized.weight || 0,
          stock: normalized.stock || 0,
          rating: 4.0, // Default rating since we don't have rating system yet
          tags: normalized.tags || [],
        };
      })
    );

    const safeProducts = normalizedProducts;

    const responseData = {
      products: safeProducts,
      total: safeProducts.length,
    };

    res.json(responseData);
  } catch (error) {
    // Return empty array instead of 500 error
    res.json({
      products: [],
      total: 0,
      message: "Failed to load similar products",
    });
  }
};

export const debugProductImages = async (
  req: Request,
  res: Response
): Promise<Response | void> => {
  try {
    const { id } = req.params;

    logger.info('🔍 [Debug] Checking product images for:', id);

    const product = await Product.findOne({ _id: id, ...SELLABLE_PRODUCT_FILTER });
    if (!product) {
      logger.info('❌ [Debug] Product not found:', id);
      return res.status(404).json({ message: "Product not found" });
    }

    const images = product.images || [];
    
    logger.info('📊 [Debug] Product image analysis:', {
      productId: id,
      imagesCount: images.length,
      rawImages: images
    });

    const analysis = {
      rawImages: images,
      imageAnalysis: images.map((img, index) => ({
        index,
        type: typeof img,
        isString: typeof img === 'string',
        isObject: typeof img === 'object' && img !== null,
        isNull: img === null,
        isUndefined: img === undefined,
        hasPublicId: img && typeof img === 'object' ? !!img.publicId : false,
        hasVariants: img && typeof img === 'object' ? !!img.variants : false,
        hasFormats: img && typeof img === 'object' ? !!img.formats : false,
        hasMetadata: img && typeof img === 'object' ? !!img.metadata : false,
        publicId: img && typeof img === 'object' ? img.publicId : null,
        variantKeys: img && typeof img === 'object' && img.variants ? Object.keys(img.variants) : [],
        formatKeys: img && typeof img === 'object' && img.formats ? Object.keys(img.formats) : [],
        metadataKeys: img && typeof img === 'object' && img.metadata ? Object.keys(img.metadata) : [],
        stringValue: typeof img === 'string' ? img : null
      })),
      summary: {
        totalCount: images.length,
        stringCount: images.filter(img => typeof img === 'string').length,
        objectCount: images.filter(img => typeof img === 'object' && img !== null).length,
        validObjectCount: images.filter(img => 
          typeof img === 'object' && img !== null && img.variants && img.formats && img.metadata
        ).length,
        invalidCount: images.filter(img => 
          img === null || img === undefined || 
          (typeof img === 'object' && (!img.variants || !img.formats || !img.metadata))
        ).length
      }
    };

    logger.info('✅ [Debug] Analysis complete:', analysis.summary);

    res.json({
      productId: id,
      productName: product.name,
      ...analysis
    });
  } catch (error) {
    logger.error("❌ [Debug] Error:", error);
    const err = error as any;
    res.status(500).json({ message: "Debug error", error: err?.message || String(err) });
  }
};

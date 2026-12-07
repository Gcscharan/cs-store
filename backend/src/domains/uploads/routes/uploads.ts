import { Router } from "express";
import multer from "multer";
import { uploadToCloudinary } from "../controllers/uploadController";
import { authenticateToken, requireRole } from "../../../middleware/auth";
import { validateAndProcessProductImage, PRODUCT_IMAGE_STANDARDS } from "../../../utils/productImageValidation";
import { logger } from "../../../utils/logger";
import { MediaImageService } from "../../media/services/MediaImageService";
import { MediaVideoService } from "../../media/services/MediaVideoService";
import { isProductAssetPublicId } from "../../media/providers/CloudinaryProvider";
import { ProductMediaInUseError } from "../../media/services/productMediaOwnership";
import { isAcceptedProductVideoUpload, PRODUCT_VIDEO_MAX_UPLOAD_BYTES } from "../../media/services/productVideoUploadPolicy";

const router = Router();

const imageUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: PRODUCT_IMAGE_STANDARDS.MAX_FILE_SIZE_BYTES },
});
const videoUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: PRODUCT_VIDEO_MAX_UPLOAD_BYTES, files: 1 },
});
const requireAdmin = requireRole(["admin"]);

// FIX: Multer must process multipart/form-data before controller
router.post(
  "/cloudinary",
  authenticateToken,
  requireAdmin,
  imageUpload.single("image") as any,
  uploadToCloudinary
);

// Mobile image upload endpoint — enforces product image standards
router.post(
  "/images",
  authenticateToken,
  requireAdmin,
  imageUpload.array("images", 10) as any,
  async (req: any, res: any) => {
    try {
      const files = req.files as Express.Multer.File[];
      if (!files || files.length === 0) {
        return res.status(400).json({ message: "No images provided" });
      }

      // ── Validate every file against product image standards ──────────────
      const validationResults = await Promise.all(
        files.map((file) =>
          validateAndProcessProductImage(file.buffer, file.mimetype),
        ),
      );

      const rejections: { file: string; errors: string[] }[] = [];
      validationResults.forEach((result, i) => {
        if (!result.valid) {
          rejections.push({ file: files[i].originalname, errors: result.errors });
        }
      });

      if (rejections.length > 0) {
        logger.warn("🚫 [UploadImages] Product image validation failed:", rejections);
        return res.status(422).json({
          message: "One or more images do not meet product image standards.",
          standards: {
            format: "JPEG or WebP only",
            aspectRatio: "1:1 (square)",
            minResolution: `${PRODUCT_IMAGE_STANDARDS.MIN_DIMENSION}×${PRODUCT_IMAGE_STANDARDS.MIN_DIMENSION} px`,
            maxResolution: `${PRODUCT_IMAGE_STANDARDS.MAX_DIMENSION}×${PRODUCT_IMAGE_STANDARDS.MAX_DIMENSION} px`,
            maxFileSize: "500 KB",
          },
          rejections,
        });
      }

      // ── Upload processed (possibly resized) buffers to Cloudinary ────────
      const media = new MediaImageService();
      const uploadedImages = await media.uploadBuffersWithVariants(
        validationResults.map((result, i) => result.processedBuffer ?? files[i].buffer),
        { folder: "products" },
      );
      const uploaded = uploadedImages.map((image, i) => ({
        url: image.variants.original,
        publicId: image.publicId,
        width: image.metadata?.width ?? validationResults[i].width ?? 0,
        height: image.metadata?.height ?? validationResults[i].height ?? 0,
      }));

      // Log compression savings
      validationResults.forEach((result, i) => {
        const originalKb = Math.round(files[i].buffer.length / 1024);
        const finalKb = Math.round((result.finalSizeBytes ?? 0) / 1024);
        logger.info(
          `🗜️  [UploadImages] Image ${i + 1}: ${originalKb} KB → ${finalKb} KB ` +
          `(${result.width}×${result.height})`,
        );
      });

      logger.info(`✅ [UploadImages] ${uploaded.length} product image(s) uploaded successfully`);
      res.json({ images: uploaded });
    } catch (err: any) {
      logger.error("[UploadImages] Upload failed", { errorName: err?.name || "Error" });
      res.status(500).json({ message: "Image upload failed" });
    }
  },
);

// Mobile video upload endpoint
router.post(
  "/video",
  authenticateToken,
  requireAdmin,
  videoUpload.single("video") as any,
  async (req: any, res: any) => {
    try {
      const file = req.file as Express.Multer.File;
      if (!file) {
        return res.status(400).json({ message: "No video provided" });
      }

      if (!isAcceptedProductVideoUpload(file)) {
        return res.status(422).json({ message: "Only video files are accepted" });
      }

      const result = await new MediaVideoService().uploadBuffer(file.buffer, { folder: "products/videos" });

      res.json({
        url: result.url,
        publicId: result.publicId,
        thumbnail: result.thumbnail,
        duration: result.duration || 0,
      });
    } catch (err: any) {
      logger.error("[UploadVideo] Upload failed", { errorName: err?.name || "Error" });
      res.status(500).json({ message: "Video upload failed" });
    }
  }
);

// Product media may only be deleted after its product reference is removed.
// This also supports cleanup when an upload succeeds but product persistence fails.
router.delete("/images", authenticateToken, requireAdmin, async (req: any, res: any) => {
  const publicId = typeof req.body?.publicId === "string" ? req.body.publicId : "";
  if (!isProductAssetPublicId(publicId)) {
    return res.status(400).json({ message: "A valid product image publicId is required" });
  }
  try {
    await new MediaImageService().deleteProductImage(publicId);
    return res.status(204).end();
  } catch (err: any) {
    if (err instanceof ProductMediaInUseError) {
      return res.status(409).json({ message: "Remove this image from its product before deleting it" });
    }
    logger.error("[DeleteProductImage] Delete failed", { errorName: err?.name || "Error" });
    return res.status(502).json({ message: "Product image deletion failed" });
  }
});

router.delete("/videos", authenticateToken, requireAdmin, async (req: any, res: any) => {
  const publicId = typeof req.body?.publicId === "string" ? req.body.publicId : "";
  if (!isProductAssetPublicId(publicId) || !publicId.startsWith("products/videos/")) {
    return res.status(400).json({ message: "A valid product video publicId is required" });
  }
  try {
    await new MediaVideoService().deleteProductVideo(publicId);
    return res.status(204).end();
  } catch (err: any) {
    if (err instanceof ProductMediaInUseError) {
      return res.status(409).json({ message: "Remove this video from its product before deleting it" });
    }
    logger.error("[DeleteProductVideo] Delete failed", { errorName: err?.name || "Error" });
    return res.status(502).json({ message: "Product video deletion failed" });
  }
});

export default router;

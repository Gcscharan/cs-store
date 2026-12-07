export const PRODUCT_VIDEO_MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

export function isAcceptedProductVideoUpload(
  file: { mimetype?: string; size?: number } | undefined,
): boolean {
  return Boolean(
    file &&
      typeof file.mimetype === "string" &&
      file.mimetype.toLowerCase().startsWith("video/") &&
      Number.isFinite(file.size) &&
      Number(file.size) > 0 &&
      Number(file.size) <= PRODUCT_VIDEO_MAX_UPLOAD_BYTES,
  );
}

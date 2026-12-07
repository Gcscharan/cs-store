import { v2 as cloudinary } from "cloudinary";

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

export type UploadResult = {
  secure_url: string;
  public_id: string;
  width?: number;
  height?: number;
  duration?: number;
};

export const CloudinaryProvider = {
  url(publicId: string, options?: any): string {
    return cloudinary.url(publicId, options || {});
  },

  async uploadBuffer(buffer: Buffer, options?: any): Promise<UploadResult> {
    const resourceType = options?.resource_type || "image";
    const uploadOptions: Record<string, unknown> = {
      folder: options?.folder || "products",
      resource_type: resourceType,
      public_id: options?.public_id,
    };
    if (resourceType === "image") uploadOptions.format = options?.format || "jpg";

    return new Promise((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        uploadOptions as any,
        (error, result) => {
          if (error || !result) return reject(error);
          resolve({
            secure_url: result.secure_url || "",
            public_id: result.public_id,
            width: result.width,
            height: result.height,
            duration: result.duration,
          });
        }
      );
      uploadStream.end(buffer);
    });
  },

  async uploadRemote(url: string, options?: any): Promise<UploadResult> {
    const res = await cloudinary.uploader.upload(url, {
      folder: options?.folder || "products",
      quality: options?.quality || "auto",
      fetch_format: options?.fetch_format || "auto",
      resource_type: options?.resource_type || "image",
    });
    return {
      secure_url: res.secure_url || "",
      public_id: res.public_id,
      width: res.width,
      height: res.height,
      duration: res.duration,
    };
  },

  async deleteAsset(publicId: string, resourceType: "image" | "video" = "image"): Promise<boolean> {
    if (!isProductAssetPublicId(publicId)) {
      throw new Error("Only product media assets can be deleted through this provider");
    }
    const result = await cloudinary.uploader.destroy(publicId, {
      resource_type: resourceType,
      invalidate: true,
    });
    return result.result === "ok" || result.result === "not found";
  },
};

export function isProductAssetPublicId(publicId: string): boolean {
  if (typeof publicId !== "string" || !/^products\/[A-Za-z0-9_./-]+$/.test(publicId)) return false;
  const segments = publicId.split("/");
  return segments.every((segment) => segment.length > 0 && segment !== ".." && segment !== ".");
}

import { CloudinaryProvider } from "../providers/CloudinaryProvider";
import { assertProductMediaUnreferenced } from "./productMediaOwnership";

export type VideoUploadResult = {
  url: string;
  thumbnail?: string;
  duration?: number;
  publicId: string;
};

export class MediaVideoService {
  /**
   * Upload video buffer to Cloudinary
   * Returns secure URL, thumbnail, and duration
   */
  async uploadBuffer(
    buffer: Buffer,
    options?: { folder?: string }
  ): Promise<VideoUploadResult> {
    const result = await CloudinaryProvider.uploadBuffer(buffer, {
      folder: options?.folder || 'products/videos',
      resource_type: 'video',
    });

    return {
      url: result.secure_url,
      thumbnail: CloudinaryProvider.url(result.public_id, {
        resource_type: 'video',
        format: 'jpg',
        transformation: [{ start_offset: '0' }],
      }),
      duration: result.duration,
      publicId: result.public_id,
    };
  }

  async deleteProductVideo(publicId: string): Promise<boolean> {
    await assertProductMediaUnreferenced(publicId, 'video');
    return CloudinaryProvider.deleteAsset(publicId, 'video');
  }
}

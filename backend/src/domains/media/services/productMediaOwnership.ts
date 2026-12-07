import { Product } from "../../../models/Product";

export class ProductMediaInUseError extends Error {
  readonly code = "MEDIA_ASSET_IN_USE";

  constructor() {
    super("Product media cannot be deleted while it is attached to a product");
    this.name = "ProductMediaInUseError";
  }
}

export async function assertProductMediaUnreferenced(
  publicId: string,
  kind: "image" | "video",
): Promise<void> {
  const path = kind === "image" ? "images.publicId" : "videos.publicId";
  if (await Product.exists({ [path]: publicId })) throw new ProductMediaInUseError();
}

/** PostgreSQL media IDs are stored on product images and can also appear in
 * legacy publicId fields. Video URLs may point directly at /api/media/:id. */
export async function assertPostgresProductMediaUnreferenced(mediaId: string): Promise<void> {
  if (await Product.exists({
    $or: [
      { "images.mediaId": mediaId },
      { "images.publicId": mediaId },
      { "videos.mediaId": mediaId },
      { "videos.publicId": mediaId },
      { "videos.url": { $regex: `/api/media/${mediaId}(?:$|[?#])` } },
    ],
  })) throw new ProductMediaInUseError();
}

const mockUploadBuffer = jest.fn();
const mockUploadRemote = jest.fn();
const mockDeleteAsset = jest.fn();
const mockCloudinaryUrl = jest.fn((publicId: string) => `https://media.test/${publicId}`);
const mockProductExists = jest.fn();

jest.mock("../../providers/CloudinaryProvider", () => ({
  ...jest.requireActual("../../providers/CloudinaryProvider"),
  CloudinaryProvider: {
    uploadBuffer: (...args: unknown[]) => mockUploadBuffer(...args),
    uploadRemote: (...args: unknown[]) => mockUploadRemote(...args),
    deleteAsset: (...args: unknown[]) => mockDeleteAsset(...args),
    url: (...args: unknown[]) => mockCloudinaryUrl(...args),
  },
}));
jest.mock("../../../../models/Product", () => ({
  Product: { exists: (...args: unknown[]) => mockProductExists(...args) },
}));

import { MediaImageService } from "../MediaImageService";
import { MediaVideoService } from "../MediaVideoService";
import { isProductAssetPublicId } from "../../providers/CloudinaryProvider";

describe("product media lifecycle", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("restricts destructive operations to canonical product asset IDs", () => {
    expect(isProductAssetPublicId("products/item-1/image_1")).toBe(true);
    expect(isProductAssetPublicId("products/videos/item-1/clip")).toBe(true);
    expect(isProductAssetPublicId("users/item-1/avatar")).toBe(false);
    expect(isProductAssetPublicId("products/../private/file")).toBe(false);
    expect(isProductAssetPublicId("products//private")).toBe(false);
  });

  it("deletes already-uploaded images when a later image upload fails", async () => {
    mockUploadBuffer
      .mockResolvedValueOnce({ secure_url: "https://media.test/one", public_id: "products/one", width: 900, height: 900 })
      .mockRejectedValueOnce(new Error("provider unavailable"));
    mockDeleteAsset.mockResolvedValue(true);
    mockProductExists.mockResolvedValue(null);

    const service = new MediaImageService();
    await expect(service.uploadBuffersWithVariants([Buffer.from("one"), Buffer.from("two")]))
      .rejects.toThrow("provider unavailable");

    expect(mockDeleteAsset).toHaveBeenCalledTimes(1);
    expect(mockDeleteAsset).toHaveBeenCalledWith("products/one");
  });

  it("requests video resource handling and returns duration and thumbnail metadata", async () => {
    mockUploadBuffer.mockResolvedValue({
      secure_url: "https://media.test/clip.mp4",
      public_id: "products/videos/clip",
      duration: 12.5,
    });

    const result = await new MediaVideoService().uploadBuffer(Buffer.from("video"));

    expect(mockUploadBuffer).toHaveBeenCalledWith(Buffer.from("video"), {
      folder: "products/videos",
      resource_type: "video",
    });
    expect(result).toEqual({
      url: "https://media.test/clip.mp4",
      publicId: "products/videos/clip",
      duration: 12.5,
      thumbnail: "https://media.test/products/videos/clip",
    });
    expect(mockCloudinaryUrl).toHaveBeenCalledWith("products/videos/clip", {
      resource_type: "video",
      format: "jpg",
      transformation: [{ start_offset: "0" }],
    });
  });

  it("will not delete a product image while a product still references it", async () => {
    mockProductExists.mockResolvedValue({ _id: "product-1" });

    await expect(new MediaImageService().deleteProductImage("products/item-1/image"))
      .rejects.toThrow("Product media cannot be deleted while it is attached to a product");
    expect(mockProductExists).toHaveBeenCalledWith({ "images.publicId": "products/item-1/image" });
    expect(mockDeleteAsset).not.toHaveBeenCalled();
  });
});

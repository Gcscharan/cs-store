/**
 * Contract tests for the current Cloudinary media adapter.
 *
 * The former suite targeted a removed CloudinaryService class and methods
 * (getVideoMetadata, eager transforms, and thumbnail deletion) that are not
 * part of the active provider contract. The active flow is
 * MediaVideoService -> CloudinaryProvider -> Cloudinary SDK.
 */
import { v2 as cloudinary } from "cloudinary";
import { MediaVideoService } from "../../domains/media/services/MediaVideoService";
import { CloudinaryProvider } from "../../domains/media/providers/CloudinaryProvider";

jest.mock("cloudinary", () => ({
  v2: {
    config: jest.fn(),
    uploader: {
      upload_stream: jest.fn(),
      destroy: jest.fn(),
      upload: jest.fn(),
    },
    url: jest.fn(),
  },
}));

describe("current Cloudinary media contract", () => {
  const uploadStream = cloudinary.uploader.upload_stream as jest.Mock;
  const destroy = cloudinary.uploader.destroy as jest.Mock;
  const url = cloudinary.url as jest.Mock;
  const service = new MediaVideoService();

  beforeEach(() => jest.clearAllMocks());

  it("uploads video through the provider and maps metadata into the media service result", async () => {
    const buffer = Buffer.from("video-bytes");
    const end = jest.fn((bytes: Buffer) => {
      expect(bytes).toEqual(buffer);
      uploadStream.mock.calls[0][1](null, {
        secure_url: "https://cdn.example/products/videos/clip.mp4",
        public_id: "products/videos/clip",
        duration: 12.5,
      });
    });
    uploadStream.mockReturnValue({ end });
    url.mockReturnValue("https://cdn.example/products/videos/clip.jpg");

    await expect(service.uploadBuffer(buffer)).resolves.toEqual({
      url: "https://cdn.example/products/videos/clip.mp4",
      publicId: "products/videos/clip",
      thumbnail: "https://cdn.example/products/videos/clip.jpg",
      duration: 12.5,
    });

    expect(uploadStream).toHaveBeenCalledWith(
      expect.objectContaining({ folder: "products/videos", resource_type: "video" }),
      expect.any(Function)
    );
    expect(url).toHaveBeenCalledWith("products/videos/clip", {
      resource_type: "video",
      format: "jpg",
      transformation: [{ start_offset: "0" }],
    });
  });

  it("uses a caller supplied product video folder", async () => {
    uploadStream.mockImplementation((_options: unknown, callback: Function) => ({
      end: () => callback(null, { secure_url: "https://cdn.example/a.mp4", public_id: "products/custom/a", duration: 1 }),
    }));
    url.mockReturnValue("thumb");

    await service.uploadBuffer(Buffer.from("x"), { folder: "products/custom" });

    expect(uploadStream).toHaveBeenCalledWith(
      expect.objectContaining({ folder: "products/custom", resource_type: "video" }),
      expect.any(Function)
    );
  });

  it("propagates provider upload errors", async () => {
    const failure = new Error("provider unavailable");
    uploadStream.mockImplementation((_options: unknown, callback: Function) => ({ end: () => callback(failure, null) }));
    await expect(service.uploadBuffer(Buffer.from("x"))).rejects.toThrow("provider unavailable");
  });

  it("preserves an omitted duration as undefined", async () => {
    uploadStream.mockImplementation((_options: unknown, callback: Function) => ({
      end: () => callback(null, { secure_url: "https://cdn.example/a.mp4", public_id: "products/videos/a" }),
    }));
    url.mockReturnValue("thumb");
    await expect(service.uploadBuffer(Buffer.from("x"))).resolves.toMatchObject({ duration: undefined });
  });

  it("deletes only product assets and reports provider deletion success", async () => {
    destroy.mockResolvedValue({ result: "ok" });
    await expect(CloudinaryProvider.deleteAsset("products/videos/clip", "video")).resolves.toBe(true);
    expect(destroy).toHaveBeenCalledWith("products/videos/clip", { resource_type: "video", invalidate: true });
  });

  it("treats an already missing product asset as successfully deleted", async () => {
    destroy.mockResolvedValue({ result: "not found" });
    await expect(CloudinaryProvider.deleteAsset("products/images/old", "image")).resolves.toBe(true);
  });

  it("rejects deletion of assets outside the product namespace before contacting Cloudinary", async () => {
    await expect(CloudinaryProvider.deleteAsset("users/private/avatar", "image")).rejects.toThrow("Only product media assets");
    expect(destroy).not.toHaveBeenCalled();
  });

  it("rejects traversal-like asset identifiers before contacting Cloudinary", async () => {
    await expect(CloudinaryProvider.deleteAsset("products/videos/../private", "video")).rejects.toThrow("Only product media assets");
    expect(destroy).not.toHaveBeenCalled();
  });

  it("returns false for provider deletion results other than ok or not found", async () => {
    destroy.mockResolvedValue({ result: "error" });
    await expect(CloudinaryProvider.deleteAsset("products/videos/clip", "video")).resolves.toBe(false);
  });

  it("maps image dimensions and duration from the upload SDK result", async () => {
    uploadStream.mockImplementation((_options: unknown, callback: Function) => ({
      end: () => callback(null, { secure_url: "https://cdn.example/img.jpg", public_id: "products/img", width: 640, height: 480, duration: 3 }),
    }));
    await expect(CloudinaryProvider.uploadBuffer(Buffer.from("image"))).resolves.toMatchObject({
      secure_url: "https://cdn.example/img.jpg", public_id: "products/img", width: 640, height: 480, duration: 3,
    });
  });

  it("uses the provider's default products folder and image resource type", async () => {
    uploadStream.mockImplementation((_options: unknown, callback: Function) => ({
      end: () => callback(null, { secure_url: "img", public_id: "products/image" }),
    }));
    await CloudinaryProvider.uploadBuffer(Buffer.from("image"));
    expect(uploadStream).toHaveBeenCalledWith(
      expect.objectContaining({ folder: "products", resource_type: "image", format: "jpg" }),
      expect.any(Function)
    );
  });

  it("forwards an explicit public identifier to the SDK", async () => {
    uploadStream.mockImplementation((_options: unknown, callback: Function) => ({
      end: () => callback(null, { secure_url: "video", public_id: "products/videos/fixed" }),
    }));
    await CloudinaryProvider.uploadBuffer(Buffer.from("video"), {
      folder: "products/videos", resource_type: "video", public_id: "fixed",
    });
    expect(uploadStream).toHaveBeenCalledWith(
      expect.objectContaining({ folder: "products/videos", resource_type: "video", public_id: "fixed" }),
      expect.any(Function)
    );
  });

  it("forwards an empty buffer unchanged to the upload stream", async () => {
    const end = jest.fn((_bytes: Buffer) => uploadStream.mock.calls[0][1](null, {
      secure_url: "empty", public_id: "products/empty",
    }));
    uploadStream.mockReturnValue({ end });
    await CloudinaryProvider.uploadBuffer(Buffer.alloc(0));
    expect(end).toHaveBeenCalledWith(Buffer.alloc(0));
  });

  it("rejects when the upload SDK returns no result", async () => {
    uploadStream.mockImplementation((_options: unknown, callback: Function) => ({ end: () => callback(null, null) }));
    await expect(CloudinaryProvider.uploadBuffer(Buffer.from("x"))).rejects.toBeNull();
  });

  it("maps remote upload options and metadata through the SDK adapter", async () => {
    (cloudinary.uploader.upload as jest.Mock).mockResolvedValue({
      secure_url: "https://cdn.example/remote.jpg", public_id: "products/remote", width: 10, height: 20,
    });
    await expect(CloudinaryProvider.uploadRemote("https://source.example/image.jpg", {
      folder: "products/imports", resource_type: "image", quality: "auto", fetch_format: "auto",
    })).resolves.toMatchObject({ secure_url: "https://cdn.example/remote.jpg", public_id: "products/remote", width: 10, height: 20 });
    expect(cloudinary.uploader.upload).toHaveBeenCalledWith("https://source.example/image.jpg", expect.objectContaining({
      folder: "products/imports", resource_type: "image", quality: "auto", fetch_format: "auto",
    }));
  });

  it("propagates errors from Cloudinary asset deletion", async () => {
    destroy.mockRejectedValue(new Error("delete unavailable"));
    await expect(CloudinaryProvider.deleteAsset("products/videos/clip", "video")).rejects.toThrow("delete unavailable");
  });

  it("accepts product identifiers that include a file extension", async () => {
    destroy.mockResolvedValue({ result: "ok" });
    await expect(CloudinaryProvider.deleteAsset("products/videos/clip.mp4", "video")).resolves.toBe(true);
    expect(destroy).toHaveBeenCalledWith("products/videos/clip.mp4", { resource_type: "video", invalidate: true });
  });

  it("accepts long identifiers within the product namespace", async () => {
    const publicId = `products/videos/${"a".repeat(200)}`;
    destroy.mockResolvedValue({ result: "ok" });
    await expect(CloudinaryProvider.deleteAsset(publicId, "video")).resolves.toBe(true);
  });

  it("rejects unsupported punctuation in product identifiers", async () => {
    await expect(CloudinaryProvider.deleteAsset("products/videos/clip@private", "video"))
      .rejects.toThrow("Only product media assets");
    expect(destroy).not.toHaveBeenCalled();
  });
});

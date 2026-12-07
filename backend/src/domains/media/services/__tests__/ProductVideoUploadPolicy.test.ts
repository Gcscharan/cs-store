import {
  isAcceptedProductVideoUpload,
  PRODUCT_VIDEO_MAX_UPLOAD_BYTES,
} from "../productVideoUploadPolicy";

describe("product video upload policy", () => {
  it("accepts nonempty video files up to the configured 10 MB bound", () => {
    expect(PRODUCT_VIDEO_MAX_UPLOAD_BYTES).toBe(10 * 1024 * 1024);
    expect(isAcceptedProductVideoUpload({ mimetype: "video/mp4", size: PRODUCT_VIDEO_MAX_UPLOAD_BYTES })).toBe(true);
  });

  it.each([
    undefined,
    { mimetype: "image/jpeg", size: 100 },
    { mimetype: "video/mp4", size: 0 },
    { mimetype: "video/mp4", size: PRODUCT_VIDEO_MAX_UPLOAD_BYTES + 1 },
  ])("rejects missing, empty, non-video or oversized uploads", (file) => {
    expect(isAcceptedProductVideoUpload(file)).toBe(false);
  });
});

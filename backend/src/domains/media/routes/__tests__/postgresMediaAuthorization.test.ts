import { canReadPrivateMedia } from "../../controllers/PostgresMediaController";
import { isRoleAllowedForPurpose } from "../postgresMediaRoutes";

describe("PostgreSQL media authorization policy", () => {
  it("restricts product media writes to admins", () => {
    expect(isRoleAllowedForPurpose("product_image", "admin")).toBe(true);
    expect(isRoleAllowedForPurpose("product_video", "customer")).toBe(false);
  });

  it("restricts KYC uploads to delivery partners and admins", () => {
    expect(isRoleAllowedForPurpose("delivery_kyc", "delivery")).toBe(true);
    expect(isRoleAllowedForPurpose("delivery_kyc", "admin")).toBe(true);
    expect(isRoleAllowedForPurpose("delivery_kyc", "customer")).toBe(false);
  });

  it("allows private media only to its owner or an admin", () => {
    const media = { ownerId: "user-1" };
    expect(canReadPrivateMedia(media, { _id: "user-1", role: "delivery" })).toBe(true);
    expect(canReadPrivateMedia(media, { _id: "user-2", role: "customer" })).toBe(false);
    expect(canReadPrivateMedia(media, { _id: "admin-1", role: "admin" })).toBe(true);
    expect(canReadPrivateMedia(media, undefined)).toBe(false);
  });
});

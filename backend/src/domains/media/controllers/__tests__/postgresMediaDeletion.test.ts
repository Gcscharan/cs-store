const mockFindMetadataById = jest.fn();
const mockSoftDelete = jest.fn();
const mockAssertUnreferenced = jest.fn();
const mockGetPostgresPool = jest.fn(() => ({}));

jest.mock("../../repositories/PostgresMediaRepository", () => ({ PostgresMediaRepository: jest.fn() }));
jest.mock("../../services/PostgresMediaStorageService", () => ({
  MediaStorageService: jest.fn().mockImplementation(() => ({
    findMetadataById: (...args: unknown[]) => mockFindMetadataById(...args),
    softDelete: (...args: unknown[]) => mockSoftDelete(...args),
  })),
  MediaValidationError: class MediaValidationError extends Error {},
}));
jest.mock("../../../../postgres/pool", () => ({ getPostgresPool: (...args: unknown[]) => mockGetPostgresPool(...args) }));
jest.mock("../../services/productMediaOwnership", () => ({
  assertPostgresProductMediaUnreferenced: (...args: unknown[]) => mockAssertUnreferenced(...args),
  ProductMediaInUseError: class ProductMediaInUseError extends Error {},
}));

import { deletePostgresMedia } from "../PostgresMediaController";

function makeResponse() {
  const res: any = {
    statusCode: 200,
    body: undefined,
    ended: false,
    status(code: number) { this.statusCode = code; return this; },
    json(body: unknown) { this.body = body; return this; },
    end() { this.ended = true; return this; },
  };
  return res;
}

describe("PostgreSQL product media deletion protection", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockFindMetadataById.mockResolvedValue({ id: "123e4567-e89b-42d3-a456-426614174000", purpose: "product_image", ownerId: "admin-1" });
    mockSoftDelete.mockResolvedValue({});
    mockAssertUnreferenced.mockResolvedValue(undefined);
  });

  it("returns conflict and preserves media still attached to a product", async () => {
    mockAssertUnreferenced.mockRejectedValue(new Error("Product media cannot be deleted while it is attached to a product"));
    // The controller maps the ownership guard's typed error. Give the mock the same error class identity.
    const { ProductMediaInUseError } = jest.requireMock("../../services/productMediaOwnership");
    mockAssertUnreferenced.mockRejectedValue(new ProductMediaInUseError("attached"));

    const res = makeResponse();
    await deletePostgresMedia({
      params: { id: "123e4567-e89b-42d3-a456-426614174000" },
      user: { _id: "admin-1", role: "admin" },
    } as any, res);

    expect(res.statusCode).toBe(409);
    expect(res.body).toMatchObject({ code: "MEDIA_IN_USE" });
    expect(mockAssertUnreferenced).toHaveBeenCalledWith("123e4567-e89b-42d3-a456-426614174000");
    expect(mockSoftDelete).not.toHaveBeenCalled();
  });
});

const mockStore = jest.fn();
const mockSoftDelete = jest.fn();
const mockAssertUnreferenced = jest.fn();
const mockProductSave = jest.fn();

jest.mock("../../../../models/Product", () => ({
  Product: jest.fn().mockImplementation(() => ({ save: (...args: unknown[]) => mockProductSave(...args) })),
}));
jest.mock("../../../media/services/PostgresMediaStorageService", () => ({
  MediaStorageService: jest.fn().mockImplementation(() => ({ store: (...args: unknown[]) => mockStore(...args), softDelete: (...args: unknown[]) => mockSoftDelete(...args) })),
}));
jest.mock("../../../media/repositories/PostgresMediaRepository", () => ({ PostgresMediaRepository: jest.fn() }));
jest.mock("../../../../postgres/pool", () => ({ getPostgresPool: jest.fn(() => ({})) }));
jest.mock("../../../media/services/productMediaOwnership", () => ({
  assertPostgresProductMediaUnreferenced: (...args: unknown[]) => mockAssertUnreferenced(...args),
  ProductMediaInUseError: class ProductMediaInUseError extends Error {},
}));
jest.mock("../../../../utils/productImageValidation", () => ({
  validateAndProcessProductImage: jest.fn(async () => ({ valid: true, processedBuffer: Buffer.from("processed"), width: 600, height: 600 })),
}));
jest.mock("../../../../services/autoTranslateService", () => ({ translateProduct: jest.fn(async () => ({ nameTranslations: {}, descriptionTranslations: {} })) }));
jest.mock("../../../../middleware/cache", () => ({ invalidateCache: { products: jest.fn(), product: jest.fn() } }));
jest.mock("../../../../utils/productReadCache", () => ({
  buildCategoriesCacheKey: jest.fn(), buildProductDetailCacheKey: jest.fn(), buildProductsListCacheKey: jest.fn(),
  cacheGetJson: jest.fn(), cacheSetJson: jest.fn(),
}));
jest.mock("../../../../services/versionService", () => ({ versionService: {} }));
jest.mock("../../../../services/stockMonitorService", () => ({ stockMonitorService: {} }));
jest.mock("../../../communication/services/notificationService", () => ({ dispatchToAllUsers: jest.fn() }));

import { createProduct } from "../productController";
import { validateAndProcessProductImage } from "../../../../utils/productImageValidation";

function makeResponse() {
  const res: any = {
    statusCode: 200,
    body: undefined,
    status(code: number) { this.statusCode = code; return this; },
    json(body: unknown) { this.body = body; return this; },
  };
  return res;
}

describe("product media compensation", () => {
  const previousNodeEnv = process.env.NODE_ENV;

  beforeEach(() => {
    process.env.NODE_ENV = "production";
    jest.clearAllMocks();
    mockProductSave.mockRejectedValue(new Error("product persistence failed"));
    mockSoftDelete.mockResolvedValue({});
    mockAssertUnreferenced.mockResolvedValue(undefined);
  });

  afterAll(() => {
    process.env.NODE_ENV = previousNodeEnv;
  });

  it("compensates a failed product create only for media newly inserted by that request", async () => {
    mockStore
      .mockResolvedValueOnce({ media: { id: "new-media-id" }, duplicate: false })
      .mockResolvedValueOnce({ media: { id: "existing-deduplicated-id" }, duplicate: true });

    const res = makeResponse();
    await createProduct({
      user: { _id: "admin-1", role: "admin" },
      files: [
        { size: 10, mimetype: "image/png", buffer: Buffer.from("one"), originalname: "one.png" },
        { size: 10, mimetype: "image/png", buffer: Buffer.from("two"), originalname: "two.png" },
      ],
      body: { name: "Tea", description: "Leaf tea", category: "groceries", price: "100", stock: "1", sku: "TEA-001" },
    } as any, res);

    expect(res.statusCode).toBe(500);
    expect(mockStore).toHaveBeenCalledTimes(2);
    expect(mockAssertUnreferenced).toHaveBeenCalledTimes(1);
    expect(mockAssertUnreferenced).toHaveBeenCalledWith("new-media-id");
    expect(mockSoftDelete).toHaveBeenCalledTimes(1);
    expect(mockSoftDelete).toHaveBeenCalledWith("new-media-id");
    expect(mockSoftDelete).not.toHaveBeenCalledWith("existing-deduplicated-id");
  });

  it("compensates earlier new media when a later image fails validation", async () => {
    (validateAndProcessProductImage as jest.Mock)
      .mockResolvedValueOnce({ valid: true, processedBuffer: Buffer.from("processed"), width: 600, height: 600 })
      .mockResolvedValueOnce({ valid: false, errors: ["invalid image"] });
    mockStore.mockResolvedValueOnce({ media: { id: "new-before-validation-error" }, duplicate: false });

    const res = makeResponse();
    await createProduct({
      user: { _id: "admin-1", role: "admin" },
      files: [
        { size: 10, mimetype: "image/png", buffer: Buffer.from("one"), originalname: "one.png" },
        { size: 10, mimetype: "image/png", buffer: Buffer.from("two"), originalname: "two.png" },
      ],
      body: { name: "Tea", description: "Leaf tea", category: "groceries", price: "100", stock: "1", sku: "TEA-002" },
    } as any, res);

    expect(res.statusCode).toBe(422);
    expect(mockStore).toHaveBeenCalledTimes(1);
    expect(mockAssertUnreferenced).toHaveBeenCalledWith("new-before-validation-error");
    expect(mockSoftDelete).toHaveBeenCalledWith("new-before-validation-error");
  });
});

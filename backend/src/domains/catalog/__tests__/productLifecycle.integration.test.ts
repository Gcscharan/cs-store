jest.mock("../../media/services/MediaImageService", () => ({
  MediaImageService: jest.fn().mockImplementation(() => ({
    normalizeProductImages: async (product: unknown) => product,
    uploadBuffersWithVariants: jest.fn(),
  })),
}));

jest.mock("../../../services/autoTranslateService", () => ({
  translateProduct: jest.fn(async () => ({ nameTranslations: {}, descriptionTranslations: {} })),
}));

jest.mock("../../../middleware/cache", () => ({
  invalidateCache: { product: jest.fn(async () => undefined), products: jest.fn(async () => undefined) },
  buildCategoriesCacheKey: jest.fn(() => "categories"),
  buildProductDetailCacheKey: jest.fn(() => "product"),
  buildProductsListCacheKey: jest.fn(() => "products"),
  cacheGetJson: jest.fn(async () => null),
  cacheSetJson: jest.fn(async () => undefined),
}));

jest.mock("../../../utils/productReadCache", () => ({
  buildCategoriesCacheKey: jest.fn(() => "categories"),
  buildProductDetailCacheKey: jest.fn(() => "product"),
  buildProductsListCacheKey: jest.fn(() => "products"),
  cacheGetJson: jest.fn(async () => null),
  cacheSetJson: jest.fn(async () => undefined),
}));

import { Product } from "../../../models/Product";
import { connect, clear, close } from "../../../tests/setup";
import { createProduct, deleteProduct, updateProduct } from "../controllers/productController";

function makeResponse() {
  const response: any = {
    statusCode: 200,
    body: undefined,
    status(code: number) { this.statusCode = code; return this; },
    json(body: unknown) { this.body = body; return this; },
  };
  return response;
}

describe("catalog product write lifecycle against isolated MongoDB", () => {
  beforeAll(async () => {
    process.env.NODE_ENV = "test";
    await connect();
    await Product.init();
  });

  beforeEach(async () => {
    await clear();
  });

  afterAll(async () => {
    await close();
  });

  it("creates with an upload, deactivates, edits, republishes, and soft deletes", async () => {
    const createRes = makeResponse();
    await createProduct({
      files: [{
        size: 12,
        mimetype: "image/png",
        buffer: Buffer.from("image"),
        originalname: "tea.png",
      }],
      body: {
        name: "Tea",
        description: "Leaf tea",
        category: "groceries",
        price: "100",
        stock: "0",
        sku: " tea-001 ",
      },
    } as any, createRes);

    expect(createRes.statusCode).toBe(201);
    const created = await Product.findOne({ sku: "TEA-001" });
    expect(created).toMatchObject({
      name: "Tea",
      stock: 0,
      sku: "TEA-001",
      status: "published",
      isActive: true,
      isSellable: true,
    });

    const deactivateRes = makeResponse();
    await updateProduct({ params: { id: created!._id.toString() }, body: { status: "draft" } } as any, deactivateRes);
    expect(deactivateRes.statusCode).toBe(200);
    expect(await Product.findById(created!._id)).toMatchObject({
      status: "draft",
      isActive: false,
      isSellable: false,
    });

    const editDraftRes = makeResponse();
    await updateProduct({
      params: { id: created!._id.toString() },
      body: { name: "Updated tea", price: "120", pricePerUnit: "100", sku: "tea-002" },
    } as any, editDraftRes);
    expect(editDraftRes.statusCode).toBe(200);
    expect(await Product.findById(created!._id)).toMatchObject({ name: "Updated tea", sku: "TEA-002", status: "draft" });

    const publishRes = makeResponse();
    await updateProduct({ params: { id: created!._id.toString() }, body: { status: "published" } } as any, publishRes);
    expect(publishRes.statusCode).toBe(200);
    expect(await Product.findById(created!._id)).toMatchObject({ status: "published", isActive: true, isSellable: true });

    const deactivateAgainRes = makeResponse();
    await updateProduct({ params: { id: created!._id.toString() }, body: { status: "draft" } } as any, deactivateAgainRes);
    expect(deactivateAgainRes.statusCode).toBe(200);
    expect(await Product.findById(created!._id)).toMatchObject({ status: "draft", isActive: false, isSellable: false });

    const deleteRes = makeResponse();
    await deleteProduct({ params: { id: created!._id.toString() } } as any, deleteRes);
    expect(deleteRes.statusCode).toBe(200);
    const deleted = await Product.findById(created!._id);
    expect(deleted?.deletedAt).toBeInstanceOf(Date);
    expect(deleted).toMatchObject({ isActive: false, isSellable: false });
  });

  it("returns a conflict for an SKU that differs only by case", async () => {
    await Product.create({
      name: "One",
      description: "Product one",
      category: "groceries",
      price: 100,
      pricePerUnit: 100,
      stock: 1,
      weight: 0,
      sku: "ONE-1",
    });
    const response = makeResponse();
    await createProduct({
      files: [{ size: 1, mimetype: "image/png", buffer: Buffer.from("x"), originalname: "one.png" }],
      body: {
        name: "Two",
        description: "Product two",
        category: "groceries",
        price: "100",
        stock: "1",
        sku: "one-1",
      },
    } as any, response);
    expect(response.statusCode).toBe(409);
    expect(response.body).toMatchObject({ field: "sku" });
  });

  it("rejects invalid prices and categories before saving a product", async () => {
    const response = makeResponse();
    await createProduct({
      files: [{ size: 1, mimetype: "image/png", buffer: Buffer.from("x"), originalname: "bad.png" }],
      body: {
        name: "Invalid",
        description: "Invalid product",
        category: "not-a-category",
        price: "NaN",
        stock: "1",
      },
    } as any, response);
    expect(response.statusCode).toBe(400);
    expect(await Product.countDocuments()).toBe(0);
  });
});

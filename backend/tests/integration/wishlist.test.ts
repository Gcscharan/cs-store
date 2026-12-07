import request from "supertest";
import app from "../helpers/testApp";
import { createTestAdmin, createTestUser, getAuthHeaders } from "../helpers/auth";

describe("customer wishlist API", () => {
  it("requires a customer identity for wishlist reads and mutations", async () => {
    await request(app).get("/api/wishlist").expect(401);

    const admin = await createTestAdmin();
    const headers = getAuthHeaders(admin);
    await request(app).get("/api/wishlist").set(headers).expect(403);
    await request(app).post("/api/wishlist/507f1f77bcf86cd799439011").set(headers).expect(403);
    await request(app).delete("/api/wishlist/507f1f77bcf86cd799439011").set(headers).expect(403);
  });

  it("isolates each customer's list and makes add/remove idempotent", async () => {
    const owner = await createTestUser();
    const other = await createTestUser({ email: `wishlist-other-${Date.now()}@example.invalid` });
    const product = await global.createTestProduct({ name: "Wishlist Isolation Product", price: 45, stock: 8 });
    const ownerHeaders = getAuthHeaders(owner);
    const otherHeaders = getAuthHeaders(other);

    const firstAdd = await request(app)
      .post(`/api/wishlist/${product._id}`)
      .set(ownerHeaders)
      .expect(200);
    expect(firstAdd.body).toMatchObject({ success: true, added: true });

    const repeatedAdd = await request(app)
      .post(`/api/wishlist/${product._id}`)
      .set(ownerHeaders)
      .expect(200);
    expect(repeatedAdd.body).toMatchObject({ success: true, added: false });

    const otherList = await request(app).get("/api/wishlist").set(otherHeaders).expect(200);
    expect(otherList.body.data.items).toEqual([]);
    await request(app).delete(`/api/wishlist/${product._id}`).set(otherHeaders).expect(200)
      .then((response) => expect(response.body).toMatchObject({ success: true, removed: false }));

    const ownerList = await request(app).get("/api/wishlist").set(ownerHeaders).expect(200);
    expect(ownerList.body.data.items).toHaveLength(1);
    expect(ownerList.body.data.items[0]).toMatchObject({
      productId: String(product._id),
      isAvailable: true,
      product: { _id: String(product._id), name: "Wishlist Isolation Product", price: 45 },
    });

    const removed = await request(app).delete(`/api/wishlist/${product._id}`).set(ownerHeaders).expect(200);
    expect(removed.body).toMatchObject({ success: true, removed: true });
    const repeatedRemove = await request(app).delete(`/api/wishlist/${product._id}`).set(ownerHeaders).expect(200);
    expect(repeatedRemove.body).toMatchObject({ success: true, removed: false });
  });

  it("handles simultaneous duplicate adds as a single saved product", async () => {
    const owner = await createTestUser();
    const headers = getAuthHeaders(owner);
    const product = await global.createTestProduct({ name: "Concurrent Wishlist Product", price: 72, stock: 4 });

    const responses = await Promise.all(
      Array.from({ length: 8 }, () => request(app).post(`/api/wishlist/${product._id}`).set(headers)),
    );
    expect(responses.every((response) => response.status === 200)).toBe(true);
    expect(responses.filter((response) => response.body.added === true)).toHaveLength(1);

    const list = await request(app).get("/api/wishlist").set(headers).expect(200);
    expect(list.body.data.items.filter((item: any) => item.productId === String(product._id))).toHaveLength(1);
    expect(list.body.data.count).toBe(1);

    const removeResponses = await Promise.all(
      Array.from({ length: 8 }, () => request(app).delete(`/api/wishlist/${product._id}`).set(headers)),
    );
    expect(removeResponses.every((response) => response.status === 200)).toBe(true);
    expect(removeResponses.filter((response) => response.body.removed === true)).toHaveLength(1);
    const afterRemove = await request(app).get("/api/wishlist").set(headers).expect(200);
    expect(afterRemove.body.data.items).toEqual([]);
  });

  it("hydrates current price and marks inactive, out-of-stock or deleted products unavailable", async () => {
    const owner = await createTestUser();
    const headers = getAuthHeaders(owner);
    const product = await global.createTestProduct({ name: "Dynamic Wishlist Product", price: 25, stock: 3 });
    await request(app).post(`/api/wishlist/${product._id}`).set(headers).expect(200);

    const { Product } = await import("../../src/models/Product");
    await Product.findByIdAndUpdate(product._id, { $set: { price: 39, stock: 0 } });

    const list = await request(app).get("/api/wishlist").set(headers).expect(200);
    expect(list.body.data.items).toHaveLength(1);
    expect(list.body.data.items[0]).toMatchObject({
      productId: String(product._id),
      isAvailable: false,
      product: { price: 39, stock: 0, availableStock: 0 },
    });
  });

  it("keeps a saved product reference when its product record is deleted", async () => {
    const owner = await createTestUser();
    const headers = getAuthHeaders(owner);
    const product = await global.createTestProduct({ name: "Deleted Wishlist Product", price: 25, stock: 3 });
    await request(app).post(`/api/wishlist/${product._id}`).set(headers).expect(200);

    const { Product } = await import("../../src/models/Product");
    await Product.findByIdAndDelete(product._id);

    const list = await request(app).get("/api/wishlist").set(headers).expect(200);
    expect(list.body.data.items).toEqual([
      expect.objectContaining({ productId: String(product._id), product: null, isAvailable: false }),
    ]);
  });
});

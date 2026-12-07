import request from "supertest";

import app from "../../src/app";
import { SupportRequest } from "../../src/models/SupportRequest";
import Notification from "../../src/models/Notification";

/**
 * Support request feature: a delivery partner (or customer) raises a help
 * request; it persists and appears in the admin inbox; admin can resolve it.
 */
describe("Support requests", () => {
  it("delivery partner raises a request → persists → admin lists → admin resolves", async () => {
    const driver = await (global as any).createTestUser({ email: "support-driver@example.com", role: "delivery", status: "active" });
    const driverToken = await (global as any).getAuthToken(driver);

    const createRes = await request(app)
      .post("/api/support/requests")
      .set("Authorization", `Bearer ${driverToken}`)
      .send({ category: "order-earning", subject: "Order Earning Issue", message: "My earning for order #123 is missing." });

    expect(createRes.status).toBe(201);
    expect(createRes.body.success).toBe(true);
    expect(createRes.body.status).toBe("OPEN");
    const requestId = String(createRes.body.requestId);

    // Persisted with the requester's role + category.
    const persisted = await SupportRequest.findById(requestId).lean();
    expect(persisted).toBeTruthy();
    expect((persisted as any).role).toBe("delivery");
    expect((persisted as any).category).toBe("order-earning");
    expect((persisted as any).status).toBe("OPEN");
    expect((persisted as any).messages).toHaveLength(1);
    expect((persisted as any).messages[0]).toMatchObject({ authorRole: "delivery", body: "My earning for order #123 is missing." });

    // Admin sees it in the inbox.
    const admin = await (global as any).createTestUser({ email: "support-admin@example.com", role: "admin" });
    const adminToken = await (global as any).getAuthToken(admin);

    const listRes = await request(app)
      .get("/api/admin/support-requests?status=OPEN")
      .set("Authorization", `Bearer ${adminToken}`);
    expect(listRes.status).toBe(200);
    const found = (listRes.body.requests || []).find((r: any) => String(r._id) === requestId);
    expect(found).toBeTruthy();
    expect(found.message).toContain("earning");

    // Admin resolves it.
    const resolveRes = await request(app)
      .post(`/api/admin/support-requests/${requestId}/resolve`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ status: "RESOLVED", adminNote: "Earning credited manually." });
    expect(resolveRes.status).toBe(200);
    expect(resolveRes.body.status).toBe("RESOLVED");

    const after = await SupportRequest.findById(requestId).lean();
    expect((after as any).status).toBe("RESOLVED");
    expect((after as any).resolvedAt).toBeTruthy();
    expect((after as any).adminNote).toBe("Earning credited manually.");
    const customerToken = await (global as any).getAuthToken(driver);
    const customerView = await request(app)
      .get(`/api/support/requests/${requestId}`)
      .set("Authorization", `Bearer ${customerToken}`);
    expect(customerView.status).toBe(200);
    expect(customerView.body.request.adminNote).toBeUndefined();
    expect(customerView.body.request.resolvedBy).toBeUndefined();
  });

  it("rejects an empty request and requires authentication", async () => {
    const user = await (global as any).createTestUser({ email: "support-empty@example.com", role: "delivery", status: "active" });
    const token = await (global as any).getAuthToken(user);

    const noCategory = await request(app)
      .post("/api/support/requests")
      .set("Authorization", `Bearer ${token}`)
      .send({ message: "hi" });
    expect(noCategory.status).toBe(400);

    const unauth = await request(app)
      .post("/api/support/requests")
      .send({ category: "x", message: "hello there" });
    expect([401, 403]).toContain(unauth.status);
  });

  it("non-admin cannot read the support inbox", async () => {
    const driver = await (global as any).createTestUser({ email: "support-noadmin@example.com", role: "delivery", status: "active" });
    const token = await (global as any).getAuthToken(driver);

    const res = await request(app)
      .get("/api/admin/support-requests")
      .set("Authorization", `Bearer ${token}`);
    expect([401, 403]).toContain(res.status);
  });

  it("validates bounded ticket fields and rejects malformed order references", async () => {
    const customer = await (global as any).createTestUser({ email: "support-bounds@example.com", role: "customer" });
    const token = await (global as any).getAuthToken(customer);
    const url = "/api/support/requests";

    const missingMessage = await request(app)
      .post(url)
      .set("Authorization", `Bearer ${token}`)
      .send({ category: "order", message: "  " });
    expect(missingMessage.status).toBe(400);

    const oversized = await request(app)
      .post(url)
      .set("Authorization", `Bearer ${token}`)
      .send({ category: "x".repeat(81), subject: "subject", message: "valid message" });
    expect(oversized.status).toBe(400);

    const oversizedMessage = await request(app)
      .post(url)
      .set("Authorization", `Bearer ${token}`)
      .send({ category: "order", message: "x".repeat(4001) });
    expect(oversizedMessage.status).toBe(400);

    const malformedOrder = await request(app)
      .post(url)
      .set("Authorization", `Bearer ${token}`)
      .send({ category: "order", message: "Need help with my order", orderId: "not-an-object-id" });
    expect(malformedOrder.status).toBe(400);
  });

  it("validates admin workflow states and paginates inbox results", async () => {
    const customer = await (global as any).createTestUser({ email: "support-pages@example.com", role: "customer" });
    const customerToken = await (global as any).getAuthToken(customer);
    const first = await request(app)
      .post("/api/support/requests")
      .set("Authorization", `Bearer ${customerToken}`)
      .send({ category: "order", subject: "First", message: "First support request" });
    const second = await request(app)
      .post("/api/support/requests")
      .set("Authorization", `Bearer ${customerToken}`)
      .send({ category: "delivery", subject: "Second", message: "Second support request" });
    expect(first.status).toBe(201);
    expect(second.status).toBe(201);

    const admin = await (global as any).createTestUser({ email: "support-pages-admin@example.com", role: "admin" });
    const adminToken = await (global as any).getAuthToken(admin);
    const badStatus = await request(app)
      .post(`/api/admin/support-requests/${first.body.requestId}/resolve`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ status: "OPEN" });
    expect(badStatus.status).toBe(400);

    const page = await request(app)
      .get("/api/admin/support-requests?status=OPEN&page=1&limit=1")
      .set("Authorization", `Bearer ${adminToken}`);
    expect(page.status).toBe(200);
    expect(page.body.requests).toHaveLength(1);
    expect(page.body.pagination).toMatchObject({ page: 1, limit: 1 });
    expect(page.body.pagination.total).toBeGreaterThanOrEqual(2);
  });

  it("restricts customer history and replies to the ticket owner and hides admin notes", async () => {
    const owner = await (global as any).createTestUser({ email: "support-owner@example.com", role: "customer" });
    const stranger = await (global as any).createTestUser({ email: "support-stranger@example.com", role: "customer" });
    const admin = await (global as any).createTestUser({ email: "support-reply-admin@example.com", role: "admin" });
    const ownerToken = await (global as any).getAuthToken(owner);
    const strangerToken = await (global as any).getAuthToken(stranger);
    const adminToken = await (global as any).getAuthToken(admin);

    const created = await request(app)
      .post("/api/support/requests")
      .set("Authorization", `Bearer ${ownerToken}`)
      .send({ category: "account", message: "Please help with my account" });
    expect(created.status).toBe(201);
    const id = created.body.requestId;

    const strangerList = await request(app).get("/api/support/requests").set("Authorization", `Bearer ${strangerToken}`);
    expect(strangerList.status).toBe(200);
    expect(strangerList.body.requests.some((r: any) => String(r._id) === id)).toBe(false);
    const strangerDetail = await request(app).get(`/api/support/requests/${id}`).set("Authorization", `Bearer ${strangerToken}`);
    expect(strangerDetail.status).toBe(404);
    const strangerReply = await request(app).post(`/api/support/requests/${id}/replies`).set("Authorization", `Bearer ${strangerToken}`).send({ message: "I am not the owner" });
    expect(strangerReply.status).toBe(404);

    const adminReply = await request(app)
      .post(`/api/admin/support-requests/${id}/replies`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ message: "We are reviewing your request" });
    expect(adminReply.status).toBe(200);
    const inAppNotice = await Notification.findOne({ userId: owner._id, eventType: "SUPPORT_REQUEST_UPDATE", "meta.supportRequestId": id }).lean();
    expect(inAppNotice).toMatchObject({ title: "Support replied", message: "A support agent replied to your request." });
    await request(app)
      .post(`/api/admin/support-requests/${id}/resolve`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ status: "IN_PROGRESS", adminNote: "Internal note" });

    const ownerReply = await request(app)
      .post(`/api/support/requests/${id}/replies`)
      .set("Authorization", `Bearer ${ownerToken}`)
      .send({ message: "Thanks, here is more detail" });
    expect(ownerReply.status).toBe(200);
    const detail = await request(app).get(`/api/support/requests/${id}`).set("Authorization", `Bearer ${ownerToken}`);
    expect(detail.status).toBe(200);
    expect(detail.body.request.adminNote).toBeUndefined();
    expect(detail.body.request.messages.map((m: any) => m.authorRole)).toEqual(["customer", "admin", "customer"]);
    expect(detail.body.request.messages[1].body).toBe("We are reviewing your request");
  });

  it("accepts an order reference only when the authenticated customer owns that order", async () => {
    const owner = await (global as any).createTestUser({ email: "support-order-owner@example.com", role: "customer" });
    const other = await (global as any).createTestUser({ email: "support-order-other@example.com", role: "customer" });
    const ownerToken = await (global as any).getAuthToken(owner);
    const otherToken = await (global as any).getAuthToken(other);
    const order = await (global as any).createTestOrder(owner._id);

    const allowed = await request(app)
      .post("/api/support/requests")
      .set("Authorization", `Bearer ${ownerToken}`)
      .send({ category: "order", message: "Question about my order", orderId: String(order._id) });
    expect(allowed.status).toBe(201);
    const denied = await request(app)
      .post("/api/support/requests")
      .set("Authorization", `Bearer ${otherToken}`)
      .send({ category: "order", message: "Question about another order", orderId: String(order._id) });
    expect(denied.status).toBe(404);
  });

  it("rejects replies to resolved tickets and does not accept malformed status transitions", async () => {
    const customer = await (global as any).createTestUser({ email: "support-resolved@example.com", role: "customer" });
    const admin = await (global as any).createTestUser({ email: "support-resolved-admin@example.com", role: "admin" });
    const customerToken = await (global as any).getAuthToken(customer);
    const adminToken = await (global as any).getAuthToken(admin);
    const created = await request(app).post("/api/support/requests").set("Authorization", `Bearer ${customerToken}`).send({ category: "account", message: "Need account assistance" });
    expect(created.status).toBe(201);
    await request(app).post(`/api/admin/support-requests/${created.body.requestId}/resolve`).set("Authorization", `Bearer ${adminToken}`).send({ status: "RESOLVED" });
    const reply = await request(app).post(`/api/support/requests/${created.body.requestId}/replies`).set("Authorization", `Bearer ${customerToken}`).send({ message: "Additional detail" });
    expect(reply.status).toBe(409);
  });
});

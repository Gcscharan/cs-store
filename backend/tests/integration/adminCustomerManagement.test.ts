import request from "supertest";
import app from "../helpers/testApp";
import { createTestAdmin, createTestUser, getAuthHeaders } from "../helpers/auth";

describe("admin customer management access and projection", () => {
  it("rejects unauthenticated and customer access before exposing customer records", async () => {
    const customer = await createTestUser();

    await request(app).get("/api/admin/users").expect(401);

    const response = await request(app)
      .get("/api/admin/users")
      .set(getAuthHeaders(customer))
      .expect(403);

    expect(response.body.users).toBeUndefined();
  });

  it("returns a paginated minimum profile projection to admins only", async () => {
    const admin = await createTestAdmin();
    const customer = await createTestUser({
      email: "customer-private@example.invalid",
      expoPushToken: "ExponentPushToken[private]",
      addresses: [{
        label: "Home",
        name: "Private Recipient",
        phone: "9876500000",
        addressLine: "Private Street",
        city: "Test City",
        state: "Test State",
        pincode: "521235",
        postal_district: "Test District",
        admin_district: "Test District",
        lat: 17.0956,
        lng: 80.6089,
        isDefault: true,
      }],
    });

    const response = await request(app)
      .get("/api/admin/users?role=customer&page=1&limit=100")
      .set(getAuthHeaders(admin))
      .expect(200);

    expect(response.body.pagination).toMatchObject({ page: 1, limit: 100 });
    expect(response.body.pagination.total).toBeGreaterThanOrEqual(1);

    const selected = response.body.users.find((user: any) => user._id === String(customer._id));
    expect(selected).toBeDefined();
    for (const user of response.body.users) {
      expect(user).toEqual(expect.objectContaining({ role: "customer" }));
      expect(user).not.toHaveProperty("passwordHash");
      expect(user).not.toHaveProperty("addresses");
      expect(user).not.toHaveProperty("expoPushToken");
      expect(user).not.toHaveProperty("oauthProviders");
    }
    expect(response.body.pagination.pages).toBe(Math.ceil(response.body.pagination.total / 100));
  });

  it("filters customers by literal search, role, and status", async () => {
    const admin = await createTestAdmin();
    const marker = `customer+filter-${Date.now()}@example.invalid`;
    const matching = await createTestUser({
      name: "Filter Contract Customer",
      email: marker,
      phone: "9876501111",
      status: "suspended",
    });
    await createTestUser({
      name: "Unrelated Active Customer",
      email: "unrelated@example.invalid",
      phone: "9876501112",
      status: "active",
    });

    const response = await request(app)
      .get(`/api/admin/users?search=${encodeURIComponent("customer+filter")}&role=customer&status=suspended`)
      .set(getAuthHeaders(admin))
      .expect(200);

    expect(response.body.users.map((user: any) => user._id)).toContain(String(matching._id));
    expect(response.body.users).toHaveLength(1);
    expect(response.body.users[0]).toMatchObject({ role: "customer", status: "suspended" });
  });

  it.each(["role=owner", "status=deleted", "search=%25" + "a".repeat(101)])(
    "rejects invalid user filters (%s)",
    async (query) => {
      const admin = await createTestAdmin();
      await request(app)
        .get(`/api/admin/users?${query}`)
        .set(getAuthHeaders(admin))
        .expect(400);
    },
  );
});

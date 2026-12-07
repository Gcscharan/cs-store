const mockCreate = jest.fn();

jest.mock("../../models/AuditLog", () => ({
  AuditLog: { create: (...args: unknown[]) => mockCreate(...args) },
}));

import { auditLog } from "../auditLog";

describe("audit middleware sensitive metadata handling", () => {
  beforeEach(() => {
    mockCreate.mockReset().mockResolvedValue({});
  });

  it("redacts credential-like and direct personal data fields while retaining operational metadata", async () => {
    const req = {
      user: { _id: "actor-1", role: "admin" },
      method: "POST",
      originalUrl: "/api/admin/users",
      baseUrl: "/api/admin",
      path: "/users",
      params: { id: "user-2" },
      query: { email: "person@example.test", page: "2" },
      body: {
        password: "secret-password",
        accessToken: "secret-token",
        email: "person@example.test",
        phone: "+15555550123",
        address: "1 Private Street",
        name: "Private Person",
        status: "active",
      },
      ip: "127.0.0.1",
      headers: { "user-agent": "test-agent" },
      route: { path: "/users" },
    };
    const next = jest.fn();

    await auditLog(req, {}, next);

    expect(next).toHaveBeenCalledTimes(1);
    const metadata = mockCreate.mock.calls[0][0].metadata;
    expect(metadata.query).toMatchObject({ email: "[REDACTED]", page: "2" });
    expect(metadata.body).toMatchObject({
      password: "[REDACTED]",
      accessToken: "[REDACTED]",
      email: "[REDACTED]",
      phone: "[REDACTED]",
      address: "[REDACTED]",
      name: "[REDACTED]",
      status: "active",
    });
    expect(JSON.stringify(metadata)).not.toContain("person@example.test");
    expect(JSON.stringify(metadata)).not.toContain("+15555550123");
    expect(JSON.stringify(metadata)).not.toContain("1 Private Street");
  });
});

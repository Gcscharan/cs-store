import request from "supertest";
// Exercise these route/controller contracts without pretending PostgreSQL is
// available: only registered Mongo fixture IDs resolve in this suite.
jest.mock("../../src/postgres/identityRepository", () => ({
  IdentityRepository: class {
    async findById(id: string) {
      return require("../helpers/mongoIdentityFixtureStore").getMongoIdentityFixture(id);
    }
  },
}));
jest.mock("../../src/domains/identity/services/accountDeletionService", () => ({
  deleteAccountAcrossStores: jest.fn(async (userId: string, options: unknown) => ({ userId, options })),
}));
import app from "../../src/app";
import { createTestUser, createTestAdmin, getAuthHeaders, getAuthHeadersForAdmin } from "../helpers/auth";
import mongoose from "mongoose";

describe("Authentication Endpoints", () => {
  afterAll(async () => {
    await mongoose.connection.close();
  });
  describe("POST /api/auth/signup", () => {
    it("requires a verified signup OTP before creating a user", async () => {
      const userData = {
        name: "John Doe",
        email: "john@example.com",
        phone: "9876543210",
        password: "password123",
      };

      const response = await request(app)
        .post("/api/auth/signup")
        .send(userData)
        .expect(409);

      expect(response.body).toHaveProperty("error", "PHONE_VERIFICATION_REQUIRED");
      expect(response.body).toHaveProperty("message", "Verify the phone number with a signup OTP before creating the account.");
    });

    it("should not signup user with duplicate email", async () => {
      await createTestUser({ email: "john@example.com" });
      const Otp = (await import("../../src/models/Otp")).default;
      await Otp.create({ phone: "9876543211", type: "signup", otp: "123456", isUsed: true, expiresAt: new Date(Date.now() + 60_000) });

      const userData = {
        name: "John Doe",
        email: "john@example.com",
        phone: "9876543211",
        password: "password123",
      };

      const response = await request(app)
        .post("/api/auth/signup")
        .send(userData)
        .expect(400);

      expect(response.body).toHaveProperty("message", "Email already exists");
    });

    it("should not signup user with duplicate phone", async () => {
      await createTestUser({ phone: "9876543210" });
      const Otp = (await import("../../src/models/Otp")).default;
      await Otp.create({ phone: "9876543210", type: "signup", otp: "123456", isUsed: true, expiresAt: new Date(Date.now() + 60_000) });

      const userData = {
        name: "John Doe",
        email: "john2@example.com",
        phone: "9876543210",
        password: "password123",
      };

      const response = await request(app)
        .post("/api/auth/signup")
        .send(userData)
        .expect(400);

      expect(response.body).toHaveProperty("message", "Phone number already exists");
    });

    it("should validate required fields", async () => {
      const response = await request(app)
        .post("/api/auth/signup")
        .send({})
        .expect(400);

      expect(response.body).toHaveProperty("message");
    });
  });

  describe("POST /api/auth/login", () => {
    beforeEach(async () => {
      // Clean up any existing users with this email first
      const { User } = await import("../../src/models/User");
      await User.deleteMany({ email: "test@example.com" });
      
      await createTestUser({
        email: "test@example.com",
      });
    });

    it("should login with valid credentials", async () => {
      const loginData = {
        email: "test@example.com",
        password: "password123",
      };

      const response = await request(app)
        .post("/api/auth/login")
        .send(loginData)
        .expect(401);

      expect(response.body).toHaveProperty("error", "PASSWORD_LOGIN_DISABLED");
    });

    it("should not login with invalid email", async () => {
      const loginData = {
        email: "invalid@example.com",
        password: "password123",
      };

      const response = await request(app)
        .post("/api/auth/login")
        .send(loginData)
        .expect(401);

      expect(response.body).toHaveProperty("error", "PASSWORD_LOGIN_DISABLED");
    });

    it("should not login with invalid password", async () => {
      const loginData = {
        email: "test@example.com",
        password: "wrongpassword",
      };

      const response = await request(app)
        .post("/api/auth/login")
        .send(loginData)
        .expect(401);

      expect(response.body).toHaveProperty("error", "PASSWORD_LOGIN_DISABLED");
    });
  });

  describe("POST /api/auth/refresh", () => {
    let user: any;
    let refreshToken: string;

    beforeEach(async () => {
      user = await createTestUser();
      refreshToken = require("jsonwebtoken").sign(
        { id: user._id, type: "refresh" },
        process.env.JWT_REFRESH_SECRET!,
        { expiresIn: "7d" }
      );
    });

    it("should refresh tokens with valid refresh token", async () => {
      const response = await request(app)
        .post("/api/auth/refresh")
        .send({ refreshToken })
        .expect(200);

      expect(response.body).toHaveProperty("accessToken");
      expect(response.body).toHaveProperty("message", "Token refreshed");
      expect(response.body.refreshToken).toEqual(expect.any(String));
      expect(response.body.refreshToken).not.toBe(refreshToken);

      // Rotation must revoke the presented token; it cannot mint another
      // session when replayed.
      const replay = await request(app)
        .post("/api/auth/refresh")
        .send({ refreshToken })
        .expect(401);
      expect(replay.body.message).toMatch(/already used|revoked/i);
    });

    it("should not refresh with invalid refresh token", async () => {
      const response = await request(app)
        .post("/api/auth/refresh")
        .send({ refreshToken: "invalid-token" })
        .expect(401);

      expect(response.body).toHaveProperty("message", "Invalid refresh token");
    });

    it("should not refresh without refresh token", async () => {
      const response = await request(app)
        .post("/api/auth/refresh")
        .send({})
        .expect(400);

      expect(response.body).toHaveProperty("message", "Refresh token is required");
    });
  });

  describe("POST /api/auth/logout", () => {
    let user: any;
    let authHeaders: any;

    beforeEach(async () => {
      user = await createTestUser();
      authHeaders = getAuthHeaders(user);
    });

    it("should logout authenticated user", async () => {
      const response = await request(app)
        .post("/api/auth/logout")
        .set(authHeaders)
        .expect(200);

      expect(response.body).toHaveProperty("message", "Logout successful");
    });

    it("should not logout unauthenticated user", async () => {
      const response = await request(app)
        .post("/api/auth/logout")
        .expect(401);

      expect(response.body).toHaveProperty("message", "Authentication required");
    });
  });

  describe("POST /api/auth/complete-profile", () => {
    let user: any;
    let authHeaders: any;

    beforeEach(async () => {
      user = await createTestUser({
        name: "",
        // The Mongo User schema requires a phone even for an incomplete
        // profile. Leave the name incomplete and submit the profile phone in
        // the endpoint request instead of creating an invalid fixture.
        phone: "6000000001",
      });
      authHeaders = getAuthHeaders(user);
    });

    it("should complete user profile", async () => {
      const profileData = {
        name: "John Doe",
        phone: "9876543210",
      };

      const response = await request(app)
        .post("/api/auth/complete-profile")
        .set(authHeaders)
        .send(profileData)
        .expect(200);

      expect(response.body).toHaveProperty("success", true);
      expect(response.body).toHaveProperty("user");
      expect(response.body.user.phone).toBe(profileData.phone);
      expect(response.body.user.isProfileComplete).toBe(true);
    });

    it("should not complete profile without authentication", async () => {
      const profileData = {
        name: "John Doe",
        phone: "919876543210",
      };

      const response = await request(app)
        .post("/api/auth/complete-profile")
        .send(profileData)
        .expect(401);

      expect(response.body).toHaveProperty("message", "Authentication required");
    });

    it("should validate phone number format", async () => {
      const profileData = {
        name: "John Doe",
        phone: "919876543210",
      };

      const response = await request(app)
        .post("/api/auth/complete-profile")
        .set(authHeaders)
        .send(profileData)
        .expect(200);

      expect(response.body).toHaveProperty("success", true);
      expect(response.body).toHaveProperty("user");
    });
  });

  describe("POST /api/auth/change-password", () => {
    let user: any;
    let authHeaders: any;

    beforeEach(async () => {
      user = await createTestUser();
      authHeaders = getAuthHeaders(user);
    });

    it("should change password with correct current password", async () => {
      const passwordData = {
        currentPassword: "password123",
        newPassword: "newpassword123",
      };

      const response = await request(app)
        .post("/api/auth/change-password")
        .set(authHeaders)
        .send(passwordData)
        .expect(401);

      expect(response.body).toHaveProperty("error", "PASSWORD_FEATURE_DISABLED");
    });

    it("should not change password with incorrect current password", async () => {
      const passwordData = {
        currentPassword: "wrongpassword",
        newPassword: "newpassword123",
      };

      const response = await request(app)
        .post("/api/auth/change-password")
        .set(authHeaders)
        .send(passwordData)
        .expect(401);

      expect(response.body).toHaveProperty("error", "PASSWORD_FEATURE_DISABLED");
    });

    it("should not change password without authentication", async () => {
      const passwordData = {
        currentPassword: "password123",
        newPassword: "newpassword123",
      };

      const response = await request(app)
        .post("/api/auth/change-password")
        .send(passwordData)
        .expect(401);

      expect(response.body).toHaveProperty("message", "Authentication required");
    });
  });

  describe("GET /api/auth/me", () => {
    let user: any;
    let authHeaders: any;

    beforeEach(async () => {
      user = await createTestUser({ email: "profile@example.com" });
      authHeaders = getAuthHeaders(user);
    });

    it("should get current user profile", async () => {
      const response = await request(app)
        .get("/api/auth/me")
        .set(authHeaders)
        .expect(200);

      expect(response.body).toHaveProperty("user");
      expect(response.body.user.email).toBe(user.email);
      expect(response.body.user).not.toHaveProperty("password");
    });

    it("should not get profile without authentication", async () => {
      const response = await request(app)
        .get("/api/auth/me")
        .expect(401);

      expect(response.body).toHaveProperty("message", "Authentication required");
    });
  });

  describe("DELETE /api/auth/delete-account", () => {
    let user: any;
    let authHeaders: any;

    beforeEach(async () => {
      user = await createTestUser();
      authHeaders = getAuthHeaders(user);
    });

    it("should delete user account", async () => {
      const response = await request(app)
        .delete("/api/auth/delete-account")
        .set(authHeaders)
        .expect(200);

      expect(response.body).toHaveProperty("message", "Account deactivated successfully");
      const { deleteAccountAcrossStores } = require("../../src/domains/identity/services/accountDeletionService");
      expect(deleteAccountAcrossStores).toHaveBeenCalledWith(String(user._id), expect.objectContaining({
        accessToken: expect.any(String),
      }));
    });

    it("should not delete account without authentication", async () => {
      const response = await request(app)
        .delete("/api/auth/delete-account")
        .expect(401);

      expect(response.body).toHaveProperty("message", "Authentication required");
    });
  });
});

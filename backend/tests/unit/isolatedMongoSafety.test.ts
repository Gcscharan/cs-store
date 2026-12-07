import mongoose from "mongoose";
import { queueRedisConnection } from "../../src/config/queueRedis";
import {
  assertIsolatedMongoConnection,
  getIsolatedMongoContext,
} from "../helpers/isolatedMongoReplSet";

describe("safe isolated MongoDB Jest fixture", () => {
  it("connects only to a unique in-memory replica-set database", () => {
    const context = assertIsolatedMongoConnection();
    expect(context.databaseName).toMatch(/^vyaparasetu_test_[a-f0-9]{32}$/);
    expect(context.host).toBe("127.0.0.1");
    expect(context.port).toBeGreaterThan(0);
    expect(getIsolatedMongoContext()).toEqual(context);
    expect(mongoose.connection.name).toBe(context.databaseName);
  });

  it("blocks direct connections to development or production MongoDB URIs", () => {
    expect(() => mongoose.connect("mongodb://127.0.0.1:27017/test-db")).toThrow(
      "Blocked MongoDB connection",
    );
    expect(() => mongoose.createConnection("mongodb+srv://prod.example.invalid/live")).toThrow(
      "Blocked MongoDB connection",
    );
  });

  it("uses an in-memory ioredis test double instead of connecting to Redis", () => {
    expect(process.env.REDIS_URL).toBe("redis://127.0.0.1:1/vyaparasetu_test_blocked");
    expect(queueRedisConnection.status).toBe("ready");
    expect(queueRedisConnection.constructor.name).toBe("MockIORedis");
  });
});

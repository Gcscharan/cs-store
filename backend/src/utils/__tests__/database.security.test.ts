import mongoose from "mongoose";
import { logger } from "../logger";
import { connectDB } from "../database";

describe("database connection logging", () => {
  const previousMongoUri = process.env.MONGODB_URI;
  const testCredential = "db-secret-never-log";

  afterEach(() => {
    if (previousMongoUri === undefined) delete process.env.MONGODB_URI;
    else process.env.MONGODB_URI = previousMongoUri;
    jest.restoreAllMocks();
  });

  it("does not log credentials from configured or driver MongoDB URLs", async () => {
    const connection = mongoose.connection as any;
    const client = connection.client;
    if (!client?.s) throw new Error("The isolated Mongo test connection is unavailable");

    const priorDriverUrl = client.s.url;
    client.s.url = `mongodb://driver:${testCredential}@127.0.0.1:27017/test`;
    process.env.MONGODB_URI = `mongodb://configured:${testCredential}@127.0.0.1:27017/test`;

    jest.spyOn(mongoose, "connect").mockResolvedValue(mongoose as any);
    const info = jest.spyOn(logger, "info").mockImplementation(() => undefined);
    jest.spyOn(logger, "error").mockImplementation(() => undefined);

    try {
      await connectDB();
      expect(JSON.stringify(info.mock.calls)).not.toContain(testCredential);
    } finally {
      client.s.url = priorDriverUrl;
    }
  });
});

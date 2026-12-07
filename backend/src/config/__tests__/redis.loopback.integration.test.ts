import { spawn, ChildProcess } from "child_process";
import net from "net";

let server: ChildProcess;
let oldNodeEnv: string | undefined;
let oldRedisUrl: string | undefined;
let redisClient: any;

function reservePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const socket = net.createServer();
    socket.once("error", reject);
    socket.listen(0, "127.0.0.1", () => {
      const port = (socket.address() as net.AddressInfo).port;
      socket.close((error) => error ? reject(error) : resolve(port));
    });
  });
}

async function waitForRedis(port: number): Promise<void> {
  for (let attempt = 0; attempt < 40; attempt++) {
    const ready = await new Promise<boolean>((resolve) => {
      const socket = net.connect(port, "127.0.0.1");
      socket.once("connect", () => { socket.destroy(); resolve(true); });
      socket.once("error", () => resolve(false));
    });
    if (ready) return;
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
  throw new Error("Loopback Redis did not start");
}

describe("application Redis client against an isolated loopback server", () => {
  jest.setTimeout(15000);

  beforeAll(async () => {
    oldNodeEnv = process.env.NODE_ENV;
    oldRedisUrl = process.env.REDIS_URL;
    const port = await reservePort();
    server = spawn("redis-server", ["--bind", "127.0.0.1", "--port", String(port), "--save", "", "--appendonly", "no"], { stdio: "ignore" });
    await waitForRedis(port);
    process.env.NODE_ENV = "provider-integration"; // avoid config's test auto-connect behavior
    process.env.REDIS_URL = `redis://127.0.0.1:${port}`;
    const module = await import("../redis");
    redisClient = module.default;
    await redisClient.connect();
  });

  afterAll(async () => {
    if (redisClient?.isOpen) await redisClient.quit();
    if (server && server.exitCode === null) {
      server.kill("SIGTERM");
      await new Promise<void>((resolve) => server.once("exit", () => resolve()));
    }
    if (oldNodeEnv === undefined) delete process.env.NODE_ENV; else process.env.NODE_ENV = oldNodeEnv;
    if (oldRedisUrl === undefined) delete process.env.REDIS_URL; else process.env.REDIS_URL = oldRedisUrl;
  });

  test("config client reads/writes Redis keys and honors expiring cache entries", async () => {
    await redisClient.set("provider-contract:cache", JSON.stringify({ source: "fixture" }), { EX: 2 });
    expect(await redisClient.get("provider-contract:cache")).toBe(JSON.stringify({ source: "fixture" }));
    await new Promise((resolve) => setTimeout(resolve, 2100));
    expect(await redisClient.get("provider-contract:cache")).toBeNull();
  });
});

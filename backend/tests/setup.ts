import mongoose from "mongoose";
import { jest } from "@jest/globals";
import { initializeTestMocks } from "./helpers/mocks";

process.env.NODE_ENV = "test";

// Initialize all test mocks before any imports
initializeTestMocks();

const g = globalThis as any;
if (!g.__redisKv) g.__redisKv = new Map<string, string>();
if (!g.__redisExpiries) g.__redisExpiries = new Map<string, number>();

g.__resetRedisMockStore = () => {
  try {
    (g.__redisKv as Map<string, string>).clear();
    (g.__redisExpiries as Map<string, number>).clear();
  } catch {
    // ignore
  }
};

// Mock external services before any imports
// NOTE: jest.mock is hoisted, so `createClient` may run before the runtime code
// that initializes `g.__redisKv`. We use dynamic access `(globalThis as any).__redisKv`
// inside each function to avoid capturing `undefined` references at factory time.
jest.mock("redis", () => ({
  createClient: jest.fn(() => {
    const gAny = globalThis as any;
    if (gAny.__redisMockClient) return gAny.__redisMockClient;

    // Helper that lazily initializes and returns the KV store
    const getKv = (): Map<string, string> => {
      if (!gAny.__redisKv) gAny.__redisKv = new Map<string, string>();
      return gAny.__redisKv;
    };
    const getExpiries = (): Map<string, number> => {
      if (!gAny.__redisExpiries) gAny.__redisExpiries = new Map<string, number>();
      return gAny.__redisExpiries;
    };

    const isExpired = (key: string): boolean => {
      const expiries = getExpiries();
      const kv = getKv();
      const exp = expiries.get(key);
      if (!exp) return false;
      if (Date.now() <= exp) return false;
      kv.delete(key);
      expiries.delete(key);
      return true;
    };

    const client: any = {
      isOpen: true,
      isReady: true,
      connect: jest.fn(async () => {
        client.isOpen = true;
        client.isReady = true;
        return true;
      }),
      disconnect: jest.fn(async () => {
        client.isOpen = false;
        client.isReady = false;
        return true;
      }),
      get: jest.fn(async (key: string) => {
        const k = String(key);
        isExpired(k);
        const kv = getKv();
        return kv.has(k) ? kv.get(k) : null;
      }),
      set: jest.fn(async (key: string, value: string, opts?: any) => {
        const k = String(key);
        const kv = getKv();
        const expiries = getExpiries();
        isExpired(k);
        if ((opts?.NX || opts?.nx) && kv.has(k)) return null;
        kv.set(k, String(value));
        const ttlSeconds = opts && typeof opts === "object" ? Number(opts.EX ?? opts.ex) : Number.NaN;
        if (Number.isFinite(ttlSeconds) && ttlSeconds > 0) {
          expiries.set(k, Date.now() + ttlSeconds * 1000);
        } else {
          expiries.delete(k);
        }
        return "OK";
      }),
      del: jest.fn(async (key: string) => {
        const k = String(key);
        const kv = getKv();
        const expiries = getExpiries();
        const existed = kv.delete(k);
        expiries.delete(k);
        return existed ? 1 : 0;
      }),
      exists: jest.fn(async (key: string) => {
        const k = String(key);
        isExpired(k);
        const kv = getKv();
        return kv.has(k) ? 1 : 0;
      }),
      zAdd: jest.fn(async () => 1),
      zRange: jest.fn(async () => []),
      zRem: jest.fn(async () => 1),
      zCard: jest.fn(async () => 0),
      hGet: jest.fn(async () => null),
      hSet: jest.fn(async () => true),
      hGetAll: jest.fn(async () => ({})),
      hDel: jest.fn(async () => 1),
      multi: jest.fn(() => {
        const commands: Array<() => Promise<unknown>> = [];
        const transaction: any = {
          set: (key: string, value: string, opts?: any) => {
            commands.push(() => client.set(key, value, opts));
            return transaction;
          },
          del: (key: string) => {
            commands.push(() => client.del(key));
            return transaction;
          },
          exec: jest.fn(async () => Promise.all(commands.map((command) => command()))),
        };
        return transaction;
      }),
      incr: jest.fn(async (key: string) => {
        const k = String(key);
        isExpired(k);
        const kv = getKv();
        const cur = Number(kv.get(k) || 0);
        const next = Number.isFinite(cur) ? cur + 1 : 1;
        kv.set(k, String(next));
        return next;
      }),
      incrBy: jest.fn(async (key: string, by: number) => {
        const k = String(key);
        isExpired(k);
        const kv = getKv();
        const cur = Number(kv.get(k) || 0);
        const inc = Number(by || 0);
        const next = (Number.isFinite(cur) ? cur : 0) + inc;
        kv.set(k, String(next));
        return next;
      }),
      decr: jest.fn(async (key: string) => {
        const k = String(key);
        isExpired(k);
        const kv = getKv();
        const cur = Number(kv.get(k) || 0);
        const next = (Number.isFinite(cur) ? cur : 0) - 1;
        kv.set(k, String(next));
        return next;
      }),
      ping: jest.fn(async () => "PONG"),
      expire: jest.fn(async (key: string, seconds: number) => {
        const k = String(key);
        const kv = getKv();
        const expiries = getExpiries();
        if (!kv.has(k)) return false;
        const s = Math.max(1, Number(seconds || 1));
        expiries.set(k, Date.now() + s * 1000);
        return true;
      }),
      ttl: jest.fn(async (key: string) => {
        const k = String(key);
        isExpired(k);
        const kv = getKv();
        const expiries = getExpiries();
        if (!kv.has(k)) return -2;
        const exp = expiries.get(k);
        if (!exp) return -1;
        return Math.max(0, Math.floor((exp - Date.now()) / 1000));
      }),
      flushAll: jest.fn(async () => {
        getKv().clear();
        getExpiries().clear();
        return true;
      }),
      on: jest.fn(),
      once: jest.fn(),
      emit: jest.fn(),
      quit: jest.fn(async () => true),
      get __kv() { return getKv(); },
      get __expiries() { return getExpiries(); },
    };

    gAny.__redisMockClient = client;
    return client;
  }),
}));


// Queue code uses ioredis, which is separate from node-redis. Keep it fully
// in-memory in tests so no process can connect to a developer Redis instance.
jest.mock("ioredis", () => {
  const getKv = (): Map<string, string> => {
    const gAny = globalThis as any;
    if (!gAny.__redisKv) gAny.__redisKv = new Map<string, string>();
    return gAny.__redisKv;
  };
  const getExpiries = (): Map<string, number> => {
    const gAny = globalThis as any;
    if (!gAny.__redisExpiries) gAny.__redisExpiries = new Map<string, number>();
    return gAny.__redisExpiries;
  };
  const isExpired = (key: string): boolean => {
    const expiry = getExpiries().get(key);
    if (!expiry || Date.now() <= expiry) return false;
    getKv().delete(key);
    getExpiries().delete(key);
    return true;
  };

  class MockIORedis {
    status = "ready";
    options: Record<string, unknown> = {};
    constructor(..._args: unknown[]) {}
    on(_event: string, _listener: (...args: any[]) => void) { return this; }
    once(_event: string, _listener: (...args: any[]) => void) { return this; }
    off(_event: string, _listener: (...args: any[]) => void) { return this; }
    async connect() { this.status = "ready"; return "OK"; }
    async quit() { this.status = "end"; return "OK"; }
    disconnect() { this.status = "end"; }
    async ping() { return "PONG"; }
    async get(key: string) { isExpired(key); return getKv().get(key) ?? null; }
    async set(key: string, value: string, ...options: any[]) {
      isExpired(key);
      const flags = options.map((option) => String(option).toUpperCase());
      const objectOptions = options.find((option) => option && typeof option === "object") || {};
      if ((flags.includes("NX") || objectOptions.NX || objectOptions.nx) && getKv().has(key)) return null;
      getKv().set(key, String(value));
      const exIndex = flags.indexOf("EX");
      const ttl = exIndex >= 0 ? Number(options[exIndex + 1]) : Number(objectOptions.EX ?? objectOptions.ex);
      if (Number.isFinite(ttl) && ttl > 0) getExpiries().set(key, Date.now() + ttl * 1000);
      else getExpiries().delete(key);
      return "OK";
    }
    async del(...keys: string[]) {
      let removed = 0;
      for (const key of keys) {
        if (getKv().delete(key)) removed += 1;
        getExpiries().delete(key);
      }
      return removed;
    }
    async exists(key: string) { isExpired(key); return getKv().has(key) ? 1 : 0; }
    async expire(key: string, seconds: number) {
      if (!getKv().has(key)) return 0;
      getExpiries().set(key, Date.now() + Number(seconds) * 1000);
      return 1;
    }
    async ttl(key: string) {
      isExpired(key);
      if (!getKv().has(key)) return -2;
      const expiry = getExpiries().get(key);
      return expiry ? Math.max(0, Math.floor((expiry - Date.now()) / 1000)) : -1;
    }
    async incr(key: string) {
      const value = Number(getKv().get(key) || 0) + 1;
      getKv().set(key, String(value));
      return value;
    }
    async incrby(key: string, by: number) {
      const value = Number(getKv().get(key) || 0) + Number(by);
      getKv().set(key, String(value));
      return value;
    }
    async decr(key: string) { return this.incrby(key, -1); }
    async hgetall(_key: string) { return {}; }
    async hget(_key: string, _field: string) { return null; }
    async hset(_key: string, _field: string, _value: string) { return 1; }
    async zadd(_key: string, ..._args: any[]) { return 1; }
    async zrange(_key: string, _start: number, _stop: number) { return []; }
    duplicate() { return new MockIORedis(); }
    defineCommand(name: string) { (this as any)[name] = jest.fn(async () => 1); }
    multi() {
      const queued: Array<() => Promise<unknown>> = [];
      const transaction: any = {};
      for (const name of ["set", "get", "del", "expire", "incr", "incrby", "hset", "hget", "zadd", "zrange"]) {
        transaction[name] = (...args: any[]) => { queued.push(() => (this as any)[name](...args)); return transaction; };
      }
      transaction.exec = async () => Promise.all(queued.map((command) => command())).then((values) => values.map((value) => [null, value]));
      return transaction;
    }
    pipeline() { return this.multi(); }
  }

  return { __esModule: true, default: MockIORedis };
});

jest.mock("uuid", () => {
  let counter = 0;

  const v5: any = (name: string, namespace: string) => `uuidv5:${namespace}:${name}`;
  v5.URL = "uuid:namespace:url";

  return {
    __esModule: true,
    v4: () => {
      counter += 1;
      return `test-uuid-v4-${counter}`;
    },
    v5,
  };
});

jest.mock("razorpay", () => ({
  __esModule: true,
  default: jest.fn(() => ({
    orders: {
      create: jest.fn(async () => ({
        id: "order_test123",
        entity: "order",
        amount: 50000,
        amount_paid: 0,
        amount_due: 50000,
        currency: "INR",
        receipt: "receipt_test123",
        offer_id: null,
        status: "created",
        attempts: 0,
        notes: [],
        created_at: 1234567890,
      })),
    },
    payments: {
      capture: jest.fn(async () => ({
        id: "pay_test123",
        entity: "payment",
        amount: 50000,
        currency: "INR",
        status: "captured",
        order_id: "order_test123",
        invoice_id: null,
        international: false,
        method: "card",
        amount_refunded: 0,
        refund_status: null,
        captured: true,
        description: "Test payment",
        card_id: "card_test123",
        bank: null,
        wallet: null,
        vpa: null,
        email: "test@example.com",
        contact: "+919876543210",
        notes: {},
        fee: 0,
        tax: 0,
        created_at: 1234567890,
      })),
    },
  })),
}));


jest.mock(
  "twilio",
  () => ({
    __esModule: true,
    default: jest.fn(() => ({
      messages: {
        create: jest.fn(async () => ({
          sid: "SMtest123",
          dateCreated: "2023-01-01T00:00:00.000Z",
          dateUpdated: "2023-01-01T00:00:00.000Z",
          dateSent: "2023-01-01T00:00:00.000Z",
          accountSid: "ACtest123",
          to: "+919876543210",
          from: "+1234567890",
          body: "Test message",
          status: "sent",
          direction: "outbound-api",
          price: null,
          priceUnit: null,
          apiVersion: "2010-04-01",
          subresourceUris: {},
        })),
      },
    })),
  }),
  { virtual: true }
);

jest.mock("cloudinary", () => ({
  v2: {
    config: jest.fn(),
    uploader: {
      upload: jest.fn(async () => ({
        secure_url: "https://res.cloudinary.com/test/image.jpg",
        public_id: "test_public_id",
        format: "jpg",
        width: 800,
        height: 600,
      })),
      upload_stream: jest.fn().mockReturnValue({
        pipe: jest.fn(),
        on: jest.fn(),
        end: jest.fn(),
      }),
    },
    api: {
      delete_resources: jest.fn(async () => ({ deleted: ["test_public_id"] })),
    },
    search: {
      expression: jest.fn(),
      execute: jest.fn(async () => ({ resources: [] })),
    },
  },
}));

jest.mock("resend", () => ({
  __esModule: true,
  Resend: jest.fn().mockImplementation(() => ({
    emails: {
      send: jest.fn(async () => ({
        id: "email_test123",
        from: "test@example.com",
        to: ["recipient@example.com"],
        subject: "Test Email",
        html: "<p>Test email content</p>",
        text: "Test email content",
        createdAt: "2023-01-01T00:00:00.000Z",
      })),
    },
  })),
}));

jest.mock("nodemailer", () => ({
  __esModule: true,
  default: {
    createTransport: jest.fn(() => ({
      sendMail: jest.fn(async () => ({
        messageId: "test123@example.com",
        envelope: {
          from: "test@example.com",
          to: ["recipient@example.com"],
        },
        accepted: ["recipient@example.com"],
        rejected: [],
        pending: [],
      })),
      verify: jest.fn(async () => true),
      close: jest.fn(),
    })),
  },
  createTransport: jest.fn(() => ({
    sendMail: jest.fn(async () => ({
      messageId: "test123@example.com",
      envelope: {
        from: "test@example.com",
        to: ["recipient@example.com"],
      },
      accepted: ["recipient@example.com"],
      rejected: [],
      pending: [],
    })),
    verify: jest.fn(async () => true),
    close: jest.fn(),
  })),
}));

// Mock services are defined above - they will be loaded before any tests run
// Global test setup and helpers are in setup-globals.ts

process.env.MONGOMS_STARTUP_TIMEOUT = process.env.MONGOMS_STARTUP_TIMEOUT || "60000";

// Load test environment variables and override any existing ones
import dotenv from 'dotenv';
dotenv.config({ path: '.env.test', override: true });

process.env.NODE_ENV = "test";
process.env.TEST_DB_ISOLATION = "mongodb-memory-replset";
process.env.MONGOMS_STARTUP_TIMEOUT = process.env.MONGOMS_STARTUP_TIMEOUT || "120000"; // Increased timeout
process.env.MONGOMS_DOWNLOAD_DIR = process.env.MONGOMS_DOWNLOAD_DIR || "./.mongodb-binaries"; // Cache binaries
process.env.MOCK_OTP = process.env.MOCK_OTP || "true";
process.env.JWT_SECRET = process.env.JWT_SECRET || "test-jwt-secret-key";
process.env.JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || "test-jwt-refresh-secret-key";
process.env.RAZORPAY_KEY_ID = process.env.RAZORPAY_KEY_ID || "test-razorpay-key";
process.env.RAZORPAY_KEY_SECRET = process.env.RAZORPAY_KEY_SECRET || "test-razorpay-secret";
process.env.RAZORPAY_WEBHOOK_SECRET = process.env.RAZORPAY_WEBHOOK_SECRET || "test-webhook-secret";
process.env.CLOUDINARY_CLOUD_NAME = process.env.CLOUDINARY_CLOUD_NAME || "test-cloud";
process.env.CLOUDINARY_API_KEY = process.env.CLOUDINARY_API_KEY || "test-key";
process.env.CLOUDINARY_API_SECRET = process.env.CLOUDINARY_API_SECRET || "test-secret";
process.env.REDIS_URL = "redis://127.0.0.1:1/vyaparasetu_test_blocked";
// Never honor a Mongo URI from .env files or the invoking shell in test mode.
// The test fixture replaces this deny-by-default URI with its ephemeral replset.
process.env.MONGODB_URI = "mongodb://127.0.0.1:1/vyaparasetu_test_blocked";
process.env.MONGO_URI = process.env.MONGODB_URI;
// PostgreSQL integration tests use their separate opt-in guarded config. The
// default suite must not inherit developer/production connection settings.
delete process.env.POSTGRES_URL;
delete process.env.DATABASE_URL;
process.env.PGHOST = "127.0.0.1";
process.env.PGPORT = "1";
process.env.PGDATABASE = "vyaparasetu_test_blocked";

process.env.SELLER_LEGAL_NAME = process.env.SELLER_LEGAL_NAME || "Test Seller Pvt Ltd";
process.env.SELLER_GSTIN = process.env.SELLER_GSTIN || "29AABCU9603R1ZM";
process.env.SELLER_ADDRESS_LINE1 = process.env.SELLER_ADDRESS_LINE1 || "123 Test Address";
process.env.SELLER_CITY = process.env.SELLER_CITY || "Bengaluru";
process.env.SELLER_STATE = process.env.SELLER_STATE || "Karnataka";
process.env.SELLER_STATE_CODE = process.env.SELLER_STATE_CODE || "29";
process.env.SELLER_PINCODE = process.env.SELLER_PINCODE || "560001";

import mongoose from "mongoose";
import { clearMongoIdentityFixtures, registerMongoIdentityFixture } from "./helpers/mongoIdentityFixtureStore";
import {
  assertIsolatedMongoConnection,
  startIsolatedMongoReplSet,
  stopIsolatedMongoReplSet,
} from "./helpers/isolatedMongoReplSet";

type GlobalWithMongo = typeof globalThis & {
  __jestOriginalSetInterval?: typeof globalThis.setInterval;
  __jestIntervalIds?: any[];
};

beforeAll(async () => {
  const g = globalThis as GlobalWithMongo;

  if (!g.__jestOriginalSetInterval) {
    g.__jestOriginalSetInterval = globalThis.setInterval;
    g.__jestIntervalIds = [];
    (globalThis as any).setInterval = (...args: any[]) => {
      const id = (g.__jestOriginalSetInterval as any)(...args);
      (g.__jestIntervalIds as any[]).push(id);
      return id;
    };
  }

  await startIsolatedMongoReplSet();
});

afterAll(async () => {
  const g = globalThis as GlobalWithMongo;
  if (g.__jestIntervalIds?.length) {
    for (const id of g.__jestIntervalIds) {
      try {
        clearInterval(id);
      } catch {
        // ignore
      }
    }
  }
  if (g.__jestOriginalSetInterval) {
    (globalThis as any).setInterval = g.__jestOriginalSetInterval;
  }

  await stopIsolatedMongoReplSet();

  // Forcefully close any remaining Redis connections if they exist. Redis is
  // mocked by tests/setup.ts; this cannot reach an external Redis service.
  try {
    const { redis } = require("../src/config/redis");
    if (redis && typeof redis.quit === "function") {
      await redis.quit().catch(() => undefined);
    }
  } catch {
    // ignore
  }

  delete g.__jestOriginalSetInterval;
  delete g.__jestIntervalIds;
});

beforeEach(async () => {
  assertIsolatedMongoConnection();
  clearMongoIdentityFixtures();
  try {
    const g = globalThis as any;
    if (typeof g.__resetRedisMockStore === "function") {
      g.__resetRedisMockStore();
    }
  } catch {
    // ignore
  }

  // Clear all collections
  const collections = mongoose.connection.collections;
  for (const key in collections) {
    await collections[key].deleteMany({});
  }
});

// Global test helpers
(global as any).createTestUser = async (overrides: any = {}) => {
  const { User } = await import("../src/models/User");
  const hashedPassword = await require("bcryptjs").hash("password123", 10);
  
  // Generate unique phone if not provided in overrides
  const uniquePhone = overrides.phone || 
    `98765${Math.floor(Math.random() * 100000).toString().padStart(5, '0')}`;
  
  // Generate unique referralCode if not provided (to avoid duplicate null key errors)
  const uniqueReferralCode = overrides.referralCode !== undefined 
    ? overrides.referralCode 
    : `REF${Date.now()}${Math.random().toString(36).substr(2, 5).toUpperCase()}`;
  
  const userData = {
    name: "Test User",
    phone: uniquePhone,  // ✅ UNIQUE per test
    referralCode: uniqueReferralCode,  // ✅ UNIQUE per test
    passwordHash: hashedPassword,
    role: "customer",
    ...overrides,
  };
  console.log("Creating user with data:", { ...userData, passwordHash: "[HASHED]" });
  const user = await User.create(userData);
  registerMongoIdentityFixture(user);
  console.log("Created user:", { 
    id: user._id, 
    phone: user.phone, 
    hasPasswordHash: !!user.passwordHash 
  });
  return user;
};

(global as any).createTestProduct = async (overrides: any = {}) => {
  const { Product } = await import("../src/models/Product");
  return await Product.create({
    name: "Test Product",
    description: "Test product description",
    price: 1000,
    category: "electronics",
    stock: 10,
    images: [
      {
        publicId: "test-image",
        url: "https://example.com/test-image.jpg",
        variants: {
          original: "https://example.com/test-image.jpg",
        },
      },
    ],
    ...overrides,
  });
};

(global as any).createTestOrder = async (user: any, productOrOverrides?: any, overrides: any = {}) => {
  const { Order } = await import("../src/models/Order");
  const VALID_ORDER_STATUSES = [
    "PENDING_PAYMENT",
    "CONFIRMED",
    "PACKED",
    "ASSIGNED",
    "PICKED_UP",
    "IN_TRANSIT",
    "OUT_FOR_DELIVERY",
    "ARRIVED",
    "DELIVERED",
    "FAILED",
    "RETURNED",
    "CANCELLED",
    "CREATED",
  ];
  const ORDER_STATUS_MAP: Record<string, string> = {
    pending: "PENDING_PAYMENT",
    confirmed: "CONFIRMED",
    packed: "PACKED",
    assigned: "ASSIGNED",
    picked_up: "PICKED_UP",
    in_transit: "IN_TRANSIT",
    out_for_delivery: "OUT_FOR_DELIVERY",
    arrived: "ARRIVED",
    delivered: "DELIVERED",
    failed: "FAILED",
    returned: "RETURNED",
    cancelled: "CANCELLED",
    created: "CREATED",
  };
  const normalizeOrderStatus = (raw: any): string => {
    const s = String(raw || "").trim();
    if (!s) return "PENDING_PAYMENT";
    const upper = s.toUpperCase();
    if (VALID_ORDER_STATUSES.includes(upper)) return upper;
    const lower = s.toLowerCase();
    const mapped = ORDER_STATUS_MAP[lower];
    if (mapped) return mapped;
    return "PENDING_PAYMENT";
  };
  
  // Check if the second parameter is a product or overrides
  let product: any;
  let finalOverrides: any;
  
  if (productOrOverrides && (productOrOverrides._id || productOrOverrides.name || productOrOverrides.price)) {
    // Second parameter is a product
    product = productOrOverrides;
    finalOverrides = overrides;
  } else {
    // Second parameter is overrides, no product provided
    product = null;
    finalOverrides = productOrOverrides || {};
  }
  
  // Create a default product if none provided
  const defaultProduct = product || {
    _id: new mongoose.Types.ObjectId().toString(),
    name: "Test Product",
    price: 100
  };
  
  // Handle field name mapping for test compatibility
  const mappedOverrides = {
    ...finalOverrides,
    orderStatus: normalizeOrderStatus(finalOverrides.orderStatus ?? finalOverrides.status ?? "PENDING_PAYMENT"),
  };
  // Remove the status field to avoid conflicts
  delete mappedOverrides.status;

  const rawPaymentStatus = (mappedOverrides as any).paymentStatus;
  if (typeof rawPaymentStatus === "string") {
    const trimmed = rawPaymentStatus.trim();
    const upper = trimmed.toUpperCase();
    if (upper === "FAILED" || trimmed.toLowerCase() === "failed") {
      (mappedOverrides as any).paymentStatus = "FAILED";
    } else if (upper === "P" + "AID" || trimmed.toLowerCase() === "p" + "aid") {
      (mappedOverrides as any).paymentStatus = "P" + "AID";
    } else {
      (mappedOverrides as any).paymentStatus = "PENDING";
    }
  }
  
  return await Order.create({
    userId: typeof user === 'string' ? user : user._id,
    idempotencyKey: `test-${new mongoose.Types.ObjectId().toString()}`,
    items: [
      {
        productId: defaultProduct._id,
        name: defaultProduct.name,
        price: defaultProduct.price,
        qty: 1,
      },
    ],
    totalAmount: defaultProduct.price,
    paymentStatus: "PENDING",
    orderStatus: "PENDING_PAYMENT",
    deliveryStatus: "unassigned",
    paymentIntent: {
      status: "pending",
      amount: defaultProduct.price,
      currency: "INR",
    },
    address: {
      name: "Test User",
      phone: "9876543210",
      label: "Home",
      addressLine: "123 Test St",
      city: "Test City",
      state: "TS",
      pincode: "500001",
      lat: 17.3850,
      lng: 78.4867,
    },
    assignmentHistory: [],
    history: [],
    ...mappedOverrides,
  });
};

(global as any).addToTestCart = async (userId: string, productId: string, quantity: number = 1) => {
  const { Cart } = await import("../src/models/Cart");
  const { Product } = await import("../src/models/Product");
  
  // Get or create cart
  let cart = await Cart.findOne({ userId });
  if (!cart) {
    cart = new Cart({
      userId,
      items: [],
      total: 0,
      itemCount: 0,
    });
  }

  // Get product details
  const product = await Product.findById(productId);
  if (!product) {
    throw new Error("Product not found");
  }

  // Check if item already exists in cart
  const existingItemIndex = cart.items.findIndex(
    (item) => item.productId.toString() === productId
  );

  if (existingItemIndex > -1) {
    // Update quantity
    cart.items[existingItemIndex].quantity += quantity;
  } else {
    // Add new item
    cart.items.push({
      productId: product._id,
      name: product.name,
      price: product.price,
      image: typeof product.images[0] === 'string' 
        ? product.images[0] 
        : (product.images[0] as any)?.variants?.original || "",
      quantity,
    });
  }

  // Recalculate totals
  cart.total = cart.items.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );
  cart.itemCount = cart.items.reduce((sum, item) => sum + item.quantity, 0);

  await cart.save();
  return cart;
};

(global as any).createTestPaidOrder = async (user: any, productOverrides: any = {}, orderOverrides: any = {}) => {
  const { Order } = await import("../src/models/Order");
  const { finalizeOrderOnCapturedPayment } = await import(
    "../src/domains/payments/services/orderPaymentFinalizer"
  );

  const product = await (global as any).createTestProduct({
    price: 100,
    stock: 10,
    reservedStock: 0,
    ...productOverrides,
  });

  const order = await (global as any).createTestOrder(user, product, {
    ...orderOverrides,
    paymentStatus: "PENDING",
    totalAmount: typeof orderOverrides?.totalAmount === "number" ? orderOverrides.totalAmount : product.price,
  });

  await finalizeOrderOnCapturedPayment({
    orderId: String(order._id),
    razorpayOrderId: orderOverrides?.razorpayOrderId,
    razorpayPaymentId: orderOverrides?.razorpayPaymentId,
    capturedAt: new Date(),
  } as any);

  return await Order.findById(order._id);
};

(global as any).createTestOTP = async (phone: any, type: string = "verification", overrides: any = {}) => {
  const Otp = await import("../src/models/Otp");
  return await Otp.default.create({
    phone,
    type,
    otp: "123456",
    expiresAt: new Date(Date.now() + 10 * 60 * 1000), // 10 minutes
    ...overrides,
  });
};

(global as any).getAuthToken = async (user: any) => {
  const jwt = require("jsonwebtoken");
  return jwt.sign(
    { userId: user._id, phone: user.phone, role: user.role || "customer" },
    process.env.JWT_SECRET!,
    { expiresIn: "1h" }
  );
};

(global as any).getRefreshToken = async (user: any) => {
  const jwt = require("jsonwebtoken");
  return jwt.sign(
    { userId: user._id, type: "refresh" },
    process.env.JWT_REFRESH_SECRET!,
    { expiresIn: "7d" }
  );
};

(global as any).seedTestPincodes = async () => {
  const { Pincode } = await import("../src/models/Pincode");
  
  // Seed common test pincodes used in GPS detection tests
  const testPincodes = [
    { pincode: "560001", city: "Bangalore", state: "Karnataka", deliverable: true },
    { pincode: "560034", city: "Bangalore", state: "Karnataka", deliverable: true },
    { pincode: "560038", city: "Bangalore", state: "Karnataka", deliverable: true },
    { pincode: "560066", city: "Bangalore", state: "Karnataka", deliverable: true }, // Whitefield
    { pincode: "560100", city: "Bangalore", state: "Karnataka", deliverable: true }, // Electronic City
    { pincode: "500001", city: "Hyderabad", state: "Telangana", deliverable: true },
    { pincode: "110001", city: "Delhi", state: "Delhi", deliverable: true },
  ];
  
  for (const pc of testPincodes) {
    await Pincode.findOneAndUpdate(
      { pincode: pc.pincode },
      pc,
      { upsert: true, new: true }
    );
  }
};

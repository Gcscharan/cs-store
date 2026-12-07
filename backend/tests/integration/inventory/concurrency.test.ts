import mongoose from "mongoose";
import { randomUUID } from "crypto";
import { InventoryAdjustment } from "../../../src/models/InventoryAdjustment";
import { InventoryReservation } from "../../../src/models/InventoryReservation";
import { InventoryStockAdjustment } from "../../../src/models/InventoryStockAdjustment";
import { Product } from "../../../src/models/Product";
import {
  assertIsolatedMongoConnection,
} from "../../helpers/isolatedMongoReplSet";
import {
  inventoryReservationService,
} from "../../../src/domains/orders/services/inventoryReservationService";
import {
  adjustPhysicalStock,
} from "../../../src/domains/orders/services/inventoryStockAdjustmentService";

type TransactionWork<T> = (session: mongoose.ClientSession) => Promise<T>;

async function inTransaction<T>(work: TransactionWork<T>): Promise<T> {
  const session = await mongoose.startSession();
  try {
    return await session.withTransaction(() => work(session)) as T;
  } finally {
    await session.endSession();
  }
}

async function createProduct(stock: number, reservedStock = 0) {
  return Product.create({
    name: `Concurrency product ${randomUUID()}`,
    description: "Isolated inventory concurrency fixture",
    category: "groceries",
    price: 100,
    stock,
    reservedStock,
    weight: 1,
    images: [],
    tags: [],
  });
}

async function reserve(
  orderId: mongoose.Types.ObjectId,
  productId: mongoose.Types.ObjectId,
  qty: number
) {
  return inTransaction((session) => inventoryReservationService.reserveForOrder({
    session,
    orderId,
    items: [{ productId, qty }],
  }));
}

describe("inventory reservation transaction concurrency (isolated replica set)", () => {
  beforeAll(async () => {
    expect(mongoose.connection.readyState).toBe(1);
    const isolated = assertIsolatedMongoConnection();
    expect(isolated.databaseName).toMatch(/^vyaparasetu_test_[a-f0-9-]+$/);
    await Promise.all([
      Product.init(),
      InventoryReservation.init(),
      InventoryAdjustment.init(),
      InventoryStockAdjustment.init(),
    ]);
  });

  beforeEach(async () => {
    await Promise.all([
      Product.deleteMany({}),
      InventoryReservation.deleteMany({}),
      InventoryAdjustment.deleteMany({}),
      InventoryStockAdjustment.deleteMany({}),
    ]);
  });

  it("prevents overselling when two orders reserve concurrently", async () => {
    const product = await createProduct(5);
    const orders = [new mongoose.Types.ObjectId(), new mongoose.Types.ObjectId()];

    const outcomes = await Promise.allSettled(
      orders.map((orderId) => reserve(orderId, product._id, 4))
    );

    expect(outcomes.filter((item) => item.status === "fulfilled")).toHaveLength(1);
    const [storedProduct, reservations] = await Promise.all([
      Product.findById(product._id).lean(),
      InventoryReservation.find({ productId: product._id, status: "ACTIVE" }).lean(),
    ]);
    expect(storedProduct?.reservedStock).toBe(4);
    expect(Number(storedProduct?.stock) - Number(storedProduct?.reservedStock)).toBe(1);
    expect(reservations).toHaveLength(1);
    expect(reservations[0].qty).toBe(4);
  });

  it("keeps reservedStock equal to the winning quantity after concurrent active updates", async () => {
    const product = await createProduct(10);
    const orderId = new mongoose.Types.ObjectId();
    await reserve(orderId, product._id, 2);

    const outcomes = await Promise.allSettled([
      reserve(orderId, product._id, 4),
      reserve(orderId, product._id, 3),
    ]);

    expect(outcomes.some((item) => item.status === "fulfilled")).toBe(true);
    const [storedProduct, reservation] = await Promise.all([
      Product.findById(product._id).lean(),
      InventoryReservation.findOne({ orderId, productId: product._id }).lean(),
    ]);
    expect(reservation?.status).toBe("ACTIVE");
    expect([2, 3, 4]).toContain(reservation?.qty);
    expect(storedProduct?.reservedStock).toBe(reservation?.qty);
    expect(Number(storedProduct?.reservedStock)).toBeLessThanOrEqual(Number(storedProduct?.stock));
  });

  it("serializes a physical stock reduction against a reservation", async () => {
    const product = await createProduct(5);
    const orderId = new mongoose.Types.ObjectId();

    const outcomes = await Promise.allSettled([
      adjustPhysicalStock({
        productId: String(product._id),
        delta: -3,
        reason: "phase2 concurrency reduction",
        actorId: "phase2-test-admin",
        idempotencyKey: `stock-${randomUUID()}`,
      }),
      reserve(orderId, product._id, 4),
    ]);

    const [storedProduct, adjustmentCount, activeReservations] = await Promise.all([
      Product.findById(product._id).lean(),
      InventoryStockAdjustment.countDocuments({ productId: product._id }),
      InventoryReservation.countDocuments({ productId: product._id, status: "ACTIVE" }),
    ]);
    expect(Number(storedProduct?.reservedStock)).toBeLessThanOrEqual(Number(storedProduct?.stock));
    expect(adjustmentCount + activeReservations).toBe(1);
    const adjustmentApplied = outcomes[0].status === "fulfilled" &&
      "kind" in outcomes[0].value && outcomes[0].value.kind === "updated";
    const reservationApplied = outcomes[1].status === "fulfilled";
    expect(Number(adjustmentApplied) + Number(reservationApplied)).toBe(1);
  });

  it("commits a reservation once when commit requests race", async () => {
    const product = await createProduct(5);
    const orderId = new mongoose.Types.ObjectId();
    await reserve(orderId, product._id, 2);

    const outcomes = await Promise.allSettled([
      inTransaction((session) => inventoryReservationService.commitReservationsForOrder({ session, orderId })),
      inTransaction((session) => inventoryReservationService.commitReservationsForOrder({ session, orderId })),
    ]);

    expect(outcomes.every((item) => item.status === "fulfilled")).toBe(true);
    const [storedProduct, reservation] = await Promise.all([
      Product.findById(product._id).lean(),
      InventoryReservation.findOne({ orderId, productId: product._id }).lean(),
    ]);
    expect(reservation?.status).toBe("COMMITTED");
    expect(storedProduct?.stock).toBe(3);
    expect(storedProduct?.reservedStock).toBe(0);
  });

  it("releases a reservation once when release requests race", async () => {
    const product = await createProduct(5);
    const orderId = new mongoose.Types.ObjectId();
    await reserve(orderId, product._id, 2);

    const outcomes = await Promise.allSettled([
      inTransaction((session) => inventoryReservationService.releaseActiveReservationsForOrder({ session, orderId })),
      inTransaction((session) => inventoryReservationService.releaseActiveReservationsForOrder({ session, orderId })),
    ]);

    expect(outcomes.every((item) => item.status === "fulfilled")).toBe(true);
    const [storedProduct, reservation] = await Promise.all([
      Product.findById(product._id).lean(),
      InventoryReservation.findOne({ orderId, productId: product._id }).lean(),
    ]);
    expect(reservation?.status).toBe("RELEASED");
    expect(storedProduct?.stock).toBe(5);
    expect(storedProduct?.reservedStock).toBe(0);
  });

  it("rolls reservation and stock counters back when its transaction aborts", async () => {
    const product = await createProduct(5);
    const session = await mongoose.startSession();
    const orderId = new mongoose.Types.ObjectId();

    try {
      await expect(session.withTransaction(async () => {
        await inventoryReservationService.reserveForOrder({
          session,
          orderId,
          items: [{ productId: product._id, qty: 3 }],
        });
        throw new Error("force test rollback");
      })).rejects.toThrow("force test rollback");
    } finally {
      await session.endSession();
    }

    const [storedProduct, reservations] = await Promise.all([
      Product.findById(product._id).lean(),
      InventoryReservation.countDocuments({ orderId }),
    ]);
    expect(storedProduct?.stock).toBe(5);
    expect(storedProduct?.reservedStock).toBe(0);
    expect(reservations).toBe(0);
  });
});

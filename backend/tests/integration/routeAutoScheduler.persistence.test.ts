import mongoose from "mongoose";
import { Order } from "../../src/models/Order";
import { Route as PersistedRoute } from "../../src/models/Route";
import { DISPATCH_WAREHOUSE } from "../../src/config/warehouse";
import { cvrpRouteAssignmentService } from "../../src/services/cvrpRouteAssignmentService";
import { computeAndPersistRoutes } from "../../src/services/routeAutoScheduler";
import { assertIsolatedMongoConnection } from "../helpers/isolatedMongoReplSet";

describe("route auto scheduler persistence (isolated Mongo replica set)", () => {
  beforeAll(() => {
    const context = assertIsolatedMongoConnection();
    expect(context.databaseName).toMatch(/^vyaparasetu_test_[a-f0-9]+$/i);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("persists the canonical depot and preserves prior preview routes if replacement fails", async () => {
    const orderId = new mongoose.Types.ObjectId();
    jest.spyOn(Order, "find").mockReturnValue({
      lean: async () => [{
        _id: orderId,
        address: { lat: 17.1, lng: 80.61, pincode: "521235", city: "Tiruvuru" },
      }],
    } as any);

    jest.spyOn(cvrpRouteAssignmentService, "computeRoutes").mockReturnValue({
      routes: [{
        routeId: "AUTO-R-01",
        orders: [String(orderId)],
        routePath: [String(orderId)],
        totalDistanceKm: 2,
        estimatedTimeMin: 15,
      }],
      metadata: { totalOrders: 1 },
    } as any);

    const first = await computeAndPersistRoutes();
    expect(first.success).toBe(true);
    const persisted = await PersistedRoute.findOne({ routeId: "AUTO-R-01" }).lean();
    expect(persisted?.depotLat).toBe(DISPATCH_WAREHOUSE.lat);
    expect(persisted?.depotLng).toBe(DISPATCH_WAREHOUSE.lng);
    expect(persisted?.hubName).toBe(DISPATCH_WAREHOUSE.name);

    const insertSpy = jest.spyOn(PersistedRoute, "insertMany").mockRejectedValueOnce(new Error("simulated insert failure"));
    const failedReplacement = await computeAndPersistRoutes();

    expect(failedReplacement.success).toBe(false);
    expect(insertSpy).toHaveBeenCalledTimes(1);
    const afterFailure = await PersistedRoute.find({ status: "CREATED" }).lean();
    expect(afterFailure.map((route) => route.routeId)).toEqual(["AUTO-R-01"]);
  });
});

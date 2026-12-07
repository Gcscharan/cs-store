import mongoose from "mongoose";
import { DeliveryBoy } from "../../src/models/DeliveryBoy";
import { Order } from "../../src/models/Order";
import { orderStateService } from "../../src/domains/orders/services/orderStateService";
import { DeliveryFailureService } from "../../src/services/deliveryFailureService";

function queryFor<T>(value: T) {
  return {
    select: jest.fn().mockReturnThis(),
    lean: jest.fn().mockResolvedValue(value),
    then: (resolve: (result: T) => unknown) => Promise.resolve(value).then(resolve),
  };
}

describe("DeliveryFailureService ownership and reassignment history contract", () => {
  const service = new DeliveryFailureService();
  const riderA = new mongoose.Types.ObjectId();
  const riderB = new mongoose.Types.ObjectId();
  const riderC = new mongoose.Types.ObjectId();
  const orderId = new mongoose.Types.ObjectId();
  let findById: jest.SpyInstance;
  let orderUpdate: jest.SpyInstance;
  let findRiders: jest.SpyInstance;
  let riderUpdate: jest.SpyInstance;
  let transition: jest.SpyInstance;

  beforeEach(() => {
    jest.restoreAllMocks();
    findById = jest.spyOn(Order, "findById");
    orderUpdate = jest.spyOn(Order, "updateOne").mockResolvedValue({ acknowledged: true } as any);
    findRiders = jest.spyOn(DeliveryBoy, "find");
    riderUpdate = jest.spyOn(DeliveryBoy, "updateOne").mockResolvedValue({ acknowledged: true } as any);
    transition = jest.spyOn(orderStateService, "transition").mockResolvedValue({} as any);
  });

  afterEach(() => jest.restoreAllMocks());

  it("rejects a failure report from a rider who does not own the active order before mutation", async () => {
    const order: any = {
      deliveryBoyId: riderB,
      orderStatus: "OUT_FOR_DELIVERY",
      deliveryAttempts: 0,
      lastAttemptAt: null,
      assignmentHistory: [],
    };
    findById.mockReturnValue({ select: jest.fn().mockResolvedValue(order) });

    await expect(service.recordFailedAttempt(String(orderId), String(riderA), "CUSTOMER_NOT_AVAILABLE"))
      .rejects.toThrow(/assigned|ownership|rider/i);
    expect(orderUpdate).not.toHaveBeenCalled();
    expect(transition).not.toHaveBeenCalled();
  });

  it("rejects a failure report for a terminal or otherwise inactive order", async () => {
    const order: any = {
      deliveryBoyId: riderA,
      orderStatus: "DELIVERED",
      deliveryAttempts: 0,
      lastAttemptAt: null,
      assignmentHistory: [],
    };
    findById.mockReturnValue({ select: jest.fn().mockResolvedValue(order) });

    await expect(service.recordFailedAttempt(String(orderId), String(riderA), "CUSTOMER_NOT_AVAILABLE"))
      .rejects.toThrow(/status|active|delivery/i);
    expect(orderUpdate).not.toHaveBeenCalled();
    expect(transition).not.toHaveBeenCalled();
  });

  it("excludes schema and legacy prior-rider IDs, then records the new rider offer", async () => {
    const order: any = {
      _id: orderId,
      deliveryBoyId: riderA,
      orderStatus: "OUT_FOR_DELIVERY",
      deliveryAttempts: 2,
      lastAttemptAt: null,
      assignmentHistory: [
        { riderId: riderB, status: "offered" },
        { deliveryBoyId: new mongoose.Types.ObjectId(), status: "rejected" },
      ],
    };
    findById
      .mockReturnValueOnce({ select: jest.fn().mockResolvedValue(order) })
      .mockReturnValueOnce(queryFor({ address: { lat: 17.0956, lng: 80.6089 } }));
    const availableRider = {
      _id: riderC,
      name: "Next rider",
      currentLoad: 0,
      currentLocation: { lat: 17.1, lng: 80.61 },
    };
    findRiders.mockReturnValue({
      select: jest.fn().mockReturnValue({ lean: jest.fn().mockResolvedValue([availableRider]) }),
    });

    const result = await service.recordFailedAttempt(String(orderId), String(riderA), "CUSTOMER_NOT_AVAILABLE");

    expect(result.action).toBe("REASSIGNED");
    const query = findRiders.mock.calls[0][0];
    const excluded = query._id.$nin.map((id: mongoose.Types.ObjectId) => String(id));
    expect(excluded).toEqual(expect.arrayContaining([String(riderA), String(riderB), String(order.assignmentHistory[1].deliveryBoyId)]));
    expect(excluded).not.toContain(String(riderC));
    expect(orderUpdate).toHaveBeenCalledWith(
      { _id: String(orderId) },
      expect.objectContaining({
        $push: {
          assignmentHistory: expect.objectContaining({ riderId: riderC, status: "offered", offeredAt: expect.any(Date) }),
        },
      })
    );
    expect(riderUpdate).toHaveBeenCalled();
  });
});

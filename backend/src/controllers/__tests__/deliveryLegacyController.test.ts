import { calculateDeliveryQuote } from "../deliveryQuoteController";
import { User } from "../../models/User";
import {
  calculateDeliveryFeeForSpecificAddress,
  calculateDeliveryFeeForUser,
  estimateDeliveryFee,
  getDeliveryFeeConfig,
} from "../enhancedDeliveryFeeController";
import { calculateDeliveryFeeController } from "../deliveryController";

jest.mock("../deliveryQuoteController", () => ({ calculateDeliveryQuote: jest.fn() }));
jest.mock("../../models/User", () => ({ User: { findById: jest.fn() } }));

const quote = calculateDeliveryQuote as jest.MockedFunction<typeof calculateDeliveryQuote>;
const findUser = User.findById as jest.Mock;

function response() {
  const res: any = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
}

describe("legacy delivery fee endpoints use the canonical quote", () => {
  beforeEach(() => jest.clearAllMocks());

  it("uses the default saved address and coupon without accepting a client amount", async () => {
    findUser.mockResolvedValue({
      addresses: [{ _id: { toString: () => "addr-1" }, isDefault: true }],
    });
    quote.mockResolvedValue({ grandTotal: 110 } as any);
    const res = response();

    await calculateDeliveryFeeForUser(
      { user: { _id: "user-1" }, query: { orderAmount: "999999", couponCode: "SAVE" } } as any,
      res,
    );

    expect(quote).toHaveBeenCalledWith("user-1", "addr-1", "SAVE");
    expect(res.json).toHaveBeenCalledWith({ success: true, data: { grandTotal: 110 } });
  });

  it("routes legacy address and calculate-fee requests through the same quote", async () => {
    quote.mockResolvedValue({ grandTotal: 210 } as any);
    const v2Res = response();
    await calculateDeliveryFeeForSpecificAddress(
      { user: { _id: "user-2" }, body: { addressId: "addr-2", couponCode: "SAVE", orderAmount: 1 } } as any,
      v2Res,
    );
    expect(quote).toHaveBeenCalledWith("user-2", "addr-2", "SAVE");

    const legacyRes = response();
    await calculateDeliveryFeeController(
      { user: { _id: "user-3" }, body: { addressId: "addr-3", couponCode: "SAVE", orderAmount: 0 } } as any,
      legacyRes,
    );
    expect(quote).toHaveBeenCalledWith("user-3", "addr-3", "SAVE");
    expect(legacyRes.json).toHaveBeenCalledWith({ success: true, data: { grandTotal: 210 } });
  });

  it("does not return a guest estimate from approximate pincode coordinates", async () => {
    const res = response();
    await estimateDeliveryFee({ body: { pincode: "521235", orderAmount: 5000 } } as any, res);
    expect(res.status).toHaveBeenCalledWith(400);
    expect(quote).not.toHaveBeenCalled();
  });

  it("exposes the canonical warehouse, distance cap, threshold, and fee slabs", async () => {
    const res = response();
    await getDeliveryFeeConfig({} as any, res);
    const body = res.json.mock.calls[0][0];
    expect(body.data.origin).toMatchObject({ lat: 17.0956, lng: 80.6089 });
    expect(body.data.maximumRoadDistanceKm).toBe(200);
    expect(body.data.freeDeliveryThreshold).toBe(2000);
    expect(body.data.distanceSource).toBe("google");
  });
});

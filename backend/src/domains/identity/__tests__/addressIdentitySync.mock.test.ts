import mongoose from "mongoose";
import {
  addUserAddress,
  deleteUserAddress,
  setDefaultAddress,
  updateUserAddress,
} from "../controllers/userController";
import { User } from "../../../models/User";
import { resetServices, setServices } from "../../../services/serviceRegistry";

const mockFindIdentity = jest.fn();
const mockMutateIdentity = jest.fn();

jest.mock("../../../postgres/identityRepository", () => ({
  IdentityRepository: jest.fn().mockImplementation(() => ({
    findById: (...args: unknown[]) => mockFindIdentity(...args),
    mutateAddresses: (...args: unknown[]) => mockMutateIdentity(...args),
  })),
}));

jest.mock("../../../utils/pincodeResolver", () => ({
  resolvePincodeForAddressSave: jest.fn(async () => ({
    state: "Andhra Pradesh",
    postal_district: "Krishna",
    admin_district: "NTR",
  })),
}));

const userId = "customer-identity-sync";
let id1 = new mongoose.Types.ObjectId();
let id2 = new mongoose.Types.ObjectId();

function address(_id: mongoose.Types.ObjectId, overrides: Record<string, unknown> = {}) {
  return {
    _id,
    name: "Recipient",
    label: "Home",
    pincode: "521235",
    city: "Tiruvuru",
    state: "Andhra Pradesh",
    postal_district: "Krishna",
    admin_district: "NTR",
    addressLine: "12 Test Street",
    phone: "9876543210",
    lat: 17.0956,
    lng: 80.6089,
    isDefault: false,
    isGeocoded: false,
    coordsSource: "saved",
    validationSource: "manual",
    ...overrides,
  } as any;
}

function responseRecorder() {
  const result: { statusCode: number; body: any } = { statusCode: 200, body: undefined };
  const res: any = {
    status(code: number) { result.statusCode = code; return res; },
    json(body: any) { result.body = body; return res; },
  };
  return { result, res };
}

describe("address changes synchronized with the identity repository", () => {
  let mongoUser: any;
  let pgAddresses: Record<string, unknown>[];
  beforeEach(() => {
    id1 = new mongoose.Types.ObjectId();
    id2 = new mongoose.Types.ObjectId();
  });

  beforeEach(() => {
    pgAddresses = [];
    mongoUser = {
      addresses: [],
      save: jest.fn(async () => mongoUser),
    };
    jest.spyOn(User, "findById").mockResolvedValue(mongoUser);
    mockFindIdentity.mockReset().mockImplementation(async () => ({
      _id: userId,
      name: "Customer",
      phone: "9876500000",
      email: null,
      role: "customer",
      status: "active",
      isDeleted: false,
      deletedAt: null,
      addresses: pgAddresses,
      oauthProviders: [],
    } as any));
    mockMutateIdentity.mockReset().mockImplementation(async (_id: string, mutate: (a: Record<string, unknown>[]) => Record<string, unknown>[]) => {
      pgAddresses = mutate(pgAddresses);
      return { _id: userId, addresses: pgAddresses } as any;
    });
    setServices({
      geocoding: {
        smartGeocode: async () => ({ lat: 17.0956, lng: 80.6089 }),
        geocodeByPincode: async () => ({ lat: 17.0956, lng: 80.6089 }),
      },
      pincode: {
        validatePincode: async (pincode: string) => ({ valid: true, pincode }),
        resolvePincodeAuthoritatively: async () => ({
          state: "Andhra Pradesh",
          postal_district: "Krishna",
          admin_district: "NTR",
        }),
      },
    });
  });

  afterEach(() => {
    jest.restoreAllMocks();
    mockFindIdentity.mockReset();
    mockMutateIdentity.mockReset();
    resetServices();
  });

  it("adds one address and mirrors its generated Mongo ID to PostgreSQL", async () => {
    const { result, res } = responseRecorder();
    await addUserAddress({
      userId,
      body: {
        name: "Recipient", label: "Home", pincode: "521235", city: "Tiruvuru",
        state: "Andhra Pradesh", addressLine: "12 Test Street", phone: "9876543210",
        lat: 17.0956, lng: 80.6089,
      },
    } as any, res);

    expect(result.statusCode).toBe(201);
    expect(mongoUser.addresses).toHaveLength(1);
    expect(pgAddresses).toHaveLength(1);
    expect(String(pgAddresses[0]._id)).toBe(String(mongoUser.addresses[0]._id));
    expect(String(pgAddresses[0]._id)).toBe(result.body.address.id);
    expect(mockMutateIdentity).toHaveBeenCalledTimes(1);
  });

  it("fails closed before Mongo mutation when PostgreSQL identity preflight is unavailable", async () => {
    mockFindIdentity.mockRejectedValueOnce(new Error("database unavailable"));
    const { result, res } = responseRecorder();
    await addUserAddress({ userId, body: {
      name: "Recipient", label: "Home", pincode: "521235", city: "Tiruvuru",
      state: "Andhra Pradesh", addressLine: "12 Test Street", phone: "9876543210",
      lat: 17.0956, lng: 80.6089,
    } } as any, res);

    expect(result.statusCode).toBe(503);
    expect(result.body).toMatchObject({ code: "ADDRESS_IDENTITY_UNAVAILABLE", retryable: true });
    expect(mongoUser.save).not.toHaveBeenCalled();
    expect(mockMutateIdentity).not.toHaveBeenCalled();
    expect(mongoUser.addresses).toHaveLength(0);
  });

  it("returns ADDRESS_SYNC_PENDING after Mongo save if PostgreSQL delta fails", async () => {
    mockMutateIdentity.mockRejectedValueOnce(new Error("database unavailable"));
    const { result, res } = responseRecorder();
    await addUserAddress({ userId, body: {
      name: "Recipient", label: "Home", pincode: "521235", city: "Tiruvuru",
      state: "Andhra Pradesh", addressLine: "12 Test Street", phone: "9876543210",
      lat: 17.0956, lng: 80.6089,
    } } as any, res);

    expect(result.statusCode).toBe(503);
    expect(result.body).toMatchObject({ code: "ADDRESS_SYNC_PENDING", retryable: true });
    expect(mongoUser.save).toHaveBeenCalledTimes(1);
    expect(mongoUser.addresses).toHaveLength(1);
    expect(pgAddresses).toHaveLength(0);
  });

  it("mirrors update and default changes to the identity store", async () => {
    mongoUser.addresses = [address(id1, { isDefault: true }), address(id2)];
    pgAddresses = mongoUser.addresses.map((item: any) => ({ ...item }));

    const updated = responseRecorder();
    await updateUserAddress({ userId, params: { addressId: String(id1) }, body: { name: "Updated Recipient" } } as any, updated.res);
    expect(updated.result.statusCode).toBe(200);
    expect(pgAddresses.find((item: any) => String(item._id) === String(id1))?.name).toBe("Updated Recipient");

    const selected = responseRecorder();
    await setDefaultAddress({ userId, params: { addressId: String(id2) } } as any, selected.res);
    expect(selected.result.statusCode).toBe(200);
    expect(pgAddresses.filter((item: any) => item.isDefault).map((item: any) => String(item._id))).toEqual([String(id2)]);
  });

  it("mirrors deletion and keeps the surviving default consistent", async () => {
    mongoUser.addresses = [address(id1, { isDefault: true }), address(id2)];
    pgAddresses = mongoUser.addresses.map((item: any) => ({ ...item }));
    const { result, res } = responseRecorder();

    await deleteUserAddress({ userId, params: { addressId: String(id1) } } as any, res);

    expect(result.statusCode).toBe(200);
    expect(pgAddresses).toHaveLength(1);
    expect(String(pgAddresses[0]._id)).toBe(String(id2));
    expect(pgAddresses[0].isDefault).toBe(true);
  });
});

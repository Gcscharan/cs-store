import { getPostgresPool } from "../postgres/pool";
import { PostgresPincodeRepository } from "../postgres/PincodeRepository";

export interface PincodeStoreRecord {
  pincode: string;
  state: string;
  district?: string | null;
  taluka?: string | null;
}

export interface PincodeStoreDependencies {
  mongoFind?: (pincode: string) => Promise<PincodeStoreRecord | null>;
  postgresFind?: (pincode: string) => Promise<PincodeStoreRecord | null>;
}

export function getPincodeStorageProvider(): "mongodb" | "postgres" {
  const provider = (process.env.PINCODE_STORAGE_PROVIDER || "mongodb").toLowerCase();
  if (provider !== "mongodb" && provider !== "postgres") {
    throw new Error("PINCODE_STORAGE_PROVIDER must be mongodb or postgres");
  }
  return provider;
}

/** Mongo remains the default until a Pincode dataset has been reconciled. */
export async function findPincodeRecord(pincode: string, dependencies: PincodeStoreDependencies = {}): Promise<PincodeStoreRecord | null> {
  const provider = getPincodeStorageProvider();
  const code = String(pincode).trim();
  if (provider === "postgres") {
    if (dependencies.postgresFind) return dependencies.postgresFind(code);
    return new PostgresPincodeRepository(getPostgresPool()).findByPincode(code);
  }
  if (dependencies.mongoFind) return dependencies.mongoFind(code);
  const { Pincode } = await import("../models/Pincode");
  const result = await Pincode.findOne({ $or: [{ pincode: code }, { pincode: Number(code) as any }] }).lean();
  return result ? {
    pincode: String(result.pincode),
    state: String(result.state),
    district: result.district == null ? null : String(result.district),
    taluka: result.taluka == null ? null : String(result.taluka),
  } : null;
}

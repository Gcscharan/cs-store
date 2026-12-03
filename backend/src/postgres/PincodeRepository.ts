import { Pool } from "pg";

export interface PincodeRecord {
  pincode: string;
  state: string;
  district: string | null;
  taluka: string | null;
}

export class PostgresPincodeRepository {
  constructor(private readonly pool: Pool) {}

  async findByPincode(pincode: string): Promise<PincodeRecord | null> {
    const result = await this.pool.query(
      "SELECT pincode,state,district,taluka FROM pincodes WHERE pincode=$1",
      [pincode],
    );
    return result.rows[0] || null;
  }

  async listByStateDistrict(state: string, district?: string): Promise<PincodeRecord[]> {
    const result = district
      ? await this.pool.query(
          "SELECT pincode,state,district,taluka FROM pincodes WHERE state=$1 AND district=$2 ORDER BY pincode",
          [state, district],
        )
      : await this.pool.query(
          "SELECT pincode,state,district,taluka FROM pincodes WHERE state=$1 ORDER BY district,pincode",
          [state],
        );
    return result.rows;
  }
}

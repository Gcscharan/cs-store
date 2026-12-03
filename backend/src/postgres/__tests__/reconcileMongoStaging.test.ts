import { countDocumentMatches } from "../reconcileMongoStaging";
import { EJSON, ObjectId } from "bson";

describe("Mongo to JSONB staging reconciliation", () => {
  it("matches Extended JSON documents regardless of JSON object key order", () => {
    const source = [{ _id: "one", name: "item", nested: { left: 1, right: 2 } }];
    const staged = [{ source_id: '"one"', document: { nested: { right: 2, left: 1 }, name: "item", _id: "one" } }];

    expect(countDocumentMatches(source, staged)).toEqual({ matched: 1, missing: 0, mismatched: 0 });
  });

  it("compares BSON wrappers in the same relaxed Extended JSON form stored in JSONB", () => {
    const objectId = new ObjectId("64b000000000000000000001");
    const timestamp = new Date("2024-01-02T03:04:05.000Z");
    const source = [{ _id: objectId, createdAt: timestamp }];
    const staged = [{
      source_id: EJSON.stringify(objectId, { relaxed: false }),
      document: { _id: { $oid: objectId.toHexString() }, createdAt: { $date: timestamp.toISOString().replace(".000Z", "Z") } },
    }];

    expect(countDocumentMatches(source, staged)).toEqual({ matched: 1, missing: 0, mismatched: 0 });
  });

  it("reports missing and changed staged copies without exposing source data", () => {
    const source = [{ _id: "missing", value: 1 }, { _id: "changed", value: 2 }];
    const staged = [{ source_id: '"changed"', document: { _id: "changed", value: 99 } }];

    expect(countDocumentMatches(source, staged)).toEqual({ matched: 0, missing: 1, mismatched: 1 });
  });
});

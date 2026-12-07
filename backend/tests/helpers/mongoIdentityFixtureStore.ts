import type { IdentityUser } from "../../src/postgres/identityRepository";

const identities = new Map<string, IdentityUser>();

export function registerMongoIdentityFixture(user: any): void {
  if (!user?._id) throw new Error("Cannot register a Mongo identity fixture without an ID");
  const row = typeof user.toObject === "function" ? user.toObject() : { ...user };
  const id = String(row._id);
  identities.set(id, {
    ...row,
    _id: id,
    name: row.name ?? null,
    phone: row.phone ?? "",
    email: row.email ?? null,
    role: row.role ?? "customer",
    status: row.status ?? "active",
    isDeleted: Boolean(row.isDeleted),
    deletedAt: row.deletedAt ?? null,
    addresses: Array.isArray(row.addresses) ? row.addresses : [],
    oauthProviders: Array.isArray(row.oauthProviders) ? row.oauthProviders : [],
  } as IdentityUser);
}

export function getMongoIdentityFixture(id: string): IdentityUser | null {
  const row = identities.get(String(id));
  return row ? { ...row } : null;
}

export function clearMongoIdentityFixtures(): void {
  identities.clear();
}

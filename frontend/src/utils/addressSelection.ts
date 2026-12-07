export function getAddressId(address: { id?: unknown; _id?: unknown } | null | undefined): string | undefined {
  if (!address) return undefined;
  const value = address.id ?? address._id;
  if (value === null || value === undefined) return undefined;
  const id = typeof value === "string" ? value.trim() : String(value).trim();
  return id && id !== "[object Object]" ? id : undefined;
}

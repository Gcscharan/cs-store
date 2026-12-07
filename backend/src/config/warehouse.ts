/** Approved canonical dispatch warehouse for customer delivery pricing/routes. */
export type WarehousePoint = {
  name: string;
  lat: number;
  lng: number;
  pincode: string;
};

export const DISPATCH_WAREHOUSE: WarehousePoint = Object.freeze({
  name: "Boya Bazar, Tiruvuru",
  lat: 17.0956,
  lng: 80.6089,
  pincode: "521235",
});

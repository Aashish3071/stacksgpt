/**
 * Google returns plain addresses (a street, a building, a flat) as places
 * too. A website needs a business listing, so these are turned away in the
 * new-website flow.
 */
const ADDRESS_TYPES = new Set([
  "street_address",
  "street_number",
  "premise",
  "subpremise",
  "route",
  "intersection",
  "plus_code",
  "postal_code",
  "postal_town",
  "locality",
  "political",
  "geocode",
  "country",
  "neighborhood",
  "colloquial_area",
]);

function isAddressType(type: string): boolean {
  return ADDRESS_TYPES.has(type) || type.startsWith("administrative_area_level_") || type.startsWith("sublocality");
}

/** True when a place is only an address, not a business. */
export function isAddressOnly(types: readonly string[]): boolean {
  return types.length > 0 && types.every(isAddressType);
}

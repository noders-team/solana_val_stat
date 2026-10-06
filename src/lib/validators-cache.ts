import type { Network, ValidatorsResponse } from "@/lib/types";

// The last response of each network in this browser tab. A page change in the app (Dashboard ↔ Validators)
// shows it at once while the hook fetches new data. On a full page load the map is empty, so the server render
// and the first client render agree; the server never writes it, because the fetch runs in an effect.
const lastResponse = new Map<Network, ValidatorsResponse>();

export function cachedValidators(network: Network): ValidatorsResponse | null {
  return lastResponse.get(network) ?? null;
}

export function cacheValidators(network: Network, data: ValidatorsResponse): void {
  lastResponse.set(network, data);
}

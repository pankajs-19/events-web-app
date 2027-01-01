import type { Coordinates } from '@/types/map';
import type { PlaceResult, SearchQueryOptions } from '@/types/place';

/**
 * Provider-agnostic contract for place search & reverse geocoding.
 *
 * Implement this interface to swap search backends (e.g., Google Places,
 * Mapbox Search, Pelias, or your own API) without modifying any UI code.
 */
export interface PlaceSearchProvider {
  readonly id: string;
  search(query: string, options?: SearchQueryOptions): Promise<PlaceResult[]>;
  reverseGeocode(coordinates: Coordinates, signal?: AbortSignal): Promise<PlaceResult | null>;
}

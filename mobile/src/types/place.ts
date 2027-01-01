import type { BoundingBox, Coordinates } from './map';

export interface VenueReview {
  name: string;
  stars: string;
  description: string;
}

/** Raw venue object matching the backend search endpoint schema (sample.json) */
export interface RawVenueItem {
  name: string;
  address: string;
  rank?: number;
  description?: string;
  lat: number;
  long: number;
  rating?: number;
  category?: string;
  tags?: string[];
  geocode_precision?: string;
  place_id?: string;
  google_maps_url?: string;
  source_urls?: string[];
  price_level?: string;
  opening_hours?: string;
  phone?: string;
  pros?: string[];
  cons?: string[];
  images?: string[];
  reviews?: VenueReview[];
}

/** Raw response envelope returned by the search endpoint (sample.json) */
export interface VenueSearchResponse {
  query_id: string;
  city: string;
  venues: RawVenueItem[];
}

export interface PlaceResult {
  id: string;
  name: string;
  formattedAddress: string;
  category?: string;
  coordinates: Coordinates;
  bounds?: BoundingBox;
  provider: string;
  city?: string;
  rank?: number;
  rating?: number;
  description?: string;
  tags?: string[];
  priceLevel?: string;
  openingHours?: string;
  phone?: string;
  pros?: string[];
  cons?: string[];
  images?: string[];
  reviews?: VenueReview[];
  googleMapsUrl?: string;
  sourceUrls?: string[];
  raw?: Record<string, unknown>;
}

export interface SearchQueryOptions {
  /** Bias search results toward this geographic coordinate */
  proximity?: Coordinates;
  /** Maximum number of results to return */
  limit?: number;
  /** Preferred language code (e.g., "en") */
  language?: string;
  /** Optional AbortSignal to cancel superseded requests */
  signal?: AbortSignal;
}

export interface QuickCategory {
  id: string;
  label: string;
  query: string;
  icon: string;
  tintColor: string;
}

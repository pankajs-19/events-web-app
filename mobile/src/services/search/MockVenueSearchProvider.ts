import sampleSearchResponse from '@/data/sampleSearchResponse.json';
import type { Coordinates } from '@/types/map';
import type {
  PlaceResult,
  RawVenueItem,
  SearchQueryOptions,
  VenueSearchResponse,
} from '@/types/place';
import { PhotonSearchProvider } from './PhotonSearchProvider';
import type { PlaceSearchProvider } from './PlaceSearchProvider';

const MOCK_RESPONSE = sampleSearchResponse as VenueSearchResponse;

function formatCategoryLabel(category?: string): string | undefined {
  if (!category) return undefined;
  return category
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

export function mapVenueToPlace(
  venue: RawVenueItem,
  city: string,
  index: number
): PlaceResult {
  return {
    id: venue.place_id ?? `venue:${index}:${venue.lat.toFixed(5)}:${venue.long.toFixed(5)}`,
    name: venue.name,
    formattedAddress: venue.address,
    category: formatCategoryLabel(venue.category),
    coordinates: {
      latitude: venue.lat,
      longitude: venue.long,
    },
    provider: 'mock-venue-endpoint',
    city,
    rank: venue.rank ?? index + 1,
    rating: venue.rating,
    description: venue.description,
    tags: venue.tags ?? [],
    priceLevel: venue.price_level,
    openingHours: venue.opening_hours,
    phone: venue.phone,
    pros: venue.pros ?? [],
    cons: venue.cons ?? [],
    images: venue.images ?? [],
    reviews: venue.reviews ?? [],
    googleMapsUrl: venue.google_maps_url,
    sourceUrls: venue.source_urls ?? [],
    raw: venue as unknown as Record<string, unknown>,
  };
}

export function getSampleVenues(): PlaceResult[] {
  return [...MOCK_RESPONSE.venues]
    .sort((a, b) => (a.rank ?? 999) - (b.rank ?? 999))
    .map((venue, index) => mapVenueToPlace(venue, MOCK_RESPONSE.city, index));
}

export function getSampleResponseMeta(): { queryId: string; city: string; count: number } {
  return {
    queryId: MOCK_RESPONSE.query_id,
    city: MOCK_RESPONSE.city,
    count: MOCK_RESPONSE.venues.length,
  };
}

/**
 * Instant mock search provider that returns the bundled `sample.json` payload
 * immediately when searched (no timer or network latency).
 *
 * Swap back to a live API provider in `src/services/search/index.ts` when ready.
 */
export class MockVenueSearchProvider implements PlaceSearchProvider {
  readonly id = 'mock-venue-endpoint';
  private readonly reverseFallback = new PhotonSearchProvider();

  async search(query: string, _options?: SearchQueryOptions): Promise<PlaceResult[]> {
    if (!query.trim()) {
      return [];
    }
    return getSampleVenues();
  }

  async reverseGeocode(
    coordinates: Coordinates,
    signal?: AbortSignal
  ): Promise<PlaceResult | null> {
    try {
      return await this.reverseFallback.reverseGeocode(coordinates, signal);
    } catch {
      return null;
    }
  }
}

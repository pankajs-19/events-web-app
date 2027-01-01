import type { BoundingBox, Coordinates } from '@/types/map';
import type { PlaceResult, SearchQueryOptions } from '@/types/place';
import type { PlaceSearchProvider } from './PlaceSearchProvider';

interface PhotonFeatureProperties {
  osm_id?: number;
  osm_type?: string;
  osm_key?: string;
  osm_value?: string;
  name?: string;
  housenumber?: string;
  street?: string;
  locality?: string;
  district?: string;
  city?: string;
  county?: string;
  state?: string;
  postcode?: string;
  country?: string;
  extent?: [number, number, number, number];
}

interface PhotonFeature {
  type: 'Feature';
  geometry: {
    type: 'Point';
    coordinates: [number, number]; // [lng, lat]
  };
  properties: PhotonFeatureProperties;
}

interface PhotonResponse {
  type: 'FeatureCollection';
  features: PhotonFeature[];
}

const PHOTON_BASE_URL = 'https://photon.komoot.io';

function formatCategory(props: PhotonFeatureProperties): string | undefined {
  const raw = props.osm_value ?? props.osm_key;
  if (!raw || raw === 'yes') {
    return undefined;
  }
  return raw
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

function formatAddress(props: PhotonFeatureProperties): string {
  const streetLine = [props.housenumber, props.street].filter(Boolean).join(' ').trim();
  const locality = props.city ?? props.locality ?? props.district ?? props.county;
  const parts = [streetLine, locality, props.state, props.country]
    .map((part) => part?.trim())
    .filter((part): part is string => Boolean(part));

  // Remove consecutive duplicates (e.g., city === state)
  const deduped = parts.filter((part, index) => parts.indexOf(part) === index);
  return deduped.join(', ');
}

function parseExtent(extent?: [number, number, number, number]): BoundingBox | undefined {
  if (!extent || extent.length !== 4) {
    return undefined;
  }
  // Photon returns [west, north, east, south]; normalize to [west, south, east, north]
  const [west, north, east, south] = extent;
  if ([west, south, east, north].some((val) => typeof val !== 'number' || Number.isNaN(val))) {
    return undefined;
  }
  return [west, Math.min(south, north), east, Math.max(south, north)];
}

function mapFeatureToPlace(feature: PhotonFeature, index: number): PlaceResult {
  const [longitude, latitude] = feature.geometry.coordinates;
  const props = feature.properties;
  const address = formatAddress(props);
  const streetFallback = [props.housenumber, props.street].filter(Boolean).join(' ').trim();
  const name = props.name?.trim() || streetFallback || address || 'Dropped Pin';

  const idParts = [
    props.osm_type ?? 'p',
    props.osm_id ?? `${latitude.toFixed(5)}_${longitude.toFixed(5)}_${index}`,
  ];

  return {
    id: `photon:${idParts.join(':')}`,
    name,
    formattedAddress: address || `${latitude.toFixed(5)}, ${longitude.toFixed(5)}`,
    category: formatCategory(props),
    coordinates: { latitude, longitude },
    bounds: parseExtent(props.extent),
    provider: 'photon',
    raw: props as unknown as Record<string, unknown>,
  };
}

/**
 * Free OpenStreetMap place search & reverse geocoding via Komoot's Photon API.
 * Requires no API key and is built specifically for search-as-you-type autocomplete.
 */
export class PhotonSearchProvider implements PlaceSearchProvider {
  readonly id = 'photon';

  async search(query: string, options: SearchQueryOptions = {}): Promise<PlaceResult[]> {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      return [];
    }

    const params = new URLSearchParams({
      q: trimmed,
      limit: String(options.limit ?? 8),
      lang: options.language ?? 'en',
    });

    if (options.proximity) {
      params.set('lat', options.proximity.latitude.toFixed(5));
      params.set('lon', options.proximity.longitude.toFixed(5));
    }

    const response = await fetch(`${PHOTON_BASE_URL}/api/?${params.toString()}`, {
      signal: options.signal,
      headers: {
        Accept: 'application/json',
      },
    });

    if (!response.ok) {
      throw new Error(`Search request failed (${response.status})`);
    }

    const data = (await response.json()) as PhotonResponse;
    const seen = new Set<string>();
    const results: PlaceResult[] = [];

    for (let i = 0; i < (data.features?.length ?? 0); i++) {
      const place = mapFeatureToPlace(data.features[i], i);
      const dedupeKey = `${place.name.toLowerCase()}|${place.formattedAddress.toLowerCase()}`;
      if (!seen.has(dedupeKey)) {
        seen.add(dedupeKey);
        results.push(place);
      }
    }

    return results;
  }

  async reverseGeocode(
    coordinates: Coordinates,
    signal?: AbortSignal
  ): Promise<PlaceResult | null> {
    const params = new URLSearchParams({
      lat: coordinates.latitude.toFixed(6),
      lon: coordinates.longitude.toFixed(6),
      lang: 'en',
    });

    const response = await fetch(`${PHOTON_BASE_URL}/reverse?${params.toString()}`, {
      signal,
      headers: {
        Accept: 'application/json',
      },
    });

    if (!response.ok) {
      return null;
    }

    const data = (await response.json()) as PhotonResponse;
    const first = data.features?.[0];
    if (!first) {
      return null;
    }

    const mapped = mapFeatureToPlace(first, 0);
    // Preserve exact tapped coordinates for dropped pins
    return {
      ...mapped,
      coordinates,
    };
  }
}

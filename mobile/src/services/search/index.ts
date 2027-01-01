import type { BoundingBox, Coordinates } from '@/types/map';
import type { PlaceResult } from '@/types/place';
import { MockVenueSearchProvider } from './MockVenueSearchProvider';
import type { PlaceSearchProvider } from './PlaceSearchProvider';

/**
 * Active place search provider used across the app.
 * Currently mocked with `sample.json` (instant load on search, no timer).
 * Replace this single instance with `new PhotonSearchProvider()` or your
 * live backend API provider whenever you're ready to connect the real endpoint.
 */
export const placeSearchService: PlaceSearchProvider = new MockVenueSearchProvider();

/** Compute a bounding box that encloses all given places, or null if empty. */
export function computeBoundsForPlaces(places: PlaceResult[]): BoundingBox | null {
  if (places.length === 0) return null;

  let west = Infinity;
  let south = Infinity;
  let east = -Infinity;
  let north = -Infinity;

  for (const place of places) {
    const { longitude, latitude } = place.coordinates;
    if (longitude < west) west = longitude;
    if (longitude > east) east = longitude;
    if (latitude < south) south = latitude;
    if (latitude > north) north = latitude;
  }

  // Pad slightly if all points are identical or very close
  if (Math.abs(east - west) < 0.005) {
    west -= 0.008;
    east += 0.008;
  }
  if (Math.abs(north - south) < 0.005) {
    south -= 0.008;
    north += 0.008;
  }

  return [west, south, east, north];
}

/** Haversine distance in kilometers between two coordinates. */
export function calculateDistanceKm(from: Coordinates, to: Coordinates): number {
  const earthRadiusKm = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(to.latitude - from.latitude);
  const dLon = toRad(to.longitude - from.longitude);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(from.latitude)) *
      Math.cos(toRad(to.latitude)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return earthRadiusKm * c;
}

export function formatDistance(distanceKm: number): string {
  if (distanceKm < 1) {
    return `${Math.max(10, Math.round(distanceKm * 1000))} m`;
  }
  if (distanceKm < 10) {
    return `${distanceKm.toFixed(1)} km`;
  }
  return `${Math.round(distanceKm)} km`;
}

export type { PlaceSearchProvider } from './PlaceSearchProvider';
export {
  MockVenueSearchProvider,
  getSampleResponseMeta,
  getSampleVenues,
} from './MockVenueSearchProvider';
export { PhotonSearchProvider } from './PhotonSearchProvider';

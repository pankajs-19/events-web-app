import AsyncStorage from '@react-native-async-storage/async-storage';

import { DEFAULT_MAP_STYLE_ID, MAP_STYLES } from '@/config/map';
import type { MapStyleId } from '@/types/map';
import type { PlaceResult } from '@/types/place';

const RECENT_SEARCHES_KEY = 'map_explorer:recent_searches:v1';
const MAP_STYLE_KEY = 'map_explorer:map_style:v1';
const MAX_RECENT_SEARCHES = 8;

export async function loadRecentSearches(): Promise<PlaceResult[]> {
  try {
    const raw = await AsyncStorage.getItem(RECENT_SEARCHES_KEY);
    if (!raw) {
      return [];
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as PlaceResult[]) : [];
  } catch {
    return [];
  }
}

export async function saveRecentSearch(place: PlaceResult): Promise<PlaceResult[]> {
  const existing = await loadRecentSearches();
  const next = [place, ...existing.filter((item) => item.id !== place.id)].slice(
    0,
    MAX_RECENT_SEARCHES
  );
  try {
    await AsyncStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota / private-mode errors
  }
  return next;
}

export async function removeRecentSearch(placeId: string): Promise<PlaceResult[]> {
  const existing = await loadRecentSearches();
  const next = existing.filter((item) => item.id !== placeId);
  try {
    await AsyncStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors
  }
  return next;
}

export async function clearRecentSearches(): Promise<void> {
  try {
    await AsyncStorage.removeItem(RECENT_SEARCHES_KEY);
  } catch {
    // Ignore storage errors
  }
}

export async function loadPreferredMapStyle(): Promise<MapStyleId> {
  try {
    const value = await AsyncStorage.getItem(MAP_STYLE_KEY);
    if (value && value in MAP_STYLES) {
      return value as MapStyleId;
    }
  } catch {
    // Fall back to default
  }
  return DEFAULT_MAP_STYLE_ID;
}

export async function savePreferredMapStyle(styleId: MapStyleId): Promise<void> {
  try {
    await AsyncStorage.setItem(MAP_STYLE_KEY, styleId);
  } catch {
    // Ignore storage errors
  }
}

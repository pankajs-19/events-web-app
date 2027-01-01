import { useCallback, useEffect, useRef, useState } from 'react';

import { placeSearchService } from '@/services/search';
import {
  clearRecentSearches,
  loadRecentSearches,
  removeRecentSearch,
  saveRecentSearch,
} from '@/services/storage/preferences';
import type { Coordinates } from '@/types/map';
import type { PlaceResult } from '@/types/place';

export interface UsePlaceSearchOptions {
  proximity?: Coordinates;
}

export interface UsePlaceSearchResult {
  query: string;
  setQuery: (value: string) => void;
  results: PlaceResult[];
  hasSearched: boolean;
  recentSearches: PlaceResult[];
  isSearching: boolean;
  error: string | null;
  searchImmediate: (term: string, limit?: number) => Promise<PlaceResult[]>;
  recordRecentPlace: (place: PlaceResult) => Promise<void>;
  deleteRecentPlace: (placeId: string) => Promise<void>;
  clearAllRecents: () => Promise<void>;
  clearSearch: () => void;
}

/**
 * Search hook that runs immediately on explicit search submission (no debounce timer).
 */
export function usePlaceSearch({
  proximity,
}: UsePlaceSearchOptions): UsePlaceSearchResult {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<PlaceResult[]>([]);
  const [hasSearched, setHasSearched] = useState(false);
  const [recentSearches, setRecentSearches] = useState<PlaceResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const proximityRef = useRef<Coordinates | undefined>(proximity);
  proximityRef.current = proximity;

  useEffect(() => {
    loadRecentSearches().then(setRecentSearches);
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const executeSearch = useCallback(async (term: string, limit = 10): Promise<PlaceResult[]> => {
    abortRef.current?.abort();

    const trimmed = term.trim();
    if (!trimmed) {
      setResults([]);
      setHasSearched(false);
      setError(null);
      setIsSearching(false);
      return [];
    }

    const controller = new AbortController();
    abortRef.current = controller;
    setIsSearching(true);
    setError(null);

    try {
      const items = await placeSearchService.search(trimmed, {
        proximity: proximityRef.current,
        limit,
        signal: controller.signal,
      });
      if (!controller.signal.aborted) {
        setResults(items);
        setHasSearched(true);
      }
      return items;
    } catch (err) {
      if (controller.signal.aborted) {
        return [];
      }
      const message =
        err instanceof Error ? err.message : 'Could not load search results.';
      setError(message);
      setResults([]);
      setHasSearched(true);
      return [];
    } finally {
      if (!controller.signal.aborted) {
        setIsSearching(false);
      }
    }
  }, []);

  const recordRecentPlace = useCallback(async (place: PlaceResult) => {
    const updated = await saveRecentSearch(place);
    setRecentSearches(updated);
  }, []);

  const deleteRecentPlace = useCallback(async (placeId: string) => {
    const updated = await removeRecentSearch(placeId);
    setRecentSearches(updated);
  }, []);

  const clearAllRecents = useCallback(async () => {
    await clearRecentSearches();
    setRecentSearches([]);
  }, []);

  const clearSearch = useCallback(() => {
    abortRef.current?.abort();
    setQuery('');
    setResults([]);
    setHasSearched(false);
    setError(null);
    setIsSearching(false);
  }, []);

  return {
    query,
    setQuery,
    results,
    hasSearched,
    recentSearches,
    isSearching,
    error,
    searchImmediate: executeSearch,
    recordRecentPlace,
    deleteRecentPlace,
    clearAllRecents,
    clearSearch,
  };
}

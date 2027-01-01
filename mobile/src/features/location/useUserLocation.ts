import * as Location from 'expo-location';
import { useCallback, useEffect, useRef, useState } from 'react';

import type { Coordinates } from '@/types/map';

export type LocationPermissionStatus = 'undetermined' | 'granted' | 'denied';

export interface UseUserLocationOptions {
  /** Automatically request permission and locate on mount (default: true) */
  autoLocate?: boolean;
}

export interface UseUserLocationResult {
  location: Coordinates | null;
  accuracyMeters: number | null;
  permissionStatus: LocationPermissionStatus;
  isLocating: boolean;
  error: string | null;
  requestAndLocate: () => Promise<Coordinates | null>;
}

function isPermissionDeniedError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const maybeCode = (err as { code?: number | string }).code;
  const maybeMessage = String((err as { message?: string }).message ?? '').toLowerCase();
  return (
    maybeCode === 1 ||
    maybeCode === 'E_LOCATION_UNAUTHORIZED' ||
    maybeMessage.includes('denied') ||
    maybeMessage.includes('permission')
  );
}

export function useUserLocation(
  options: UseUserLocationOptions = {}
): UseUserLocationResult {
  const { autoLocate = true } = options;

  const [location, setLocation] = useState<Coordinates | null>(null);
  const [accuracyMeters, setAccuracyMeters] = useState<number | null>(null);
  const [permissionStatus, setPermissionStatus] =
    useState<LocationPermissionStatus>('undetermined');
  const [isLocating, setIsLocating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const watchSubRef = useRef<Location.LocationSubscription | null>(null);
  const mountedRef = useRef(true);

  const startWatching = useCallback(async () => {
    if (watchSubRef.current) {
      return;
    }
    try {
      const subscription = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.Balanced,
          distanceInterval: 10,
          timeInterval: 5000,
        },
        (position) => {
          if (!mountedRef.current) return;
          setLocation({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
          });
          setAccuracyMeters(position.coords.accuracy ?? null);
          setPermissionStatus('granted');
          setError(null);
        }
      );

      if (!mountedRef.current) {
        subscription.remove();
        return;
      }
      watchSubRef.current = subscription;
    } catch {
      // Non-fatal: initial position fetch handles explicit errors
    }
  }, []);

  const requestAndLocate = useCallback(async (): Promise<Coordinates | null> => {
    setIsLocating(true);
    setError(null);

    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (!mountedRef.current) return null;

      if (status !== Location.PermissionStatus.GRANTED) {
        setPermissionStatus('denied');
        setError(
          'Location permission denied. Enable location access in your browser or device settings.'
        );
        return null;
      }

      const position = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      if (!mountedRef.current) return null;

      const coords: Coordinates = {
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
      };
      setLocation(coords);
      setAccuracyMeters(position.coords.accuracy ?? null);
      setPermissionStatus('granted');

      void startWatching();
      return coords;
    } catch (err) {
      if (!mountedRef.current) return null;
      if (isPermissionDeniedError(err)) {
        setPermissionStatus('denied');
        setError(
          'Location permission denied. Allow location access in your browser or device settings.'
        );
      } else {
        const message =
          err instanceof Error
            ? err.message
            : 'Unable to determine your current location.';
        setError(message);
      }
      return null;
    } finally {
      if (mountedRef.current) {
        setIsLocating(false);
      }
    }
  }, [startWatching]);

  useEffect(() => {
    mountedRef.current = true;
    if (autoLocate) {
      void requestAndLocate();
    }

    return () => {
      mountedRef.current = false;
      watchSubRef.current?.remove();
      watchSubRef.current = null;
    };
  }, [autoLocate, requestAndLocate]);

  return {
    location,
    accuracyMeters,
    permissionStatus,
    isLocating,
    error,
    requestAndLocate,
  };
}

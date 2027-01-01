import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Keyboard,
  Platform,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  DEFAULT_MAP_CENTER,
  DEFAULT_MAP_STYLE_ID,
  DEFAULT_MAP_ZOOM,
  FOCUSED_PLACE_ZOOM,
  MAP_STYLES,
  USER_LOCATION_ZOOM,
} from '@/config/map';
import sampleUpcomingEventsData from '@/data/sampleUpcomingEvents.json';
import { UpcomingEventsCard } from '@/features/events/UpcomingEventsCard';
import { useUserLocation } from '@/features/location/useUserLocation';
import { MapCanvas } from '@/features/map/MapCanvas';
import type { MapCanvasHandle } from '@/features/map/MapCanvas.types';
import { MapControls } from '@/features/map/MapControls';
import { createPlaceActionsForPlace } from '@/features/map/MapFeatureRegistry';
import { MapStyleSheet } from '@/features/map/MapStyleSheet';
import {
  NAVIGATION_TRAY_HEIGHT,
  NavigationTray,
  type NavTabId,
} from '@/features/navigation/NavigationTray';
import { TrayFeaturePanel } from '@/features/navigation/TrayFeaturePanel';
import { PlaceDetailCard } from '@/features/places/PlaceDetailCard';
import { SearchBar } from '@/features/search/SearchBar';
import { usePlaceSearch } from '@/features/search/usePlaceSearch';
import { computeBoundsForPlaces, placeSearchService } from '@/services/search';
import {
  loadPreferredMapStyle,
  savePreferredMapStyle,
} from '@/services/storage/preferences';
import {
  Glass,
  Palette,
  Radii,
  SIDEBAR_WIDTH,
  Spacing,
  WIDE_LAYOUT_BREAKPOINT,
} from '@/theme/tokens';
import type { UpcomingEvent } from '@/types/event';
import type {
  Coordinates,
  MapMarkerItem,
  MapStyleId,
  MapViewport,
} from '@/types/map';
import type { PlaceResult, QuickCategory } from '@/types/place';

const UPCOMING_EVENTS = sampleUpcomingEventsData as UpcomingEvent[];

export default function MapExplorerScreen() {
  const insets = useSafeAreaInsets();
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const isWideLayout = windowWidth >= WIDE_LAYOUT_BREAKPOINT;

  const mapRef = useRef<MapCanvasHandle>(null);
  const hasFittedInitialEventsRef = useRef(false);
  const reverseAbortRef = useRef<AbortController | null>(null);
  const noticeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [mapStyleId, setMapStyleId] = useState<MapStyleId>(DEFAULT_MAP_STYLE_ID);
  const [isStyleSheetOpen, setIsStyleSheetOpen] = useState(false);
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [isEventsMinimized, setIsEventsMinimized] = useState(false);
  const [activeNavTab, setActiveNavTab] = useState<NavTabId>('explore');

  const [viewport, setViewport] = useState<MapViewport>({
    center: DEFAULT_MAP_CENTER,
    zoom: DEFAULT_MAP_ZOOM,
    bearing: 0,
    pitch: 0,
  });

  const [selectedPlace, setSelectedPlace] = useState<PlaceResult | null>(null);
  const [plottedPlaces, setPlottedPlaces] = useState<PlaceResult[]>([]);
  const [selectedEvent, setSelectedEvent] = useState<UpcomingEvent | null>(null);
  const [isResolvingPin, setIsResolvingPin] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const {
    location: userLocation,
    permissionStatus,
    isLocating,
    error: locationError,
    requestAndLocate,
  } = useUserLocation();

  const searchProximity = userLocation ?? viewport.center;
  const {
    query,
    setQuery,
    results,
    hasSearched,
    recentSearches,
    isSearching,
    error: searchError,
    searchImmediate,
    recordRecentPlace,
    deleteRecentPlace,
    clearAllRecents,
    clearSearch,
  } = usePlaceSearch({ proximity: searchProximity });

  const showNotice = useCallback((message: string) => {
    setNotice(message);
    if (noticeTimerRef.current) {
      clearTimeout(noticeTimerRef.current);
    }
    noticeTimerRef.current = setTimeout(() => {
      setNotice(null);
    }, 3000);
  }, []);

  useEffect(() => {
    loadPreferredMapStyle().then(setMapStyleId);
    return () => {
      reverseAbortRef.current?.abort();
      if (noticeTimerRef.current) {
        clearTimeout(noticeTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (locationError) {
      showNotice(locationError);
    }
  }, [locationError, showNotice]);

  /**
   * Computes exact symmetric viewport padding for the currently open overlays
   * so any focused pin (event, venue, or current location) lands dead-center
   * in the unobstructed visible map canvas.
   */
  const getVisibleMapPadding = useCallback(
    (overrides?: {
      hasSidebar?: boolean;
      hasEventDetail?: boolean;
      eventsMinimized?: boolean;
    }) => {
      const hasSidebar = overrides?.hasSidebar ?? Boolean(selectedPlace);
      const hasEventDetail = overrides?.hasEventDetail ?? Boolean(selectedEvent);
      const eventsMinimized = overrides?.eventsMinimized ?? isEventsMinimized;

      const top = isWideLayout ? insets.top + 72 : insets.top + 116;

      if (isWideLayout) {
        const left = hasSidebar ? SIDEBAR_WIDTH + 32 : 24;
        const right = 24;
        const trayReserve = NAVIGATION_TRAY_HEIGHT + 24;
        const rawBottom = eventsMinimized
          ? trayReserve + 58
          : hasEventDetail
            ? trayReserve + 370
            : trayReserve + 295;
        const bottom = Math.min(rawBottom, Math.round(windowHeight * 0.62));
        return { top, right, bottom, left };
      }

      // Compact mobile viewport
      const trayReserve = NAVIGATION_TRAY_HEIGHT + 20;
      const rawBottom = hasSidebar
        ? Math.round(windowHeight * 0.58)
        : eventsMinimized
          ? trayReserve + 58
          : hasEventDetail
            ? trayReserve + 360
            : trayReserve + 290;
      const bottom = Math.min(rawBottom, Math.round(windowHeight * 0.62));

      return { top, right: 20, bottom, left: 20 };
    },
    [insets.top, isEventsMinimized, isWideLayout, selectedEvent, selectedPlace, windowHeight]
  );

  // By default on startup, frame the map symmetrically over all upcoming event pins
  useEffect(() => {
    if (hasFittedInitialEventsRef.current || UPCOMING_EVENTS.length === 0) return;
    hasFittedInitialEventsRef.current = true;

    let west = Infinity;
    let south = Infinity;
    let east = -Infinity;
    let north = -Infinity;
    for (const evt of UPCOMING_EVENTS) {
      if (evt.coordinates.longitude < west) west = evt.coordinates.longitude;
      if (evt.coordinates.longitude > east) east = evt.coordinates.longitude;
      if (evt.coordinates.latitude < south) south = evt.coordinates.latitude;
      if (evt.coordinates.latitude > north) north = evt.coordinates.latitude;
    }

    const base = getVisibleMapPadding({
      hasSidebar: false,
      hasEventDetail: false,
      eventsMinimized: false,
    });
    const padding = {
      top: base.top + 36,
      right: isWideLayout ? 160 : 56,
      bottom: base.bottom + 36,
      left: isWideLayout ? 80 : 40,
    };

    const timer = setTimeout(() => {
      mapRef.current?.fitBounds([west, south, east, north], padding);
    }, 150);

    return () => clearTimeout(timer);
  }, [getVisibleMapPadding, isWideLayout]);

  const getOverviewPadding = useCallback(
    () => {
      const base = getVisibleMapPadding({ hasSidebar: true });
      return {
        top: base.top + 20,
        right: base.right + 48,
        bottom: base.bottom + 24,
        left: base.left + 36,
      };
    },
    [getVisibleMapPadding]
  );

  const fitAllPlaces = useCallback(
    (items: PlaceResult[]) => {
      const bounds = computeBoundsForPlaces(items);
      if (bounds) {
        mapRef.current?.fitBounds(bounds, getOverviewPadding());
      }
    },
    [getOverviewPadding]
  );

  const focusPlaceOnMap = useCallback(
    (place: PlaceResult) => {
      mapRef.current?.flyTo({
        center: place.coordinates,
        zoom: FOCUSED_PLACE_ZOOM,
        padding: getVisibleMapPadding({ hasSidebar: true }),
        durationMs: 650,
      });
    },
    [getVisibleMapPadding]
  );

  const runSearchAndPlotAll = useCallback(
    async (term: string) => {
      const trimmed = term.trim();
      if (!trimmed) return;

      setIsSearchFocused(false);
      Keyboard.dismiss();

      const items = await searchImmediate(trimmed);
      if (items.length > 0) {
        setSelectedEvent(null);
        setPlottedPlaces(items);
        setSelectedPlace(items[0]);
        focusPlaceOnMap(items[0]);
        void recordRecentPlace(items[0]);
      } else {
        showNotice(`No spots found for "${trimmed}".`);
      }
    },
    [focusPlaceOnMap, recordRecentPlace, searchImmediate, showNotice]
  );

  const handleSubmitSearch = useCallback(() => {
    void runSearchAndPlotAll(query);
  }, [query, runSearchAndPlotAll]);

  const handleSelectPrompt = useCallback(
    (prompt: QuickCategory) => {
      setQuery(prompt.label);
      void runSearchAndPlotAll(prompt.query);
    },
    [runSearchAndPlotAll, setQuery]
  );

  const handleSelectPlaceFromList = useCallback(
    (place: PlaceResult) => {
      setSelectedEvent(null);
      setSelectedPlace(place);
      setIsSearchFocused(false);
      focusPlaceOnMap(place);
      void recordRecentPlace(place);
    },
    [focusPlaceOnMap, recordRecentPlace]
  );

  // Clicking an upcoming event shows its description card AND centers its pin in the visible map area
  const handleSelectEvent = useCallback(
    (event: UpcomingEvent) => {
      setActiveNavTab('explore');
      setSelectedEvent(event);
      setIsEventsMinimized(false);
      setIsSearchFocused(false);
      Keyboard.dismiss();
      mapRef.current?.flyTo({
        center: event.coordinates,
        zoom: 14,
        padding: getVisibleMapPadding({
          hasEventDetail: true,
          eventsMinimized: false,
        }),
        durationMs: 750,
      });
    },
    [getVisibleMapPadding]
  );

  const handleFocusEventPin = useCallback(
    (event: UpcomingEvent) => {
      mapRef.current?.flyTo({
        center: event.coordinates,
        zoom: 15,
        padding: getVisibleMapPadding({
          hasEventDetail: true,
          eventsMinimized: false,
        }),
        durationMs: 650,
      });
    },
    [getVisibleMapPadding]
  );

  const handleDropPin = useCallback(async (coordinates: Coordinates) => {
    reverseAbortRef.current?.abort();
    const controller = new AbortController();
    reverseAbortRef.current = controller;

    const provisionalPlace: PlaceResult = {
      id: `pin:${coordinates.latitude.toFixed(5)}:${coordinates.longitude.toFixed(5)}`,
      name: 'Dropped Pin',
      formattedAddress: `${coordinates.latitude.toFixed(5)}, ${coordinates.longitude.toFixed(5)}`,
      coordinates,
      provider: 'manual',
    };

    setSelectedPlace(provisionalPlace);
    setIsSearchFocused(false);
    setIsResolvingPin(true);
    Keyboard.dismiss();

    try {
      const resolved = await placeSearchService.reverseGeocode(coordinates, controller.signal);
      if (!controller.signal.aborted && resolved) {
        setSelectedPlace(resolved);
      }
    } catch {
      // Keep provisional coordinate pin if reverse geocode fails or is aborted
    } finally {
      if (!controller.signal.aborted) {
        setIsResolvingPin(false);
      }
    }
  }, []);

  const handleMapPress = useCallback(
    (coordinates: Coordinates) => {
      if (isSearchFocused) {
        setIsSearchFocused(false);
        Keyboard.dismiss();
        return;
      }
      if (Platform.OS === 'web') {
        void handleDropPin(coordinates);
      }
    },
    [handleDropPin, isSearchFocused]
  );

  const handleLocateMe = useCallback(async () => {
    const coords = await requestAndLocate();
    if (coords) {
      mapRef.current?.flyTo({
        center: coords,
        zoom: USER_LOCATION_ZOOM,
        padding: getVisibleMapPadding(),
      });
    }
  }, [getVisibleMapPadding, requestAndLocate]);

  const handleChangeStyle = useCallback((nextStyle: MapStyleId) => {
    setMapStyleId(nextStyle);
    void savePreferredMapStyle(nextStyle);
  }, []);

  const handleClearSearch = useCallback(() => {
    clearSearch();
    setSelectedPlace(null);
    setPlottedPlaces([]);
  }, [clearSearch]);

  const allPlacesById = useMemo(() => {
    const map = new globalThis.Map<string, PlaceResult>();
    for (const item of plottedPlaces) {
      map.set(item.id, item);
    }
    if (selectedPlace) {
      map.set(selectedPlace.id, selectedPlace);
    }
    return map;
  }, [plottedPlaces, selectedPlace]);

  const eventsById = useMemo(() => {
    const map = new globalThis.Map<string, UpcomingEvent>();
    for (const evt of UPCOMING_EVENTS) {
      map.set(evt.id, evt);
    }
    return map;
  }, []);

  const markers = useMemo<MapMarkerItem[]>(() => {
    const items: MapMarkerItem[] = [];

    // Always render all upcoming events on the map as circular photo-icon pins
    for (const event of UPCOMING_EVENTS) {
      items.push({
        id: `event:${event.id}`,
        coordinates: event.coordinates,
        title: event.title,
        subtitle: event.locationName,
        imageUrl: event.imageUrl,
        eyebrow: event.groupName,
        caption: event.dateLabel,
        hoverText: `${event.creatorName} invited you to join`,
        variant: 'event',
      });
    }

    for (const place of allPlacesById.values()) {
      const isSelected = selectedPlace?.id === place.id;
      items.push({
        id: place.id,
        coordinates: place.coordinates,
        title: place.name,
        subtitle: place.formattedAddress,
        label: place.rank ? String(place.rank).padStart(2, '0') : undefined,
        rating: place.rating,
        variant: isSelected ? 'selected' : 'result',
      });
    }

    return items;
  }, [allPlacesById, selectedPlace]);

  // Clicking a search pin selects it without zooming in; clicking an event pin opens its event description card
  const handleMarkerPress = useCallback(
    (markerId: string) => {
      if (markerId.startsWith('event:')) {
        const eventId = markerId.slice('event:'.length);
        const event = eventsById.get(eventId);
        if (event) {
          handleSelectEvent(event);
        }
        return;
      }
      const place = allPlacesById.get(markerId);
      if (place) {
        setSelectedEvent(null);
        setSelectedPlace(place);
        focusPlaceOnMap(place);
      }
    },
    [allPlacesById, eventsById, focusPlaceOnMap, handleSelectEvent]
  );

  const activeIndex = useMemo(() => {
    if (!selectedPlace || plottedPlaces.length === 0) return -1;
    return plottedPlaces.findIndex((item) => item.id === selectedPlace.id);
  }, [plottedPlaces, selectedPlace]);

  // Automatically focus the map on the newly selected place when navigating via rank strip or arrows
  const handleSelectPlottedIndex = useCallback(
    (index: number) => {
      if (index < 0 || index >= plottedPlaces.length) return;
      const nextPlace = plottedPlaces[index];
      setSelectedEvent(null);
      setSelectedPlace(nextPlace);
      focusPlaceOnMap(nextPlace);
    },
    [focusPlaceOnMap, plottedPlaces]
  );

  const handleCyclePlace = useCallback(
    (direction: -1 | 1) => {
      if (plottedPlaces.length === 0) return;
      const baseIndex = activeIndex >= 0 ? activeIndex : 0;
      const nextIndex = (baseIndex + direction + plottedPlaces.length) % plottedPlaces.length;
      const nextPlace = plottedPlaces[nextIndex];
      setSelectedEvent(null);
      setSelectedPlace(nextPlace);
      focusPlaceOnMap(nextPlace);
    },
    [activeIndex, focusPlaceOnMap, plottedPlaces]
  );

  const placeActions = useMemo(() => {
    if (!selectedPlace) return [];
    return createPlaceActionsForPlace(selectedPlace, {
      onCenterPlace: focusPlaceOnMap,
      onPlaceholderAction: (actionLabel, place) => {
        showNotice(`${actionLabel} for "${place.name}" — ready to connect next.`);
      },
    });
  }, [focusPlaceOnMap, selectedPlace, showNotice]);

  const topBarOffset = insets.top + (isWideLayout ? Spacing.lg : Spacing.md);
  const sidebarTopOffset = topBarOffset + 52 + Spacing.md;
  const controlsOffset = isWideLayout
    ? Math.max(insets.bottom, Spacing.lg) + 34
    : topBarOffset + 52 + Spacing.sm;
  const trayBottomOffset = Math.max(insets.bottom, Spacing.md);
  const aboveTrayOffset = trayBottomOffset + NAVIGATION_TRAY_HEIGHT + 10;
  const showBottomDeck = isWideLayout || !selectedPlace;

  const handleSelectNavTab = useCallback((tab: NavTabId) => {
    setActiveNavTab((current) => (current === tab && tab !== 'explore' ? 'explore' : tab));
  }, []);

  const locationStatusText =
    permissionStatus === 'granted'
      ? 'Enabled · Live position active'
      : permissionStatus === 'denied'
        ? 'Blocked · Tap to retry'
        : 'Tap to center on your location';

  return (
    <View style={styles.screen}>
      <MapCanvas
        ref={mapRef}
        styleUrl={MAP_STYLES[mapStyleId].styleUrl}
        initialCenter={DEFAULT_MAP_CENTER}
        initialZoom={DEFAULT_MAP_ZOOM}
        markers={markers}
        selectedMarkerId={
          selectedEvent ? `event:${selectedEvent.id}` : selectedPlace?.id ?? null
        }
        userLocation={userLocation}
        showUserLocation={permissionStatus === 'granted' || Boolean(userLocation)}
        onViewportChange={setViewport}
        onMapPress={handleMapPress}
        onMapLongPress={handleDropPin}
        onMarkerPress={handleMarkerPress}
      />

      {/* Editorial Discovery Command Bar */}
      <View
        pointerEvents="box-none"
        style={[
          styles.topOverlay,
          isWideLayout ? styles.topOverlayWide : styles.topOverlayCompact,
          { top: topBarOffset },
        ]}
      >
        <SearchBar
          query={query}
          onChangeQuery={setQuery}
          isFocused={isSearchFocused}
          onFocusChange={setIsSearchFocused}
          results={results}
          hasSearched={hasSearched}
          recentSearches={recentSearches}
          isSearching={isSearching}
          error={searchError}
          referenceLocation={searchProximity}
          isWideLayout={isWideLayout}
          onSelectPlace={handleSelectPlaceFromList}
          onSelectPrompt={handleSelectPrompt}
          onSubmitSearch={handleSubmitSearch}
          onClear={handleClearSearch}
          onRemoveRecent={deleteRecentPlace}
          onClearAllRecents={clearAllRecents}
        />
      </View>

      {/* Unified Frosted Glass Map Dock (Top-Right on compact mobile, Bottom-Right on wide desktop) */}
      <MapControls
        position={isWideLayout ? 'bottom-right' : 'top-right'}
        offset={controlsOffset}
        isLocating={isLocating}
        hasUserLocation={Boolean(userLocation)}
        showCompassReset={Math.abs(viewport.bearing) > 2 || viewport.pitch > 2}
        showOverviewButton={plottedPlaces.length > 1}
        onOpenLayers={() => setIsStyleSheetOpen(true)}
        onShowAllPins={() => fitAllPlaces(plottedPlaces)}
        onLocateMe={handleLocateMe}
        onResetNorth={() => mapRef.current?.resetNorth()}
        onZoomIn={() => mapRef.current?.zoomBy(1)}
        onZoomOut={() => mapRef.current?.zoomBy(-1)}
      />

      {/* Subtle Status Pill */}
      {notice || (isLocating && !userLocation && plottedPlaces.length === 0) ? (
        <View
          pointerEvents="none"
          style={[
            styles.noticeContainer,
            isWideLayout && selectedPlace && { left: SIDEBAR_WIDTH + Spacing.xxl },
            { top: topBarOffset + 64 },
          ]}
        >
          <View style={styles.noticePill}>
            <Text style={styles.noticeText}>
              {notice ?? 'Locating you...'}
            </Text>
          </View>
        </View>
      ) : null}

      {/* Editorial Venue Explorer Panel (Docked Left Below Search Bar on Wide Screens) */}
      {selectedPlace ? (
        <PlaceDetailCard
          place={selectedPlace}
          layout={isWideLayout ? 'sidebar' : 'sheet'}
          sidebarTopOffset={sidebarTopOffset}
          isResolvingAddress={isResolvingPin}
          userLocation={userLocation}
          actions={placeActions}
          bottomInset={insets.bottom}
          plottedPlaces={plottedPlaces}
          activeIndex={activeIndex}
          onSelectIndex={handleSelectPlottedIndex}
          onSelectPrevious={() => handleCyclePlace(-1)}
          onSelectNext={() => handleCyclePlace(1)}
          onClose={() => setSelectedPlace(null)}
        />
      ) : null}

      {/* Bottom-Center Upcoming Events Module (just above the Navigation Tray) */}
      {showBottomDeck && activeNavTab === 'explore' ? (
        <UpcomingEventsCard
          events={UPCOMING_EVENTS}
          selectedEvent={selectedEvent}
          isMinimized={isEventsMinimized}
          onMinimizedChange={setIsEventsMinimized}
          bottomOffset={aboveTrayOffset}
          isWideLayout={isWideLayout}
          hasLeftSidebar={Boolean(selectedPlace)}
          onSelectEvent={handleSelectEvent}
          onBackToCarousel={() => setSelectedEvent(null)}
          onFocusEventPin={handleFocusEventPin}
          onShareEvent={(event) =>
            showNotice(`Share link for "${event.title}" — ready to connect next.`)
          }
        />
      ) : null}

      {/* Settings / Chats / Profile liquid-glass panel right above the Navigation Tray */}
      {showBottomDeck && activeNavTab !== 'explore' ? (
        <TrayFeaturePanel
          activeTab={activeNavTab}
          bottomOffset={aboveTrayOffset}
          isWideLayout={isWideLayout}
          hasLeftSidebar={Boolean(selectedPlace)}
          events={UPCOMING_EVENTS}
          currentMapStyleLabel={MAP_STYLES[mapStyleId].label}
          locationPermissionLabel={locationStatusText}
          recentSearchCount={recentSearches.length}
          onClose={() => setActiveNavTab('explore')}
          onOpenMapStyle={() => setIsStyleSheetOpen(true)}
          onLocateMe={() => {
            setActiveNavTab('explore');
            void handleLocateMe();
          }}
          onClearRecents={() => {
            void clearAllRecents();
            showNotice('Recent searches cleared.');
          }}
          onOpenEventFromChat={handleSelectEvent}
        />
      ) : null}

      {/* Liquid-Glass Navigation Tray directly below the Upcoming Events card */}
      {showBottomDeck ? (
        <NavigationTray
          activeTab={activeNavTab}
          onSelectTab={handleSelectNavTab}
          bottomInset={insets.bottom}
          isWideLayout={isWideLayout}
          hasLeftSidebar={Boolean(selectedPlace)}
          unreadChatsCount={2}
        />
      ) : null}

      {/* Map Style Picker */}
      <MapStyleSheet
        visible={isStyleSheetOpen}
        selectedStyleId={mapStyleId}
        onSelectStyle={handleChangeStyle}
        onClose={() => setIsStyleSheetOpen(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    position: 'relative',
    width: '100%',
    height: '100%',
    overflow: 'hidden',
    backgroundColor: '#EFEDE8',
  },
  topOverlay: {
    position: 'absolute',
    left: Spacing.lg,
    right: Spacing.lg,
    zIndex: 25,
  },
  topOverlayWide: {
    alignItems: 'flex-start',
  },
  topOverlayCompact: {
    alignItems: 'center',
  },
  noticeContainer: {
    position: 'absolute',
    left: Spacing.lg,
    right: Spacing.lg,
    alignItems: 'center',
    zIndex: 30,
  },
  noticePill: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: 9,
    borderRadius: Radii.pill,
    ...Glass.dark,
  },
  noticeText: {
    color: Palette.textOnPrimary,
    fontSize: 12.5,
    fontWeight: '500',
    textAlign: 'center',
  },
});

# Map Explorer (`mobile/`)

A Google Maps–style React Native + Expo + TypeScript base application built on a **100% free, open-source** mapping and search stack — zero API keys and zero billing accounts required.

## Tech Stack

- **Framework:** Expo (SDK 58) + Expo Router + TypeScript (strict mode)
- **Native Map (Android & iOS):** `@maplibre/maplibre-react-native` (v11, New Architecture)
- **Web Map:** `maplibre-gl` (identical vector map engine on web)
- **Map Tiles / Styles:** [OpenFreeMap](https://openfreemap.org) (`liberty`, `bright`, `positron`, `dark`) — free OpenStreetMap vector tiles, no API key
- **Place Search & Reverse Geocoding:** [Photon (OpenStreetMap)](https://photon.komoot.io) behind a swappable `PlaceSearchProvider` interface
- **Location & Persistence:** `expo-location` and `@react-native-async-storage/async-storage`

## Folder Structure

```text
mobile/src/
├── app/                      # Thin Expo Router screens (_layout.tsx, index.tsx)
├── config/                   # Map styles, default camera region, quick categories
├── features/
│   ├── location/             # Cross-platform GPS hook (useUserLocation)
│   ├── map/                  # MapCanvas (native + web), controls, style switcher, feature registry
│   ├── places/               # PlaceDetailCard bottom sheet with extensible action slots
│   └── search/               # Floating SearchBar, CategoryChips, debounced usePlaceSearch hook
├── hooks/                    # Shared utility hooks (useDebounce)
├── services/
│   ├── search/               # PlaceSearchProvider interface + PhotonSearchProvider implementation
│   └── storage/              # Persisted recent searches & map style preference
├── theme/                    # Design tokens (Palette, Spacing, Radii, Elevation)
└── types/                    # Domain TypeScript types (map.ts, place.ts)
```

## Running the App

### 1. Web (runs immediately — no native build needed)

```bash
cd mobile
npm run web
```

### 2. Android Emulator / Device (Expo Development Build)

Because `@maplibre/maplibre-react-native` uses native GPU rendering, run it as an **Expo Development Build** (not Expo Go):

1. Ensure `ANDROID_HOME` (`C:\Users\sappa\AppData\Local\Android\Sdk`) and `JAVA_HOME` (JDK 17 or 21, e.g. `C:\Program Files\Android\Android Studio\jbr`) are set, with `%ANDROID_HOME%\platform-tools` and `%ANDROID_HOME%\emulator` on `PATH`.
2. Start an Android emulator (e.g., `Pixel_9_Pro` or `Medium_Phone`) or connect a USB device.
3. Build and launch:

```bash
cd mobile
npx expo run:android
```

## Extending With Future Features

- **Add new place actions** (Directions, Saved Places, Check-ins, Reviews, etc.): register them in `src/features/map/MapFeatureRegistry.ts`.
- **Add custom map layers / overlays** (routes, heatmaps, geofences, live markers): pass additional `MapMarkerItem`s or extend `MapCanvas.tsx` & `MapCanvas.web.tsx` via `MapCanvas.types.ts`.
- **Swap search provider** (e.g., your own backend, Google Places, Pelias, or Mapbox): implement `PlaceSearchProvider` in `src/services/search/` and update `placeSearchService` in `src/services/search/index.ts`.
- **Add a backend later:** place it beside `mobile/` in the repository root (e.g., `backend/`).

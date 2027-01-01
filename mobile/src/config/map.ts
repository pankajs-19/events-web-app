import type { Coordinates, MapStyleId, MapStyleOption } from '@/types/map';
import type { QuickCategory } from '@/types/place';

/**
 * Default initial map view framed directly over the upcoming event pins area.
 */
export const DEFAULT_MAP_CENTER: Coordinates = {
  latitude: 13.005,
  longitude: 80.25,
};

export const DEFAULT_MAP_ZOOM = 11.8;
export const FOCUSED_PLACE_ZOOM = 15.5;
export const USER_LOCATION_ZOOM = 14.5;

/**
 * 100% free, open-source vector map styles hosted by OpenFreeMap (OpenStreetMap data).
 * Positron is the default canvas so venue pills and photography stand out cleanly.
 */
export const MAP_STYLES: Record<MapStyleId, MapStyleOption> = {
  positron: {
    id: 'positron',
    label: 'Minimal',
    description: 'Serene light architectural canvas for clear discovery',
    styleUrl: 'https://tiles.openfreemap.org/styles/positron',
    previewColor: '#F3F2EE',
    accentColor: '#111113',
  },
  liberty: {
    id: 'liberty',
    label: 'Detailed',
    description: 'Full street detail with 3D buildings and landmarks',
    styleUrl: 'https://tiles.openfreemap.org/styles/liberty',
    previewColor: '#E8EFE6',
    accentColor: '#1D6F42',
  },
  bright: {
    id: 'bright',
    label: 'Bright',
    description: 'Crisp high-contrast roads and parks',
    styleUrl: 'https://tiles.openfreemap.org/styles/bright',
    previewColor: '#F7F5EE',
    accentColor: '#C87D28',
  },
  dark: {
    id: 'dark',
    label: 'Nocturne',
    description: 'Deep slate night mode for low-glare browsing',
    styleUrl: 'https://tiles.openfreemap.org/styles/dark',
    previewColor: '#1C1E24',
    accentColor: '#E4E4E7',
  },
};

export const MAP_STYLE_LIST: MapStyleOption[] = [
  MAP_STYLES.positron,
  MAP_STYLES.liberty,
  MAP_STYLES.bright,
  MAP_STYLES.dark,
];

export const DEFAULT_MAP_STYLE_ID: MapStyleId = 'positron';

/**
 * Editorial discovery prompts shown inside the search panel (replaces Google-style top chips).
 */
export const DISCOVERY_PROMPTS: QuickCategory[] = [
  { id: 'chill-cafes', label: 'Chill cafes in Chennai', query: 'chill cafes in chennai', icon: 'cafe-outline', tintColor: '#111113' },
  { id: 'work-wifi', label: 'Work-friendly with Wi-Fi', query: 'cafes with free wifi', icon: 'wifi-outline', tintColor: '#111113' },
  { id: 'cosy-spots', label: 'Cosy evening hangouts', query: 'cosy evening cafes', icon: 'sparkles-outline', tintColor: '#111113' },
  { id: 'budget-bites', label: 'Budget-friendly tea & bites', query: 'budget friendly cafes', icon: 'pricetag-outline', tintColor: '#111113' },
];

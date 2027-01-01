export interface Coordinates {
  latitude: number;
  longitude: number;
}

/** [west, south, east, north] geographic bounding box */
export type BoundingBox = [number, number, number, number];

export type MapStyleId = 'liberty' | 'bright' | 'positron' | 'dark';

export interface MapStyleOption {
  id: MapStyleId;
  label: string;
  description: string;
  styleUrl: string;
  previewColor: string;
  accentColor: string;
}

export interface MapEdgePadding {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export interface MapCameraTarget {
  center: Coordinates;
  zoom?: number;
  pitch?: number;
  bearing?: number;
  durationMs?: number;
  padding?: MapEdgePadding;
}

export interface MapViewport {
  center: Coordinates;
  zoom: number;
  bearing: number;
  pitch: number;
}

export type MapMarkerVariant = 'selected' | 'result' | 'event' | 'custom';

export interface MapMarkerItem {
  id: string;
  coordinates: Coordinates;
  title?: string;
  subtitle?: string;
  /** Short rank label rendered inside the floating badge (e.g., "01", "02") */
  label?: string;
  /** Optional rating displayed on spatial pill markers */
  rating?: number;
  /** Optional circular photo thumbnail (used for event icon pins) */
  imageUrl?: string;
  /** Optional italic top line beside circular icon pin (e.g., group name) */
  eyebrow?: string;
  /** Optional italic bottom line beside circular icon pin (e.g., date/time) */
  caption?: string;
  /** Optional hover tooltip text shown on desktop web (e.g., "Arjun invited you to join") */
  hoverText?: string;
  variant: MapMarkerVariant;
  color?: string;
}

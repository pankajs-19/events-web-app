import type {
  BoundingBox,
  Coordinates,
  MapCameraTarget,
  MapEdgePadding,
  MapMarkerItem,
  MapViewport,
} from '@/types/map';

export type FitBoundsPadding = MapEdgePadding;

export interface MapCanvasHandle {
  flyTo: (target: MapCameraTarget) => void;
  fitBounds: (bounds: BoundingBox, padding?: number | FitBoundsPadding) => void;
  zoomBy: (delta: number) => void;
  resetNorth: () => void;
}

export interface MapCanvasProps {
  styleUrl: string;
  initialCenter: Coordinates;
  initialZoom: number;
  markers: MapMarkerItem[];
  selectedMarkerId?: string | null;
  userLocation?: Coordinates | null;
  showUserLocation?: boolean;
  onViewportChange?: (viewport: MapViewport) => void;
  onMapPress?: (coordinates: Coordinates) => void;
  onMapLongPress?: (coordinates: Coordinates) => void;
  onMarkerPress?: (markerId: string) => void;
}

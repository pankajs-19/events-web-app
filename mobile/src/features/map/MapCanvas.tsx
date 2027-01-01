import { Ionicons } from '@expo/vector-icons';
import {
  Camera,
  Map,
  Marker,
  UserLocation,
  type CameraRef,
  type MapRef,
  type PressEvent,
  type ViewStateChangeEvent,
} from '@maplibre/maplibre-react-native';
import {
  forwardRef,
  useCallback,
  useImperativeHandle,
  useRef,
} from 'react';
import { Image, type NativeSyntheticEvent, StyleSheet, Text, View } from 'react-native';

import { Elevation, Palette, Radii } from '@/theme/tokens';
import type { BoundingBox, MapCameraTarget } from '@/types/map';
import type {
  FitBoundsPadding,
  MapCanvasHandle,
  MapCanvasProps,
} from './MapCanvas.types';

export const MapCanvas = forwardRef<MapCanvasHandle, MapCanvasProps>(function MapCanvas(
  {
    styleUrl,
    initialCenter,
    initialZoom,
    markers,
    selectedMarkerId,
    userLocation,
    showUserLocation = false,
    onViewportChange,
    onMapPress,
    onMapLongPress,
    onMarkerPress,
  },
  ref
) {
  const mapRef = useRef<MapRef>(null);
  const cameraRef = useRef<CameraRef>(null);
  const currentZoomRef = useRef<number>(initialZoom);

  useImperativeHandle(
    ref,
    () => ({
      flyTo: (target: MapCameraTarget) => {
        const padding = target.padding ?? { top: 0, right: 0, bottom: 0, left: 0 };
        cameraRef.current?.flyTo({
          center: [target.center.longitude, target.center.latitude],
          zoom: target.zoom ?? currentZoomRef.current,
          bearing: target.bearing ?? 0,
          pitch: target.pitch ?? 0,
          padding,
          duration: target.durationMs ?? 750,
        });
      },
      fitBounds: (bounds: BoundingBox, padding: number | FitBoundsPadding = 64) => {
        const resolved =
          typeof padding === 'number'
            ? {
                top: padding + 72,
                right: padding,
                bottom: padding + 140,
                left: padding,
              }
            : padding;
        cameraRef.current?.fitBounds(bounds, {
          padding: resolved,
          duration: 750,
        });
      },
      zoomBy: (delta: number) => {
        const nextZoom = Math.min(20, Math.max(1, currentZoomRef.current + delta));
        currentZoomRef.current = nextZoom;
        cameraRef.current?.zoomTo(nextZoom, { duration: 250 });
      },
      resetNorth: () => {
        void mapRef.current?.getCenter().then((center) => {
          cameraRef.current?.easeTo({
            center,
            bearing: 0,
            pitch: 0,
            duration: 350,
          });
        });
      },
    }),
    []
  );

  const handleRegionDidChange = useCallback(
    (event: NativeSyntheticEvent<ViewStateChangeEvent>) => {
      const { center, zoom, bearing, pitch } = event.nativeEvent;
      currentZoomRef.current = zoom;
      onViewportChange?.({
        center: { latitude: center[1], longitude: center[0] },
        zoom,
        bearing,
        pitch,
      });
    },
    [onViewportChange]
  );

  const handleMapPress = useCallback(
    (event: NativeSyntheticEvent<PressEvent>) => {
      const [longitude, latitude] = event.nativeEvent.lngLat;
      onMapPress?.({ latitude, longitude });
    },
    [onMapPress]
  );

  const handleMapLongPress = useCallback(
    (event: NativeSyntheticEvent<PressEvent>) => {
      const [longitude, latitude] = event.nativeEvent.lngLat;
      onMapLongPress?.({ latitude, longitude });
    },
    [onMapLongPress]
  );

  return (
    <Map
      ref={mapRef}
      style={styles.map}
      mapStyle={styleUrl}
      compass={false}
      logo={false}
      attributionPosition={{ bottom: 10, left: 10 }}
      onRegionDidChange={handleRegionDidChange}
      onPress={handleMapPress}
      onLongPress={handleMapLongPress}
    >
      <Camera
        ref={cameraRef}
        initialViewState={{
          center: [initialCenter.longitude, initialCenter.latitude],
          zoom: initialZoom,
        }}
        minZoom={1}
        maxZoom={20}
      />

      {showUserLocation ? <UserLocation animated accuracy heading /> : null}

      {showUserLocation && userLocation ? (
        <Marker
          id="user-location-callout"
          lngLat={[userLocation.longitude, userLocation.latitude]}
          anchor="bottom"
          offset={[0, -14]}
        >
          <View pointerEvents="none" style={styles.userBadgeWrapper}>
            <View style={styles.userBadge}>
              <Text style={styles.userBadgeText}>YOU</Text>
            </View>
          </View>
        </Marker>
      ) : null}

      {markers.map((marker) => {
        const isEvent = marker.variant === 'event';
        const isSelected = marker.id === selectedMarkerId || marker.variant === 'selected';

        if (isEvent) {
          return (
            <Marker
              key={marker.id}
              id={marker.id}
              lngLat={[marker.coordinates.longitude, marker.coordinates.latitude]}
              anchor="left"
              offset={[-21, 0]}
              onPress={() => onMarkerPress?.(marker.id)}
            >
              <View style={styles.eventPinRow}>
                <View style={styles.eventAvatarWrap}>
                  <View
                    style={[
                      styles.eventAvatarCircle,
                      isSelected && styles.eventAvatarCircleSelected,
                    ]}
                  >
                    {marker.imageUrl ? (
                      <Image
                        source={{ uri: marker.imageUrl }}
                        style={styles.eventAvatarImg}
                        resizeMode="cover"
                      />
                    ) : null}
                  </View>
                  <View
                    style={[
                      styles.eventCornerBadge,
                      isSelected && styles.eventCornerBadgeSelected,
                    ]}
                  >
                    <Ionicons name="calendar" size={9} color="#FFFFFF" />
                  </View>
                </View>

                <View style={styles.eventLabelCol}>
                  {marker.eyebrow ? (
                    <Text style={styles.eventEyebrow} numberOfLines={1}>
                      {marker.eyebrow}
                    </Text>
                  ) : null}
                  {marker.title ? (
                    <Text style={styles.eventTitle} numberOfLines={1}>
                      {marker.title}
                    </Text>
                  ) : null}
                  {marker.caption ? (
                    <Text style={styles.eventCaption} numberOfLines={1}>
                      {marker.caption}
                    </Text>
                  ) : null}
                </View>
              </View>
            </Marker>
          );
        }

        return (
          <Marker
            key={marker.id}
            id={marker.id}
            lngLat={[marker.coordinates.longitude, marker.coordinates.latitude]}
            anchor="bottom"
            onPress={() => onMarkerPress?.(marker.id)}
          >
            <View style={styles.markerWrapper}>
              <View style={[styles.pill, isSelected && styles.pillSelected]}>
                {marker.label ? (
                  <View style={[styles.rankTag, isSelected && styles.rankTagSelected]}>
                    <Text style={[styles.rankText, isSelected && styles.rankTextSelected]}>
                      {marker.label}
                    </Text>
                  </View>
                ) : null}

                {isSelected && marker.title ? (
                  <Text style={styles.pillTitleSelected} numberOfLines={1}>
                    {marker.title}
                  </Text>
                ) : null}

                {typeof marker.rating === 'number' ? (
                  <Text style={[styles.pillRating, isSelected && styles.pillRatingSelected]}>
                    ★ {marker.rating.toFixed(1)}
                  </Text>
                ) : null}
              </View>
              <View style={[styles.stem, isSelected && styles.stemSelected]} />
              <View style={[styles.anchorDot, isSelected && styles.anchorDotSelected]} />
            </View>
          </Marker>
        );
      })}
    </Map>
  );
});

const styles = StyleSheet.create({
  map: {
    flex: 1,
  },
  markerWrapper: {
    alignItems: 'center',
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: Radii.pill,
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.borderStrong,
    ...Elevation.card,
  },
  pillSelected: {
    backgroundColor: Palette.obsidian,
    borderColor: Palette.surface,
    paddingHorizontal: 11,
    paddingVertical: 6,
    ...Elevation.floating,
  },
  pillEvent: {
    backgroundColor: Palette.accentWarm,
  },
  rankTag: {
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: Radii.pill,
    backgroundColor: Palette.surfaceMuted,
  },
  rankTagSelected: {
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
  },
  rankText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: Palette.textPrimary,
  },
  rankTextSelected: {
    color: Palette.textOnPrimary,
  },
  pillTitleSelected: {
    fontSize: 12,
    fontWeight: '600',
    color: Palette.textOnPrimary,
    maxWidth: 140,
  },
  pillRating: {
    fontSize: 11,
    fontWeight: '600',
    color: Palette.textSecondary,
  },
  pillRatingSelected: {
    color: '#F5C469',
  },
  stem: {
    width: 1.5,
    height: 6,
    backgroundColor: 'rgba(17, 17, 19, 0.35)',
  },
  stemSelected: {
    height: 8,
    backgroundColor: Palette.obsidian,
  },
  stemEvent: {
    backgroundColor: Palette.accentWarm,
  },
  anchorDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Palette.obsidian,
    borderWidth: 1.5,
    borderColor: Palette.surface,
  },
  anchorDotSelected: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  anchorDotEvent: {
    backgroundColor: Palette.accentWarm,
  },
  userBadgeWrapper: {
    alignItems: 'center',
  },
  userBadge: {
    backgroundColor: Palette.obsidian,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radii.pill,
    ...Elevation.card,
  },
  userBadgeText: {
    color: Palette.textOnPrimary,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  eventPinRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  eventAvatarWrap: {
    position: 'relative',
    width: 42,
    height: 42,
  },
  eventAvatarCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    overflow: 'hidden',
    borderWidth: 2.5,
    borderColor: Palette.surface,
    backgroundColor: Palette.obsidianSoft,
    ...Elevation.floating,
  },
  eventAvatarCircleSelected: {
    borderColor: Palette.accentWarm,
    borderWidth: 3,
  },
  eventAvatarImg: {
    width: '100%',
    height: '100%',
  },
  eventCornerBadge: {
    position: 'absolute',
    top: -2,
    right: -2,
    width: 17,
    height: 17,
    borderRadius: 9,
    backgroundColor: Palette.accentWarm,
    borderWidth: 1.5,
    borderColor: Palette.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  eventCornerBadgeSelected: {
    backgroundColor: Palette.obsidian,
  },
  eventLabelCol: {
    maxWidth: 150,
    backgroundColor: 'rgba(255, 255, 255, 0.86)',
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: Radii.xs,
  },
  eventEyebrow: {
    fontSize: 10,
    fontStyle: 'italic',
    color: Palette.textSecondary,
  },
  eventTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: Palette.obsidian,
  },
  eventCaption: {
    fontSize: 10,
    fontStyle: 'italic',
    color: Palette.textMuted,
  },
});

import { Ionicons } from '@expo/vector-icons';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { Glass, Palette, Radii, Spacing } from '@/theme/tokens';

export interface MapControlsProps {
  /** Place at top-right on wide screens so the bottom center stays free for Upcoming Events */
  position?: 'top-right' | 'bottom-right';
  offset: number;
  isLocating: boolean;
  hasUserLocation: boolean;
  showCompassReset: boolean;
  showOverviewButton: boolean;
  onOpenLayers: () => void;
  onShowAllPins: () => void;
  onLocateMe: () => void;
  onResetNorth: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
}

/**
 * Unified frosted-glass floating map dock (distinct from Google Maps' stacked side squares).
 */
export function MapControls({
  position = 'top-right',
  offset,
  isLocating,
  hasUserLocation,
  showCompassReset,
  showOverviewButton,
  onOpenLayers,
  onShowAllPins,
  onLocateMe,
  onResetNorth,
  onZoomIn,
  onZoomOut,
}: MapControlsProps) {
  const anchorStyle = position === 'top-right' ? { top: offset } : { bottom: offset };

  return (
    <View pointerEvents="box-none" style={[styles.dockWrapper, anchorStyle]}>
      <View style={styles.dock}>
        {showOverviewButton ? (
          <>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Fit all pins on map"
              onPress={onShowAllPins}
              style={({ pressed }) => [styles.dockTextBtn, pressed && styles.pressed]}
            >
              <Ionicons name="scan-outline" size={16} color={Palette.textPrimary} />
              <Text style={styles.dockLabel}>All pins</Text>
            </Pressable>
            <View style={styles.divider} />
          </>
        ) : null}

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Change map style"
          onPress={onOpenLayers}
          style={({ pressed }) => [styles.dockIconBtn, pressed && styles.pressed]}
        >
          <Ionicons name="layers-outline" size={18} color={Palette.textPrimary} />
        </Pressable>

        {showCompassReset ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Reset map orientation to north"
            onPress={onResetNorth}
            style={({ pressed }) => [styles.dockIconBtn, pressed && styles.pressed]}
          >
            <Ionicons name="compass-outline" size={18} color={Palette.danger} />
          </Pressable>
        ) : null}

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Center on my location"
          onPress={onLocateMe}
          disabled={isLocating}
          style={({ pressed }) => [styles.dockIconBtn, pressed && styles.pressed]}
        >
          {isLocating ? (
            <ActivityIndicator size="small" color={Palette.obsidian} />
          ) : (
            <Ionicons
              name="locate"
              size={18}
              color={hasUserLocation ? Palette.accent : Palette.textPrimary}
            />
          )}
        </Pressable>

        {Platform.OS === 'web' ? (
          <>
            <View style={styles.divider} />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Zoom out"
              onPress={onZoomOut}
              style={({ pressed }) => [styles.dockIconBtn, pressed && styles.pressed]}
            >
              <Ionicons name="remove" size={18} color={Palette.textPrimary} />
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Zoom in"
              onPress={onZoomIn}
              style={({ pressed }) => [styles.dockIconBtn, pressed && styles.pressed]}
            >
              <Ionicons name="add" size={18} color={Palette.textPrimary} />
            </Pressable>
          </>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  dockWrapper: {
    position: 'absolute',
    right: Spacing.lg,
    zIndex: 18,
  },
  dock: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: Radii.pill,
    paddingHorizontal: 5,
    paddingVertical: 5,
    gap: 2,
    ...Glass.bar,
  },
  dockIconBtn: {
    width: 36,
    height: 36,
    borderRadius: Radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dockTextBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 36,
    paddingHorizontal: 12,
    borderRadius: Radii.pill,
  },
  dockLabel: {
    fontSize: 12.5,
    fontWeight: '600',
    color: Palette.textPrimary,
  },
  divider: {
    width: 1,
    height: 18,
    backgroundColor: Palette.divider,
    marginHorizontal: 3,
  },
  pressed: {
    backgroundColor: Palette.surfaceMuted,
  },
});

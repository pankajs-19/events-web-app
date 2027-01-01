import { Ionicons } from '@expo/vector-icons';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { MAP_STYLE_LIST } from '@/config/map';
import { Glass, Palette, Radii, Spacing } from '@/theme/tokens';
import type { MapStyleId } from '@/types/map';

export interface MapStyleSheetProps {
  visible: boolean;
  selectedStyleId: MapStyleId;
  onSelectStyle: (styleId: MapStyleId) => void;
  onClose: () => void;
}

export function MapStyleSheet({
  visible,
  selectedStyleId,
  onSelectStyle,
  onClose,
}: MapStyleSheetProps) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close map type selector"
          style={styles.backdropDismiss}
          onPress={onClose}
        />
        <View style={styles.sheet}>
          <View style={styles.header}>
            <Text style={styles.title}>Map type</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close map type selector"
              onPress={onClose}
              style={styles.closeButton}
            >
              <Ionicons name="close" size={22} color={Palette.textSecondary} />
            </Pressable>
          </View>

          <View style={styles.grid}>
            {MAP_STYLE_LIST.map((option) => {
              const isActive = option.id === selectedStyleId;
              return (
                <Pressable
                  key={option.id}
                  onPress={() => {
                    onSelectStyle(option.id);
                    onClose();
                  }}
                  style={({ pressed }) => [
                    styles.tile,
                    isActive && styles.tileActive,
                    pressed && styles.tilePressed,
                  ]}
                >
                  <View
                    style={[
                      styles.previewSwatch,
                      { backgroundColor: option.previewColor },
                      isActive && { borderColor: Palette.primary, borderWidth: 2 },
                    ]}
                  >
                    <Ionicons
                      name={option.id === 'dark' ? 'moon' : 'map'}
                      size={22}
                      color={option.accentColor}
                    />
                  </View>
                  <Text style={[styles.tileLabel, isActive && styles.tileLabelActive]}>
                    {option.label}
                  </Text>
                  <Text style={styles.tileDesc} numberOfLines={2}>
                    {option.description}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Text style={styles.footnote}>
            Powered by OpenFreeMap &amp; OpenStreetMap vector tiles
          </Text>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: Palette.overlayBackdrop,
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  backdropDismiss: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  sheet: {
    width: '100%',
    maxWidth: 520,
    borderTopLeftRadius: Radii.xl,
    borderTopRightRadius: Radii.xl,
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.xxl,
    ...Glass.panel,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.lg,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: Palette.textPrimary,
  },
  closeButton: {
    width: 34,
    height: 34,
    borderRadius: Radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Palette.surfaceMuted,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.md,
  },
  tile: {
    width: '47%',
    flexGrow: 1,
    padding: Spacing.md,
    borderRadius: Radii.md,
    alignItems: 'flex-start',
    ...Glass.card,
  },
  tileActive: {
    borderColor: Palette.obsidian,
    backgroundColor: 'rgba(255, 255, 255, 0.78)',
  },
  tilePressed: {
    opacity: 0.85,
  },
  previewSwatch: {
    width: 44,
    height: 44,
    borderRadius: Radii.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.sm,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  tileLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: Palette.textPrimary,
  },
  tileLabelActive: {
    color: Palette.primaryDark,
  },
  tileDesc: {
    fontSize: 12,
    color: Palette.textSecondary,
    marginTop: 2,
    lineHeight: 16,
  },
  footnote: {
    fontSize: 11,
    color: Palette.textMuted,
    textAlign: 'center',
    marginTop: Spacing.lg,
  },
});

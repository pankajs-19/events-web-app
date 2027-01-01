import type { Ionicons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import { Linking } from 'react-native';

import type { PlaceResult } from '@/types/place';

export type IconName = ComponentProps<typeof Ionicons>['name'];

/**
 * Extension point for actions displayed inside the PlaceDetailCard.
 * Register new domain features here (e.g., in-app Routing, Save, Share, Check-in,
 * Custom Overlay) without modifying the core map screen.
 */
export interface PlaceActionExtension {
  id: string;
  label: string;
  icon: IconName;
  emphasis?: 'primary' | 'secondary';
  onPress: (place: PlaceResult) => void;
}

/**
 * Extension point for future map feature modules (e.g., live overlays,
 * custom GeoJSON layers, route polylines, geofences, or custom toolbars).
 */
export interface MapFeatureModule {
  id: string;
  title: string;
  description: string;
  enabledByDefault?: boolean;
}

/**
 * Self-contained in-app action buttons wired into PlaceDetailCard.
 */
export function createPlaceActionsForPlace(
  place: PlaceResult,
  handlers: {
    onCenterPlace: (place: PlaceResult) => void;
    onPlaceholderAction: (actionLabel: string, place: PlaceResult) => void;
  }
): PlaceActionExtension[] {
  const actions: PlaceActionExtension[] = [
    {
      id: 'focus',
      label: 'Focus on map',
      icon: 'locate-outline',
      emphasis: 'primary',
      onPress: (target) => handlers.onCenterPlace(target),
    },
  ];

  if (place.phone) {
    actions.push({
      id: 'call',
      label: 'Call',
      icon: 'call-outline',
      emphasis: 'secondary',
      onPress: (target) => {
        if (target.phone) {
          const digits = target.phone.replace(/[^\d+]/g, '');
          void Linking.openURL(`tel:${digits}`);
        }
      },
    });
  }

  actions.push({
    id: 'save',
    label: 'Save',
    icon: 'bookmark-outline',
    emphasis: 'secondary',
    onPress: (target) => handlers.onPlaceholderAction('Saved Places', target),
  });

  return actions;
}

import { Ionicons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Glass, Palette, Radii, SIDEBAR_WIDTH, Spacing } from '@/theme/tokens';

export type NavTabId = 'explore' | 'settings' | 'chats' | 'profile';

type IoniconName = ComponentProps<typeof Ionicons>['name'];

interface NavItem {
  id: NavTabId;
  label: string;
  icon: IoniconName;
  activeIcon: IoniconName;
}

const NAV_ITEMS: NavItem[] = [
  {
    id: 'explore',
    label: 'Explore',
    icon: 'home-outline',
    activeIcon: 'home',
  },
  {
    id: 'settings',
    label: 'Settings',
    icon: 'menu-outline',
    activeIcon: 'menu',
  },
  {
    id: 'chats',
    label: 'Chats',
    icon: 'chatbubble-ellipses-outline',
    activeIcon: 'chatbubble-ellipses',
  },
  {
    id: 'profile',
    label: 'Profile',
    icon: 'person-outline',
    activeIcon: 'person',
  },
];

export const NAVIGATION_TRAY_HEIGHT = 60;

export interface NavigationTrayProps {
  activeTab: NavTabId;
  onSelectTab: (tab: NavTabId) => void;
  bottomInset: number;
  isWideLayout: boolean;
  hasLeftSidebar: boolean;
  unreadChatsCount?: number;
}

/**
 * Floating liquid-glass capsule tray positioned directly below the Upcoming Events card.
 * Features circular glass buttons for Home/Explore, Settings (hamburger), Chats (messages), and Profile.
 */
export function NavigationTray({
  activeTab,
  onSelectTab,
  bottomInset,
  isWideLayout,
  hasLeftSidebar,
  unreadChatsCount = 0,
}: NavigationTrayProps) {
  return (
    <View
      pointerEvents="box-none"
      style={[
        styles.outerContainer,
        {
          bottom: Math.max(bottomInset, Spacing.md),
          left: isWideLayout && hasLeftSidebar ? SIDEBAR_WIDTH + Spacing.xxl : Spacing.lg,
          right: Spacing.lg,
        },
      ]}
    >
      <View style={styles.capsule}>
        {NAV_ITEMS.map((item) => {
          const isActive = item.id === activeTab;
          const showDot = item.id === 'chats' && unreadChatsCount > 0 && !isActive;

          return (
            <Pressable
              key={item.id}
              accessibilityRole="button"
              accessibilityState={{ selected: isActive }}
              accessibilityLabel={item.label}
              onPress={() => onSelectTab(item.id)}
              style={({ pressed }) => [
                styles.circleBtn,
                isActive ? styles.circleBtnActive : styles.circleBtnInactive,
                pressed && styles.circleBtnPressed,
              ]}
            >
              <Ionicons
                name={isActive ? item.activeIcon : item.icon}
                size={21}
                color={isActive ? Palette.textOnPrimary : Palette.textPrimary}
              />
              {showDot ? <View style={styles.unreadDot} /> : null}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outerContainer: {
    position: 'absolute',
    alignItems: 'center',
    zIndex: 22,
  },
  capsule: {
    flexDirection: 'row',
    alignItems: 'center',
    height: NAVIGATION_TRAY_HEIGHT,
    paddingHorizontal: 6,
    gap: 8,
    borderRadius: Radii.pill,
    ...Glass.bar,
  },
  circleBtn: {
    width: 48,
    height: 48,
    borderRadius: Radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  circleBtnActive: {
    backgroundColor: Palette.obsidian,
  },
  circleBtnInactive: {
    ...Glass.card,
  },
  circleBtnPressed: {
    opacity: 0.84,
    transform: [{ scale: 0.96 }],
  },
  unreadDot: {
    position: 'absolute',
    top: 11,
    right: 11,
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: Palette.accentWarm,
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
});

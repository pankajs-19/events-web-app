import { Ionicons } from '@expo/vector-icons';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Glass, Palette, Radii, SIDEBAR_WIDTH, Spacing } from '@/theme/tokens';
import type { UpcomingEvent } from '@/types/event';
import type { NavTabId } from './NavigationTray';

export interface TrayFeaturePanelProps {
  activeTab: Exclude<NavTabId, 'explore'>;
  bottomOffset: number;
  isWideLayout: boolean;
  hasLeftSidebar: boolean;
  events: UpcomingEvent[];
  currentMapStyleLabel: string;
  locationPermissionLabel: string;
  recentSearchCount: number;
  onClose: () => void;
  onOpenMapStyle: () => void;
  onLocateMe: () => void;
  onClearRecents: () => void;
  onOpenEventFromChat: (event: UpcomingEvent) => void;
}

const CHAT_SNIPPETS: Record<string, { message: string; time: string; unread?: boolean }> = {
  'evt-we-go-outing': {
    message: 'Karthik: Leaving at 5 sharp, meet near Bessy 2nd Ave!',
    time: '2m',
    unread: true,
  },
  'evt-midnight-chai': {
    message: 'Arjun: Who all are in for late night chai & bun maska?',
    time: '18m',
    unread: true,
  },
  'evt-community-table': {
    message: 'Priya: Table for 6 is confirmed for Thursday 7 PM.',
    time: '1h',
  },
  'evt-biryani-catchup': {
    message: 'Rohit: Sunday lunch is locked, no backing out.',
    time: '3h',
  },
};

/**
 * Compact liquid-glass panel anchored right above the NavigationTray
 * for Settings (hamburger), Chats (messages), and Profile.
 */
export function TrayFeaturePanel({
  activeTab,
  bottomOffset,
  isWideLayout,
  hasLeftSidebar,
  events,
  currentMapStyleLabel,
  locationPermissionLabel,
  recentSearchCount,
  onClose,
  onOpenMapStyle,
  onLocateMe,
  onClearRecents,
  onOpenEventFromChat,
}: TrayFeaturePanelProps) {
  const titleMap: Record<Exclude<NavTabId, 'explore'>, string> = {
    settings: 'Settings',
    chats: 'Group Chats',
    profile: 'Profile',
  };

  const chatEvents = events.slice(0, 4);

  return (
    <View
      pointerEvents="box-none"
      style={[
        styles.outerContainer,
        {
          bottom: bottomOffset,
          left: isWideLayout && hasLeftSidebar ? SIDEBAR_WIDTH + Spacing.xxl : Spacing.lg,
          right: Spacing.lg,
        },
      ]}
    >
      <View style={styles.panel}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>{titleMap[activeTab]}</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close panel"
            onPress={onClose}
            style={({ pressed }) => [styles.closeBtn, pressed && styles.pressed]}
          >
            <Ionicons name="close" size={16} color={Palette.textSecondary} />
          </Pressable>
        </View>

        {activeTab === 'settings' ? (
          <View style={styles.body}>
            <Pressable
              onPress={onOpenMapStyle}
              style={({ pressed }) => [styles.settingRow, pressed && styles.pressed]}
            >
              <View style={styles.rowIcon}>
                <Ionicons name="layers-outline" size={17} color={Palette.textPrimary} />
              </View>
              <View style={styles.rowText}>
                <Text style={styles.rowTitle}>Map appearance</Text>
                <Text style={styles.rowSubtitle}>{currentMapStyleLabel} vector canvas</Text>
              </View>
              <Ionicons name="chevron-forward" size={16} color={Palette.textMuted} />
            </Pressable>

            <Pressable
              onPress={onLocateMe}
              style={({ pressed }) => [styles.settingRow, pressed && styles.pressed]}
            >
              <View style={styles.rowIcon}>
                <Ionicons name="locate-outline" size={17} color={Palette.textPrimary} />
              </View>
              <View style={styles.rowText}>
                <Text style={styles.rowTitle}>Location services</Text>
                <Text style={styles.rowSubtitle}>{locationPermissionLabel}</Text>
              </View>
              <Ionicons name="chevron-forward" size={16} color={Palette.textMuted} />
            </Pressable>

            <Pressable
              onPress={onClearRecents}
              style={({ pressed }) => [styles.settingRow, pressed && styles.pressed]}
            >
              <View style={styles.rowIcon}>
                <Ionicons name="trash-outline" size={17} color={Palette.textPrimary} />
              </View>
              <View style={styles.rowText}>
                <Text style={styles.rowTitle}>Search history</Text>
                <Text style={styles.rowSubtitle}>
                  {recentSearchCount > 0
                    ? `${recentSearchCount} saved · Tap to clear`
                    : 'No recent searches'}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={16} color={Palette.textMuted} />
            </Pressable>
          </View>
        ) : null}

        {activeTab === 'chats' ? (
          <ScrollView style={styles.chatScroll} contentContainerStyle={styles.body}>
            {chatEvents.map((event) => {
              const snippet = CHAT_SNIPPETS[event.id] ?? {
                message: `${event.creatorName} invited you to ${event.title}`,
                time: 'Today',
              };
              return (
                <Pressable
                  key={event.id}
                  onPress={() => onOpenEventFromChat(event)}
                  style={({ pressed }) => [styles.chatRow, pressed && styles.pressed]}
                >
                  <Image
                    source={{ uri: event.imageUrl }}
                    style={styles.chatAvatar}
                    resizeMode="cover"
                  />
                  <View style={styles.rowText}>
                    <View style={styles.chatTopLine}>
                      <Text style={styles.rowTitle} numberOfLines={1}>
                        {event.groupName}
                      </Text>
                      <Text style={styles.chatTime}>{snippet.time}</Text>
                    </View>
                    <Text style={styles.rowSubtitle} numberOfLines={1}>
                      {snippet.message}
                    </Text>
                  </View>
                  {snippet.unread ? <View style={styles.unreadPill} /> : null}
                </Pressable>
              );
            })}
          </ScrollView>
        ) : null}

        {activeTab === 'profile' ? (
          <View style={styles.body}>
            <View style={styles.profileCard}>
              <View style={styles.profileAvatar}>
                <Ionicons name="person" size={22} color={Palette.textOnPrimary} />
              </View>
              <View style={styles.rowText}>
                <Text style={styles.profileName}>You</Text>
                <Text style={styles.rowSubtitle}>Chennai · Explorer</Text>
              </View>
              <View style={styles.profileStatusPill}>
                <Text style={styles.profileStatusText}>Active</Text>
              </View>
            </View>

            <View style={styles.statsRow}>
              <View style={styles.statBox}>
                <Text style={styles.statValue}>{events.length}</Text>
                <Text style={styles.statLabel}>Invites</Text>
              </View>
              <View style={styles.statBox}>
                <Text style={styles.statValue}>{chatEvents.length}</Text>
                <Text style={styles.statLabel}>Groups</Text>
              </View>
              <View style={styles.statBox}>
                <Text style={styles.statValue}>{recentSearchCount}</Text>
                <Text style={styles.statLabel}>Recent</Text>
              </View>
            </View>
          </View>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outerContainer: {
    position: 'absolute',
    alignItems: 'center',
    zIndex: 20,
  },
  panel: {
    width: '100%',
    maxWidth: 440,
    borderRadius: Radii.xl,
    padding: 14,
    gap: 12,
    ...Glass.panel,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
  },
  headerTitle: {
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: -0.2,
    color: Palette.textPrimary,
  },
  closeBtn: {
    width: 28,
    height: 28,
    borderRadius: Radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    ...Glass.pill,
  },
  pressed: {
    opacity: 0.78,
  },
  body: {
    gap: 8,
  },
  chatScroll: {
    maxHeight: 240,
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: Radii.md,
    ...Glass.card,
  },
  chatRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingHorizontal: 11,
    paddingVertical: 10,
    borderRadius: Radii.md,
    ...Glass.card,
  },
  rowIcon: {
    width: 34,
    height: 34,
    borderRadius: Radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    ...Glass.pill,
  },
  chatAvatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
    backgroundColor: Palette.obsidianSoft,
  },
  rowText: {
    flex: 1,
    gap: 1,
  },
  chatTopLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  rowTitle: {
    fontSize: 13.5,
    fontWeight: '600',
    color: Palette.textPrimary,
    flexShrink: 1,
  },
  rowSubtitle: {
    fontSize: 12,
    color: Palette.textSecondary,
  },
  chatTime: {
    fontSize: 11,
    fontWeight: '500',
    color: Palette.textMuted,
  },
  unreadPill: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Palette.accentWarm,
  },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: Radii.md,
    ...Glass.card,
  },
  profileAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Palette.obsidian,
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileName: {
    fontSize: 15,
    fontWeight: '700',
    color: Palette.textPrimary,
  },
  profileStatusPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radii.pill,
    ...Glass.pill,
  },
  profileStatusText: {
    fontSize: 11,
    fontWeight: '600',
    color: Palette.success,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  statBox: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 11,
    borderRadius: Radii.md,
    gap: 2,
    ...Glass.card,
  },
  statValue: {
    fontSize: 16,
    fontWeight: '700',
    color: Palette.textPrimary,
  },
  statLabel: {
    fontSize: 11,
    fontWeight: '500',
    color: Palette.textSecondary,
  },
});

import { Ionicons } from '@expo/vector-icons';
import { type ComponentRef, useCallback, useEffect, useRef, useState } from 'react';
import {
  Image,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { Elevation, Glass, Palette, Radii, SIDEBAR_WIDTH, Spacing } from '@/theme/tokens';
import type { UpcomingEvent } from '@/types/event';

const POSTER_CARD_WIDTH = 212;
const POSTER_CARD_GAP = 12;
const SCROLL_STEP = POSTER_CARD_WIDTH + POSTER_CARD_GAP;

export interface UpcomingEventsCardProps {
  events: UpcomingEvent[];
  selectedEvent: UpcomingEvent | null;
  isMinimized?: boolean;
  onMinimizedChange?: (minimized: boolean) => void;
  bottomOffset: number;
  isWideLayout: boolean;
  /** True when the left venue sidebar is open on wide screens */
  hasLeftSidebar: boolean;
  onSelectEvent: (event: UpcomingEvent) => void;
  onBackToCarousel: () => void;
  onFocusEventPin: (event: UpcomingEvent) => void;
  onShareEvent?: (event: UpcomingEvent) => void;
}

/**
 * Bottom-center Upcoming Events module:
 *  - Default view: Horizontally scrollable poster cards (calendar date, location, group name; no people avatars or cost tags).
 *  - Expanded view (on click): Detailed event card with hero image, full description, group attribution, date, and map pin trigger.
 */
export function UpcomingEventsCard({
  events,
  selectedEvent,
  isMinimized: controlledMinimized,
  onMinimizedChange,
  bottomOffset,
  isWideLayout,
  hasLeftSidebar,
  onSelectEvent,
  onBackToCarousel,
  onFocusEventPin,
  onShareEvent,
}: UpcomingEventsCardProps) {
  const [internalMinimized, setInternalMinimized] = useState(false);
  const isMinimized = controlledMinimized ?? internalMinimized;
  const setIsMinimized = (next: boolean) => {
    setInternalMinimized(next);
    onMinimizedChange?.(next);
  };
  const [savedIds, setSavedIds] = useState<Record<string, boolean>>({});
  const [scrollX, setScrollX] = useState(0);
  const [contentWidth, setContentWidth] = useState(0);
  const [viewportWidth, setViewportWidth] = useState(0);

  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const wheelHostRef = useRef<ComponentRef<typeof View>>(null);
  const scrollXRef = useRef(0);
  const maxScrollRef = useRef(0);

  const maxScroll = Math.max(0, contentWidth - viewportWidth);
  scrollXRef.current = scrollX;
  maxScrollRef.current = maxScroll;

  const canScrollLeft = scrollX > 4;
  const canScrollRight = maxScroll > 4 && scrollX < maxScroll - 4;

  const scrollByDelta = useCallback((delta: number) => {
    const nextX = Math.max(0, Math.min(maxScrollRef.current, scrollXRef.current + delta));
    scrollXRef.current = nextX;
    setScrollX(nextX);
    scrollRef.current?.scrollTo({ x: nextX, animated: true });
  }, []);

  // On desktop web, translate vertical mouse-wheel over the events carousel into horizontal scrolling
  // and prevent the wheel event from bubbling to the map canvas behind it.
  useEffect(() => {
    if (Platform.OS !== 'web' || isMinimized || selectedEvent) return;
    const node = wheelHostRef.current as unknown as HTMLElement | null;
    if (!node || typeof node.addEventListener !== 'function') return;

    const handleWheel = (event: WheelEvent) => {
      if (maxScrollRef.current <= 0) return;
      const dominantDelta =
        Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
      if (dominantDelta === 0) return;

      event.preventDefault();
      event.stopPropagation();
      const nextX = Math.max(
        0,
        Math.min(maxScrollRef.current, scrollXRef.current + dominantDelta)
      );
      scrollXRef.current = nextX;
      setScrollX(nextX);
      scrollRef.current?.scrollTo({ x: nextX, animated: false });
    };

    node.addEventListener('wheel', handleWheel, { passive: false });
    return () => {
      node.removeEventListener('wheel', handleWheel);
    };
  }, [isMinimized, selectedEvent]);

  if (events.length === 0) return null;

  const toggleSave = (eventId: string) => {
    setSavedIds((prev) => ({ ...prev, [eventId]: !prev[eventId] }));
  };

  const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const x = event.nativeEvent.contentOffset.x;
    scrollXRef.current = x;
    setScrollX(x);
  };

  const horizontalEdge = isWideLayout ? Spacing.lg : Spacing.md;
  const containerPositionStyle = [
    styles.outerContainer,
    {
      bottom: bottomOffset,
      left: isWideLayout && hasLeftSidebar ? SIDEBAR_WIDTH + Spacing.xxl : horizontalEdge,
      right: horizontalEdge,
    },
  ];

  // Compact floating pill when minimized
  if (isMinimized) {
    return (
      <View pointerEvents="box-none" style={containerPositionStyle}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Expand upcoming events"
          onPress={() => setIsMinimized(false)}
          style={({ pressed }) => [styles.minimizedPill, pressed && styles.pressed]}
        >
          <Ionicons name="calendar-outline" size={15} color={Palette.accentWarm} />
          <Text style={styles.minimizedText}>Upcoming Events</Text>
          <View style={styles.countBadge}>
            <Text style={styles.countBadgeText}>{events.length}</Text>
          </View>
          <Ionicons name="chevron-up" size={15} color={Palette.textSecondary} />
        </Pressable>
      </View>
    );
  }

  // STATE 2: Event Description View (without people avatars or cost tags)
  if (selectedEvent) {
    const isSaved = Boolean(savedIds[selectedEvent.id]);

    return (
      <View pointerEvents="box-none" style={containerPositionStyle}>
        <View style={styles.detailShell}>
          <View style={styles.detailHeaderRow}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Back to upcoming events"
              onPress={onBackToCarousel}
              style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}
            >
              <Ionicons name="arrow-back" size={16} color={Palette.textPrimary} />
              <Text style={styles.headerTitle}>Upcoming Events</Text>
            </Pressable>

            <View style={styles.headerRight}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Show event pin on map"
                onPress={() => onFocusEventPin(selectedEvent)}
                style={({ pressed }) => [styles.pinActionPill, pressed && styles.pressed]}
              >
                <Ionicons name="location" size={13} color={Palette.accentWarm} />
                <Text style={styles.pinActionText}>Pin on map</Text>
              </Pressable>

              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Minimize upcoming events"
                onPress={() => {
                  onBackToCarousel();
                  setIsMinimized(true);
                }}
                style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]}
              >
                <Ionicons name="chevron-down" size={16} color={Palette.textSecondary} />
              </Pressable>
            </View>
          </View>

          <View style={styles.detailHeroFrame}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Focus ${selectedEvent.title} on map`}
              onPress={() => onFocusEventPin(selectedEvent)}
              style={styles.fillPressable}
            >
              <Image
                source={{ uri: selectedEvent.imageUrl }}
                style={styles.detailHeroImage}
                resizeMode="cover"
              />
            </Pressable>
            <View pointerEvents="box-none" style={styles.detailHeroOverlay}>
              <View style={styles.detailHeroButtons}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={isSaved ? 'Remove bookmark' : 'Bookmark event'}
                  onPress={() => toggleSave(selectedEvent.id)}
                  style={styles.glassCircleBtn}
                >
                  <Ionicons
                    name={isSaved ? 'bookmark' : 'bookmark-outline'}
                    size={16}
                    color="#FFFFFF"
                  />
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Share event"
                  onPress={() => onShareEvent?.(selectedEvent)}
                  style={styles.glassCircleBtn}
                >
                  <Ionicons name="share-social-outline" size={16} color="#FFFFFF" />
                </Pressable>
              </View>
            </View>
          </View>

          <View style={styles.detailBody}>
            <View style={styles.detailTitleRow}>
              <Text style={styles.detailTitle} numberOfLines={2}>
                {selectedEvent.title}
              </Text>
              <View style={styles.groupTag}>
                <Text style={styles.groupTagText} numberOfLines={1}>
                  {selectedEvent.groupName}
                </Text>
              </View>
            </View>

            <View style={styles.detailMetaRow}>
              <View style={styles.detailMetaItem}>
                <Ionicons name="calendar-outline" size={14} color={Palette.textSecondary} />
                <Text style={styles.detailMetaText}>{selectedEvent.dateLabel}</Text>
              </View>

              <Pressable
                onPress={() => onFocusEventPin(selectedEvent)}
                style={styles.detailMetaItem}
              >
                <Ionicons name="location-outline" size={14} color={Palette.accentWarm} />
                <Text style={[styles.detailMetaText, styles.detailLocationLink]} numberOfLines={1}>
                  {selectedEvent.locationName}
                </Text>
              </Pressable>
            </View>

            <View style={styles.inviteBlock}>
              <Text style={styles.inviteLine}>
                <Text style={styles.inviteCreator}>{selectedEvent.creatorName}</Text> invited you
                to join
              </Text>
              <Text style={styles.detailDescription} numberOfLines={2}>
                {selectedEvent.description}
              </Text>
            </View>
          </View>
        </View>
      </View>
    );
  }

  // STATE 1: Horizontally Scrollable Poster Cards Carousel (without people avatars or cost tags)
  return (
    <View pointerEvents="box-none" style={containerPositionStyle}>
      <View ref={wheelHostRef} style={styles.carouselShell}>
        <View style={styles.headerRow}>
          <View style={styles.headerTitleGroup}>
            <Text style={styles.headerTitle}>Upcoming Events</Text>
            <View style={styles.countBadge}>
              <Text style={styles.countBadgeText}>{events.length}</Text>
            </View>
          </View>

          <View style={styles.headerRight}>
            <View style={styles.scrollArrowGroup}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Scroll events left"
                disabled={!canScrollLeft}
                onPress={() => scrollByDelta(-SCROLL_STEP)}
                style={({ pressed }) => [
                  styles.scrollArrowBtn,
                  !canScrollLeft && styles.scrollArrowDisabled,
                  pressed && canScrollLeft && styles.pressed,
                ]}
              >
                <Ionicons name="chevron-back" size={15} color={Palette.textPrimary} />
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Scroll events right"
                disabled={!canScrollRight}
                onPress={() => scrollByDelta(SCROLL_STEP)}
                style={({ pressed }) => [
                  styles.scrollArrowBtn,
                  !canScrollRight && styles.scrollArrowDisabled,
                  pressed && canScrollRight && styles.pressed,
                ]}
              >
                <Ionicons name="chevron-forward" size={15} color={Palette.textPrimary} />
              </Pressable>
            </View>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Minimize upcoming events"
              onPress={() => setIsMinimized(true)}
              style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]}
            >
              <Ionicons name="chevron-down" size={16} color={Palette.textSecondary} />
            </Pressable>
          </View>
        </View>

        <ScrollView
          ref={scrollRef}
          horizontal
          nestedScrollEnabled
          showsHorizontalScrollIndicator={Platform.OS === 'web'}
          onScroll={handleScroll}
          scrollEventThrottle={16}
          onContentSizeChange={(w) => setContentWidth(w)}
          onLayout={(e) => setViewportWidth(e.nativeEvent.layout.width)}
          style={styles.posterScroll}
          contentContainerStyle={styles.posterScrollContent}
        >
          {events.map((event) => {
            const isSaved = Boolean(savedIds[event.id]);
            return (
              <View
                key={event.id}
                style={[styles.posterCard, !isWideLayout && styles.posterCardCompact]}
              >
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`View event ${event.title}`}
                  onPress={() => onSelectEvent(event)}
                  style={({ pressed }) => [
                    styles.fillPressable,
                    pressed && styles.posterCardPressed,
                  ]}
                >
                  <Image
                    source={{ uri: event.imageUrl }}
                    style={styles.posterImage}
                    resizeMode="cover"
                  />
                  <View style={styles.posterScrim} />

                  {/* Bottom overlay: Group name, Event Title, Calendar Date, Location */}
                  <View style={styles.posterFooter}>
                    <View style={styles.posterGroupPill}>
                      <Text style={styles.posterGroupText} numberOfLines={1}>
                        {event.groupName}
                      </Text>
                    </View>

                    <Text style={styles.posterTitle} numberOfLines={2}>
                      {event.title}
                    </Text>

                    <View style={styles.posterMetaLine}>
                      <Ionicons
                        name="calendar-outline"
                        size={12}
                        color="rgba(255, 255, 255, 0.86)"
                      />
                      <Text style={styles.posterMetaText} numberOfLines={1}>
                        {event.dateLabel}
                      </Text>
                    </View>

                    <View style={styles.posterMetaLine}>
                      <Ionicons
                        name="location-outline"
                        size={12}
                        color="rgba(255, 255, 255, 0.86)"
                      />
                      <Text style={styles.posterMetaText} numberOfLines={1}>
                        {event.locationName}
                      </Text>
                    </View>
                  </View>
                </Pressable>

                {/* Sibling top-right heart button (no cost/free tag, no nested buttons) */}
                <View pointerEvents="box-none" style={styles.posterTopBar}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={isSaved ? 'Unsave event' : 'Save event'}
                    onPress={() => toggleSave(event.id)}
                    style={styles.glassCircleBtnSmall}
                  >
                    <Ionicons
                      name={isSaved ? 'heart' : 'heart-outline'}
                      size={14}
                      color={isSaved ? '#F87171' : '#FFFFFF'}
                    />
                  </Pressable>
                </View>
              </View>
            );
          })}
        </ScrollView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outerContainer: {
    position: 'absolute',
    alignItems: 'center',
    zIndex: 19,
  },
  minimizedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: Radii.pill,
    ...Glass.bar,
  },
  minimizedText: {
    fontSize: 13,
    fontWeight: '600',
    color: Palette.textPrimary,
  },
  carouselShell: {
    width: '100%',
    maxWidth: 660,
    borderRadius: Radii.xl,
    paddingTop: 12,
    paddingBottom: 14,
    overflow: 'hidden',
    ...Glass.panel,
  },
  detailShell: {
    width: '100%',
    maxWidth: 440,
    borderRadius: Radii.xl,
    padding: 14,
    gap: 12,
    ...Glass.panel,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    marginBottom: 10,
  },
  detailHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerTitle: {
    fontSize: 14.5,
    fontWeight: '700',
    letterSpacing: -0.2,
    color: Palette.textPrimary,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  scrollArrowGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: Radii.pill,
    padding: 3,
    gap: 2,
    ...Glass.card,
  },
  scrollArrowBtn: {
    width: 26,
    height: 26,
    borderRadius: Radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    ...Glass.pill,
  },
  scrollArrowDisabled: {
    opacity: 0.35,
  },
  countBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: Radii.pill,
    backgroundColor: Palette.surfaceMuted,
  },
  countBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: Palette.textSecondary,
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingVertical: 3,
    paddingRight: 8,
    borderRadius: Radii.sm,
  },
  pinActionPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radii.pill,
    backgroundColor: Palette.accentWarmSoft,
    borderWidth: 1,
    borderColor: 'rgba(200, 125, 40, 0.24)',
  },
  pinActionText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: Palette.accentWarm,
  },
  iconBtn: {
    width: 28,
    height: 28,
    borderRadius: Radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    backgroundColor: Palette.surfaceMuted,
  },
  posterScroll: {
    width: '100%',
    flexGrow: 0,
  },
  posterScrollContent: {
    paddingHorizontal: 14,
    paddingBottom: Platform.OS === 'web' ? 6 : 0,
    gap: POSTER_CARD_GAP,
  },
  posterCard: {
    width: POSTER_CARD_WIDTH,
    height: 204,
    borderRadius: Radii.lg,
    overflow: 'hidden',
    backgroundColor: Palette.obsidianSoft,
    position: 'relative',
    ...Elevation.card,
  },
  posterCardCompact: {
    width: 184,
    height: 172,
  },
  fillPressable: {
    width: '100%',
    height: '100%',
  },
  posterCardPressed: {
    opacity: 0.92,
    transform: [{ scale: 0.985 }],
  },
  posterImage: {
    width: '100%',
    height: '100%',
  },
  posterScrim: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    ...(Platform.OS === 'web'
      ? ({
          backgroundImage:
            'linear-gradient(to top, rgba(10,10,12,0.92) 0%, rgba(10,10,12,0.52) 48%, rgba(10,10,12,0.12) 100%)',
        } as Record<string, string>)
      : {
          backgroundColor: 'rgba(10, 10, 12, 0.44)',
        }),
  },
  posterTopBar: {
    position: 'absolute',
    top: 10,
    right: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  glassCircleBtnSmall: {
    width: 32,
    height: 32,
    borderRadius: Radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    ...Glass.orb,
  },
  glassCircleBtn: {
    width: 36,
    height: 36,
    borderRadius: Radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    ...Glass.orb,
  },
  posterFooter: {
    position: 'absolute',
    left: 12,
    right: 12,
    bottom: 12,
    gap: 4,
  },
  posterGroupPill: {
    alignSelf: 'flex-start',
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: Radii.pill,
    marginBottom: 2,
    ...Glass.orb,
  },
  posterGroupText: {
    fontSize: 10,
    fontWeight: '600',
    letterSpacing: 0.3,
    color: '#FFFFFF',
  },
  posterTitle: {
    fontSize: 16,
    fontWeight: '700',
    lineHeight: 20,
    letterSpacing: -0.25,
    color: '#FFFFFF',
    marginBottom: 2,
  },
  posterMetaLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  posterMetaText: {
    fontSize: 11.5,
    fontWeight: '500',
    color: 'rgba(255, 255, 255, 0.88)',
    flexShrink: 1,
  },
  detailHeroFrame: {
    height: 136,
    borderRadius: Radii.lg,
    overflow: 'hidden',
    backgroundColor: Palette.obsidianSoft,
    position: 'relative',
  },
  detailHeroImage: {
    width: '100%',
    height: '100%',
  },
  detailHeroOverlay: {
    position: 'absolute',
    top: 10,
    right: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  detailHeroButtons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  detailBody: {
    gap: 8,
    paddingHorizontal: 2,
  },
  detailTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  detailTitle: {
    flex: 1,
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: -0.3,
    color: Palette.textPrimary,
  },
  groupTag: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: Radii.pill,
    maxWidth: 160,
    ...Glass.card,
  },
  groupTagText: {
    fontSize: 11,
    fontWeight: '600',
    color: Palette.textSecondary,
  },
  detailMetaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 14,
  },
  detailMetaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    maxWidth: '100%',
  },
  detailMetaText: {
    fontSize: 12.5,
    fontWeight: '500',
    color: Palette.textSecondary,
  },
  detailLocationLink: {
    color: Palette.textPrimary,
    fontWeight: '600',
  },
  inviteBlock: {
    marginTop: 2,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: Palette.divider,
    gap: 3,
  },
  inviteLine: {
    fontSize: 13,
    fontWeight: '500',
    color: Palette.textPrimary,
  },
  inviteCreator: {
    fontWeight: '700',
    color: Palette.obsidian,
  },
  detailDescription: {
    fontSize: 13,
    lineHeight: 19,
    color: Palette.textSecondary,
  },
});

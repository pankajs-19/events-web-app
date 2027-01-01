import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';

import type { PlaceActionExtension } from '@/features/map/MapFeatureRegistry';
import { calculateDistanceKm, formatDistance } from '@/services/search';
import {
  Elevation,
  Glass,
  Palette,
  Radii,
  SIDEBAR_WIDTH,
  Spacing,
} from '@/theme/tokens';
import type { Coordinates } from '@/types/map';
import type { PlaceResult, VenueReview } from '@/types/place';

type DetailTab = 'overview' | 'highlights' | 'reviews';

export interface PlaceDetailCardProps {
  place: PlaceResult;
  layout: 'sidebar' | 'sheet';
  sidebarTopOffset?: number;
  isResolvingAddress?: boolean;
  userLocation?: Coordinates | null;
  actions: PlaceActionExtension[];
  bottomInset: number;
  /** All plotted places so user can navigate with arrows or click any rank pill */
  plottedPlaces?: PlaceResult[];
  activeIndex?: number;
  onSelectIndex?: (index: number) => void;
  onSelectPrevious?: () => void;
  onSelectNext?: () => void;
  onClose: () => void;
}

const WEEKDAYS = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

function parseOpeningHours(raw?: string): { today: string | null; allDays: string[] } {
  if (!raw) return { today: null, allDays: [] };
  const allDays = raw
    .split('|')
    .map((entry) => entry.trim())
    .filter(Boolean);
  const todayName = WEEKDAYS[new Date().getDay()];
  const today =
    allDays.find((entry) => entry.toLowerCase().startsWith(todayName.toLowerCase())) ??
    allDays[0] ??
    null;
  return { today, allDays };
}

function formatTagLabel(tag: string): string {
  return tag.trim().replace(/\b\w/g, (char) => char.toUpperCase());
}

function formatHostname(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

export function PlaceDetailCard({
  place,
  layout,
  sidebarTopOffset = 78,
  isResolvingAddress = false,
  userLocation,
  actions,
  bottomInset,
  plottedPlaces = [],
  activeIndex = -1,
  onSelectIndex,
  onSelectPrevious,
  onSelectNext,
  onClose,
}: PlaceDetailCardProps) {
  const { height: windowHeight } = useWindowDimensions();
  const [activeTab, setActiveTab] = useState<DetailTab>('overview');
  const [photoIndex, setPhotoIndex] = useState(0);
  const [showAllHours, setShowAllHours] = useState(false);
  const [expandedReviews, setExpandedReviews] = useState<Record<number, boolean>>({});
  const [isExpanded, setIsExpanded] = useState(false);

  useEffect(() => {
    setPhotoIndex(0);
    setShowAllHours(false);
    setExpandedReviews({});
    setActiveTab('overview');
  }, [place.id]);

  const isSidebar = layout === 'sidebar';
  const hasMultiple = plottedPlaces.length > 1 && activeIndex >= 0;
  const images = place.images ?? [];
  const hasHighlights = Boolean(place.pros?.length || place.cons?.length);
  const hasReviews = Boolean(place.reviews?.length);
  const showTabs = hasHighlights || hasReviews;

  const distanceLabel = userLocation
    ? formatDistance(calculateDistanceKm(userLocation, place.coordinates))
    : null;
  const { today: todayHours, allDays: allHours } = parseOpeningHours(place.openingHours);

  const metaPieces: string[] = [];
  if (place.category) metaPieces.push(place.category);
  if (place.priceLevel) metaPieces.push(place.priceLevel);
  if (distanceLabel) metaPieces.push(distanceLabel);

  const sheetMaxHeight = Math.round(windowHeight * (isExpanded ? 0.78 : 0.56));

  const primaryAction = actions.find((a) => a.emphasis === 'primary') ?? actions[0];
  const secondaryActions = actions.filter((a) => a.id !== primaryAction?.id);

  const cyclePhoto = (delta: -1 | 1) => {
    if (images.length <= 1) return;
    setPhotoIndex((prev) => (prev + delta + images.length) % images.length);
  };

  const containerStyle = isSidebar
    ? [
        styles.sidebarOuter,
        {
          top: sidebarTopOffset,
          bottom: Math.max(bottomInset, Spacing.lg),
        },
      ]
    : [
        styles.sheetOuter,
        {
          paddingBottom: Math.max(bottomInset, Spacing.md),
        },
      ];

  const cardStyle = isSidebar
    ? styles.sidebarCard
    : [styles.sheetCard, { maxHeight: sheetMaxHeight }];

  return (
    <View pointerEvents="box-none" style={containerStyle}>
      <View style={cardStyle}>
        {!isSidebar ? (
          <Pressable
            onPress={() => setIsExpanded((prev) => !prev)}
            accessibilityRole="button"
            accessibilityLabel={isExpanded ? 'Collapse card' : 'Expand card'}
            style={styles.handleArea}
          >
            <View style={styles.dragHandle} />
          </Pressable>
        ) : null}

        {/* Top Editorial Navigation Header */}
        <View style={styles.topHeader}>
          <View style={styles.topHeaderRow}>
            <Text style={styles.eyebrow}>
              {place.city ? `${place.city.toUpperCase()}  ·  ` : ''}
              {hasMultiple
                ? `${plottedPlaces.length} CURATED`
                : 'SELECTED SPOT'}
            </Text>

            <View style={styles.headerActions}>
              {hasMultiple ? (
                <View style={styles.arrowGroup}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Previous spot"
                    onPress={onSelectPrevious}
                    style={({ pressed }) => [styles.arrowBtn, pressed && styles.pressed]}
                  >
                    <Ionicons name="arrow-back" size={14} color={Palette.textPrimary} />
                  </Pressable>
                  <Text style={styles.arrowCounter}>
                    {String(activeIndex + 1).padStart(2, '0')}/
                    {String(plottedPlaces.length).padStart(2, '0')}
                  </Text>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Next spot"
                    onPress={onSelectNext}
                    style={({ pressed }) => [styles.arrowBtn, pressed && styles.pressed]}
                  >
                    <Ionicons name="arrow-forward" size={14} color={Palette.textPrimary} />
                  </Pressable>
                </View>
              ) : null}

              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Close panel"
                onPress={onClose}
                style={({ pressed }) => [styles.closeBtn, pressed && styles.pressed]}
              >
                <Ionicons name="close" size={16} color={Palette.textSecondary} />
              </Pressable>
            </View>
          </View>

          {/* Compact Rank Selector Strip — jump straight to any pin without zooming */}
          {hasMultiple ? (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.rankStrip}
            >
              {plottedPlaces.map((item, idx) => {
                const isActive = idx === activeIndex;
                return (
                  <Pressable
                    key={item.id}
                    onPress={() => onSelectIndex?.(idx)}
                    style={({ pressed }) => [
                      styles.rankChip,
                      isActive && styles.rankChipActive,
                      pressed && !isActive && styles.pressed,
                    ]}
                  >
                    <Text
                      style={[
                        styles.rankChipNum,
                        isActive && styles.rankChipNumActive,
                      ]}
                    >
                      {String(item.rank ?? idx + 1).padStart(2, '0')}
                    </Text>
                    <Text
                      numberOfLines={1}
                      style={[
                        styles.rankChipName,
                        isActive && styles.rankChipNameActive,
                      ]}
                    >
                      {item.name}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          ) : null}
        </View>

        {/* Scrollable Editorial Body */}
        <ScrollView
          showsVerticalScrollIndicator={Platform.OS !== 'web'}
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          nestedScrollEnabled
        >
          {/* Hero Photo Card with Editorial Overlay */}
          {images.length > 0 ? (
            <View style={styles.heroFrame}>
              <Image
                source={{ uri: images[photoIndex] }}
                style={styles.heroImage}
                resizeMode="cover"
              />
              <View style={styles.heroScrim} />

              {images.length > 1 ? (
                <View style={styles.heroPhotoNav}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Previous photo"
                    onPress={() => cyclePhoto(-1)}
                    style={styles.heroNavBtn}
                  >
                    <Ionicons name="chevron-back" size={14} color="#FFFFFF" />
                  </Pressable>
                  <View style={styles.photoCounterPill}>
                    <Text style={styles.photoCounterText}>
                      {photoIndex + 1} / {images.length}
                    </Text>
                  </View>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Next photo"
                    onPress={() => cyclePhoto(1)}
                    style={styles.heroNavBtn}
                  >
                    <Ionicons name="chevron-forward" size={14} color="#FFFFFF" />
                  </Pressable>
                </View>
              ) : null}

              <View style={styles.heroOverlayContent}>
                <View style={styles.heroTitleRow}>
                  <Text style={styles.heroTitle} numberOfLines={2}>
                    {place.name}
                  </Text>
                  {typeof place.rating === 'number' ? (
                    <View style={styles.heroRatingPill}>
                      <Ionicons name="star" size={11} color="#F5C469" />
                      <Text style={styles.heroRatingText}>
                        {place.rating.toFixed(1)}
                      </Text>
                    </View>
                  ) : null}
                </View>
                {metaPieces.length > 0 ? (
                  <Text style={styles.heroMeta} numberOfLines={1}>
                    {metaPieces.join('  ·  ')}
                  </Text>
                ) : null}
              </View>
            </View>
          ) : (
            <View style={styles.plainTitleBlock}>
              <View style={styles.plainTitleRow}>
                <Text style={styles.plainTitle}>{place.name}</Text>
                {isResolvingAddress ? (
                  <ActivityIndicator size="small" color={Palette.obsidian} />
                ) : null}
              </View>
              {metaPieces.length > 0 ? (
                <Text style={styles.plainMeta}>{metaPieces.join('  ·  ')}</Text>
              ) : null}
            </View>
          )}

          {/* Segmented Tabs — keeps the panel serene & scannable */}
          {showTabs ? (
            <View style={styles.segmentedBar}>
              <Pressable
                onPress={() => setActiveTab('overview')}
                style={[
                  styles.segmentBtn,
                  activeTab === 'overview' && styles.segmentBtnActive,
                ]}
              >
                <Text
                  style={[
                    styles.segmentText,
                    activeTab === 'overview' && styles.segmentTextActive,
                  ]}
                >
                  Overview
                </Text>
              </Pressable>

              {hasHighlights ? (
                <Pressable
                  onPress={() => setActiveTab('highlights')}
                  style={[
                    styles.segmentBtn,
                    activeTab === 'highlights' && styles.segmentBtnActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.segmentText,
                      activeTab === 'highlights' && styles.segmentTextActive,
                    ]}
                  >
                    Pros &amp; Cons
                  </Text>
                </Pressable>
              ) : null}

              {hasReviews ? (
                <Pressable
                  onPress={() => setActiveTab('reviews')}
                  style={[
                    styles.segmentBtn,
                    activeTab === 'reviews' && styles.segmentBtnActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.segmentText,
                      activeTab === 'reviews' && styles.segmentTextActive,
                    ]}
                  >
                    Reviews ({place.reviews?.length})
                  </Text>
                </Pressable>
              ) : null}
            </View>
          ) : null}

          {/* TAB 1: OVERVIEW */}
          {activeTab === 'overview' ? (
            <View style={styles.tabContent}>
              {place.description ? (
                <Text style={styles.description}>{place.description}</Text>
              ) : null}

              {place.tags && place.tags.length > 0 ? (
                <View style={styles.tagsWrap}>
                  {place.tags.map((tag) => (
                    <View key={tag} style={styles.tagChip}>
                      <Text style={styles.tagText}>{formatTagLabel(tag)}</Text>
                    </View>
                  ))}
                </View>
              ) : null}

              {/* Quick verdict preview linking into Pros & Cons */}
              {place.pros && place.pros.length > 0 ? (
                <Pressable
                  onPress={() => setActiveTab('highlights')}
                  style={({ pressed }) => [
                    styles.verdictCard,
                    pressed && styles.pressed,
                  ]}
                >
                  <View style={styles.verdictHeader}>
                    <Text style={styles.verdictEyebrow}>KEY HIGHLIGHT</Text>
                    <Text style={styles.verdictLink}>See all →</Text>
                  </View>
                  <Text style={styles.verdictBody}>
                    {place.pros.slice(0, 2).join(' · ')}
                  </Text>
                </Pressable>
              ) : null}

              {/* Practical Info */}
              <View style={styles.infoCard}>
                <View style={styles.infoRow}>
                  <Ionicons
                    name="location-outline"
                    size={15}
                    color={Palette.textMuted}
                    style={styles.infoIcon}
                  />
                  <Text style={styles.infoText}>{place.formattedAddress}</Text>
                </View>

                {todayHours ? (
                  <>
                    <View style={styles.infoDivider} />
                    <Pressable
                      onPress={() => setShowAllHours((prev) => !prev)}
                      style={styles.infoRow}
                    >
                      <Ionicons
                        name="time-outline"
                        size={15}
                        color={Palette.textMuted}
                        style={styles.infoIcon}
                      />
                      <Text style={styles.infoText}>{todayHours}</Text>
                      {allHours.length > 1 ? (
                        <Ionicons
                          name={showAllHours ? 'chevron-up' : 'chevron-down'}
                          size={14}
                          color={Palette.textMuted}
                        />
                      ) : null}
                    </Pressable>
                    {showAllHours ? (
                      <View style={styles.allHoursList}>
                        {allHours.map((line) => (
                          <Text key={line} style={styles.hoursLine}>
                            {line}
                          </Text>
                        ))}
                      </View>
                    ) : null}
                  </>
                ) : null}

                {place.phone ? (
                  <>
                    <View style={styles.infoDivider} />
                    <Pressable
                      onPress={() => {
                        const digits = place.phone?.replace(/[^\d+]/g, '');
                        if (digits) void Linking.openURL(`tel:${digits}`);
                      }}
                      style={styles.infoRow}
                    >
                      <Ionicons
                        name="call-outline"
                        size={15}
                        color={Palette.textMuted}
                        style={styles.infoIcon}
                      />
                      <Text style={[styles.infoText, styles.infoTextStrong]}>
                        {place.phone}
                      </Text>
                    </Pressable>
                  </>
                ) : null}
              </View>

              {place.sourceUrls && place.sourceUrls.length > 0 ? (
                <View style={styles.sourcesRow}>
                  <Text style={styles.sourcesLabel}>Curated via</Text>
                  {place.sourceUrls.map((url) => (
                    <Pressable
                      key={url}
                      onPress={() => void Linking.openURL(url)}
                      style={styles.sourceLink}
                    >
                      <Text style={styles.sourceLinkText} numberOfLines={1}>
                        {formatHostname(url)} ↗
                      </Text>
                    </Pressable>
                  ))}
                </View>
              ) : null}
            </View>
          ) : null}

          {/* TAB 2: PROS & CONS */}
          {activeTab === 'highlights' ? (
            <View style={styles.tabContent}>
              {place.pros && place.pros.length > 0 ? (
                <View style={styles.highlightCard}>
                  <View style={styles.highlightHeader}>
                    <View style={[styles.dotIndicator, { backgroundColor: Palette.success }]} />
                    <Text style={styles.highlightTitle}>Worth going for</Text>
                    <Text style={styles.highlightCount}>{place.pros.length}</Text>
                  </View>
                  {place.pros.map((item, idx) => (
                    <View key={`pro-${idx}`} style={styles.bulletRow}>
                      <Ionicons
                        name="checkmark"
                        size={14}
                        color={Palette.success}
                        style={styles.bulletIcon}
                      />
                      <Text style={styles.bulletText}>{item}</Text>
                    </View>
                  ))}
                </View>
              ) : null}

              {place.cons && place.cons.length > 0 ? (
                <View style={styles.highlightCard}>
                  <View style={styles.highlightHeader}>
                    <View style={[styles.dotIndicator, { backgroundColor: Palette.danger }]} />
                    <Text style={styles.highlightTitle}>Heads up</Text>
                    <Text style={styles.highlightCount}>{place.cons.length}</Text>
                  </View>
                  {place.cons.map((item, idx) => (
                    <View key={`con-${idx}`} style={styles.bulletRow}>
                      <Ionicons
                        name="remove"
                        size={14}
                        color={Palette.danger}
                        style={styles.bulletIcon}
                      />
                      <Text style={styles.bulletText}>{item}</Text>
                    </View>
                  ))}
                </View>
              ) : null}
            </View>
          ) : null}

          {/* TAB 3: REVIEWS */}
          {activeTab === 'reviews' ? (
            <View style={styles.tabContent}>
              {(place.reviews ?? []).map((review, index) => (
                <ReviewCard
                  key={`${place.id}-rev-${index}`}
                  review={review}
                  expanded={Boolean(expandedReviews[index])}
                  onToggle={() =>
                    setExpandedReviews((prev) => ({ ...prev, [index]: !prev[index] }))
                  }
                />
              ))}
            </View>
          ) : null}
        </ScrollView>

        {/* Pinned Minimal Action Footer */}
        <View style={styles.footerBar}>
          {primaryAction ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={primaryAction.label}
              onPress={() => primaryAction.onPress(place)}
              style={({ pressed }) => [
                styles.primaryCta,
                pressed && styles.ctaPressed,
              ]}
            >
              <Ionicons name={primaryAction.icon} size={15} color={Palette.textOnPrimary} />
              <Text style={styles.primaryCtaText}>{primaryAction.label}</Text>
            </Pressable>
          ) : null}

          <View style={styles.secondaryCtaGroup}>
            {secondaryActions.map((action) => (
              <Pressable
                key={action.id}
                accessibilityRole="button"
                accessibilityLabel={action.label}
                onPress={() => action.onPress(place)}
                style={({ pressed }) => [
                  styles.secondaryCtaBtn,
                  pressed && styles.pressed,
                ]}
              >
                <Ionicons name={action.icon} size={16} color={Palette.textPrimary} />
              </Pressable>
            ))}
          </View>
        </View>
      </View>
    </View>
  );
}

interface ReviewCardProps {
  review: VenueReview;
  expanded: boolean;
  onToggle: () => void;
}

function ReviewCard({ review, expanded, onToggle }: ReviewCardProps) {
  const text = review.description.trim();
  const isLong = text.length > 170;
  const displayText = isLong && !expanded ? `${text.slice(0, 170).trim()}…` : text;

  return (
    <View style={styles.reviewCard}>
      <View style={styles.reviewTopRow}>
        <Text style={styles.reviewerName} numberOfLines={1}>
          {review.name}
        </Text>
        <View style={styles.reviewRatingBadge}>
          <Ionicons name="star" size={11} color={Palette.warning} />
          <Text style={styles.reviewRatingText}>{review.stars}</Text>
        </View>
      </View>

      {displayText ? (
        <>
          <Text style={styles.reviewBody}>{displayText}</Text>
          {isLong ? (
            <Pressable onPress={onToggle} hitSlop={6}>
              <Text style={styles.readMoreText}>
                {expanded ? 'Show less' : 'Read full review'}
              </Text>
            </Pressable>
          ) : null}
        </>
      ) : (
        <Text style={styles.reviewEmpty}>Rating submitted without comment</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  sidebarOuter: {
    position: 'absolute',
    left: Spacing.lg,
    width: SIDEBAR_WIDTH,
    zIndex: 20,
  },
  sidebarCard: {
    flex: 1,
    borderRadius: Radii.xl,
    overflow: 'hidden',
    ...Glass.panel,
  },
  sheetOuter: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: Spacing.md,
    alignItems: 'center',
    zIndex: 20,
  },
  sheetCard: {
    width: '100%',
    maxWidth: 520,
    borderRadius: Radii.xl,
    overflow: 'hidden',
    ...Glass.panel,
  },
  handleArea: {
    paddingTop: Spacing.sm,
    paddingBottom: 2,
    alignItems: 'center',
  },
  dragHandle: {
    width: 34,
    height: 4,
    borderRadius: Radii.pill,
    backgroundColor: Palette.surfacePressed,
  },
  topHeader: {
    paddingHorizontal: Spacing.lg,
    paddingTop: 12,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: Palette.divider,
    gap: 10,
  },
  topHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  eyebrow: {
    fontSize: 10.5,
    fontWeight: '700',
    letterSpacing: 0.9,
    color: Palette.textMuted,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  arrowGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: Radii.pill,
    padding: 3,
    gap: 2,
    ...Glass.card,
  },
  arrowBtn: {
    width: 26,
    height: 26,
    borderRadius: Radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    ...Glass.pill,
  },
  arrowCounter: {
    fontSize: 11,
    fontWeight: '600',
    color: Palette.textPrimary,
    paddingHorizontal: 6,
  },
  closeBtn: {
    width: 28,
    height: 28,
    borderRadius: Radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rankStrip: {
    gap: 6,
    paddingBottom: 2,
  },
  rankChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 30,
    paddingHorizontal: 10,
    borderRadius: Radii.pill,
    backgroundColor: Palette.surfaceSubtle,
    borderWidth: 1,
    borderColor: Palette.border,
    maxWidth: 155,
  },
  rankChipActive: {
    backgroundColor: Palette.obsidian,
    borderColor: Palette.obsidian,
  },
  rankChipNum: {
    fontSize: 10.5,
    fontWeight: '700',
    color: Palette.textMuted,
  },
  rankChipNumActive: {
    color: '#F5C469',
  },
  rankChipName: {
    fontSize: 12,
    fontWeight: '500',
    color: Palette.textSecondary,
    flexShrink: 1,
  },
  rankChipNameActive: {
    color: Palette.textOnPrimary,
    fontWeight: '600',
  },
  pressed: {
    backgroundColor: Palette.surfaceMuted,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: Spacing.lg,
    gap: 14,
  },
  heroFrame: {
    height: 196,
    borderRadius: Radii.lg,
    overflow: 'hidden',
    backgroundColor: Palette.obsidianSoft,
    position: 'relative',
  },
  heroImage: {
    width: '100%',
    height: '100%',
  },
  heroScrim: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    ...(Platform.OS === 'web'
      ? ({
          backgroundImage:
            'linear-gradient(to top, rgba(11,11,14,0.84) 0%, rgba(11,11,14,0.3) 50%, rgba(11,11,14,0.05) 100%)',
        } as Record<string, string>)
      : {
          backgroundColor: 'rgba(11, 11, 14, 0.36)',
        }),
  },
  heroPhotoNav: {
    position: 'absolute',
    top: 10,
    right: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  heroNavBtn: {
    width: 28,
    height: 28,
    borderRadius: Radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    ...Glass.orb,
  },
  photoCounterPill: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: Radii.pill,
    ...Glass.orb,
  },
  photoCounterText: {
    fontSize: 10.5,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  heroOverlayContent: {
    position: 'absolute',
    left: 14,
    right: 14,
    bottom: 14,
    gap: 4,
  },
  heroTitleRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 8,
  },
  heroTitle: {
    flex: 1,
    fontSize: 20,
    fontWeight: '700',
    letterSpacing: -0.35,
    color: '#FFFFFF',
  },
  heroRatingPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radii.pill,
    backgroundColor: 'rgba(17, 17, 19, 0.72)',
  },
  heroRatingText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  heroMeta: {
    fontSize: 12,
    fontWeight: '500',
    color: 'rgba(255, 255, 255, 0.86)',
  },
  plainTitleBlock: {
    gap: 4,
  },
  plainTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  plainTitle: {
    fontSize: 20,
    fontWeight: '700',
    letterSpacing: -0.3,
    color: Palette.textPrimary,
  },
  plainMeta: {
    fontSize: 13,
    color: Palette.textSecondary,
  },
  segmentedBar: {
    flexDirection: 'row',
    borderRadius: Radii.pill,
    padding: 3,
    gap: 3,
    ...Glass.card,
  },
  segmentBtn: {
    flex: 1,
    height: 32,
    borderRadius: Radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentBtnActive: {
    ...Glass.pill,
  },
  segmentText: {
    fontSize: 12,
    fontWeight: '500',
    color: Palette.textSecondary,
  },
  segmentTextActive: {
    color: Palette.textPrimary,
    fontWeight: '600',
  },
  tabContent: {
    gap: 12,
  },
  description: {
    fontSize: 13.5,
    lineHeight: 20,
    color: Palette.textPrimary,
  },
  tagsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  tagChip: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radii.pill,
    backgroundColor: Palette.surfaceSubtle,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  tagText: {
    fontSize: 11.5,
    fontWeight: '500',
    color: Palette.textSecondary,
  },
  verdictCard: {
    padding: 12,
    borderRadius: Radii.md,
    backgroundColor: Palette.surfaceSubtle,
    borderWidth: 1,
    borderColor: Palette.border,
    gap: 5,
  },
  verdictHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  verdictEyebrow: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.7,
    color: Palette.success,
  },
  verdictLink: {
    fontSize: 11.5,
    fontWeight: '600',
    color: Palette.textPrimary,
  },
  verdictBody: {
    fontSize: 12.5,
    lineHeight: 18,
    color: Palette.textSecondary,
  },
  infoCard: {
    borderRadius: Radii.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 9,
    ...Glass.card,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  infoIcon: {
    marginTop: 2,
  },
  infoText: {
    flex: 1,
    fontSize: 12.5,
    lineHeight: 18,
    color: Palette.textSecondary,
  },
  infoTextStrong: {
    color: Palette.textPrimary,
    fontWeight: '500',
  },
  infoDivider: {
    height: 1,
    backgroundColor: Palette.divider,
  },
  allHoursList: {
    paddingLeft: 25,
    gap: 3,
  },
  hoursLine: {
    fontSize: 11.5,
    lineHeight: 16,
    color: Palette.textMuted,
  },
  sourcesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
  },
  sourcesLabel: {
    fontSize: 11,
    color: Palette.textMuted,
  },
  sourceLink: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radii.pill,
    backgroundColor: Palette.surfaceSubtle,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  sourceLinkText: {
    fontSize: 11,
    fontWeight: '500',
    color: Palette.textSecondary,
  },
  highlightCard: {
    padding: 13,
    borderRadius: Radii.md,
    gap: 8,
    ...Glass.card,
  },
  highlightHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginBottom: 2,
  },
  dotIndicator: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  highlightTitle: {
    flex: 1,
    fontSize: 12.5,
    fontWeight: '700',
    color: Palette.textPrimary,
  },
  highlightCount: {
    fontSize: 11,
    fontWeight: '600',
    color: Palette.textMuted,
  },
  bulletRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  bulletIcon: {
    marginTop: 2,
  },
  bulletText: {
    flex: 1,
    fontSize: 12.5,
    lineHeight: 18,
    color: Palette.textSecondary,
  },
  reviewCard: {
    padding: 13,
    borderRadius: Radii.md,
    gap: 6,
    ...Glass.card,
  },
  reviewTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  reviewerName: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    color: Palette.textPrimary,
  },
  reviewRatingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: Radii.pill,
    backgroundColor: Palette.surfaceSubtle,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  reviewRatingText: {
    fontSize: 11,
    fontWeight: '600',
    color: Palette.textPrimary,
  },
  reviewBody: {
    fontSize: 12.5,
    lineHeight: 18,
    color: Palette.textSecondary,
  },
  reviewEmpty: {
    fontSize: 12,
    color: Palette.textMuted,
  },
  readMoreText: {
    fontSize: 12,
    fontWeight: '600',
    color: Palette.textPrimary,
  },
  footerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.lg,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: Palette.divider,
    backgroundColor: 'rgba(255, 255, 255, 0.36)',
  },
  primaryCta: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    height: 42,
    borderRadius: Radii.pill,
    backgroundColor: Palette.obsidian,
  },
  ctaPressed: {
    opacity: 0.86,
  },
  primaryCtaText: {
    fontSize: 13,
    fontWeight: '600',
    color: Palette.textOnPrimary,
  },
  secondaryCtaGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  secondaryCtaBtn: {
    width: 42,
    height: 42,
    borderRadius: Radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    ...Glass.pill,
  },
});

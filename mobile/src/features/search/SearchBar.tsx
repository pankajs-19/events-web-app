import { Ionicons } from '@expo/vector-icons';
import { type ComponentProps, type ComponentRef, useRef } from 'react';
import {
  ActivityIndicator,
  Keyboard,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { DISCOVERY_PROMPTS } from '@/config/map';
import { calculateDistanceKm, formatDistance } from '@/services/search';
import { Glass, Palette, Radii, SIDEBAR_WIDTH, Spacing } from '@/theme/tokens';
import type { Coordinates } from '@/types/map';
import type { PlaceResult, QuickCategory } from '@/types/place';

type IoniconName = ComponentProps<typeof Ionicons>['name'];

export interface SearchBarProps {
  query: string;
  onChangeQuery: (value: string) => void;
  isFocused: boolean;
  onFocusChange: (focused: boolean) => void;
  results: PlaceResult[];
  hasSearched: boolean;
  recentSearches: PlaceResult[];
  isSearching: boolean;
  error: string | null;
  referenceLocation?: Coordinates | null;
  isWideLayout?: boolean;
  onSelectPlace: (place: PlaceResult) => void;
  onSelectPrompt: (prompt: QuickCategory) => void;
  onSubmitSearch: () => void;
  onClear: () => void;
  onRemoveRecent: (placeId: string) => void;
  onClearAllRecents: () => void;
}

export function SearchBar({
  query,
  onChangeQuery,
  isFocused,
  onFocusChange,
  results,
  hasSearched,
  recentSearches,
  isSearching,
  error,
  referenceLocation,
  isWideLayout = false,
  onSelectPlace,
  onSelectPrompt,
  onSubmitSearch,
  onClear,
  onRemoveRecent,
  onClearAllRecents,
}: SearchBarProps) {
  const inputRef = useRef<ComponentRef<typeof TextInput>>(null);
  const trimmedQuery = query.trim();

  const showingResults = hasSearched && results.length > 0;
  const showingRecents = !showingResults && trimmedQuery.length === 0 && recentSearches.length > 0;
  const showingPrompts = trimmedQuery.length === 0;
  const showingSearchAction = trimmedQuery.length > 0;

  const showDropdown =
    isFocused &&
    (showingSearchAction || showingResults || showingRecents || showingPrompts || Boolean(error));

  const handleSelect = (place: PlaceResult) => {
    Keyboard.dismiss();
    inputRef.current?.blur();
    onFocusChange(false);
    onSelectPlace(place);
  };

  const handleTriggerSearch = () => {
    if (!trimmedQuery) {
      inputRef.current?.focus();
      return;
    }
    Keyboard.dismiss();
    inputRef.current?.blur();
    onFocusChange(false);
    onSubmitSearch();
  };

  const handlePromptPress = (prompt: QuickCategory) => {
    Keyboard.dismiss();
    inputRef.current?.blur();
    onFocusChange(false);
    onSelectPrompt(prompt);
  };

  const handleBackOrClear = () => {
    if (isFocused) {
      Keyboard.dismiss();
      inputRef.current?.blur();
      onFocusChange(false);
    } else if (query.length > 0) {
      onClear();
    }
  };

  const resultCity = results[0]?.city;

  return (
    <View style={[styles.wrapper, isWideLayout && styles.wrapperWide]}>
      <View style={[styles.inputShell, isFocused && styles.inputShellFocused]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={isFocused ? 'Close search' : 'Discover places'}
          onPress={handleBackOrClear}
          style={styles.leadingBadge}
        >
          {isFocused ? (
            <Ionicons name="arrow-back" size={17} color={Palette.textSecondary} />
          ) : (
            <Ionicons name="sparkles" size={15} color={Palette.textOnPrimary} />
          )}
        </Pressable>

        <TextInput
          ref={inputRef}
          value={query}
          onChangeText={onChangeQuery}
          onFocus={() => onFocusChange(true)}
          onSubmitEditing={handleTriggerSearch}
          placeholder="Ask for a vibe, cafe, or neighborhood..."
          placeholderTextColor={Palette.textMuted}
          returnKeyType="search"
          autoCorrect={false}
          autoCapitalize="none"
          style={styles.input}
        />

        {isSearching ? (
          <ActivityIndicator
            size="small"
            color={Palette.obsidian}
            style={styles.trailingAccessory}
          />
        ) : (
          <View style={styles.trailingGroup}>
            {query.length > 0 ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Clear search"
                onPress={() => {
                  onClear();
                  inputRef.current?.focus();
                }}
                style={styles.iconActionButton}
              >
                <Ionicons name="close" size={16} color={Palette.textMuted} />
              </Pressable>
            ) : null}

            {trimmedQuery.length > 0 ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Run search"
                onPress={handleTriggerSearch}
                style={({ pressed }) => [
                  styles.searchSubmitPill,
                  pressed && styles.searchSubmitPressed,
                ]}
              >
                <Text style={styles.searchSubmitText}>Explore</Text>
                <Ionicons name="arrow-forward" size={13} color={Palette.textOnPrimary} />
              </Pressable>
            ) : null}
          </View>
        )}
      </View>

      {showDropdown ? (
        <View style={styles.dropdown}>
          {error ? (
            <View style={styles.statusRow}>
              <Ionicons name="alert-circle-outline" size={16} color={Palette.danger} />
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          {showingSearchAction ? (
            <Pressable
              onPress={handleTriggerSearch}
              style={({ pressed }) => [
                styles.searchPromptRow,
                pressed && styles.rowPressed,
              ]}
            >
              <View style={styles.searchPromptIcon}>
                <Ionicons name="compass-outline" size={15} color={Palette.obsidian} />
              </View>
              <Text style={styles.searchPromptText} numberOfLines={1}>
                Explore &ldquo;{trimmedQuery}&rdquo;
              </Text>
              <Text style={styles.kbdHint}>Enter</Text>
            </Pressable>
          ) : null}

          {showingPrompts ? (
            <View style={styles.promptsSection}>
              <Text style={styles.sectionTitle}>Curated prompts</Text>
              <View style={styles.promptsGrid}>
                {DISCOVERY_PROMPTS.map((prompt) => (
                  <Pressable
                    key={prompt.id}
                    onPress={() => handlePromptPress(prompt)}
                    style={({ pressed }) => [
                      styles.promptRow,
                      pressed && styles.rowPressed,
                    ]}
                  >
                    <View style={styles.promptIconBox}>
                      <Ionicons
                        name={prompt.icon as IoniconName}
                        size={14}
                        color={Palette.textSecondary}
                      />
                    </View>
                    <Text style={styles.promptLabel}>{prompt.label}</Text>
                    <Ionicons
                      name="arrow-forward"
                      size={13}
                      color={Palette.textMuted}
                    />
                  </Pressable>
                ))}
              </View>
            </View>
          ) : null}

          {showingResults ? (
            <>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>
                  {results.length} Curated
                  {resultCity ? ` · ${resultCity}` : ''}
                </Text>
              </View>
              <ScrollView
                keyboardShouldPersistTaps="handled"
                style={styles.listScroll}
              >
                {results.map((place) => (
                  <PlaceRow
                    key={place.id}
                    place={place}
                    icon="location-outline"
                    referenceLocation={referenceLocation}
                    onPress={() => handleSelect(place)}
                  />
                ))}
              </ScrollView>
            </>
          ) : showingRecents ? (
            <>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Recently viewed</Text>
                <Pressable onPress={onClearAllRecents} hitSlop={8}>
                  <Text style={styles.sectionAction}>Clear</Text>
                </Pressable>
              </View>
              <ScrollView
                keyboardShouldPersistTaps="handled"
                style={styles.listScroll}
              >
                {recentSearches.map((place) => (
                  <PlaceRow
                    key={place.id}
                    place={place}
                    icon="time-outline"
                    referenceLocation={referenceLocation}
                    onPress={() => handleSelect(place)}
                    onRemove={() => onRemoveRecent(place.id)}
                  />
                ))}
              </ScrollView>
            </>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

interface PlaceRowProps {
  place: PlaceResult;
  icon: 'location-outline' | 'time-outline';
  referenceLocation?: Coordinates | null;
  onPress: () => void;
  onRemove?: () => void;
}

function PlaceRow({
  place,
  icon,
  referenceLocation,
  onPress,
  onRemove,
}: PlaceRowProps) {
  const distanceLabel = referenceLocation
    ? formatDistance(calculateDistanceKm(referenceLocation, place.coordinates))
    : null;

  return (
    <View style={styles.resultRow}>
      <Pressable
        onPress={onPress}
        style={({ pressed }) => [styles.resultRowMain, pressed && styles.rowPressed]}
      >
        {place.rank ? (
          <View style={styles.rankBubble}>
            <Text style={styles.rankBubbleText}>{String(place.rank).padStart(2, '0')}</Text>
          </View>
        ) : (
          <View style={styles.resultIconBubble}>
            <Ionicons name={icon} size={15} color={Palette.textSecondary} />
          </View>
        )}

        <View style={styles.resultTextBlock}>
          <View style={styles.resultTitleRow}>
            <Text style={styles.resultTitle} numberOfLines={1}>
              {place.name}
            </Text>
            {typeof place.rating === 'number' ? (
              <View style={styles.inlineRating}>
                <Ionicons name="star" size={11} color={Palette.warning} />
                <Text style={styles.inlineRatingText}>{place.rating.toFixed(1)}</Text>
              </View>
            ) : null}
          </View>
          <Text style={styles.resultSubtitle} numberOfLines={1}>
            {place.priceLevel ? `${place.priceLevel} · ` : ''}
            {place.formattedAddress}
          </Text>
        </View>

        {distanceLabel ? (
          <Text style={styles.distanceText}>{distanceLabel}</Text>
        ) : null}
      </Pressable>

      {onRemove ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Remove ${place.name} from recent searches`}
          onPress={onRemove}
          hitSlop={8}
          style={styles.removeRecentBtn}
        >
          <Ionicons name="close" size={14} color={Palette.textMuted} />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
  },
  wrapperWide: {
    width: SIDEBAR_WIDTH,
  },
  inputShell: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 52,
    borderRadius: Radii.pill,
    paddingHorizontal: Spacing.sm,
    ...Glass.bar,
  },
  inputShellFocused: {
    backgroundColor: 'rgba(255, 255, 255, 0.68)',
    borderColor: 'rgba(255, 255, 255, 0.92)',
  },
  leadingBadge: {
    width: 36,
    height: 36,
    borderRadius: Radii.pill,
    backgroundColor: Palette.obsidian,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 6,
  },
  input: {
    flex: 1,
    fontSize: 14,
    fontWeight: '400',
    color: Palette.textPrimary,
    paddingVertical: Platform.OS === 'web' ? 6 : 0,
    paddingHorizontal: 4,
    ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as Record<string, string>) : {}),
  },
  trailingAccessory: {
    width: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  trailingGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  iconActionButton: {
    width: 28,
    height: 28,
    borderRadius: Radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchSubmitPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    height: 36,
    paddingHorizontal: 14,
    borderRadius: Radii.pill,
    backgroundColor: Palette.obsidian,
  },
  searchSubmitPressed: {
    opacity: 0.85,
  },
  searchSubmitText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: Palette.textOnPrimary,
  },
  dropdown: {
    marginTop: Spacing.sm,
    borderRadius: Radii.lg,
    overflow: 'hidden',
    ...Glass.panel,
  },
  searchPromptRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.md,
    paddingVertical: 12,
    backgroundColor: Palette.surfaceSubtle,
    borderBottomWidth: 1,
    borderBottomColor: Palette.divider,
  },
  searchPromptIcon: {
    width: 28,
    height: 28,
    borderRadius: Radii.sm,
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchPromptText: {
    flex: 1,
    fontSize: 13.5,
    fontWeight: '600',
    color: Palette.textPrimary,
  },
  kbdHint: {
    fontSize: 11,
    fontWeight: '500',
    color: Palette.textMuted,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: Radii.xs,
    borderWidth: 1,
    borderColor: Palette.border,
    backgroundColor: Palette.surface,
  },
  promptsSection: {
    padding: Spacing.md,
    gap: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Palette.divider,
  },
  promptsGrid: {
    gap: 4,
  },
  promptRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 8,
    borderRadius: Radii.sm,
  },
  promptIconBox: {
    width: 26,
    height: 26,
    borderRadius: Radii.xs,
    backgroundColor: Palette.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  promptLabel: {
    flex: 1,
    fontSize: 13,
    fontWeight: '500',
    color: Palette.textPrimary,
  },
  listScroll: {
    maxHeight: 280,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.xs,
  },
  sectionTitle: {
    fontSize: 10.5,
    fontWeight: '700',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    color: Palette.textMuted,
  },
  sectionAction: {
    fontSize: 12,
    fontWeight: '500',
    color: Palette.textSecondary,
  },
  resultRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Palette.divider,
  },
  resultRowMain: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: 11,
    gap: Spacing.sm,
  },
  rowPressed: {
    backgroundColor: Palette.surfaceSubtle,
  },
  resultIconBubble: {
    width: 30,
    height: 30,
    borderRadius: Radii.sm,
    backgroundColor: Palette.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rankBubble: {
    width: 30,
    height: 30,
    borderRadius: Radii.sm,
    backgroundColor: Palette.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rankBubbleText: {
    fontSize: 11,
    fontWeight: '700',
    color: Palette.textPrimary,
  },
  resultTextBlock: {
    flex: 1,
  },
  resultTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  resultTitle: {
    fontSize: 13.5,
    fontWeight: '600',
    color: Palette.textPrimary,
    flexShrink: 1,
  },
  inlineRating: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  inlineRatingText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: Palette.textSecondary,
  },
  resultSubtitle: {
    fontSize: 12,
    color: Palette.textMuted,
    marginTop: 2,
  },
  distanceText: {
    fontSize: 11,
    fontWeight: '500',
    color: Palette.textMuted,
  },
  removeRecentBtn: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 10,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
  },
  errorText: {
    fontSize: 13,
    color: Palette.danger,
    flex: 1,
  },
});

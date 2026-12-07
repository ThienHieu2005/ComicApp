import { useMemo } from 'react';
import { Link, useRouter } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Search, BookOpen } from 'lucide-react-native';
import { StoryCard } from '../../components/StoryCard';
import { EmptyState, ErrorState, LoadingState } from '../../components/States';
import { safeError } from '../../lib/errors';
import { useColors, radius, typography } from '../../lib/theme';
import type { Story } from './api';

export function Action({
  label,
  onPress,
  disabled = false,
  primary = false,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  primary?: boolean;
}) {
  const ui = useUi();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[ui.action, primary && ui.primary, disabled && ui.disabled]}
    >
      <Text style={[ui.actionText, primary && ui.primaryText]}>{label}</Text>
    </Pressable>
  );
}
export function SearchLink() {
  const colors = useColors();
  const ui = useUi();

  return (
    <Link href="/search" asChild>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Tìm kiếm truyện"
        style={ui.searchLink}
      >
        <Search size={20} color={colors.primaryForeground} />
        <Text style={ui.actionText}>Tìm một câu chuyện…</Text>
      </Pressable>
    </Link>
  );
}
export function Choices<T extends string>({
  label,
  value,
  options,
  onChange,
  tiles = false,
  horizontal = false,
}: {
  label: string;
  value: T;
  options: readonly { value: T; label: string }[];
  onChange: (value: T) => void;
  tiles?: boolean;
  horizontal?: boolean;
}) {
  const colors = useColors();
  const ui = useUi();

  return (
    <View style={ui.group}>
      <Text style={ui.caption}>{label}</Text>
      <ScrollView
        horizontal={horizontal}
        scrollEnabled={horizontal}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={horizontal ? ui.choiceRow : ui.wrap}
      >
        {options.map((option) => (
          <Pressable
            key={option.value}
            accessibilityRole="button"
            accessibilityLabel={`${label}: ${option.label}`}
            accessibilityState={{ selected: option.value === value }}
            onPress={() => {
              if (option.value !== value) onChange(option.value);
            }}
            style={[ui.chip, tiles && ui.genreTile, option.value === value && ui.selected]}
          >
            {tiles && (
              <BookOpen size={22} color={option.value === value ? colors.surface : colors.accent} />
            )}
            <Text style={[ui.chipText, option.value === value && ui.selectedText]}>
              {option.label}
            </Text>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}
export function StoryResults({
  stories,
  pending,
  error,
  retry,
  emptyTitle = 'Chưa có truyện phù hợp',
  grid = false,
  horizontal = false,
  threeColumns = false,
}: {
  stories: Story[];
  pending: boolean;
  error: unknown;
  retry: () => void;
  emptyTitle?: string;
  grid?: boolean;
  horizontal?: boolean;
  threeColumns?: boolean;
}) {
  const ui = useUi();

  const router = useRouter();
  if (pending) return <LoadingState label="Đang tải truyện…" />;
  return (
    <View style={ui.group}>
      {error ? <ErrorState message={safeError(error).message} onRetry={retry} /> : null}
      {!error && stories.length === 0 && (
        <EmptyState
          title={emptyTitle}
          message="Hãy thử bộ lọc khác hoặc quay lại khi có nội dung mới được xuất bản."
        />
      )}
      <ScrollView
        horizontal={horizontal}
        scrollEnabled={horizontal}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={horizontal ? ui.shelf : grid ? ui.grid : ui.group}
      >
        {stories.map((story) => (
          <StoryCard
            key={story.id}
            story={story}
            compact={grid || horizontal}
            width={horizontal ? 128 : threeColumns ? '30.5%' : undefined}
            onPress={() => router.push({ pathname: '/story/[id]', params: { id: story.id } })}
          />
        ))}
      </ScrollView>
    </View>
  );
}
export const typeOptions = [
  { value: '', label: 'Tất cả' },
  { value: 'NOVEL', label: 'Tiểu thuyết' },
  { value: 'COMIC', label: 'Truyện tranh' },
] as const;
export const useUi = () => {
  const colors = useColors();
  return useMemo(
    () =>
      StyleSheet.create({
        shelf: { gap: 14, paddingBottom: 4 },
        choiceRow: { gap: 8 },
        grid: {
          flexDirection: 'row',
          flexWrap: 'wrap',
          justifyContent: 'flex-start',
          columnGap: '4.25%',
          rowGap: 12,
        },
        panel: { backgroundColor: colors.surface, borderRadius: radius.md, padding: 16, gap: 16 },
        genreTile: {
          width: '48%',
          borderRadius: 14,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 10,
          minHeight: 64,
          paddingHorizontal: 12,
        },
        group: { gap: 12 },
        wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
        heading: { ...typography.heading, color: colors.ink },
        body: { ...typography.body, color: colors.muted },
        caption: { ...typography.small, color: colors.muted, fontWeight: '600' },
        action: {
          color: colors.primaryForeground,
          fontSize: 14,
          textAlign: 'center',
          minHeight: 48,
          paddingVertical: 13,
          paddingHorizontal: 18,
          borderRadius: radius.sm,
          borderWidth: 1,
          borderColor: colors.primary,
          alignItems: 'center',
          justifyContent: 'center',
        },
        primary: { backgroundColor: colors.primary },
        disabled: { opacity: 0.45 },
        actionText: { ...typography.body, color: colors.primaryForeground, fontWeight: '600' },
        primaryText: { color: colors.onPrimary },
        chip: {
          minHeight: 44,
          paddingHorizontal: 14,
          paddingVertical: 11,
          backgroundColor: colors.surface,
          borderWidth: 1,
          borderColor: colors.border,
          borderRadius: radius.pill,
        },
        selected: { backgroundColor: colors.ink, borderColor: colors.ink },
        chipText: { ...typography.small, color: colors.ink, flexShrink: 1 },
        selectedText: { color: colors.surface },
        searchLink: {
          flexDirection: 'row',
          alignItems: 'center',
          gap: 12,
          minHeight: 52,
          borderRadius: radius.pill,
          backgroundColor: colors.surface,
          paddingHorizontal: 18,
          paddingVertical: 12,
        },
      }),
    [colors],
  );
};

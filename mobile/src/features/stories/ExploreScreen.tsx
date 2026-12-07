import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Modal, ScrollView, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CatalogTabs } from './CatalogTabs';
import { CatalogHeader } from '../../components/CatalogHeader';
import { ScreenContainer } from '../../components/ScreenContainer';
import { ErrorState, LoadingState } from '../../components/States';
import { SlidersHorizontal, ChevronDown } from 'lucide-react-native';
import { useColors } from '../../lib/theme';
import { safeError } from '../../lib/errors';
import { isUuid, type StorySort, type StoryStatus, type StoryType } from './api';
import { useGenres, useStories } from './queries';
import { Action, StoryResults, typeOptions, useUi } from './ui';

export default function ExploreScreen() {
  const ui = useUi();
  const colors = useColors();
  const styles = useStyles();
  const [filtersOpen, setFiltersOpen] = useState(false);
  const insets = useSafeAreaInsets();
  const [draft, setDraft] = useState<{
    type: StoryType | '';
    genreId: string;
    status: StoryStatus | '';
    sort: StorySort;
  }>({ type: '', genreId: '', status: '', sort: 'newest' });

  const params = useLocalSearchParams<{ type?: string; genreId?: string }>();
  const router = useRouter();
  const type: StoryType | '' =
    params.type === 'NOVEL' || params.type === 'COMIC' ? params.type : '';
  const [status, setStatus] = useState<StoryStatus | ''>('');
  const genreId = isUuid(params.genreId) ? params.genreId : '';
  const [sort, setSort] = useState<StorySort>('newest');
  const genres = useGenres();
  const stories = useStories({
    type: type || undefined,
    status: status || undefined,
    genreId: genreId || undefined,
    sort,
  });
  const genreOptions = [
    { value: '', label: 'Tất cả' },
    ...(genres.data ?? []).map((genre) => ({ value: genre.id, label: genre.name })),
  ];
  function openFilters() {
    setDraft({ type, genreId, status, sort });
    setFiltersOpen(true);
  }
  function applyFilters() {
    stories.resetPagination();
    setStatus(draft.status);
    setSort(draft.sort);
    router.setParams({ type: draft.type, genreId: draft.genreId });
    setFiltersOpen(false);
  }
  return (
    <>
      <ScreenContainer
        refreshing={stories.isRefetching || genres.isRefetching}
        onRefresh={() => {
          void Promise.all([stories.refetch(), genres.refetch()]);
        }}
      >
        <CatalogHeader />
        <CatalogTabs all />
        <View style={styles.filters}>
          <FilterChoices
            tabs
            label="Loại truyện"
            value={type}
            options={typeOptions}
            onChange={(value) => {
              stories.resetPagination();
              router.setParams({ type: value });
            }}
          />
          {genres.isPending ? (
            <LoadingState label="Đang tải thể loại…" />
          ) : genres.error ? (
            <ErrorState
              message={safeError(genres.error).message}
              onRetry={() => {
                void genres.refetch();
              }}
            />
          ) : (
            <FilterChoices
              horizontal
              label="Thể loại"
              value={genreId}
              options={[
                { value: '', label: 'Tất cả' },
                ...(genres.data ?? []).map((genre) => ({ value: genre.id, label: genre.name })),
              ]}
              onChange={(value) => {
                stories.resetPagination();
                router.setParams({ genreId: value });
              }}
            />
          )}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Bộ lọc nâng cao"
            accessibilityState={{ expanded: filtersOpen }}
            onPress={openFilters}
            style={styles.filterToggle}
          >
            <SlidersHorizontal size={17} color={colors.primaryForeground} />
            <Text style={styles.filterText}>
              Lọc & sắp xếp{type || genreId || status || sort !== 'newest' ? ' · Đang áp dụng' : ''}
            </Text>
            <ChevronDown size={17} color={colors.muted} />
          </Pressable>
        </View>
        <Text accessibilityRole="header" style={ui.heading}>
          Truyện dành cho bạn
        </Text>
        <StoryResults
          grid
          threeColumns
          stories={stories.data?.pages.flatMap((page) => page.data) ?? []}
          pending={stories.isPending}
          error={stories.error}
          retry={() => {
            void stories.refetch();
          }}
        />
        {stories.hasNextPage && (
          <Action
            label={stories.isFetchingNextPage ? 'Đang tải thêm…' : 'Tải thêm truyện'}
            disabled={stories.isFetchingNextPage}
            onPress={() => {
              void stories.fetchNextPage();
            }}
          />
        )}
      </ScreenContainer>
      <Modal
        visible={filtersOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setFiltersOpen(false)}
      >
        <View style={styles.overlay}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Đóng bộ lọc"
            style={StyleSheet.absoluteFill}
            onPress={() => setFiltersOpen(false)}
          />
          <View
            accessibilityViewIsModal
            style={[
              styles.sheet,
              { paddingBottom: Math.max(insets.bottom, 16), marginTop: insets.top + 24 },
            ]}
          >
            <View style={styles.handle} />
            <View style={styles.sheetHeader}>
              <Pressable
                accessibilityRole="button"
                onPress={() => setFiltersOpen(false)}
                style={styles.sheetAction}
              >
                <Text style={styles.cancel}>Hủy</Text>
              </Pressable>
              <Text accessibilityRole="header" style={styles.sheetTitle}>
                Lọc
              </Text>
              <Pressable
                accessibilityRole="button"
                onPress={applyFilters}
                style={styles.sheetAction}
              >
                <Text style={styles.save}>Lưu lại</Text>
              </Pressable>
            </View>
            <ScrollView
              contentContainerStyle={styles.sheetBody}
              showsVerticalScrollIndicator={false}
            >
              <FilterChoices
                label="Loại truyện"
                value={draft.type}
                options={typeOptions}
                onChange={(value) => setDraft({ ...draft, type: value })}
              />
              {genres.isPending ? (
                <LoadingState label="Đang tải thể loại…" />
              ) : genres.error ? (
                <ErrorState
                  message={safeError(genres.error).message}
                  onRetry={() => {
                    void genres.refetch();
                  }}
                />
              ) : (
                <FilterChoices
                  label="Thể loại"
                  value={draft.genreId}
                  options={genreOptions}
                  onChange={(value) => setDraft({ ...draft, genreId: value })}
                />
              )}
              <FilterChoices
                label="Trạng thái"
                value={draft.status}
                options={[
                  { value: '', label: 'Tất cả' },
                  { value: 'ONGOING', label: 'Đang tiến hành' },
                  { value: 'COMPLETED', label: 'Hoàn thành' },
                ]}
                onChange={(value) => setDraft({ ...draft, status: value })}
              />
              <FilterChoices
                label="Sắp xếp"
                value={draft.sort}
                options={[
                  { value: 'newest', label: 'Mới nhất' },
                  { value: 'updated', label: 'Mới cập nhật' },
                  { value: 'title', label: 'Tên A–Z' },
                ]}
                onChange={(value) => setDraft({ ...draft, sort: value })}
              />
              <Pressable
                accessibilityRole="button"
                style={styles.reset}
                onPress={() => setDraft({ type: '', genreId: '', status: '', sort: 'newest' })}
              >
                <Text style={styles.cancel}>Đặt lại bộ lọc</Text>
              </Pressable>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </>
  );
}

function FilterChoices<T extends string>({
  label,
  value,
  options,
  onChange,
  horizontal = false,
  tabs = false,
}: {
  label: string;
  value: T;
  options: readonly { value: T; label: string }[];
  onChange: (value: T) => void;
  horizontal?: boolean;
  tabs?: boolean;
}) {
  const styles = useStyles();
  const items = options.map((option) => (
    <Pressable
      key={option.value}
      accessibilityRole="button"
      accessibilityLabel={`${label}: ${option.label}`}
      accessibilityState={{ selected: option.value === value }}
      onPress={() => {
        if (option.value !== value) onChange(option.value);
      }}
      style={tabs ? styles.typeTab : [styles.pill, option.value === value && styles.pillSelected]}
    >
      <Text
        style={[
          styles.pillText,
          option.value === value && (tabs ? styles.typeSelected : styles.pillSelectedText),
        ]}
      >
        {option.label}
      </Text>
      {tabs && option.value === value && <View style={styles.underline} />}
    </Pressable>
  ));
  return (
    <View style={{ gap: 12 }}>
      {!tabs && !horizontal && (
        <Text accessibilityRole="header" style={styles.filterHeading}>
          {label}
        </Text>
      )}
      {horizontal ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.pillRow}
        >
          {items}
        </ScrollView>
      ) : (
        <View style={tabs ? styles.typeRow : styles.pillWrap}>{items}</View>
      )}
    </View>
  );
}

function useStyles() {
  const c = useColors();
  return StyleSheet.create({
    overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' },
    sheet: {
      maxHeight: '85%',
      backgroundColor: c.surface,
      borderTopLeftRadius: 26,
      borderTopRightRadius: 26,
      width: '100%',
      maxWidth: 600,
      alignSelf: 'center',
    },
    handle: {
      width: 36,
      height: 4,
      backgroundColor: c.border,
      borderRadius: 4,
      alignSelf: 'center',
      marginTop: 10,
    },
    sheetHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 16,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: c.border,
    },
    sheetAction: { minHeight: 56, minWidth: 65, alignItems: 'center', justifyContent: 'center' },
    sheetTitle: { color: c.ink, fontSize: 19, fontWeight: '700' },
    cancel: { color: c.muted, fontSize: 14 },
    save: { color: c.primaryForeground, fontSize: 14, fontWeight: '700' },
    sheetBody: { padding: 20, gap: 26 },
    filterHeading: { color: c.ink, fontSize: 16, fontWeight: '600' },
    pillRow: { gap: 8 },
    pillWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    pill: {
      minHeight: 44,
      paddingVertical: 12,
      paddingHorizontal: 16,
      borderRadius: 24,
      backgroundColor: c.elevated,
      justifyContent: 'center',
    },
    pillSelected: { backgroundColor: c.primary },
    pillText: { color: c.ink, fontSize: 13 },
    pillSelectedText: { color: c.onPrimary, fontWeight: '600' },
    typeRow: { flexDirection: 'row', gap: 8 },
    typeTab: {
      flex: 1,
      minHeight: 48,
      alignItems: 'center',
      justifyContent: 'center',
      paddingBottom: 8,
    },
    typeSelected: { color: c.primaryForeground, fontWeight: '700' },
    underline: {
      position: 'absolute',
      bottom: 0,
      height: 3,
      width: 24,
      borderRadius: 3,
      backgroundColor: c.primary,
    },
    reset: { minHeight: 44, alignSelf: 'center', justifyContent: 'center', paddingHorizontal: 16 },
    filters: {
      gap: 16,
      paddingBottom: 16,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: c.border,
    },
    filterToggle: {
      alignSelf: 'flex-start',
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      minHeight: 44,
      paddingHorizontal: 13,
      borderRadius: 12,
      backgroundColor: c.surface,
      borderWidth: 1,
      borderColor: c.border,
    },
    filterText: { color: c.primaryForeground, fontSize: 13, fontWeight: '600' },
  });
}

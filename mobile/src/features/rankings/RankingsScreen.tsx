import { useMemo, useState } from 'react';
import { useRouter } from 'expo-router';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Clock3, Eye, Star, Search, Info } from 'lucide-react-native';
import { StoryCover } from '../../components/StoryCover';
import { EmptyState, ErrorState, LoadingState } from '../../components/States';
import { useColors } from '../../lib/theme';
import { safeError } from '../../lib/errors';
import { Action, useUi, typeOptions } from '../stories/ui';
import type { RankedStory, RankingKind, RankingType } from './api';
import { useRankings } from './queries';
const options = [
  { value: 'reads', label: 'Top lượt đọc' },
  { value: 'rating', label: 'Top đánh giá' },
  { value: 'updated', label: 'Mới cập nhật' },
] as const;
const explanations = {
  reads:
    'Lượt mở chương đã ghi nhận từ lịch sử của người đăng nhập. Không tính khách; số liệu giảm khi lịch sử bị xóa.',
  rating:
    'Xếp theo điểm trung bình; cùng điểm ưu tiên truyện có nhiều đánh giá hơn. Chỉ tính truyện đã có đánh giá.',
  updated: 'Những truyện có thông tin hoặc chương vừa được cập nhật trong hệ thống.',
};
const number = (n: number) => n.toLocaleString('vi-VN');
export default function RankingsScreen() {
  const colors = useColors();
  const ui = useUi();
  const styles = useStyles();
  const [showInfo, setShowInfo] = useState(false);

  const router = useRouter(),
    [kind, setKind] = useState<RankingKind>('reads'),
    [type, setType] = useState<RankingType>('');
  const result = useRankings(kind, type),
    allRows = result.data?.pages.flatMap((p) => p.data) ?? [],
    total = result.data?.pages[0]?.pagination.total;
  const seen = new Set<string>();
  const rows = allRows.filter((row) => {
    if (seen.has(row.id)) return false;
    seen.add(row.id);
    return true;
  });
  const fatal = !!result.error && !result.data;
  return (
    <SafeAreaView edges={['top', 'left', 'right', 'bottom']} style={styles.safe}>
      <FlatList
        data={rows}
        keyExtractor={(row) => row.id}
        contentContainerStyle={styles.list}
        refreshing={result.isRefetching && !result.isFetchingNextPage}
        onRefresh={() => void result.refetch()}
        ListHeaderComponent={
          <View style={styles.header}>
            <View style={styles.pageHeading}>
              <Text accessibilityRole="header" style={styles.pageTitle}>
                Xếp hạng
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Tìm kiếm truyện"
                style={styles.iconButton}
                onPress={() => router.push('/search')}
              >
                <Search size={23} color={colors.ink} />
              </Pressable>
            </View>
            <View style={styles.boardTabs}>
              {options.map((option) => (
                <Pressable
                  key={option.value}
                  accessibilityRole="button"
                  accessibilityLabel={`Bảng xếp hạng: ${option.label}`}
                  accessibilityState={{ selected: kind === option.value }}
                  onPress={() => {
                    if (kind !== option.value) {
                      result.resetPagination();
                      setKind(option.value);
                    }
                  }}
                  style={styles.boardTab}
                >
                  <Text style={[styles.boardText, kind === option.value && styles.activeText]}>
                    {option.value === 'reads'
                      ? 'Lượt đọc'
                      : option.value === 'rating'
                        ? 'Đánh giá'
                        : 'Mới cập nhật'}
                  </Text>
                  {kind === option.value && <View style={styles.underline} />}
                </Pressable>
              ))}
            </View>
            <View style={styles.typeTabs}>
              {typeOptions.map((option) => (
                <Pressable
                  key={option.value}
                  accessibilityRole="button"
                  accessibilityLabel={`Loại truyện: ${option.label}`}
                  accessibilityState={{ selected: type === option.value }}
                  onPress={() => {
                    if (type !== option.value) {
                      result.resetPagination();
                      setType(option.value);
                    }
                  }}
                  style={[styles.typeTab, type === option.value && styles.typeActive]}
                >
                  <Text style={[styles.typeText, type === option.value && styles.typeActiveText]}>
                    {option.label}
                  </Text>
                </Pressable>
              ))}
            </View>
            <View style={styles.heading}>
              <View style={styles.headingLabel}>
                <Text accessibilityRole="header" style={styles.sectionTitle}>
                  {options.find((o) => o.value === kind)!.label}
                </Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Cách tính xếp hạng"
                  accessibilityState={{ expanded: showInfo }}
                  style={styles.infoButton}
                  onPress={() => setShowInfo(!showInfo)}
                >
                  <Info size={16} color={colors.muted} />
                </Pressable>
              </View>
              {total !== undefined && !fatal && (
                <Text style={ui.caption}>{number(total)} truyện</Text>
              )}
            </View>
            {showInfo && <Text style={styles.explanation}>{explanations[kind]}</Text>}
          </View>
        }
        ListEmptyComponent={
          result.isPending ? (
            <LoadingState label="Đang tải bảng xếp hạng…" />
          ) : fatal ? (
            <ErrorState
              message={safeError(result.error).message}
              onRetry={() => void result.refetch()}
            />
          ) : (
            <EmptyState
              title={
                kind === 'rating' ? 'Chưa có truyện được đánh giá' : 'Chưa có truyện trong bảng này'
              }
              message="Thử chọn loại truyện khác hoặc quay lại khi có thêm nội dung được xuất bản."
            />
          )
        }
        renderItem={({ item }) => (
          <RankingRow
            story={item}
            kind={kind}
            onPress={() => router.push({ pathname: '/story/[id]', params: { id: item.id } })}
          />
        )}
        ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
        ListFooterComponent={
          <View style={styles.footer}>
            {!!result.error && !!result.data && (
              <ErrorState
                message={safeError(result.error).message}
                onRetry={() =>
                  void (result.isFetchNextPageError ? result.fetchNextPage() : result.refetch())
                }
              />
            )}
            {result.hasNextPage && !result.error && (
              <Action
                label={result.isFetchingNextPage ? 'Đang tải thêm…' : 'Xem thêm thứ hạng'}
                disabled={result.isFetchingNextPage}
                onPress={() => void result.fetchNextPage()}
              />
            )}
            {!!rows.length && !result.hasNextPage && (
              <Text style={[ui.caption, { textAlign: 'center' }]}>
                Bạn đã xem hết bảng xếp hạng này.
              </Text>
            )}
          </View>
        }
      />
    </SafeAreaView>
  );
}
function RankingRow({
  story,
  kind,
  onPress,
}: {
  story: RankedStory;
  kind: RankingKind;
  onPress: () => void;
}) {
  const colors = useColors();
  const styles = useStyles();

  const Icon = kind === 'reads' ? Eye : kind === 'rating' ? Star : Clock3;
  const metric =
    kind === 'reads'
      ? `${number(story.readCount)} lượt đọc ghi nhận`
      : kind === 'rating'
        ? `${story.averageScore?.toLocaleString('vi-VN', { maximumFractionDigits: 2 })}/5 · ${number(story.ratingCount)} đánh giá`
        : `Cập nhật ${new Date(story.updatedAt).toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' })}`;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Hạng ${story.rank}: ${story.title}`}
      onPress={onPress}
      style={styles.card}
    >
      <View style={[styles.rank, story.rank <= 3 && styles.medal]}>
        <Text style={[styles.rankText, story.rank <= 3 && styles.medalText]}>{story.rank}</Text>
      </View>
      <StoryCover url={story.coverUrl} title={story.title} width={70} />
      <View style={styles.info}>
        <Text style={styles.badge}>{story.type === 'NOVEL' ? 'TIỂU THUYẾT' : 'TRUYỆN TRANH'}</Text>
        <Text style={styles.title} numberOfLines={2}>
          {story.title}
        </Text>
        <Text numberOfLines={1} style={styles.author}>
          {story.authorName}
        </Text>
        <View style={styles.metric}>
          <Icon size={14} color={colors.primaryForeground} />
          <Text style={styles.metricText}>{metric}</Text>
        </View>
      </View>
    </Pressable>
  );
}
const useStyles = () => {
  const colors = useColors();
  return useMemo(
    () =>
      StyleSheet.create({
        safe: { flex: 1, backgroundColor: colors.background },
        list: { padding: 16, paddingBottom: 32, width: '100%', maxWidth: 640, alignSelf: 'center' },
        header: { gap: 12, paddingBottom: 8 },
        pageHeading: {
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
        },
        pageTitle: { color: colors.ink, fontSize: 27, fontWeight: '700', letterSpacing: -0.6 },
        iconButton: { width: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
        boardTabs: {
          flexDirection: 'row',
          borderBottomWidth: StyleSheet.hairlineWidth,
          borderBottomColor: colors.border,
        },
        boardTab: {
          flex: 1,
          minHeight: 48,
          alignItems: 'center',
          justifyContent: 'center',
          paddingBottom: 10,
        },
        boardText: { color: colors.muted, fontSize: 14 },
        activeText: { color: colors.ink, fontWeight: '700' },
        underline: {
          position: 'absolute',
          bottom: 0,
          width: 26,
          height: 3,
          borderRadius: 3,
          backgroundColor: colors.primary,
        },
        typeTabs: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
        typeTab: {
          minHeight: 44,
          paddingHorizontal: 15,
          paddingVertical: 12,
          borderRadius: 24,
          backgroundColor: colors.elevated,
          justifyContent: 'center',
        },
        typeActive: { backgroundColor: colors.primarySoft },
        typeText: { color: colors.muted, fontSize: 12 },
        typeActiveText: { color: colors.primaryForeground, fontWeight: '600' },
        headingLabel: { flexDirection: 'row', alignItems: 'center', flex: 1 },
        sectionTitle: { color: colors.ink, fontSize: 16, fontWeight: '600' },
        infoButton: { width: 40, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
        explanation: { color: colors.muted, fontSize: 12, lineHeight: 19 },
        heading: {
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 8,
        },
        card: {
          backgroundColor: colors.surface,
          borderWidth: 0,
          borderColor: colors.border,
          borderRadius: 16,
          padding: 12,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 10,
        },
        rank: {
          width: 22,
          height: 34,
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
          borderRadius: 10,
        },
        rankText: { fontSize: 20, fontWeight: '700', color: colors.muted },
        medal: { backgroundColor: 'transparent' },
        medalText: { color: colors.primaryForeground },
        info: { flex: 1, minWidth: 0, gap: 6 },
        badge: {
          fontSize: 9,
          fontWeight: '700',
          letterSpacing: 0.6,
          color: colors.primaryForeground,
        },
        title: { fontSize: 15, lineHeight: 21, fontWeight: '700', color: colors.ink },
        author: { fontSize: 12, color: colors.muted },
        metric: { flexDirection: 'row', gap: 5, alignItems: 'center' },
        metricText: {
          flex: 1,
          fontSize: 11,
          lineHeight: 17,
          color: colors.primaryForeground,
          fontWeight: '600',
        },
        footer: { paddingTop: 18, gap: 12 },
      }),
    [colors],
  );
};

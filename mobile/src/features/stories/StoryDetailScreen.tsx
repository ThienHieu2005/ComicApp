import { useMemo, useRef, useState, type RefObject } from 'react';
import { Link, useLocalSearchParams, useRouter } from 'expo-router';
import { Image, ScrollView, StyleSheet, Text, View, Pressable, Share } from 'react-native';
import {
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  LockKeyhole,
  Share2,
  BookOpen,
  Star,
  MessageCircle,
} from 'lucide-react-native';
import { ScreenContainer } from '../../components/ScreenContainer';
import { StoryCover } from '../../components/StoryCover';
import { EmptyState, ErrorState, LoadingState } from '../../components/States';
import { safeError } from '../../lib/errors';
import { useColors } from '../../lib/theme';
import { isUuid, type Story } from './api';
import { useChapters, useStory } from './queries';
import { useDetailRatings, useDetailComments, useRelatedStories } from './detail-queries';
import { Action, useUi } from './ui';
import { FavoriteButton } from '../library/FavoriteButton';
import { Author } from '../feedback/shared';
import { RatingStars } from '../feedback/RatingStars';

const DETAIL_RATING_GOLD = '#F2A93B';

type ChaptersQuery = ReturnType<typeof useChapters>;
export default function StoryDetailScreen() {
  const colors = useColors(),
    ui = useUi(),
    styles = useStyles();
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter(),
    scrollRef = useRef<ScrollView>(null);
  const [scrolled, setScrolled] = useState(false),
    [shareError, setShareError] = useState(false);
  const story = useStory(id),
    chapters = useChapters(id, !!story.data && !story.error);
  const first = chapters.data?.pages[0]?.data[0],
    content = story.data;
  const read = (chapterId: string) =>
    router.push({ pathname: '/reader/[id]', params: { id: chapterId, storyId: id } });
  return (
    <ScreenContainer
      edgeToEdge
      scrollRef={scrollRef}
      onScroll={(event) => {
        const next = event.nativeEvent.contentOffset.y > 180;
        setScrolled((old) => (old === next ? old : next));
      }}
      header={
        <View style={styles.toolbar}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Quay lại"
            style={styles.iconButton}
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/explore'))}
          >
            <ChevronLeft color={colors.ink} size={25} />
          </Pressable>
          <Text style={styles.toolbarTitle} numberOfLines={1}>
            {scrolled && content ? content.title : 'Chi tiết truyện'}
          </Text>
          {content && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Chia sẻ truyện"
              style={styles.iconButton}
              onPress={() => {
                setShareError(false);
                void Share.share({
                  title: content.title,
                  message: `${content.title} — ${content.authorName}\nKhám phá trên ComicApp.`,
                }).catch(() => setShareError(true));
              }}
            >
              <Share2 size={22} color={colors.ink} />
            </Pressable>
          )}
        </View>
      }
      footer={
        content && !story.error ? (
          <View style={styles.dock}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Bắt đầu đọc"
              accessibilityState={{ disabled: !first || chapters.isPending || !!chapters.error }}
              disabled={!first || chapters.isPending || !!chapters.error}
              onPress={() => {
                if (first) read(first.id);
              }}
              style={[styles.readButton, (!first || !!chapters.error) && { opacity: 0.4 }]}
            >
              <BookOpen color={colors.onPrimary} size={19} />
              <Text style={styles.readText}>Bắt đầu đọc</Text>
            </Pressable>
            <FavoriteButton storyId={id} compact />
          </View>
        ) : undefined
      }
      refreshing={story.isRefetching || chapters.isRefetching}
      onRefresh={
        isUuid(id)
          ? () => {
              void story.refetch();
              if (content) void chapters.refetch();
            }
          : undefined
      }
    >
      {shareError && (
        <Text accessibilityRole="alert" style={[ui.body, { padding: 16 }]}>
          Chưa mở được chia sẻ. Vui lòng thử lại.
        </Text>
      )}
      {!isUuid(id) ? (
        <ErrorState message="Liên kết không hợp lệ. ID cần có định dạng UUID." />
      ) : story.isPending ? (
        <LoadingState label="Đang tải thông tin truyện…" />
      ) : story.error ? (
        <ErrorState
          message={safeError(story.error).message}
          onRetry={() => {
            void story.refetch();
          }}
        />
      ) : content ? (
        <BookDetail
          key={id}
          story={content}
          chapters={chapters}
          read={read}
          scrollRef={scrollRef}
        />
      ) : null}
    </ScreenContainer>
  );
}
function BookDetail({
  story,
  chapters,
  read,
  scrollRef,
}: {
  story: Story;
  chapters: ChaptersQuery;
  read: (id: string) => void;
  scrollRef: RefObject<ScrollView | null>;
}) {
  const colors = useColors(),
    styles = useStyles(),
    router = useRouter();
  const [expanded, setExpanded] = useState(false),
    [descriptionOpen, setDescriptionOpen] = useState(false),
    [failedCover, setFailedCover] = useState<string>();
  const chaptersY = useRef(0),
    sheetY = useRef(0);
  const ratings = useDetailRatings(story.id, true),
    comments = useDetailComments(story.id, true),
    related = useRelatedStories(story);
  const total = chapters.data?.pages[0]?.pagination.total;
  const all = chapters.data?.pages.flatMap((page) => page.data) ?? [];
  const rows = expanded ? all : all.slice(0, 3);
  const summary = ratings.data?.summary;
  const feedback = () =>
    router.push({ pathname: '/feedback/[id]', params: { id: story.id, title: story.title } });
  const others = (related.data?.data ?? []).filter((item) => item.id !== story.id).slice(0, 5);
  return (
    <>
      <View style={styles.hero}>
        {story.coverUrl &&
          /^https?:\/\//i.test(story.coverUrl) &&
          failedCover !== story.coverUrl && (
            <Image
              source={{ uri: story.coverUrl }}
              blurRadius={24}
              resizeMode="cover"
              style={StyleSheet.absoluteFill}
              onError={() => setFailedCover(story.coverUrl!)}
              accessible={false}
            />
          )}
        <View style={[StyleSheet.absoluteFill, { backgroundColor: '#051A0DB8' }]} />
        <View style={styles.heroRow}>
          <StoryCover url={story.coverUrl} title={story.title} width={108} />
          <View style={styles.heroInfo}>
            <Text accessibilityRole="header" style={styles.title}>
              {story.title}
            </Text>
            <Text style={styles.author}>{story.authorName}</Text>
            <Text style={styles.type}>
              {story.type === 'NOVEL' ? 'Tiểu thuyết' : 'Truyện tranh'}
            </Text>
          </View>
        </View>
      </View>
      <View
        style={styles.sheet}
        onLayout={(event) => {
          sheetY.current = event.nativeEvent.layout.y;
        }}
      >
        <View style={styles.stats}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Danh sách chương"
            style={styles.stat}
            onPress={() => {
              setExpanded(true);
              scrollRef.current?.scrollTo({
                y: sheetY.current + chaptersY.current,
                animated: true,
              });
            }}
          >
            <Text style={styles.statValue}>
              {!chapters.error && total !== undefined ? total.toLocaleString('vi-VN') : '—'}
            </Text>
            <Text style={styles.statLabel}>Chương</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Xem đánh giá truyện"
            onPress={feedback}
            style={[styles.stat, styles.statMiddle]}
          >
            <View style={styles.ratingLine}>
              <Text style={styles.statValue}>
                {summary?.averageScore != null
                  ? summary.averageScore.toLocaleString('vi-VN', { maximumFractionDigits: 1 })
                  : '—'}
              </Text>
              <Star size={18} color={DETAIL_RATING_GOLD} fill={DETAIL_RATING_GOLD} />
            </View>
            <Text style={styles.statLabel}>
              {summary ? `${summary.totalRatings} đánh giá ›` : 'Đánh giá ›'}
            </Text>
          </Pressable>
          <View style={styles.stat}>
            <Text style={[styles.statValue, { fontSize: 18 }]}>
              {story.status === 'COMPLETED' ? 'Full' : 'Đang ra'}
            </Text>
            <Text style={styles.statLabel}>Trạng thái</Text>
          </View>
        </View>
        <View style={styles.section}>
          <View style={styles.tags}>
            {story.genres.map((genre) => (
              <Link
                key={genre.id}
                href={{ pathname: '/explore', params: { genreId: genre.id } }}
                style={styles.genre}
              >
                #{genre.name}
              </Link>
            ))}
          </View>
          <Text style={styles.description} numberOfLines={descriptionOpen ? undefined : 4}>
            {story.description || 'Chưa có mô tả.'}
          </Text>
          {story.description.length > 160 && (
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ expanded: descriptionOpen }}
              onPress={() => setDescriptionOpen((old) => !old)}
              style={styles.expand}
            >
              <Text style={styles.muted}>
                {descriptionOpen ? 'Thu gọn mô tả' : 'Xem thêm mô tả'}
              </Text>
              <ChevronDown size={16} color={colors.muted} />
            </Pressable>
          )}
        </View>
        <View
          style={styles.section}
          onLayout={(event) => {
            chaptersY.current = event.nativeEvent.layout.y;
          }}
        >
          <Text accessibilityRole="header" style={styles.sectionTitle}>
            Chương{total !== undefined && !chapters.error ? ` (${total})` : ''}
          </Text>
          {total !== undefined && !chapters.error && (
            <Text style={styles.muted}>{total} chương đã xuất bản</Text>
          )}
          {chapters.isPending ? (
            <LoadingState label="Đang tải danh sách chương…" />
          ) : chapters.error ? (
            <ErrorState
              message={safeError(chapters.error).message}
              onRetry={() => {
                void chapters.refetch();
              }}
            />
          ) : total === 0 ? (
            <EmptyState
              title="Chưa có chương được xuất bản"
              message="Hãy quay lại sau để bắt đầu câu chuyện này."
            />
          ) : (
            rows.map((chapter) => (
              <Pressable
                accessibilityRole="button"
                key={chapter.id}
                style={styles.chapterRow}
                accessibilityLabel={`Chương ${chapter.chapterNumber} · ${chapter.title}${chapter.isVip ? ` · VIP ${chapter.coinPrice ?? 10} Coin` : ''}`}
                onPress={() => read(chapter.id)}
              >
                <View style={{ flex: 1, gap: 9 }}>
                  <Text
                    style={styles.chapterTitle}
                  >{`Chương ${chapter.chapterNumber} · ${chapter.title}${chapter.isVip ? ` · VIP ${chapter.coinPrice ?? 10} Coin` : ''}`}</Text>
                  <Text style={styles.muted}>
                    {new Date(chapter.createdAt).toLocaleDateString('vi-VN')}
                  </Text>
                </View>
                {chapter.isVip ? (
                  <LockKeyhole size={18} color={colors.gold} />
                ) : (
                  <ChevronRight size={18} color={colors.muted} />
                )}
              </Pressable>
            ))
          )}
          {!expanded && all.length > 3 && (
            <Pressable
              accessibilityRole="button"
              style={styles.allChapters}
              onPress={() => setExpanded(true)}
            >
              <ChevronDown size={18} color={colors.muted} />
              <Text style={styles.muted}>Xem tất cả tập</Text>
            </Pressable>
          )}
          {chapters.hasNextPage && (
            <Action
              label={chapters.isFetchingNextPage ? 'Đang tải thêm…' : 'Tải thêm chương'}
              disabled={chapters.isFetchingNextPage}
              onPress={() => {
                setExpanded(true);
                void chapters.fetchNextPage();
              }}
            />
          )}
        </View>
        <View style={styles.section}>
          <View style={styles.sectionHeading}>
            <Text accessibilityRole="header" style={styles.sectionTitle}>
              Bình luận
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Đánh giá và bình luận"
              onPress={feedback}
              style={styles.more}
            >
              <Text style={styles.muted}>Xem tất cả ›</Text>
            </Pressable>
          </View>
          {summary ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Viết và xem đánh giá"
              onPress={feedback}
              style={styles.ratingCard}
            >
              <Text style={styles.bigScore}>
                {summary.averageScore === null
                  ? '—'
                  : summary.averageScore.toLocaleString('vi-VN', { maximumFractionDigits: 1 })}
              </Text>
              <View style={{ gap: 8 }}>
                <RatingStars score={summary.averageScore ?? 0} size={22} color={DETAIL_RATING_GOLD} />
                <Text style={styles.muted}>{summary.totalRatings} người đánh giá</Text>
              </View>
              <ChevronRight size={19} color={colors.muted} />
            </Pressable>
          ) : (
            <Text style={styles.muted}>
              {ratings.isPending
                ? 'Đang tải đánh giá…'
                : 'Chưa tải được đánh giá. Nhấn Xem tất cả để thử lại.'}
            </Text>
          )}
          {ratings.data?.data
            .filter((rating) => rating.reviewText)
            .slice(0, 2)
            .map((rating) => (
              <Pressable
                key={rating.id}
                accessibilityRole="button"
                accessibilityLabel={`Xem đánh giá của ${rating.user.displayName}`}
                onPress={feedback}
                style={{
                  gap: 12,
                  paddingVertical: 16,
                  borderBottomWidth: 0.5,
                  borderBottomColor: colors.border,
                }}
              >
                <Author user={rating.user} score={rating.score} />
                <Text style={styles.description} numberOfLines={3}>
                  {rating.reviewText}
                </Text>
                <Text style={styles.muted}>
                  {new Date(rating.createdAt).toLocaleDateString('vi-VN')}
                </Text>
              </Pressable>
            ))}
          {comments.data?.data.length ? (
            <View style={{ gap: 16 }}>
              {comments.data.data.slice(0, 3).map((comment) => (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Xem bình luận của ${comment.user.displayName}`}
                  key={comment.id}
                  onPress={feedback}
                  style={{
                    gap: 12,
                    paddingVertical: 16,
                    borderBottomWidth: 0.5,
                    borderBottomColor: colors.border,
                  }}
                >
                  <Author user={comment.user} />
                  <Text style={styles.description} numberOfLines={4}>
                    {comment.content}
                  </Text>
                  <View style={styles.sectionHeading}>
                    <Text style={styles.muted}>
                      {new Date(comment.createdAt).toLocaleDateString('vi-VN')}
                    </Text>
                    <MessageCircle size={18} color={colors.muted} />
                  </View>
                </Pressable>
              ))}
            </View>
          ) : (
            <Text style={styles.muted}>
              {comments.isPending
                ? 'Đang tải bình luận…'
                : comments.error
                  ? 'Chưa tải được bình luận.'
                  : 'Chưa có bình luận. Hãy chia sẻ cảm nhận đầu tiên.'}
            </Text>
          )}
        </View>
        {!!others.length && (
          <View style={styles.section}>
            <Text accessibilityRole="header" style={styles.sectionTitle}>
              Tác phẩm tương tự
            </Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: 12 }}
            >
              {others.map((item) => (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Xem ${item.title}`}
                  onPress={() => router.push({ pathname: '/story/[id]', params: { id: item.id } })}
                  key={item.id}
                  style={{ width: 100, gap: 7 }}
                >
                  <StoryCover url={item.coverUrl} title={item.title} width={100} />
                  <Text numberOfLines={2} style={styles.relatedTitle}>
                    {item.title}
                  </Text>
                  <Text style={styles.muted} numberOfLines={1}>
                    {item.authorName}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
          </View>
        )}
      </View>
    </>
  );
}
const useStyles = () => {
  const colors = useColors();
  return useMemo(
    () =>
      StyleSheet.create({
        toolbar: {
          width: '100%',
          maxWidth: 600,
          alignSelf: 'center',
          flexDirection: 'row',
          alignItems: 'center',
          gap: 8,
          minHeight: 54,
          paddingHorizontal: 8,
          backgroundColor: colors.surface,
        },
        iconButton: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
        toolbarTitle: { flex: 1, color: colors.ink, fontSize: 16, fontWeight: '700' },
        hero: { minHeight: 230, backgroundColor: colors.brandDeep, overflow: 'hidden' },
        heroRow: {
          padding: 20,
          paddingTop: 22,
          paddingBottom: 42,
          flexDirection: 'row',
          gap: 18,
          alignItems: 'center',
        },
        heroInfo: { flex: 1, gap: 15 },
        title: { fontSize: 22, lineHeight: 30, color: '#FFFFFF', fontWeight: '700' },
        author: { color: '#EEEEF4', fontSize: 15 },
        type: {
          color: '#FFFFFF',
          fontSize: 11,
          backgroundColor: '#FFFFFF20',
          paddingHorizontal: 10,
          paddingVertical: 6,
          borderRadius: 6,
          alignSelf: 'flex-start',
          overflow: 'hidden',
        },
        sheet: {
          backgroundColor: colors.surface,
          borderTopLeftRadius: 24,
          borderTopRightRadius: 24,
          marginTop: -22,
          overflow: 'hidden',
        },
        stats: {
          flexDirection: 'row',
          paddingVertical: 20,
          borderBottomWidth: 7,
          borderBottomColor: colors.background,
        },
        stat: { flex: 1, gap: 7, alignItems: 'center', justifyContent: 'center', minHeight: 62 },
        statMiddle: { borderLeftWidth: 1, borderRightWidth: 1, borderColor: colors.border },
        statValue: { color: colors.ink, fontSize: 25, fontWeight: '700' },
        statLabel: { color: colors.muted, fontSize: 11 },
        ratingLine: { flexDirection: 'row', alignItems: 'center', gap: 5 },
        section: {
          padding: 18,
          gap: 15,
          borderBottomWidth: 7,
          borderBottomColor: colors.background,
        },
        sectionTitle: { color: colors.ink, fontSize: 19, fontWeight: '700', flexShrink: 1 },
        sectionHeading: {
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
        },
        tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
        genre: {
          color: colors.ink,
          backgroundColor: colors.background,
          borderRadius: 24,
          paddingVertical: 10,
          paddingHorizontal: 14,
          overflow: 'hidden',
          fontSize: 12,
          fontWeight: '600',
        },
        description: { color: colors.ink, fontSize: 15, lineHeight: 26 },
        muted: { color: colors.muted, fontSize: 12, lineHeight: 19 },
        expand: {
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'flex-end',
          gap: 6,
          minHeight: 36,
        },
        chapterRow: {
          flexDirection: 'row',
          alignItems: 'center',
          gap: 14,
          borderBottomWidth: 1,
          borderBottomColor: colors.border,
          paddingVertical: 16,
          minHeight: 70,
        },
        chapterTitle: { color: colors.ink, fontSize: 15, lineHeight: 23 },
        allChapters: {
          flexDirection: 'row',
          gap: 7,
          borderWidth: 1,
          borderColor: colors.border,
          borderRadius: 28,
          paddingHorizontal: 20,
          paddingVertical: 10,
          minHeight: 44,
          alignSelf: 'center',
          alignItems: 'center',
        },
        more: { minHeight: 44, justifyContent: 'center', flexShrink: 1 },
        ratingCard: {
          flexDirection: 'row',
          alignItems: 'center',
          gap: 16,
          backgroundColor: colors.background,
          padding: 18,
          borderRadius: 16,
        },
        bigScore: { fontSize: 38, fontWeight: '700', color: colors.ink },
        commentCard: {
          width: 280,
          padding: 16,
          backgroundColor: colors.background,
          borderRadius: 16,
          gap: 16,
          justifyContent: 'space-between',
        },
        relatedTitle: { color: colors.ink, fontSize: 12, lineHeight: 18 },
        dock: { flexDirection: 'row', alignItems: 'center', gap: 12 },
        readButton: {
          flex: 1,
          minHeight: 52,
          borderRadius: 28,
          backgroundColor: colors.primary,
          alignItems: 'center',
          justifyContent: 'center',
          flexDirection: 'row',
          gap: 9,
          paddingHorizontal: 15,
        },
        readText: { color: colors.onPrimary, fontSize: 16, fontWeight: '700' },
      }),
    [colors],
  );
};

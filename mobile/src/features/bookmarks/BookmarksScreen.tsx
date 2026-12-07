import { useRef, useState } from 'react';
import { Link, useRouter } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { Bookmark as BookmarkIcon, ArrowLeft, Play, Trash2 } from 'lucide-react-native';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ScreenContainer } from '../../components/ScreenContainer';
import { StoryCover } from '../../components/StoryCover';
import { EmptyState, ErrorState, LoadingState } from '../../components/States';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { useColors } from '../../lib/theme';
import { safeError } from '../../lib/errors';
import { Action, useUi } from '../stories/ui';
import { usePrivateScope } from '../library/session';
import { useBookmarks } from './queries';
import { bookmarkApi, type Bookmark } from './api';

export default function BookmarksScreen() {
  const ui = useUi();

  const scope = usePrivateScope();
  if (!scope.userId)
    return (
      <ScreenContainer header={<BookmarkHeader />}>
        <EmptyState
          title="Giữ lại những trang bạn yêu thích"
          message="Đăng nhập để lưu chương và mở lại vị trí đã đánh dấu."
        />
        <Link href={{ pathname: '/login', params: { next: '/bookmarks' } }} style={ui.action}>
          Đăng nhập
        </Link>
      </ScreenContainer>
    );
  return <ActiveBookmarks key={`${scope.userId}:${scope.epoch}`} />;
}
function ActiveBookmarks() {
  const colors = useColors();
  const query = useBookmarks(),
    { scope } = query,
    cache = useQueryClient(),
    router = useRouter();
  const [remove, setRemove] = useState<Bookmark | null>(null),
    [error, setError] = useState('');
  const lock = useRef(false);
  const deletion = useMutation({
    mutationKey: [...scope.prefix, 'bookmark-delete'],
    retry: false,
    mutationFn: (id: string) => scope.run((signal) => bookmarkApi.remove(id, signal)),
    onSettled: async () => {
      if (scope.active())
        await cache.invalidateQueries({ queryKey: [...scope.prefix, 'bookmarks'] });
    },
  });
  async function confirm() {
    if (!remove || lock.current || !scope.active()) return;
    lock.current = true;
    setError('');
    try {
      await deletion.mutateAsync(remove.id);
      if (scope.active()) setRemove(null);
    } catch (e) {
      if (scope.active()) {
        setRemove(null);
        setError(safeError(e).message);
      }
    } finally {
      lock.current = false;
    }
  }
  const entries = query.data?.pages.flatMap((p) => p.data) ?? [];
  return (
    <ScreenContainer
      header={<BookmarkHeader />}
      refreshing={query.isRefetching}
      onRefresh={() => {
        void query.refetch();
      }}
    >
      {!query.isPending && !query.error && entries.length > 0 && (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
          <BookmarkIcon size={14} color={colors.primaryForeground} />
          <Text style={{ color: colors.muted, fontSize: 12 }}>
            {query.data?.pages[0]?.pagination.total ?? entries.length} dấu trang đã lưu
          </Text>
        </View>
      )}
      {error ? <ErrorState message={error} /> : null}
      {query.isPending ? (
        <LoadingState label="Đang tải dấu trang…" />
      ) : query.error ? (
        <ErrorState
          message={safeError(query.error).message}
          onRetry={() => {
            void query.refetch();
          }}
        />
      ) : entries.length === 0 ? (
        <EmptyState
          title="Chưa có dấu trang"
          message="Khi đọc NOVEL hoặc COMIC, nhấn Đánh dấu chương để lưu lại vị trí."
        />
      ) : (
        entries.map((item) => (
          <View
            key={item.id}
            style={{ backgroundColor: colors.surface, borderRadius: 18, padding: 14, gap: 12 }}
          >
            <View style={{ flexDirection: 'row', gap: 13 }}>
              <StoryCover
                url={item.story?.coverUrl}
                title={item.story?.title ?? 'Dấu trang'}
                width={62}
              />
              <View style={{ flex: 1, gap: 6 }}>
                <Text
                  style={{
                    color: colors.primaryForeground,
                    fontSize: 10,
                    fontWeight: '600',
                    letterSpacing: 0.6,
                  }}
                >
                  {!item.story
                    ? 'KHÔNG KHẢ DỤNG'
                    : item.story.type === 'COMIC'
                      ? 'TRUYỆN TRANH'
                      : 'TIỂU THUYẾT'}
                </Text>
                <Text
                  numberOfLines={2}
                  style={{ color: colors.ink, fontSize: 15, fontWeight: '600', lineHeight: 21 }}
                >
                  {item.story?.title ?? 'Nội dung không còn công khai'}
                </Text>
                <Text
                  numberOfLines={2}
                  style={{ color: colors.muted, fontSize: 12, lineHeight: 18 }}
                >
                  {item.chapter
                    ? `Chương ${item.chapter.chapterNumber} · ${item.chapter.title}`
                    : 'Chương không còn khả dụng.'}
                </Text>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Xóa dấu trang ${item.chapter?.title ?? item.id}`}
                onPress={() => {
                  setRemove(item);
                  setError('');
                }}
                hitSlop={4}
                style={{
                  width: 44,
                  height: 44,
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginRight: -6,
                  marginTop: -6,
                }}
              >
                <Trash2 size={17} color={colors.muted} />
              </Pressable>
            </View>
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: 8,
                borderTopWidth: 1,
                borderTopColor: colors.border,
                paddingTop: 10,
              }}
            >
              <Text style={{ color: colors.muted, fontSize: 11, flexShrink: 1 }}>
                {item.available
                  ? item.pageNumber !== null
                    ? `Trang ảnh ${item.pageNumber}`
                    : item.textOffset
                      ? 'Đã lưu vị trí đoạn văn'
                      : 'Đầu chương'
                  : 'Bạn vẫn có thể xóa dấu trang này'}
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Đọc dấu trang ${item.chapter?.title ?? item.id}`}
                accessibilityState={{ disabled: !item.available }}
                disabled={!item.available}
                onPress={() => {
                  if (scope.active())
                    router.push({
                      pathname: '/reader/[id]',
                      params: { id: item.chapterId, storyId: item.storyId, bookmarkId: item.id },
                    });
                }}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 5,
                  borderRadius: 22,
                  backgroundColor: colors.primarySoft,
                  minHeight: 44,
                  paddingHorizontal: 13,
                  opacity: item.available ? 1 : 0.4,
                }}
              >
                <Play color={colors.primaryForeground} size={13} />
                <Text style={{ color: colors.primaryForeground, fontSize: 12, fontWeight: '600' }}>
                  Đọc tiếp
                </Text>
              </Pressable>
            </View>
          </View>
        ))
      )}

      {query.hasNextPage && (
        <Action
          label={query.isFetchingNextPage ? 'Đang tải thêm…' : 'Tải thêm dấu trang'}
          disabled={query.isFetchingNextPage}
          onPress={() => {
            void query.fetchNextPage();
          }}
        />
      )}
      <ConfirmDialog
        visible={!!remove}
        title="Xóa dấu trang này?"
        message="Chỉ xóa dấu trang. Nội dung và vị trí Tiếp tục đọc vẫn được giữ nguyên."
        busy={deletion.isPending}
        onCancel={() => setRemove(null)}
        onConfirm={() => {
          void confirm();
        }}
      />
    </ScreenContainer>
  );
}

function BookmarkHeader() {
  const colors = useColors();
  const router = useRouter();
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 12,
        paddingVertical: 8,
      }}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Về tài khoản"
        onPress={() => (router.canGoBack() ? router.back() : router.replace('/profile'))}
        style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}
      >
        <ArrowLeft size={22} color={colors.ink} />
      </Pressable>
      <Text
        accessibilityRole="header"
        style={{ color: colors.ink, fontSize: 18, fontWeight: '600' }}
      >
        Dấu trang
      </Text>
      <View style={{ width: 44 }} />
    </View>
  );
}

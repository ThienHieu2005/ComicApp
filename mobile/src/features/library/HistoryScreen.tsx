import { useCallback, useRef, useState } from 'react';
import { Redirect, useFocusEffect, useRouter } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ScreenContainer } from '../../components/ScreenContainer';
import { ArrowLeft, Trash2, Play, Clock3 } from 'lucide-react-native';
import { useColors } from '../../lib/theme';
import { StoryCover } from '../../components/StoryCover';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { EmptyState, ErrorState, LoadingState } from '../../components/States';
import { Action } from '../stories/ui';
import { safeError } from '../../lib/errors';
import { libraryApi, type History } from './api';
import { useReadingList } from './queries';
import { usePrivateScope } from './session';
export default function HistoryScreen() {
  const scope = usePrivateScope();
  return scope.userId ? (
    <ActiveHistory key={`${scope.userId}:${scope.epoch}`} />
  ) : (
    <Redirect href={{ pathname: '/login', params: { next: '/history' } }} />
  );
}
function ActiveHistory() {
  const colors = useColors();

  const query = useReadingList('history');
  const router = useRouter();
  const client = useQueryClient();
  const [confirm, setConfirm] = useState(false);
  const lock = useRef(false);
  const mutation = useMutation({
    mutationKey: [...query.scope.prefix, 'history-clear'],
    mutationFn: () => query.scope.run((signal) => libraryApi.clearHistory(signal)),
    onSettled: async () => {
      if (query.scope.active())
        await client.invalidateQueries({ queryKey: [...query.scope.prefix, 'history'] });
      lock.current = false;
    },
  });
  const refetch = query.refetch;
  useFocusEffect(
    useCallback(() => {
      void refetch();
    }, [refetch]),
  );
  const entries = (query.data?.pages.flatMap((page) => page.data) ?? []) as History[];
  return (
    <ScreenContainer
      header={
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
            Lịch sử đọc
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Xóa lịch sử đọc"
            disabled={query.isPending || mutation.isPending}
            onPress={() => setConfirm(true)}
            style={{
              width: 44,
              height: 44,
              alignItems: 'center',
              justifyContent: 'center',
              opacity: mutation.isPending ? 0.35 : 1,
            }}
          >
            <Trash2 size={19} color={colors.muted} />
          </Pressable>
        </View>
      }
      refreshing={query.isRefetching}
      onRefresh={() => {
        void query.refetch();
      }}
    >
      {query.isPending ? (
        <LoadingState label="Đang tải lịch sử…" />
      ) : query.error ? (
        <ErrorState
          message={safeError(query.error).message}
          onRetry={() => {
            void query.refetch();
          }}
        />
      ) : entries.length === 0 ? (
        <EmptyState
          title="Chưa có lịch sử đọc"
          message="Những chương bạn đã mở khi đăng nhập sẽ xuất hiện tại đây."
        />
      ) : (
        <>
          {entries.map((entry, index) => {
            const date = new Date(entry.readAt);
            const previous = index ? new Date(entries[index - 1].readAt) : null;
            const newDay = !previous || previous.toDateString() !== date.toDateString();
            const today = new Date();
            const yesterday = new Date();
            yesterday.setDate(today.getDate() - 1);
            const day =
              date.toDateString() === today.toDateString()
                ? 'Hôm nay'
                : date.toDateString() === yesterday.toDateString()
                  ? 'Hôm qua'
                  : date.toLocaleDateString('vi-VN');
            return (
              <View key={entry.id} style={{ gap: 12 }}>
                {newDay && (
                  <Text
                    style={{
                      color: colors.muted,
                      fontSize: 12,
                      fontWeight: '600',
                      marginTop: index ? 8 : 0,
                    }}
                  >
                    {day}
                  </Text>
                )}
                <View
                  style={{
                    flexDirection: 'row',
                    gap: 14,
                    backgroundColor: colors.surface,
                    borderRadius: 18,
                    padding: 14,
                  }}
                >
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Xem truyện ${entry.story.title}`}
                    onPress={() =>
                      router.push({ pathname: '/story/[id]', params: { id: entry.storyId } })
                    }
                  >
                    <StoryCover url={entry.story.coverUrl} title={entry.story.title} width={68} />
                  </Pressable>
                  <View style={{ flex: 1, gap: 7, justifyContent: 'space-between' }}>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`Chi tiết ${entry.story.title}`}
                      onPress={() =>
                        router.push({ pathname: '/story/[id]', params: { id: entry.storyId } })
                      }
                    >
                      <Text
                        numberOfLines={2}
                        style={{
                          color: colors.ink,
                          fontSize: 15,
                          fontWeight: '600',
                          lineHeight: 21,
                        }}
                      >
                        {entry.story.title}
                      </Text>
                    </Pressable>
                    <Text
                      numberOfLines={2}
                      style={{ color: colors.muted, fontSize: 12, lineHeight: 18 }}
                    >
                      Chương {entry.chapter.chapterNumber} · {entry.chapter.title}
                    </Text>
                    <View
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        flexWrap: 'wrap',
                        gap: 8,
                      }}
                    >
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                        <Clock3 size={12} color={colors.muted} />
                        <Text style={{ color: colors.muted, fontSize: 11 }}>
                          {date.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}
                        </Text>
                      </View>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`Đọc lại chương ${entry.chapter.chapterNumber}`}
                        onPress={() =>
                          router.push({
                            pathname: '/reader/[id]',
                            params: { id: entry.chapterId, storyId: entry.storyId },
                          })
                        }
                        style={{
                          flexDirection: 'row',
                          gap: 5,
                          alignItems: 'center',
                          justifyContent: 'center',
                          minHeight: 44,
                          paddingHorizontal: 12,
                          borderRadius: 22,
                          backgroundColor: colors.primarySoft,
                        }}
                      >
                        <Play size={13} color={colors.primaryForeground} />
                        <Text
                          style={{
                            color: colors.primaryForeground,
                            fontSize: 12,
                            fontWeight: '600',
                          }}
                        >
                          Đọc lại
                        </Text>
                      </Pressable>
                    </View>
                  </View>
                </View>
              </View>
            );
          })}
        </>
      )}
      {mutation.error && <ErrorState message={safeError(mutation.error).message} />}
      {query.hasNextPage && (
        <Action
          label={query.isFetchingNextPage ? 'Đang tải thêm…' : 'Tải thêm lịch sử'}
          disabled={query.isFetchingNextPage}
          onPress={() => {
            void query.fetchNextPage();
          }}
        />
      )}
      <ConfirmDialog
        visible={confirm}
        title="Xóa toàn bộ lịch sử đọc?"
        message="Chỉ lịch sử bị xóa. Giá sách và tiến độ đọc sẽ được giữ lại."
        onCancel={() => setConfirm(false)}
        onConfirm={() => {
          setConfirm(false);
          if (!lock.current) {
            lock.current = true;
            mutation.mutate();
          }
        }}
      />
    </ScreenContainer>
  );
}

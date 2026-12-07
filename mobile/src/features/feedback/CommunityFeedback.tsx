import { Link } from 'expo-router';
import { Text, View } from 'react-native';
import { useInfiniteQuery } from '@tanstack/react-query';
import { useAuth } from '../../hooks/use-auth';
import { authSession } from '../../services/runtime';
import { useColors } from '../../lib/theme';
import { safeError } from '../../lib/errors';
import { ErrorState, LoadingState } from '../../components/States';
import { feedbackApi } from './api';
import { Author, FeedbackButton } from './shared';
import { RatingStars } from './RatingStars';
import { RatedCommentComposer } from './RatedCommentComposer';
import { ThreadCard } from './Comments';

export function CommunityFeedback({ storyId }: { storyId: string }) {
  const colors = useColors(),
    auth = useAuth();
  const active = auth.status === 'authenticated' && auth.user?.status === 'ACTIVE';
  const ratings = useInfiniteQuery({
    queryKey: ['public', 'feedback', storyId, 'ratings'],
    initialPageParam: 1,
    queryFn: ({ pageParam, signal }) => feedbackApi.ratings(storyId, pageParam, signal),
    getNextPageParam: (last) =>
      last.pagination.page < last.pagination.totalPages ? last.pagination.page + 1 : undefined,
  });
  const comments = useInfiniteQuery({
    queryKey: ['public', 'feedback', storyId, 'comments'],
    initialPageParam: 1,
    queryFn: ({ pageParam, signal }) => feedbackApi.comments(storyId, pageParam, signal),
    getNextPageParam: (last) =>
      last.pagination.page < last.pagination.totalPages ? last.pagination.page + 1 : undefined,
  });
  const rows = [
    ...(ratings.data?.pages.flatMap((p) => p.data) ?? []).map((data) => ({
      kind: 'rating' as const,
      data,
    })),
    ...(comments.data?.pages.flatMap((p) => p.data) ?? []).map((data) => ({
      kind: 'comment' as const,
      data,
    })),
  ]
    .filter((r, i, all) => all.findIndex((x) => x.kind === r.kind && x.data.id === r.data.id) === i)
    .sort(
      (a, b) =>
        b.data.createdAt.localeCompare(a.data.createdAt) || a.data.id.localeCompare(b.data.id),
    );
  const summary = ratings.data?.pages[0].summary;
  return (
    <View style={{ padding: 20, gap: 18, backgroundColor: colors.surface }}>
      {active ? (
        <RatedCommentComposer
          key={`${auth.user!.id}:${authSession.generation()}`}
          storyId={storyId}
        />
      ) : (
        <Link
          href={{ pathname: '/login', params: { next: `/feedback/${storyId}` } }}
          accessibilityLabel="Đăng nhập để đánh giá"
          style={{ padding: 16, borderRadius: 14, backgroundColor: colors.elevated }}
        >
          <Text style={{ color: colors.ink, fontSize: 14, fontWeight: '600' }}>
            Đánh giá truyện này{' '}
          </Text>
          <Text style={{ color: colors.muted, fontSize: 24 }}>☆☆☆☆☆</Text>
        </Link>
      )}
      {summary && (
        <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
          <RatingStars score={summary.averageScore ?? 0} size={15} />
          <Text style={{ color: colors.muted, fontSize: 12 }}>
            <Text>
              {summary.averageScore === null
                ? 'Chưa có điểm'
                : `${summary.averageScore.toFixed(2)} / 5`}
            </Text>{' '}
            · {summary.totalRatings} đánh giá
          </Text>
        </View>
      )}
      {(ratings.isPending || comments.isPending) && <LoadingState label="Đang tải bình luận…" />}
      {ratings.error && (
        <ErrorState
          message={safeError(ratings.error).message}
          onRetry={() => void ratings.refetch()}
        />
      )}
      {comments.error && (
        <ErrorState
          message={safeError(comments.error).message}
          onRetry={() => void comments.refetch()}
        />
      )}
      {!rows.length && ratings.isSuccess && comments.isSuccess && (
        <Text style={{ color: colors.muted }}>
          Chưa có bình luận. Chia sẻ cảm nhận đầu tiên của bạn.
        </Text>
      )}
      {rows.map((row) => (
        <View
          key={`${row.kind}:${row.data.id}`}
          style={{
            paddingVertical: 16,
            borderBottomWidth: 0.5,
            borderBottomColor: colors.border,
            gap: 12,
          }}
        >
          {row.kind === 'comment' ? (
            <ThreadCard root={row.data} />
          ) : (
            <>
              <Author user={row.data.user} score={row.data.score} />
              {!!row.data.reviewText && (
                <Text style={{ color: colors.ink, fontSize: 15, lineHeight: 24 }}>
                  {row.data.reviewText}
                </Text>
              )}
              <Text style={{ color: colors.muted, fontSize: 12 }}>
                {new Date(row.data.createdAt).toLocaleDateString('vi-VN')} · Đánh giá
              </Text>
            </>
          )}
        </View>
      ))}
      {ratings.hasNextPage && (
        <FeedbackButton
          label="Tải thêm đánh giá"
          disabled={ratings.isFetchingNextPage}
          onPress={() => void ratings.fetchNextPage()}
        />
      )}
      {comments.hasNextPage && (
        <FeedbackButton
          label="Tải thêm bình luận"
          disabled={comments.isFetchingNextPage}
          onPress={() => void comments.fetchNextPage()}
        />
      )}
      {!active && (
        <Link
          href={{ pathname: '/login', params: { next: `/feedback/${storyId}` } }}
          style={{ color: colors.primaryForeground, padding: 16 }}
        >
          Đăng nhập để bình luận
        </Link>
      )}
    </View>
  );
}

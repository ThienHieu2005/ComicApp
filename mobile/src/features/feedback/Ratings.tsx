import { useState } from 'react';
import { Link } from 'expo-router';
import { Text, View } from 'react-native';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { useAuth } from '../../hooks/use-auth';
import { authSession } from '../../services/runtime';
import { safeError } from '../../lib/errors';
import { useColors } from '../../lib/theme';
import { ErrorState, LoadingState, EmptyState } from '../../components/States';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { useUi } from '../stories/ui';
import { usePrivateScope } from '../library/session';
import { feedbackApi, ratingInput, type Rating, type Summary } from './api';
import {
  FeedbackButton as Action,
  Author,
  Field,
  Stars,
  useFeedbackAction,
  useFeedbackStyles,
} from './shared';
import { RatingStars, RATING_GOLD } from './RatingStars';
export function RatingSummary({ summary, book = false }: { summary: Summary; book?: boolean }) {
  const colors = useColors();
  const ui = useUi();

  if (book)
    return (
      <View
        style={{
          paddingHorizontal: 24,
          paddingVertical: 28,
          gap: 20,
          backgroundColor: colors.surface,
        }}
      >
        <Text style={{ color: colors.ink, fontSize: 22, fontWeight: '700', letterSpacing: -0.5 }}>
          Bạn đọc đánh giá
        </Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 24, flexWrap: 'wrap' }}>
          <View style={{ alignItems: 'flex-start', gap: 8 }}>
            <Text style={{ color: colors.ink, fontSize: 42, fontWeight: '700', letterSpacing: -1 }}>
              {summary.averageScore === null ? '—' : summary.averageScore.toFixed(2)}
              <Text style={{ fontSize: 15, color: colors.muted, fontWeight: '400' }}> / 5</Text>
            </Text>
            <View style={{ gap: 8 }}>
              <RatingStars score={summary.averageScore ?? 0} size={20} />
              <Text style={{ color: colors.muted, fontSize: 12 }}>
                {summary.totalRatings} đánh giá
              </Text>
            </View>
          </View>
          <View style={{ gap: 10, flex: 1, minWidth: 140 }}>
            {[5, 4, 3, 2, 1].map((n) => (
              <View
                accessible
                accessibilityLabel={`${n} sao · ${summary.distribution[n as 1 | 2 | 3 | 4 | 5]}`}
                key={n}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}
              >
                <Text style={{ width: 34, fontSize: 11, color: colors.muted }}>{n} sao</Text>
                <View
                  style={{
                    flex: 1,
                    height: 4,
                    backgroundColor: colors.elevated,
                    borderRadius: 4,
                    overflow: 'hidden',
                  }}
                >
                  <View
                    style={{
                      height: 4,
                      borderRadius: 4,
                      backgroundColor: RATING_GOLD,
                      width: `${summary.totalRatings ? (summary.distribution[n as 1 | 2 | 3 | 4 | 5] / summary.totalRatings) * 100 : 0}%`,
                    }}
                  />
                </View>
                <Text style={{ width: 24, textAlign: 'right', fontSize: 11, color: colors.muted }}>
                  {summary.distribution[n as 1 | 2 | 3 | 4 | 5]}
                </Text>
              </View>
            ))}
          </View>
        </View>
      </View>
    );
  return (
    <View style={ui.panel}>
      <Text style={[ui.heading, { fontSize: 16 }]}>
        {summary.averageScore === null ? 'Chưa có điểm' : `${summary.averageScore.toFixed(2)} / 5`}
      </Text>
      <Text style={ui.body}>{summary.totalRatings} đánh giá</Text>
      {[5, 4, 3, 2, 1].map((n) => (
        <View key={n} style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
          <Text style={[ui.caption, { minWidth: 80 }]}>
            {n} sao · {summary.distribution[n as 1 | 2 | 3 | 4 | 5]}
          </Text>
          <View
            style={{
              flex: 1,
              height: 5,
              backgroundColor: colors.border,
              borderRadius: 5,
              overflow: 'hidden',
            }}
          >
            <View
              style={{
                height: 5,
                width: `${summary.totalRatings ? (summary.distribution[n as 1 | 2 | 3 | 4 | 5] / summary.totalRatings) * 100 : 0}%`,
                backgroundColor: RATING_GOLD,
              }}
            />
          </View>
        </View>
      ))}
    </View>
  );
}
export function Ratings({ storyId, book = false }: { storyId: string; book?: boolean }) {
  const colors = useColors();
  const ui = useUi();
  const styles = useFeedbackStyles();

  const auth = useAuth();
  const list = useInfiniteQuery({
    queryKey: ['public', 'feedback', storyId, 'ratings'],
    initialPageParam: 1,
    queryFn: ({ pageParam, signal }) => feedbackApi.ratings(storyId, pageParam, signal),
    getNextPageParam: (last) =>
      last.pagination.page < last.pagination.totalPages ? last.pagination.page + 1 : undefined,
  });
  return (
    <View style={book ? { gap: 0 } : ui.group}>
      {book && list.data && <RatingSummary summary={list.data.pages[0].summary} book />}
      <View
        style={
          book
            ? {
                padding: 16,
                gap: 16,
                backgroundColor: colors.surface,
                paddingHorizontal: 24,
              }
            : ui.group
        }
      >
        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 12,
          }}
        >
          <Text style={[ui.heading, { fontSize: 16 }]} accessibilityRole="header">
            Đánh giá từ bạn đọc
          </Text>
          {book && <Text style={{ color: colors.primaryForeground, fontSize: 12 }}>Mới nhất</Text>}
        </View>
        {!book && list.data && <RatingSummary summary={list.data.pages[0].summary} />}
        {auth.status === 'authenticated' && auth.user?.status === 'ACTIVE' ? (
          <OwnedRating
            key={`${auth.user.id}:${authSession.generation()}`}
            storyId={storyId}
            username={auth.user.username}
          />
        ) : (
          <Link
            href={{ pathname: '/login', params: { next: `/feedback/${storyId}` } }}
            style={{
              color: colors.primaryForeground,
              fontSize: 13,
              paddingVertical: 14,
              paddingHorizontal: 16,
              backgroundColor: colors.primarySoft,
              borderRadius: 12,
              textAlign: 'center',
            }}
          >
            Đăng nhập để đánh giá
          </Link>
        )}
        {list.isPending && <LoadingState label="Đang tải đánh giá…" />}
        {list.error && (
          <ErrorState
            message={safeError(list.error).message}
            onRetry={() => {
              void list.refetch();
            }}
          />
        )}
        {list.data?.pages[0].pagination.total === 0 && (
          <EmptyState title="Chưa có đánh giá" message="Chia sẻ cảm nhận của bạn về câu chuyện." />
        )}
        {list.data?.pages
          .flatMap((p) => p.data)
          .filter((r, i, rows) => rows.findIndex((x) => x.id === r.id) === i)
          .map((r) => (
            <View
              key={r.id}
              style={
                book
                  ? {
                      paddingVertical: 16,
                      gap: 10,
                      borderBottomWidth: 0.5,
                      borderBottomColor: colors.border,
                    }
                  : styles.card
              }
            >
              <Author user={r.user} />
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <RatingStars score={r.score} />
                <Text style={ui.caption}>{r.score} / 5 sao</Text>
              </View>
              {r.reviewText && (
                <Text style={[ui.body, { fontSize: 14, lineHeight: 23 }]}>{r.reviewText}</Text>
              )}
              <Text style={ui.caption}>{new Date(r.createdAt).toLocaleDateString('vi-VN')}</Text>
            </View>
          ))}
        {list.hasNextPage && (
          <Action
            label="Tải thêm đánh giá"
            disabled={list.isFetchingNextPage}
            onPress={() => {
              void list.fetchNextPage();
            }}
          />
        )}
      </View>
    </View>
  );
}
export function OwnedRating({ storyId, username }: { storyId: string; username: string }) {
  const scope = usePrivateScope();
  const own = useQuery({
    queryKey: [...scope.prefix, 'rating', storyId],
    enabled: !!scope.userId,
    queryFn: ({ signal }) =>
      scope.run(async (ownedSignal) => {
        // No private rating endpoint exists. Exhaust public pagination before claiming absence.
        for (let page = 1; ; page++) {
          const result = await feedbackApi.ratings(storyId, page, ownedSignal, 100);
          const found = result.data.find((r) => r.user.username === username);
          if (found) return found;
          if (page >= result.pagination.totalPages) return null;
        }
      }, signal),
    staleTime: 0,
  });
  if (own.isPending) return <LoadingState label="Đang xác định đánh giá của bạn…" />;
  if (own.error)
    return (
      <ErrorState
        message={`Chưa xác định được đánh giá của bạn. ${safeError(own.error).message}`}
        onRetry={() => {
          void own.refetch();
        }}
      />
    );
  return (
    <RatingEditor
      key={own.data?.updatedAt ?? 'new'}
      storyId={storyId}
      current={own.data ?? null}
      refreshing={own.isFetching}
    />
  );
}
function RatingEditor({
  storyId,
  current,
  refreshing,
}: {
  storyId: string;
  current: Rating | null;
  refreshing: boolean;
}) {
  const ui = useUi();
  const styles = useFeedbackStyles();

  const [score, setScore] = useState(current?.score ?? 0);
  const [review, setReview] = useState(current?.reviewText ?? '');
  const [confirm, setConfirm] = useState(false);
  const action = useFeedbackAction(storyId);
  const save = () => {
    if (refreshing) return;
    const input = ratingInput.safeParse({ score, reviewText: review.trim() ? review : null });
    if (!input.success) {
      action.setError(
        'Chọn 1–5 sao. Nhận xét tối đa 2.000 ký tự, không chứa HTML hoặc ký tự điều khiển.',
      );
      return;
    }
    void action.run((signal) => feedbackApi.saveRating(storyId, input.data, signal));
  };
  return (
    <View style={styles.card}>
      <Text style={[ui.heading, { fontSize: 16 }]}>
        {current ? 'Đánh giá của bạn' : 'Đánh giá truyện này'}
      </Text>
      <Stars value={score} onChange={setScore} disabled={action.busy || refreshing} />
      <Field
        label="Nhận xét (không bắt buộc)"
        value={review}
        onChange={setReview}
        maxLength={4000}
        disabled={action.busy || refreshing}
      />
      <Action
        label={current ? 'Cập nhật đánh giá' : 'Gửi đánh giá'}
        onPress={save}
        disabled={action.busy || refreshing}
        primary
      />
      {current && (
        <Action
          label="Xóa đánh giá của tôi"
          onPress={() => setConfirm(true)}
          disabled={action.busy || refreshing}
        />
      )}
      {action.error && <ErrorState message={action.error} />}
      <ConfirmDialog
        visible={confirm}
        busy={action.busy || refreshing}
        title="Xóa đánh giá của bạn?"
        message="Điểm và nhận xét của bạn sẽ được gỡ khỏi truyện."
        onCancel={() => setConfirm(false)}
        onConfirm={() => {
          void action.run(
            (signal) => feedbackApi.removeRating(storyId, signal),
            () => setConfirm(false),
          );
        }}
      />
    </View>
  );
}

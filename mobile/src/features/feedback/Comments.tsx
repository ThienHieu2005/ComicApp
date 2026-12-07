import { useState } from 'react';
import { Link } from 'expo-router';
import { Text, View } from 'react-native';
import { useInfiniteQuery } from '@tanstack/react-query';
import { useAuth } from '../../hooks/use-auth';
import { authSession } from '../../services/runtime';
import { safeError } from '../../lib/errors';
import { EmptyState, ErrorState, LoadingState } from '../../components/States';
import { RatedCommentComposer } from './RatedCommentComposer';
import { useUi } from '../stories/ui';
import { feedbackApi, type Comment, type Thread } from './api';
import { FeedbackButton as Action, Author, useFeedbackStyles } from './shared';
export function Comments({ storyId }: { storyId: string }) {
  const ui = useUi();

  const auth = useAuth();
  const active = auth.status === 'authenticated' && auth.user?.status === 'ACTIVE';
  const list = useInfiniteQuery({
    queryKey: ['public', 'feedback', storyId, 'comments'],
    initialPageParam: 1,
    queryFn: ({ pageParam, signal }) => feedbackApi.comments(storyId, pageParam, signal),
    getNextPageParam: (last) =>
      last.pagination.page < last.pagination.totalPages ? last.pagination.page + 1 : undefined,
  });
  return (
    <View style={ui.group}>
      <Text style={[ui.heading, { fontSize: 16 }]} accessibilityRole="header">
        Trò chuyện về câu chuyện
      </Text>
      {active ? (
        <RatedCommentComposer
          key={`${auth.user!.id}:${authSession.generation()}`}
          storyId={storyId}
        />
      ) : (
        <LoginLink storyId={storyId} />
      )}
      {list.isPending && <LoadingState label="Đang tải bình luận…" />}
      {list.error && (
        <ErrorState
          message={safeError(list.error).message}
          onRetry={() => {
            void list.refetch();
          }}
        />
      )}
      {list.data?.pages[0].pagination.total === 0 && (
        <EmptyState title="Chưa có bình luận" message="Bắt đầu cuộc trò chuyện về truyện này." />
      )}
      {list.data?.pages
        .flatMap((p) => p.data)
        .filter((r, i, rows) => rows.findIndex((x) => x.id === r.id) === i)
        .map((root) => (
          <ThreadCard key={root.id} root={root} />
        ))}
      {list.hasNextPage && (
        <Action
          label="Tải thêm bình luận"
          disabled={list.isFetchingNextPage}
          onPress={() => {
            void list.fetchNextPage();
          }}
        />
      )}
    </View>
  );
}
function LoginLink({ storyId }: { storyId: string }) {
  const ui = useUi();

  return (
    <Link
      href={{ pathname: '/login', params: { next: `/feedback/${storyId}` } }}
      style={[ui.actionText, { fontSize: 13, paddingVertical: 12 }]}
    >
      Đăng nhập để bình luận
    </Link>
  );
}
export function ThreadCard({ root }: { root: Thread }) {
  const ui = useUi();
  const styles = useFeedbackStyles();

  const [open, setOpen] = useState(false);
  return (
    <View style={ui.group}>
      <CommentCard comment={root} />
      {root.repliesPagination.total > 0 && (
        <Text style={ui.caption}>{root.repliesPagination.total} phản hồi</Text>
      )}
      <View style={styles.reply}>
        {!open ? (
          <>
            {root.replies.map((reply) => (
              <CommentCard key={reply.id} comment={reply} />
            ))}
            {root.repliesPagination.total > root.replies.length && (
              <Action
                label={`Xem ${root.repliesPagination.total} phản hồi`}
                onPress={() => setOpen(true)}
              />
            )}
          </>
        ) : (
          <Replies root={root} />
        )}
      </View>
    </View>
  );
}
function Replies({ root }: { root: Thread }) {
  const list = useInfiniteQuery({
    queryKey: ['public', 'feedback', root.storyId, 'replies', root.id],
    initialPageParam: 1,
    queryFn: ({ pageParam, signal }) =>
      feedbackApi.replies(root.id, root.storyId, pageParam, signal),
    getNextPageParam: (last) =>
      last.pagination.page < last.pagination.totalPages ? last.pagination.page + 1 : undefined,
  });
  return (
    <>
      {list.isPending && <LoadingState label="Đang tải phản hồi…" />}
      {list.error && (
        <ErrorState
          message={safeError(list.error).message}
          onRetry={() => {
            void list.refetch();
          }}
        />
      )}
      {list.data?.pages
        .flatMap((p) => p.data)
        .filter((r, i, rows) => rows.findIndex((x) => x.id === r.id) === i)
        .map((r) => (
          <CommentCard key={r.id} comment={r} />
        ))}
      {list.hasNextPage && (
        <Action
          label="Tải thêm phản hồi"
          disabled={list.isFetchingNextPage}
          onPress={() => {
            void list.fetchNextPage();
          }}
        />
      )}
    </>
  );
}
function CommentCard({ comment }: { comment: Comment }) {
  const auth = useAuth();
  const identity = `${auth.user?.id ?? 'guest'}:${authSession.generation()}`;
  return <CommentContent key={identity} comment={comment} />;
}
function CommentContent({ comment }: { comment: Comment }) {
  const ui = useUi();
  const auth = useAuth();
  const active = auth.status === 'authenticated' && auth.user?.status === 'ACTIVE';
  return (
    <View style={{ gap: 12 }}>
      <Author
        user={comment.user}
        score={comment.parentId === null ? (comment.score ?? undefined) : undefined}
      />
      <Text style={[ui.body, { fontSize: 14, lineHeight: 23 }]}>{comment.content}</Text>
      <Text style={ui.caption}>{new Date(comment.createdAt).toLocaleDateString('vi-VN')}</Text>
      {comment.parentId === null &&
        (active ? (
          <RatedCommentComposer storyId={comment.storyId} parentId={comment.id} />
        ) : (
          <LoginLink storyId={comment.storyId} />
        ))}
    </View>
  );
}

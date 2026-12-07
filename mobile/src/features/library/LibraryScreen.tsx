import { useCallback, useRef, useState } from 'react';
import { Link, useFocusEffect, useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Search, Plus, Heart, Play, BookOpen, ArrowRight } from 'lucide-react-native';
import { useColors } from '../../lib/theme';
import { useQueryClient } from '@tanstack/react-query';
import { ScreenContainer } from '../../components/ScreenContainer';
import { EmptyState, ErrorState, LoadingState } from '../../components/States';
import { StoryCover } from '../../components/StoryCover';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { safeError } from '../../lib/errors';
import { readerApi } from '../reader/api';
import { catalogApi } from '../stories/api';
import { Action, useUi } from '../stories/ui';
import { usePrivateScope } from './session';
import { useFavoriteChange, useReadingList } from './queries';
import type { Favorite, Progress } from './api';

export default function LibraryScreen() {
  const scope = usePrivateScope();
  return scope.userId ? <ActiveLibrary key={`${scope.userId}:${scope.epoch}`} /> : <GuestLibrary />;
}
function GuestLibrary() {
  const colors = useColors();
  const styles = useShelfStyles();
  return (
    <ScreenContainer>
      <View style={styles.header}>
        <Text accessibilityRole="header" style={styles.guestHeading}>
          Giá sách
        </Text>
        <Link href="/search" asChild>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Tìm kiếm truyện"
            style={styles.icon}
          >
            <Search size={23} color={colors.ink} />
          </Pressable>
        </Link>
      </View>
      <View style={styles.guestContent}>
        <View
          style={styles.guestIllustration}
          accessible={false}
          importantForAccessibility="no-hide-descendants"
          aria-hidden
        >
          <BookOpen size={42} strokeWidth={1.4} color={colors.primaryForeground} />
        </View>
        <Text accessibilityRole="header" style={styles.guestTitle}>
          Truyện bạn lưu, ở đây.
        </Text>
        <Text style={styles.guestDescription}>
          Đăng nhập để lưu truyện yêu thích{'\n'}và đọc tiếp từ chỗ đang dở.
        </Text>
        <View style={styles.guestActions}>
          <Link href={{ pathname: '/login', params: { next: '/library' } }} asChild>
            <Pressable accessibilityRole="button" style={styles.guestLogin}>
              <Text style={styles.guestLoginText}>Đăng nhập</Text>
              <ArrowRight size={17} color={colors.onPrimary} />
            </Pressable>
          </Link>
          <Link href="/explore" asChild>
            <Pressable accessibilityRole="button" style={styles.guestExplore}>
              <Text style={styles.guestExploreText}>Khám phá truyện trước</Text>
            </Pressable>
          </Link>
        </View>
        <View style={styles.guestRegister}>
          <Text style={styles.meta}>Chưa có tài khoản?</Text>
          <Link
            href={{ pathname: '/register', params: { next: '/library' } }}
            style={styles.guestRegisterLink}
          >
            Đăng ký
          </Link>
        </View>
      </View>
    </ScreenContainer>
  );
}
function ActiveLibrary() {
  const [kind, setKind] = useState<'favorites' | 'progress'>('favorites');
  return <LibraryList key={kind} kind={kind} onKind={setKind} />;
}
function LibraryList({
  kind,
  onKind,
}: {
  kind: 'favorites' | 'progress';
  onKind: (kind: 'favorites' | 'progress') => void;
}) {
  const ui = useUi();

  const colors = useColors();
  const styles = useShelfStyles();
  const query = useReadingList(kind);
  const router = useRouter();
  const mutation = useFavoriteChange();
  const [remove, setRemove] = useState<Favorite | null>(null);
  const refetch = query.refetch;
  useFocusEffect(
    useCallback(() => {
      void refetch();
    }, [refetch]),
  );
  const entries = query.data?.pages.flatMap((page) => page.data) ?? [];
  return (
    <ScreenContainer
      refreshing={query.isRefetching}
      onRefresh={() => {
        void query.refetch();
      }}
    >
      <View style={styles.header}>
        <View style={styles.tabs}>
          {(['favorites', 'progress'] as const).map((tab) => (
            <Pressable
              key={tab}
              accessibilityRole="button"
              accessibilityLabel={`Giá sách: ${tab === 'favorites' ? 'Kệ sách' : 'Đã đọc'}`}
              accessibilityState={{ selected: kind === tab }}
              onPress={() => onKind(tab)}
              style={styles.tab}
            >
              <Text style={[styles.tabText, { color: kind === tab ? colors.ink : colors.muted }]}>
                {tab === 'favorites' ? 'Kệ sách' : 'Đã đọc'}
              </Text>
              {kind === tab && <View style={styles.indicator} />}
            </Pressable>
          ))}
        </View>
        <Link href="/search" asChild>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Tìm kiếm truyện"
            style={styles.icon}
          >
            <Search size={23} color={colors.ink} />
          </Pressable>
        </Link>
      </View>
      {query.isPending ? (
        <LoadingState label="Đang tải giá sách…" />
      ) : query.error ? (
        <ErrorState
          message={safeError(query.error).message}
          onRetry={() => {
            void query.refetch();
          }}
        />
      ) : entries.length === 0 ? (
        <EmptyState
          title={kind === 'favorites' ? 'Giá sách chưa có truyện' : 'Chưa có tiến độ đọc'}
          message={
            kind === 'favorites'
              ? 'Mở một truyện và chọn Lưu vào giá sách để thêm vào đây.'
              : 'Mở một chương để bắt đầu hành trình đọc.'
          }
        />
      ) : (
        <View style={kind === 'favorites' ? styles.grid : styles.readList}>
          {kind === 'progress' && (
            <Text style={styles.meta}>
              Đọc gần đây · {query.data?.pages[0]?.pagination.total ?? entries.length} truyện
            </Text>
          )}
          {entries.map((entry) =>
            kind === 'favorites' ? (
              <View key={entry.id} style={styles.book}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Mở ${entry.story.title}`}
                  onPress={() =>
                    router.push({ pathname: '/story/[id]', params: { id: entry.storyId } })
                  }
                >
                  <StoryCover url={entry.story.coverUrl} title={entry.story.title} fluid />
                  <Text numberOfLines={2} style={styles.bookTitle}>
                    {entry.story.title}
                  </Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Bỏ ${entry.story.title} khỏi giá sách`}
                  disabled={mutation.isPending}
                  onPress={() => setRemove(entry as Favorite)}
                  style={styles.heart}
                >
                  <Heart
                    size={18}
                    color="#E5485B"
                    fill="#E5485B"
                  />
                </Pressable>
              </View>
            ) : (
              <View key={entry.id} style={styles.readRow}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Mở ${entry.story.title}`}
                  onPress={() =>
                    router.push({ pathname: '/story/[id]', params: { id: entry.storyId } })
                  }
                >
                  <StoryCover url={entry.story.coverUrl} title={entry.story.title} width={78} />
                </Pressable>
                <View style={styles.readBody}>
                  <Text numberOfLines={2} style={styles.readTitle}>
                    {entry.story.title}
                  </Text>
                  <Text numberOfLines={2} style={styles.detail}>
                    Chương {(entry as Progress).chapter.chapterNumber} ·{' '}
                    {(entry as Progress).chapter.title}
                  </Text>
                  <View
                    style={styles.progressRow}
                    accessibilityRole="progressbar"
                    accessibilityLabel="Tiến độ trong chương đã lưu"
                    accessibilityValue={{
                      min: 0,
                      max: 100,
                      now: (entry as Progress).progressPercent,
                    }}
                  >
                    <View style={styles.track}>
                      <View
                        style={[styles.fill, { width: `${(entry as Progress).progressPercent}%` }]}
                      />
                    </View>
                    <Text style={styles.percent}>{(entry as Progress).progressPercent}%</Text>
                  </View>
                  <ContinueButton
                    storyId={entry.storyId}
                    updatedAt={(entry as Progress).updatedAt}
                  />
                </View>
              </View>
            ),
          )}
          {kind === 'favorites' && (
            <Link href="/explore" asChild>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Thêm truyện"
                style={styles.addBook}
              >
                <Plus size={38} color={colors.muted} strokeWidth={1.5} />
                <Text style={styles.addLabel}>Thêm truyện</Text>
              </Pressable>
            </Link>
          )}
        </View>
      )}
      {!query.isPending && !query.error && entries.length === 0 && kind === 'favorites' && (
        <Link href="/explore" style={ui.action}>
          Thêm truyện
        </Link>
      )}
      {mutation.error && <ErrorState message={safeError(mutation.error).message} />}
      {query.hasNextPage && (
        <Action
          label={query.isFetchingNextPage ? 'Đang tải thêm…' : 'Tải thêm truyện'}
          disabled={query.isFetchingNextPage}
          onPress={() => {
            void query.fetchNextPage();
          }}
        />
      )}
      <ConfirmDialog
        visible={!!remove}
        title="Bỏ truyện khỏi giá sách?"
        message="Tiến độ và lịch sử đọc vẫn được giữ lại."
        onCancel={() => setRemove(null)}
        onConfirm={() => {
          if (remove) mutation.change(remove.storyId, true);
          setRemove(null);
        }}
      />
    </ScreenContainer>
  );
}
function ContinueButton({ storyId, updatedAt }: { storyId: string; updatedAt: string }) {
  const styles = useShelfStyles();
  const colors = useColors();

  const scope = usePrivateScope();
  const router = useRouter();
  const client = useQueryClient();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const lock = useRef(false);
  async function resume() {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError(null);
    try {
      const saved = await scope.run((signal) => readerApi.progress(storyId, signal));
      let chapterId = saved.data?.chapterId;
      if (!chapterId)
        chapterId = (await scope.run((signal) => catalogApi.chapters(storyId, 1, signal))).data[0]
          ?.id;
      if (!chapterId) {
        setError('Chưa có chương công khai để tiếp tục.');
        return;
      }
      if (scope.active())
        router.push({ pathname: '/reader/[id]', params: { id: chapterId, storyId } });
    } catch (failure) {
      if (scope.active()) {
        setError(safeError(failure).message);
        if (safeError(failure).status === 404)
          void client.invalidateQueries({ queryKey: [...scope.prefix, 'progress'] });
      }
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  return (
    <View style={styles.resumeGroup}>
      <View style={styles.readFooter}>
        <Text style={styles.readTime}>{readingTime(updatedAt)}</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Tiếp tục đọc"
          accessibilityState={{ disabled: busy, busy }}
          disabled={busy}
          onPress={() => {
            void resume();
          }}
          style={[styles.resume, busy && { opacity: 0.6 }]}
        >
          <Play size={13} color={colors.onPrimary} />
          <Text style={styles.resumeText}>{busy ? 'Đang mở…' : 'Đọc tiếp'}</Text>
        </Pressable>
      </View>
      {error && <ErrorState message={error} />}
    </View>
  );
}

function readingTime(value: string) {
  const date = new Date(value);
  const today = new Date();
  const days = Math.floor(
    (Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()) -
      Date.UTC(date.getFullYear(), date.getMonth(), date.getDate())) /
      86400000,
  );
  if (days <= 0) return 'Hôm nay';
  if (days === 1) return 'Hôm qua';
  if (days < 30) return `${days} ngày trước`;
  return date.toLocaleDateString('vi-VN');
}

function useShelfStyles() {
  const c = useColors();
  return StyleSheet.create({
    guestHeading: { flex: 1, color: c.ink, fontSize: 25, fontWeight: '700', letterSpacing: -0.5 },
    guestContent: {
      alignItems: 'center',
      alignSelf: 'center',
      width: '100%',
      maxWidth: 330,
      paddingTop: 64,
      paddingBottom: 40,
    },
    guestIllustration: {
      width: 88,
      height: 88,
      borderRadius: 30,
      backgroundColor: c.primarySoft,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 28,
    },
    guestTitle: {
      color: c.ink,
      fontSize: 23,
      fontWeight: '700',
      letterSpacing: -0.5,
      textAlign: 'center',
      lineHeight: 31,
    },
    guestDescription: {
      color: c.muted,
      fontSize: 14,
      lineHeight: 23,
      textAlign: 'center',
      marginTop: 10,
    },
    guestActions: { width: '100%', marginTop: 30, gap: 10 },
    guestLogin: {
      minHeight: 50,
      borderRadius: 15,
      backgroundColor: c.primary,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 10,
      padding: 12,
    },
    guestLoginText: { color: c.onPrimary, fontSize: 15, fontWeight: '700' },
    guestExplore: {
      minHeight: 50,
      borderRadius: 15,
      borderWidth: 1,
      borderColor: c.border,
      alignItems: 'center',
      justifyContent: 'center',
      padding: 12,
    },
    guestExploreText: { color: c.ink, fontSize: 14, fontWeight: '500' },
    guestRegister: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      marginTop: 18,
      flexWrap: 'wrap',
      justifyContent: 'center',
    },
    guestRegisterLink: {
      color: c.primaryForeground,
      fontSize: 13,
      fontWeight: '600',
      paddingVertical: 14,
      paddingHorizontal: 6,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: c.border,
      paddingBottom: 8,
      gap: 0,
    },
    tabs: { flex: 1, flexDirection: 'row', gap: 14 },
    tab: { minHeight: 48, justifyContent: 'center', paddingBottom: 8 },
    tabText: { fontSize: 20, fontWeight: '700' },
    indicator: {
      position: 'absolute',
      bottom: 0,
      width: 23,
      height: 3,
      borderRadius: 3,
      backgroundColor: c.primary,
      alignSelf: 'center',
    },
    icon: { width: 40, minHeight: 48, alignItems: 'center', justifyContent: 'center' },
    grid: { flexDirection: 'row', flexWrap: 'wrap', columnGap: '5%', rowGap: 24 },
    book: { width: '30%', position: 'relative' },
    bookTitle: { color: c.ink, fontSize: 15, fontWeight: '700', lineHeight: 21, marginTop: 9 },
    heart: {
      position: 'absolute',
      right: 2,
      top: 2,
      width: 44,
      height: 44,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: c.surface,
      borderRadius: 22,
      opacity: 0.95,
    },
    addBook: {
      alignSelf: 'flex-start',
      width: '30%',
      aspectRatio: 2 / 3,
      borderRadius: 8,
      backgroundColor: c.elevated,
      justifyContent: 'center',
      alignItems: 'center',
      gap: 10,
    },
    addLabel: { color: c.muted, fontSize: 13 },
    readList: { gap: 13 },
    readRow: {
      flexDirection: 'row',
      gap: 13,
      padding: 11,
      borderRadius: 18,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.surface,
    },
    readBody: { flex: 1, gap: 5, minWidth: 0 },
    readTitle: { color: c.ink, fontSize: 16, fontWeight: '600', lineHeight: 21 },
    detail: { color: c.muted, fontSize: 12, lineHeight: 17 },
    meta: { color: c.muted, fontSize: 12 },
    progressRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 9,
      marginTop: 6,
      marginBottom: 7,
    },
    track: { flex: 1, height: 5, backgroundColor: c.elevated, borderRadius: 4, overflow: 'hidden' },
    fill: { height: '100%', backgroundColor: c.primary, borderRadius: 4 },
    percent: { color: c.primaryForeground, fontSize: 11 },
    resumeGroup: { marginTop: 'auto', gap: 6 },
    readFooter: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 6,
      flexWrap: 'wrap',
    },
    readTime: { color: c.muted, fontSize: 11 },
    resume: {
      minHeight: 44,
      paddingHorizontal: 12,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 4,
      borderRadius: 24,
      backgroundColor: c.primary,
    },
    resumeText: { color: c.onPrimary, fontSize: 13, fontWeight: '700' },
  });
}

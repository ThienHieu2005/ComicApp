import { useMemo, useCallback, useRef, useState } from 'react';
import { Link, useFocusEffect, useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  Coins,
  BookOpen,
  Bookmark,
  Heart,
  Check,
  CalendarCheck,
  ArrowDownLeft,
  ArrowUpRight,
  ArrowLeft,
  ArrowRight,
  RefreshCw,
  Info,
} from 'lucide-react-native';
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ScreenContainer } from '../../components/ScreenContainer';
import { EmptyState, ErrorState, LoadingState } from '../../components/States';
import { useColors, radius } from '../../lib/theme';
import { safeError } from '../../lib/errors';
import { usePrivateScope } from '../library/session';
import { Action, useUi } from '../stories/ui';
import { coinsApi } from './api';
export default function WalletScreen() {
  const styles = useStyles();
  const colors = useColors();

  const scope = usePrivateScope();
  if (!scope.userId)
    return (
      <ScreenContainer>
        <WalletHeader />
        <View style={styles.guest}>
          <View style={styles.guestCard}>
            <View style={styles.guestIcon}>
              <Coins size={28} color={colors.onPrimary} />
            </View>
            <Text style={styles.guestEyebrow}>ĐỌC THÊM, NHẬN THƯỞNG</Text>
            <Text style={styles.guestTitle}>Mở khóa câu chuyện tiếp theo</Text>
            <Text style={styles.guestDescription}>
              Điểm danh và hoàn thành nhiệm vụ để nhận Coin, rồi dùng Coin mở khóa chương yêu thích.
            </Text>
            <View style={styles.guestPerks}>
              <View style={styles.guestPerk}>
                <CalendarCheck size={17} color={colors.primaryForeground} />
                <Text style={styles.guestPerkText}>Điểm danh mỗi ngày</Text>
              </View>
              <View style={styles.guestPerk}>
                <BookOpen size={17} color={colors.primaryForeground} />
                <Text style={styles.guestPerkText}>Nhận thưởng khi đọc</Text>
              </View>
            </View>
            <Link href={{ pathname: '/login', params: { next: '/wallet' } }} asChild>
              <Pressable accessibilityRole="button" style={styles.guestLogin}>
                <Text style={styles.guestLoginText}>Đăng nhập</Text>
                <ArrowRight size={18} color={colors.onPrimary} />
              </Pressable>
            </Link>
            <Link href={{ pathname: '/register', params: { next: '/wallet' } }} asChild>
              <Pressable accessibilityRole="button" style={styles.guestRegister}>
                <Text style={styles.guestRegisterText}>Tạo tài khoản mới</Text>
              </Pressable>
            </Link>
          </View>
        </View>
      </ScreenContainer>
    );
  return <ActiveWallet key={`${scope.userId}:${scope.epoch}`} />;
}
function ActiveWallet() {
  const colors = useColors();
  const ui = useUi();
  const styles = useStyles();

  const scope = usePrivateScope(),
    cache = useQueryClient(),
    [showInfo, setShowInfo] = useState(false),
    [notice, setNotice] = useState(''),
    [error, setError] = useState('');
  const flight = useRef(false);
  const wallet = useInfiniteQuery({
    queryKey: [...scope.prefix, 'coins', 'wallet', 'history'],
    initialPageParam: 1,
    queryFn: ({ signal, pageParam }) => scope.run((s) => coinsApi.wallet(pageParam, s), signal),
    getNextPageParam: (last, _pages, page) =>
      page < last.pagination.totalPages ? page + 1 : undefined,
  });
  const transactions = wallet.data?.pages.flatMap((page) => page.transactions) ?? [];
  const tasks = useQuery({
    queryKey: [...scope.prefix, 'coins', 'tasks'],
    queryFn: ({ signal }) => scope.run(coinsApi.tasks, signal),
  });
  const { userId, epoch } = scope;
  const refresh = useCallback(() => {
    void cache.invalidateQueries({ queryKey: ['private', userId, epoch, 'coins'] });
  }, [cache, userId, epoch]);
  useFocusEffect(refresh);
  const mutation = useMutation({
    mutationKey: [...scope.prefix, 'coin-claim'],
    retry: false,
    mutationFn: (kind: 'CHECK_IN' | 'READ_THREE' | 'FAVORITE' | 'READ_TEN' | 'BOOKMARK') =>
      scope.run((signal) => coinsApi.claim(kind, signal)),
    onSettled: async () => {
      if (scope.active()) await cache.invalidateQueries({ queryKey: [...scope.prefix, 'coins'] });
    },
  });
  async function claim(kind: 'CHECK_IN' | 'READ_THREE' | 'FAVORITE' | 'READ_TEN' | 'BOOKMARK') {
    if (flight.current || !scope.active()) return;
    flight.current = true;
    setError('');
    setNotice('');
    try {
      const r = await mutation.mutateAsync(kind);
      if (scope.active()) {
        setNotice(r.received ? `Đã nhận ${r.reward} Coin!` : 'Bạn đã nhận phần thưởng hôm nay.');
      }
    } catch (e) {
      if (scope.active())
        setError(`${safeError(e).message} Hãy làm mới để kiểm tra số dư trước khi thử lại.`);
    } finally {
      flight.current = false;
    }
  }
  return (
    <ScreenContainer
      header={
        <View style={{ paddingHorizontal: 16, paddingVertical: 6 }}>
          <WalletHeader
            refresh={refresh}
            busy={mutation.isPending || wallet.isFetching || tasks.isFetching}
          />
        </View>
      }
      refreshing={wallet.isRefetching || tasks.isRefetching}
      onRefresh={refresh}
    >
      <View style={styles.hero}>
        <View style={styles.balanceTop}>
          <Text style={styles.heroLabel}>Số dư hiện tại</Text>
          <View style={[styles.coinIcon, { backgroundColor: '#FFFFFF22' }]}>
            <Coins color="#FFFFFF" size={24} />
          </View>
        </View>
        <Text style={styles.balance}>
          {wallet.data ? wallet.data.pages[0].balance.toLocaleString('vi-VN') : '—'}{' '}
          <Text style={styles.unit}>Coin</Text>
        </Text>
        <Text style={[styles.heroFoot, { color: '#FFFFFFCC' }]}>
          Dùng để mở khóa chương VIP yêu thích
        </Text>
        {tasks.data && (
          <View
            style={{
              borderTopWidth: 1,
              borderTopColor: '#FFFFFF33',
              marginTop: 12,
              paddingTop: 14,
              flexDirection: 'row',
              justifyContent: 'space-between',
            }}
          >
            <Text style={{ color: '#FFFFFFDD', fontSize: 12 }}>Thưởng đã nhận hôm nay</Text>
            <Text style={{ color: '#FFFFFF', fontWeight: '600', fontSize: 13 }}>
              {(tasks.data.checkedIn ? tasks.data.checkInReward : 0) +
                tasks.data.missions.reduce((sum, m) => sum + (m.claimed ? m.reward : 0), 0)}
              /
              {tasks.data.checkInReward + tasks.data.missions.reduce((sum, m) => sum + m.reward, 0)}{' '}
              Coin
            </Text>
          </View>
        )}
      </View>

      {!!notice && (
        <Text accessibilityRole="alert" style={styles.success}>
          {notice}
        </Text>
      )}
      {!!error && <ErrorState message={error} />}
      {tasks.isPending ? (
        <LoadingState label="Đang tải nhiệm vụ…" />
      ) : tasks.error ? (
        <ErrorState message={safeError(tasks.error).message} onRetry={() => void tasks.refetch()} />
      ) : (
        tasks.data && (
          <>
            <View style={styles.card}>
              <View style={styles.row}>
                <View style={styles.smallIcon}>
                  <CalendarCheck color={colors.primaryForeground} size={20} />
                </View>
                <View style={{ flex: 1, gap: 4 }}>
                  <Text style={styles.sectionTitle}>Điểm danh hằng ngày</Text>
                  <Text style={ui.caption}>Mỗi ngày một lần · +10 Coin</Text>
                </View>
              </View>
              <Text style={styles.detail}>{tasks.data.day} · Giờ Việt Nam</Text>
              <RewardButton
                label={tasks.data.checkedIn ? 'Đã điểm danh hôm nay' : 'Điểm danh +10 Coin'}
                disabled={tasks.data.checkedIn || mutation.isPending}
                onPress={() => void claim('CHECK_IN')}
              />
            </View>
            <View style={styles.balanceTop}>
              <Text style={styles.sectionTitle}>Nhiệm vụ hôm nay</Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Cách tính nhiệm vụ"
                accessibilityState={{ expanded: showInfo }}
                onPress={() => setShowInfo(!showInfo)}
                style={styles.iconButton}
              >
                <Info size={18} color={colors.muted} />
              </Pressable>
            </View>
            {showInfo && (
              <Text style={styles.detail}>
                Tiến độ đọc tính khi mở chương thành công và ghi lịch sử, không tính lặp lại cùng
                chương. Hai mốc 3 và 10 chương có thể nhận riêng. Yêu thích và dấu trang tính khi
                tạo mới trong ngày; xóa không mất tiến độ đã ghi nhận. Mỗi thưởng nhận một lần/ngày,
                làm mới lúc 00:00 giờ Việt Nam.
              </Text>
            )}
            <View
              style={{ backgroundColor: colors.surface, borderRadius: 20, paddingHorizontal: 16 }}
            >
              {[...tasks.data.missions]
                .sort(
                  (a, b) =>
                    ['READ_THREE', 'READ_TEN', 'FAVORITE', 'BOOKMARK'].indexOf(a.kind) -
                    ['READ_THREE', 'READ_TEN', 'FAVORITE', 'BOOKMARK'].indexOf(b.kind),
                )
                .map((m, index) => {
                  const Icon = m.claimed
                    ? Check
                    : m.kind === 'FAVORITE'
                      ? Heart
                      : m.kind === 'BOOKMARK'
                        ? Bookmark
                        : BookOpen;
                  return (
                    <View
                      key={m.kind}
                      style={{
                        paddingVertical: 18,
                        gap: 12,
                        borderTopWidth: index ? 1 : 0,
                        borderTopColor: colors.border,
                      }}
                    >
                      <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
                        <View style={styles.smallIcon}>
                          <Icon size={20} color={colors.primaryForeground} />
                        </View>
                        <View style={{ flex: 1, gap: 4 }}>
                          <Text style={styles.missionTitle}>{m.title}</Text>
                          <Text style={styles.detail}>
                            {m.progress}/{m.target} · {m.claimed ? 'Hoàn thành' : 'Hôm nay'}
                          </Text>
                        </View>
                        <Text style={styles.reward}>+{m.reward}</Text>
                      </View>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
                        <View style={[styles.track, { flex: 1 }]}>
                          <View
                            style={[
                              styles.bar,
                              {
                                width: `${Math.min(100, (m.progress / Math.max(1, m.target)) * 100)}%`,
                              },
                            ]}
                          />
                        </View>
                        <RewardButton
                          label={
                            m.claimed
                              ? 'Đã nhận thưởng'
                              : m.progress >= m.target
                                ? `Nhận ${m.reward} Coin`
                                : 'Đang thực hiện'
                          }
                          disabled={m.claimed || m.progress < m.target || mutation.isPending}
                          onPress={() => void claim(m.kind)}
                        />
                      </View>
                    </View>
                  );
                })}
            </View>
          </>
        )
      )}
      <Text style={styles.sectionTitle}>Lịch sử Coin</Text>
      {wallet.isPending ? (
        <LoadingState label="Đang tải ví…" />
      ) : wallet.error ? (
        <ErrorState
          message={safeError(wallet.error).message}
          onRetry={() => void wallet.refetch()}
        />
      ) : (
        wallet.data && (
          <>
            {!transactions.length && (
              <EmptyState
                title="Chưa có giao dịch"
                message="Hãy điểm danh để nhận những Coin đầu tiên."
              />
            )}
            {transactions.map((t) => (
              <View style={styles.transaction} key={t.id}>
                {t.amount > 0 ? (
                  <ArrowDownLeft color={colors.primaryForeground} size={22} />
                ) : (
                  <ArrowUpRight color={colors.gold} size={22} />
                )}
                <View style={{ flex: 1, gap: 5 }}>
                  <Text style={{ color: colors.ink, fontWeight: '600' }}>{t.description}</Text>
                  <Text style={ui.caption}>
                    {new Date(t.createdAt).toLocaleString('vi-VN')} · Số dư {t.balanceAfter}
                  </Text>
                </View>
                <Text
                  style={[
                    styles.reward,
                    { color: t.amount > 0 ? colors.primaryForeground : colors.gold },
                  ]}
                >
                  {t.amount > 0 ? '+' : ''}
                  {t.amount}
                </Text>
              </View>
            ))}
            {wallet.hasNextPage && (
              <Action
                label={wallet.isFetchingNextPage ? 'Đang tải…' : 'Xem thêm giao dịch'}
                disabled={wallet.isFetching}
                onPress={() => void wallet.fetchNextPage()}
              />
            )}
          </>
        )
      )}
      <Text style={styles.footnote}>Coin chỉ dùng trong ứng dụng, không quy đổi thành tiền.</Text>
    </ScreenContainer>
  );
}
function WalletHeader({ refresh, busy = false }: { refresh?: () => void; busy?: boolean }) {
  const colors = useColors(),
    styles = useStyles(),
    router = useRouter();
  return (
    <View style={styles.balanceTop}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Quay lại"
        style={styles.iconButton}
        onPress={() => (router.canGoBack() ? router.back() : router.replace('/profile'))}
      >
        <ArrowLeft size={22} color={colors.ink} />
      </Pressable>
      <Text accessibilityRole="header" style={styles.pageTitle}>
        Ví Coin
      </Text>
      {refresh ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Làm mới ví và nhiệm vụ"
          disabled={busy}
          onPress={refresh}
          style={[styles.iconButton, busy && { opacity: 0.4 }]}
        >
          <RefreshCw size={19} color={colors.ink} />
        </Pressable>
      ) : (
        <View style={styles.iconButton} />
      )}
    </View>
  );
}
function RewardButton({
  label,
  disabled,
  onPress,
}: {
  label: string;
  disabled: boolean;
  onPress: () => void;
}) {
  const styles = useStyles();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[styles.claim, disabled && styles.claimDisabled]}
    >
      <Text style={[styles.claimText, disabled && styles.claimTextDisabled]}>{label}</Text>
    </Pressable>
  );
}
const useStyles = () => {
  const colors = useColors();
  return useMemo(
    () =>
      StyleSheet.create({
        pageTitle: { color: colors.ink, fontSize: 18, fontWeight: '600' },
        balanceTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
        iconButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
        coinIcon: {
          width: 48,
          height: 48,
          borderRadius: 16,
          backgroundColor: colors.primarySoft,
          alignItems: 'center',
          justifyContent: 'center',
        },
        smallIcon: {
          width: 40,
          height: 40,
          borderRadius: 13,
          backgroundColor: colors.primarySoft,
          alignItems: 'center',
          justifyContent: 'center',
        },
        sectionTitle: { color: colors.ink, fontSize: 16, fontWeight: '600' },
        missionTitle: { color: colors.ink, fontSize: 14, fontWeight: '600', lineHeight: 21 },
        detail: { color: colors.muted, fontSize: 12, lineHeight: 19 },
        footnote: { color: colors.muted, fontSize: 11, lineHeight: 18, textAlign: 'center' },
        claim: {
          minHeight: 44,
          paddingVertical: 12,
          paddingHorizontal: 18,
          borderRadius: 22,
          backgroundColor: colors.primary,
          alignItems: 'center',
          justifyContent: 'center',
        },
        claimDisabled: { backgroundColor: colors.elevated },
        claimText: { color: colors.onPrimary, fontSize: 13, fontWeight: '600' },
        claimTextDisabled: { color: colors.muted },
        guest: { flex: 1, justifyContent: 'center', paddingVertical: 28 },
        guestCard: {
          backgroundColor: colors.surface,
          borderRadius: 26,
          borderWidth: 1,
          borderColor: colors.border,
          padding: 24,
          alignItems: 'center',
          gap: 15,
        },
        guestIcon: {
          width: 64,
          height: 64,
          borderRadius: 22,
          backgroundColor: colors.primary,
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: 2,
        },
        guestEyebrow: {
          color: colors.primaryForeground,
          fontSize: 11,
          fontWeight: '700',
          letterSpacing: 1.3,
        },
        guestTitle: {
          color: colors.ink,
          fontSize: 23,
          lineHeight: 30,
          fontWeight: '700',
          textAlign: 'center',
          letterSpacing: -0.4,
        },
        guestDescription: {
          color: colors.muted,
          fontSize: 14,
          lineHeight: 22,
          textAlign: 'center',
        },
        guestPerks: { width: '100%', gap: 10, paddingVertical: 5 },
        guestPerk: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 36 },
        guestPerkText: { color: colors.ink, fontSize: 13 },
        guestLogin: {
          width: '100%',
          minHeight: 50,
          borderRadius: 16,
          backgroundColor: colors.primary,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 9,
          paddingHorizontal: 18,
        },
        guestLoginText: { color: colors.onPrimary, fontSize: 15, fontWeight: '700' },
        guestRegister: {
          width: '100%',
          minHeight: 46,
          alignItems: 'center',
          justifyContent: 'center',
        },
        guestRegisterText: { color: colors.primaryForeground, fontSize: 14, fontWeight: '600' },
        hero: {
          backgroundColor: colors.brandDeep,
          padding: 22,
          borderRadius: radius.lg,
          gap: 6,
        },
        heroLabel: { color: '#FFFFFFCC', fontSize: 13 },
        unit: { color: '#FFFFFF', fontSize: 16, fontWeight: '500' },
        balance: { color: '#FFFFFF', fontSize: 44, fontWeight: '700', letterSpacing: -1.5 },
        heroFoot: { color: colors.muted, fontSize: 13 },
        row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
        card: {
          backgroundColor: colors.surface,
          borderColor: colors.border,
          borderWidth: 0,
          borderRadius: radius.md,
          padding: 16,
          gap: 12,
        },
        reward: { fontWeight: '700', color: colors.primaryForeground, fontSize: 13 },
        track: { height: 4, borderRadius: 5, backgroundColor: colors.border, overflow: 'hidden' },
        bar: { height: 4, backgroundColor: colors.primary },
        success: {
          color: colors.primaryForeground,
          padding: 14,
          backgroundColor: colors.primarySoft,
          borderRadius: radius.sm,
        },
        transaction: {
          flexDirection: 'row',
          gap: 12,
          alignItems: 'center',
          backgroundColor: colors.surface,
          padding: 16,
          borderRadius: radius.md,
        },
      }),
    [colors],
  );
};

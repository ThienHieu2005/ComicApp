import { useMemo, useRef, useState } from 'react';
import { Link, Redirect } from 'expo-router';
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  UserRound,
  ChevronRight,
  Wallet,
  BookMarked,
  History,
  Bookmark,
  ShieldCheck,
  Pencil,
  LogOut,
  ArrowRight,
  Info,
} from 'lucide-react-native';
import { useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../../hooks/use-auth';
import { authSession } from '../../services/runtime';
import { ScreenContainer } from '../../components/ScreenContainer';
import { ErrorState } from '../../components/States';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { useColors, radius } from '../../lib/theme';
import { useUi } from '../stories/ui';
import { clearPrivateCache } from '../library/session';
import { AvatarEditor } from './AvatarEditor';
import { ProfileEditor } from './ProfileEditor';
import { ChangePasswordForm } from './ChangePasswordForm';
import { AppearancePicker } from '../../components/AppearancePicker';
export default function ProfileScreen({ requireLogin = false }: { requireLogin?: boolean }) {
  const auth = useAuth();
  return (
    <ProfileContent
      key={`${auth.user?.id ?? 'guest'}:${authSession.generation()}`}
      requireLogin={requireLogin}
    />
  );
}
function ProfileContent({ requireLogin }: { requireLogin: boolean }) {
  const colors = useColors();
  const ui = useUi();
  const styles = useStyles();

  const auth = useAuth();
  const client = useQueryClient();
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [avatarEditing, setAvatarEditing] = useState(false);
  const [editing, setEditing] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);
  const active = auth.status === 'authenticated' && auth.user?.status === 'ACTIVE';
  const lock = useRef(false);
  if (requireLogin && !active)
    return <Redirect href={{ pathname: '/login', params: { next: '/account' } }} />;
  async function logout() {
    if (lock.current) return;
    lock.current = true;
    const epoch = authSession.generation();
    setConfirm(false);
    setBusy(true);
    try {
      await clearPrivateCache(client);
      if (authSession.generation() === epoch) await authSession.logout();
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScreenContainer>
        <View style={styles.intro}>
          <Text accessibilityRole="header" style={styles.pageTitle}>
            {requireLogin ? 'Tài khoản độc giả' : 'Tài khoản'}
          </Text>
          {active && <Text style={styles.subtitle}>Không gian riêng của bạn đọc.</Text>}
        </View>
        {auth.notice &&
          (auth.notice === 'Đổi mật khẩu thành công. Vui lòng đăng nhập lại.' ? (
            <Text accessibilityRole="alert" style={[ui.body, { color: colors.primaryForeground }]}>
              {auth.notice}
            </Text>
          ) : (
            <ErrorState message={auth.notice} />
          ))}
        {active && auth.user ? (
          <>
            <View style={styles.card}>
              <View style={styles.identity}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Đổi ảnh đại diện"
                  onPress={() => setAvatarEditing(true)}
                >
                  <Avatar
                    key={`${auth.user.id}:${auth.user.avatarUrl}`}
                    url={auth.user.avatarUrl}
                  />
                  <View
                    style={{
                      position: 'absolute',
                      right: -3,
                      bottom: -3,
                      backgroundColor: colors.surface,
                      borderRadius: 12,
                      padding: 5,
                    }}
                  >
                    <Pencil size={12} color={colors.primaryForeground} />
                  </View>
                </Pressable>
                {avatarEditing && <AvatarEditor onClose={() => setAvatarEditing(false)} />}
                <View style={{ flex: 1, gap: 4 }}>
                  <Text style={styles.name}>{auth.user.displayName}</Text>
                  <Text style={ui.body}>@{auth.user.username}</Text>
                </View>
                <ShieldCheck size={22} color={colors.accent} />
              </View>
              <Text style={styles.email}>{auth.user.email}</Text>
              <View style={styles.badges}>
                <Text style={styles.badge}>Tài khoản {auth.user.role}</Text>
                <Text style={styles.badge}>Đang hoạt động</Text>
              </View>
            </View>
            <Link href="/wallet" asChild>
              <Pressable accessibilityRole="button" style={styles.wallet}>
                <View style={styles.identity}>
                  <View style={styles.walletIcon}>
                    <Wallet color={colors.accent} size={24} />
                  </View>
                  <View style={{ flex: 1, gap: 5 }}>
                    <Text style={styles.walletTitle}>Ví Coin · Điểm danh · Nhiệm vụ</Text>
                    <Text style={ui.caption}>Nhận thưởng mỗi ngày, khám phá chương VIP</Text>
                  </View>
                  <ChevronRight size={19} color={colors.muted} />
                </View>
              </Pressable>
            </Link>
            <View style={styles.section}>
              <Text style={styles.sectionLabel}>HỒ SƠ & BẢO MẬT</Text>
              <View style={styles.menu}>
                {editing ? (
                  <ProfileEditor onClose={() => setEditing(false)} />
                ) : (
                  <MenuAction
                    Icon={Pencil}
                    label="Chỉnh sửa hồ sơ"
                    onPress={() => {
                      setChangingPassword(false);
                      setEditing(true);
                    }}
                  />
                )}
                {changingPassword ? (
                  <ChangePasswordForm onClose={() => setChangingPassword(false)} />
                ) : (
                  <MenuAction
                    Icon={ShieldCheck}
                    label="Đổi mật khẩu"
                    onPress={() => {
                      setEditing(false);
                      setChangingPassword(true);
                    }}
                  />
                )}
              </View>
            </View>
            <View style={styles.section}>
              <Text style={styles.sectionLabel}>THƯ VIỆN CỦA BẠN</Text>
              <View style={styles.menu}>
                <MenuLink href="/library" label="Mở giá sách" Icon={BookMarked} />
                <MenuLink href="/bookmarks" label="Dấu trang đã lưu" Icon={Bookmark} />
                <MenuLink href="/history" label="Lịch sử đọc" Icon={History} />
              </View>
            </View>
            <MenuAction
              danger
              Icon={LogOut}
              label={busy ? 'Đang đăng xuất…' : 'Đăng xuất'}
              disabled={busy}
              onPress={() => setConfirm(true)}
            />
          </>
        ) : (
          <View style={styles.guest}>
            <View
              style={styles.guestAvatar}
              accessible={false}
              importantForAccessibility="no-hide-descendants"
              aria-hidden
            >
              <UserRound size={38} strokeWidth={1.4} color={colors.primaryForeground} />
            </View>
            <Text style={styles.guestTitle}>Chào bạn đọc</Text>
            <Text style={styles.guestDescription}>
              Đăng nhập để lưu truyện và đồng bộ{'\n'}vị trí đọc của bạn.
            </Text>
            <View style={styles.guestActions}>
              <Link href={{ pathname: '/login', params: { next: '/profile' } }} asChild>
                <Pressable accessibilityRole="button" style={styles.guestLogin}>
                  <Text style={styles.guestLoginText}>Đăng nhập</Text>
                  <ArrowRight size={17} color={colors.onPrimary} />
                </Pressable>
              </Link>
              <Link href={{ pathname: '/register', params: { next: '/profile' } }} asChild>
                <Pressable accessibilityRole="button" style={styles.guestRegister}>
                  <Text style={styles.guestRegisterText}>Đăng ký</Text>
                </Pressable>
              </Link>
            </View>
            <Link href="/explore" style={styles.guestBrowse}>
              Tiếp tục khám phá truyện →
            </Link>
          </View>
        )}
        <AppearancePicker />
        <View style={styles.menu}>
          <MenuLink href="/about" label="Thông tin ứng dụng" Icon={Info} />
        </View>
        <ConfirmDialog
          visible={active && confirm}
          title="Đăng xuất khỏi ứng dụng?"
          message="Giá sách, tiến độ và lịch sử trên máy chủ vẫn được giữ lại."
          busy={busy}
          onCancel={() => setConfirm(false)}
          onConfirm={() => {
            void logout();
          }}
        />
      </ScreenContainer>
    </KeyboardAvoidingView>
  );
}
type MenuIcon = typeof UserRound;
function MenuAction({
  label,
  Icon,
  onPress,
  disabled = false,
  danger = false,
}: {
  label: string;
  Icon: MenuIcon;
  onPress: () => void;
  disabled?: boolean;
  danger?: boolean;
}) {
  const colors = useColors();
  const styles = useStyles();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[styles.menuRow, danger && styles.logoutRow, disabled && { opacity: 0.5 }]}
    >
      <View style={styles.menuIcon}>
        <Icon size={19} color={colors.primaryForeground} />
      </View>
      <Text style={[styles.menuText, danger && { color: colors.danger }]}>{label}</Text>
      <ChevronRight size={17} color={colors.muted} />
    </Pressable>
  );
}
function MenuLink({
  href,
  label,
  Icon,
}: {
  href: '/library' | '/bookmarks' | '/history' | '/about';
  label: string;
  Icon: MenuIcon;
}) {
  const colors = useColors();
  const styles = useStyles();

  return (
    <Link href={href} asChild>
      <Pressable accessibilityRole="button" style={styles.menuRow}>
        <View style={styles.menuIcon}>
          <Icon size={19} color={colors.primaryForeground} />
        </View>
        <Text style={styles.menuText}>{label}</Text>
        <ChevronRight size={17} color={colors.muted} />
      </Pressable>
    </Link>
  );
}
function Avatar({ url }: { url: string | null }) {
  const colors = useColors();
  const styles = useStyles();

  const [failed, setFailed] = useState(false);
  if (url && /^https?:\/\//.test(url) && !failed)
    return (
      <Image
        source={{ uri: url }}
        accessibilityLabel="Ảnh đại diện"
        style={styles.avatar}
        onError={() => setFailed(true)}
      />
    );
  return (
    <View style={[styles.avatar, styles.fallback]}>
      <UserRound color={colors.primaryForeground} size={30} />
    </View>
  );
}
const useStyles = () => {
  const colors = useColors();
  return useMemo(
    () =>
      StyleSheet.create({
        intro: { gap: 5 },
        pageTitle: { color: colors.ink, fontSize: 27, fontWeight: '700', letterSpacing: -0.6 },
        subtitle: { color: colors.muted, fontSize: 13, lineHeight: 20 },
        name: { color: colors.ink, fontSize: 21, fontWeight: '700', lineHeight: 28 },
        email: { color: colors.muted, fontSize: 13, lineHeight: 20 },
        badges: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
        badge: {
          color: colors.primaryForeground,
          backgroundColor: colors.primarySoft,
          paddingHorizontal: 10,
          paddingVertical: 5,
          borderRadius: 8,
          fontSize: 11,
          fontWeight: '600',
        },
        section: { gap: 9 },
        sectionLabel: {
          color: colors.muted,
          fontSize: 11,
          fontWeight: '700',
          letterSpacing: 1,
          paddingLeft: 4,
        },
        menuIcon: {
          width: 34,
          height: 34,
          borderRadius: 11,
          backgroundColor: colors.primarySoft,
          alignItems: 'center',
          justifyContent: 'center',
        },
        walletTitle: { color: colors.ink, fontSize: 15, fontWeight: '700', lineHeight: 22 },
        logoutRow: {
          paddingHorizontal: 16,
          borderWidth: 1,
          borderColor: colors.border,
          borderRadius: 18,
          backgroundColor: colors.surface,
        },
        guest: {
          alignItems: 'center',
          paddingTop: 24,
          paddingBottom: 10,
          gap: 12,
          width: '100%',
          maxWidth: 340,
          alignSelf: 'center',
        },
        guestAvatar: {
          width: 80,
          height: 80,
          borderRadius: 28,
          backgroundColor: colors.primarySoft,
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: 8,
        },
        guestTitle: {
          color: colors.ink,
          fontSize: 24,
          fontWeight: '700',
          letterSpacing: -0.5,
          textAlign: 'center',
        },
        guestDescription: {
          color: colors.muted,
          fontSize: 14,
          lineHeight: 23,
          textAlign: 'center',
        },
        guestActions: { width: '100%', gap: 10, marginTop: 12 },
        guestLogin: {
          minHeight: 50,
          borderRadius: 15,
          backgroundColor: colors.primary,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 10,
          padding: 12,
        },
        guestLoginText: { color: colors.onPrimary, fontSize: 15, fontWeight: '700' },
        guestRegister: {
          minHeight: 50,
          borderRadius: 15,
          borderWidth: 1,
          borderColor: colors.border,
          alignItems: 'center',
          justifyContent: 'center',
          padding: 12,
        },
        guestRegisterText: { color: colors.ink, fontSize: 14, fontWeight: '600' },
        guestBrowse: {
          color: colors.muted,
          fontSize: 13,
          paddingVertical: 15,
          paddingHorizontal: 8,
          textAlign: 'center',
        },
        identity: { flexDirection: 'row', alignItems: 'center', gap: 14 },
        wallet: {
          backgroundColor: colors.surface,
          borderRadius: radius.lg,
          padding: 18,
          borderWidth: 1,
          borderColor: colors.border,
        },
        walletIcon: {
          width: 48,
          height: 48,
          borderRadius: 18,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: colors.primarySoft,
        },
        menu: {
          backgroundColor: colors.surface,
          borderRadius: radius.lg,
          paddingHorizontal: 16,
          paddingVertical: 4,
          borderWidth: 1,
          borderColor: colors.border,
          gap: 2,
        },
        menuRow: {
          flexDirection: 'row',
          alignItems: 'center',
          gap: 14,
          minHeight: 58,
          paddingHorizontal: 4,
          paddingVertical: 11,
        },
        menuText: { color: colors.ink, flex: 1, fontSize: 14, lineHeight: 21 },
        card: {
          backgroundColor: colors.surface,
          padding: 18,
          borderRadius: radius.lg,
          gap: 12,
          borderWidth: 1,
          borderColor: colors.border,
        },
        avatar: { width: 64, height: 64, borderRadius: 22 },
        fallback: {
          backgroundColor: colors.primarySoft,
          justifyContent: 'center',
          alignItems: 'center',
        },
      }),
    [colors],
  );
};

import { useMemo, useCallback, useRef, useState } from 'react';
import { Link, Redirect, useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Eye, EyeOff } from 'lucide-react-native';
import { ScreenContainer } from '../../components/ScreenContainer';
import { ErrorState } from '../../components/States';
import { useAuth } from '../../hooks/use-auth';
import { authSession, authTransport } from '../../services/runtime';
import { ApiError, safeError } from '../../lib/errors';
import { useColors, typography } from '../../lib/theme';
import { Action, useUi } from '../stories/ui';
import { clearPrivateCache } from '../library/session';
import { fieldErrors, loginSchema, registerSchema } from './validation';
import { returnHref, safeReturnPath } from './navigation';

export default function AuthScreen({ register = false }: { register?: boolean }) {
  const colors = useColors();
  const ui = useUi();
  const styles = useStyles();

  const auth = useAuth();
  const router = useRouter();
  const client = useQueryClient();
  const params = useLocalSearchParams<{ next?: string; registered?: string }>();
  const next = safeReturnPath(params.next);
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirm] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const lock = useRef(false);
  const focused = useRef(true);
  useFocusEffect(
    useCallback(() => {
      focused.current = true;
      return () => {
        focused.current = false;
        setPassword('');
        setConfirm('');
        setShow(false);
      };
    }, [setPassword, setConfirm, setShow]),
  );
  async function submit() {
    if (lock.current || auth.status === 'signing-in') return;
    const parsed = register
      ? registerSchema.safeParse({ username, email, password, confirmPassword })
      : loginSchema.safeParse({ email, password });
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      return;
    }
    lock.current = true;
    setBusy(true);
    setErrors({});
    setError(null);
    try {
      if (register) {
        const values = registerSchema.parse({ username, email, password, confirmPassword });
        const account = await authTransport.register({
          username: values.username,
          email: values.email,
          password: values.password,
        });
        if (account.role !== 'USER' || account.status !== 'ACTIVE')
          throw new ApiError(502, 'Phản hồi đăng ký chưa hợp lệ.');
        if (focused.current)
          router.replace({ pathname: '/login', params: { next, registered: '1' } });
      } else {
        await clearPrivateCache(client);
        if (!focused.current) return;
        await authSession.login({ email: parsed.data.email, password: parsed.data.password });
        if (focused.current) router.replace(returnHref(next));
      }
    } catch (failure) {
      const safe = safeError(failure);
      if (focused.current)
        setError(
          register && safe.status === 409
            ? 'Email hoặc username đã được sử dụng.'
            : !register && safe.status === 401
              ? 'Email hoặc mật khẩu chưa đúng, hoặc phiên không hợp lệ.'
              : safe.message,
        );
    } finally {
      lock.current = false;
      setPassword('');
      setConfirm('');
      setShow(false);
      setBusy(false);
    }
  }
  if (auth.status === 'authenticated' && auth.user?.status === 'ACTIVE' && !busy)
    return <Redirect href={returnHref(next)} />;
  const disabled = busy || auth.status === 'signing-in';
  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScreenContainer>
        <View style={styles.topbar}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Quay lại"
            disabled={disabled}
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/profile'))}
            style={styles.back}
          >
            <ArrowLeft size={22} color={colors.ink} />
          </Pressable>
          <Text style={styles.brand}>ComicApp</Text>
          <View style={styles.back} />
        </View>
        <View style={styles.intro}>
          <View style={styles.mark}>
            <Image
              source={require('../../../assets/book-icon.png')}
              accessibilityLabel="Logo ComicApp"
              style={{ width: 60, height: 60 }}
            />
          </View>
          <Text accessibilityRole="header" style={styles.title}>
            {register ? 'Tạo tài khoản' : 'Chào bạn trở lại'}
          </Text>
          <Text style={styles.subtitle}>
            {register
              ? 'Lưu truyện yêu thích, đọc tiếp ở bất cứ đâu.'
              : 'Đăng nhập để tiếp tục câu chuyện của bạn.'}
          </Text>
        </View>
        {!register && params.registered === '1' && (
          <Text accessibilityRole="alert" style={ui.body}>
            Đăng ký thành công. Hãy đăng nhập để tiếp tục.
          </Text>
        )}
        {!error && auth.notice === 'Đổi mật khẩu thành công. Vui lòng đăng nhập lại.' ? (
          <Text accessibilityRole="alert" style={[ui.body, { color: colors.primaryForeground }]}>
            {auth.notice}
          </Text>
        ) : error || auth.notice ? (
          <ErrorState message={error ?? auth.notice!} />
        ) : null}
        <View style={styles.form}>
          {register && (
            <>
              <Text style={styles.label}>Tên người dùng</Text>
              <TextInput
                accessibilityLabel="Username"
                placeholder="Ví dụ: ban_doc123"
                placeholderTextColor={colors.muted}
                value={username}
                onChangeText={setUsername}
                editable={!disabled}
                autoCapitalize="none"
                autoCorrect={false}
                textContentType="username"
                maxLength={64}
                style={styles.input}
              />
              {errors.username && (
                <Text accessibilityRole="alert" style={styles.error}>
                  {errors.username}
                </Text>
              )}
            </>
          )}
          <Text style={styles.label}>Email</Text>
          <TextInput
            accessibilityLabel="Email"
            placeholder="ban@example.com"
            placeholderTextColor={colors.muted}
            value={email}
            onChangeText={setEmail}
            editable={!disabled}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="email"
            textContentType="emailAddress"
            maxLength={254}
            style={styles.input}
          />
          {errors.email && (
            <Text accessibilityRole="alert" style={styles.error}>
              {errors.email}
            </Text>
          )}
          <Text style={styles.label}>Mật khẩu</Text>
          <TextInput
            accessibilityLabel="Mật khẩu"
            placeholder={register ? 'Từ 8 đến 128 ký tự' : 'Nhập mật khẩu'}
            placeholderTextColor={colors.muted}
            value={password}
            onChangeText={setPassword}
            editable={!disabled}
            secureTextEntry={!show}
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete={register ? 'new-password' : 'current-password'}
            textContentType={register ? 'newPassword' : 'password'}
            maxLength={256}
            style={styles.input}
          />
          {errors.password && (
            <Text accessibilityRole="alert" style={styles.error}>
              {errors.password}
            </Text>
          )}
          {register && (
            <>
              <Text style={styles.label}>Xác nhận mật khẩu</Text>
              <TextInput
                accessibilityLabel="Xác nhận mật khẩu"
                placeholder="Nhập lại mật khẩu mới"
                placeholderTextColor={colors.muted}
                value={confirmPassword}
                onChangeText={setConfirm}
                editable={!disabled}
                secureTextEntry={!show}
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="new-password"
                maxLength={256}
                style={styles.input}
              />
              {errors.confirmPassword && (
                <Text accessibilityRole="alert" style={styles.error}>
                  {errors.confirmPassword}
                </Text>
              )}
            </>
          )}
          <View style={styles.formOptions}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={show ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
              disabled={disabled}
              onPress={() => setShow((value) => !value)}
              style={styles.visibility}
            >
              {show ? (
                <EyeOff size={17} color={colors.muted} />
              ) : (
                <Eye size={17} color={colors.muted} />
              )}
              <Text style={styles.optionText}>{show ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}</Text>
            </Pressable>
            {!register && !disabled && (
              <Link href="/forgot-password" style={styles.forgot}>
                Quên mật khẩu?
              </Link>
            )}
          </View>
          <Action
            label={disabled ? 'Đang xử lý…' : register ? 'Đăng ký' : 'Đăng nhập'}
            primary
            disabled={disabled}
            onPress={() => {
              void submit();
            }}
          />
        </View>
        {!disabled && (
          <View style={styles.footer}>
            <Link
              href={{ pathname: register ? '/login' : '/register', params: { next } }}
              style={styles.link}
            >
              {register ? 'Đã có tài khoản? Đăng nhập' : 'Chưa có tài khoản? Đăng ký'}
            </Link>
            <Link href="/profile" style={styles.guest}>
              Tiếp tục với vai trò khách
            </Link>
          </View>
        )}
      </ScreenContainer>
    </KeyboardAvoidingView>
  );
}
const useStyles = () => {
  const colors = useColors();
  return useMemo(
    () =>
      StyleSheet.create({
        topbar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
        back: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
        brand: { color: colors.ink, fontSize: 15, fontWeight: '600', letterSpacing: 0.3 },
        intro: { alignItems: 'center', gap: 12, paddingTop: 8, paddingBottom: 8 },
        mark: {
          width: 60,
          height: 60,
          borderRadius: 20,
          backgroundColor: colors.primarySoft,
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: 4,
        },
        title: {
          fontSize: 27,
          fontWeight: '700',
          letterSpacing: -0.6,
          color: colors.ink,
          textAlign: 'center',
        },
        subtitle: { fontSize: 13, lineHeight: 21, color: colors.muted, textAlign: 'center' },
        form: { gap: 10, paddingHorizontal: 8 },
        label: { fontSize: 13, color: colors.ink, fontWeight: '500', marginTop: 6 },
        formOptions: {
          flexDirection: 'row',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 4,
          marginBottom: 4,
        },
        visibility: { flexDirection: 'row', alignItems: 'center', gap: 7, minHeight: 44 },
        optionText: { fontSize: 12, color: colors.muted },
        forgot: { fontSize: 12, color: colors.primaryForeground, paddingVertical: 14 },
        footer: { alignItems: 'center', gap: 2 },
        guest: { fontSize: 13, color: colors.muted, paddingVertical: 12, minHeight: 44 },
        input: {
          ...typography.body,
          backgroundColor: colors.surface,
          borderWidth: 1,
          borderColor: colors.border,
          color: colors.ink,
          borderRadius: 14,
          padding: 14,
          minHeight: 52,
        },
        error: { ...typography.small, color: colors.danger },
        link: {
          color: colors.primaryForeground,
          fontSize: 13,
          lineHeight: 22,
          paddingVertical: 14,
          minHeight: 48,
        },
      }),
    [colors],
  );
};

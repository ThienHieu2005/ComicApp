import { useMemo, useCallback, useRef, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { ShieldCheck, Eye, EyeOff } from 'lucide-react-native';
import { useQueryClient } from '@tanstack/react-query';
import { authSession } from '../../services/runtime';
import { safeError } from '../../lib/errors';
import { useColors } from '../../lib/theme';
import { AccountFormSheet } from './AccountFormSheet';
import { clearPrivateCache, usePrivateScope } from '../library/session';
import { Action } from '../stories/ui';
import { changePasswordInput, passwordApi } from './change-password';

export function ChangePasswordForm({ onClose }: { onClose: () => void }) {
  const colors = useColors();
  const styles = useStyles();

  const scope = usePrivateScope(),
    client = useQueryClient();
  const [currentPassword, setCurrent] = useState(''),
    [newPassword, setNew] = useState(''),
    [confirmPassword, setConfirm] = useState(''),
    [show, setShow] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState('');
  const lock = useRef(false),
    focused = useRef(true);
  const clear = useCallback(() => {
    setCurrent('');
    setNew('');
    setConfirm('');
    setShow(false);
  }, []);
  useFocusEffect(
    useCallback(() => {
      focused.current = true;
      return () => {
        focused.current = false;
        clear();
      };
    }, [clear]),
  );
  async function submit() {
    if (lock.current || !scope.active()) return;
    const parsed = changePasswordInput.safeParse({ currentPassword, newPassword, confirmPassword });
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      setError(issue.code === 'custom' ? issue.message : 'Mật khẩu cần từ 8 đến 128 ký tự.');
      return;
    }
    lock.current = true;
    setBusy(true);
    setError('');
    try {
      await scope.run((signal) => passwordApi.change(parsed.data, signal));
      if (!scope.active()) return;
      clear();
      await clearPrivateCache(client);
      if (scope.active()) await authSession.passwordChanged(scope.epoch);
    } catch (failure) {
      if (focused.current && scope.active()) setError(safeError(failure).message);
    } finally {
      lock.current = false;
      if (focused.current) {
        clear();
        setBusy(false);
      }
    }
  }
  return (
    <AccountFormSheet
      title="Đổi mật khẩu"
      closeLabel="Hủy đổi mật khẩu"
      busy={busy}
      onClose={() => {
        clear();
        onClose();
      }}
    >
      <View
        style={{
          flexDirection: 'row',
          gap: 10,
          alignItems: 'flex-start',
          padding: 14,
          borderRadius: 14,
          backgroundColor: colors.primarySoft,
        }}
      >
        <ShieldCheck size={20} color={colors.primaryForeground} />
        <Text style={{ flex: 1, color: colors.muted, fontSize: 12, lineHeight: 19 }}>
          Dùng mật khẩu mới từ 8–128 ký tự. Sau khi đổi, bạn cần đăng nhập lại trên các thiết bị.
        </Text>
      </View>
      {(
        [
          ['Mật khẩu hiện tại', currentPassword, setCurrent, false],
          ['Mật khẩu mới', newPassword, setNew, true],
          ['Xác nhận mật khẩu mới', confirmPassword, setConfirm, true],
        ] as const
      ).map(([label, value, onChangeText, isNew]) => (
        <View key={label} style={{ gap: 8 }}>
          <Text style={styles.label}>{label}</Text>
          <TextInput
            accessibilityLabel={label}
            placeholder={
              label === 'Xác nhận mật khẩu mới'
                ? 'Nhập lại mật khẩu mới'
                : isNew
                  ? 'Nhập mật khẩu mới'
                  : 'Nhập mật khẩu hiện tại'
            }
            placeholderTextColor={colors.muted}
            value={value}
            onChangeText={onChangeText}
            editable={!busy}
            secureTextEntry={!show}
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete={isNew ? 'new-password' : 'current-password'}
            textContentType={isNew ? 'newPassword' : 'password'}
            maxLength={129}
            style={styles.input}
          />
        </View>
      ))}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={show ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
        disabled={busy}
        onPress={() => setShow(!show)}
        style={{ flexDirection: 'row', gap: 8, alignItems: 'center', minHeight: 44 }}
      >
        {show ? <EyeOff size={18} color={colors.muted} /> : <Eye size={18} color={colors.muted} />}
        <Text style={{ color: colors.muted, fontSize: 13 }}>
          {show ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
        </Text>
      </Pressable>
      {!!error && (
        <Text
          accessibilityRole="alert"
          style={{ color: colors.danger, fontSize: 13, lineHeight: 20 }}
        >
          {error}
        </Text>
      )}
      <Action
        primary
        label={busy ? 'Đang đổi mật khẩu…' : 'Lưu mật khẩu mới'}
        disabled={busy}
        onPress={() => {
          void submit();
        }}
      />
    </AccountFormSheet>
  );
}
const useStyles = () => {
  const colors = useColors();
  return useMemo(
    () =>
      StyleSheet.create({
        label: { color: colors.ink, fontSize: 13, fontWeight: '600' },
        input: {
          backgroundColor: colors.background,
          borderColor: colors.border,
          borderWidth: 1,
          borderRadius: 12,
          minHeight: 52,
          paddingHorizontal: 14,
          fontSize: 14,
          color: colors.ink,
        },
      }),
    [colors],
  );
};

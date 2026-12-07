import { useState } from 'react';
import { Image, Pressable, Text, View } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { authSession } from '../../services/runtime';
import { ApiError, safeError } from '../../lib/errors';
import { ErrorState, LoadingState } from '../../components/States';
import { usePrivateScope } from '../library/session';
import { feedbackApi, profileInput } from '../feedback/api';
import { Field, useFeedbackAction } from '../feedback/shared';
import { Action, useUi } from '../stories/ui';
import { AvatarEditor } from './AvatarEditor';
import { AccountFormSheet } from './AccountFormSheet';
import { useColors } from '../../lib/theme';
import type { AuthUser } from '../../types/auth';
export function ProfileEditor({ onClose }: { onClose: () => void }) {
  const scope = usePrivateScope();
  const current = useQuery({
    queryKey: [...scope.prefix, 'profile'],
    enabled: !!scope.userId,
    queryFn: ({ signal }) => scope.run((owned) => feedbackApi.me(owned), signal),
    staleTime: 0,
  });
  if (current.isPending) return <LoadingState label="Đang tải hồ sơ hiện tại…" />;
  if (current.error)
    return (
      <ErrorState
        message={safeError(current.error).message}
        onRetry={() => {
          void current.refetch();
        }}
      />
    );
  if (!current.data || current.data.id !== scope.userId)
    return <ErrorState message="Hồ sơ không thuộc phiên hiện tại." />;
  return <ProfileForm user={current.data} onClose={onClose} />;
}
function ProfileForm({ user, onClose }: { user: AuthUser; onClose: () => void }) {
  const ui = useUi();
  const colors = useColors();
  const [imageFailed, setImageFailed] = useState(false);

  const client = useQueryClient();
  const [name, setName] = useState(user.displayName);
  const [choosingAvatar, setChoosingAvatar] = useState(false);
  const action = useFeedbackAction();
  if (choosingAvatar) return <AvatarEditor onClose={() => setChoosingAvatar(false)} />;
  return (
    <AccountFormSheet
      title="Chỉnh sửa hồ sơ"
      closeLabel="Hủy sửa hồ sơ"
      busy={action.busy}
      onClose={onClose}
    >
      <View style={{ alignItems: 'center', gap: 10, paddingVertical: 8 }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Thay ảnh đại diện"
          disabled={action.busy}
          onPress={() => {
            setImageFailed(false);
            setChoosingAvatar(true);
          }}
        >
          {user.avatarUrl && !imageFailed ? (
            <Image
              source={{ uri: user.avatarUrl }}
              onError={() => setImageFailed(true)}
              style={{ width: 84, height: 84, borderRadius: 42 }}
            />
          ) : (
            <View
              style={{
                width: 84,
                height: 84,
                borderRadius: 42,
                backgroundColor: colors.primarySoft,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Text style={{ color: colors.primaryForeground, fontSize: 24, fontWeight: '600' }}>
                {user.displayName.trim().charAt(0).toUpperCase()}
              </Text>
            </View>
          )}
        </Pressable>
        <Pressable
          accessibilityRole="button"
          disabled={action.busy}
          onPress={() => {
            setImageFailed(false);
            setChoosingAvatar(true);
          }}
          style={{ minHeight: 44, justifyContent: 'center' }}
        >
          <Text style={{ color: colors.primaryForeground, fontSize: 13, fontWeight: '600' }}>
            Đổi ảnh đại diện
          </Text>
        </Pressable>
      </View>
      <Field
        label="Tên hiển thị"
        value={name}
        onChange={setName}
        maxLength={100}
        disabled={action.busy}
        multiline={false}
      />
      <Text style={ui.caption}>Tên này hiển thị khi bạn bình luận và đánh giá truyện.</Text>
      <View style={{ backgroundColor: colors.elevated, borderRadius: 16, padding: 16, gap: 14 }}>
        <View style={{ gap: 5 }}>
          <Text style={ui.caption}>Tên đăng nhập</Text>
          <Text selectable style={{ color: colors.ink, fontSize: 14 }}>
            @{user.username}
          </Text>
        </View>
        <View style={{ height: 1, backgroundColor: colors.border }} />
        <View style={{ gap: 5 }}>
          <Text style={ui.caption}>Email</Text>
          <Text selectable style={{ color: colors.ink, fontSize: 14 }}>
            {user.email}
          </Text>
        </View>
      </View>
      <Text style={ui.caption}>Tên đăng nhập và email hiện chưa hỗ trợ thay đổi.</Text>
      <Action
        label="Lưu hồ sơ"
        primary
        disabled={action.busy}
        onPress={() => {
          const input = profileInput.safeParse({
            displayName: name,
          });
          if (!input.success) {
            action.setError('Tên hiển thị cần 1–100 ký tự.');
            return;
          }
          void action.run(async (signal) => {
            const updated = await feedbackApi.updateProfile(input.data, signal);
            if (updated.id !== user.id || updated.username !== user.username)
              throw new ApiError(502, 'Hồ sơ phản hồi không khớp tài khoản hiện tại.');
            if (action.scope.active()) {
              authSession.store.setState({ user: updated });
              client.setQueryData([...action.scope.prefix, 'profile'], updated);
              void client.invalidateQueries({ queryKey: ['public', 'feedback'] });
            }
          }, onClose);
        }}
      />
      {action.error && (
        <Text
          accessibilityRole="alert"
          style={{ color: colors.danger, fontSize: 13, lineHeight: 20 }}
        >
          {action.error}
        </Text>
      )}
    </AccountFormSheet>
  );
}

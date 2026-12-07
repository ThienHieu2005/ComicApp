import { useState } from 'react';
import { useRouter } from 'expo-router';
import { View, Pressable, Text } from 'react-native';
import { Heart } from 'lucide-react-native';
const FAVORITE_RED = '#E5485B';
import { useColors } from '../../lib/theme';
import { Action, useUi } from '../stories/ui';
import { ErrorState } from '../../components/States';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { safeError } from '../../lib/errors';
import { usePrivateScope } from './session';
import { useFavoriteChange, useFavoriteStatus } from './queries';
export function FavoriteButton({
  storyId,
  compact = false,
}: {
  storyId: string;
  compact?: boolean;
}) {
  const scope = usePrivateScope();
  return scope.userId ? (
    <ActiveFavorite
      key={`${scope.userId}:${scope.epoch}:${storyId}`}
      storyId={storyId}
      compact={compact}
    />
  ) : (
    <GuestFavorite storyId={storyId} compact={compact} />
  );
}
function GuestFavorite({ storyId, compact }: { storyId: string; compact: boolean }) {
  const router = useRouter();
  return (
    <FavoriteAction
      compact={compact}
      label="Lưu vào giá sách"
      onPress={() => router.push({ pathname: '/login', params: { next: `/story/${storyId}` } })}
    />
  );
}
function ActiveFavorite({ storyId, compact }: { storyId: string; compact: boolean }) {
  const ui = useUi();

  const status = useFavoriteStatus(storyId);
  const mutation = useFavoriteChange();
  const [confirm, setConfirm] = useState(false);
  return (
    <View style={ui.group}>
      <FavoriteAction
        compact={compact}
        saved={status.found}
        label={
          !status.known
            ? 'Đang kiểm tra giá sách…'
            : mutation.isPending
              ? 'Đang cập nhật…'
              : status.found
                ? 'Bỏ khỏi giá sách'
                : 'Lưu vào giá sách'
        }
        disabled={!status.known || mutation.isPending}
        onPress={() => {
          if (status.found) setConfirm(true);
          else mutation.change(storyId, false);
        }}
      />
      {status.error && (
        <ErrorState
          message={safeError(status.error).message}
          onRetry={() => {
            void status.refetch();
          }}
        />
      )}
      {mutation.error && (
        <ErrorState
          message={
            safeError(mutation.error).status === 409
              ? 'Giá sách có thay đổi. Đã tải lại trạng thái; hãy kiểm tra trước khi thử lại.'
              : safeError(mutation.error).message
          }
        />
      )}
      <ConfirmDialog
        visible={confirm}
        title="Bỏ truyện khỏi giá sách?"
        message="Tiến độ và lịch sử đọc sẽ được giữ lại."
        onCancel={() => setConfirm(false)}
        onConfirm={() => {
          setConfirm(false);
          mutation.change(storyId, true);
        }}
      />
    </View>
  );
}
function FavoriteAction({
  compact,
  saved = false,
  label,
  onPress,
  disabled = false,
}: {
  compact: boolean;
  saved?: boolean;
  label: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  const colors = useColors();
  if (!compact) return <Action label={label} onPress={onPress} disabled={disabled} />;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={{
        minWidth: 64,
        minHeight: 54,
        alignItems: 'center',
        justifyContent: 'center',
        gap: 3,
        opacity: disabled ? 0.45 : 1,
      }}
    >
      <Heart
        size={26}
        color={saved ? FAVORITE_RED : colors.ink}
        fill={saved ? FAVORITE_RED : 'none'}
      />
      <Text style={{ color: colors.muted, fontSize: 11 }}>
        {disabled ? 'Đang tải…' : saved ? 'Đã lưu' : 'Lưu'}
      </Text>
    </Pressable>
  );
}

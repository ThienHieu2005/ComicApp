import { useRef, useState } from 'react';
import { Image, Platform, Pressable, Text, View } from 'react-native';
import { Camera, ImagePlus } from 'lucide-react-native';
import * as ImagePicker from 'expo-image-picker';
import { useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import { AccountFormSheet } from './AccountFormSheet';
import { useColors } from '../../lib/theme';
import { api, authSession } from '../../services/runtime';
import { feedbackApi } from '../feedback/api';
import { useFeedbackAction } from '../feedback/shared';
import { Action } from '../stories/ui';
import { ApiError } from '../../lib/errors';

export function AvatarEditor({ onClose }: { onClose: () => void }) {
  const colors = useColors();
  const action = useFeedbackAction();
  const cache = useQueryClient();
  const [asset, setAsset] = useState<ImagePicker.ImagePickerAsset | null>(null);
  const [picking, setPicking] = useState(false);
  const lock = useRef(false);
  // Keep a successful upload if saving the profile fails, so retry does not upload twice.
  const uploaded = useRef<{ uri: string; url: string } | null>(null);
  async function pick(camera: boolean) {
    if (lock.current || action.busy) return;
    lock.current = true;
    setPicking(true);
    action.setError('');
    try {
      if (camera && !(await ImagePicker.requestCameraPermissionsAsync()).granted) {
        action.setError('Cho phép truy cập camera trong cài đặt điện thoại để chụp ảnh.');
        return;
      }
      const options: ImagePicker.ImagePickerOptions = {
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      };
      const result = camera
        ? await ImagePicker.launchCameraAsync(options)
        : await ImagePicker.launchImageLibraryAsync(options);
      if (result.canceled || !action.scope.active()) return;
      const image = result.assets[0];
      if (!image || (image.fileSize ?? 0) > 5 * 1024 * 1024) {
        action.setError('Vui lòng chọn ảnh nhỏ hơn 5 MB.');
        return;
      }
      if (image.mimeType && !['image/jpeg', 'image/png', 'image/webp'].includes(image.mimeType)) {
        action.setError('Vui lòng chọn ảnh JPG, PNG hoặc WebP.');
        return;
      }
      uploaded.current = null;
      setAsset(image);
    } catch {
      action.setError('Chưa thể mở ảnh. Vui lòng thử lại hoặc kiểm tra quyền truy cập.');
    } finally {
      lock.current = false;
      setPicking(false);
    }
  }
  return (
    <AccountFormSheet
      title="Ảnh đại diện"
      closeLabel="Hủy đổi ảnh đại diện"
      busy={action.busy || picking}
      onClose={onClose}
    >
      {asset && (
        <View style={{ alignItems: 'center', paddingVertical: 8 }}>
          <Image
            source={{ uri: asset.uri }}
            accessibilityLabel="Ảnh đại diện xem trước"
            style={{ width: 132, height: 132, borderRadius: 66 }}
          />
        </View>
      )}
      <View style={{ backgroundColor: colors.elevated, borderRadius: 18, overflow: 'hidden' }}>
        {[
          { label: 'Chọn từ thư viện ảnh', Icon: ImagePlus, camera: false },
          { label: 'Chụp một tấm ảnh', Icon: Camera, camera: true },
        ].map(({ label, Icon, camera }, index) => (
          <Pressable
            key={label}
            accessibilityRole="button"
            accessibilityLabel={label}
            disabled={picking || action.busy}
            onPress={() => {
              void pick(camera);
            }}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 14,
              padding: 18,
              minHeight: 62,
              borderTopWidth: index ? 1 : 0,
              borderTopColor: colors.border,
              opacity: picking || action.busy ? 0.5 : 1,
            }}
          >
            <Icon size={23} color={colors.ink} />
            <Text style={{ color: colors.ink, fontSize: 15 }}>{label}</Text>
          </Pressable>
        ))}
      </View>
      <Text style={{ color: colors.muted, fontSize: 12, lineHeight: 18 }}>
        JPG, PNG hoặc WebP · Tối đa 5 MB. Ảnh chỉ thay đổi sau khi bạn lưu.
      </Text>
      {asset && (
        <Action
          label={action.busy ? 'Đang lưu ảnh…' : 'Lưu ảnh đại diện'}
          primary
          disabled={action.busy || picking}
          onPress={() => {
            void action.run(async (signal) => {
              let url = uploaded.current?.uri === asset.uri ? uploaded.current.url : null;
              if (!url) {
                const form = new FormData();
                if (Platform.OS === 'web') {
                  if (!asset.file)
                    throw new ApiError(400, 'Không đọc được file ảnh. Hãy chọn lại.');
                  form.append('file', asset.file);
                } else {
                  form.append('file', {
                    uri: asset.uri,
                    name: 'avatar.jpg',
                    type: asset.mimeType ?? 'image/jpeg',
                  } as unknown as Blob);
                }
                const response = await api.post('/uploads/avatar', form, {
                  signal,
                  timeout: 60000,
                  headers: { 'Content-Type': 'multipart/form-data' },
                });
                const value = z
                  .object({
                    success: z.literal(true),
                    data: z.object({ secureUrl: z.url().refine((v) => v.startsWith('https://')) }),
                  })
                  .safeParse(response.data);
                if (!value.success) throw new ApiError(502, 'Phản hồi ảnh không hợp lệ.');
                url = value.data.data.secureUrl;
                uploaded.current = { uri: asset.uri, url };
              }
              if (!action.scope.active()) return;
              const updated = await feedbackApi.updateProfile({ avatarUrl: url }, signal);
              if (updated.id !== action.scope.userId)
                throw new ApiError(502, 'Hồ sơ không khớp tài khoản.');
              if (action.scope.active()) {
                authSession.store.setState({ user: updated });
                cache.setQueryData([...action.scope.prefix, 'profile'], updated);
                void cache.invalidateQueries({ queryKey: ['public', 'feedback'] });
              }
            }, onClose);
          }}
        />
      )}
      {!!action.error && (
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

import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { X } from 'lucide-react-native';
import { useColors } from '../../lib/theme';
import { commentInput, feedbackApi } from './api';
import { Stars, useFeedbackAction } from './shared';
import { RatingStars } from './RatingStars';

export function RatedCommentComposer({
  storyId,
  parentId,
}: {
  storyId: string;
  parentId?: string;
}) {
  const colors = useColors(),
    insets = useSafeAreaInsets();
  const [open, setOpen] = useState(false),
    [score, setScore] = useState(0),
    [content, setContent] = useState('');
  const action = useFeedbackAction(storyId);
  const close = () => {
    if (!action.busy) {
      setOpen(false);
      setContent('');
      setScore(0);
      action.setError('');
    }
  };
  const send = () => {
    const parsed = commentInput.safeParse({ content, ...(parentId ? { parentId } : { score }) });
    if (!parsed.success) {
      action.setError(
        parentId
          ? 'Nhập phản hồi từ 1–3.000 ký tự hợp lệ.'
          : 'Chọn từ 1–5 sao và nhập bình luận từ 1–3.000 ký tự hợp lệ.',
      );
      return;
    }
    void action.run(
      (signal) => feedbackApi.createComment(storyId, parsed.data, signal),
      () => {
        setOpen(false);
        setContent('');
        setScore(0);
      },
    );
  };
  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={parentId ? 'Trả lời' : 'Viết bình luận và đánh giá'}
        onPress={() => setOpen(true)}
        style={{
          padding: parentId ? 10 : 16,
          minHeight: 44,
          borderRadius: 14,
          backgroundColor: parentId ? 'transparent' : colors.elevated,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 8,
          flexWrap: 'wrap',
        }}
      >
        <Text
          style={{
            color: parentId ? colors.primaryForeground : colors.ink,
            fontSize: 14,
            fontWeight: '600',
          }}
        >
          {parentId ? 'Trả lời' : 'Đánh giá truyện này'}
        </Text>
        {!parentId && <RatingStars score={0} size={22} color={colors.muted} />}
      </Pressable>
      <Modal visible={open} transparent animationType="slide" onRequestClose={close}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={{ flex: 1, backgroundColor: '#00000066', justifyContent: 'flex-end' }}
        >
          <Pressable
            accessibilityLabel="Đóng bình luận"
            accessibilityRole="button"
            disabled={action.busy}
            onPress={close}
            style={{ flex: 1, minHeight: 32 }}
          />
          <View
            accessibilityViewIsModal
            style={{
              backgroundColor: colors.surface,
              borderTopLeftRadius: 24,
              borderTopRightRadius: 24,
              paddingBottom: Math.max(insets.bottom, 16),
              maxHeight: '85%',
              minHeight: 330,
            }}
          >
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: 12,
              }}
            >
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Hủy bình luận"
                disabled={action.busy}
                onPress={close}
                style={{ width: 48, height: 44, alignItems: 'center', justifyContent: 'center' }}
              >
                <X size={24} color={colors.ink} />
              </Pressable>
              <Text
                accessibilityRole="header"
                style={{ color: colors.ink, fontSize: 18, fontWeight: '600' }}
              >
                {parentId ? 'Phản hồi' : 'Bình luận'}
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={parentId ? 'Gửi phản hồi' : 'Gửi bình luận'}
                disabled={action.busy}
                onPress={send}
                style={{
                  minWidth: 48,
                  minHeight: 44,
                  alignItems: 'center',
                  justifyContent: 'center',
                  opacity: action.busy ? 0.5 : 1,
                }}
              >
                <Text style={{ color: colors.primaryForeground, fontSize: 15, fontWeight: '600' }}>
                  {action.busy ? 'Đang gửi' : 'Gửi'}
                </Text>
              </Pressable>
            </View>
            <ScrollView
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={{ paddingHorizontal: 24, gap: 16, paddingBottom: 16 }}
            >
              {!parentId && (
                <View style={{ alignItems: 'center' }}>
                  <Stars value={score} onChange={setScore} disabled={action.busy} />
                </View>
              )}
              <TextInput
                accessibilityLabel={parentId ? 'Nội dung phản hồi' : 'Nội dung bình luận'}
                placeholder="Nhập vào bình luận"
                placeholderTextColor={colors.muted}
                multiline
                textAlignVertical="top"
                maxLength={3000}
                editable={!action.busy}
                value={content}
                onChangeText={setContent}
                style={{
                  color: colors.ink,
                  fontSize: 16,
                  lineHeight: 25,
                  minHeight: 140,
                  paddingVertical: 12,
                }}
              />
              {!!action.error && (
                <Text accessibilityRole="alert" style={{ color: colors.danger, fontSize: 13 }}>
                  {action.error}
                </Text>
              )}
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </>
  );
}

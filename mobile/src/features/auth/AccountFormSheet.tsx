import type { ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { X } from 'lucide-react-native';
import { useColors } from '../../lib/theme';

export function AccountFormSheet({
  title,
  closeLabel,
  onClose,
  busy,
  children,
}: {
  title: string;
  closeLabel: string;
  onClose: () => void;
  busy: boolean;
  children: ReactNode;
}) {
  const colors = useColors(),
    insets = useSafeAreaInsets();
  const close = () => {
    if (!busy) onClose();
  };
  return (
    <Modal visible transparent animationType="slide" onRequestClose={close}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{
          flex: 1,
          backgroundColor: '#00000066',
          justifyContent: 'flex-end',
          paddingTop: insets.top + 16,
        }}
      >
        <Pressable
          accessible={false}
          disabled={busy}
          onPress={close}
          style={{ flex: 1, minHeight: 12 }}
        />
        <View
          accessibilityViewIsModal
          style={{
            backgroundColor: colors.surface,
            borderTopLeftRadius: 24,
            borderTopRightRadius: 24,
            maxHeight: '92%',
            width: '100%',
            maxWidth: 600,
            alignSelf: 'center',
          }}
        >
          <View style={{ alignItems: 'center', paddingTop: 10 }}>
            <View
              style={{ width: 32, height: 4, borderRadius: 2, backgroundColor: colors.border }}
            />
          </View>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              paddingHorizontal: 20,
              paddingVertical: 8,
            }}
          >
            <Text
              accessibilityRole="header"
              style={{ flex: 1, color: colors.ink, fontSize: 19, fontWeight: '600' }}
            >
              {title}
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={closeLabel}
              disabled={busy}
              onPress={close}
              style={{
                width: 44,
                height: 44,
                alignItems: 'center',
                justifyContent: 'center',
                opacity: busy ? 0.4 : 1,
              }}
            >
              <X size={22} color={colors.muted} />
            </Pressable>
          </View>
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{
              paddingHorizontal: 24,
              paddingBottom: Math.max(insets.bottom, 16) + 8,
              gap: 18,
            }}
          >
            {children}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

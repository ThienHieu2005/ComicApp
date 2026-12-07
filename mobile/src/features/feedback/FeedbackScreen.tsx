import { useLocalSearchParams, useRouter } from 'expo-router';
import { KeyboardAvoidingView, Platform, Pressable, Text, View } from 'react-native';
import { ChevronLeft } from 'lucide-react-native';
import { ScreenContainer } from '../../components/ScreenContainer';
import { ErrorState } from '../../components/States';
import { isUuid } from '../stories/api';
import { CommunityFeedback } from './CommunityFeedback';
import { useColors } from '../../lib/theme';
export default function FeedbackScreen() {
  const colors = useColors(),
    router = useRouter();

  const { id } = useLocalSearchParams<{ id: string; title?: string }>();
  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScreenContainer
        edgeToEdge
        header={
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 8,
              minHeight: 54,
              backgroundColor: colors.surface,
              paddingHorizontal: 10,
            }}
          >
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Về truyện"
              onPress={() =>
                router.canGoBack()
                  ? router.back()
                  : router.replace({ pathname: '/story/[id]', params: { id } })
              }
              style={{
                minWidth: 44,
                minHeight: 44,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <ChevronLeft size={25} color={colors.ink} />
            </Pressable>
            <Text
              numberOfLines={1}
              accessibilityRole="header"
              style={{ color: colors.ink, fontSize: 16, fontWeight: '600', flex: 1 }}
            >
              Bình luận
            </Text>
          </View>
        }
      >
        {isUuid(id) ? (
          <CommunityFeedback storyId={id} />
        ) : (
          <ErrorState message="Liên kết truyện không hợp lệ." />
        )}
      </ScreenContainer>
    </KeyboardAvoidingView>
  );
}

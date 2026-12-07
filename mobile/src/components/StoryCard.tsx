import { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { StoryCover } from './StoryCover';
import { useColors, radius, typography } from '../lib/theme';
export interface StoryPreview {
  id: string;
  title: string;
  authorName: string;
  type: 'NOVEL' | 'COMIC';
  coverUrl?: string | null;
}
export function StoryCard({
  story,
  onPress,
  compact = false,
  width,
}: {
  story: StoryPreview;
  onPress: () => void;
  compact?: boolean;
  width?: number | `${number}%`;
}) {
  const styles = useStyles();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Xem ${story.title}`}
      onPress={onPress}
      style={[compact ? styles.compact : styles.card, width !== undefined && { width }]}
    >
      <StoryCover url={story.coverUrl} title={story.title} fluid={compact} />
      <View style={compact ? styles.compactInfo : styles.info}>
        {!compact && (
          <Text style={styles.badge}>
            {story.type === 'NOVEL' ? 'TIỂU THUYẾT' : 'TRUYỆN TRANH'}
          </Text>
        )}
        <Text numberOfLines={2} style={compact ? styles.compactTitle : styles.title}>
          {story.title}
        </Text>
        <Text numberOfLines={1} style={compact ? styles.compactAuthor : styles.author}>
          {story.authorName}
        </Text>
      </View>
    </Pressable>
  );
}
const useStyles = () => {
  const colors = useColors();
  return useMemo(
    () =>
      StyleSheet.create({
        compact: { width: '23%', gap: 7, paddingBottom: 8 },
        compactInfo: { gap: 3 },
        compactTitle: { fontSize: 14, lineHeight: 20, fontWeight: '600', color: colors.ink },
        compactAuthor: { fontSize: 11, lineHeight: 16, color: colors.muted },
        card: {
          backgroundColor: colors.surface,
          borderRadius: radius.md,
          borderWidth: 0,
          padding: 12,
          flexDirection: 'row',
          gap: 16,
        },
        info: { flex: 1, gap: 8, justifyContent: 'center' },
        badge: { fontSize: 10, color: colors.primaryForeground, fontWeight: '700' },
        title: { ...typography.heading, fontSize: 17, color: colors.ink },
        author: { ...typography.small, color: colors.muted },
      }),
    [colors],
  );
};

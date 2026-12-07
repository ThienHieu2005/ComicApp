import { useMemo, useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { BookOpen } from 'lucide-react-native';
import { useColors } from '../lib/theme';

export function StoryCover({
  url,
  title,
  width = 74,
  fluid = false,
}: {
  url?: string | null;
  title: string;
  width?: number;
  fluid?: boolean;
}) {
  const colors = useColors();
  const styles = useStyles();

  const [failedUrl, setFailedUrl] = useState<string>();
  const dimensions = fluid
    ? { width: '100%' as const, aspectRatio: 2 / 3 }
    : { width, height: width * 1.5 };
  return url && /^https?:\/\//i.test(url) && failedUrl !== url ? (
    <Image
      source={{ uri: url }}
      style={[styles.cover, dimensions]}
      resizeMode="cover"
      accessibilityLabel={`Ảnh bìa ${title}`}
      onError={() => setFailedUrl(url)}
    />
  ) : (
    <View style={[styles.cover, styles.fallback, dimensions]} accessibilityLabel="Chưa có ảnh bìa">
      <BookOpen color={colors.primaryForeground} size={30} />
    </View>
  );
}
const useStyles = () => {
  const colors = useColors();
  return useMemo(
    () =>
      StyleSheet.create({
        cover: { borderRadius: 6, backgroundColor: colors.elevated },
        fallback: { alignItems: 'center', justifyContent: 'center' },
      }),
    [colors],
  );
};

import { useCallback, useState, type ComponentProps } from 'react';
import { Platform, Text, View } from 'react-native';
import { NovelContent } from './NovelContent';
import { NovelPages } from './NovelPages';
import type { NovelMode } from '../../stores/reader-settings';
import type { Position } from './api';
type Props = ComponentProps<typeof NovelContent> & { mode: NovelMode };
export function NovelReaderContent({ mode, ...props }: Props) {
  const [latest, setLatest] = useState(props.saved);
  const onPosition = props.onPosition;
  const report = useCallback(
    (position: Position) => {
      setLatest({ storyId: props.saved?.storyId ?? '', ...position });
      onPosition(position);
    },
    [onPosition, props.saved],
  );
  return <ContentSession key={mode} {...props} mode={mode} saved={latest} onPosition={report} />;
}
function ContentSession({ mode, ...props }: Props) {
  const [initialSaved] = useState(props.saved);
  if (mode === 'paged' && Platform.OS !== 'web')
    return <NovelPages {...props} saved={initialSaved} />;
  return (
    <View style={{ flex: 1 }}>
      {mode === 'paged' && (
        <Text style={{ color: props.theme.muted, padding: 8, textAlign: 'center', fontSize: 12 }}>
          Chế độ lật trang khả dụng trên ứng dụng Android/iOS.
        </Text>
      )}
      <NovelContent {...props} saved={initialSaved} />
    </View>
  );
}

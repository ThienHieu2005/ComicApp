import { useMemo, useRef, useState, type ComponentProps } from 'react';
import { FlatList, Pressable, Text, View, useWindowDimensions } from 'react-native';
import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { NovelContent } from './NovelContent';
import { paginateNovel, novelPageAt, type MeasuredLine } from './novel-pagination';
import { novelPosition } from './positions';
type Props = ComponentProps<typeof NovelContent>;
export function NovelPages(props: Props) {
  const { content, chapterId, title, theme, fontSize, lineSpacing, fontFamily, onPosition } = props;
  const [size, setSize] = useState({ width: 0, height: 0 });
  const { fontScale } = useWindowDimensions();
  const [measured, setMeasured] = useState<{ key: string; lines: MeasuredLine[] } | null>(null);
  const [anchor, setAnchor] = useState(
    props.saved?.chapterId === chapterId ? (props.saved.textOffset ?? 0) : 0,
  );
  const width = Math.min(740, size.width);
  const height = Math.max(1, size.height - 80);
  const key = `${chapterId}:${width}:${height}:${fontSize}:${lineSpacing}:${fontFamily}:${fontScale}`;
  const textStyle = {
    color: theme.text,
    fontSize,
    fontFamily,
    lineHeight: Math.round(fontSize * lineSpacing),
  };
  const pages = useMemo(
    () => (measured?.key === key ? paginateNovel(content, measured.lines, height) : null),
    [measured, key, content, height],
  );
  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      <Text
        numberOfLines={1}
        style={{ color: theme.muted, fontSize: 12, paddingHorizontal: 24, paddingVertical: 10 }}
      >
        {title}
      </Text>
      <View
        testID="novel-page-viewport"
        style={{ flex: 1 }}
        onLayout={(e) => {
          const { width, height } = e.nativeEvent.layout;
          setSize((old) =>
            old.width === width && old.height === height ? old : { width, height },
          );
        }}
      >
        {width > 48 && size.height > 32 && !pages && (
          <>
            <Text style={{ color: theme.muted, textAlign: 'center', padding: 20 }}>
              Đang chia trang…
            </Text>
            <View
              pointerEvents="none"
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              style={{
                position: 'absolute',
                top: 0,
                left: (size.width - width) / 2 + 24,
                width: width - 48,
                opacity: 0,
              }}
            >
              <Text
                key={key}
                testID="novel-page-measure"
                style={textStyle}
                onTextLayout={(e) => setMeasured({ key, lines: e.nativeEvent.lines })}
              >
                {content}
              </Text>
            </View>
          </>
        )}
        {pages && (
          <PageList
            key={key}
            pages={pages}
            initial={novelPageAt(pages, anchor)}
            width={size.width}
            textWidth={width}
            textStyle={textStyle}
            theme={theme}
            onChange={(index) => {
              setAnchor(pages[index].start);
              onPosition(novelPosition(chapterId, pages[index].start, content.length));
            }}
          />
        )}
      </View>
    </View>
  );
}
function PageList({
  pages,
  initial,
  width,
  textWidth,
  textStyle,
  theme,
  onChange,
}: {
  pages: { start: number; text: string }[];
  initial: number;
  width: number;
  textWidth: number;
  textStyle: { color: string; fontSize: number; fontFamily?: string; lineHeight: number };
  theme: Props['theme'];
  onChange: (index: number) => void;
}) {
  const list = useRef<FlatList>(null);
  const [index, setIndex] = useState(initial);
  const dragging = useRef(false);
  function go(next: number) {
    const value = Math.max(0, Math.min(pages.length - 1, next));
    if (value === index) return;
    setIndex(value);
    onChange(value);
    list.current?.scrollToIndex({ index: value, animated: true });
  }
  return (
    <View style={{ flex: 1 }}>
      <FlatList
        ref={list}
        testID="novel-pages"
        data={pages}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        initialScrollIndex={initial}
        initialNumToRender={3}
        windowSize={3}
        maxToRenderPerBatch={3}
        keyExtractor={(item) => String(item.start)}
        getItemLayout={(_, i) => ({ length: width, offset: i * width, index: i })}
        onScrollBeginDrag={() => {
          dragging.current = true;
        }}
        onMomentumScrollEnd={(e) => {
          if (!dragging.current) return;
          dragging.current = false;
          const next = Math.max(
            0,
            Math.min(pages.length - 1, Math.round(e.nativeEvent.contentOffset.x / width)),
          );
          setIndex(next);
          onChange(next);
        }}
        renderItem={({ item, index: pageIndex }) => (
          <View style={{ width, alignItems: 'center', paddingVertical: 16 }}>
            <Text selectable style={[textStyle, { width: textWidth - 48 }]}>
              {pageIndex < pages.length - 1 ? item.text.replace(/\r?\n$/, '') : item.text}
            </Text>
          </View>
        )}
      />
      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
          paddingHorizontal: 20,
          minHeight: 44,
        }}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Trang trước"
          disabled={index === 0}
          accessibilityState={{ disabled: index === 0 }}
          onPress={() => go(index - 1)}
          style={{ padding: 12, opacity: index === 0 ? 0.3 : 1 }}
        >
          <ChevronLeft size={19} color={theme.text} />
        </Pressable>
        <Text accessibilityLiveRegion="polite" style={{ color: theme.muted, fontSize: 12 }}>
          Trang {index + 1} / {pages.length}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Trang sau"
          disabled={index === pages.length - 1}
          accessibilityState={{ disabled: index === pages.length - 1 }}
          onPress={() => go(index + 1)}
          style={{ padding: 12, opacity: index === pages.length - 1 ? 0.3 : 1 }}
        >
          <ChevronRight size={19} color={theme.text} />
        </Pressable>
      </View>
    </View>
  );
}

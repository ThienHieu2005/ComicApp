import { useMemo, useEffect, useState, useRef } from 'react';
import { useRouter } from 'expo-router';
import { Keyboard, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { ArrowLeft, Search, X, ArrowUpLeft } from 'lucide-react-native';
import { ScreenContainer } from '../../components/ScreenContainer';
import { useColors } from '../../lib/theme';
import { useStories } from './queries';
import { Action, StoryResults, useUi } from './ui';

export default function SearchScreen() {
  const ui = useUi();
  const styles = useStyles();
  const colors = useColors();
  const router = useRouter();
  const field = useRef<TextInput>(null);

  const [input, setInput] = useState('');
  const [search, setSearch] = useState('');
  const normalized = input.trim();
  useEffect(() => {
    const timeout = setTimeout(() => setSearch(normalized), 400);
    return () => clearTimeout(timeout);
  }, [normalized]);
  const settling = normalized !== search;
  const stories = useStories({ search }, search.length > 0 && !settling);
  return (
    <ScreenContainer
      header={
        <View style={styles.header}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Quay lại"
            style={styles.iconButton}
            onPress={() => {
              Keyboard.dismiss();
              if (router.canGoBack()) router.back();
              else router.replace('/');
            }}
          >
            <ArrowLeft size={22} color={colors.ink} />
          </Pressable>
          <View style={styles.searchBox}>
            <Search size={18} color={colors.muted} />
            <TextInput
              ref={field}
              autoFocus
              accessibilityLabel="Tìm truyện theo tên"
              placeholder="Tìm tên truyện"
              placeholderTextColor={colors.muted}
              selectionColor={colors.primary}
              value={input}
              onChangeText={setInput}
              maxLength={200}
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="search"
              onSubmitEditing={() => {
                setSearch(normalized);
                Keyboard.dismiss();
              }}
              style={styles.input}
            />
            {input.length > 0 && (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Xóa tìm kiếm"
                style={styles.clear}
                onPress={() => {
                  setInput('');
                  setSearch('');
                  field.current?.focus();
                }}
              >
                <X size={17} color={colors.muted} />
              </Pressable>
            )}
          </View>
        </View>
      }
      refreshing={stories.isRefetching}
      onRefresh={
        search && !settling
          ? () => {
              void stories.refetch();
            }
          : undefined
      }
    >
      {!normalized ? (
        <View style={styles.empty}>
          <View style={styles.hintRow}>
            <ArrowUpLeft size={17} color={colors.muted} />
            <Text style={styles.hint}>Nhập tên truyện để tìm kiếm</Text>
          </View>
          <Text style={styles.help}>Tìm bằng tên đầy đủ hoặc một vài từ bạn nhớ.</Text>
        </View>
      ) : settling ? (
        <Text accessibilityLiveRegion="polite" style={ui.body}>
          Đang chờ tìm kiếm…
        </Text>
      ) : (
        <>
          <View style={styles.resultHeader}>
            <Text numberOfLines={2} style={styles.resultTitle}>
              Kết quả cho “{search}”
            </Text>
            {stories.data && !stories.error && (
              <Text style={styles.count}>
                {stories.data.pages[0]?.pagination.total ?? 0} truyện
              </Text>
            )}
          </View>
          {!stories.isPending &&
          !stories.error &&
          stories.data?.pages[0]?.pagination.total === 0 ? (
            <View style={styles.noResults}>
              <Search size={28} strokeWidth={1.5} color={colors.muted} />
              <Text style={styles.emptyTitle}>Không tìm thấy truyện</Text>
              <Text style={styles.help}>Thử tên ngắn hơn hoặc kiểm tra lại chính tả.</Text>
            </View>
          ) : (
            <StoryResults
              stories={stories.data?.pages.flatMap((page) => page.data) ?? []}
              pending={stories.isPending}
              error={stories.error}
              retry={() => {
                void stories.refetch();
              }}
              emptyTitle="Không tìm thấy truyện"
            />
          )}
          {stories.hasNextPage && (
            <Action
              label={stories.isFetchingNextPage ? 'Đang tải thêm…' : 'Tải thêm kết quả'}
              disabled={stories.isFetchingNextPage}
              onPress={() => {
                void stories.fetchNextPage();
              }}
            />
          )}
        </>
      )}
    </ScreenContainer>
  );
}
const useStyles = () => {
  const colors = useColors();
  return useMemo(
    () =>
      StyleSheet.create({
        header: {
          flexDirection: 'row',
          alignItems: 'center',
          gap: 6,
          paddingHorizontal: 12,
          paddingVertical: 10,
          width: '100%',
          maxWidth: 600,
          alignSelf: 'center',
          borderBottomWidth: StyleSheet.hairlineWidth,
          borderBottomColor: colors.border,
        },
        iconButton: { width: 40, minHeight: 48, alignItems: 'center', justifyContent: 'center' },
        searchBox: {
          flex: 1,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 9,
          paddingLeft: 13,
          paddingRight: 4,
          minHeight: 48,
          borderRadius: 15,
          backgroundColor: colors.surface,
          borderWidth: 1,
          borderColor: colors.border,
        },
        input: {
          flex: 1,
          minWidth: 0,
          color: colors.ink,
          fontSize: 15,
          paddingVertical: 12,
          minHeight: 46,
        },
        clear: { width: 40, height: 44, alignItems: 'center', justifyContent: 'center' },
        empty: { gap: 10, paddingHorizontal: 12, paddingTop: 20 },
        hintRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
        hint: { color: colors.ink, fontSize: 15, fontWeight: '500' },
        help: { color: colors.muted, fontSize: 13, lineHeight: 21 },
        resultHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingTop: 6 },
        resultTitle: {
          flex: 1,
          color: colors.ink,
          fontSize: 15,
          fontWeight: '600',
          lineHeight: 22,
        },
        count: { color: colors.muted, fontSize: 12 },
        noResults: { alignItems: 'center', gap: 12, paddingVertical: 48, paddingHorizontal: 16 },
        emptyTitle: { color: colors.ink, fontSize: 17, fontWeight: '600' },
      }),
    [colors],
  );
};

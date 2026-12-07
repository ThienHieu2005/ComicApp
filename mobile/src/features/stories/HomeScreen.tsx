import { useMemo } from 'react';
import { Link } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { CatalogTabs } from './CatalogTabs';
import { CatalogHeader } from '../../components/CatalogHeader';
import { ScreenContainer } from '../../components/ScreenContainer';
import { useColors } from '../../lib/theme';
import { useStories } from './queries';
import { StoryResults, useUi } from './ui';

export default function HomeScreen() {
  const ui = useUi();
  const styles = useStyles();

  const newest = useStories({ sort: 'newest', limit: 8 });
  const novels = useStories({ type: 'NOVEL', sort: 'newest', limit: 8 });
  const comics = useStories({ type: 'COMIC', sort: 'newest', limit: 8 });
  const sections = [
    { title: 'Mới trên giá sách', query: newest, type: '' },
    { title: 'Tiểu thuyết', query: novels, type: 'NOVEL' },
    { title: 'Truyện tranh', query: comics, type: 'COMIC' },
  ];
  return (
    <ScreenContainer
      refreshing={sections.some(({ query }) => query.isRefetching)}
      onRefresh={() => {
        void Promise.all(sections.map(({ query }) => query.refetch()));
      }}
    >
      <CatalogHeader />
      <CatalogTabs />
      {sections.map(({ title, query, type }) => (
        <View key={title} style={styles.section}>
          <View style={styles.sectionHeading}>
            <Text accessibilityRole="header" style={ui.heading}>
              {title}
            </Text>
            <Link
              href={{ pathname: '/explore', params: { type } }}
              accessibilityLabel={`Xem thêm · ${title}`}
              style={styles.more}
            >
              Tất cả ›
            </Link>
          </View>
          <StoryResults
            horizontal
            stories={query.data?.pages[0]?.data ?? []}
            pending={query.isPending}
            error={query.error}
            retry={() => {
              void query.refetch();
            }}
            emptyTitle="Chưa có truyện được xuất bản"
          />
        </View>
      ))}
    </ScreenContainer>
  );
}
const useStyles = () => {
  const colors = useColors();
  return useMemo(
    () =>
      StyleSheet.create({
        section: { gap: 10, marginTop: 4 },
        sectionHeading: {
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 8,
        },
        more: { color: colors.primaryForeground, fontSize: 12, paddingVertical: 12, minHeight: 44 },
      }),
    [colors],
  );
};

import { Redirect, useLocalSearchParams } from 'expo-router';
export default function ExploreRedirect() {
  const { type, genreId } = useLocalSearchParams<{ type?: string; genreId?: string }>();
  return (
    <Redirect
      href={{
        pathname: '/',
        params: {
          section: 'all',
          ...(typeof type === 'string' ? { type } : {}),
          ...(typeof genreId === 'string' ? { genreId } : {}),
        },
      }}
    />
  );
}

import { useLocalSearchParams } from 'expo-router';
import HomeScreen from '../../features/stories/HomeScreen';
import ExploreScreen from '../../features/stories/ExploreScreen';
export default function CatalogScreen() {
  const { section } = useLocalSearchParams<{ section?: string }>();
  return section === 'all' ? <ExploreScreen /> : <HomeScreen />;
}

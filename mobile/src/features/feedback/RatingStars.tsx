import { View } from 'react-native';
import { Star } from 'lucide-react-native';
export const RATING_GOLD = '#FFE816';

export function RatingStars({
  score,
  size = 17,
  color,
}: {
  score: number;
  size?: number;
  color?: string;
}) {
  const gold = color ?? RATING_GOLD;
  return (
    <View
      accessible
      accessibilityLabel={`${score} trên 5 sao`}
      style={{ flexDirection: 'row', gap: 3 }}
    >
      {[0, 1, 2, 3, 4].map((index) => (
        <View key={index} style={{ width: size, height: size }}>
          <Star size={size} color={gold} strokeWidth={1.5} />
          <View
            style={{
              position: 'absolute',
              left: 0,
              top: 0,
              height: size,
              width: size * Math.max(0, Math.min(1, score - index)),
              overflow: 'hidden',
            }}
          >
            <Star size={size} color={gold} fill={gold} strokeWidth={1.5} />
          </View>
        </View>
      ))}
    </View>
  );
}

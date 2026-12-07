import { useQuery } from '@tanstack/react-query';
import { feedbackApi } from '../feedback/api';
import { catalogApi, type Story } from './api';

export function useDetailRatings(id: string, enabled: boolean) {
  return useQuery({
    queryKey: ['public', 'feedback', id, 'detail-ratings'],
    queryFn: ({ signal }) => feedbackApi.ratings(id, 1, signal),
    enabled,
    retry: false,
  });
}
export function useDetailComments(id: string, enabled: boolean) {
  return useQuery({
    queryKey: ['public', 'feedback', id, 'detail-comments'],
    queryFn: ({ signal }) => feedbackApi.comments(id, 1, signal),
    enabled,
    retry: false,
  });
}
export function useRelatedStories(story: Story | undefined) {
  return useQuery({
    queryKey: ['public', 'related-stories', story?.id, story?.type, story?.genres[0]?.id],
    enabled: !!story,
    retry: false,
    queryFn: ({ signal }) =>
      catalogApi.stories(
        { type: story!.type, genreId: story!.genres[0]?.id, sort: 'updated', limit: 6 },
        1,
        signal,
      ),
  });
}

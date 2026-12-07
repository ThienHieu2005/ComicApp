import { HttpError } from '../utils/http-error';
import type { FeedbackQuery, FeedbackStore, RatingInput } from '../types/feedback.types';
import { feedbackOperations, feedbackPage, feedbackStory } from './feedback.service';

export function createRatingService(store?: FeedbackStore) {
  const run = feedbackOperations(store);
  return {
    list(storyId: string, query: FeedbackQuery) {
      return run(storyId, 'read', async (tx) => {
        await feedbackStory(tx, storyId, false);
        const result = await tx.ratings(storyId, query);
        return { ...feedbackPage(result, query), summary: result.summary };
      });
    },
    async save(_userId: string, _storyId: string, _input: RatingInput) {
      throw new HttpError(403, 'USE_RATED_COMMENTS', 'Submit a comment with a score instead');
    },
    async remove(_userId: string, _storyId: string) {
      throw new HttpError(403, 'FEEDBACK_IMMUTABLE', 'Submitted feedback cannot be deleted');
    },
  };
}
export type RatingService = ReturnType<typeof createRatingService>;
export const ratingService = createRatingService();

import { canSubmitReview } from '../reviewForm';

describe('canSubmitReview', () => {
  it('allows a rating-only review because comments are optional in the API', () => {
    expect(canSubmitReview(5, false, false)).toBe(true);
  });

  it('blocks invalid ratings and in-flight submissions/uploads', () => {
    expect(canSubmitReview(0, false, false)).toBe(false);
    expect(canSubmitReview(6, false, false)).toBe(false);
    expect(canSubmitReview(4, true, false)).toBe(false);
    expect(canSubmitReview(4, false, true)).toBe(false);
  });
});

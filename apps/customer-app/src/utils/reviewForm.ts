export const canSubmitReview = (
  rating: number,
  isSubmitting: boolean,
  isUploading: boolean,
): boolean => Number.isInteger(rating) && rating >= 1 && rating <= 5 && !isSubmitting && !isUploading;

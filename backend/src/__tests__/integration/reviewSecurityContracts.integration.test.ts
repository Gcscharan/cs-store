import express, { Application, NextFunction, Request, Response } from 'express';
import request from 'supertest';
import mongoose from 'mongoose';

jest.mock('../../middleware/auth', () => ({
  authenticateToken: (_req: Request, _res: Response, next: NextFunction) => next(),
}));

import reviewsRouter from '../../routes/reviews';
import { Review } from '../../models/Review';
import { User } from '../../models/User';

describe('review nested-resource and image security contracts', () => {
  let app: Application;
  let ownerId: string;
  let productId: string;
  let otherProductId: string;
  let reviewId: string;

  beforeEach(async () => {
    await Review.deleteMany({});
    await User.deleteMany({});

    const user = await User.create({
      name: 'Review Owner',
      email: `review-owner-${new mongoose.Types.ObjectId()}@example.com`,
      phone: `9${String(Date.now()).slice(-9)}`,
      role: 'customer',
      status: 'active',
    } as any);
    ownerId = String(user._id);
    productId = new mongoose.Types.ObjectId().toString();
    otherProductId = new mongoose.Types.ObjectId().toString();

    const review = await Review.create({
      productId,
      userId: ownerId,
      rating: 4,
      comment: 'Original review',
      images: ['https://example.com/review.jpg'],
    });
    reviewId = String(review._id);

    app = express();
    app.use(express.json());
    app.use((req: Request, _res: Response, next: NextFunction) => {
      (req as any).user = { _id: ownerId, role: 'customer' };
      next();
    });
    app.use('/api/products/:productId/reviews', reviewsRouter);
  });

  it('hides a review when GET uses a different product parent', async () => {
    const mismatched = await request(app)
      .get(`/api/products/${otherProductId}/reviews/${reviewId}`)
      .expect(404);
    expect(mismatched.body.error.code).toBe('REVIEW_NOT_FOUND');

    const correct = await request(app)
      .get(`/api/products/${productId}/reviews/${reviewId}`)
      .expect(200);
    expect(correct.body.data.productId).toBe(productId);
  });

  it('denies cross-product update and delete without mutating the review or its rating stats', async () => {
    const update = await request(app)
      .put(`/api/products/${otherProductId}/reviews/${reviewId}`)
      .send({ rating: 1, comment: 'Changed through wrong product' })
      .expect(404);
    expect(update.body.error.code).toBe('REVIEW_NOT_FOUND');

    const remove = await request(app)
      .delete(`/api/products/${otherProductId}/reviews/${reviewId}`)
      .expect(404);
    expect(remove.body.error.code).toBe('REVIEW_NOT_FOUND');

    const persisted = await Review.findById(reviewId).lean();
    expect(persisted).toMatchObject({ productId, userId: ownerId, rating: 4, comment: 'Original review' });

    const stats = await request(app).get(`/api/products/${productId}/reviews/stats`).expect(200);
    expect(stats.body.data).toMatchObject({
      averageRating: 4,
      totalReviews: 1,
      ratingBreakdown: { 1: 0, 2: 0, 3: 0, 4: 1, 5: 0 },
    });
  });

  it('rejects attempts to change review ownership or product scope', async () => {
    const update = await request(app)
      .put(`/api/products/${productId}/reviews/${reviewId}`)
      .send({ rating: 2, userId: new mongoose.Types.ObjectId().toString(), productId: otherProductId, createdAt: new Date(0) })
      .expect(400);
    expect(update.body.error.code).toBe('VALIDATION_ERROR');

    const persisted = await Review.findById(reviewId).lean();
    expect(persisted).toMatchObject({ productId, userId: ownerId, rating: 4 });
  });

  it.each(['javascript:alert(1)', 'data:image/png;base64,AAAA', 'ftp://example.com/review.png'])(
    'rejects non-HTTP(S) review image URL %s', async (imageUrl) => {
      await request(app)
        .post(`/api/products/${otherProductId}/reviews`)
        .send({ rating: 5, images: [imageUrl] })
        .expect(400);
    }
  );

  it('accepts HTTP(S) image URLs and keeps rating aggregation consistent', async () => {
    const res = await request(app)
      .post(`/api/products/${otherProductId}/reviews`)
      .send({ rating: 5, images: ['http://example.com/a.jpg', 'https://example.com/b.jpg'] })
      .expect(201);
    expect(res.body.data.images).toEqual(['http://example.com/a.jpg', 'https://example.com/b.jpg']);

    const stats = await request(app).get(`/api/products/${otherProductId}/reviews/stats`).expect(200);
    expect(stats.body.data).toMatchObject({
      averageRating: 5,
      totalReviews: 1,
      ratingBreakdown: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 1 },
    });
  });
});

/**
 * Property tests for the VideoRegistry model contract.
 * The prior suite accidentally constructed Product documents with a retired
 * singular `video` property. VideoService writes the dedicated VideoRegistry.
 */
import fc from 'fast-check';
import { randomUUID } from 'crypto';
import { Product } from '../../src/models/Product';
import { VideoRegistry } from '../../src/models/VideoRegistry';

const validVideo = () => ({
  hash: `hash-${randomUUID()}`,
  publicId: `products/videos/${randomUUID()}`,
  url: 'https://media.test/video.mp4',
  thumbnail: 'https://media.test/video.jpg',
  duration: 12.5,
  referenceCount: 1,
});

describe('Property-Based Tests: VideoRegistry Schema Validation', () => {
  beforeEach(async () => {
    await Promise.all([Product.deleteMany({}), VideoRegistry.deleteMany({})]);
  });

  it('rejects empty or whitespace-only registry URLs', async () => {
    await fc.assert(fc.asyncProperty(
      fc.oneof(fc.constant(''), fc.stringMatching(/^\s+$/)),
      async (url) => expect(VideoRegistry.create({ ...validVideo(), url })).rejects.toThrow(),
    ), { numRuns: 100 });
  });

  it('rejects empty or whitespace-only thumbnails', async () => {
    await fc.assert(fc.asyncProperty(
      fc.oneof(fc.constant(''), fc.stringMatching(/^\s+$/)),
      async (thumbnail) => expect(VideoRegistry.create({ ...validVideo(), thumbnail })).rejects.toThrow(),
    ), { numRuns: 100 });
  });

  it('rejects empty or whitespace-only public IDs', async () => {
    await fc.assert(fc.asyncProperty(
      fc.oneof(fc.constant(''), fc.stringMatching(/^\s+$/)),
      async (publicId) => expect(VideoRegistry.create({ ...validVideo(), publicId })).rejects.toThrow(),
    ), { numRuns: 100 });
  });

  it('rejects negative durations while allowing the zero boundary', async () => {
    await fc.assert(fc.asyncProperty(
      fc.float({ min: Math.fround(-1000), max: Math.fround(-0.01), noNaN: true }),
      async (duration) => expect(VideoRegistry.create({ ...validVideo(), duration })).rejects.toThrow(),
    ), { numRuns: 100 });

    const zeroDuration = await VideoRegistry.create({ ...validVideo(), duration: 0 });
    expect(zeroDuration.duration).toBe(0);
  });

  it('rejects missing, empty, or whitespace-only hashes', async () => {
    await fc.assert(fc.asyncProperty(
      fc.oneof(fc.constant(''), fc.stringMatching(/^\s+$/)),
      async (hash) => expect(VideoRegistry.create({ ...validVideo(), hash })).rejects.toThrow(),
    ), { numRuns: 100 });

    const { hash: _hash, ...missingHash } = validVideo();
    await expect(VideoRegistry.create(missingHash)).rejects.toThrow();
  });

  it('round-trips complete metadata under generated valid strings', async () => {
    await fc.assert(fc.asyncProperty(
      fc.record({
        url: fc.webUrl(),
        thumbnail: fc.webUrl(),
        publicId: fc.string({ minLength: 1, maxLength: 80 }).filter((value) => value.trim().length > 0),
      duration: fc.float({ min: Math.fround(0), max: Math.fround(30), noNaN: true }),
      }),
      async (data) => {
        const hash = `hash-${randomUUID()}`;
        // The property reuses one suite database across generated runs. Keep
        // each publicId unique so the database uniqueness constraint does not
        // make a valid generated case fail due to a prior iteration.
        const uniqueData = { ...data, publicId: `${data.publicId}-${randomUUID()}` };
        const saved = await VideoRegistry.create({ ...uniqueData, hash, referenceCount: 1 });
        expect(saved.toObject()).toMatchObject({ ...uniqueData, hash, referenceCount: 1 });
      },
    ), { numRuns: 50 });
  });

  it('requires duration and hash because VideoService supplies both registry fields', async () => {
    const { duration: _duration, ...withoutDuration } = validVideo();
    const { hash: _hash, ...withoutHash } = validVideo();
    await expect(VideoRegistry.create(withoutDuration)).rejects.toThrow();
    await expect(VideoRegistry.create(withoutHash)).rejects.toThrow();
  });

  it('does not persist video-registry state on Product documents without product video entries', async () => {
    const product = await Product.create({
      name: 'Test Product',
      description: 'Test Description',
      category: 'chocolates',
      price: 100,
      stock: 10,
      weight: 1,
    });

    expect(product.videos).toEqual([]);
    expect(await VideoRegistry.countDocuments()).toBe(0);
  });

  it('rejects invalid required string fields together', async () => {
    const record = validVideo();
    await expect(VideoRegistry.create({
      ...record,
      url: '',
      thumbnail: '   ',
      publicId: '\t',
      hash: '',
    })).rejects.toThrow();
  });
});

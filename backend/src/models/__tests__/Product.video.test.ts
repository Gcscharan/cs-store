import { Product } from '../Product';

describe('Product Model - videos array contract', () => {
  afterEach(async () => {
    await Product.deleteMany({});
  });

  const baseProduct = {
    name: 'Test Product',
    description: 'Test Description',
    category: 'chocolates',
    price: 100,
    stock: 10,
    weight: 1,
    tags: [],
  };

  it('defaults videos to an empty array when no video is attached', async () => {
    const product = await Product.create(baseProduct);

    expect(product.videos).toEqual([]);
  });

  it('does not persist the retired singular video property', async () => {
    const product = await Product.create({ ...baseProduct, video: null } as any);

    expect(product.videos).toEqual([]);
    expect(product.get('video')).toBeUndefined();
  });

  it('uses the plural videos field when the retired singular field is omitted', async () => {
    const product = await Product.create({ ...baseProduct, video: undefined } as any);

    expect(product.videos).toEqual([]);
    expect(product.get('video')).toBeUndefined();
  });

  it('accepts an explicitly empty videos list', async () => {
    const product = await Product.create({ ...baseProduct, videos: [] });

    expect(product.videos).toEqual([]);
  });

  it('persists the current video metadata fields', async () => {
    const video = {
      url: 'https://res.cloudinary.com/demo/video/upload/products/videos/test.mp4',
      thumbnailUrl: 'https://res.cloudinary.com/demo/video/upload/products/videos/test.jpg',
      publicId: 'products/videos/test',
      duration: 15.5,
      format: 'mp4',
    };
    const product = await Product.create({ ...baseProduct, videos: [video] });

    expect(product.videos).toHaveLength(1);
    expect(product.videos?.[0].toObject()).toMatchObject(video);
  });

  it('requires a URL for each video entry', async () => {
    await expect(Product.create({
      ...baseProduct,
      videos: [{ publicId: 'products/videos/test' }],
    })).rejects.toThrow();
  });

  it('rejects an empty URL using Mongoose required-field validation', async () => {
    await expect(Product.create({
      ...baseProduct,
      videos: [{ url: '' }],
    })).rejects.toThrow();
  });

  it('stores a whitespace URL verbatim because the active schema does not trim URLs', async () => {
    const product = await Product.create({
      ...baseProduct,
      videos: [{ url: '   ' }],
    });

    expect(product.videos?.[0].url).toBe('   ');
  });

  it('stores an empty optional thumbnailUrl because the schema declares no validator for it', async () => {
    const product = await Product.create({
      ...baseProduct,
      videos: [{ url: 'https://media.test/video.mp4', thumbnailUrl: '' }],
    });

    expect(product.videos?.[0].thumbnailUrl).toBe('');
  });

  it('stores a whitespace optional thumbnailUrl verbatim', async () => {
    const product = await Product.create({
      ...baseProduct,
      videos: [{ url: 'https://media.test/video.mp4', thumbnailUrl: '   ' }],
    });

    expect(product.videos?.[0].thumbnailUrl).toBe('   ');
  });

  it('allows publicId to be omitted or empty because it is optional metadata', async () => {
    const product = await Product.create({
      ...baseProduct,
      videos: [{ url: 'https://media.test/video.mp4', publicId: '' }],
    });

    expect(product.videos?.[0].publicId).toBe('');
  });

  it('does not trim optional publicId metadata', async () => {
    const product = await Product.create({
      ...baseProduct,
      videos: [{ url: 'https://media.test/video.mp4', publicId: '   ' }],
    });

    expect(product.videos?.[0].publicId).toBe('   ');
  });

  it('preserves a zero duration because the schema declares no duration minimum', async () => {
    const product = await Product.create({
      ...baseProduct,
      videos: [{ url: 'https://media.test/video.mp4', duration: 0 }],
    });

    expect(product.videos?.[0].duration).toBe(0);
  });

  it('preserves a negative duration because the schema currently declares no duration minimum', async () => {
    const product = await Product.create({
      ...baseProduct,
      videos: [{ url: 'https://media.test/video.mp4', duration: -5 }],
    });

    expect(product.videos?.[0].duration).toBe(-5);
  });

  it.each(['', '   '])('does not persist legacy hash metadata (%j) because hash is not in the active video schema', async (hash) => {
    const product = await Product.create({
      ...baseProduct,
      videos: [{ url: 'https://media.test/video.mp4', hash } as any],
    });

    expect(product.videos?.[0].toObject()).not.toHaveProperty('hash');
  });

  it('does not persist legacy hash metadata because hash is not in the active video schema', async () => {
    const product = await Product.create({
      ...baseProduct,
      videos: [{ url: 'https://media.test/video.mp4', hash: 'a3f5' } as any],
    });

    expect(product.videos?.[0].toObject()).not.toHaveProperty('hash');
  });

  it('allows optional metadata to be omitted', async () => {
    const product = await Product.create({
      ...baseProduct,
      videos: [{ url: 'https://media.test/video.mp4' }],
    });

    expect(product.videos?.[0].url).toBe('https://media.test/video.mp4');
    expect(product.videos?.[0].publicId).toBeUndefined();
    expect(product.videos?.[0].thumbnailUrl).toBeUndefined();
    expect(product.videos?.[0].duration).toBeUndefined();
    expect(product.videos?.[0].format).toBeUndefined();
  });

  it('supports adding a video to an existing product', async () => {
    const product = await Product.create(baseProduct);
    product.videos.push({
      url: 'https://media.test/video.mp4',
      publicId: 'products/videos/test',
      thumbnailUrl: 'https://media.test/video.jpg',
      duration: 15.5,
      format: 'mp4',
    });
    await product.save();

    const updated = await Product.findById(product._id);
    expect(updated?.videos).toHaveLength(1);
    expect(updated?.videos?.[0].url).toBe('https://media.test/video.mp4');
  });

  it('supports removing video entries from an existing product', async () => {
    const product = await Product.create({
      ...baseProduct,
      videos: [{ url: 'https://media.test/video.mp4' }],
    });
    product.videos = [];
    await product.save();

    const updated = await Product.findById(product._id);
    expect(updated?.videos).toEqual([]);
  });

  it('allows products without video entries to be queried', async () => {
    const product = await Product.create(baseProduct);
    const queried = await Product.findById(product._id);

    expect(queried?.name).toBe(baseProduct.name);
    expect(queried?.videos).toEqual([]);
  });

  it('allows a legacy product without video entries to be updated', async () => {
    const product = await Product.create(baseProduct);
    product.price = 150;
    await product.save();
    const updated = await Product.findById(product._id);

    expect(updated?.price).toBe(150);
    expect(updated?.videos).toEqual([]);
  });
});

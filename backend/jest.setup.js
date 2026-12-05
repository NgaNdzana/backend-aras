import mongoose from 'mongoose';

const DEFAULT_TEST_DB_URI = 'mongodb://127.0.0.1:27017/djulah_test';

beforeAll(async () => {
  // Use local MongoDB for tests to avoid downloading Mongo binaries.
  // You can override by setting MONGODB_URI in your environment.
  const uri = process.env.MONGODB_URI || DEFAULT_TEST_DB_URI;

  // Ensure required env for config
  process.env.MONGODB_URI = uri;
  process.env.JWT_SECRET = process.env.JWT_SECRET || 'test_jwt_secret';
  process.env.NODE_ENV = 'test';

  // Prevent external calls during tests
  process.env.CLOUDINARY_CLOUD_NAME = process.env.CLOUDINARY_CLOUD_NAME || 'test_cloud';
  process.env.CLOUDINARY_API_KEY = process.env.CLOUDINARY_API_KEY || 'test_key';
  process.env.CLOUDINARY_API_SECRET = process.env.CLOUDINARY_API_SECRET || 'test_secret';
  process.env.BREVO_API_KEY = process.env.BREVO_API_KEY || 'test_brevo_key';

  await mongoose.connect(uri);
});

afterEach(async () => {
  const collections = await mongoose.connection.db.collections();
  for (const c of collections) {
    await c.deleteMany({});
  }
});

afterAll(async () => {
  await mongoose.disconnect();
});

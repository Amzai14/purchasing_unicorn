import mongoose from 'mongoose';

/**
 * Global is used here to maintain a cached connection across hot reloads
 * in development. This prevents connections from growing exponentially
 * during API Route usage.
 */
let cached = global.mongoose;

if (!cached) {
  cached = global.mongoose = { conn: null, promise: null };
}

async function dbConnect() {
  if (cached.conn) {
    return cached.conn;
  }

  if (!cached.promise) {
    // Support multiple common env var names for Mongo connection string
    const MONGODB_URI =
      process.env.MONGODB_URI ||
      process.env.MONGODB_URL ||
      process.env.MONGO_URI ||
      process.env.DATABASE_URL ||
      'mongodb://localhost:27017/achatnews-dev';

    if (!MONGODB_URI) {
      throw new Error(
        'Please define the MONGODB_URI (or MONGODB_URL/MONGO_URI/DATABASE_URL) environment variable inside .env.local or Vercel project settings'
      );
    }

    const opts = {
      bufferCommands: false,
    };

    cached.promise = mongoose.connect(MONGODB_URI, opts).then((mongoose) => {
      return mongoose;
    });
  }
  cached.conn = await cached.promise;
  return cached.conn;
}

export default dbConnect;
export { dbConnect };
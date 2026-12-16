import mongoose from 'mongoose';

/**
 * Connects Mongoose to MongoDB using the provided connection URI.
 * Throws if the connection cannot be established.
 */
export async function connectDB(uri) {
  if (!uri) {
    throw new Error('MONGO_URI is required to connect to MongoDB.');
  }

  mongoose.set('strictQuery', true);
  const connection = await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 5000,
  });

  return connection;
}

/**
 * Gracefully closes the active MongoDB connection.
 */
export async function disconnectDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}

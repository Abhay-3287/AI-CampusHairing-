import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import mongoose from 'mongoose';

const DEV_MONGO_PORT = 27018;
const DEV_MONGO_URI = `mongodb://127.0.0.1:${DEV_MONGO_PORT}/campushire`;

let memoryServerInstance = null;

export async function connectDB() {
  const mongoUri = process.env.MONGO_URI?.trim();

  if (mongoUri) {
    try {
      await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 8000, connectTimeoutMS: 8000 });
      console.log('MongoDB connected');
      return true;
    } catch (error) {
      console.error('MongoDB connection failed:', error.message);
      if (process.env.NODE_ENV === 'production') {
        throw new Error('Unable to connect to MongoDB. Check MONGO_URI and database network access.', { cause: error });
      }
      console.warn(
        'Falling back to local development MongoDB. To use MongoDB Atlas, whitelist your current IP in Atlas Network Access (https://www.mongodb.com/docs/atlas/security-whitelist/).',
      );
    }
  }

  if (process.env.NODE_ENV === 'production') {
    throw new Error('MONGO_URI is required in production.');
  }

  // Reuse an already-running local dev mongod if nodemon restarted fast on Windows.
  try {
    await mongoose.connect(DEV_MONGO_URI, { serverSelectionTimeoutMS: 1200 });
    console.log(`Development MongoDB reused at ${DEV_MONGO_URI}`);
    return true;
  } catch {
    // Not running yet — start a persistent local instance below.
  }

  try {
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    const dbPath = path.join(os.tmpdir(), 'campushire-ai-mongo-data');
    fs.mkdirSync(dbPath, { recursive: true });

    memoryServerInstance = await MongoMemoryServer.create({
      instance: {
        port: DEV_MONGO_PORT,
        dbPath,
        dbName: 'campushire',
        storageEngine: 'wiredTiger',
      },
    });
    await mongoose.connect(DEV_MONGO_URI);
    console.log(`Development MongoDB connected (persisted at ${dbPath})`);

    const shutdown = async () => {
      try {
        await mongoose.disconnect();
        await memoryServerInstance?.stop();
      } finally {
        process.exit(0);
      }
    };
    process.once('SIGINT', shutdown);
    process.once('SIGTERM', shutdown);

    return true;
  } catch (error) {
    console.error('Development MongoDB persistent fallback failed:', error.message);
    try {
      const { MongoMemoryServer } = await import('mongodb-memory-server');
      memoryServerInstance = await MongoMemoryServer.create();
      await mongoose.connect(memoryServerInstance.getUri());
      console.log('Development MongoDB memory server connected (ephemeral)');
      return true;
    } catch (fallbackError) {
      console.error('Development MongoDB fallback failed:', fallbackError.message);
      throw new Error('Unable to start the development MongoDB fallback. Set MONGO_URI to a reachable MongoDB instance.', { cause: fallbackError });
    }
  }
}



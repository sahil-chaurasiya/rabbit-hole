import mongoose from "mongoose";
import { getEnv } from "@/lib/env";

/**
 * In serverless environments (Vercel), modules can be reused between
 * invocations of the same warm lambda. We cache the connection on the
 * global object so repeated invocations don't open new connections.
 */

interface MongooseCache {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
}

declare global {
  // eslint-disable-next-line no-var
  var __rabbitHoleMongoose: MongooseCache | undefined;
}

const globalCache: MongooseCache = global.__rabbitHoleMongoose ?? {
  conn: null,
  promise: null,
};

if (!global.__rabbitHoleMongoose) {
  global.__rabbitHoleMongoose = globalCache;
}

export async function connectToDatabase(): Promise<typeof mongoose> {
  if (globalCache.conn) {
    return globalCache.conn;
  }

  if (!globalCache.promise) {
    const { MONGODB_URI } = getEnv();
    mongoose.set("strictQuery", true);
    globalCache.promise = mongoose.connect(MONGODB_URI, {
      bufferCommands: false,
      maxPoolSize: 10,
    });
  }

  try {
    globalCache.conn = await globalCache.promise;
  } catch (err) {
    globalCache.promise = null;
    throw err;
  }

  return globalCache.conn;
}

import mongoose from "mongoose";

// Kept on globalThis so dev-server reloads reuse one connection.
const cache = globalThis as typeof globalThis & { databaseConnection?: Promise<unknown> };

export async function connectDb(): Promise<void> {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("MONGODB_URI is not set");
  cache.databaseConnection ??= mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
  try {
    await cache.databaseConnection;
  } catch (error) {
    cache.databaseConnection = undefined;
    throw error;
  }
}

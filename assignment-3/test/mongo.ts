import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import { afterAll, beforeAll, beforeEach } from "vitest";

// The first run downloads a MongoDB binary.
const startTimeout = 600_000;

export function useTestDatabase(): void {
  let server: MongoMemoryServer | undefined;

  beforeAll(async () => {
    server = await MongoMemoryServer.create();
    const uri = server.getUri("week3");
    process.env.MONGODB_URI = uri;
    await mongoose.connect(uri);
  }, startTimeout);

  beforeEach(async () => {
    for (const collection of Object.values(mongoose.connection.collections)) {
      await collection.deleteMany({});
    }
  });

  afterAll(async () => {
    await mongoose.disconnect();
    await server?.stop();
  });
}

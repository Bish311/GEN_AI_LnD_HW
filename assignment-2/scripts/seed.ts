import mongoose from "mongoose";
import { seedReactGoal } from "../src/features/study-plan/seed-goal";
import { connectDb } from "../src/lib/db";
import { describeForLog } from "../src/lib/http";
import { logError, logInfo } from "../src/lib/logger";

async function main() {
  await connectDb();
  const added = await seedReactGoal(new Date());
  logInfo(added ? "Added the React goal" : "A React goal already exists");
}

main()
  .catch((error: unknown) => {
    logError("seed", describeForLog(error));
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());

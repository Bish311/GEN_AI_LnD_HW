import { tool } from "@langchain/core/tools";
import { z } from "zod";
import { findUniversityInformation } from "./lookup.js";
import { UNIVERSITY_INFORMATION } from "./university-data.js";

const TOPICS = UNIVERSITY_INFORMATION.map((entry) => entry.topic).join(", ");

export const universityInfoTool = tool(({ topic }) => JSON.stringify(findUniversityInformation(topic)), {
  name: "get_university_information",
  description: `Look up official university information for one topic. Available topics: ${TOPICS}. Call once per topic.`,
  schema: z.object({
    topic: z.string().describe(`One topic name, exactly one of: ${TOPICS}`),
  }),
});

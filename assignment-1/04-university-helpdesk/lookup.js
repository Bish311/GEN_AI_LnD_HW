import { UNIVERSITY_INFORMATION } from "./university-data.js";

export function findUniversityInformation(topic) {
  const wanted = topic.trim().toLowerCase();
  const record = UNIVERSITY_INFORMATION.find((entry) => entry.topic === wanted);
  if (!record) {
    return { found: false, topic, message: "No information is available for this topic." };
  }
  return { found: true, topic: record.topic, information: record.information };
}

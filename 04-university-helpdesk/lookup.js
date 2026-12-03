import { universityInformation } from "./data.js";

export const AVAILABLE_TOPICS = universityInformation.map((entry) => entry.topic);

const normalize = (text) => text.trim().toLowerCase().replace(/\s+/g, " ");

/**
 * "exam" matches "examination", "assignment" matches "assignments",
 * "fees deadline" matches "fees". Very short inputs never match.
 */
function matchesTopic(knownTopic, wantedTopic) {
  if (wantedTopic.length < 3) return false;
  return knownTopic.startsWith(wantedTopic) || wantedTopic.startsWith(knownTopic);
}

/** Plain JavaScript lookup (no AI) — returns the matching policy or a not-found result. */
export function getUniversityInformation(topic) {
  const wanted = normalize(topic);
  const entry = universityInformation.find(({ topic: known }) => matchesTopic(known, wanted));

  if (!entry) {
    return {
      found: false,
      topic: wanted,
      message: "No university information is available for this topic.",
      availableTopics: AVAILABLE_TOPICS,
    };
  }
  return { found: true, topic: entry.topic, information: entry.information };
}

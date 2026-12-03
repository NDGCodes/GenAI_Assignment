import { tool } from "langchain";
import { z } from "zod";
import { AVAILABLE_TOPICS, getUniversityInformation } from "./lookup.js";

export const getUniversityInformationTool = tool(
  ({ topic }) => {
    console.log(`[helpdesk] executing get_university_information({ topic: "${topic}" })`);
    return JSON.stringify(getUniversityInformation(topic));
  },
  {
    name: "get_university_information",
    description:
      "Retrieves the official university policy or information for ONE topic. " +
      `Known topics: ${AVAILABLE_TOPICS.join(", ")}. ` +
      "Call it once per topic; returns found=false when no information exists.",
    schema: z.object({
      topic: z.string().min(1).describe(`A single topic keyword, e.g. one of: ${AVAILABLE_TOPICS.join(", ")}`),
    }),
  }
);

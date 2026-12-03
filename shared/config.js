import "dotenv/config";

/**
 * Reads a required environment variable and fails fast (without printing
 * the value) when it is missing.
 */
export function requireEnv(name) {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(`Missing environment variable ${name}. Copy .env.example to .env and fill it in.`);
  }
  return value;
}

export const config = {
  get geminiApiKey() {
    return requireEnv("GEMINI_API_KEY");
  },
  get geminiModel() {
    return requireEnv("GEMINI_MODEL");
  },
  get tavilyApiKey() {
    return requireEnv("TAVILY_API_KEY");
  },
};

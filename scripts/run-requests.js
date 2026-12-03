// Sends every request in requests/<NN>.json to a running server and prints the results.
// Usage: node scripts/run-requests.js 04     (start the server first: npm run start:04)
//
// Requests are spaced out (DELAY_MS, default 10s) because the Gemini free tier
// allows ~15 model calls per minute and one agent request can use several calls.
// Example without waiting: DELAY_MS=0 node scripts/run-requests.js 01
import { readFile } from "node:fs/promises";
import { setTimeout as sleep } from "node:timers/promises";

const DELAY_MS = Number(process.env.DELAY_MS ?? 10_000);

const id = process.argv[2]?.padStart(2, "0");
if (!/^0[1-6]$/.test(id ?? "")) {
  console.error("Usage: node scripts/run-requests.js <01-06>");
  process.exit(1);
}

const { path, port, requests } = JSON.parse(
  await readFile(new URL(`../requests/${id}.json`, import.meta.url), "utf8")
);
const url = `http://localhost:${process.env.PORT || port}${path}`;

for (const [index, { name, body }] of requests.entries()) {
  if (index > 0) await sleep(DELAY_MS);
  console.log(`\n=== ${name} ===\nPOST ${url}\n${JSON.stringify(body)}`);
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const json = await res.json();
    console.log(`HTTP ${res.status}`);
    console.log(json.response ?? JSON.stringify(json, null, 2));
  } catch (error) {
    console.log(`Request failed: ${error.message}. Is the server running (npm run start:${id})?`);
  }
}

/** Dev smoke test for the AI provider: one tutor stream (npx tsx --env-file=.env.local scripts/dev/ai-smoke.mts). */
import { aiStream, aiLabel } from "@/lib/ai";
const t0 = Date.now();
let n = 0;
process.stdout.write(`${aiLabel()}\n`);
for await (const piece of aiStream({ system: "You are a concise CS tutor. Answer in at most 3 sentences.", messages: [{ role: "user", content: "Why does popping from an empty array-based stack need a check?" }] })) { process.stdout.write(piece); n++; }
console.log(`\n\n${n} chunks in ${Date.now() - t0} ms`);

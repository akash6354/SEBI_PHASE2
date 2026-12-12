#!/usr/bin/env node
// Installs the Piston runtimes DryRun needs: C/C++ (gcc), Java, Python 3.
// Usage: node scripts/setup-piston.mjs   (PISTON_URL defaults to http://localhost:2000)
const PISTON_URL = process.env.PISTON_URL ?? "http://localhost:2000";
const WANTED = [
  { language: "gcc", version: "10.2.0" },
  { language: "java", version: "15.0.2" },
  { language: "python", version: "3.12.0" },
];

const isInstalled = (rts, w) =>
  rts.some((r) => r.version === w.version && (r.language === w.language || (w.language === "gcc" && r.language === "c")));

async function runtimes() {
  return (await fetch(`${PISTON_URL}/api/v2/runtimes`)).json();
}

async function waitFor(w) {
  for (let i = 0; i < 360; i++) {
    if (isInstalled(await runtimes(), w)) return;
    await new Promise((r) => setTimeout(r, 10_000));
  }
  throw new Error(`Timed out waiting for ${w.language}`);
}

async function main() {
  for (const w of WANTED) {
    if (isInstalled(await runtimes(), w)) { console.log(`✓ ${w.language} ${w.version} already installed`); continue; }
    console.log(`… installing ${w.language} ${w.version} (this can take several minutes)`);
    try {
      const res = await fetch(`${PISTON_URL}/api/v2/packages`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(w),
      });
      const body = await res.text();
      if (!res.ok && !/already installed/i.test(body)) throw new Error(`Failed to install ${w.language}: ${res.status} ${body}`);
    } catch (e) {
      // Large packages outlive fetch's header timeout; Piston keeps installing, so poll.
      if (!String(e?.cause?.code ?? e).includes("UND_ERR_HEADERS_TIMEOUT")) throw e;
      console.log("  (still installing on the server; polling)");
    }
    await waitFor(w);
    console.log(`✓ ${w.language} ${w.version} installed`);
  }
  console.log("Runtimes:", (await runtimes()).map((r) => `${r.language}@${r.version}`).join(", "));
}
main().catch((e) => { console.error(e); process.exit(1); });

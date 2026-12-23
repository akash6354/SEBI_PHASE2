/**
 * Runs once when the server starts. Warms the two slow first-use costs of practice in the background, so the first
 * question after a launch is as quick as the rest: the in-memory question index (lib/learner/question-cache.ts) and
 * the Shiki highlighter. It does not delay start-up (register must finish before the server takes requests), and
 * retries quietly while the database is still starting (the launcher starts the server alongside Docker).
 */
export function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  void (async () => {
    const [{ questionIndex }, { highlightLines }] = await Promise.all([import("@/lib/learner/question-cache"), import("@/lib/highlight")]);
    void highlightLines("int main() { return 0; }", "cpp").catch(() => {});
    for (let i = 0; i < 20; i++) {
      try {
        await questionIndex();
        return;
      } catch {
        await new Promise((r) => setTimeout(r, 3000));
      }
    }
  })();
}

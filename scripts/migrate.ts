import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";

const url = process.env.DATABASE_URL ?? "postgres://dryrun:dryrun@localhost:5435/dryrun";

async function main() {
  const sql = postgres(url, { max: 1, onnotice: () => {} });
  await sql`CREATE EXTENSION IF NOT EXISTS pg_trgm`;
  await migrate(drizzle(sql), { migrationsFolder: "./db/migrations" });
  // Trigram index for near-duplicate detection on normalized stem+code.
  await sql`CREATE INDEX IF NOT EXISTS questions_dupe_trgm ON questions USING gin ((lower(stem || ' ' || coalesce(code, ''))) gin_trgm_ops)`;
  console.log("migrations applied");
  await sql.end();
}
main().catch((e) => { console.error(e); process.exit(1); });

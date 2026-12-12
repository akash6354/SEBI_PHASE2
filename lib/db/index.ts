import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

const url = process.env.DATABASE_URL ?? "postgres://dryrun:dryrun@localhost:5435/dryrun";

// Reuse one client across hot reloads in dev.
const g = globalThis as unknown as { __dryrunSql?: ReturnType<typeof postgres> };
export const sql = g.__dryrunSql ?? postgres(url, { max: 10, onnotice: () => {} });
if (process.env.NODE_ENV !== "production") g.__dryrunSql = sql;

export const db = drizzle(sql, { schema });
export { schema };

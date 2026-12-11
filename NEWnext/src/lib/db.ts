import postgres from 'postgres';

/**
 * One connection pool per server instance.
 *
 * Supabase's transaction pooler (port 6543) hands each transaction to whichever
 * database connection is free, so prepared statements must be off.
 *
 * Dates and timestamps are kept as text ("2026-12-10 07:24:16"): the columns have
 * no time zone, and turning them into JS Date objects would shift them by the
 * server's own time zone.
 */
function createSql() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error('DATABASE_URL is not set. Copy .env.example to .env.local and fill it in.');
  }
  return postgres(url, {
    prepare: false,
    max: Number(process.env.DB_POOL_MAX ?? 5),
    idle_timeout: 20,
    connect_timeout: 15,
    transform: postgres.camel,
    types: {
      timestampText: { to: 1114, from: [1114], serialize: (x: string) => x, parse: (x: string) => x },
      dateText: { to: 1082, from: [1082], serialize: (x: string) => x, parse: (x: string) => x },
      // BIGINT ids and count(*) as plain numbers. Fine up to 9 quadrillion.
      bigintNumber: { to: 20, from: [20], serialize: (x: number) => String(x), parse: (x: string) => Number(x) },
    },
  });
}

type Sql = ReturnType<typeof createSql>;
export type Tx = postgres.TransactionSql<Sql extends postgres.Sql<infer T> ? T : never>;

// Survives hot reloads in development, so each save doesn't open a new pool.
const globalForDb = globalThis as unknown as { posSql?: Sql };

export function db(): Sql {
  globalForDb.posSql ??= createSql();
  return globalForDb.posSql;
}

/** Escapes % and _ so a search for "50%" means the text "50%", not "50 followed by anything". */
export function likePattern(q: string): string {
  return '%' + q.toLowerCase().replace(/[\\%_]/g, (c) => '\\' + c) + '%';
}

/** Postgres error code for "unique constraint violated". */
export function isUniqueViolation(err: unknown): boolean {
  return typeof err === 'object' && err !== null && (err as { code?: string }).code === '23505';
}

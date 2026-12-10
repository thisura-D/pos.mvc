import fs from 'node:fs';
import path from 'node:path';
import postgres from 'postgres';

/**
 * Rebuilds the test database from the Java app's Flyway scripts, so these
 * tests always run against exactly the schema that's in production.
 */
const MIGRATIONS = path.resolve(import.meta.dirname, '../../NEWmvc/src/main/resources/db/migration/postgresql');

export default async function setup() {
  const url = process.env.TEST_DATABASE_URL ?? 'postgresql://pos:pos@localhost:5432/pos_next_test';
  if (!/localhost|127\.0\.0\.1/.test(url) || !/test/.test(url)) {
    throw new Error(`Refusing to wipe ${url}: the test database must be local and have "test" in its name.`);
  }
  const sql = postgres(url, { onnotice: () => {} });
  try {
    await sql`drop schema public cascade`;
    await sql`create schema public`;
    const files = fs.readdirSync(MIGRATIONS).filter((f) => f.endsWith('.sql'))
      .sort((a, b) => Number(a.match(/^V(\d+)/)![1]) - Number(b.match(/^V(\d+)/)![1]));
    for (const file of files) {
      await sql.unsafe(fs.readFileSync(path.join(MIGRATIONS, file), 'utf8'));
    }
  } finally {
    await sql.end();
  }
}

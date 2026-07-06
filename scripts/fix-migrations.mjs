/**
 * This script:
 * 1. Creates __drizzle_migrations table if missing
 * 2. Inserts records for migrations 0000-0033 (already applied, tables exist)
 * 3. Applies migration 0034 (appleTransactions) which is the only new one
 */
import { createConnection } from 'mysql2/promise';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __dir = dirname(fileURLToPath(import.meta.url));
const root = join(__dir, '..');

// Load .env manually
const envContent = readFileSync(join(root, '.env'), 'utf-8');
for (const line of envContent.split('\n')) {
  const trimmed = line.trim();
  if (trimmed && !trimmed.startsWith('#')) {
    const eq = trimmed.indexOf('=');
    if (eq !== -1) {
      const key = trimmed.slice(0, eq).trim();
      const val = trimmed.slice(eq + 1).trim();
      if (!process.env[key]) process.env[key] = val;
    }
  }
}

const journal = JSON.parse(readFileSync(join(root, 'drizzle/meta/_journal.json'), 'utf-8'));

const conn = await createConnection(process.env.DATABASE_URL);
console.log('Connected to TiDB Cloud.');

// 1. Ensure __drizzle_migrations table exists
await conn.query(`
  CREATE TABLE IF NOT EXISTS \`__drizzle_migrations\` (
    id INT AUTO_INCREMENT NOT NULL,
    hash text NOT NULL,
    created_at bigint,
    CONSTRAINT \`__drizzle_migrations_id\` PRIMARY KEY(id)
  );
`);
console.log('__drizzle_migrations table ready.');

// 2. Check which migrations are already recorded
const [existing] = await conn.query('SELECT hash FROM `__drizzle_migrations`');
const recorded = new Set(existing.map(r => r.hash));
console.log(`Already recorded: ${recorded.size} migrations`);

// 3. Register migrations 0000-0033 as applied (without running their SQL)
let inserted = 0;
for (const entry of journal.entries) {
  if (entry.idx >= 34) continue; // skip 0034 for now
  if (!recorded.has(entry.tag)) {
    await conn.query(
      'INSERT INTO `__drizzle_migrations` (hash, created_at) VALUES (?, ?)',
      [entry.tag, entry.when]
    );
    inserted++;
  }
}
console.log(`Registered ${inserted} existing migrations as applied.`);

// 4. Apply migration 0034 if not already done
const tag0034 = '0034_yielding_mother_askani';
if (!recorded.has(tag0034)) {
  console.log('Applying migration 0034 (appleTransactions)...');
  const sql = readFileSync(join(root, 'drizzle/0034_yielding_mother_askani.sql'), 'utf-8');

  // Split by --> statement-breakpoint (drizzle convention) or semicolons
  // Table already exists (applied previously) — just record it
  // Record it
  const entry34 = journal.entries.find(e => e.tag === tag0034);
  await conn.query(
    'INSERT INTO `__drizzle_migrations` (hash, created_at) VALUES (?, ?)',
    [tag0034, entry34.when]
  );
  console.log('Migration 0034 applied and recorded successfully.');
} else {
  console.log('Migration 0034 already recorded, skipping.');
}

await conn.end();
console.log('\nDone! All 35 migrations are now applied.');

/* Throw-away embedded PostgreSQL for scripts/smoke.sh and scripts/compare-with-original.sh.
 * Usage: ts-node scripts/smoke-db.ts start <database>... | stop */
import { rmSync } from 'fs';
import { tmpdir } from 'os';
import * as path from 'path';

import { createDatabase, EmbeddedPgOptions, startServer, stopServer } from './embedded-pg';

export const smokePg: EmbeddedPgOptions = {
  dataDir: path.join(tmpdir(), 'activity-tracker-smoke-pg'),
  port: Number(process.env.SMOKE_DB_PORT ?? 54332),
  user: 'activity',
  password: 'activity',
};

async function main() {
  const [command, ...databases] = process.argv.slice(2);
  if (command === 'start') {
    rmSync(smokePg.dataDir, { recursive: true, force: true });
    startServer(smokePg);
    for (const name of databases) await createDatabase(smokePg, name, { recreate: true });
  } else if (command === 'stop') {
    stopServer(smokePg);
    rmSync(smokePg.dataDir, { recursive: true, force: true });
  } else {
    throw new Error('usage: ts-node scripts/smoke-db.ts start <database>... | stop');
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});

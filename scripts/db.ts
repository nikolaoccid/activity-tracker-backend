/* Local development database on embedded PostgreSQL (no Docker).
 * Usage: ts-node scripts/db.ts up|down|reset|status
 * Data lives in .pgdata/ (git-ignored), default port 54320. */
import { rmSync } from 'fs';
import * as path from 'path';

import {
  createDatabase,
  EmbeddedPgOptions,
  isRunning,
  startServer,
  stopServer,
} from './embedded-pg';

const options: EmbeddedPgOptions = {
  dataDir: path.resolve(__dirname, '..', '.pgdata'),
  port: Number(process.env.LOCAL_DB_PORT ?? 54320),
  user: process.env.LOCAL_DB_USER ?? 'activity',
  password: process.env.LOCAL_DB_PASSWORD ?? 'activity',
};
const database = process.env.LOCAL_DB_NAME ?? 'activity_tracker';

async function up() {
  startServer(options);
  await createDatabase(options, database);
  console.log(
    `postgres://${options.user}:***@localhost:${options.port}/${database} is up`,
  );
}

function down() {
  stopServer(options);
  console.log('database stopped');
}

async function reset() {
  stopServer(options);
  rmSync(options.dataDir, { recursive: true, force: true });
  await up();
}

const commands: Record<string, () => void | Promise<void>> = {
  up,
  down,
  reset,
  status: () => console.log(isRunning(options) ? 'running' : 'stopped'),
};

const command = commands[process.argv[2]];
if (!command) {
  console.error('usage: ts-node scripts/db.ts up|down|reset|status');
  process.exit(1);
}
Promise.resolve(command()).catch((error) => {
  console.error(error.message);
  process.exit(1);
});

import { tmpdir } from 'os';
import * as path from 'path';

import { EmbeddedPgOptions } from '../../scripts/embedded-pg';

/** Throw-away PostgreSQL used by the e2e suites; separate from the dev database (port 54320). */
export const testPg: EmbeddedPgOptions = {
  dataDir: path.join(tmpdir(), 'activity-tracker-e2e-pg'),
  port: Number(process.env.TEST_DB_PORT ?? 54330),
  user: 'activity',
  password: 'activity',
};

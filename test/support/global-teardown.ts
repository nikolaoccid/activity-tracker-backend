import { rmSync } from 'fs';

import { stopServer } from '../../scripts/embedded-pg';
import { testPg } from './pg-options';

export default async function globalTeardown() {
  stopServer(testPg);
  rmSync(testPg.dataDir, { recursive: true, force: true });
}

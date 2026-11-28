import { rmSync } from 'fs';

import { startServer } from '../../scripts/embedded-pg';
import { testPg } from './pg-options';

export default async function globalSetup() {
  rmSync(testPg.dataDir, { recursive: true, force: true });
  startServer(testPg);
}

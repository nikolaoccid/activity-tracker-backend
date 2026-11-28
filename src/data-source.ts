/* Entry point for the TypeORM CLI: `npm run migration:run` and friends. */
import { DataSource } from 'typeorm';

import { loadAppConfig } from './common/config/app-config';
import { buildDataSourceOptions } from './common/database/data-source-options';

export default new DataSource(buildDataSourceOptions(loadAppConfig()));

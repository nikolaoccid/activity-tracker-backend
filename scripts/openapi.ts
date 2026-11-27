import { NestFactory } from '@nestjs/core';
import { mkdirSync, rmSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import * as path from 'path';

import { AppModule } from '../src/app.module';
import { buildOpenApiDocument } from '../src/app.setup';
import { createDatabase, EmbeddedPgOptions, startServer, stopServer } from './embedded-pg';

/** Generating the document needs a booted application, and booting needs a database: use a throw-away one. */
const pg: EmbeddedPgOptions = {
  dataDir: path.join(tmpdir(), 'activity-tracker-openapi-pg'),
  port: 54331,
  user: 'activity',
  password: 'activity',
};

async function main() {
  rmSync(pg.dataDir, { recursive: true, force: true });
  startServer(pg);
  try {
    await createDatabase(pg, 'openapi');
    Object.assign(process.env, {
      DATABASE_HOST: 'localhost',
      DATABASE_PORT: String(pg.port),
      DATABASE_NAME: 'openapi',
      DATABASE_USERNAME: pg.user,
      DATABASE_PASSWORD: pg.password,
      DATABASE_DISABLE_SSL: 'true',
      JWT_SECRET: 'openapi-generation-only',
      LOG_LEVEL: 'silent',
    });
    const app = await NestFactory.create(AppModule, { logger: false });
    try {
      const document = buildOpenApiDocument(app);
      const target = path.resolve(__dirname, '..', 'docs', 'openapi.json');
      mkdirSync(path.dirname(target), { recursive: true });
      writeFileSync(target, `${JSON.stringify(document, null, 2)}\n`);
      console.log(`Wrote ${path.relative(process.cwd(), target)}`);
    } finally {
      await app.close();
    }
  } finally {
    stopServer(pg);
    rmSync(pg.dataDir, { recursive: true, force: true });
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});

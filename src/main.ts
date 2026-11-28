import { NestFactory } from '@nestjs/core';
import { Logger } from 'nestjs-pino';

import { AppModule } from './app.module';
import { configureApp, setupApiDocs } from './app.setup';
import { AppConfig, ConfigError } from './common/config/app-config';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { bufferLogs: true });
  configureApp(app);
  setupApiDocs(app);

  const { port } = app.get(AppConfig);
  await app.listen(port);
  app.get(Logger).log(`Activity Tracker API listening on port ${port}`);
}

bootstrap().catch((error) => {
  // The logger may not exist yet (configuration or database failed), so report on stderr and exit non-zero.
  const reason = error instanceof ConfigError ? error.message : (error?.stack ?? String(error));
  process.stderr.write(`Failed to start: ${reason}\n`);
  process.exit(1);
});

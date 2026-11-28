import { INestApplication, ValidationPipe } from '@nestjs/common';
import { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, getSchemaPath, SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';
import { Logger } from 'nestjs-pino';

import { AppConfig } from './common/config/app-config';
import { ErrorResponse } from './common/errors/error.response';

/** Everything that turns the Nest module graph into the HTTP service; shared by main.ts and the e2e tests. */
export function configureApp(app: INestApplication): void {
  const config = app.get(AppConfig);
  const express = app as NestExpressApplication;

  app.useLogger(app.get(Logger));
  express.set('trust proxy', config.http.trustProxy);
  express.useBodyParser('json', { limit: '1mb' });

  // Swagger UI (served at "/") needs inline scripts and styles; this is an API, there is no other HTML.
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          ...helmet.contentSecurityPolicy.getDefaultDirectives(),
          'script-src': ["'self'", "'unsafe-inline'"],
          'style-src': ["'self'", "'unsafe-inline'", 'https:'],
        },
      },
    }),
  );
  app.enableCors({
    origin: config.http.corsOrigins,
    credentials: true,
    exposedHeaders: ['X-Next-Cursor', 'X-Request-Id', 'Content-Disposition'],
  });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
  app.enableShutdownHooks();
}

export function buildOpenApiDocument(app: INestApplication) {
  const options = new DocumentBuilder()
    .setTitle('Activity Tracker API')
    .setDescription('Activities, attendance and statistics per school year')
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  const document = SwaggerModule.createDocument(app, options, {
    extraModels: [ErrorResponse],
  });
  // Every operation can fail with the one error body.
  for (const path of Object.values(document.paths)) {
    for (const operation of Object.values(path) as { responses: object }[]) {
      Object.assign(operation.responses, {
        default: {
          description: 'Error',
          content: {
            'application/json': {
              schema: { $ref: getSchemaPath(ErrorResponse) },
            },
          },
        },
      });
    }
  }
  return document;
}

export function setupApiDocs(app: INestApplication): void {
  SwaggerModule.setup('/', app, buildOpenApiDocument(app), {
    swaggerOptions: { persistAuthorization: true },
  });
}

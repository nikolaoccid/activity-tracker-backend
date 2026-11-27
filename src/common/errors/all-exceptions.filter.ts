import { ArgumentsHost, Catch, ExceptionFilter } from '@nestjs/common';
import { Request, Response } from 'express';
import { PinoLogger } from 'nestjs-pino';

import { ErrorResponse } from './error.response';
import { mapError } from './error-mapping';

/** The single place where errors become HTTP responses. */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  constructor(private readonly logger: PinoLogger) {}

  catch(error: unknown, host: ArgumentsHost) {
    const http = host.switchToHttp();
    const request = http.getRequest<Request>();
    const response = http.getResponse<Response>();

    const { status, unexpected, ...problem } = mapError(error);
    const requestId = String(request.id ?? '');
    if (unexpected) this.logger.error({ err: error, requestId }, 'Unhandled error');

    const body: ErrorResponse = { ...problem, requestId };
    response.status(status).json(body);
  }
}

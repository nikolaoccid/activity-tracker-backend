import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { Request } from 'express';

import { UserAccount } from '../../users/domain/user-account';

/** The authenticated user; the global guard has already rejected anonymous requests. */
export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext): UserAccount =>
    context.switchToHttp().getRequest<Request>().user,
);

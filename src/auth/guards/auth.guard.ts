import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Request } from 'express';

import { IS_PUBLIC_KEY } from '../../common/auth/public.decorator';
import { UnauthenticatedError } from '../../common/errors/domain-error';
import { TokenService } from '../token.service';

const BEARER = /^Bearer\s+(\S+)$/i;

/** Authenticates every request with a bearer token unless the route is @Public(). */
@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly tokens: TokenService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const request = context.switchToHttp().getRequest<Request>();
    const token = BEARER.exec(request.header('authorization') ?? '')?.[1];
    const user = token ? await this.tokens.verify(token) : undefined;
    if (!user) throw new UnauthenticatedError();

    request.user = user;
    return true;
  }
}

import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Request } from 'express';

import { IS_PUBLIC_KEY } from '../../common/auth/public.decorator';
import { ForbiddenError } from '../../common/errors/domain-error';
import { UserRole } from '../../users/domain/user-role';
import { ROLES_KEY } from '../decorators/roles.decorator';

/** Authorizes by role. Routes without @Roles() are admin-only, so a forgotten decorator fails closed. */
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const targets = [context.getHandler(), context.getClass()];
    if (this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, targets)) {
      return true;
    }
    const allowed = this.reflector.getAllAndOverride<UserRole[]>(ROLES_KEY, targets) ?? [
      UserRole.Admin,
    ];
    const { user } = context.switchToHttp().getRequest<Request>();
    if (!user || !allowed.includes(user.role)) throw new ForbiddenError();
    return true;
  }
}

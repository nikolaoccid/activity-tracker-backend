import { SetMetadata } from '@nestjs/common';

import { UserRole } from '../../users/domain/user-role';

export const ROLES_KEY = 'roles';

/** Roles allowed on a route. Routes without it are admin-only. */
export const Roles = (...roles: UserRole[]) => SetMetadata(ROLES_KEY, roles);

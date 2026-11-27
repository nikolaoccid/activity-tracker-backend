import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';

import { SecurityModule } from '../common/security/security.module';
import { UsersModule } from '../users/users.module';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { AuthGuard } from './guards/auth.guard';
import { RolesGuard } from './guards/roles.guard';
import { TokenService } from './token.service';

@Module({
  imports: [UsersModule, SecurityModule],
  controllers: [AuthController],
  providers: [
    AuthService,
    TokenService,
    // Order matters: authenticate first, then authorize.
    { provide: APP_GUARD, useClass: AuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
  ],
})
export class AuthModule {}

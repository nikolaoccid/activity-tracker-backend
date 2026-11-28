import { Injectable } from '@nestjs/common';
import type { SignOptions } from 'jsonwebtoken';
import * as jwt from 'jsonwebtoken';

import { AppConfig } from '../common/config/app-config';
import { UserAccount } from '../users/domain/user-account';
import { UsersService } from '../users/users.service';

@Injectable()
export class TokenService {
  constructor(
    private readonly users: UsersService,
    private readonly config: AppConfig,
  ) {}

  sign(user: Pick<UserAccount, 'id'>): string {
    const { jwtSecret, jwtExpiresIn } = this.config.auth;
    return jwt.sign({ userId: user.id }, jwtSecret, {
      expiresIn: jwtExpiresIn as SignOptions['expiresIn'],
    });
  }

  /** The account a valid token was issued to; undefined for a bad, expired or orphaned token. */
  async verify(token: string): Promise<UserAccount | undefined> {
    try {
      const payload = jwt.verify(token, this.config.auth.jwtSecret);
      if (typeof payload === 'string' || typeof payload.userId !== 'number') {
        return undefined;
      }
      return (await this.users.findAccountById(payload.userId)) ?? undefined;
    } catch {
      return undefined;
    }
  }
}

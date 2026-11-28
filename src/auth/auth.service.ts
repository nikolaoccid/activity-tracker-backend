import { Injectable } from '@nestjs/common';

import { HashService } from '../common/security/hash.service';
import { UserAccount } from '../users/domain/user-account';
import { UsersService } from '../users/users.service';
import { InvalidCredentialsError } from './domain/auth-errors';
import { LoginDto } from './dto/login.dto';
import { LoginResponseDto } from './dto/login.response.dto';
import { TokenService } from './token.service';

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly hashService: HashService,
    private readonly tokenService: TokenService,
  ) {}

  async login(credentials: LoginDto): Promise<LoginResponseDto> {
    const user = await this.getUserByLoginCredentials(credentials);
    if (!user) throw new InvalidCredentialsError();
    return { token: this.tokenService.sign(user) };
  }

  async getUserByLoginCredentials({ email, password }: LoginDto): Promise<UserAccount | undefined> {
    const user = await this.usersService.findAccountByEmail(email);
    if (!user) {
      // Same amount of work as for a known email, so response time does not reveal which emails exist.
      await this.hashService.isMatch(password, this.hashService.unusableHash);
      return undefined;
    }
    const isPasswordCorrect = await this.hashService.isMatch(password, user.passwordHash);
    return isPasswordCorrect ? user : undefined;
  }
}

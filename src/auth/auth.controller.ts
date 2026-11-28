import { Body, Controller, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';

import { Public } from '../common/auth/public.decorator';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { LoginResponseDto } from './dto/login.response.dto';

/** Passwords are the one thing worth guessing at, so login has its own, much lower rate limit: 10 attempts a minute per client. */
const LOGIN_ATTEMPTS = 10;
const LOGIN_WINDOW_SECONDS = 60;

@Controller('auth')
@ApiTags('Auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Public()
  @Throttle({ default: { limit: LOGIN_ATTEMPTS, ttl: LOGIN_WINDOW_SECONDS * 1000 } })
  @Post('login/jwt')
  async loginJwt(@Body() loginDto: LoginDto): Promise<LoginResponseDto> {
    return this.authService.login(loginDto);
  }
}

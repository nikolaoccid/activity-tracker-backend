import { Body, Controller, Get, Post, Query, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Response } from 'express';

import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { KeysetQuery, respondWithPage } from '../common/pagination/keyset';
import { toDto } from '../common/serialization/to-dto';
import { UserAccount } from './domain/user-account';
import { UserRole } from './domain/user-role';
import { CreateUserDto } from './dto/create-user.dto';
import { UserResponse } from './dto/user.response';
import { UsersService } from './users.service';

@Controller('users')
@ApiTags('Users')
@ApiBearerAuth()
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  async getAll(
    @Query() query: KeysetQuery,
    @Res({ passthrough: true }) response: Response,
  ): Promise<UserResponse[]> {
    return respondWithPage(response, await this.usersService.list(query));
  }

  /** The signed-in user; open to every role. */
  @Get('me')
  @Roles(UserRole.Admin, UserRole.StandardUser)
  me(@CurrentUser() user: UserAccount): UserResponse {
    return toDto(UserResponse, user);
  }

  @Post()
  create(@Body() dto: CreateUserDto): Promise<UserResponse> {
    return this.usersService.create(dto);
  }
}

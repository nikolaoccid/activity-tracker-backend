import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Put,
  Query,
  Res,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Response } from 'express';

import { respondWithPage } from '../common/pagination/keyset';
import { CreateUserRequestDto } from './dto/create-user-request.dto';
import { UpdateUserRequestDto } from './dto/update-user-request.dto';
import { UserRequestResponse } from './dto/user-request.response';
import { UserRequestListQuery } from './dto/user-request-list.query';
import { UserRequestService } from './user-request.service';

@Controller('user-requests')
@ApiTags('User-requests')
@ApiBearerAuth()
export class UserRequestController {
  constructor(private readonly userRequestService: UserRequestService) {}

  @Get()
  async findAll(
    @Query() query: UserRequestListQuery,
    @Res({ passthrough: true }) response: Response,
  ): Promise<UserRequestResponse[]> {
    return respondWithPage(response, await this.userRequestService.find(query));
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number): Promise<UserRequestResponse> {
    return this.userRequestService.findOne(id);
  }

  @Post()
  create(@Body() dto: CreateUserRequestDto): Promise<UserRequestResponse> {
    return this.userRequestService.create(dto);
  }

  @Put(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateUserRequestDto,
  ): Promise<UserRequestResponse> {
    return this.userRequestService.update(id, dto);
  }

  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number): Promise<UserRequestResponse> {
    return this.userRequestService.remove(id);
  }
}

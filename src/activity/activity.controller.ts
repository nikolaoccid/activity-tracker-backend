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
import { ActivityService } from './activity.service';
import { ActivityDetailResponse, ActivityResponse } from './dto/activity.response';
import { ActivityListQuery } from './dto/activity-list.query';
import { CreateActivityDto } from './dto/create-activity.dto';
import { UpdateActivityDto } from './dto/update-activity.dto';

@Controller('activity')
@ApiBearerAuth()
@ApiTags('Activity')
export class ActivityController {
  constructor(private readonly activityService: ActivityService) {}

  @Get()
  async findAll(
    @Query() query: ActivityListQuery,
    @Res({ passthrough: true }) response: Response,
  ): Promise<ActivityDetailResponse[]> {
    return respondWithPage(response, await this.activityService.find(query));
  }

  @Post()
  create(@Body() dto: CreateActivityDto): Promise<ActivityResponse> {
    return this.activityService.create(dto);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number): Promise<ActivityDetailResponse> {
    return this.activityService.findOne(id);
  }

  @Put(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateActivityDto,
  ): Promise<ActivityResponse> {
    return this.activityService.update(id, dto);
  }

  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number): Promise<ActivityDetailResponse> {
    return this.activityService.remove(id);
  }
}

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
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';

import { CreateProjectUserDto } from './dto/create-project-user.dto';
import { ProjectUserPage, ProjectUserResponse } from './dto/project-user.response';
import { ProjectUserListQuery } from './dto/project-user-list.query';
import { UpdateProjectUserDto } from './dto/update-project-user.dto';
import { ProjectUserService } from './project-user.service';

@Controller('project-user')
@ApiTags('Project-user')
@ApiBearerAuth()
export class ProjectUserController {
  constructor(private readonly projectUserService: ProjectUserService) {}

  @Post()
  create(@Body() dto: CreateProjectUserDto): Promise<ProjectUserResponse> {
    return this.projectUserService.create(dto);
  }

  @Get()
  findAll(@Query() query: ProjectUserListQuery): Promise<ProjectUserPage> {
    return this.projectUserService.findAll(query);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number): Promise<ProjectUserResponse> {
    return this.projectUserService.findOne(id);
  }

  @Put(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateProjectUserDto,
  ): Promise<ProjectUserResponse> {
    return this.projectUserService.update(id, dto);
  }

  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number): Promise<ProjectUserResponse> {
    return this.projectUserService.remove(id);
  }
}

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

import { PageQuery } from '../common/pagination/page-query';
import { CreateProjectAssociateDto } from './dto/create-project-associate.dto';
import {
  ProjectAssociateDetailResponse,
  ProjectAssociatePage,
  ProjectAssociateResponse,
} from './dto/project-associate.response';
import { UpdateProjectAssociateDto } from './dto/update-project-associate.dto';
import { ProjectAssociateService } from './project-associate.service';

@Controller('project-associate')
@ApiBearerAuth()
@ApiTags('Project-Associate')
export class ProjectAssociateController {
  constructor(private readonly projectAssociateService: ProjectAssociateService) {}

  @Post()
  create(@Body() dto: CreateProjectAssociateDto): Promise<ProjectAssociateResponse> {
    return this.projectAssociateService.create(dto);
  }

  @Get()
  findAll(@Query() query: PageQuery): Promise<ProjectAssociatePage> {
    return this.projectAssociateService.findAll(query);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number): Promise<ProjectAssociateDetailResponse> {
    return this.projectAssociateService.findOne(id);
  }

  @Put(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateProjectAssociateDto,
  ): Promise<ProjectAssociateResponse> {
    return this.projectAssociateService.update(id, dto);
  }

  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number): Promise<ProjectAssociateDetailResponse> {
    return this.projectAssociateService.remove(id);
  }
}

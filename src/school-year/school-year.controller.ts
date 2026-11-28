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
import { SchoolYearDto } from './dto/school-year.dto';
import { SchoolYearPage, SchoolYearResponse } from './dto/school-year.response';
import { SchoolYearService } from './school-year.service';

@Controller('school-year')
@ApiTags('School year')
@ApiBearerAuth()
export class SchoolYearController {
  constructor(private readonly schoolYearService: SchoolYearService) {}

  @Post()
  create(@Body() dto: SchoolYearDto): Promise<SchoolYearResponse> {
    return this.schoolYearService.create(dto);
  }

  @Get()
  findAll(@Query() query: PageQuery): Promise<SchoolYearPage> {
    return this.schoolYearService.findAll(query);
  }

  @Get('startYear/:startYear')
  findOneByStartYear(
    @Param('startYear', ParseIntPipe) startYear: number,
  ): Promise<SchoolYearResponse | undefined> {
    return this.schoolYearService.findByStartYear(startYear);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number): Promise<SchoolYearResponse> {
    return this.schoolYearService.getById(id);
  }

  @Put(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: SchoolYearDto,
  ): Promise<SchoolYearResponse> {
    return this.schoolYearService.update(id, dto);
  }

  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number): Promise<SchoolYearResponse> {
    return this.schoolYearService.remove(id);
  }
}

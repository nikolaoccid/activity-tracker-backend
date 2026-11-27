import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  Res,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Response } from 'express';

import { respondWithPage } from '../common/pagination/keyset';
import { CreateStudentOnActivityDto } from './dto/create-student-on-activity.dto';
import { StudentOnActivityListQuery } from './dto/student-on-activity.query';
import {
  StudentOnActivityDetailResponse,
  StudentOnActivityResponse,
} from './dto/student-on-activity.response';
import { UpdateStudentOnActivityDto } from './dto/update-student-on-activity.dto';
import { StudentOnActivityService } from './student-on-activity.service';

@Controller('student-on-activity')
@ApiTags('Student on activity')
@ApiBearerAuth()
export class StudentOnActivityController {
  constructor(private readonly studentOnActivityService: StudentOnActivityService) {}

  @Post()
  create(@Body() dto: CreateStudentOnActivityDto): Promise<StudentOnActivityResponse> {
    return this.studentOnActivityService.create(dto);
  }

  @Get()
  async findAll(
    @Query() query: StudentOnActivityListQuery,
    @Res({ passthrough: true }) response: Response,
  ): Promise<StudentOnActivityDetailResponse[]> {
    if (query.studentOnSchoolYearId) {
      return this.studentOnActivityService.findAllByStudentOnSchoolYear(
        query.studentOnSchoolYearId,
      );
    }
    return respondWithPage(response, await this.studentOnActivityService.listAll(query));
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number): Promise<StudentOnActivityResponse> {
    return this.studentOnActivityService.findOne(id);
  }

  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateStudentOnActivityDto,
  ): Promise<StudentOnActivityResponse> {
    return this.studentOnActivityService.update(id, dto);
  }

  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number): Promise<StudentOnActivityResponse> {
    return this.studentOnActivityService.remove(id);
  }
}

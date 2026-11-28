import { Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post, Query, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiTags, getSchemaPath } from '@nestjs/swagger';
import { Response } from 'express';

import { respondWithPage } from '../common/pagination/keyset';
import { CreateStudentOnSchoolYearDto } from './dto/create-student-on-school-year.dto';
import { EnrolledUsersQuery } from './dto/enrolled-users.query';
import { EnrolmentListQuery } from './dto/enrolment-list.query';
import {
  EnrolledUsersPage,
  StudentOnSchoolYearDetailResponse,
  StudentOnSchoolYearResponse,
} from './dto/student-on-school-year.response';
import { UpdateStudentOnSchoolYearDto } from './dto/update-student-on-school-year.dto';
import { StudentOnSchoolYearService } from './student-on-school-year.service';

@Controller('student-on-school-year')
@ApiTags('Student on school year')
@ApiBearerAuth()
export class StudentOnSchoolYearController {
  constructor(private readonly studentOnSchoolYearService: StudentOnSchoolYearService) {}

  @Post()
  create(@Body() dto: CreateStudentOnSchoolYearDto): Promise<StudentOnSchoolYearResponse> {
    return this.studentOnSchoolYearService.create(dto);
  }

  /**
   * With `userId` and/or `schoolYearId`: the matching enrolment (empty when none).
   * Without: every enrolment.
   */
  @Get()
  @ApiOkResponse({
    description: 'The enrolments, or with userId and schoolYearId the one enrolment (empty when there is none)',
    schema: {
      oneOf: [
        { type: 'array', items: { $ref: getSchemaPath(StudentOnSchoolYearResponse) } },
        { $ref: getSchemaPath(StudentOnSchoolYearDetailResponse) },
      ],
    },
  })
  async findAll(
    @Query() query: EnrolmentListQuery,
    @Res({ passthrough: true }) response: Response,
  ): Promise<StudentOnSchoolYearResponse[] | StudentOnSchoolYearDetailResponse | undefined> {
    if (query.userId || query.schoolYearId) {
      return this.studentOnSchoolYearService.findByUserAndSchoolYear(query);
    }
    return respondWithPage(response, await this.studentOnSchoolYearService.listAll(query));
  }

  @Get('users/:schoolYearId')
  findUsersBySchoolYear(
    @Param('schoolYearId', ParseIntPipe) schoolYearId: number,
    @Query() query: EnrolledUsersQuery,
  ): Promise<EnrolledUsersPage> {
    return this.studentOnSchoolYearService.findEnrolledUsers(schoolYearId, query);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number): Promise<StudentOnSchoolYearResponse> {
    return this.studentOnSchoolYearService.findOne(id);
  }

  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateStudentOnSchoolYearDto,
  ): Promise<StudentOnSchoolYearResponse> {
    return this.studentOnSchoolYearService.update(id, dto);
  }

  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number): Promise<StudentOnSchoolYearResponse> {
    return this.studentOnSchoolYearService.remove(id);
  }
}

import { PartialType } from '@nestjs/swagger';
import { IsInt, IsOptional } from 'class-validator';

import { CreateStudentOnSchoolYearDto } from './create-student-on-school-year.dto';

export class UpdateStudentOnSchoolYearDto extends PartialType(CreateStudentOnSchoolYearDto) {
  /** Accepted for compatibility with existing clients; the id in the path is what counts. */
  @IsOptional()
  @IsInt()
  id?: number;
}

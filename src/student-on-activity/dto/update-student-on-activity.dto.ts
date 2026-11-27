import { PartialType } from '@nestjs/swagger';
import { IsInt, IsOptional } from 'class-validator';

import { CreateStudentOnActivityDto } from './create-student-on-activity.dto';

export class UpdateStudentOnActivityDto extends PartialType(CreateStudentOnActivityDto) {
  /** Accepted for compatibility with existing clients; the id in the path is what counts. */
  @IsOptional()
  @IsInt()
  id?: number;
}

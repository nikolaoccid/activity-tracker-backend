import { PartialType } from '@nestjs/swagger';

import { IgnoredBodyId } from '../../common/validation/decorators';
import { CreateStudentOnSchoolYearDto } from './create-student-on-school-year.dto';

export class UpdateStudentOnSchoolYearDto extends PartialType(CreateStudentOnSchoolYearDto) {
  /** Accepted for compatibility with existing clients; the id in the path is what counts. */
  @IgnoredBodyId()
  id?: number;
}

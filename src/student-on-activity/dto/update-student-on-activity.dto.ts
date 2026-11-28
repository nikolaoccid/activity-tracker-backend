import { PartialType } from '@nestjs/swagger';

import { IgnoredBodyId } from '../../common/validation/decorators';
import { CreateStudentOnActivityDto } from './create-student-on-activity.dto';

export class UpdateStudentOnActivityDto extends PartialType(CreateStudentOnActivityDto) {
  /** Accepted for compatibility with existing clients; the id in the path is what counts. */
  @IgnoredBodyId()
  id?: number;
}

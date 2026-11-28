import { PartialType } from '@nestjs/swagger';

import { IgnoredBodyId } from '../../common/validation/decorators';
import { CreateProjectUserDto } from './create-project-user.dto';

export class UpdateProjectUserDto extends PartialType(CreateProjectUserDto) {
  /** Accepted for compatibility with existing clients; the id in the path is what counts. */
  @IgnoredBodyId()
  id?: number;
}

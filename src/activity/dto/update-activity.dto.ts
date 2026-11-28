import { PartialType } from '@nestjs/swagger';

import { IgnoredBodyId } from '../../common/validation/decorators';
import { CreateActivityDto } from './create-activity.dto';

export class UpdateActivityDto extends PartialType(CreateActivityDto) {
  /** Accepted for compatibility with existing clients; the id in the path is what counts. */
  @IgnoredBodyId()
  id?: number;
}

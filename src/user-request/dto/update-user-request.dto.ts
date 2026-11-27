import { PartialType } from '@nestjs/swagger';

import { IgnoredBodyId } from '../../common/validation/decorators';
import { CreateUserRequestDto } from './create-user-request.dto';

export class UpdateUserRequestDto extends PartialType(CreateUserRequestDto) {
  /** Accepted for compatibility with existing clients; the id in the path is what counts. */
  @IgnoredBodyId()
  id?: number;
}

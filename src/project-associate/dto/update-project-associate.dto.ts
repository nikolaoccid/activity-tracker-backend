import { PartialType } from '@nestjs/swagger';

import { IgnoredBodyId } from '../../common/validation/decorators';
import { CreateProjectAssociateDto } from './create-project-associate.dto';

export class UpdateProjectAssociateDto extends PartialType(CreateProjectAssociateDto) {
  /** Accepted for compatibility with existing clients; the id in the path is what counts. */
  @IgnoredBodyId()
  id?: number;
}

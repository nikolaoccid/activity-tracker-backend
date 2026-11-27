import { PartialType } from '@nestjs/swagger';
import { IsInt, IsOptional } from 'class-validator';

import { CreateProjectAssociateDto } from './create-project-associate.dto';

export class UpdateProjectAssociateDto extends PartialType(CreateProjectAssociateDto) {
  /** Accepted for compatibility with existing clients; the id in the path is what counts. */
  @IsOptional()
  @IsInt()
  id?: number;
}

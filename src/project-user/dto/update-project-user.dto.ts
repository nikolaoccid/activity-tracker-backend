import { PartialType } from '@nestjs/swagger';
import { IsInt, IsOptional } from 'class-validator';

import { CreateProjectUserDto } from './create-project-user.dto';

export class UpdateProjectUserDto extends PartialType(CreateProjectUserDto) {
  /** Accepted for compatibility with existing clients; the id in the path is what counts. */
  @IsOptional()
  @IsInt()
  id?: number;
}

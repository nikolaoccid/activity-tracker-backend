import { PartialType } from '@nestjs/swagger';
import { IsInt, IsOptional } from 'class-validator';

import { CreateUserRequestDto } from './create-user-request.dto';

export class UpdateUserRequestDto extends PartialType(CreateUserRequestDto) {
  /** Accepted for compatibility with existing clients; the id in the path is what counts. */
  @IsOptional()
  @IsInt()
  id?: number;
}

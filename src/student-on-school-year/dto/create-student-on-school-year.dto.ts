import { Type } from 'class-transformer';
import { IsDate, IsEnum, IsInt, IsOptional } from 'class-validator';

import { Status } from '../domain/enrolment-status';
import { ProtectionType } from '../domain/protection-type';
import { SourceSystem } from '../domain/source-system';

export class CreateStudentOnSchoolYearDto {
  @IsInt()
  userId: number;

  @IsInt()
  schoolYearId: number;

  @IsEnum(Status)
  status: Status;

  @IsEnum(SourceSystem)
  sourceSystem: SourceSystem;

  @IsEnum(ProtectionType)
  protectionType: ProtectionType;

  @IsOptional()
  @Type(() => Date)
  @IsDate()
  dateOfEnrollment?: Date;
}

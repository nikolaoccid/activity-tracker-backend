import { IsEnum, IsInt, IsNotEmpty, IsOptional, IsString, Min } from 'class-validator';

import { RequestStatus } from '../domain/request-status';
import { UserRequestCategory } from '../domain/user-request-category';

export class CreateUserRequestDto {
  @IsEnum(RequestStatus)
  userRequestStatus: RequestStatus;

  @IsEnum(UserRequestCategory)
  userRequestCategory: UserRequestCategory;

  @IsNotEmpty()
  @IsString()
  userRequestTitle: string;

  @IsOptional()
  @IsString()
  userRequestDescription?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  userRequestQuantity?: number;

  @IsInt()
  @Min(0)
  userRequestCostPerUnit: number;

  @IsNotEmpty()
  @IsString()
  userRequestStoreInfo: string;

  @IsInt()
  studentOnSchoolYearId: number;

  @IsOptional()
  @IsInt()
  studentOnActivityId?: number;
}

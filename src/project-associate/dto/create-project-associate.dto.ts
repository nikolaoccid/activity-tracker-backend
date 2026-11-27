import { IsEmail, IsEnum, IsInt, IsNotEmpty, IsString } from 'class-validator';

import { AssociateStatus } from '../domain/associate-status';

export class CreateProjectAssociateDto {
  @IsNotEmpty()
  @IsString()
  clubName: string;

  @IsNotEmpty()
  @IsEmail()
  email: string;

  @IsNotEmpty()
  @IsString()
  mobilePhone: string;

  @IsNotEmpty()
  @IsString()
  contactPerson: string;

  @IsNotEmpty()
  @IsString()
  address: string;

  @IsNotEmpty()
  @IsString()
  city: string;

  @IsEnum(AssociateStatus)
  projectAssociateStatus: AssociateStatus;

  @IsInt()
  categoryId: number;
}

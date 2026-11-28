import { IsInt, IsNotEmpty } from 'class-validator';

export class SchoolYearDto {
  @IsNotEmpty()
  @IsInt()
  startYear: number;

  @IsNotEmpty()
  @IsInt()
  endYear: number;
}

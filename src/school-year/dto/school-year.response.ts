import { Expose, Type } from 'class-transformer';

import { PageMeta } from '../../common/pagination/page-query';

export class SchoolYearResponse {
  @Expose() id: number;
  @Expose() startYear: number;
  @Expose() endYear: number;
  @Expose() createdAt: Date;
  @Expose() updatedAt: Date;
}

export class SchoolYearPage {
  @Type(() => SchoolYearResponse)
  items: SchoolYearResponse[];
  meta: PageMeta;
}

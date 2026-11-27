import { Expose, Type } from 'class-transformer';

import { PageMeta } from '../../common/pagination/page-query';

export class CategoryResponse {
  @Expose() id: number;
  @Expose() categoryName: string;
  @Expose() createdAt: Date;
  @Expose() updatedAt: Date;
}

export class CategoryPage {
  @Type(() => CategoryResponse)
  items: CategoryResponse[];
  meta: PageMeta;
}

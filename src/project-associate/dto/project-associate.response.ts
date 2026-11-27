import { Expose, Type } from 'class-transformer';

import { CategoryResponse } from '../../category/dto/category.response';
import { PageMeta } from '../../common/pagination/page-query';
import { AssociateStatus } from '../domain/associate-status';

export class ProjectAssociateResponse {
  @Expose() id: number;
  @Expose() clubName: string;
  @Expose() email: string;
  @Expose() mobilePhone: string;
  @Expose() contactPerson: string;
  @Expose() address: string;
  @Expose() city: string;
  @Expose() projectAssociateStatus: AssociateStatus;
  @Expose() categoryId: number;
  @Expose() createdAt: Date;
  @Expose() updatedAt: Date;
}

/** An activity as listed under its associate. */
export class AssociateActivityResponse {
  @Expose() id: number;
  @Expose() activityName: string;
  @Expose() activityPrice: number;
  @Expose() activityStatus: string;
  @Expose() projectAssociateId: number;
  @Expose() schoolYearId: number;
  @Expose() createdAt: Date;
  @Expose() updatedAt: Date;
}

export class ProjectAssociateDetailResponse extends ProjectAssociateResponse {
  @Expose()
  @Type(() => CategoryResponse)
  category: CategoryResponse;

  @Expose()
  @Type(() => AssociateActivityResponse)
  activity: AssociateActivityResponse[];
}

export class ProjectAssociatePage {
  @Type(() => ProjectAssociateResponse)
  items: ProjectAssociateResponse[];
  meta: PageMeta;
}

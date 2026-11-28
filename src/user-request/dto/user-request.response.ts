import { Expose } from 'class-transformer';

import { RequestStatus } from '../domain/request-status';
import { UserRequestCategory } from '../domain/user-request-category';

export class UserRequestResponse {
  @Expose() id: number;
  @Expose() userRequestStatus: RequestStatus;
  @Expose() userRequestCategory: UserRequestCategory;
  @Expose() userRequestTitle: string;
  @Expose() userRequestDescription: string | null;
  @Expose() userRequestQuantity: number | null;
  @Expose() userRequestCostPerUnit: number;
  @Expose() userRequestStoreInfo: string;
  @Expose() requestDate: Date;
  @Expose() studentOnSchoolYearId: number;
  @Expose() studentOnActivityId: number | null;
  @Expose() createdAt: Date;
  @Expose() updatedAt: Date;
}

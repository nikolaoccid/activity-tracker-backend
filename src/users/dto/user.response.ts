import { Expose } from 'class-transformer';

import { UserRole } from '../domain/user-role';

export class UserResponse {
  @Expose() id: number;
  @Expose() email: string;
  @Expose() name: string;
  @Expose() role: UserRole;
  @Expose() createdAt: Date;
  @Expose() updatedAt: Date;
}

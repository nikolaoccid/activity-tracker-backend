import {
  Check,
  Column,
  CreateDateColumn,
  Entity,
  Index,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

import { StudentOnActivity } from '../../student-on-activity/entities/student-on-activity.entity';
import { StudentOnSchoolYear } from '../../student-on-school-year/entities/student-on-school-year.entity';
import { RequestStatus } from '../domain/request-status';
import { UserRequestCategory } from '../domain/user-request-category';

@Entity()
@Check('CK_user_request_cost_non_negative', 'user_request_cost_per_unit >= 0')
@Index('IDX_user_request_enrolment_id', ['studentOnSchoolYearId'])
@Index('IDX_user_request_attendance_id', ['studentOnActivityId'])
export class UserRequest {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  userRequestStatus: RequestStatus;

  @Column()
  userRequestCategory: UserRequestCategory;

  @Column()
  userRequestTitle: string;

  @Column({ nullable: true })
  userRequestDescription: string;

  @Column({ nullable: true })
  userRequestQuantity: number;

  @Column()
  userRequestCostPerUnit: number;

  @Column()
  userRequestStoreInfo: string;

  @Column({ type: 'timestamptz', default: () => 'CURRENT_TIMESTAMP' })
  requestDate: Date;

  @CreateDateColumn({ default: () => 'CURRENT_TIMESTAMP' })
  createdAt: Date;

  @UpdateDateColumn({ default: () => 'CURRENT_TIMESTAMP' })
  updatedAt: Date;

  @ManyToOne(() => StudentOnSchoolYear, (studentOnSchoolYear) => studentOnSchoolYear.userRequests)
  studentOnSchoolYear: StudentOnSchoolYear;

  @Column()
  studentOnSchoolYearId: number;

  @ManyToOne(() => StudentOnActivity, (studentOnActivity) => studentOnActivity.userRequests, {
    nullable: true,
  })
  studentOnActivity: StudentOnActivity;

  @Column({ nullable: true })
  studentOnActivityId: number;
}

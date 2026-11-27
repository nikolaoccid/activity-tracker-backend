import {
  Check,
  Column,
  CreateDateColumn,
  Entity,
  Index,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

import { ActivityStatus } from '../../activity/domain/activity-status';
import { Activity } from '../../activity/entities/activity.entity';
import { StudentOnSchoolYear } from '../../student-on-school-year/entities/student-on-school-year.entity';
import { UserRequest } from '../../user-request/entities/user-request.entity';
@Entity()
@Check('CK_student_on_activity_cost_non_negative', 'actual_activity_cost >= 0')
@Index('IDX_student_on_activity_activity_id', ['activityId'])
@Index('IDX_student_on_activity_enrolment_id', ['studentOnSchoolYearId'])
export class StudentOnActivity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  activityStatus: ActivityStatus;

  @ManyToOne(
    () => StudentOnSchoolYear,
    (studentOnSchoolYear) => studentOnSchoolYear.studentOnActivity,
  )
  studentOnSchoolYear: StudentOnSchoolYear;
  @Column()
  studentOnSchoolYearId: number;

  @Column({ nullable: true, type: 'timestamptz' })
  enrollmentDate: Date;

  @Column({ nullable: true, type: 'timestamptz' })
  unenrollmentDate: Date;

  @ManyToOne(() => Activity, (activity) => activity.studentOnActivity)
  activity: Activity;
  @Column()
  activityId: number;

  @Column({ default: 0 })
  actualActivityCost: number;

  @OneToMany(() => UserRequest, (userRequest) => userRequest.studentOnActivity)
  userRequests: UserRequest[];

  @CreateDateColumn({ default: () => 'CURRENT_TIMESTAMP' })
  createdAt: Date;

  @UpdateDateColumn({ default: () => 'CURRENT_TIMESTAMP' })
  updatedAt: Date;
}

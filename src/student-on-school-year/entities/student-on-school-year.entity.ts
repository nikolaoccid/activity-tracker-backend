import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

import { ProjectUser } from '../../project-user/entities/project-user.entity';
import { SchoolYear } from '../../school-year/entities/school-year.entity';
import { StudentOnActivity } from '../../student-on-activity/entities/student-on-activity.entity';
import { UserRequest } from '../../user-request/entities/user-request.entity';
import { Status } from '../domain/enrolment-status';
import { ProtectionType } from '../domain/protection-type';
import { SourceSystem } from '../domain/source-system';
@Entity()
@Index('IDX_student_on_school_year_school_year_id', ['schoolYearId'])
@Index('IDX_student_on_school_year_user_id', ['userId'])
@Index('UQ_student_on_school_year_user_school_year', ['userId', 'schoolYearId'], { unique: true })
export class StudentOnSchoolYear {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => ProjectUser, (projectUser) => projectUser.studentOnSchoolYear)
  user: ProjectUser;

  @Column()
  userId: number;

  @ManyToOne(() => SchoolYear, (schoolYear) => schoolYear.studentOnSchoolYear)
  schoolYear: SchoolYear;
  @Column()
  schoolYearId: number;

  @Column()
  status: Status;

  @Column({ default: SourceSystem.CZSS, enum: SourceSystem })
  sourceSystem: SourceSystem;

  @Column({ default: ProtectionType.PREPORUKA, enum: ProtectionType })
  protectionType: ProtectionType;

  @Column({ default: () => 'now()', type: 'timestamptz' })
  dateOfEnrollment: Date;

  @OneToMany(() => StudentOnActivity, (studentOnActivity) => studentOnActivity.studentOnSchoolYear)
  studentOnActivity: StudentOnActivity[];

  @OneToMany(() => UserRequest, (userRequest) => userRequest.studentOnSchoolYear)
  userRequests: UserRequest[];

  @CreateDateColumn({ default: () => 'CURRENT_TIMESTAMP' })
  createdAt: Date;

  @UpdateDateColumn({ default: () => 'CURRENT_TIMESTAMP' })
  updatedAt: Date;
}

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

import { ProjectAssociate } from '../../project-associate/entities/project-associate.entity';
import { SchoolYear } from '../../school-year/entities/school-year.entity';
import { StudentOnActivity } from '../../student-on-activity/entities/student-on-activity.entity';
import { ActivityStatus } from '../domain/activity-status';
@Entity()
@Check('CK_activity_price_non_negative', 'activity_price >= 0')
@Index('IDX_activity_school_year_id', ['schoolYearId'])
@Index('IDX_activity_project_associate_id', ['projectAssociateId'])
export class Activity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  activityName: string;

  @Column()
  activityPrice: number;

  @Column()
  activityStatus: ActivityStatus;

  @ManyToOne(() => ProjectAssociate, (projectAssociate) => projectAssociate.category)
  projectAssociate: ProjectAssociate;

  @Column()
  projectAssociateId: number;

  @OneToMany(() => StudentOnActivity, (studentOnActivity) => studentOnActivity.activity)
  studentOnActivity: StudentOnActivity[];

  @ManyToOne(() => SchoolYear, (schoolYear) => schoolYear.activity)
  schoolYear: SchoolYear;

  @Column()
  schoolYearId: number;

  @CreateDateColumn({ default: () => 'CURRENT_TIMESTAMP' })
  createdAt: Date;

  @UpdateDateColumn({ default: () => 'CURRENT_TIMESTAMP' })
  updatedAt: Date;
}

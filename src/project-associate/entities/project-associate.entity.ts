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

import { Activity } from '../../activity/entities/activity.entity';
import { Category } from '../../category/entities/category.entity';
import { AssociateStatus } from '../domain/associate-status';
@Entity()
@Index('IDX_project_associate_category_id', ['categoryId'])
export class ProjectAssociate {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ unique: true })
  clubName: string;

  @Column()
  email: string;

  @Column()
  mobilePhone: string;

  @Column()
  contactPerson: string;

  @Column()
  address: string;

  @Column()
  city: string;

  @Column()
  projectAssociateStatus: AssociateStatus;

  @ManyToOne(() => Category, (category) => category.projectAssociate)
  category: Category;
  @Column()
  categoryId: number;

  @OneToMany(() => Activity, (activity) => activity.projectAssociate)
  activity: Activity[];

  @CreateDateColumn({ default: () => 'CURRENT_TIMESTAMP' })
  createdAt: Date;

  @UpdateDateColumn({ default: () => 'CURRENT_TIMESTAMP' })
  updatedAt: Date;
}

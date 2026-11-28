import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { ActivityStatus } from '../activity/domain/activity-status';
import { Activity } from '../activity/entities/activity.entity';
import { Category } from '../category/entities/category.entity';
import { ProjectAssociate } from '../project-associate/entities/project-associate.entity';
import { ProjectUser } from '../project-user/entities/project-user.entity';
import { buildChildStatistics } from './domain/user-statistics';
import { ProjectAssociatesStatisticsResponse } from './dto/project-associate.dto';
import { ProjectUserStatisticsResponse } from './dto/project-user.dto';

/** Read-only reporting over the whole schema, so it reads the entities of the modules it reports on. */
@Injectable()
export class StatisticsService {
  constructor(
    @InjectRepository(Category)
    private readonly categories: Repository<Category>,
    @InjectRepository(ProjectAssociate)
    private readonly associates: Repository<ProjectAssociate>,
    @InjectRepository(Activity)
    private readonly activities: Repository<Activity>,
    @InjectRepository(ProjectUser)
    private readonly projectUsers: Repository<ProjectUser>,
  ) {}

  async getProjectAssociatesStatistics(
    schoolYearId: number,
  ): Promise<ProjectAssociatesStatisticsResponse[]> {
    const totalAssociates = await this.associates.count({
      where: { activity: { schoolYear: { id: schoolYearId } } },
    });

    const rows = await this.categories
      .createQueryBuilder('cat')
      .select('cat.categoryName', 'categoryname')
      .addSelect('COUNT(DISTINCT pa.id)', 'associates')
      .addSelect('COUNT(DISTINCT act.id)', 'activities')
      .addSelect(
        'COUNT(DISTINCT CASE WHEN act.activityPrice = 0 THEN act.id END)',
        'freeactivities',
      )
      .addSelect(
        'COUNT(DISTINCT CASE WHEN act.activityPrice > 0 THEN act.id END)',
        'paidactivities',
      )
      .addSelect('COUNT(DISTINCT CASE WHEN act.activityPrice = 0 THEN soa.id END)', 'freeattendees')
      .addSelect('COUNT(DISTINCT CASE WHEN act.activityPrice > 0 THEN soa.id END)', 'paidattendees')
      .addSelect('COUNT(DISTINCT soa.id)', 'totalattendees')
      .leftJoin('cat.projectAssociate', 'pa')
      .leftJoin('pa.activity', 'act', 'act.schoolYearId = :schoolYearId', {
        schoolYearId,
      })
      .leftJoin('act.studentOnActivity', 'soa')
      .groupBy('cat.id')
      .orderBy('totalattendees', 'DESC')
      .addOrderBy('activities', 'DESC')
      .addOrderBy('cat.id', 'ASC')
      .getRawMany();

    return rows.map((row) => {
      const usersAttendingFreeActivities = parseInt(row.freeattendees);
      const usersAttendingPaidActivities = parseInt(row.paidattendees);
      return {
        totalAssociates,
        totalAssociatesPerCategory: parseInt(row.associates),
        categoryName: row.categoryname,
        totalFreeActivities: parseInt(row.freeactivities),
        totalPaidActivities: parseInt(row.paidactivities),
        usersAttendingFreeActivities,
        usersAttendingPaidActivities,
        totalUsersPerCategory: usersAttendingFreeActivities + usersAttendingPaidActivities,
      };
    });
  }

  async getProjectUserStatistics(schoolYearId: number): Promise<ProjectUserStatisticsResponse> {
    const children = await this.projectUsers
      .createQueryBuilder('user')
      .leftJoinAndSelect('user.studentOnSchoolYear', 'studentOnSchoolYear')
      .leftJoinAndSelect('studentOnSchoolYear.studentOnActivity', 'studentOnActivity')
      .leftJoinAndSelect('studentOnActivity.activity', 'activity')
      .where('studentOnSchoolYear.schoolYearId = :schoolYearId', {
        schoolYearId,
      })
      .getMany();

    return {
      ...buildChildStatistics(children, new Date()),
      associatesActiveActivities: await this.activities.count({
        where: { activityStatus: ActivityStatus.Active },
      }),
      associatesTotalActivities: await this.activities.count(),
      associatesInactiveActivities: await this.activities.count({
        where: { activityStatus: ActivityStatus.Inactive },
      }),
    };
  }
}

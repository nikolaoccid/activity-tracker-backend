import { ProjectUserStatisticsResponse } from '../dto/project-user.dto';
import { ageGroupOf, ageOn } from './age';
import { enrolmentWorth } from './project-value';

export interface ActivityEnrolmentRecord {
  activityStatus: string;
  enrollmentDate: Date | null;
  unenrollmentDate: Date | null;
  actualActivityCost: number;
  activity: { activityPrice: number };
}

export interface SchoolYearEnrolmentRecord {
  status: string;
  sourceSystem: string;
  protectionType: string;
  studentOnActivity: ActivityEnrolmentRecord[];
}

export interface ChildRecord {
  gender: string;
  dateOfBirth: Date;
  studentOnSchoolYear: SchoolYearEnrolmentRecord[];
}

/** Part of the report that comes from the children; the associate counts are added by the caller. */
export type ChildStatistics = Omit<
  ProjectUserStatisticsResponse,
  'associatesTotalActivities' | 'associatesActiveActivities' | 'associatesInactiveActivities'
>;

function increment<T extends object>(counts: T, key: string) {
  const record = counts as Record<string, number>;
  record[key] = (record[key] || 0) + 1;
}

export function buildChildStatistics(children: ChildRecord[], today: Date): ChildStatistics {
  const statistics: ChildStatistics = {
    totalUsers: children.length,
    maleUsers: 0,
    femaleUsers: 0,
    activeUsers: 0,
    inactiveUsers: 0,
    pendingUsers: 0,
    ageGroups: { under6: 0, age7to12: 0, age13to18: 0, age19to24: 0 },
    sourceSystems: { czss: 0, obiteljskicentar: 0 },
    protectionTypes: { zmn: 0, preporuka: 0, udomiteljstvo: 0 },
    activeActivities: 0,
    inactiveActivities: 0,
    pendingActivities: 0,
    totalActivities: 0,
    estimatedProjectValue: 0,
    realProjectCosts: 0,
  };
  const userStatus: Record<string, 'activeUsers' | 'inactiveUsers' | 'pendingUsers'> = {
    active: 'activeUsers',
    inactive: 'inactiveUsers',
    pending: 'pendingUsers',
  };
  const activityStatus: Record<
    string,
    'activeActivities' | 'inactiveActivities' | 'pendingActivities'
  > = {
    active: 'activeActivities',
    inactive: 'inactiveActivities',
    pending: 'pendingActivities',
  };

  for (const child of children) {
    const group = ageGroupOf(ageOn(child.dateOfBirth, today));
    if (group) statistics.ageGroups[group]++;
    if (child.gender === 'male') statistics.maleUsers++;
    if (child.gender === 'female') statistics.femaleUsers++;

    for (const enrolment of child.studentOnSchoolYear) {
      increment(statistics.sourceSystems, enrolment.sourceSystem);
      increment(statistics.protectionTypes, enrolment.protectionType);
      const userCounter = userStatus[enrolment.status];
      if (userCounter) statistics[userCounter]++;

      for (const attendance of enrolment.studentOnActivity) {
        const activityCounter = activityStatus[attendance.activityStatus];
        if (activityCounter) statistics[activityCounter]++;
        statistics.totalActivities++;
        statistics.estimatedProjectValue += enrolmentWorth(
          attendance.activity.activityPrice,
          attendance.enrollmentDate,
          attendance.unenrollmentDate,
        );
        statistics.realProjectCosts += enrolmentWorth(
          attendance.actualActivityCost,
          attendance.enrollmentDate,
          attendance.unenrollmentDate,
        );
      }
    }
  }
  return statistics;
}

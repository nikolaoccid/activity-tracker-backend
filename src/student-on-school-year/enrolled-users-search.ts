import { FindOptionsOrder, FindOptionsWhere, ILike } from 'typeorm';

import { StudentOnSchoolYear } from './entities/student-on-school-year.entity';

/** The child's own fields, or the activities, clubs and categories the child attends. */
function matchingEnrolments(
  text: string,
  base: FindOptionsWhere<StudentOnSchoolYear>,
): FindOptionsWhere<StudentOnSchoolYear>[] {
  const like = ILike(`%${text}%`);
  const activity = (where: FindOptionsWhere<StudentOnSchoolYear>['studentOnActivity']) => ({
    ...base,
    studentOnActivity: where,
  });
  return [
    activity({ activity: { activityName: like } }),
    activity({ activity: { projectAssociate: { clubName: like } } }),
    activity({
      activity: { projectAssociate: { category: { categoryName: like } } },
    }),
    ...[
      'oib',
      'childName',
      'childSurname',
      'guardianName',
      'guardianSurname',
      'email',
      'mobilePhone',
      'school',
      'address',
      'city',
    ].map((field) => ({ ...base, user: { [field]: like } })),
  ];
}

/** The enrolments of one school year, optionally of one status and matching the search text. */
export function enrolledUsersWhere(
  schoolYearId: number,
  status: StudentOnSchoolYear['status'] | undefined,
  text: string | undefined,
): FindOptionsWhere<StudentOnSchoolYear> | FindOptionsWhere<StudentOnSchoolYear>[] {
  const base: FindOptionsWhere<StudentOnSchoolYear> = {
    schoolYearId,
    ...(status ? { status } : {}),
  };
  return text ? matchingEnrolments(text, base) : base;
}

export function enrolledUsersOrder(
  sortBy?: 'dateOfEnrollment',
): FindOptionsOrder<StudentOnSchoolYear> {
  return sortBy === 'dateOfEnrollment'
    ? { dateOfEnrollment: 'DESC' }
    : { user: { childSurname: 'ASC' } };
}

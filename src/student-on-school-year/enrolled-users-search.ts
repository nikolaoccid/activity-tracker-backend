import { FindOptionsWhere, ILike } from 'typeorm';

import { StudentOnSchoolYear } from './entities/student-on-school-year.entity';

/** The child's own fields, or the activities, clubs and categories the child attends. */
export function matchingEnrolments(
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

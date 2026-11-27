import { FindOptionsWhere, ILike } from 'typeorm';

import { StudentOnActivity } from './entities/student-on-activity.entity';

/**
 * Attendances of activities matching the text by activity name, club name or category name.
 * The activity and category matches are limited to the school year; the club match is not.
 */
export function matchingAttendances(
  schoolYearId: number,
  text: string,
): FindOptionsWhere<StudentOnActivity>[] {
  const like = ILike(`%${text}%`);
  const inYear = { studentOnSchoolYear: { schoolYear: { id: schoolYearId } } };
  return [
    { activity: { activityName: like }, ...inYear },
    { activity: { projectAssociate: { clubName: like } } },
    { activity: { projectAssociate: { category: { categoryName: like } } }, ...inYear },
  ];
}

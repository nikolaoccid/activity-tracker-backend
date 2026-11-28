export interface SchoolYearRef {
  schoolYearId: number;
}

/**
 * A child can only attend activities that run in the school year the child is
 * enrolled in. School years are unique per start year, so comparing ids is enough.
 */
export function isInSameSchoolYear(activity: SchoolYearRef, enrolment: SchoolYearRef) {
  return activity.schoolYearId === enrolment.schoolYearId;
}

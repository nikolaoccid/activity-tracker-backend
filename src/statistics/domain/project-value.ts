/** Price assumed for a free activity when estimating what the project delivers. */
export const FREE_ACTIVITY_VALUATION = 20;
/** Months assumed for an enrolment that has not ended (or has no start date). */
export const OPEN_ENDED_MONTHS = 10;

/**
 * Number of monthly payments between enrolment and unenrolment: whole months
 * plus one when the end day is past the start day.
 */
export function enrolledMonths(enrolledOn: Date | null, unenrolledOn: Date | null): number {
  if (!unenrolledOn || !enrolledOn) return OPEN_ENDED_MONTHS;
  const years = unenrolledOn.getFullYear() - enrolledOn.getFullYear();
  const months = unenrolledOn.getMonth() - enrolledOn.getMonth();
  const days = unenrolledOn.getDate() - enrolledOn.getDate();
  return years * 12 + months + (days > 0 ? 1 : 0);
}

/** Money (or estimated value) an enrolment represents over its whole duration. */
export function enrolmentWorth(
  monthlyPrice: number,
  enrolledOn: Date | null,
  unenrolledOn: Date | null,
): number {
  const valuation = monthlyPrice === 0 ? FREE_ACTIVITY_VALUATION : monthlyPrice;
  return valuation * enrolledMonths(enrolledOn, unenrolledOn);
}

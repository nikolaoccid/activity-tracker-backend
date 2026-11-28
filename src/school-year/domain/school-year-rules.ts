/** Records before this year were never entered into the system. */
export const EARLIEST_START_YEAR = 2010;

export interface SchoolYearSpan {
  startYear: number;
  endYear: number;
}

/** A school year runs from one calendar year into the next, e.g. 2024/2025. */
export function isValidSchoolYear({ startYear, endYear }: SchoolYearSpan) {
  return startYear + 1 === endYear && startYear >= EARLIEST_START_YEAR;
}

/**
 * Free-text filter used by the school year list: matches when the text is part
 * of the start or the end year. Non-numeric text matches nothing.
 */
export function matchesYearText({ startYear, endYear }: SchoolYearSpan, text: string) {
  const wanted = parseInt(text, 10);
  return (
    startYear.toString().includes(wanted.toString()) ||
    endYear.toString().includes(wanted.toString())
  );
}

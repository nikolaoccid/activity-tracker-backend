import {
  enrolledMonths,
  enrolmentWorth,
  FREE_ACTIVITY_VALUATION,
  OPEN_ENDED_MONTHS,
} from './project-value';

const date = (iso: string) => new Date(`${iso}T12:00:00Z`);

describe('enrolledMonths', () => {
  it('assumes a fixed length for enrolments that have not ended', () => {
    expect(enrolledMonths(date('2024-09-15'), null)).toBe(OPEN_ENDED_MONTHS);
  });

  it('assumes the same length when the start date is unknown', () => {
    expect(enrolledMonths(null, date('2025-01-10'))).toBe(OPEN_ENDED_MONTHS);
  });

  it('counts whole months between the dates', () => {
    expect(enrolledMonths(date('2024-09-15'), date('2024-12-15'))).toBe(3);
  });

  it('counts one more month when the end day is past the start day', () => {
    expect(enrolledMonths(date('2024-09-15'), date('2024-12-20'))).toBe(4);
  });

  it('counts across year boundaries', () => {
    expect(enrolledMonths(date('2024-11-10'), date('2025-02-10'))).toBe(3);
  });

  it('is zero for an enrolment that ends the day it starts', () => {
    expect(enrolledMonths(date('2024-09-15'), date('2024-09-15'))).toBe(0);
  });
});

describe('enrolmentWorth', () => {
  const start = date('2024-09-15');
  const end = date('2024-12-15');

  it('multiplies the monthly price by the months enrolled', () => {
    expect(enrolmentWorth(30, start, end)).toBe(90);
  });

  it('values a free activity at a fixed monthly amount', () => {
    expect(enrolmentWorth(0, start, end)).toBe(FREE_ACTIVITY_VALUATION * 3);
  });

  it('uses the open-ended length when there is no end date', () => {
    expect(enrolmentWorth(10, start, null)).toBe(10 * OPEN_ENDED_MONTHS);
  });
});

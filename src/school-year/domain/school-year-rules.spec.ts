import { EARLIEST_START_YEAR, isValidSchoolYear, matchesYearText } from './school-year-rules';

describe('isValidSchoolYear', () => {
  it('accepts a year that ends the year after it starts', () => {
    expect(isValidSchoolYear({ startYear: 2024, endYear: 2025 })).toBe(true);
  });

  it.each([
    [2024, 2024],
    [2024, 2026],
    [2025, 2024],
  ])('rejects %i/%i because the years are not consecutive', (startYear, endYear) => {
    expect(isValidSchoolYear({ startYear, endYear })).toBe(false);
  });

  it('rejects years before the system was in use', () => {
    expect(
      isValidSchoolYear({ startYear: EARLIEST_START_YEAR - 1, endYear: EARLIEST_START_YEAR }),
    ).toBe(false);
    expect(
      isValidSchoolYear({ startYear: EARLIEST_START_YEAR, endYear: EARLIEST_START_YEAR + 1 }),
    ).toBe(true);
  });
});

describe('matchesYearText', () => {
  const year = { startYear: 2024, endYear: 2025 };

  it('matches text that is part of either year', () => {
    expect(matchesYearText(year, '2024')).toBe(true);
    expect(matchesYearText(year, '2025')).toBe(true);
    expect(matchesYearText(year, '24')).toBe(true);
  });

  it('does not match other years', () => {
    expect(matchesYearText(year, '2026')).toBe(false);
  });

  it('matches nothing for text that is not a number', () => {
    expect(matchesYearText(year, 'abc')).toBe(false);
  });
});

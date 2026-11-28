import { isInSameSchoolYear } from './enrollment-rules';

describe('isInSameSchoolYear', () => {
  it('allows attending an activity of the enrolment’s school year', () => {
    expect(isInSameSchoolYear({ schoolYearId: 3 }, { schoolYearId: 3 })).toBe(true);
  });

  it('rejects an activity from another school year', () => {
    expect(isInSameSchoolYear({ schoolYearId: 2 }, { schoolYearId: 3 })).toBe(false);
  });
});

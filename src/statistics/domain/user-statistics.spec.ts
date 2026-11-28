import {
  ActivityEnrolmentRecord,
  buildChildStatistics,
  ChildRecord,
  SchoolYearEnrolmentRecord,
} from './user-statistics';

const today = new Date(2025, 5, 15);

const attendance = (overrides: Partial<ActivityEnrolmentRecord> = {}): ActivityEnrolmentRecord => ({
  activityStatus: 'active',
  enrollmentDate: new Date('2024-09-15T12:00:00Z'),
  unenrollmentDate: new Date('2024-12-15T12:00:00Z'),
  actualActivityCost: 10,
  activity: { activityPrice: 30 },
  ...overrides,
});

const enrolment = (
  overrides: Partial<SchoolYearEnrolmentRecord> = {},
): SchoolYearEnrolmentRecord => ({
  status: 'active',
  sourceSystem: 'czss',
  protectionType: 'preporuka',
  studentOnActivity: [],
  ...overrides,
});

const child = (overrides: Partial<ChildRecord> = {}): ChildRecord => ({
  gender: 'female',
  dateOfBirth: new Date(2015, 0, 1),
  studentOnSchoolYear: [enrolment()],
  ...overrides,
});

describe('buildChildStatistics', () => {
  it('reports zeros for no children', () => {
    const statistics = buildChildStatistics([], today);

    expect(statistics.totalUsers).toBe(0);
    expect(statistics.ageGroups).toEqual({ under6: 0, age7to12: 0, age13to18: 0, age19to24: 0 });
    expect(statistics.estimatedProjectValue).toBe(0);
  });

  it('counts children by gender and age group', () => {
    const statistics = buildChildStatistics(
      [
        child({ gender: 'female', dateOfBirth: new Date(2015, 0, 1) }),
        child({ gender: 'male', dateOfBirth: new Date(2010, 0, 1) }),
        child({ gender: 'male', dateOfBirth: new Date(2022, 0, 1) }),
      ],
      today,
    );

    expect(statistics).toMatchObject({
      totalUsers: 3,
      femaleUsers: 1,
      maleUsers: 2,
      ageGroups: { under6: 1, age7to12: 1, age13to18: 1, age19to24: 0 },
    });
  });

  it('counts enrolments by status, source system and protection type', () => {
    const statistics = buildChildStatistics(
      [
        child({
          studentOnSchoolYear: [
            enrolment({ status: 'active', sourceSystem: 'czss', protectionType: 'zmn' }),
            enrolment({
              status: 'pending',
              sourceSystem: 'obiteljskicentar',
              protectionType: 'udomiteljstvo',
            }),
            enrolment({ status: 'inactive' }),
          ],
        }),
      ],
      today,
    );

    expect(statistics).toMatchObject({
      activeUsers: 1,
      pendingUsers: 1,
      inactiveUsers: 1,
      sourceSystems: { czss: 2, obiteljskicentar: 1 },
      protectionTypes: { zmn: 1, preporuka: 1, udomiteljstvo: 1 },
    });
  });

  it('counts attendances by status and values them over the months attended', () => {
    const statistics = buildChildStatistics(
      [
        child({
          studentOnSchoolYear: [
            enrolment({
              studentOnActivity: [
                attendance({ activityStatus: 'active' }),
                attendance({ activityStatus: 'inactive', activity: { activityPrice: 0 } }),
                attendance({ activityStatus: 'pending', unenrollmentDate: null }),
              ],
            }),
          ],
        }),
      ],
      today,
    );

    expect(statistics).toMatchObject({
      activeActivities: 1,
      inactiveActivities: 1,
      pendingActivities: 1,
      totalActivities: 3,
      // 30 x 3 months + free (valued at 20) x 3 months + 30 x 10 open-ended months
      estimatedProjectValue: 90 + 60 + 300,
      // 10 x 3 + 10 x 3 + 10 x 10
      realProjectCosts: 30 + 30 + 100,
    });
  });

  it('ignores statuses it does not know instead of failing', () => {
    const statistics = buildChildStatistics(
      [child({ gender: 'other', studentOnSchoolYear: [enrolment({ status: 'archived' })] })],
      today,
    );

    expect(statistics).toMatchObject({ maleUsers: 0, femaleUsers: 0, activeUsers: 0 });
  });
});

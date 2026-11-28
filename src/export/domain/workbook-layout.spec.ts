import { SchoolYearEnrolmentExport } from './export-records';
import { buildRow, formatDate, HEADERS, worksheetName } from './workbook-layout';

const enrolment = (
  attendances: SchoolYearEnrolmentExport['studentOnActivity'] = [],
): SchoolYearEnrolmentExport => ({
  status: 'active',
  dateOfEnrollment: new Date('2024-09-01T00:00:00Z'),
  user: {
    guardianName: 'Sam',
    guardianSurname: 'Smith',
    email: 'sam@example.com',
    mobilePhone: '091 000 0001',
    childName: 'Emma',
    childSurname: 'Smith',
    dateOfBirth: new Date('2015-05-17T00:00:00Z'),
    oib: '00000000001',
    address: '1 Demo Street',
    city: 'Springfield',
    school: 'Demo School',
  },
  studentOnActivity: attendances,
});

const attendance = (
  overrides: Partial<SchoolYearEnrolmentExport['studentOnActivity'][number]> = {},
) => ({
  activityStatus: 'active',
  actualActivityCost: 25,
  enrollmentDate: new Date('2024-09-15T00:00:00Z'),
  unenrollmentDate: null,
  activity: {
    activityName: 'Swimming',
    activityPrice: 30,
    projectAssociate: { clubName: 'Demo Club' },
  },
  ...overrides,
});

describe('formatDate', () => {
  it('formats as dd.mm.yyyy in UTC', () => {
    expect(formatDate(new Date('2024-09-05T23:30:00Z'))).toBe('05.09.2024');
  });

  it.each([null, undefined, new Date('invalid')])('gives nothing for %s', (value) => {
    expect(formatDate(value)).toBeUndefined();
  });
});

describe('worksheetName', () => {
  it('names a sheet after the school year', () => {
    expect(worksheetName(2024)).toBe('2024 - 2025');
  });
});

describe('HEADERS', () => {
  it('has the child columns followed by four activity slots', () => {
    expect(HEADERS).toHaveLength(10 + 4 * 7);
    expect(HEADERS.slice(0, 2)).toEqual(['Ime skrbnika', 'Email']);
    expect(HEADERS[10]).toBe('Aktivnost');
  });
});

describe('buildRow', () => {
  it('starts with the child and the enrolment', () => {
    const row = buildRow(enrolment());

    expect(row).toEqual([
      'Sam Smith',
      'sam@example.com',
      '091 000 0001',
      'Emma Smith',
      '17.05.2015',
      '00000000001',
      '1 Demo Street, Springfield',
      'Demo School',
      new Date('2024-09-01T00:00:00Z'),
      'active',
    ]);
  });

  it('appends seven cells per attended activity', () => {
    const row = buildRow(enrolment([attendance(), attendance()]));

    expect(row).toHaveLength(10 + 2 * 7);
    expect(row.slice(10, 17)).toEqual([
      'Swimming',
      'Demo Club',
      '30 EUR',
      '25 EUR',
      '15.09.2024',
      undefined,
      'active',
    ]);
  });

  it('writes "Besplatno" for free activities and zero agreed cost', () => {
    const row = buildRow(
      enrolment([
        attendance({
          actualActivityCost: 0,
          activity: {
            activityName: 'Football',
            activityPrice: 0,
            projectAssociate: { clubName: 'FC' },
          },
        }),
      ]),
    );

    expect(row.slice(12, 14)).toEqual(['Besplatno', 'Besplatno']);
  });
});

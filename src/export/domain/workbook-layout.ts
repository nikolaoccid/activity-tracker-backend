import { SchoolYearEnrolmentExport } from './export-records';

/** Activities listed per child; further activities spill into unlabeled columns. */
const ACTIVITY_SLOTS = 4;

const CHILD_HEADERS = [
  'Ime skrbnika',
  'Email',
  'Mobitel',
  'Ime djeteta',
  'Datum rodenja',
  'OIB',
  'Adresa stanovanja',
  'Osnovna skola',
  'Datum upisa na skolsku godinu',
  'Status upisa na skolsku godinu',
];

const ACTIVITY_HEADERS = [
  'Aktivnost',
  'Klub',
  'Cijena',
  'Ugovorena cijena',
  'Datum upisa',
  'Datum ispisa',
  'Status aktivnosti',
];

export const HEADERS = [
  ...CHILD_HEADERS,
  ...Array.from({ length: ACTIVITY_SLOTS }, () => ACTIVITY_HEADERS).flat(),
];

export function worksheetName(startYear: number) {
  return `${startYear} - ${startYear + 1}`;
}

/** dd.mm.yyyy in UTC, or undefined when there is no valid date. */
export function formatDate(date: Date | null | undefined) {
  if (!(date instanceof Date) || isNaN(date.getTime())) return undefined;
  const day = String(date.getUTCDate()).padStart(2, '0');
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  return `${day}.${month}.${date.getUTCFullYear()}`;
}

function price(amount: number) {
  return amount !== 0 ? `${amount} EUR` : 'Besplatno';
}

/** One spreadsheet row per enrolment: the child first, then its activities. */
export function buildRow({ user, studentOnActivity, ...enrolment }: SchoolYearEnrolmentExport) {
  return [
    `${user.guardianName} ${user.guardianSurname}`,
    user.email,
    user.mobilePhone,
    `${user.childName} ${user.childSurname}`,
    formatDate(user.dateOfBirth),
    user.oib,
    `${user.address}, ${user.city}`,
    user.school,
    enrolment.dateOfEnrollment,
    enrolment.status,
    ...studentOnActivity.flatMap((attendance) => [
      attendance.activity.activityName,
      attendance.activity.projectAssociate.clubName,
      price(attendance.activity.activityPrice),
      price(attendance.actualActivityCost),
      formatDate(attendance.enrollmentDate),
      formatDate(attendance.unenrollmentDate),
      attendance.activityStatus,
    ]),
  ];
}

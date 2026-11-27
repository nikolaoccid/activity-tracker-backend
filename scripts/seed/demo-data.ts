/* Fictional English demo data. Every person, club, address, phone number and OIB is made up:
 * OIBs start with 0000 (not valid), e-mails are on example.com, phone numbers are in an unassigned range.
 * The structure follows the demo seed the public demo stack has used so far. */
import { SeededRandom } from './random';

const GIRLS = [
  'Emma',
  'Olivia',
  'Sophia',
  'Ava',
  'Mia',
  'Isabella',
  'Charlotte',
  'Amelia',
  'Harper',
  'Evelyn',
  'Abigail',
  'Emily',
  'Ella',
  'Scarlett',
  'Grace',
  'Chloe',
  'Lily',
  'Hannah',
  'Zoe',
  'Nora',
];
const BOYS = [
  'Liam',
  'Noah',
  'Oliver',
  'James',
  'Elijah',
  'William',
  'Henry',
  'Lucas',
  'Benjamin',
  'Theodore',
  'Jack',
  'Owen',
  'Leo',
  'Ethan',
  'Daniel',
  'Samuel',
  'Jacob',
  'Mason',
  'Logan',
  'Caleb',
];
const SURNAMES = [
  'Smith',
  'Johnson',
  'Williams',
  'Brown',
  'Jones',
  'Miller',
  'Davis',
  'Wilson',
  'Anderson',
  'Taylor',
  'Thomas',
  'Moore',
  'Martin',
  'Jackson',
  'Thompson',
  'White',
  'Harris',
  'Clark',
  'Lewis',
  'Walker',
  'Hall',
  'Allen',
  'Young',
  'King',
  'Wright',
  'Scott',
  'Green',
  'Baker',
  'Adams',
  'Nelson',
];
const CITIES = [
  'Springfield',
  'Riverside',
  'Lakewood',
  'Fairview',
  'Georgetown',
  'Greenville',
  'Franklin',
  'Madison',
  'Clinton',
  'Salem',
];
const CATEGORIES = [
  'Football',
  'Volleyball',
  'Dance',
  'Swimming',
  'English',
  'Piano',
  'Judo',
  'Homework help',
  'Library',
  'Gym',
  'Taekwondo',
  'Karate',
];
const ACTIVITY_SUFFIXES = ['beginners', 'juniors', 'group A', 'group B', 'summer course'];
const REQUEST_TITLES = [
  'Football boots',
  'Kit and shorts',
  'School supplies',
  'Training bag',
  'Gloves',
  'Judo gi',
  'Swim set',
  'Sheet music',
  'Dance props',
  'Ball',
];
const SCHOOL_YEARS = [
  { id: 1, startYear: 2024, endYear: 2025 },
  { id: 2, startYear: 2025, endYear: 2026 },
];
const CHILD_COUNT = 64;
const REQUEST_COUNT = 16;

const utc = (year: number, month: number, day: number) => new Date(Date.UTC(year, month - 1, day));

export interface DemoData {
  schoolYears: { id: number; startYear: number; endYear: number }[];
  categories: { id: number; categoryName: string }[];
  associates: Record<string, string | number>[];
  children: Record<string, string | number | Date>[];
  enrolments: Record<string, string | number | Date>[];
  activities: Record<string, string | number>[];
  attendances: Record<string, string | number | Date | null>[];
  requests: Record<string, string | number | Date>[];
}

export function generateDemoData(seed = 20261114): DemoData {
  const random = new SeededRandom(seed);
  const person = () => random.pick([...GIRLS, ...BOYS]);

  const categories = CATEGORIES.map((categoryName, index) => ({ id: index + 1, categoryName }));

  const associates = categories.map(({ id, categoryName }) => ({
    id,
    clubName: `Demo Club ${id} (${categoryName})`,
    email: `club${id}@example.com`,
    mobilePhone: `091 000 ${String(id).padStart(4, '0')}`,
    contactPerson: `${person()} ${random.pick(SURNAMES)}`,
    address: `${random.int(1, 40)} Demo Street`,
    city: random.pick(CITIES),
    projectAssociateStatus: 'active',
    categoryId: id,
  }));

  const children = Array.from({ length: CHILD_COUNT }, (_, index) => {
    const id = index + 1;
    const girl = random.next() < 0.5;
    const surname = random.pick(SURNAMES);
    return {
      id,
      oib: `0000${String(id).padStart(7, '0')}`,
      gender: girl ? 'female' : 'male',
      guardianName: random.pick(random.next() < 0.7 ? GIRLS : BOYS),
      guardianSurname: surname,
      childName: random.pick(girl ? GIRLS : BOYS),
      childSurname: surname,
      address: `${random.int(1, 90)} Demo Street`,
      city: random.pick(CITIES),
      school: `Demo Primary School ${random.int(1, 9)}`,
      mobilePhone: `092 000 ${String(id).padStart(4, '0')}`,
      email: `korisnik${id}@example.com`,
      dateOfBirth: utc(random.int(2007, 2018), random.int(1, 12), random.int(1, 28)),
    };
  });

  const enrolments: DemoData['enrolments'] = [];
  for (const child of children) {
    for (const year of SCHOOL_YEARS) {
      if (year.id === 2 && random.next() > 0.85) continue;
      enrolments.push({
        id: enrolments.length + 1,
        userId: child.id,
        schoolYearId: year.id,
        status: 'active',
        sourceSystem: random.weighted(['czss', 'obiteljskicentar'], [95, 5]),
        protectionType: random.pick(['preporuka', 'preporuka', 'udomiteljstvo', 'zmn']),
        dateOfEnrollment: utc(year.startYear, random.int(9, 10), random.int(1, 28)),
      });
    }
  }

  const activities: DemoData['activities'] = [];
  const activitiesByYear: Record<number, { id: number; price: number }[]> = { 1: [], 2: [] };
  for (const year of SCHOOL_YEARS) {
    for (const associate of associates) {
      for (const suffix of random.sample(ACTIVITY_SUFFIXES, random.pick([1, 2]))) {
        const id = activities.length + 1;
        const price = random.pick([0, 10, 15, 20, 25, 30, 40, 50, 60]);
        activities.push({
          id,
          activityName: `${CATEGORIES[(associate.categoryId as number) - 1]} ${suffix}`,
          activityPrice: price,
          activityStatus: 'active',
          projectAssociateId: associate.id,
          schoolYearId: year.id,
        });
        activitiesByYear[year.id].push({ id, price });
      }
    }
  }

  const attendances: DemoData['attendances'] = [];
  for (const enrolment of enrolments) {
    const year = SCHOOL_YEARS[(enrolment.schoolYearId as number) - 1];
    const pool = activitiesByYear[year.id];
    for (const activity of random.sample(pool, random.pick([1, 2, 2, 3]))) {
      const active = random.next() < 0.9;
      attendances.push({
        id: attendances.length + 1,
        activityStatus: active ? 'active' : 'inactive',
        studentOnSchoolYearId: enrolment.id as number,
        activityId: activity.id,
        enrollmentDate: utc(year.startYear, random.int(9, 10), random.int(1, 28)),
        unenrollmentDate: active
          ? null
          : utc(year.startYear + 1, random.int(1, 3), random.int(1, 28)),
        actualActivityCost: random.next() < 0.85 ? activity.price : 0,
      });
    }
  }

  const requests = Array.from({ length: REQUEST_COUNT }, (_, index) => {
    const attendance = random.pick(attendances);
    return {
      id: index + 1,
      userRequestStatus: random.pick(['approved', 'pending', 'pending']),
      userRequestCategory: random.pick(['sportsequipment', 'sportsequipment', 'other']),
      userRequestTitle: random.pick(REQUEST_TITLES),
      userRequestDescription: 'Needed to take part in the activity.',
      userRequestQuantity: 1,
      userRequestCostPerUnit: random.int(30, 200),
      userRequestStoreInfo: 'Demo Store, Springfield',
      requestDate: utc(2025, random.int(1, 12), random.int(1, 28)),
      studentOnSchoolYearId: attendance.studentOnSchoolYearId as number,
      studentOnActivityId: attendance.id as number,
    };
  });

  return {
    schoolYears: SCHOOL_YEARS,
    categories,
    associates,
    children,
    enrolments,
    activities,
    attendances,
    requests,
  };
}

/* Drives the main HTTP flows against a running API and returns a normalized transcript.
 * Used by scripts/smoke.sh, scripts/compare-with-original.sh and the golden-master e2e test.
 *
 *   ts-node scripts/flows.ts <baseUrl> <databaseUrl> [--check]
 *
 * The database URL is only used to promote the first user to admin (there is no API for that).
 * Run against an EMPTY database: ids in the transcript are deterministic serials.
 * With --check the exit code is non-zero when an expectation fails. */
import { hash } from 'bcrypt';
import { Client } from 'pg';

type Json = unknown;
export interface Entry {
  step: string;
  status: number;
  body: Json;
}

const TIMESTAMP_KEY = /(createdAt|updatedAt|requestDate|dateOfEnrollment)$/;

function normalize(value: Json): Json {
  if (Array.isArray(value)) return value.map(normalize);
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value as Record<string, Json>)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([key, inner]) => [
          key,
          TIMESTAMP_KEY.test(key) && typeof inner === 'string'
            ? '<ts>'
            : key === 'token'
              ? '<token>'
              : normalize(inner),
        ]),
    );
  }
  return value;
}

/** Error bodies changed deliberately (one fixed shape); everything else must stay byte-for-byte equal. */
export function foldErrorBodies(transcript: Entry[]): Entry[] {
  return transcript.map((entry) => (entry.status >= 400 ? { ...entry, body: '<error>' } : entry));
}

async function createAdmin(databaseUrl: string, email: string, password: string) {
  const client = new Client({ connectionString: databaseUrl });
  await client.connect();
  await client.query(
    `INSERT INTO "user" (email, password_hash, name, role) VALUES ($1, $2, 'Ada Admin', 'admin')`,
    [email, await hash(password, 4)],
  );
  await client.end();
}

export async function runFlows(
  baseUrl: string,
  databaseUrl: string,
): Promise<{ transcript: Entry[]; failures: string[] }> {
  const transcript: Entry[] = [];
  const failures: string[] = [];

  async function call(
    step: string,
    method: string,
    path: string,
    options: {
      body?: Json;
      token?: string;
      expect?: number;
      raw?: boolean;
    } = {},
  ) {
    const response = await fetch(baseUrl + path, {
      method,
      headers: {
        ...(options.body ? { 'Content-Type': 'application/json' } : {}),
        ...(options.token ? { Authorization: `Bearer ${options.token}` } : {}),
      },
      body: options.body ? JSON.stringify(options.body) : undefined,
    });
    let body: Json;
    if (options.raw) {
      const bytes = Buffer.from(await response.arrayBuffer());
      body = {
        contentType: response.headers.get('content-type'),
        zip: bytes.subarray(0, 2).toString(),
      };
    } else {
      const text = await response.text();
      try {
        body = text ? JSON.parse(text) : null;
      } catch {
        body = text;
      }
    }
    transcript.push({ step, status: response.status, body: normalize(body) });
    if (options.expect !== undefined && response.status !== options.expect) {
      failures.push(
        `${step}: expected ${options.expect}, got ${response.status} ${JSON.stringify(body)}`,
      );
    }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- response bodies are inspected loosely by the flow script
    return body as any;
  }

  const adminEmail = 'admin@example.com';
  const userEmail = 'standard@example.com';
  const password = 'correct horse battery';

  await call('anonymous request is rejected', 'GET', '/category/all', { expect: 401 });
  await createAdmin(databaseUrl, adminEmail, password);
  await call('login wrong password', 'POST', '/auth/login/jwt', {
    body: { email: adminEmail, password: 'wrong' },
    expect: 401,
  });
  await call('login unknown email', 'POST', '/auth/login/jwt', {
    body: { email: 'nobody@example.com', password },
    expect: 401,
  });
  await call('login invalid body', 'POST', '/auth/login/jwt', {
    body: { email: 'nope' },
    expect: 400,
  });
  const { token: t } = await call('login', 'POST', '/auth/login/jwt', {
    body: { email: adminEmail, password },
    expect: 201,
  });

  await call('me', 'GET', '/users/me', { token: t, expect: 200 });
  await call('register', 'POST', '/users', {
    token: t,
    body: { email: userEmail, password, name: 'Sam Standard' },
    expect: 201,
  });
  await call('register duplicate', 'POST', '/users', {
    token: t,
    body: { email: userEmail, password, name: 'Sam Standard' },
    expect: 409,
  });
  await call('register invalid', 'POST', '/users', {
    token: t,
    body: { email: 'nope', password, name: 'x' },
    expect: 400,
  });
  await call('list users', 'GET', '/users', { token: t, expect: 200 });
  const { token: standard } = await call('standard user logs in', 'POST', '/auth/login/jwt', {
    body: { email: userEmail, password },
    expect: 201,
  });
  await call('standard user is forbidden', 'GET', '/category/all', { token: standard });
  await call('standard user can read own profile', 'GET', '/users/me', {
    token: standard,
    expect: 200,
  });

  await call('category create', 'POST', '/category', {
    token: t,
    body: { categoryName: 'fOOTBALL' },
    expect: 201,
  });
  await call('category create 2', 'POST', '/category', {
    token: t,
    body: { categoryName: 'dance' },
    expect: 201,
  });
  await call('category duplicate', 'POST', '/category', {
    token: t,
    body: { categoryName: 'Dance' },
  });
  await call('category invalid', 'POST', '/category', {
    token: t,
    body: {},
    expect: 400,
  });
  await call('category list', 'GET', '/category?query=&page=1&limit=10', {
    token: t,
    expect: 200,
  });
  await call('category search', 'GET', '/category?query=foot&page=1&limit=10', {
    token: t,
    expect: 200,
  });
  await call('category all', 'GET', '/category/all', { token: t, expect: 200 });
  await call('category get', 'GET', '/category/1', { token: t, expect: 200 });
  await call('category update', 'PUT', '/category/2', {
    token: t,
    body: { categoryName: 'Swimming' },
    expect: 200,
  });

  await call('school year create', 'POST', '/school-year', {
    token: t,
    body: { startYear: 2024, endYear: 2025 },
    expect: 201,
  });
  await call('school year create 2', 'POST', '/school-year', {
    token: t,
    body: { startYear: 2025, endYear: 2026 },
    expect: 201,
  });
  await call('school year not sequent', 'POST', '/school-year', {
    token: t,
    body: { startYear: 2027, endYear: 2030 },
    expect: 400,
  });
  await call('school year too old', 'POST', '/school-year', {
    token: t,
    body: { startYear: 2000, endYear: 2001 },
    expect: 400,
  });
  await call('school year list', 'GET', '/school-year?query=&page=1&limit=10', {
    token: t,
    expect: 200,
  });
  await call('school year search', 'GET', '/school-year?query=2026&page=1&limit=10', {
    token: t,
    expect: 200,
  });
  await call('school year get', 'GET', '/school-year/1', {
    token: t,
    expect: 200,
  });
  await call('school year by start year', 'GET', '/school-year/startYear/2025', {
    token: t,
    expect: 200,
  });

  const associate = (name: string, categoryId: number) => ({
    clubName: name,
    email: `${name.toLowerCase().replace(/\W/g, '')}@example.com`,
    mobilePhone: '091 000 0001',
    contactPerson: 'Pat Coach',
    address: '1 Demo Street',
    city: 'Springfield',
    projectAssociateStatus: 'active',
    categoryId,
  });
  await call('associate create', 'POST', '/project-associate', {
    token: t,
    body: associate('Demo Club A', 1),
    expect: 201,
  });
  await call('associate create 2', 'POST', '/project-associate', {
    token: t,
    body: associate('Demo Club B', 2),
    expect: 201,
  });
  await call('associate invalid email', 'POST', '/project-associate', {
    token: t,
    body: { ...associate('Bad', 1), email: 'x' },
    expect: 400,
  });
  await call('associate list', 'GET', '/project-associate?query=&page=1&limit=10', {
    token: t,
    expect: 200,
  });
  await call('associate search', 'GET', '/project-associate?query=club b&page=1&limit=10', {
    token: t,
    expect: 200,
  });
  await call('associate get', 'GET', '/project-associate/1', {
    token: t,
    expect: 200,
  });
  await call('associate update', 'PUT', '/project-associate/2', {
    token: t,
    body: { id: 2, city: 'Riverside' },
    expect: 200,
  });

  const child = (n: number, gender: string) => ({
    oib: `0000000000${n}`.slice(-11),
    gender,
    guardianName: 'Sam',
    guardianSurname: `Guardian${n}`,
    childName: `Child${n}`,
    childSurname: `Surname${n}`,
    dateOfBirth: `201${n}-05-17T00:00:00.000Z`,
    address: `${n} Demo Street`,
    city: 'Springfield',
    school: 'Demo School',
    mobilePhone: `092 000 000${n}`,
    email: `parent${n}@example.com`,
  });
  await call('project user create', 'POST', '/project-user', {
    token: t,
    body: child(1, 'female'),
    expect: 201,
  });
  await call('project user create 2', 'POST', '/project-user', {
    token: t,
    body: child(2, 'male'),
    expect: 201,
  });
  await call('project user bad oib', 'POST', '/project-user', {
    token: t,
    body: { ...child(3, 'male'), oib: '123' },
    expect: 400,
  });
  await call('project user list', 'GET', '/project-user?query=&page=1&limit=10', {
    token: t,
    expect: 200,
  });
  await call('project user search', 'GET', '/project-user?query=child2&page=1&limit=10', {
    token: t,
    expect: 200,
  });
  await call('project user get', 'GET', '/project-user/1', {
    token: t,
    expect: 200,
  });
  await call('project user update', 'PUT', '/project-user/1', {
    token: t,
    body: { ...child(1, 'female'), id: 1, city: 'Lakewood' },
    expect: 200,
  });

  const activity = (name: string, price: number, associateId: number, schoolYearId: number) => ({
    activityName: name,
    activityPrice: price,
    activityStatus: 'active',
    projectAssociateId: associateId,
    schoolYearId,
  });
  await call('activity create', 'POST', '/activity', {
    token: t,
    body: activity('Football juniors', 0, 1, 1),
    expect: 201,
  });
  await call('activity create 2', 'POST', '/activity', {
    token: t,
    body: activity('Swimming beginners', 30, 2, 1),
    expect: 201,
  });
  await call('activity create other year', 'POST', '/activity', {
    token: t,
    body: activity('Football seniors', 20, 1, 2),
    expect: 201,
  });
  await call('activity list', 'GET', '/activity', { token: t, expect: 200 });
  await call('activity by year', 'GET', '/activity?schoolYearId=1', {
    token: t,
    expect: 200,
  });
  await call('activity by query', 'GET', '/activity?query=swim', {
    token: t,
    expect: 200,
  });
  await call('activity by status', 'GET', '/activity?activityStatus=active', {
    token: t,
    expect: 200,
  });
  await call('activity get', 'GET', '/activity/1', { token: t, expect: 200 });
  await call('activity update', 'PUT', '/activity/2', {
    token: t,
    body: { id: 2, activityPrice: 35 },
    expect: 200,
  });

  const enrolment = (userId: number, schoolYearId: number) => ({
    userId,
    schoolYearId,
    status: 'active',
    sourceSystem: 'czss',
    protectionType: 'preporuka',
  });
  await call('enrol in school year', 'POST', '/student-on-school-year', {
    token: t,
    body: enrolment(1, 1),
    expect: 201,
  });
  await call('enrol second', 'POST', '/student-on-school-year', {
    token: t,
    body: enrolment(2, 1),
    expect: 201,
  });
  await call('enrol duplicate', 'POST', '/student-on-school-year', {
    token: t,
    body: enrolment(1, 1),
    expect: 400,
  });
  await call('enrolments list', 'GET', '/student-on-school-year', {
    token: t,
    expect: 200,
  });
  await call(
    'enrolment by user and year',
    'GET',
    '/student-on-school-year?userId=1&schoolYearId=1',
    { token: t, expect: 200 },
  );
  await call(
    'users of school year',
    'GET',
    '/student-on-school-year/users/1?query=&page=1&limit=10',
    { token: t, expect: 200 },
  );
  await call(
    'users of school year filtered',
    'GET',
    '/student-on-school-year/users/1?query=child1&status=active&page=1&limit=10',
    { token: t, expect: 200 },
  );
  await call('enrolment get', 'GET', '/student-on-school-year/1', {
    token: t,
    expect: 200,
  });
  await call('enrolment update', 'PATCH', '/student-on-school-year/2', {
    token: t,
    body: { id: 2, status: 'pending' },
    expect: 200,
  });

  const attendance = (activityId: number, studentOnSchoolYearId: number) => ({
    activityId,
    studentOnSchoolYearId,
    activityStatus: 'active',
    actualActivityCost: 10,
    enrollmentDate: '2024-09-15T00:00:00.000Z',
  });
  await call('attend activity', 'POST', '/student-on-activity', {
    token: t,
    body: attendance(1, 1),
    expect: 201,
  });
  await call('attend second', 'POST', '/student-on-activity', {
    token: t,
    body: attendance(2, 1),
    expect: 201,
  });
  await call('attend third', 'POST', '/student-on-activity', {
    token: t,
    body: attendance(2, 2),
    expect: 201,
  });
  await call('attend activity of another year', 'POST', '/student-on-activity', {
    token: t,
    body: attendance(3, 1),
    expect: 400,
  });
  await call('attendance list', 'GET', '/student-on-activity', {
    token: t,
    expect: 200,
  });
  await call('attendance of enrolment', 'GET', '/student-on-activity?studentOnSchoolYearId=1', {
    token: t,
    expect: 200,
  });
  await call('attendance get', 'GET', '/student-on-activity/1', {
    token: t,
    expect: 200,
  });
  await call('attendance unenrol', 'PATCH', '/student-on-activity/3', {
    token: t,
    body: {
      id: 3,
      activityId: 2,
      studentOnSchoolYearId: 2,
      activityStatus: 'inactive',
      unenrollmentDate: '2025-02-10T00:00:00.000Z',
    },
    expect: 200,
  });
  await call(
    'available activities for enrolment',
    'GET',
    '/activity?schoolYearId=1&activityStatus=active&studentOnSchoolYearId=1',
    { token: t, expect: 200 },
  );

  const request = {
    userRequestStatus: 'pending',
    userRequestCategory: 'sportsequipment',
    userRequestTitle: 'Football boots',
    userRequestDescription: 'Needed for training',
    userRequestQuantity: 1,
    userRequestCostPerUnit: 45,
    userRequestStoreInfo: 'Demo Store, Springfield',
    studentOnSchoolYearId: 1,
    studentOnActivityId: 1,
  };
  await call('request create', 'POST', '/user-requests', {
    token: t,
    body: request,
    expect: 201,
  });
  await call('request invalid', 'POST', '/user-requests', {
    token: t,
    body: { ...request, userRequestStatus: 'bogus' },
    expect: 400,
  });
  await call('request approve', 'PUT', '/user-requests/1', {
    token: t,
    body: { id: 1, userRequestStatus: 'approved' },
    expect: 200,
  });
  await call('requests list', 'GET', '/user-requests', {
    token: t,
    expect: 200,
  });
  await call('requests of enrolment', 'GET', '/user-requests?studentOnSchoolYearId=1', {
    token: t,
    expect: 200,
  });
  await call('request get', 'GET', '/user-requests/1', {
    token: t,
    expect: 200,
  });

  await call('statistics associates', 'GET', '/Statistics/project-associates/1', {
    token: t,
    expect: 200,
  });
  await call('statistics users', 'GET', '/Statistics/project-users/1', {
    token: t,
    expect: 200,
  });
  await call('export', 'GET', '/export/project-users/', {
    token: t,
    expect: 200,
    raw: true,
  });

  await call('request delete', 'DELETE', '/user-requests/1', {
    token: t,
    expect: 200,
  });
  await call('attendance delete', 'DELETE', '/student-on-activity/3', {
    token: t,
    expect: 200,
  });
  await call('activity delete', 'DELETE', '/activity/3', {
    token: t,
    expect: 200,
  });
  await call('category delete in use', 'DELETE', '/category/1', { token: t });
  await call('school year update', 'PUT', '/school-year/2', {
    token: t,
    body: { startYear: 2025, endYear: 2026 },
    expect: 200,
  });
  await call('unknown route', 'GET', '/does-not-exist', { token: t });

  return { transcript, failures };
}

if (require.main === module) {
  const [baseUrl, databaseUrl] = process.argv.slice(2);
  runFlows(baseUrl, databaseUrl)
    .then(({ transcript, failures }) => {
      console.log(
        JSON.stringify(
          process.argv.includes('--fold') ? foldErrorBodies(transcript) : transcript,
          null,
          2,
        ),
      );
      failures.forEach((failure) => console.error(`FAIL ${failure}`));
      if (process.argv.includes('--check') && failures.length > 0) process.exit(1);
    })
    .catch((error) => {
      console.error(error);
      process.exit(1);
    });
}

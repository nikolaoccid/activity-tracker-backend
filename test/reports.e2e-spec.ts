import * as exceljs from 'exceljs';

import { Api, bootApi } from './support/api';
import { SchoolData } from './support/school-data';

function yearsAgo(years: number, extraMonths = 1) {
  const date = new Date();
  date.setFullYear(date.getFullYear() - years);
  date.setMonth(date.getMonth() - extraMonths);
  return date.toISOString();
}

describe('statistics and export', () => {
  let api: Api;
  let schoolYearId: number;

  beforeAll(async () => {
    api = await bootApi();
    const data = new SchoolData(api.admin);
    const football = await data.category('Football');
    const dance = await data.category('Dance');
    const schoolYear = await data.schoolYear(2024);
    schoolYearId = schoolYear.id;
    const clubA = await data.associate(football.id, 'Club A');
    const clubB = await data.associate(dance.id, 'Club B');
    const free = await data.activity(clubA.id, schoolYearId, {
      activityName: 'Free football',
      activityPrice: 0,
    });
    const paid = await data.activity(clubA.id, schoolYearId, {
      activityName: 'Paid football',
      activityPrice: 30,
    });
    const dancing = await data.activity(clubB.id, schoolYearId, {
      activityName: 'Dancing',
      activityPrice: 25,
      activityStatus: 'inactive',
    });

    const ana = await data.child(1, { gender: 'female', dateOfBirth: yearsAgo(10) });
    const ben = await data.child(2, { gender: 'male', dateOfBirth: yearsAgo(15) });
    const cleo = await data.child(3, { gender: 'female', dateOfBirth: yearsAgo(4) });
    const anaEnrolment = await data.enrolment(ana.id, schoolYearId, {
      status: 'active',
      sourceSystem: 'czss',
      protectionType: 'zmn',
    });
    const benEnrolment = await data.enrolment(ben.id, schoolYearId, {
      status: 'pending',
      sourceSystem: 'obiteljskicentar',
      protectionType: 'preporuka',
    });
    const cleoEnrolment = await data.enrolment(cleo.id, schoolYearId, {
      status: 'inactive',
      sourceSystem: 'czss',
      protectionType: 'udomiteljstvo',
    });

    await data.attendance(free.id, anaEnrolment.id, { actualActivityCost: 0 });
    await data.attendance(paid.id, anaEnrolment.id, { actualActivityCost: 30 });
    await data.attendance(paid.id, benEnrolment.id, {
      actualActivityCost: 30,
      activityStatus: 'pending',
    });
    await data.attendance(dancing.id, cleoEnrolment.id, {
      actualActivityCost: 25,
      activityStatus: 'inactive',
      enrollmentDate: '2024-09-15T00:00:00.000Z',
      unenrollmentDate: '2024-12-15T00:00:00.000Z',
    });
  });
  afterAll(() => api.close());

  describe('GET /Statistics/project-associates/:schoolYearId', () => {
    it('summarizes clubs, activities and attendees per category, busiest category first', async () => {
      const { body } = await api.admin
        .get(`/Statistics/project-associates/${schoolYearId}`)
        .expect(200);

      expect(body).toEqual([
        {
          categoryName: 'Football',
          totalAssociates: 2,
          totalAssociatesPerCategory: 1,
          totalFreeActivities: 1,
          totalPaidActivities: 1,
          usersAttendingFreeActivities: 1,
          usersAttendingPaidActivities: 2,
          totalUsersPerCategory: 3,
        },
        {
          categoryName: 'Dance',
          totalAssociates: 2,
          totalAssociatesPerCategory: 1,
          totalFreeActivities: 0,
          totalPaidActivities: 1,
          usersAttendingFreeActivities: 0,
          usersAttendingPaidActivities: 1,
          totalUsersPerCategory: 1,
        },
      ]);
    });

    it('still lists the categories for a school year without activities', async () => {
      const { body } = await api.admin.get('/Statistics/project-associates/9999').expect(200);

      expect(
        body.map((row: { totalUsersPerCategory: number }) => row.totalUsersPerCategory),
      ).toEqual([0, 0]);
    });
  });

  describe('GET /Statistics/project-users/:schoolYearId', () => {
    it('counts the children, their enrolments and attendances, and values the project', async () => {
      const { body } = await api.admin.get(`/Statistics/project-users/${schoolYearId}`).expect(200);

      expect(body).toEqual({
        totalUsers: 3,
        maleUsers: 1,
        femaleUsers: 2,
        activeUsers: 1,
        pendingUsers: 1,
        inactiveUsers: 1,
        ageGroups: { under6: 1, age7to12: 1, age13to18: 1, age19to24: 0 },
        sourceSystems: { czss: 2, obiteljskicentar: 1 },
        protectionTypes: { zmn: 1, preporuka: 1, udomiteljstvo: 1 },
        activeActivities: 2,
        pendingActivities: 1,
        inactiveActivities: 1,
        totalActivities: 4,
        // monthly price x 10 open-ended months; the free activity counts as 20; dancing ran 3 months
        estimatedProjectValue: 20 * 10 + 30 * 10 + 30 * 10 + 25 * 3,
        // what was actually agreed: free counts as 20 again
        realProjectCosts: 20 * 10 + 30 * 10 + 30 * 10 + 25 * 3,
        associatesTotalActivities: 3,
        associatesActiveActivities: 2,
        associatesInactiveActivities: 1,
      });
    });

    it('is all zeros for a school year with no children', async () => {
      const { body } = await api.admin.get('/Statistics/project-users/9999').expect(200);

      expect(body).toMatchObject({ totalUsers: 0, totalActivities: 0, estimatedProjectValue: 0 });
    });
  });

  describe('GET /export/project-users', () => {
    it('downloads a workbook with one sheet per school year and a row per enrolled child', async () => {
      const response = await api.admin
        .get('/export/project-users')
        .buffer(true)
        .parse((res, done) => {
          const chunks: Buffer[] = [];
          res.on('data', (chunk: Buffer) => chunks.push(chunk));
          res.on('end', () => done(null, Buffer.concat(chunks)));
        })
        .expect(200);

      expect(response.headers['content-type']).toBe(
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      );
      expect(response.headers['content-disposition']).toBe(
        'attachment; filename=project-users.xlsx',
      );

      const book = new exceljs.Workbook();
      await book.xlsx.load(response.body);
      expect(book.worksheets.map((sheet) => sheet.name)).toEqual(['2024 - 2025']);
      const sheet = book.worksheets[0];
      expect(sheet.rowCount).toBe(4);
      expect(sheet.getRow(1).getCell(1).value).toBe('Ime skrbnika');
      const children = [2, 3, 4].map((row) => String(sheet.getRow(row).getCell(4).value)).sort();
      expect(children).toEqual(['Child1 Surname1', 'Child2 Surname2', 'Child3 Surname3']);
    });

    it('is for admins only', async () => {
      const standard = await api.signInAs('standard-user');

      await standard.get('/export/project-users').expect(403);
    });
  });
});

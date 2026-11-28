import { Api, bootApi } from './support/api';
import { SchoolData } from './support/school-data';

describe('enrolment, attendance and purchase requests', () => {
  let api: Api;
  let data: SchoolData;
  let graph: Awaited<ReturnType<SchoolData['fullGraph']>>;

  beforeAll(async () => {
    api = await bootApi();
    data = new SchoolData(api.admin);
    graph = await data.fullGraph();
  });
  afterAll(() => api.close());

  describe('enrolling a child in a school year', () => {
    it('defaults the enrolment date to now', async () => {
      expect(Date.now() - new Date(graph.enrolment.dateOfEnrollment).getTime()).toBeLessThan(60_000);
    });

    it('refuses to enrol the same child twice in the same year', async () => {
      const { body } = await api.admin
        .post('/student-on-school-year')
        .send({
          userId: graph.child.id,
          schoolYearId: graph.schoolYear.id,
          status: 'active',
          sourceSystem: 'czss',
          protectionType: 'zmn',
        })
        .expect(400);

      expect(body.code).toBe('already_enrolled');
    });

    it('finds an enrolment by child and year, with the year and the child', async () => {
      const { body } = await api.admin
        .get(`/student-on-school-year?userId=${graph.child.id}&schoolYearId=${graph.schoolYear.id}`)
        .expect(200);

      expect(body).toMatchObject({
        id: graph.enrolment.id,
        schoolYear: { startYear: 2024 },
        user: { childName: 'Child1' },
      });
    });

    it('lists the children of a school year with their enrolment status, searchable and sortable', async () => {
      const second = await data.child(2);
      await data.enrolment(second.id, graph.schoolYear.id, { status: 'pending' });

      const all = await api.admin.get(`/student-on-school-year/users/${graph.schoolYear.id}?query=`).expect(200);
      expect(all.body.items.map((u: { childName: string }) => u.childName)).toEqual(['Child1', 'Child2']);
      expect(all.body.items[1].schoolYearStatus).toBe('pending');
      expect(all.body.meta).toMatchObject({ totalItems: 2 });

      const pending = await api.admin
        .get(`/student-on-school-year/users/${graph.schoolYear.id}?status=pending`)
        .expect(200);
      expect(pending.body.items).toHaveLength(1);

      const byActivity = await api.admin
        .get(`/student-on-school-year/users/${graph.schoolYear.id}?query=football`)
        .expect(200);
      expect(byActivity.body.items.map((u: { childName: string }) => u.childName)).toEqual(['Child1']);
    });

    it('rejects an unknown status filter', async () => {
      await api.admin.get(`/student-on-school-year/users/${graph.schoolYear.id}?status=weird`).expect(400);
    });

    it('answers 404 for an enrolment that does not exist', async () => {
      const { body } = await api.admin.get('/student-on-school-year/9999').expect(404);

      expect(body.code).toBe('school_year_enrolment_not_found');
    });
  });

  describe('attending activities', () => {
    it('refuses an activity from another school year', async () => {
      const otherYear = await data.schoolYear(2030);
      const otherActivity = await data.activity(graph.associate.id, otherYear.id, {
        activityName: 'Other year',
      });

      const { body } = await api.admin
        .post('/student-on-activity')
        .send({
          activityId: otherActivity.id,
          studentOnSchoolYearId: graph.enrolment.id,
          activityStatus: 'active',
          actualActivityCost: 0,
        })
        .expect(400);

      expect(body.code).toBe('school_year_mismatch');
    });

    it('answers 404 when the activity does not exist', async () => {
      const { body } = await api.admin
        .post('/student-on-activity')
        .send({
          activityId: 9999,
          studentOnSchoolYearId: graph.enrolment.id,
          activityStatus: 'active',
          actualActivityCost: 0,
        })
        .expect(404);

      expect(body.code).toBe('activity_not_found');
    });

    it('lists the attendances of an enrolment with activity and club', async () => {
      const { body } = await api.admin
        .get(`/student-on-activity?studentOnSchoolYearId=${graph.enrolment.id}`)
        .expect(200);

      expect(body).toHaveLength(1);
      expect(body[0]).toMatchObject({
        activityStatus: 'active',
        activity: { activityName: 'Football juniors', projectAssociate: { clubName: 'Demo Club' } },
        studentOnSchoolYear: { id: graph.enrolment.id },
      });
    });

    it('unenrols by setting an end date, and an update without one re-opens the attendance', async () => {
      const unenrolled = await api.admin
        .patch(`/student-on-activity/${graph.attendance.id}`)
        .send({ activityStatus: 'inactive', unenrollmentDate: '2025-02-10T00:00:00.000Z' })
        .expect(200);
      expect(unenrolled.body).toMatchObject({
        activityStatus: 'inactive',
        unenrollmentDate: '2025-02-10T00:00:00.000Z',
      });

      const reopened = await api.admin
        .patch(`/student-on-activity/${graph.attendance.id}`)
        .send({ activityStatus: 'active' })
        .expect(200);
      expect(reopened.body).toMatchObject({ activityStatus: 'active', unenrollmentDate: null });
    });

    it('offers only the activities the child does not attend yet', async () => {
      const second = await data.activity(graph.associate.id, graph.schoolYear.id, {
        activityName: 'Football seniors',
      });

      const { body } = await api.admin
        .get(
          `/activity?schoolYearId=${graph.schoolYear.id}&activityStatus=active&studentOnSchoolYearId=${graph.enrolment.id}`,
        )
        .expect(200);

      expect(body.map((a: { id: number }) => a.id)).toEqual([second.id]);
    });

    it('searches activities by name or club', async () => {
      const byName = await api.admin.get('/activity?query=juniors').expect(200);
      const byClub = await api.admin.get('/activity?query=demo club').expect(200);

      expect(byName.body.map((a: { activityName: string }) => a.activityName)).toEqual(['Football juniors']);
      expect(byClub.body.length).toBeGreaterThanOrEqual(2);
    });

    it('rejects a negative price and an unknown status', async () => {
      const { body } = await api.admin
        .post('/activity')
        .send({
          activityName: 'Bad',
          activityPrice: -1,
          activityStatus: 'weird',
          projectAssociateId: graph.associate.id,
          schoolYearId: graph.schoolYear.id,
        })
        .expect(400);

      expect(body.details).toEqual(
        expect.arrayContaining([
          'activityPrice must not be less than 0',
          expect.stringContaining('activityStatus must be one of'),
        ]),
      );
    });
  });

  /** The rule lives in the service, not in the schema: these tests are its only guard. */
  describe('attendance and enrolment must share a school year', () => {
    it('refuses an attendance that mixes two years, on create and on update', async () => {
      const otherYear = await data.schoolYear(2023);
      const otherActivity = await data.activity(graph.associate.id, otherYear.id);

      const created = await api.admin
        .post('/student-on-activity')
        .send({
          activityId: otherActivity.id,
          studentOnSchoolYearId: graph.enrolment.id,
          activityStatus: 'active',
          actualActivityCost: 10,
          enrollmentDate: '2024-09-15T00:00:00.000Z',
        })
        .expect(400);
      expect(created.body.code).toBe('school_year_mismatch');

      const updated = await api.admin
        .patch(`/student-on-activity/${graph.attendance.id}`)
        .send({ activityId: otherActivity.id })
        .expect(400);
      expect(updated.body.code).toBe('school_year_mismatch');
    });
  });

  describe('purchase requests', () => {
    const body = (graphIds: { studentOnSchoolYearId: number; studentOnActivityId: number }) => ({
      userRequestStatus: 'pending',
      userRequestCategory: 'sportsequipment',
      userRequestTitle: 'Football boots',
      userRequestDescription: 'Needed for training',
      userRequestQuantity: 1,
      userRequestCostPerUnit: 45,
      userRequestStoreInfo: 'Demo Store, Springfield',
      ...graphIds,
    });

    it('goes from pending to approved when an admin changes the status', async () => {
      const created = await api.admin
        .post('/user-requests')
        .send(
          body({
            studentOnSchoolYearId: graph.enrolment.id,
            studentOnActivityId: graph.attendance.id,
          }),
        )
        .expect(201);
      expect(created.body).toMatchObject({
        userRequestStatus: 'pending',
        userRequestCostPerUnit: 45,
      });

      const approved = await api.admin
        .put(`/user-requests/${created.body.id}`)
        .send({ userRequestStatus: 'approved' })
        .expect(200);

      expect(approved.body).toMatchObject({
        id: created.body.id,
        userRequestStatus: 'approved',
        userRequestTitle: 'Football boots',
      });
    });

    it('cannot be approved by a standard user', async () => {
      const standard = await api.signInAs('standard-user');

      await standard.put('/user-requests/1').send({ userRequestStatus: 'approved' }).expect(403);
    });

    it('filters by enrolment and by attendance', async () => {
      const other = await data.child(3);
      const otherEnrolment = await data.enrolment(other.id, graph.schoolYear.id);
      await api.admin.post('/user-requests').send(
        body({
          studentOnSchoolYearId: otherEnrolment.id,
          studentOnActivityId: graph.attendance.id,
        }),
      );

      const forEnrolment = await api.admin.get(`/user-requests?studentOnSchoolYearId=${otherEnrolment.id}`).expect(200);
      const forAttendance = await api.admin
        .get(`/user-requests?studentOnActivityId=${graph.attendance.id}`)
        .expect(200);

      expect(forEnrolment.body).toHaveLength(1);
      expect(forAttendance.body.length).toBeGreaterThanOrEqual(2);
    });

    it('validates status, category and amounts', async () => {
      const { body: error } = await api.admin
        .post('/user-requests')
        .send({
          ...body({ studentOnSchoolYearId: 1, studentOnActivityId: 1 }),
          userRequestStatus: 'bogus',
          userRequestCostPerUnit: -3,
        })
        .expect(400);

      expect(error.details).toEqual(
        expect.arrayContaining([
          expect.stringContaining('userRequestStatus must be one of'),
          'userRequestCostPerUnit must not be less than 0',
        ]),
      );
    });

    it('is deleted, returning the deleted request, and then is gone', async () => {
      const created = await api.admin
        .post('/user-requests')
        .send(
          body({
            studentOnSchoolYearId: graph.enrolment.id,
            studentOnActivityId: graph.attendance.id,
          }),
        )
        .expect(201);

      const deleted = await api.admin.delete(`/user-requests/${created.body.id}`).expect(200);
      expect(deleted.body.userRequestTitle).toBe('Football boots');
      await api.admin.get(`/user-requests/${created.body.id}`).expect(404);
      await api.admin.delete(`/user-requests/${created.body.id}`).expect(404);
    });
  });
});

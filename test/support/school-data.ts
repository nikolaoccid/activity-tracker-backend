import { Authed } from './api';

/** Builds the small graph most flows need: via the public API, so every rule on the way is exercised too. */
export class SchoolData {
  constructor(private readonly as: Authed) {}

  async category(categoryName = 'Football') {
    return (await this.as.post('/category').send({ categoryName }).expect(201)).body;
  }

  async schoolYear(startYear = 2024) {
    return (
      await this.as
        .post('/school-year')
        .send({ startYear, endYear: startYear + 1 })
        .expect(201)
    ).body;
  }

  async associate(categoryId: number, clubName = 'Demo Club') {
    return (
      await this.as
        .post('/project-associate')
        .send({
          clubName,
          email: 'club@example.com',
          mobilePhone: '091 000 0001',
          contactPerson: 'Pat Coach',
          address: '1 Demo Street',
          city: 'Springfield',
          projectAssociateStatus: 'active',
          categoryId,
        })
        .expect(201)
    ).body;
  }

  async activity(
    projectAssociateId: number,
    schoolYearId: number,
    overrides: Record<string, unknown> = {},
  ) {
    return (
      await this.as
        .post('/activity')
        .send({
          activityName: 'Football juniors',
          activityPrice: 30,
          activityStatus: 'active',
          projectAssociateId,
          schoolYearId,
          ...overrides,
        })
        .expect(201)
    ).body;
  }

  async child(n = 1, overrides: Record<string, unknown> = {}) {
    return (
      await this.as
        .post('/project-user')
        .send({
          oib: String(n).padStart(11, '0'),
          gender: n % 2 ? 'female' : 'male',
          guardianName: 'Sam',
          guardianSurname: `Guardian${n}`,
          childName: `Child${n}`,
          childSurname: `Surname${n}`,
          dateOfBirth: '2012-05-17T00:00:00.000Z',
          address: `${n} Demo Street`,
          city: 'Springfield',
          school: 'Demo School',
          mobilePhone: '092 000 0001',
          email: `parent${n}@example.com`,
          ...overrides,
        })
        .expect(201)
    ).body;
  }

  async enrolment(userId: number, schoolYearId: number, overrides: Record<string, unknown> = {}) {
    return (
      await this.as
        .post('/student-on-school-year')
        .send({
          userId,
          schoolYearId,
          status: 'active',
          sourceSystem: 'czss',
          protectionType: 'preporuka',
          ...overrides,
        })
        .expect(201)
    ).body;
  }

  async attendance(
    activityId: number,
    studentOnSchoolYearId: number,
    overrides: Record<string, unknown> = {},
  ) {
    return (
      await this.as
        .post('/student-on-activity')
        .send({
          activityId,
          studentOnSchoolYearId,
          activityStatus: 'active',
          actualActivityCost: 10,
          enrollmentDate: '2024-09-15T00:00:00.000Z',
          ...overrides,
        })
        .expect(201)
    ).body;
  }

  /** One year, one club, one activity, one enrolled child attending it. */
  async fullGraph() {
    const category = await this.category();
    const schoolYear = await this.schoolYear();
    const associate = await this.associate(category.id);
    const activity = await this.activity(associate.id, schoolYear.id);
    const child = await this.child();
    const enrolment = await this.enrolment(child.id, schoolYear.id);
    const attendance = await this.attendance(activity.id, enrolment.id);
    return { category, schoolYear, associate, activity, child, enrolment, attendance };
  }
}

import { Api, bootApi } from './support/api';
import { SchoolData } from './support/school-data';

describe('school years, categories and clubs', () => {
  let api: Api;
  let data: SchoolData;

  beforeAll(async () => {
    api = await bootApi();
    data = new SchoolData(api.admin);
  });
  afterAll(() => api.close());

  describe('school years', () => {
    it('creates, reads, updates and deletes a school year', async () => {
      const created = await data.schoolYear(2024);
      expect(created).toMatchObject({ startYear: 2024, endYear: 2025 });

      await api.admin.get(`/school-year/${created.id}`).expect(200);
      const lookup = await api.admin.get('/school-year/startYear/2024').expect(200);
      expect(lookup.body.id).toBe(created.id);

      const updated = await api.admin
        .put(`/school-year/${created.id}`)
        .send({ startYear: 2030, endYear: 2031 })
        .expect(200);
      expect(updated.body).toMatchObject({ id: created.id, startYear: 2030, endYear: 2031 });

      await api.admin.delete(`/school-year/${created.id}`).expect(200);
      await api.admin.get(`/school-year/${created.id}`).expect(404);
    });

    it.each([
      [{ startYear: 2024, endYear: 2026 }, 'not consecutive'],
      [{ startYear: 2005, endYear: 2006 }, 'before 2010'],
    ])('refuses %j (%s) with a domain error code', async (body) => {
      const response = await api.admin.post('/school-year').send(body).expect(400);

      expect(response.body).toMatchObject({ code: 'invalid_school_year' });
    });

    it('answers 404 with a code that names the missing thing', async () => {
      const { body } = await api.admin.get('/school-year/9999').expect(404);

      expect(body).toEqual({
        code: 'school_year_not_found',
        message: 'school year 9999 was not found',
        requestId: expect.any(String),
      });
    });

    it('answers an empty 200 when looking up a start year nobody has', async () => {
      const response = await api.admin.get('/school-year/startYear/1999').expect(200);

      expect(response.text).toBe('');
    });

    it('answers 409 for a start year that already exists', async () => {
      await data.schoolYear(2040);

      const { body } = await api.admin
        .post('/school-year')
        .send({ startYear: 2040, endYear: 2041 })
        .expect(409);

      expect(body.code).toBe('conflict');
    });

    it('rejects an id that is not a number with 400, not a database error', async () => {
      await api.admin.get('/school-year/abc').expect(400);
    });

    it('lists newest first in pages', async () => {
      const { body } = await api.admin.get('/school-year?page=1&limit=2').expect(200);

      expect(body.items.length).toBeLessThanOrEqual(2);
      const years = body.items.map((year: { startYear: number }) => year.startYear);
      expect(years).toEqual([...years].sort((a, b) => b - a));
      expect(body.meta).toMatchObject({ itemsPerPage: 2, currentPage: 1 });
    });

    it('refuses page sizes above the maximum', async () => {
      await api.admin.get('/school-year?limit=1000').expect(400);
    });
  });

  describe('categories', () => {
    it('stores names in sentence case, also when renaming', async () => {
      const created = await data.category('swIMMING');
      expect(created.categoryName).toBe('Swimming');

      const renamed = await api.admin
        .put(`/category/${created.id}`)
        .send({ categoryName: 'WATER POLO' })
        .expect(200);
      expect(renamed.body.categoryName).toBe('Water polo');
    });

    it('searches by name, case-insensitively, and orders results by name', async () => {
      await data.category('Chess');
      await data.category('Checkers');

      const { body } = await api.admin.get('/category?query=CHE').expect(200);

      expect(body.items.map((c: { categoryName: string }) => c.categoryName)).toEqual([
        'Checkers',
        'Chess',
      ]);
      expect(body.meta.totalItems).toBe(2);
    });

    it('lists without a query parameter too', async () => {
      const { body } = await api.admin.get('/category').expect(200);

      expect(body.items.length).toBeGreaterThan(0);
    });

    it('answers 409 for a category that is still in use', async () => {
      const category = await data.category('Judo');
      await data.associate(category.id, 'Judo Club');

      const { body } = await api.admin.delete(`/category/${category.id}`).expect(409);

      expect(body.code).toBe('conflict');
    });

    it('rejects an empty name', async () => {
      await api.admin.post('/category').send({ categoryName: '' }).expect(400);
    });

    it('returns the whole list by default and pages on request', async () => {
      const all = await api.admin.get('/category/all').expect(200);
      expect(all.headers['x-next-cursor']).toBeUndefined();

      const page = await api.admin.get('/category/all?limit=2').expect(200);
      expect(page.body).toHaveLength(2);
      expect(page.headers['x-next-cursor']).toBe(String(page.body[1].id));
    });

    it('refuses a keyset limit above the maximum', async () => {
      await api.admin.get('/category/all?limit=100000').expect(400);
    });
  });

  describe('clubs (project associates)', () => {
    it('creates a club under a category and reads it back with its category and activities', async () => {
      const category = await data.category('Karate');
      const associate = await data.associate(category.id, 'Karate Club');

      const { body } = await api.admin.get(`/project-associate/${associate.id}`).expect(200);

      expect(body).toMatchObject({
        clubName: 'Karate Club',
        category: { categoryName: 'Karate' },
        activity: [],
      });
    });

    it('finds clubs by category name', async () => {
      const category = await data.category('Taekwondo');
      await data.associate(category.id, 'Dragon Club');

      const { body } = await api.admin.get('/project-associate?query=taekwon').expect(200);

      expect(body.items.map((a: { clubName: string }) => a.clubName)).toContain('Dragon Club');
    });

    it('validates the contact e-mail and status', async () => {
      const category = await data.category('Piano');
      const { body } = await api.admin
        .post('/project-associate')
        .send({
          clubName: 'X',
          email: 'nope',
          mobilePhone: '1',
          contactPerson: 'x',
          address: 'x',
          city: 'x',
          projectAssociateStatus: 'weird',
          categoryId: category.id,
        })
        .expect(400);

      expect(body.details).toEqual(
        expect.arrayContaining([
          'email must be an email',
          expect.stringContaining('projectAssociateStatus must be one of'),
        ]),
      );
    });

    it('answers 404 when updating a club that does not exist', async () => {
      const { body } = await api.admin
        .put('/project-associate/9999')
        .send({ city: 'Nowhere' })
        .expect(404);

      expect(body.code).toBe('project_associate_not_found');
    });
  });

  describe('mass assignment', () => {
    it('ignores an id in an update body: the path decides which row changes', async () => {
      const category = await data.category('Dance');
      const associate = await data.associate(category.id, 'Dance Club');
      const schoolYear = await data.schoolYear(2050);
      const activity = await data.activity(associate.id, schoolYear.id);

      const { body } = await api.admin
        .put(`/activity/${activity.id}`)
        .send({ id: 99999, activityPrice: 55 })
        .expect(200);

      expect(body).toMatchObject({ id: activity.id, activityPrice: 55 });
      const rows = await api.sql(`SELECT id FROM activity WHERE id = 99999`);
      expect(rows).toEqual([]);
    });

    it('rejects properties that are not part of the contract', async () => {
      const { body } = await api.admin
        .post('/category')
        .send({ categoryName: 'Hack', id: 1, createdAt: '2000-01-01' })
        .expect(400);

      expect(body.details).toEqual([
        'property id should not exist',
        'property createdAt should not exist',
      ]);
    });
  });
});

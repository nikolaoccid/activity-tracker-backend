import { readFileSync } from 'fs';
import { join } from 'path';
import { DataSource } from 'typeorm';

import { createEmptyDatabase, openDataSource } from './support/databases';

const OLD_SCHEMA = readFileSync(join(__dirname, 'fixtures', 'old-schema.sql'), 'utf8');

const APP_TABLES = [
  'activity',
  'category',
  'project_associate',
  'project_user',
  'school_year',
  'student_on_activity',
  'student_on_school_year',
  'user',
  'user_request',
];

async function tables(dataSource: DataSource): Promise<string[]> {
  const rows = await dataSource.query(
    `SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' ORDER BY table_name`,
  );
  return rows.map((row: { table_name: string }) => row.table_name);
}

async function columns(dataSource: DataSource) {
  return dataSource.query(
    `
    SELECT table_name, column_name, data_type, is_nullable,
           CASE WHEN column_name = 'date_of_enrollment' THEN NULL ELSE column_default END AS column_default
    FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = ANY($1)
    ORDER BY table_name, column_name`,
    [APP_TABLES],
  );
}

async function indexNames(dataSource: DataSource): Promise<string[]> {
  const rows = await dataSource.query(
    `SELECT indexname FROM pg_indexes WHERE schemaname = 'public' AND tablename = ANY($1) ORDER BY indexname`,
    [APP_TABLES],
  );
  return rows.map((row: { indexname: string }) => row.indexname);
}

describe('migrations', () => {
  const opened: DataSource[] = [];
  const open = async (database: string) => {
    const dataSource = await openDataSource(database);
    opened.push(dataSource);
    return dataSource;
  };
  afterAll(() => Promise.all(opened.map((dataSource) => dataSource.destroy())));

  async function emptyDatabase() {
    return open(await createEmptyDatabase('mig_empty'));
  }

  async function databaseFromOldVersion(seed = '') {
    const dataSource = await open(await createEmptyDatabase('mig_old'));
    await dataSource.query(OLD_SCHEMA);
    await dataSource.query(`
      INSERT INTO "user" (email, password_hash, name, role) VALUES ('admin@example.com', 'hash', 'Ada', 'admin');
      INSERT INTO school_year (start_year, end_year) VALUES (2024, 2025);
      INSERT INTO project_user (oib, guardian_name, guardian_surname, child_name, child_surname, date_of_birth, address, city, school, mobile_phone, email)
        VALUES ('00000000001', 'Sam', 'Smith', 'Emma', 'Smith', '2015-05-17T00:00:00Z', '1 Demo Street', 'Springfield', 'Demo School', '091 000 0001', 'sam@example.com');
      INSERT INTO student_on_school_year (user_id, school_year_id, status) VALUES (1, 1, 'active');
      ${seed}
    `);
    return dataSource;
  }

  describe('on an empty database', () => {
    it('creates the whole schema and records both migrations', async () => {
      const dataSource = await emptyDatabase();

      await dataSource.runMigrations();

      expect(await tables(dataSource)).toEqual([...APP_TABLES, 'migrations'].sort());
      const recorded = await dataSource.query(`SELECT name FROM migrations ORDER BY id`);
      expect(recorded.map((row: { name: string }) => row.name)).toEqual([
        'Baseline1700000000000',
        'IndexesAndChecks1700000000001',
      ]);
    });

    it('leaves nothing for the entities to change: the schema matches the entity metadata', async () => {
      const dataSource = await emptyDatabase();
      await dataSource.runMigrations();

      const pending = await dataSource.driver.createSchemaBuilder().log();

      expect(pending.upQueries.map((query) => query.query)).toEqual([]);
    });

    it('does nothing when run again', async () => {
      const dataSource = await emptyDatabase();
      await dataSource.runMigrations();

      expect(await dataSource.runMigrations()).toEqual([]);
      expect(await dataSource.showMigrations()).toBe(false);
    });

    it('adds the indexes, the unique enrolment and the money checks', async () => {
      const dataSource = await emptyDatabase();
      await dataSource.runMigrations();

      expect(await indexNames(dataSource)).toEqual(
        expect.arrayContaining([
          'IDX_activity_school_year_id',
          'IDX_student_on_activity_activity_id',
          'UQ_student_on_school_year_user_school_year',
        ]),
      );
      await dataSource.query(`INSERT INTO school_year (start_year, end_year) VALUES (2024, 2025)`);
      await expect(
        dataSource.query(
          `INSERT INTO category (category_name) VALUES ('Dance');
           INSERT INTO project_associate (club_name, email, mobile_phone, contact_person, address, city, project_associate_status, category_id)
             VALUES ('Club', 'c@example.com', '1', 'x', 'x', 'x', 'active', 1);
           INSERT INTO activity (activity_name, activity_price, activity_status, project_associate_id, school_year_id)
             VALUES ('Negative', -5, 'active', 1, 1)`,
        ),
      ).rejects.toThrow(/CK_activity_price_non_negative/);
    });
  });

  describe('on a database restored from the old version', () => {
    it('adopts the existing tables without touching their data', async () => {
      const dataSource = await databaseFromOldVersion();

      await dataSource.runMigrations();

      const [{ count }] = await dataSource.query(
        `SELECT count(*)::int AS count FROM student_on_school_year`,
      );
      expect(count).toBe(1);
      const [admin] = await dataSource.query(`SELECT email, role FROM "user"`);
      expect(admin).toEqual({ email: 'admin@example.com', role: 'admin' });
      expect(await dataSource.query(`SELECT name FROM migrations ORDER BY id`)).toHaveLength(2);
    });

    it('ends up with exactly the same columns as a database created from scratch', async () => {
      const fresh = await emptyDatabase();
      await fresh.runMigrations();
      const restored = await databaseFromOldVersion();
      await restored.runMigrations();

      expect(await columns(restored)).toEqual(await columns(fresh));
      expect(await indexNames(restored)).toEqual(await indexNames(fresh));
    });

    it('matches the entity metadata afterwards as well', async () => {
      const dataSource = await databaseFromOldVersion();
      await dataSource.runMigrations();

      const pending = await dataSource.driver.createSchemaBuilder().log();

      expect(pending.upQueries.map((query) => query.query)).toEqual([]);
    });

    it('gives new enrolments the insert time as default date, not a fixed one', async () => {
      const dataSource = await databaseFromOldVersion();
      await dataSource.runMigrations();

      await dataSource.query(`INSERT INTO school_year (start_year, end_year) VALUES (2025, 2026)`);
      const [{ date_of_enrollment: enrolledOn }] = await dataSource.query(
        `INSERT INTO student_on_school_year (user_id, school_year_id, status) VALUES (1, 2, 'active') RETURNING date_of_enrollment`,
      );

      expect(Date.now() - new Date(enrolledOn).getTime()).toBeLessThan(60_000);
    });

    it('skips the unique enrolment index when old data already has duplicates, and still migrates', async () => {
      const dataSource = await databaseFromOldVersion(
        `INSERT INTO student_on_school_year (user_id, school_year_id, status) VALUES (1, 1, 'pending');`,
      );

      await dataSource.runMigrations();

      const indexes = await indexNames(dataSource);
      expect(indexes).not.toContain('UQ_student_on_school_year_user_school_year');
      expect(indexes).toContain('IDX_activity_school_year_id');
    });

    it('can be re-run on a database that was already migrated', async () => {
      const dataSource = await databaseFromOldVersion();
      await dataSource.runMigrations();

      expect(await dataSource.runMigrations()).toEqual([]);
    });
  });
});

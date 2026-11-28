import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Additive hardening on top of the baseline; nothing is dropped or rewritten.
 * - indexes on every foreign key column (Postgres does not create them) and on the lookups the lists use
 * - one enrolment per child and school year, enforced by a unique index (only added when existing data allows it)
 * - non-negative money, enforced for new and changed rows (NOT VALID leaves old rows alone)
 * - enrolment date defaults to the insert time instead of the time the server started
 */
export class IndexesAndChecks1700000000001 implements MigrationInterface {
  name = 'IndexesAndChecks1700000000001';

  public async up(queryRunner: QueryRunner): Promise<void> {
    for (const [name, table, columns] of INDEXES) {
      await queryRunner.query(`CREATE INDEX IF NOT EXISTS "${name}" ON "${table}" (${columns})`);
    }

    await queryRunner.query(`
      DO $$ BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM student_on_school_year GROUP BY user_id, school_year_id HAVING count(*) > 1
        ) THEN
          CREATE UNIQUE INDEX IF NOT EXISTS "UQ_student_on_school_year_user_school_year"
            ON "student_on_school_year" ("user_id", "school_year_id");
        END IF;
      END $$
    `);

    for (const [table, constraint, expression] of CHECKS) {
      await queryRunner.query(`
        DO $$ BEGIN
          IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = '${constraint}') THEN
            ALTER TABLE "${table}" ADD CONSTRAINT "${constraint}" CHECK (${expression}) NOT VALID;
          END IF;
        END $$
      `);
    }

    await queryRunner.query(
      `ALTER TABLE "student_on_school_year" ALTER COLUMN "date_of_enrollment" SET DEFAULT now()`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    for (const [table, constraint] of CHECKS) {
      await queryRunner.query(`ALTER TABLE "${table}" DROP CONSTRAINT IF EXISTS "${constraint}"`);
    }
    await queryRunner.query(`DROP INDEX IF EXISTS "UQ_student_on_school_year_user_school_year"`);
    for (const [name] of INDEXES) {
      await queryRunner.query(`DROP INDEX IF EXISTS "${name}"`);
    }
  }
}

const INDEXES: Array<[name: string, table: string, columns: string]> = [
  ['IDX_project_associate_category_id', 'project_associate', '"category_id"'],
  ['IDX_activity_school_year_id', 'activity', '"school_year_id"'],
  ['IDX_activity_project_associate_id', 'activity', '"project_associate_id"'],
  ['IDX_student_on_school_year_school_year_id', 'student_on_school_year', '"school_year_id"'],
  ['IDX_student_on_school_year_user_id', 'student_on_school_year', '"user_id"'],
  ['IDX_student_on_activity_activity_id', 'student_on_activity', '"activity_id"'],
  ['IDX_student_on_activity_enrolment_id', 'student_on_activity', '"student_on_school_year_id"'],
  ['IDX_user_request_enrolment_id', 'user_request', '"student_on_school_year_id"'],
  ['IDX_user_request_attendance_id', 'user_request', '"student_on_activity_id"'],
];

const CHECKS: Array<[table: string, constraint: string, expression: string]> = [
  ['activity', 'CK_activity_price_non_negative', 'activity_price >= 0'],
  ['student_on_activity', 'CK_student_on_activity_cost_non_negative', 'actual_activity_cost >= 0'],
  ['user_request', 'CK_user_request_cost_non_negative', 'user_request_cost_per_unit >= 0'],
];

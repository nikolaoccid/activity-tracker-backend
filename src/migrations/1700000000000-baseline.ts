import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Baseline of the schema the application ran on before migrations existed
 * (TypeORM `synchronize`). Every statement is idempotent: on an empty database it
 * creates the schema, on a database that already holds these tables (a restored
 * dump, no `migrations` row yet) it changes nothing and the migration is recorded.
 */
export class Baseline1700000000000 implements MigrationInterface {
  name = 'Baseline1700000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "user" (
        "id" SERIAL NOT NULL,
        "email" character varying NOT NULL,
        "password_hash" character varying NOT NULL,
        "name" character varying NOT NULL DEFAULT 'User',
        "role" character varying NOT NULL DEFAULT 'standard-user',
        "created_at" TIMESTAMP NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "UQ_e12875dfb3b1d92d7d7c5377e22" UNIQUE ("email"),
        CONSTRAINT "PK_cace4a159ff9f2512dd42373760" PRIMARY KEY ("id")
      )
    `);
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "category" (
        "id" SERIAL NOT NULL,
        "category_name" character varying NOT NULL,
        "created_at" TIMESTAMP NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "UQ_9359e3b1d5e90d7a0fbe3b28077" UNIQUE ("category_name"),
        CONSTRAINT "PK_9c4e4a89e3674fc9f382d733f03" PRIMARY KEY ("id")
      )
    `);
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "project_associate" (
        "id" SERIAL NOT NULL,
        "club_name" character varying NOT NULL,
        "email" character varying NOT NULL,
        "mobile_phone" character varying NOT NULL,
        "contact_person" character varying NOT NULL,
        "address" character varying NOT NULL,
        "city" character varying NOT NULL,
        "project_associate_status" character varying NOT NULL,
        "category_id" integer NOT NULL,
        "created_at" TIMESTAMP NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "UQ_8841f63c8c97cb00d47f6c2954d" UNIQUE ("club_name"),
        CONSTRAINT "PK_9f34ace13a871f8ba820ea792f2" PRIMARY KEY ("id")
      )
    `);
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "project_user" (
        "id" SERIAL NOT NULL,
        "oib" character varying NOT NULL,
        "gender" character varying NOT NULL DEFAULT 'male',
        "guardian_name" character varying NOT NULL,
        "guardian_surname" character varying NOT NULL,
        "child_name" character varying NOT NULL,
        "child_surname" character varying NOT NULL,
        "date_of_birth" TIMESTAMP WITH TIME ZONE NOT NULL,
        "address" character varying NOT NULL,
        "city" character varying NOT NULL,
        "school" character varying NOT NULL,
        "mobile_phone" character varying NOT NULL,
        "email" character varying NOT NULL,
        "created_at" TIMESTAMP NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "UQ_1264690775315c0db17db2000c9" UNIQUE ("oib"),
        CONSTRAINT "PK_1cf56b10b23971cfd07e4fc6126" PRIMARY KEY ("id")
      )
    `);
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "student_on_school_year" (
        "id" SERIAL NOT NULL,
        "user_id" integer NOT NULL,
        "school_year_id" integer NOT NULL,
        "status" character varying NOT NULL,
        "source_system" character varying NOT NULL DEFAULT 'czss',
        "protection_type" character varying NOT NULL DEFAULT 'preporuka',
        "date_of_enrollment" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "created_at" TIMESTAMP NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_4d5856096b3f6a20b0d05885f99" PRIMARY KEY ("id")
      )
    `);
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "school_year" (
        "id" SERIAL NOT NULL,
        "start_year" integer NOT NULL,
        "end_year" integer NOT NULL,
        "created_at" TIMESTAMP NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "UQ_eb8a239c0225c8f5bcd11b753b3" UNIQUE ("start_year"),
        CONSTRAINT "UQ_42bcb9a004660bcdaec31b1af31" UNIQUE ("end_year"),
        CONSTRAINT "PK_77783460dce6d4d0ded59c4f246" PRIMARY KEY ("id")
      )
    `);
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "activity" (
        "id" SERIAL NOT NULL,
        "activity_name" character varying NOT NULL,
        "activity_price" integer NOT NULL,
        "activity_status" character varying NOT NULL,
        "project_associate_id" integer NOT NULL,
        "school_year_id" integer NOT NULL,
        "created_at" TIMESTAMP NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_24625a1d6b1b089c8ae206fe467" PRIMARY KEY ("id")
      )
    `);
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "student_on_activity" (
        "id" SERIAL NOT NULL,
        "activity_status" character varying NOT NULL,
        "student_on_school_year_id" integer NOT NULL,
        "enrollment_date" TIMESTAMP WITH TIME ZONE,
        "unenrollment_date" TIMESTAMP WITH TIME ZONE,
        "activity_id" integer NOT NULL,
        "actual_activity_cost" integer NOT NULL DEFAULT '0',
        "created_at" TIMESTAMP NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_83f3810a516fee3d9ddfb7b61ef" PRIMARY KEY ("id")
      )
    `);
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "user_request" (
        "id" SERIAL NOT NULL,
        "user_request_status" character varying NOT NULL,
        "user_request_category" character varying NOT NULL,
        "user_request_title" character varying NOT NULL,
        "user_request_description" character varying,
        "user_request_quantity" integer,
        "user_request_cost_per_unit" integer NOT NULL,
        "user_request_store_info" character varying NOT NULL,
        "request_date" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "created_at" TIMESTAMP NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
        "student_on_school_year_id" integer NOT NULL,
        "student_on_activity_id" integer,
        CONSTRAINT "PK_5a8702f28aa636f59038532bb85" PRIMARY KEY ("id")
      )
    `);

    for (const [table, constraint, definition] of FOREIGN_KEYS) {
      await queryRunner.query(`
        DO $$ BEGIN
          IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = '${constraint}') THEN
            ALTER TABLE "${table}" ADD CONSTRAINT "${constraint}" ${definition};
          END IF;
        END $$
      `);
    }
  }

  /** The baseline is never reverted: dropping it would drop all data. */
  public async down(): Promise<void> {
    throw new Error('The baseline migration cannot be reverted');
  }
}

const FOREIGN_KEYS: Array<[table: string, constraint: string, definition: string]> = [
  [
    'project_associate',
    'FK_cd6370dbf917f1acce7fa0d2496',
    'FOREIGN KEY ("category_id") REFERENCES "category"("id") ON DELETE NO ACTION ON UPDATE NO ACTION',
  ],
  [
    'student_on_school_year',
    'FK_f0a04aba37dde8c500d7fff368d',
    'FOREIGN KEY ("user_id") REFERENCES "project_user"("id") ON DELETE NO ACTION ON UPDATE NO ACTION',
  ],
  [
    'student_on_school_year',
    'FK_8c0cb082e0faf8ddabd36c162e9',
    'FOREIGN KEY ("school_year_id") REFERENCES "school_year"("id") ON DELETE NO ACTION ON UPDATE NO ACTION',
  ],
  [
    'activity',
    'FK_bb56969bd2fd004ffa76f2f3b93',
    'FOREIGN KEY ("project_associate_id") REFERENCES "project_associate"("id") ON DELETE NO ACTION ON UPDATE NO ACTION',
  ],
  [
    'activity',
    'FK_653edc310145e327dba9b2d37f0',
    'FOREIGN KEY ("school_year_id") REFERENCES "school_year"("id") ON DELETE NO ACTION ON UPDATE NO ACTION',
  ],
  [
    'student_on_activity',
    'FK_b7935446cc195b31ecc6d132b82',
    'FOREIGN KEY ("student_on_school_year_id") REFERENCES "student_on_school_year"("id") ON DELETE NO ACTION ON UPDATE NO ACTION',
  ],
  [
    'student_on_activity',
    'FK_e61e088ac4d981987433a9dcb7b',
    'FOREIGN KEY ("activity_id") REFERENCES "activity"("id") ON DELETE NO ACTION ON UPDATE NO ACTION',
  ],
  [
    'user_request',
    'FK_ff13f598f7323970354760a3f9e',
    'FOREIGN KEY ("student_on_school_year_id") REFERENCES "student_on_school_year"("id") ON DELETE NO ACTION ON UPDATE NO ACTION',
  ],
  [
    'user_request',
    'FK_8bc98e78674cf229290b66046e3',
    'FOREIGN KEY ("student_on_activity_id") REFERENCES "student_on_activity"("id") ON DELETE NO ACTION ON UPDATE NO ACTION',
  ],
];

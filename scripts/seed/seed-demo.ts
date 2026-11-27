import { hash } from 'bcrypt';
import { DataSource, EntityTarget } from 'typeorm';

import { Activity } from '../../src/activity/entities/activity.entity';
import { Category } from '../../src/category/entities/category.entity';
import { ProjectAssociate } from '../../src/project-associate/entities/project-associate.entity';
import { ProjectUser } from '../../src/project-user/entities/project-user.entity';
import { SchoolYear } from '../../src/school-year/entities/school-year.entity';
import { StudentOnActivity } from '../../src/student-on-activity/entities/student-on-activity.entity';
import { StudentOnSchoolYear } from '../../src/student-on-school-year/entities/student-on-school-year.entity';
import { UserRequest } from '../../src/user-request/entities/user-request.entity';
import { User } from '../../src/users/entities/user.entity';
import { generateDemoData } from './demo-data';

export const DEMO_EMAIL = 'demo@example.com';
export const DEMO_PASSWORD = 'demo1234';

export class SeedRefusedError extends Error {}

export interface SeedOptions {
  /** Empty every application table first, then seed. Without it an already seeded database is left alone. */
  reset?: boolean;
  environment?: string;
  email?: string;
  password?: string;
}

const TABLES = [
  'student_on_activity',
  'user_request',
  'activity',
  'student_on_school_year',
  'project_user',
  'project_associate',
  'category',
  'school_year',
  '"user"',
];

/**
 * Fills the database with fictional demo data. Safe to run again: it does nothing when the demo
 * account already exists (unless `reset`), and it never runs with NODE_ENV=production.
 * Returns true when it wrote data.
 */
export async function seedDemoData(
  dataSource: DataSource,
  options: SeedOptions = {},
): Promise<boolean> {
  const {
    reset = false,
    environment = process.env.NODE_ENV,
    email = DEMO_EMAIL,
    password = DEMO_PASSWORD,
  } = options;
  if (environment === 'production') {
    throw new SeedRefusedError('Refusing to seed demo data with NODE_ENV=production');
  }

  const alreadySeeded = (await dataSource.getRepository(User).countBy({ email })) > 0;
  if (alreadySeeded && !reset) return false;

  const data = generateDemoData();
  const passwordHash = await hash(password, 10);

  await dataSource.transaction(async (manager) => {
    if (reset) await manager.query(`TRUNCATE TABLE ${TABLES.join(', ')} RESTART IDENTITY CASCADE`);
    const insert = (target: EntityTarget<object>, rows: object[]) => manager.insert(target, rows);

    await insert(SchoolYear, data.schoolYears);
    await insert(Category, data.categories);
    await insert(ProjectAssociate, data.associates);
    await insert(ProjectUser, data.children);
    await insert(StudentOnSchoolYear, data.enrolments);
    await insert(Activity, data.activities);
    await insert(StudentOnActivity, data.attendances);
    await insert(UserRequest, data.requests);
    await insert(User, [{ id: 1, email, passwordHash, role: 'admin', name: 'Demo Admin' }]);

    // rows were inserted with explicit ids, so move the sequences past them
    for (const table of [
      'school_year',
      'category',
      'project_associate',
      'project_user',
      'student_on_school_year',
      'activity',
      'student_on_activity',
      'user_request',
      '"user"',
    ]) {
      await manager.query(
        `SELECT setval(pg_get_serial_sequence('${table}', 'id'), (SELECT max(id) FROM ${table}))`,
      );
    }
  });
  return true;
}

/* Creates an admin account (the first one cannot come from the API: POST /users is admin-only).
 *   npm run create-admin -- <email> <name>      the password is read from ADMIN_PASSWORD
 * Uses the DATABASE_* variables like the application; an existing account with that email is promoted to admin. */
import { DataSource } from 'typeorm';

import { AppConfig } from '../src/common/config/app-config';
import { buildDataSourceOptions } from '../src/common/database/data-source-options';
import { HashService } from '../src/common/security/hash.service';
import { UserRole } from '../src/users/domain/user-role';
import { User } from '../src/users/entities/user.entity';

const MIN_PASSWORD_LENGTH = 8;

/** Creates the account, or promotes an existing one to admin and replaces its password. */
export async function upsertAdmin(
  dataSource: DataSource,
  { email, name, password }: { email: string; name: string; password: string },
): Promise<'created' | 'promoted'> {
  if (password.length < MIN_PASSWORD_LENGTH)
    throw new Error(`The password needs at least ${MIN_PASSWORD_LENGTH} characters`);
  const users = dataSource.getRepository(User);
  const existing = await users.findOneBy({ email });
  const passwordHash = await new HashService().hashPassword(password);
  await users.save(
    existing
      ? { ...existing, role: UserRole.Admin, passwordHash }
      : users.create({ email, name, passwordHash, role: UserRole.Admin }),
  );
  return existing ? 'promoted' : 'created';
}

async function main() {
  const [email, name] = process.argv.slice(2);
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !name || !password) throw new Error('Usage: ADMIN_PASSWORD=... npm run create-admin -- <email> <name>');

  const config = new AppConfig({ ...process.env, DATABASE_RUN_MIGRATIONS: 'false' });
  const dataSource = new DataSource(buildDataSourceOptions(config));
  await dataSource.initialize();
  try {
    console.log(`${await upsertAdmin(dataSource, { email, name, password })} admin ${email}`);
  } finally {
    await dataSource.destroy();
  }
}

if (require.main === module) {
  main().catch((error) => {
    console.error(error.message);
    process.exit(1);
  });
}

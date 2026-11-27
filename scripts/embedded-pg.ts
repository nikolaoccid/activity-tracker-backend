/* Thin wrapper around the embedded PostgreSQL binaries (devDependency, no Docker). */
import { execFileSync, spawnSync } from 'child_process';
import { existsSync, mkdirSync, rmSync, writeFileSync } from 'fs';
import * as path from 'path';
import { Client } from 'pg';

export interface EmbeddedPgOptions {
  dataDir: string;
  port: number;
  user: string;
  password: string;
}

function binDir(): string {
  const pkg = `@embedded-postgres/${process.platform}-${process.arch}`;
  return path.join(
    path.dirname(path.dirname(require.resolve(pkg))),
    'native',
    'bin',
  );
}

const bin = (name: string) => path.join(binDir(), name);

export function isRunning({ dataDir }: EmbeddedPgOptions): boolean {
  return spawnSync(bin('pg_ctl'), ['status', '-D', dataDir]).status === 0;
}

/** Initialises the data directory on first use, then starts the server and waits until it accepts connections. */
export function startServer(options: EmbeddedPgOptions): void {
  const { dataDir, port, user, password } = options;
  if (!existsSync(path.join(dataDir, 'PG_VERSION'))) {
    mkdirSync(dataDir, { recursive: true });
    const passwordFile = `${dataDir}.pw`;
    writeFileSync(passwordFile, password);
    try {
      execFileSync(
        bin('initdb'),
        [
          '-D',
          dataDir,
          '-U',
          user,
          '--pwfile',
          passwordFile,
          '--auth=password',
          '-E',
          'UTF8',
        ],
        { stdio: 'ignore' },
      );
    } finally {
      rmSync(passwordFile, { force: true });
    }
  }
  if (!isRunning(options)) {
    execFileSync(
      bin('pg_ctl'),
      [
        'start',
        '-w',
        '-D',
        dataDir,
        '-l',
        path.join(dataDir, 'server.log'),
        '-o',
        `-p ${port} -c listen_addresses=localhost -c fsync=off`,
      ],
      { stdio: 'ignore' },
    );
  }
}

export function stopServer(options: EmbeddedPgOptions): void {
  if (isRunning(options))
    execFileSync(
      bin('pg_ctl'),
      ['stop', '-m', 'fast', '-w', '-D', options.dataDir],
      { stdio: 'ignore' },
    );
}

export async function withAdminClient<T>(
  { port, user, password }: EmbeddedPgOptions,
  work: (client: Client) => Promise<T>,
): Promise<T> {
  const client = new Client({
    host: 'localhost',
    port,
    user,
    password,
    database: 'postgres',
  });
  await client.connect();
  try {
    return await work(client);
  } finally {
    await client.end();
  }
}

export async function createDatabase(
  options: EmbeddedPgOptions,
  name: string,
  { recreate = false } = {},
): Promise<void> {
  await withAdminClient(options, async (client) => {
    if (recreate)
      await client.query(`DROP DATABASE IF EXISTS "${name}" WITH (FORCE)`);
    const { rowCount } = await client.query(
      'SELECT 1 FROM pg_database WHERE datname = $1',
      [name],
    );
    if (!rowCount) await client.query(`CREATE DATABASE "${name}"`);
  });
}

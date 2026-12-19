import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { QueryTypes } from 'sequelize';
import { sequelize } from './connection';

export async function migrate(): Promise<void> {
  await sequelize.query(
    'CREATE TABLE IF NOT EXISTS schema_migrations (name varchar(200) PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())',
  );
  for (const name of ['001_initial.sql', '002_auth_roles.sql']) {
    const applied = await sequelize.query<{ name: string }>(
      'SELECT name FROM schema_migrations WHERE name = :name',
      { replacements: { name }, type: QueryTypes.SELECT },
    );
    if (applied.length) continue;
    const sql = await readFile(path.resolve(process.cwd(), 'db', 'migrations', name), 'utf8');
    await sequelize.transaction(async (transaction) => {
      await sequelize.query(sql, { transaction });
      await sequelize.query('INSERT INTO schema_migrations(name) VALUES (:name)', {
        replacements: { name },
        transaction,
      });
    });
  }
}

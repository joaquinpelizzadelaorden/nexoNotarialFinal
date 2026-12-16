import bcrypt from 'bcryptjs';
import { QueryTypes } from 'sequelize';
import { config } from '../src/config';
import { sequelize } from '../src/database/connection';
import { DocumentRecord, Legajo, Person, Priority, User } from '../src/models';

async function seed(): Promise<void> {
  const database = new URL(config.DATABASE_URL);
  if (
    config.NODE_ENV !== 'test' ||
    database.pathname !== '/nexo_e2e' ||
    !['127.0.0.1', 'localhost'].includes(database.hostname)
  ) {
    throw new Error('El seeding solo se permite en la base local aislada nexo_e2e.');
  }

  await sequelize.authenticate();
  await sequelize.query(
    'TRUNCATE TABLE documentos, legajos, personas, categorias, etiquetas RESTART IDENTITY CASCADE',
    { type: QueryTypes.RAW },
  );
  await User.destroy({ where: {}, truncate: true, cascade: true });

  await User.create({
    username: 'e2e-admin',
    email: 'e2e-admin@example.test',
    passwordHash: await bcrypt.hash('e2e-persistente-segura', 4),
    role: 'admin',
    verifiedAt: new Date(),
    verificationHash: null,
    verificationExpiresAt: null,
    recoveryHash: null,
    recoveryExpiresAt: null,
  });
  await User.create({
    username: 'e2e-consulta',
    email: 'e2e-consulta@example.test',
    passwordHash: await bcrypt.hash('e2e-consulta-segura', 4),
    role: 'consulta',
    verifiedAt: new Date(),
    verificationHash: null,
    verificationExpiresAt: null,
    recoveryHash: null,
    recoveryExpiresAt: null,
  });

  const priority = await Priority.findOne({ order: [['orden', 'ASC']] });
  if (!priority) throw new Error('No se inicializaron las prioridades de prueba.');
  const legajo = await Legajo.create({ numero: 'E2E-PERSIST-001' });
  await Person.bulkCreate([
    { nombre: 'María Elena Fernández', identificacion: 'DNI 28.456.123' },
    { nombre: 'Juan Pablo Gómez', identificacion: 'DNI 31.220.111' },
  ]);
  await DocumentRecord.create({
    titulo: 'Poder general de administración',
    numero: 'PG-E2E-001',
    tipo: 'Poder',
    fechaEmision: new Date('2026-10-12'),
    descripcion: 'Documento sembrado para E2E con PostgreSQL real.',
    legajoId: legajo.id,
    prioridadId: priority.id,
    estado: 'En revisión',
  });

  await sequelize.close();
  console.info('Datos E2E preparados en PostgreSQL nexo_e2e.');
}

seed().catch(async (error: unknown) => {
  console.error('No se pudo preparar la base E2E persistente.', error);
  await sequelize.close().catch(() => undefined);
  process.exitCode = 1;
});

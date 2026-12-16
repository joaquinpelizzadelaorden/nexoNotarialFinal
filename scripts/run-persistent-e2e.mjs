import { spawn, spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import net from 'node:net';
import path from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const tsxCli = require.resolve('tsx/cli');
const playwrightCli = require.resolve('@playwright/test/cli');
const isCi = Boolean(process.env.CI);
const localDatabaseUrl = 'postgres://nexo_e2e:e2e-only-password@127.0.0.1:5433/nexo_e2e';
const databaseUrl = process.env.E2E_DATABASE_URL || localDatabaseUrl;
let startedLocalDatabase = false;
let apiProcess;

function run(command, args, env = process.env) {
  const result = spawnSync(command, args, { cwd: root, env, stdio: 'inherit' });
  if (result.error) throw result.error;
  if (result.status !== 0)
    throw new Error(`${command} terminó con código ${result.status ?? 'desconocido'}.`);
}

async function waitForDatabase(url) {
  const parsed = new URL(url);
  const port = Number(parsed.port || 5432);
  for (let attempt = 0; attempt < 60; attempt += 1) {
    const connected = await new Promise((resolve) => {
      const socket = net.connect(port, parsed.hostname, () => {
        socket.destroy();
        resolve(true);
      });
      socket.once('error', () => resolve(false));
    });
    if (connected) return;
    await delay(500);
  }
  throw new Error(`PostgreSQL no responde en ${parsed.hostname}:${port}.`);
}

async function waitForApi(child, url) {
  for (let attempt = 0; attempt < 60; attempt += 1) {
    if (child.exitCode !== null)
      throw new Error(`La API terminó al iniciar (código ${child.exitCode}).`);
    try {
      const response = await fetch(url);
      if (response.ok) return;
    } catch {
      // The server is still starting.
    }
    await delay(500);
  }
  throw new Error('La API persistente no quedó disponible en 30 segundos.');
}

const databaseEnv = {
  ...process.env,
  NODE_ENV: 'test',
  DEMO_MODE: 'false',
  DATABASE_URL: databaseUrl,
  PORT: '3010',
  SESSION_SECRET: 'persistent-e2e-session-secret-at-least-32',
  JWT_SECRET: 'persistent-e2e-jwt-secret-at-least-32-chars',
  INITIAL_USERNAME: 'e2e-admin',
  INITIAL_EMAIL: 'e2e-admin@example.test',
  INITIAL_PASSWORD: 'e2e-persistente-segura',
  FRONTEND_ORIGIN: 'http://127.0.0.1:5174',
  PUBLIC_APP_URL: 'http://127.0.0.1:5174',
  UPLOAD_DIR: path.join(root, '.tmp', 'nexo-e2e-uploads'),
  RECAPTCHA_SECRET_KEY: '',
  SMTP_HOST: '',
  SMTP_USER: '',
  SMTP_PASSWORD: '',
  SMTP_FROM: '',
};

try {
  if (!isCi) {
    run('docker', [
      'compose',
      '-p',
      'nexo-e2e',
      '-f',
      'docker-compose.e2e.yml',
      'up',
      '-d',
      '--wait',
      'db',
    ]);
    startedLocalDatabase = true;
  }
  await waitForDatabase(databaseUrl);

  apiProcess = spawn(process.execPath, [tsxCli, 'src/server.ts'], {
    cwd: root,
    env: databaseEnv,
    stdio: 'inherit',
  });
  await waitForApi(apiProcess, 'http://127.0.0.1:3010/api/salud');
  run(process.execPath, [tsxCli, 'scripts/seed-persistent-e2e.ts'], databaseEnv);
  run(
    process.execPath,
    [playwrightCli, 'test', '--config=playwright.persistent.config.ts'],
    databaseEnv,
  );
} catch (error) {
  console.error(error);
  process.exitCode = 1;
} finally {
  if (apiProcess && apiProcess.exitCode === null) {
    apiProcess.kill('SIGTERM');
    await Promise.race([new Promise((resolve) => apiProcess.once('exit', resolve)), delay(5000)]);
  }
  if (startedLocalDatabase) {
    try {
      run('docker', ['compose', '-p', 'nexo-e2e', '-f', 'docker-compose.e2e.yml', 'down']);
    } catch (error) {
      console.error('No se pudo detener el contenedor PostgreSQL E2E.', error);
      process.exitCode = 1;
    }
  }
}
//

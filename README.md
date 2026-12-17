# Nexo Notarial

Prototipo navegable para la gestión documental de una escribanía. El modo de entrega usa una API mock en memoria (`DEMO_MODE=true`): login, registro, recuperación de contraseña, perfil y operaciones CRUD se simulan sin escribir en PostgreSQL.

## Documentación y entregables

- Colección y ambiente Postman: [`postman/Nexo-Notarial.postman_collection.json`](postman/Nexo-Notarial.postman_collection.json) y [`postman/Nexo-Notarial.local.postman_environment.json`](postman/Nexo-Notarial.local.postman_environment.json)
- Variables de entorno de ejemplo: [`sample.env`](sample.env) y [`.env.example`](.env.example)

## Tecnologías

- **Frontend:** React 18, TypeScript, Vite.
- **Backend:** Node.js 20.19+, Express, TypeScript, Zod, Helmet, CORS, Express Session, Multer, Nodemailer, Sequelize + PostgreSQL (modo persistente opcional).
- **Testing y calidad:** Vitest, Supertest, Playwright (E2E en Chromium), ESLint, Prettier, GitHub Actions.
- **Infraestructura y herramientas:** Docker, Docker Compose, Nginx, Render Blueprint (`render.yaml`), Postman.

## Estructura del proyecto

```text
├── .github/workflows/   # CI con validaciones automáticas (quality.yml)
├── db/migrations/       # Migraciones SQL para el modo persistente
├── docker/              # Configuración de Nginx para el contenedor web
├── docs/                # API, despliegue, matriz de requisitos y diagrama ER
├── e2e/                 # Pruebas end-to-end en navegador (Playwright, *.spec.ts)
├── postman/             # Colección y ambiente local exportados en JSON
├── scripts/             # Utilidades locales (dev-up.ps1)
├── src/                 # Backend Express/TypeScript (config, domain, middleware, models, routes)
├── tests/               # Pruebas unitarias y de rutas HTTP (Vitest, *.test.ts)
└── web/                 # Frontend React + Vite + TypeScript
```

Por convención, las pruebas E2E (`e2e/*.spec.ts` con Playwright) viven separadas de las pruebas unitarias y de API (`tests/*.test.ts` con Vitest), cada una con su propia configuración (`playwright.config.ts` y `vitest.config.ts`).

## Cómo levantar localmente

Requisitos: Node.js 20.19+ y npm 11+. No se necesita PostgreSQL en modo prototipo.

1. Copiá `sample.env` a `.env` (`.env` está ignorado en Git).
2. Verificá `DEMO_MODE=true` en `.env`.
3. Instalá dependencias: `npm ci`.
4. Iniciá la API en una terminal: `npm run dev` (`http://localhost:3000`).
5. Iniciá el frontend en otra terminal: `npm run dev:web` (`http://localhost:5173`).

Con Docker (`http://localhost:8080`):

```sh
docker compose up --build
```

> El modo con base de datos (`DEMO_MODE=false`) está disponible de forma opcional con `docker compose --profile postgres -f docker-compose.yml -f docker-compose.postgres.yml up --build` usando credenciales privadas en `.env`.

## Alcance funcional del prototipo

- **Autenticación simulada:** login (cualquier usuario y contraseña no vacíos), registro, recuperación de contraseña y edición de perfil.
- **Navegación global:** header, menú lateral, footer, panel inicial con accesos rápidos y listados recientes.
- **Entidades principales:** **Documentos**, **Legajos** y **Personas**, con listados paginados, búsqueda, ordenamiento, vista de detalle en formulario editable, CRUD mock en memoria y reporte imprimible/exportable a PDF.
- **API (`/api` y `/api/v1`):** endpoints CRUD, filtros, orden y paginado para entidades y catálogos (`/categorias`, `/etiquetas`, `/prioridades`, `/estados`), con formato unificado `{ msg, code, data }`.

## Validaciones y comandos

| Comando                           | Uso                                         |
| --------------------------------- | ------------------------------------------- |
| `npm run format:check`            | Comprobar formato con Prettier              |
| `npm run typecheck`               | Verificación de tipos TypeScript            |
| `npm run lint`                    | Linter ESLint                               |
| `npm test`                        | Pruebas unitarias y de rutas API (Vitest)   |
| `npm run build`                   | Compilar backend (`dist/`)                  |
| `npm run build:web`               | Compilar frontend (`web-dist/`)             |
| `npx playwright install chromium` | Instalar navegador para E2E (una sola vez)  |
| `npm run test:e2e`                | Pruebas E2E en navegador contra la API mock |

El workflow [`.github/workflows/quality.yml`](.github/workflows/quality.yml) ejecuta formato, typecheck, lint, pruebas unitarias, builds y E2E en cada push o pull request hacia `main` y `dev`.

## Convenciones de Git y deploy

- **Ramas:** `main` (producción), `dev` (desarrollo) y rama individual por alumno/ticket (`alumno/<nombre-o-legajo>`).
- **Identificación:** perfil de GitHub y autoría de commits con nombre y apellido reales; protección en `main` requiriendo el check **Validaciones / quality**.
- **Deploy:** [`render.yaml`](render.yaml) define dos servicios en Render: el frontend estático (`nexo-notarial-frontend`) y la API mock (`nexo-notarial-prototipo`). El frontend reescribe `/api/*` hacia la API para mantener las llamadas del navegador en el mismo origen.


Sistema de gestión documental para una escribanía, con API Express y PostgreSQL. La plantilla Render ahora define API, frontend y base de datos desde `main`; antes de usarla completá las variables privadas del dashboard. Consultá [la matriz de requisitos](docs/matriz-requisitos-entrega-final.md) para distinguir el trabajo del repositorio de las acciones que requieren cuentas externas.

## Componentes

- Frontend: React, TypeScript y Vite en `web/`.
- Backend: Express, TypeScript, Sequelize y PostgreSQL en `src/`.
- Migración inicial: `db/migrations/001_initial.sql`, ejecutada al iniciar la API persistente.
- Pruebas: Vitest en `tests/` y Playwright en `e2e/`.
- Material de entrega: colección Postman y entorno local en `postman/`.

## Funciones listas en el código

- Autenticación con JWT de 8 horas, roles protegidos y alta con verificación por correo.
- Login y registro con Google reCAPTCHA en producción; recuperación de contraseña por enlace temporal.
- CRUD persistente para documentos, legajos y personas; búsquedas ejecutadas por PostgreSQL con debounce de 300 ms.
- Exportación de documentos, legajos y personas a PDF imprimible, CSV y XLSX.
- Inicio con agregación mensual de documentos consultada desde la API.

## Inicio local

Requisitos: Node.js 20.19 o superior, npm y Docker Desktop (para PostgreSQL).

1. Copiá `sample.env` a `.env` y cambiá las credenciales iniciales y secretos por valores locales.
2. `sample.env` deja `DEMO_MODE=false`; mantenelo así para probar persistencia y configurá `DATABASE_URL` apuntando a PostgreSQL. El modo demo queda limitado al E2E rápido del prototipo.
3. Instalá paquetes: `npm ci`.
4. Iniciá PostgreSQL con `docker compose --profile postgres -f docker-compose.yml -f docker-compose.postgres.yml up -d db`. Para conexión desde Node en el host, configurá `DATABASE_URL=postgres://nexo:<DB_PASSWORD>@localhost:5432/nexo`.
5. Iniciá API y frontend en terminales separadas: `npm run dev` y `npm run dev:web`.
6. Abrí `http://localhost:5173`; la API escucha en `http://localhost:3000`.

En desarrollo, reCAPTCHA se omite si no hay clave secreta; en producción la API lo exige. Para registro y recuperación configurá SMTP. El usuario inicial se crea como administrador verificado; definí una contraseña segura antes de iniciar. En Windows también está disponible `scripts/dev-up.ps1`.

## Comandos

| Comando                       | Propósito                                       |
| ----------------------------- | ----------------------------------------------- |
| `npm run typecheck`           | Verificar tipos                                 |
| `npm run lint`                | Ejecutar ESLint                                 |
| `npm test`                    | Ejecutar pruebas Vitest                         |
| `npm run build`               | Compilar API                                    |
| `npm run build:web`           | Compilar frontend                               |
| `npm run test:e2e`            | Ejecutar pruebas Playwright                     |
| `npm run test:e2e:persistent` | E2E contra API persistente y PostgreSQL aislado |

## Ramas y colaboración

- `main`: producción, una vez configurado el entorno productivo.
- `dev`: integración.
- `alumno/<nombre-o-legajo>`: trabajo individual. Usá tu nombre real en el perfil y en la identidad de autor de Git para que el historial permita atribuir contribuciones.

No mezcles el prototipo con la rama de entrega sin revisión. Configurá la protección de `main` y el workflow de calidad desde GitHub; esa configuración remota no se establece desde el código de este repositorio.

## Variables de entorno y despliegue

`.env` está excluido de Git. Usá `sample.env` como referencia sin credenciales reales. El Blueprint configura `DEMO_MODE=false`, PostgreSQL administrado y despliegues desde `main`. Los adjuntos se guardan en `/var/data/nexo-notarial-uploads`, que Render monta como disco persistente; este disco requiere un servicio API pago y agrega costos mensuales. El Blueprint usa los planes pagos mínimos para API, disco y PostgreSQL para evitar el filesystem efímero y la caducidad de la base gratuita. En Render ingresá `INITIAL_USERNAME`, `INITIAL_EMAIL`, `INITIAL_PASSWORD`, SMTP (`SMTP_HOST`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM`), `RECAPTCHA_SECRET_KEY` y `VITE_RECAPTCHA_SITE_KEY`; confirmá que `FRONTEND_ORIGIN` y `PUBLIC_APP_URL` coincidan con el dominio que Render asigne. `JWT_SECRET` y `SESSION_SECRET` se generan en Render. **No sincronices el Blueprint sin que la persona titular de la cuenta revise y autorice esos cargos.**

Con Resend, la configuración SMTP es `smtp.resend.com`, puerto `465`, usuario `resend`, contraseña una API key de Resend y `SMTP_FROM` una dirección de un dominio verificado. Para Google, creá una clave reCAPTCHA v2 de casilla, agregá el dominio publicado a sus dominios permitidos y asigná la site key al frontend y la secret key solo a la API. [Guía SMTP de Resend](https://resend.com/docs/send-with-smtp) · [Guía de reCAPTCHA](https://developers.google.com/recaptcha/intro).

Las cuentas creadas reciben rol `consulta`. Un administrador puede asignar `admin`, `operador` o `consulta` mediante `PUT /api/usuarios/:id/rol` (JWT de admin y CSRF). Solo admin y operador pueden modificar registros.

## E2E con PostgreSQL

`npm run test:e2e` conserva la suite rápida del prototipo en memoria. `npm run test:e2e:persistent` inicia un PostgreSQL separado en el puerto `5433`, arranca la API con `DEMO_MODE=false`, aplica migraciones, siembra usuarios y datos aislados, ejecuta E2E contra el backend persistente y detiene el contenedor al final. Conserva el volumen dedicado `nexo_e2e_data`; no usa ni borra la base local del proyecto. CI ejecuta ambas suites con su propio servicio PostgreSQL.

## Entregables existentes

- README e instrucciones de desarrollo local.
- Migración SQL inicial.
- Colección Postman y entorno local.
- Variables de ejemplo.

Creá usuarios de prueba desde el registro con correo verificado; no incluyas credenciales en este repositorio. El grupo debe completar el enlace al tablero de tickets y validar perfiles/autores de Git antes de entregar.


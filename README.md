# Nexo Notarial

Sistema de gestión documental para una escribanía, con frontend React/Vite, API Express y base de datos PostgreSQL. La entrega final opera conectada al backend con persistencia real, autenticación JWT, control de acceso por roles, reCAPTCHA v2 y envío de correos transaccionales.

## Componentes

- Frontend: React, TypeScript y Vite en `web/`.
- Backend: Express, TypeScript, Sequelize y PostgreSQL en `src/`.
- Migraciones SQL: `db/migrations/001_initial.sql` y `db/migrations/002_auth_roles.sql`, ejecutadas automáticamente al iniciar la API persistente.
- Pruebas: Vitest en `tests/` y Playwright en `e2e/`.
- Material de entrega: colección Postman y entornos (local y Render) en `postman/`.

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

En desarrollo, reCAPTCHA se omite si no hay clave secreta; en producción la API lo exige. Para registro y recuperación configurá SMTP o API HTTPS de correo. El usuario inicial se crea como administrador verificado; definí una contraseña segura antes de iniciar. En Windows también está disponible `scripts/dev-up.ps1`.

### Opción alternativa con Docker Compose (todo en contenedores)

1. Copiá `sample.env` a `.env` con tus credenciales locales.
2. Ejecutá `docker compose up -d --build`.
3. Abrí `http://localhost:8080` (frontend + proxy `/api` hacia la API y PostgreSQL).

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
- `feature/<funcionalidad>`: ramas de trabajo creadas desde `dev` y fusionadas mediante PR. Usá tu nombre real en el perfil y en la identidad de autor de Git para que el historial permita atribuir contribuciones.

El grupo acordó integrar los aportes en `dev` y promoverlos a `main` tras revisión. No mezcles el prototipo con la rama de entrega sin revisión. Configurá la protección de `main` y el workflow de calidad desde GitHub; esa configuración remota no se establece desde el código de este repositorio.

## Variables de entorno y despliegue

`.env` está excluido de Git. Usá `sample.env` como referencia sin credenciales reales. El Blueprint configura `DEMO_MODE=false`, PostgreSQL administrado y despliegues desde `main` usando los planes gratuitos (`plan: free`) para API, frontend estático y PostgreSQL. Al usar el plan gratuito de Render no hay disco persistente disponible: `UPLOAD_DIR` apunta a `/app/uploads` dentro del contenedor (filesystem efímero: los adjuntos se pierden ante reinicios o redespliegues) y la base PostgreSQL gratuita tiene caducidad/límites del tier free. En Render ingresá `INITIAL_USERNAME`, `INITIAL_EMAIL`, `INITIAL_PASSWORD`, SMTP (`SMTP_HOST`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM`), `RECAPTCHA_SECRET_KEY` y `VITE_RECAPTCHA_SITE_KEY`; confirmá que `FRONTEND_ORIGIN` y `PUBLIC_APP_URL` coincidan con el dominio que Render asigne. `JWT_SECRET` y `SESSION_SECRET` se generan en Render.

Con **Brevo** (recomendado en el plan gratuito de Render, ya que bloquea los puertos SMTP salientes `25`/`465`/`587`), el backend envía por API HTTPS (`443`) usando `SMTP_HOST=api.brevo.com`, `SMTP_PORT=443`, `SMTP_USER` y `SMTP_FROM` con el remitente verificado, y `SMTP_PASSWORD` con una API key de Brevo. Con **Resend**, también soporta API HTTPS (`SMTP_HOST=api.resend.com`, `SMTP_PORT=443`) o SMTP en puerto `465` (`smtp.resend.com`, usuario `resend`). Para Google, creá una clave reCAPTCHA v2 de casilla, agregá el dominio publicado a sus dominios permitidos y asigná la site key al frontend y la secret key solo a la API. [Guía de Brevo](https://developers.brevo.com/docs/send-a-transactional-email) · [Guía SMTP de Resend](https://resend.com/docs/send-with-smtp) · [Guía de reCAPTCHA](https://developers.google.com/recaptcha/intro).

Despliegue final en producción:

- Frontend: `https://nexo-notarial-final-web.onrender.com`
- Backend (API): `https://nexo-notarial-final-api.onrender.com`

Las cuentas creadas reciben rol `consulta`. Un administrador puede asignar `admin`, `operador` o `consulta` mediante `PUT /api/usuarios/:id/rol` (JWT de admin y CSRF). Solo admin y operador pueden modificar registros.

## E2E con PostgreSQL

`npm run test:e2e` conserva la suite rápida del prototipo en memoria. `npm run test:e2e:persistent` inicia un PostgreSQL separado en el puerto `5433`, arranca la API con `DEMO_MODE=false`, aplica migraciones, siembra usuarios y datos aislados, ejecuta E2E contra el backend persistente y detiene el contenedor al final. Conserva el volumen dedicado `nexo_e2e_data`; no usa ni borra la base local del proyecto. CI ejecuta ambas suites con su propio servicio PostgreSQL.

## Entregables existentes

- README e instrucciones de desarrollo local.
- Migración SQL inicial.
- Colección Postman y entorno local.
- Variables de ejemplo.

Creá usuarios de prueba desde el registro con correo verificado; no incluyas credenciales en este repositorio. El grupo confirma que el tablero ya fue compartido con los docentes. Antes de entregar, valida los perfiles y autores de Git.

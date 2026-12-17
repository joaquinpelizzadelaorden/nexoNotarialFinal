# **Entrega Final - Plantilla de entrega**

Plantilla de entrega final de Nexo Notarial. Los campos pendientes requieren datos del grupo o del entorno desplegado.

Reemplacen los campos entre corchetes y agreguen filas cuando sea necesario.

## **1. Grupo e integrantes**

**Número de grupo:** 11

| Nombre y apellido  | Legajo |
| ------------------ | ------ |
| Joaquin Pelizza    | 23131  |
| Augusto Fedigatti  | 22525  |
| Iñaki Urdampilleta | 23074  |
| Andy Moore         | 21887  |

## **2. Repositorios**

- **Repositorio backend:** [https://github.com/joaquinpelizzadelaorden/nexoNotarialFinal](https://github.com/joaquinpelizzadelaorden/nexoNotarialFinal)
- **Repositorio frontend:** [https://github.com/joaquinpelizzadelaorden/nexoNotarialFinal](https://github.com/joaquinpelizzadelaorden/nexoNotarialFinal) (repositorio único para frontend y backend).

Si los repositorios son privados, recuerden compartirlos a las siguientes cuentas en Git:

- sganan81\@gmail.com (sganan81)
- franjuaache\@gmail.com (Franco-Juarez)

## **3. URL públicas del despliegue**

- **Backend (API):** [PENDIENTE: crear/configurar el servicio final en Render y copiar su URL]. La URL anterior `https://nexo-notarial-prototipo.onrender.com` se conserva para el prototipo.
- **Frontend (sistema):** [PENDIENTE: crear/configurar el servicio final en Render y copiar su URL]. La URL anterior `https://nexo-notarial-frontend.onrender.com` se conserva para el prototipo.

## **4. Usuarios del sistema**

Cuentas de acceso por cada perfil de usuario.

| Perfil        | Usuario                                                      | Contraseña                              |
| ------------- | ------------------------------------------------------------ | --------------------------------------- |
| Administrador | [PENDIENTE: crear/confirmar cuenta real de la versión final] | [PENDIENTE: entregar por canal privado] |
| Operador      | [PENDIENTE: crear/confirmar cuenta real]                     | [PENDIENTE: entregar por canal privado] |
| Consulta      | [PENDIENTE: crear/confirmar cuenta real]                     | [PENDIENTE: entregar por canal privado] |

Las cuentas `admin-demo`, `operador-demo` y `escribano-demo` de la plantilla del prototipo eran simuladas; no usar esas credenciales para la versión final.

## **5. Variables de entorno**

Completen una tabla por repositorio con las claves y los valores necesarios para ejecutar el sistema en un entorno local. Si no requiere variables, indiquen «No aplica».

**Backend**

| Clave                                                               | Valor                                                                                                                             |
| ------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `NODE_ENV`                                                          | `development`                                                                                                                     |
| `DEMO_MODE`                                                         | `false`                                                                                                                           |
| `SERVE_FRONTEND`                                                    | `true`                                                                                                                            |
| `PORT`                                                              | `3000`                                                                                                                            |
| `DATABASE_URL`                                                      | `postgres://nexo:local-only-change-before-deploy@localhost:5432/nexo` (valor de ejemplo de `sample.env`; ajustar a la base local) |
| `DB_PASSWORD`                                                       | `local-only-change-before-deploy` (valor local de ejemplo; cambiar junto con `DATABASE_URL`)                                      |
| `APP_PORT`                                                          | `8080` (puerto local de la aplicación en Docker Compose)                                                                          |
| `SESSION_SECRET`                                                    | Generar un secreto local aleatorio de al menos 32 caracteres                                                                      |
| `JWT_SECRET`                                                        | Generar otro secreto local aleatorio de al menos 32 caracteres                                                                    |
| `INITIAL_USERNAME`                                                  | `escribano` (valor de ejemplo; confirmar/cambiar localmente)                                                                      |
| `INITIAL_EMAIL`                                                     | `escribano@example.com` (valor de ejemplo; cambiar localmente)                                                                    |
| `INITIAL_PASSWORD`                                                  | Definir una contraseña local segura antes del primer inicio; no usar el marcador de `sample.env`                                  |
| `UPLOAD_DIR`                                                        | `uploads`                                                                                                                         |
| `MAX_FILE_SIZE_MB`                                                  | `15`                                                                                                                              |
| `FRONTEND_ORIGIN`                                                   | `http://localhost:5173`                                                                                                           |
| `PUBLIC_APP_URL`                                                    | `http://localhost:5173`                                                                                                           |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM` | Completar con SMTP para probar entrega de correos; no publicar secretos reales                                                    |
| `RECAPTCHA_SECRET_KEY`                                              | Clave local de reCAPTCHA para validación real; en desarrollo puede quedar vacía                                                   |

**Frontend**

| Clave                     | Valor                                                                    |
| ------------------------- | ------------------------------------------------------------------------ |
| `VITE_RECAPTCHA_SITE_KEY` | Clave pública de reCAPTCHA; en desarrollo puede quedar vacía             |
| `VITE_API_PROXY_TARGET`   | `http://127.0.0.1:3000` (opcional; valor predeterminado del proxy local) |

## **6. Tablero de trabajo**

**URL del tablero de Jira o Trello:** [Tablero Jira del grupo 11](https://joaquinpelizzayt.atlassian.net/jira/software/projects/NEX/boards/1?filter=&groupBy=none&atlOrigin=eyJpIjoiNWE2N2EwYWE1NWRlNDZhYmE2MmJlMzM2YWIxZjE5YTAiLCJwIjoiaiJ9)

El grupo confirma que ya compartió el tablero con los docentes.

Recuerden compartir previamente su tablero a las siguientes cuentas de correo:

- sganan81\@gmail.com
- franjuaache\@gmail.com

## **7. Colección de Postman**

Adjunten la colección exportada en formato JSON junto con este documento.

**Nombre del archivo:** `Nexo-Notarial.postman_collection.json` (adjuntar desde `postman/`)

## **8. Diagrama entidad relación**

- **Modalidad de entrega:** Enlace a la carpeta de Google Drive; el grupo confirma que el DER ya está realizado.
- **URL del diagrama:** [Carpeta del DER](https://drive.google.com/drive/folders/1dxvlxJrfa0LWM9OURT-PvUVm2dI4i_5J?usp=drive_link)

Si lo entregan como adjunto, inserten el diagrama en el Anexo 1.

## **9. Rama (Git)**

**Branch de desarrollo/integración:** `dev` (acordada; aún debe crearse en el repositorio final).

## **Anexo 1. Diagrama entidad relación**

El DER se entrega mediante el enlace indicado en la sección 8; no se adjunta una copia en este anexo.

Si entregan el diagrama únicamente mediante un enlace, pueden eliminar esta hoja.]

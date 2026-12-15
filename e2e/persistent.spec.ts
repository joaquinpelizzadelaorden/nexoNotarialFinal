import { expect, test } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { unzipSync } from 'fflate';

async function signIn(
  page: import('@playwright/test').Page,
  username = 'e2e-admin',
  password = 'e2e-persistente-segura',
) {
  await page.goto('/');
  await page.getByLabel('Usuario o correo').fill(username);
  await page.getByLabel('Contraseña').fill(password);
  await page.getByRole('button', { name: 'Iniciar sesión' }).click();
  await expect(page.getByRole('heading', { name: 'Inicio' })).toBeVisible();
}

test('consulta estadísticas y exporta documentos almacenados en PostgreSQL a XLSX', async ({
  page,
}) => {
  await signIn(page);
  await expect(
    page.getByRole('img', { name: 'Cantidad mensual de documentos incorporados' }),
  ).toBeVisible();
  await page.locator('aside nav').getByRole('button', { name: 'Documentos' }).click();
  await page.getByPlaceholder(/Buscar por nombre/).fill('Poder general');
  await expect(page.getByText(/Poder general/).first()).toBeVisible();

  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Exportar XLSX' }).click();
  const download = await downloadPromise;
  const filePath = await download.path();
  expect(download.suggestedFilename()).toMatch(/\.xlsx$/);
  const archive = unzipSync(await readFile(filePath!));
  const sheet = new TextDecoder().decode(archive['xl/worksheets/sheet1.xml']);
  expect(sheet).toContain('Poder general de administración');
});

test('persiste el CRUD de Personas y rechaza escrituras con rol consulta', async ({ page }) => {
  await signIn(page);
  await page
    .locator('aside nav')
    .getByRole('button', { name: /Personas/ })
    .click();

  const search = page.getByRole('textbox', { name: 'Buscar personas' });
  await search.fill('María Elena');
  await expect(page.getByRole('cell', { name: 'María Elena Fernández' })).toBeVisible();

  const name = `Persona PostgreSQL ${Date.now()}`;
  await page.getByPlaceholder('Nombre y apellido o razón social').fill(name);
  await page.getByRole('button', { name: 'Agregar persona' }).click();
  await search.fill(name);
  const cell = page.getByRole('cell', { name, exact: true });
  await expect(cell).toBeVisible();
  await cell.click();

  const dialog = page.getByRole('dialog');
  const editedName = `${name} editada`;
  await dialog.getByLabel('Nombre').fill(editedName);
  await dialog.getByRole('button', { name: 'Guardar cambios' }).click();
  await search.fill(editedName);
  await expect(page.getByRole('cell', { name: editedName, exact: true })).toBeVisible();
  await page.reload();
  await page
    .locator('aside nav')
    .getByRole('button', { name: /Personas/ })
    .click();
  await page.getByRole('textbox', { name: 'Buscar personas' }).fill(editedName);
  const persistedCell = page.getByRole('cell', { name: editedName, exact: true });
  await expect(persistedCell).toBeVisible();
  page.once('dialog', (browserDialog) => browserDialog.accept());
  await page
    .getByRole('row', { name: new RegExp(editedName) })
    .getByRole('button', { name: 'Eliminar persona' })
    .click();
  await expect(persistedCell).toHaveCount(0);

  await page.context().clearCookies();
  await page.evaluate(() => sessionStorage.clear());
  await signIn(page, 'e2e-consulta', 'e2e-consulta-segura');
  const status = await page.evaluate(async () => {
    const response = await fetch('/api/personas', {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${sessionStorage.getItem('accessToken') ?? ''}`,
        'X-CSRF-Token': sessionStorage.getItem('csrf') ?? '',
      },
      body: JSON.stringify({ nombre: 'No debe escribirse' }),
    });
    return response.status;
  });
  expect(status).toBe(403);
});

test('almacena, recupera y elimina adjuntos por el backend persistente', async ({ page }) => {
  await signIn(page);
  const result = await page.evaluate(async () => {
    const authorization = `Bearer ${sessionStorage.getItem('accessToken') ?? ''}`;
    const csrf = sessionStorage.getItem('csrf') ?? '';
    const listResponse = await fetch('/api/documentos?page=1&pageSize=10', {
      credentials: 'include',
      headers: { Authorization: authorization },
    });
    const list = (await listResponse.json()) as { rows: { id: string }[] };
    const document = list.rows[0];
    if (!document) throw new Error('No hay documento de prueba en PostgreSQL.');

    const form = new FormData();
    form.append(
      'archivo',
      new Blob(['%PDF-1.4\nPersistent E2E file\n%%EOF'], { type: 'application/pdf' }),
      'persistente.pdf',
    );
    const uploadResponse = await fetch(`/api/archivos/documentos/${document.id}/archivos`, {
      method: 'POST',
      credentials: 'include',
      headers: { Authorization: authorization, 'X-CSRF-Token': csrf },
      body: form,
    });
    const attachment = (await uploadResponse.json()) as { id?: string };
    if (!uploadResponse.ok || !attachment.id)
      return { upload: uploadResponse.status, preview: 0, content: '', deletion: 0 };

    const previewResponse = await fetch(`/api/archivos/${attachment.id}/vista-previa`, {
      credentials: 'include',
      headers: { Authorization: authorization },
    });
    const content = await previewResponse.text();
    const deletionResponse = await fetch(`/api/archivos/${attachment.id}`, {
      method: 'DELETE',
      credentials: 'include',
      headers: { Authorization: authorization, 'X-CSRF-Token': csrf },
    });
    return {
      upload: uploadResponse.status,
      preview: previewResponse.status,
      content,
      deletion: deletionResponse.status,
    };
  });

  expect(result.upload).toBe(201);
  expect(result.preview).toBe(200);
  expect(result.content).toContain('%PDF-1.4');
  expect(result.deletion).toBe(204);
});

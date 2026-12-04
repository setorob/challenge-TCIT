import { test, expect, type APIRequestContext } from '@playwright/test';

const API = 'http://localhost:3101/api/posts';

async function seed(request: APIRequestContext, name: string, description = 'desc') {
  await request.post(API, { data: { name, description } });
}

// Start every test from an empty table.
test.beforeEach(async ({ request }) => {
  const posts: { id: number }[] = await (await request.get(API)).json();
  for (const p of posts) await request.delete(`${API}/${p.id}`);
});

test('creates a post: Crear enables only when both fields are filled', async ({ page }) => {
  await page.goto('/');
  const crear = page.getByRole('button', { name: 'Crear' });
  const name = page.getByLabel('Nombre', { exact: true });

  await expect(crear).toBeDisabled();
  await name.fill('Hola');
  await expect(crear).toBeDisabled();
  await page.getByLabel('Descripción').fill('Mundo');
  await expect(crear).toBeEnabled();

  await crear.click();
  await expect(page.getByText('Post guardado exitosamente.')).toBeVisible();
  await expect(page.getByRole('cell', { name: 'Hola' })).toBeVisible();
  await expect(name).toHaveValue('');
});

test('Crear cannot be pressed again while saving', async ({ page }) => {
  let posts = 0;
  await page.route('**/api/posts', async (route) => {
    if (route.request().method() === 'POST') {
      posts++;
      await new Promise((r) => setTimeout(r, 500)); // slow save
    }
    await route.continue();
  });
  await page.goto('/');
  await page.getByLabel('Nombre', { exact: true }).fill('Lento');
  await page.getByLabel('Descripción').fill('x');
  await page.getByRole('button', { name: 'Crear' }).click();

  await expect(page.getByRole('progressbar', { name: 'Guardando…' })).toBeVisible(); // spinner replaces Crear
  await page.locator('md-filled-button').click({ force: true }); // the hidden button must not submit again
  await expect(page.getByText('Post guardado exitosamente.')).toBeVisible();
  expect(posts).toBe(1);
  await expect(page.getByRole('cell', { name: 'Lento' })).toHaveCount(1);
});

test('filters by name', async ({ page, request }) => {
  await seed(request, 'Manzana');
  await seed(request, 'Pera');
  await page.goto('/');
  await page.getByLabel('Filtro de Nombre').fill('man');
  await page.getByRole('button', { name: 'Buscar' }).click();
  await expect(page.getByRole('cell', { name: 'Manzana' })).toBeVisible();
  await expect(page.getByRole('cell', { name: 'Pera' })).toHaveCount(0);
});

test('deletes a post', async ({ page, request }) => {
  await seed(request, 'Borrame');
  await page.goto('/');
  await page.getByRole('button', { name: 'Eliminar' }).click();
  await expect(page.getByText('Post eliminado exitosamente.')).toBeVisible();
  await expect(page.getByText('No hay información')).toBeVisible();
});

test('shows a problem page instead of the table when the API fails', async ({ page }) => {
  await page.route('**/api/posts', (route) =>
    route.fulfill({ status: 500, json: { error: 'internal server error' } }));
  await page.goto('/');
  await expect(page.getByText(/El sitio presenta problemas/)).toBeVisible();
  await expect(page.getByRole('table')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Crear' })).toHaveCount(0);
});

test.describe('on a phone', () => {
  test.use({ viewport: { width: 375, height: 740 } });

  test('fits the screen without horizontal scrolling', async ({ page, request }) => {
    await seed(request, 'unnombremuylargosinespaciosquepodriadesbordarlapantalla', 'descripción');
    await page.goto('/');
    await expect(page.getByRole('cell', { name: /unnombremuylargo/ })).toBeVisible();
    await expect(page.locator('thead')).toBeHidden(); // rows are shown as cards
    const overflow = await page.evaluate(() =>
      document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(0);
    // Full-width button: as wide as the text fields above it (measured on the Material components).
    const crear = await page.locator('md-filled-button').boundingBox();
    const field = await page.locator('md-outlined-text-field').last().boundingBox(); // Descripción
    expect(crear!.width).toBeCloseTo(field!.width, 0);
  });
});

import { describe, it, expect, vi, afterEach } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { Provider } from 'react-redux';
import { makeStore } from './store';
import App from './App';
import { toast } from 'sonner';

type Reply = { status: number; body?: unknown };

// A fetch mock: each call takes the next reply; a reply can be a promise to control timing.
function mockFetch(...replies: (Reply | Promise<Reply>)[]) {
  const fetch = vi.fn(async () => {
    const { status, body } = await replies.shift()!;
    return { ok: status < 400, status, json: async () => body } as Response;
  });
  vi.stubGlobal('fetch', fetch);
  return fetch;
}

function deferred() {
  let resolve!: (r: Reply) => void;
  return { promise: new Promise<Reply>((r) => { resolve = r; }), resolve };
}

const renderApp = () => render(<Provider store={makeStore()}><App /></Provider>);
// Locators look inside the Material components' shadow DOM (the real <button>/<input>).
const button = (name: string) => page.getByRole('button', { name, exact: true });
const field = (label: string) => page.getByLabelText(label, { exact: true });
const spinner = (label: string) => page.getByRole('progressbar', { name: label });

const post = { id: 1, name: 'Hola', description: 'Mundo' };

afterEach(() => {
  vi.unstubAllGlobals();
  toast.dismiss(); // Sonner keeps toasts in module state across renders
});

describe('loading the list', () => {
  it('shows a loading message, then the posts', async () => {
    const list = deferred();
    mockFetch(list.promise);
    await renderApp();
    await expect.element(page.getByRole('status')).toHaveTextContent('Cargando…');
    list.resolve({ status: 200, body: [post] });
    await expect.element(page.getByText('Hola')).toBeVisible();
  });

  it('shows an empty-table message when there are no posts', async () => {
    mockFetch({ status: 200, body: [] });
    await renderApp();
    await expect.element(page.getByText('No hay información')).toBeVisible();
    await expect.element(page.getByText('Crea el primer post con el formulario de abajo.')).toBeVisible();
  });

  it('enables Buscar only when the search would change the filter', async () => {
    mockFetch({ status: 200, body: [post] });
    await renderApp();
    await expect.element(page.getByText('Hola')).toBeVisible();
    await expect.element(button('Buscar')).toBeDisabled(); // empty field, no filter
    await field('Filtro de Nombre').fill('   ');
    await expect.element(button('Buscar')).toBeDisabled(); // only spaces: same as empty
    await field('Filtro de Nombre').fill('Ho');
    await expect.element(button('Buscar')).toBeEnabled();
    await button('Buscar').click();
    await expect.element(button('Buscar')).toBeDisabled(); // "Ho" is already applied
    await field('Filtro de Nombre').fill('H');
    await expect.element(button('Buscar')).toBeEnabled();
    await field('Filtro de Nombre').fill('');
    await expect.element(button('Buscar')).toBeEnabled(); // empty again would remove the applied filter
  });

  it('shows a different empty state when the filter matches nothing, with a way back to all posts', async () => {
    mockFetch({ status: 200, body: [post] });
    await renderApp();
    await field('Filtro de Nombre').fill('nada');
    await button('Buscar').click();
    await expect.element(page.getByText('No hay posts con ese nombre')).toBeVisible();
    await expect.element(page.getByText('No hay información')).not.toBeInTheDocument();

    await button('Ver todos los posts').click();
    await expect.element(page.getByText('Hola')).toBeVisible();
    await expect.element(field('Filtro de Nombre')).toHaveValue(''); // the field is emptied too
  });

  it('shows a problem message instead of the table when loading fails, and can retry', async () => {
    mockFetch({ status: 500, body: { error: 'internal server error' } }, { status: 200, body: [post] });
    await renderApp();
    await expect.element(page.getByText(/presenta problemas/)).toBeVisible();
    await expect.element(page.getByRole('table')).not.toBeInTheDocument();
    await expect.element(button('Crear')).not.toBeInTheDocument();

    await button('Reintentar').click();
    await expect.element(page.getByText('Hola')).toBeVisible();
  });

  it('treats an unreachable server as a failure', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
    await renderApp();
    await expect.element(page.getByText(/presenta problemas/)).toBeVisible();
  });
});

describe('creating a post', () => {
  it('keeps Crear disabled until both fields have text', async () => {
    mockFetch({ status: 200, body: [] });
    await renderApp();
    await expect.element(button('Crear')).toBeDisabled();
    await field('Nombre').fill('Hola');
    await expect.element(button('Crear')).toBeDisabled();
    await field('Descripción').fill('   ');
    await expect.element(button('Crear')).toBeDisabled();
    await field('Descripción').fill('Mundo');
    await expect.element(button('Crear')).toBeEnabled();
  });

  it('disables the form while saving, then shows a toast and the new row', async () => {
    const save = deferred();
    const fetch = mockFetch({ status: 200, body: [] }, save.promise);
    await renderApp();
    await field('Nombre').fill('Hola');
    await field('Descripción').fill('Mundo');
    await button('Crear').click();

    await expect.element(spinner('Guardando…')).toBeVisible();
    await expect.element(field('Nombre')).toBeDisabled();
    expect(fetch).toHaveBeenCalledTimes(2);

    save.resolve({ status: 201, body: post });
    await expect.element(page.getByText('Post guardado exitosamente.')).toBeVisible();
    await expect.element(page.getByRole('table').getByText('Hola')).toBeVisible();
    await expect.element(field('Nombre')).toHaveValue('');
    await expect.element(button('Crear')).toBeDisabled();
  });

  it('closes a toast with its X button', async () => {
    mockFetch({ status: 200, body: [] }, { status: 201, body: post });
    await renderApp();
    await field('Nombre').fill('Hola');
    await field('Descripción').fill('Mundo');
    await button('Crear').click();
    await expect.element(page.getByText('Post guardado exitosamente.')).toBeVisible();

    await button('Cerrar notificación').click();
    await expect.element(page.getByText('Post guardado exitosamente.')).not.toBeInTheDocument();
  });

  it('submits with Enter from a text field', async () => {
    mockFetch({ status: 200, body: [] }, { status: 201, body: post });
    await renderApp();
    await field('Nombre').fill('Hola');
    await field('Descripción').fill('Mundo');
    await userEvent.keyboard('{Enter}');
    await expect.element(page.getByText('Post guardado exitosamente.')).toBeVisible();
  });

  it('shows an error toast and keeps the input when saving fails', async () => {
    mockFetch({ status: 200, body: [] }, { status: 500, body: { error: 'internal server error' } });
    await renderApp();
    await field('Nombre').fill('Hola');
    await field('Descripción').fill('Mundo');
    await button('Crear').click();
    await expect.element(page.getByText('No se pudo guardar el post: internal server error.')).toBeVisible();
    await expect.element(field('Nombre')).toHaveValue('Hola');
  });
});

describe('deleting a post', () => {
  it('disables Eliminar while deleting, then removes the row with a toast', async () => {
    const del = deferred();
    mockFetch({ status: 200, body: [post] }, del.promise);
    await renderApp();
    await button('Eliminar').click();
    await expect.element(spinner('Eliminando…')).toBeVisible();

    del.resolve({ status: 200, body: post });
    await expect.element(page.getByText('Post eliminado exitosamente.')).toBeVisible();
    await expect.element(page.getByText('No hay información')).toBeVisible();
  });

  it('shows an error toast and keeps the row when deleting fails', async () => {
    mockFetch({ status: 200, body: [post] }, { status: 404, body: { error: 'post not found' } });
    await renderApp();
    await button('Eliminar').click();
    await expect.element(page.getByText('No se pudo eliminar el post: post not found.')).toBeVisible();
    await expect.element(button('Eliminar')).toBeEnabled();
  });
});

describe('row animations', () => {
  const rowOf = (name: string) => page.getByRole('row').filter({ hasText: name });

  it('plays an enter animation on a newly created row, once', async () => {
    mockFetch({ status: 200, body: [post] }, { status: 201, body: { id: 2, name: 'Nuevo', description: 'x' } });
    await renderApp();
    await field('Nombre').fill('Nuevo');
    await field('Descripción').fill('x');
    await button('Crear').click();
    await expect.element(rowOf('Nuevo')).toHaveClass('row-enter');
    await expect.element(rowOf('Nuevo')).not.toHaveClass('row-enter'); // cleared when the animation ends
    await expect.element(rowOf('Hola')).not.toHaveClass('row-enter'); // existing rows don't animate
  });

  it('fades a deleted row out before removing it', async () => {
    mockFetch({ status: 200, body: [post] }, { status: 200, body: post });
    await renderApp();
    await button('Eliminar').click();
    await expect.element(rowOf('Hola')).toHaveClass('row-leave'); // still on screen, fading out
    await expect.element(page.getByText('No hay información')).toBeVisible(); // removed after the animation
    await expect.element(button('Crear')).toBeInTheDocument();
  });
});

describe('Crear and Eliminar block each other', () => {
  it('disables Eliminar while a post is being saved', async () => {
    const save = deferred();
    mockFetch({ status: 200, body: [post] }, save.promise);
    await renderApp();
    await field('Nombre').fill('Nuevo');
    await field('Descripción').fill('x');
    await button('Crear').click();
    await expect.element(spinner('Guardando…')).toBeVisible();
    await expect.element(button('Eliminar')).toBeDisabled();

    save.resolve({ status: 201, body: { id: 2, name: 'Nuevo', description: 'x' } });
    await expect.element(page.getByText('Post guardado exitosamente.')).toBeVisible();
    await expect.element(button('Eliminar').first()).toBeEnabled();
  });

  it('disables Crear while a post is being deleted', async () => {
    const del = deferred();
    mockFetch({ status: 200, body: [post] }, del.promise);
    await renderApp();
    await field('Nombre').fill('Nuevo');
    await field('Descripción').fill('x');
    await expect.element(button('Crear')).toBeEnabled();

    await button('Eliminar').click();
    await expect.element(spinner('Eliminando…')).toBeVisible();
    await expect.element(button('Crear')).toBeDisabled();

    del.resolve({ status: 200, body: post });
    await expect.element(page.getByText('Post eliminado exitosamente.')).toBeVisible();
    await expect.element(button('Crear')).toBeEnabled();
  });
});

describe('pagination', () => {
  const many = (n: number) => Array.from({ length: n }, (_, i) => ({ id: i + 1, name: `Post ${i + 1}`, description: 'x' }));

  it('shows 5 posts per page and moves between pages', async () => {
    mockFetch({ status: 200, body: many(7) });
    await renderApp();
    await expect.element(page.getByText('1–5 de 7')).toBeVisible();
    await expect.element(page.getByText('Página 1 de 2')).toBeVisible();
    await expect.element(page.getByText('Post 5', { exact: true })).toBeVisible();
    await expect.element(page.getByText('Post 6', { exact: true })).not.toBeInTheDocument();
    await expect.element(button('Página anterior')).toBeDisabled();

    await button('Página siguiente').click();
    await expect.element(page.getByText('6–7 de 7')).toBeVisible();
    await expect.element(page.getByText('Post 6', { exact: true })).toBeVisible();
    await expect.element(page.getByText('Post 1', { exact: true })).not.toBeInTheDocument();
    await expect.element(button('Página siguiente')).toBeDisabled();

    await button('Página anterior').click();
    await expect.element(page.getByText('Post 1', { exact: true })).toBeVisible();
  });

  it('locks pagination, search and the other rows while a post is being deleted', async () => {
    const del = deferred();
    mockFetch({ status: 200, body: many(7) }, del.promise);
    await renderApp();
    await field('Filtro de Nombre').fill('Post'); // typed but not searched yet: shows the X
    await page.getByRole('button', { name: 'Eliminar', exact: true }).first().click();

    await expect.element(spinner('Eliminando…')).toBeVisible();
    const others = page.getByRole('button', { name: 'Eliminar', exact: true });
    expect(others.elements()).toHaveLength(4);
    for (const other of others.elements()) expect(other).toBeDisabled();
    await expect.element(button('Página siguiente')).toBeDisabled();
    await expect.element(button('Buscar')).toBeDisabled();
    await expect.element(button('Limpiar filtro')).toBeDisabled();

    del.resolve({ status: 200, body: many(7)[0] });
    await expect.element(page.getByText('Post eliminado exitosamente.')).toBeVisible();
    await expect.element(button('Página siguiente')).toBeEnabled();
    await expect.element(button('Buscar')).toBeEnabled();
    await expect.element(button('Limpiar filtro')).toBeEnabled();
    await expect.element(page.getByRole('button', { name: 'Eliminar', exact: true }).first()).toBeEnabled();
  });

  it('fades/collapses the controls out at 5 posts and back in past 5', async () => {
    mockFetch(
      { status: 200, body: many(6) },
      { status: 200, body: many(6)[0] },                              // delete → 5 posts
      { status: 201, body: { id: 7, name: 'Nuevo', description: 'x' } }, // create → 6 posts
    );
    await renderApp();
    const nav = page.getByRole('navigation', { name: 'Paginación' });
    const barHeight = () => (document.querySelector('.pagination-wrap') as HTMLElement).getBoundingClientRect().height;
    await expect.element(nav).toBeVisible();
    expect(barHeight()).toBeGreaterThan(0);

    await page.getByRole('button', { name: 'Eliminar', exact: true }).first().click();
    await expect.element(page.getByText('Post eliminado exitosamente.')).toBeVisible();
    await expect.element(nav).not.toBeInTheDocument(); // hidden from screen readers right away
    await expect.poll(barHeight).toBe(0);              // and collapsed once the animation ends

    await field('Nombre').fill('Nuevo');
    await field('Descripción').fill('x');
    await button('Crear').click();
    await expect.element(nav).toBeVisible();
    await expect.poll(barHeight).toBeGreaterThan(40);
  });

  it('hides the controls when everything fits on one page', async () => {
    mockFetch({ status: 200, body: many(5) });
    await renderApp();
    await expect.element(page.getByText('Post 5', { exact: true })).toBeVisible();
    await expect.element(page.getByRole('navigation', { name: 'Paginación' })).not.toBeInTheDocument();
  });

  it('filters across all pages, not only the visible one', async () => {
    mockFetch({ status: 200, body: many(7) });
    await renderApp();
    await field('Filtro de Nombre').fill('Post 7'); // Post 7 is on page 2
    await button('Buscar').click();
    await expect.element(page.getByText('Post 7', { exact: true })).toBeVisible();
    await expect.element(page.getByRole('navigation', { name: 'Paginación' })).not.toBeInTheDocument();
  });

  it('goes back a page when the only post on the last page is deleted', async () => {
    mockFetch({ status: 200, body: many(6) }, { status: 200, body: many(6)[5] });
    await renderApp();
    await button('Página siguiente').click();
    await button('Eliminar').click();
    await expect.element(page.getByText('Post eliminado exitosamente.')).toBeVisible();
    await expect.element(page.getByText('Post 1', { exact: true })).toBeVisible();
    await expect.element(page.getByRole('navigation', { name: 'Paginación' })).not.toBeInTheDocument();
  });

  it('shows the last page after creating a post, so the new post is visible', async () => {
    mockFetch({ status: 200, body: many(5) }, { status: 201, body: { id: 6, name: 'Nuevo', description: 'x' } });
    await renderApp();
    await field('Nombre').fill('Nuevo');
    await field('Descripción').fill('x');
    await button('Crear').click();
    await expect.element(page.getByText('Página 2 de 2')).toBeVisible();
    await expect.element(page.getByRole('table').getByText('Nuevo')).toBeVisible();
  });
});

describe('filtering', () => {
  it('shows only posts whose name matches', async () => {
    mockFetch({ status: 200, body: [post, { id: 2, name: 'Chao', description: 'x' }] });
    await renderApp();
    await field('Filtro de Nombre').fill('cha');
    await button('Buscar').click();
    await expect.element(page.getByText('Hola')).not.toBeInTheDocument();
    await expect.element(page.getByText('Chao')).toBeVisible();
  });

  it('clears the filter with the X button, showing all posts again', async () => {
    mockFetch({ status: 200, body: [post, { id: 2, name: 'Chao', description: 'x' }] });
    await renderApp();
    await expect.element(button('Limpiar filtro')).not.toBeInTheDocument(); // only shown when there is text
    await field('Filtro de Nombre').fill('cha');
    await button('Buscar').click();
    await expect.element(page.getByText('Hola')).not.toBeInTheDocument();

    await button('Limpiar filtro').click();
    await expect.element(field('Filtro de Nombre')).toHaveValue('');
    await expect.element(page.getByText('Hola')).toBeVisible();
    await expect.element(button('Limpiar filtro')).not.toBeInTheDocument();
  });
});

describe('table height (desktop)', () => {
  const many = (n: number) => Array.from({ length: n }, (_, i) => ({ id: i + 1, name: `Post ${i + 1}`, description: 'x' }));
  const tableHeight = () => (page.getByRole('table').element() as HTMLElement).getBoundingClientRect().height;

  it('keeps the height of a full page when a page has fewer rows, or none', async () => {
    await page.viewport(1000, 900); // the default test viewport is phone-sized (cards layout)
    mockFetch({ status: 200, body: many(7) });
    await renderApp();
    await expect.element(page.getByText('Post 5', { exact: true })).toBeVisible();
    const full = tableHeight(); // page 1: 5 rows

    await button('Página siguiente').click(); // page 2: 2 rows
    await expect.element(page.getByText('Post 7', { exact: true })).toBeVisible();
    expect(Math.abs(tableHeight() - full)).toBeLessThanOrEqual(1);

    await field('Filtro de Nombre').fill('nada');
    await button('Buscar').click(); // no rows: "No hay posts con ese nombre"
    await expect.element(page.getByText('No hay posts con ese nombre')).toBeVisible();
    expect(Math.abs(tableHeight() - full)).toBeLessThanOrEqual(1);
    // padding rows are invisible to screen readers: only header + the empty-state row
    expect(page.getByRole('row').elements()).toHaveLength(2);
  });
});

describe('table columns (desktop)', () => {
  it('keeps column widths fixed, cuts off long text, and shows the full record on hover', async () => {
    await page.viewport(1000, 700); // the default test viewport is phone-sized (cards layout)
    const long = 'palabra '.repeat(30).trim();
    mockFetch({ status: 200, body: [post, { id: 2, name: long, description: long }] });
    await renderApp();

    const shortCell = page.getByRole('cell', { name: 'Hola', exact: true });
    const longCell = page.getByRole('cell', { name: long, exact: true }).first();
    await expect.element(longCell).toBeVisible();

    const short = shortCell.element() as HTMLElement;
    const cut = longCell.element() as HTMLElement;
    const a = cut.getBoundingClientRect();
    const b = short.getBoundingClientRect();
    expect(Math.abs(a.width - b.width)).toBeLessThanOrEqual(1); // same column width (±1px rounding)
    expect(Math.abs(a.height - b.height)).toBeLessThanOrEqual(1); // still one line: row height unchanged
    expect(cut.scrollWidth).toBeGreaterThan(cut.clientWidth); // text is cut off
    expect(cut.closest('tr')!.title).toBe(`Nombre: ${long}\nDescripción: ${long}`); // hover tooltip
  });
});

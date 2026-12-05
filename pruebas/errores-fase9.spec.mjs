// Fase 9 (5-dic-2026) · Ningún error técnico llega al cliente. Cuando el servidor responde incompleto, se cae la red o algo
// falla por dentro, la persona lee qué pasó en palabras simples y tiene «Reintentar»: nunca «Cannot read properties of
// undefined…», «Failed to fetch» ni «HTTP 500». Vale en Studio, en Mi cuenta y en el panel de escucha. Además, «Conexiones
// de IA» ya no usa las ventanas del navegador. Las respuestas del servidor se simulan (recorrido-datos.mjs).
import { test, expect } from '@playwright/test';
import { montar } from './recorrido-datos.mjs';

const TECNICO = /Cannot read|undefined|Failed to fetch|TypeError|HTTP \d|is not a function|\[object/;
const T = 'b'.repeat(32);
const sinVentanas = (page) => page.on('dialog', (d) => { throw new Error('ventana del navegador: ' + d.message()); });

test('El ayudante distingue lo técnico de lo que el servidor dice en simple', async ({ page }) => {
  await montar(page); await page.goto('/panel/?lang=es#/inicio'); await page.waitForFunction(() => !!window.CWError);
  const r = await page.evaluate(() => ({
    codigo: CWError.texto(new TypeError("Cannot read properties of undefined (reading 'estilo')")),
    red: CWError.texto(new TypeError('Failed to fetch')),
    http: CWError.texto(new Error('HTTP 500'), 'No se pudo aprobar. Inténtalo otra vez.'),
    servidor: CWError.texto(Object.assign(new Error('Tu plan no incluye reels con voz.'), { status: 402 })),
    base: CWError.texto(new Error('duplicate key value violates unique constraint "cli_posts_pkey"')),
    vacio: CWError.texto(new Error('')),
  }));
  expect(r.codigo).toBe('Algo no cargó bien. Inténtalo otra vez.');
  expect(r.red).toBe('No pudimos conectar. Revisa tu internet e inténtalo otra vez.');
  expect(r.http).toBe('No se pudo aprobar. Inténtalo otra vez.');
  expect(r.servidor).toBe('Tu plan no incluye reels con voz.');            // lo que el servidor explica pasa tal cual
  expect(r.base).toBe('Algo no cargó bien. Inténtalo otra vez.');
  expect(r.vacio).toBe('Algo no cargó bien. Inténtalo otra vez.');
});

test('Studio: si «Tu marca» llega incompleta, se lee un mensaje humano con «Reintentar» y al reintentar carga', async ({ page }) => {
  let roto = true;
  await montar(page, { cambios: { cuenta: { marca: () => (roto ? {} : undefined) } } });   // undefined = la respuesta normal
  await page.goto('/panel/?lang=es#/marca');
  const caja = page.locator('.no-cargo');
  await expect(caja).toContainText('No pudimos cargar esta pantalla');
  await expect(page.locator('#app')).not.toContainText(TECNICO);
  await expect(page.locator('aside.lado a[href="#/inicio"], nav.movil-nav a[href="#/inicio"]').first()).toBeAttached();   // el menú sigue: no queda atrapada
  roto = false;
  await caja.getByRole('button', { name: 'Reintentar' }).click();
  await expect(page.locator('#app[data-v="marca"] h1')).toHaveText('Tu marca');
});

test('Studio: sin internet al guardar, el aviso habla de la conexión y no dice «Failed to fetch»', async ({ page }) => {
  await montar(page);
  await page.goto('/panel/?lang=es#/semana');
  await expect(page.locator('#semGuardar')).toBeVisible();
  await page.route('**/functions/v1/cuenta-cliente', (r) => ((r.request().postDataJSON() || {}).accion === 'semana_guardar' ? r.abort('internetdisconnected') : r.fallback()));
  await page.locator('#semGuardar').click();
  await expect(page.locator('#semMsg')).toContainText('No pudimos conectar');
  await expect(page.locator('#semMsg')).not.toContainText(TECNICO);
});

test('Studio en inglés: el mensaje humano también sale en inglés', async ({ page }) => {
  await montar(page, { cambios: { cuenta: { estado: {} } } });
  await page.goto('/panel/?lang=en#/estado');
  await expect(page.locator('.no-cargo')).toContainText('We could not load this screen');
  await expect(page.locator('.no-cargo')).toContainText('Try again');
  await expect(page.locator('#app')).not.toContainText(TECNICO);
});

test('Mi cuenta: una pestaña que llega incompleta no se queda cargando: mensaje humano y «Reintentar»', async ({ page }) => {
  let roto = true;
  await montar(page, { cambios: { cuenta: { conexiones: () => (roto ? {} : undefined) } } });
  await page.goto('/cuenta/?lang=es#conexiones');
  const s = page.locator('section[data-v="conexiones"]');
  await expect(s.locator('.no-cargo')).toContainText('No pudimos cargar esta parte');
  await expect(s).not.toContainText(TECNICO);
  await expect(s.locator('.cargando')).toHaveCount(0);
  roto = false;
  await s.getByRole('button', { name: 'Reintentar' }).click();
  await expect(s.locator('.canal').first()).toBeVisible();
});

test('Mi cuenta: si el servidor falla al abrir, no saca a la persona ni pierde su enlace: lo dice y reintenta', async ({ page }) => {
  let caido = true;
  await montar(page, { cambios: { cuenta: { inicio: () => (caido ? { __status: 503, json: {} } : undefined) } } });
  await page.goto('/cuenta/?lang=es');
  await expect(page.locator('#vCargando')).toContainText('No pudimos abrir tu cuenta');
  await expect(page.locator('#vEntrar')).toBeHidden();                                         // no la manda a ingresar de nuevo
  expect(await page.evaluate(() => sessionStorage.getItem('cw-cuenta-token'))).toBeTruthy();   // el enlace sigue ahí
  caido = false;
  await page.locator('#vCargando').getByRole('button', { name: 'Reintentar' }).click();
  await expect(page.locator('section[data-v="inicio"] h1')).toContainText('Hola');
});

test('Mi cuenta · Conexiones de IA: revocar se confirma dentro de la página, sin ventanas del navegador', async ({ page }) => {
  sinVentanas(page);
  const pedidos = [];
  await montar(page, { sesion: true, pedidos });
  await page.goto('/cuenta/?lang=es#ia');
  await page.locator('[data-ia-revocar]').first().click();
  const d = page.locator('#dlg');
  await expect(d).toContainText('¿Revocar esta conexión?');
  await d.getByRole('button', { name: 'Cancelar' }).click();
  await expect(d).toBeHidden();
  expect(pedidos).not.toContain('api:ia_revocar');
  await page.locator('[data-ia-revocar]').first().click();
  await d.getByRole('button', { name: 'Revocar' }).click();
  await expect.poll(() => pedidos.includes('api:ia_revocar')).toBe(true);
});

test('Panel de escucha: si los datos llegan incompletos no se queda en «Abriendo el panel…»: lo dice y reintenta', async ({ page }) => {
  let roto = true;
  await montar(page, { cambios: { panel: { datos: () => (roto ? {} : undefined) } } });
  await page.goto(`/escucha/#t=${T}`);
  const c = page.locator('#vCargando');
  await expect(c).toContainText('No pudimos abrir el panel');
  await expect(c).not.toContainText(TECNICO);
  roto = false;
  await c.getByRole('button', { name: 'Reintentar' }).click();
  await expect(page.locator('#vPanel')).toBeVisible();
  await expect(page.locator('#famBox .fam').first()).toBeVisible();
});

test('Panel de escucha: una acción que falla por dentro no muestra «HTTP 500»', async ({ page }) => {
  await montar(page);
  await page.route('**/functions/v1/app-cliente', (r) => ((r.request().postDataJSON() || {}).accion === 'aprobar' ? r.fulfill({ status: 500, json: {} }) : r.fallback()));
  await page.goto(`/escucha/#t=${T}`);
  await page.waitForSelector('#famBox .fam');
  await page.locator('#tabs [data-tab="casos"]').click();
  await page.locator('#kanban [data-accion="aprobar"]').first().click();
  await expect(page.locator('#toasts')).toContainText('Inténtalo otra vez');
  await expect(page.locator('#toasts')).not.toContainText(TECNICO);
});

// Revisión del 4-dic · Fase 3: el panel de sentimiento se entiende. Familias que se tocan y muestran los mensajes exactos
// (canal y fecha), cómo cambian en el tiempo y por canal, la conversación con las respuestas de la propia cuenta como
// contexto, «¿Cómo se calcula?», el botón «Actualizar» y «Traer comentarios anteriores» por red (Facebook listo y apagado).
// Las respuestas del servidor se simulan (sentimiento-datos.mjs).
import { test, expect } from '@playwright/test';
import { servidor } from './sentimiento-datos.mjs';

const T = 'b'.repeat(32);
async function abrir(page, opciones) {
  const s = servidor(opciones);
  await page.route('**/functions/v1/**', s.responder);
  await page.goto(`/escucha/#t=${T}`);
  await page.waitForSelector('#vPanel:not(.oculto)');
  await page.waitForSelector('#famBox .fam');
  return s;
}

test('Familias: las cinco con su cuenta, y al tocar una se ven los mensajes exactos con canal y fecha', async ({ page }) => {
  await abrir(page);
  const n = async (k) => (await page.locator(`.fam[data-fam="${k}"] .f-n`).innerText()).split('·')[0].trim();
  expect([await n('promotor'), await n('compra'), await n('interes'), await n('neutra'), await n('queja')]).toEqual(['4', '4', '5', '4', '3']);
  await page.locator('.fam[data-fam="interes"]').click();
  const hoja = page.locator('#hoja');
  await expect(hoja).toBeVisible();
  await expect(hoja.locator('h3')).toHaveText('Interés');
  await expect(hoja).toContainText('5 mensajes');
  await expect(hoja).toContainText('Cómo cambia en el tiempo');
  await expect(hoja).toContainText('Por canal');
  await expect(hoja.locator('.h-canal')).toHaveCount(4);
  await expect(hoja.locator('.h-msg')).toHaveCount(5);
  const primero = hoja.locator('.h-msg').first();
  await expect(primero).toContainText('¿Hacen envíos a domicilio en Quito?');
  await expect(primero).toContainText('Instagram · comentario');
  await expect(primero).toContainText(/\d{1,2} (ene|feb|mar|abr|may|jun|jul|ago|sep|sept|oct|nov|dic)\.? · \d{1,2}:\d{2}/);
  // Filtrar todo el panel por la familia, y quitarlo.
  await hoja.locator('[data-fam-filtro]').click();
  await expect(page.locator('#activos')).toContainText('Familia: Interés');
  await expect(hoja.locator('[data-fam-filtro]')).toContainText('Quitar el filtro');
  await page.keyboard.press('Escape');
  await expect(page.locator('#veloS')).not.toHaveClass(/on/);
  await expect(page.locator('#bConv')).toHaveText('5');
});

test('La conversación exacta: la respuesta de la propia cuenta se ve como contexto y no cuenta como cliente', async ({ page }) => {
  const s = await abrir(page);
  await page.locator('.fam[data-fam="interes"]').click();
  await page.locator('#hoja .h-msg').first().locator('[data-hilo-en]').click();
  const conv = page.locator('#hoja .h-msg').first().locator('.conv');
  await expect(conv.locator('.bu')).toHaveCount(3);
  await expect(conv.locator('.bu.c')).toContainText('@cafeprueba · tu cuenta');
  await expect(conv.locator('.bu.este')).toContainText('¿Hacen envíos a domicilio en Quito?');
  await expect(page.locator('#hoja .h-nota')).toContainText('como contexto');
  expect(s.pedidos.some((p) => p.accion === 'hilo' && p.id === 1)).toBe(true);
  // Los mensajes del panel siguen siendo solo los de clientes.
  await page.keyboard.press('Escape');
  await expect(page.locator('#kpis')).toContainText('20 mensajes');
  // Desde «Conversaciones», cualquier mensaje abre su conversación.
  await page.evaluate(() => irA('conv'));
  await page.locator('#convLista .msg[data-hilo]').first().click();
  await expect(page.locator('#hoja h3')).toHaveText('Conversación');
  await expect(page.locator('#hoja .conv .bu')).toHaveCount(3);
  await page.keyboard.press('Escape');
  // En el detalle de un caso, lo que respondió el equipo también se ve como de la cuenta.
  await page.evaluate(() => irA('casos'));
  await page.locator('.tarjeta[data-caso]').first().click();
  await expect(page.locator('#conv .bu.c')).toContainText('Tu equipo · tu cuenta');
});

test('«¿Cómo se calcula?» en simple: el promedio, con cuántos mensajes, el aviso de muestra chica y las familias', async ({ page }) => {
  await abrir(page);
  await expect(page.locator('#kpis .kpi', { hasText: 'Índice de sentimiento' })).toContainText('promedio de 20 mensajes');   // (N14) las cifras que piden acción van primero
  await page.locator('#kpis [data-calculo]').click();
  const hoja = page.locator('#hoja');
  await expect(hoja.locator('h3')).toHaveText('¿Cómo se calcula?');
  await expect(hoja).toContainText('nota de 0 a 100');
  await expect(hoja).toContainText('promedio');
  await expect(hoja.locator('.c-hoy')).toContainText('59');
  await expect(hoja.locator('.c-hoy')).toContainText('20');
  await expect(hoja.locator('.c-aviso')).toContainText('Son pocos mensajes (20)');
  await expect(hoja.locator('.c-fams li')).toHaveCount(5);
  await expect(hoja.locator('.c-fams li').first()).toContainText('Queja');
  await expect(hoja).toContainText('respuestas de tu propia cuenta');
  await expect(hoja).toContainText('cada 5 segundos');
  // También desde la caja de familias.
  await hoja.locator('[data-cerrar-hoja]').click();
  await page.locator('#famBox [data-calculo]').click();
  await expect(hoja.locator('h3')).toHaveText('¿Cómo se calcula?');
});

test('«Actualizar» pide los comentarios nuevos y recarga el panel', async ({ page }) => {
  const s = await abrir(page);
  await expect(page.locator('#btnActualizar')).toBeVisible();
  const antes = s.pedidos.filter((p) => p.accion === 'datos' && !p.cambios_desde).length;
  await page.locator('#btnActualizar').click();
  await expect(page.locator('#toasts')).toContainText('Todo al día');
  expect(s.pedidos.filter((p) => p.accion === 'actualizar')).toHaveLength(1);
  expect(s.pedidos.filter((p) => p.accion === 'datos' && !p.cambios_desde).length).toBe(antes + 1);
  await expect(page.locator('#btnActualizar')).toBeEnabled();
});

test('Comentarios de tus redes: «Traer comentarios anteriores» dice qué encontró; Facebook queda listo y apagado', async ({ page }) => {
  const s = await abrir(page);
  const ig = page.locator('.red[data-red="instagram"]'), fb = page.locator('.red[data-red="facebook"]');
  await expect(ig).toContainText('Leyendo');
  await expect(ig).toContainText('revisamos 50 publicaciones de los últimos 60 días y encontramos 14 comentarios');
  await expect(ig).toContainText('La red dice que hay 19, pero solo deja leer 17');
  await expect(fb).toContainText('falta un permiso que Facebook está revisando');
  await expect(fb.locator('button')).toHaveCount(0);
  await ig.locator('[data-traer="instagram"]').click();
  await expect(ig.locator('.r-res')).toContainText('Revisamos 50 publicaciones de los últimos 60 días y encontramos 16 comentarios: 2 nuevos y 14 que ya estaban');
  expect(s.pedidos.filter((p) => p.accion === 'traer_comentarios' && p.red === 'instagram')).toHaveLength(1);
  expect(s.pedidos.some((p) => p.accion === 'traer_comentarios' && p.red === 'facebook')).toBe(false);
});

test('Con la hoja abierta nada se sale de la pantalla', async ({ page }) => {
  await abrir(page);
  await page.locator('.fam[data-fam="queja"]').click();
  await expect(page.locator('#hoja')).toBeVisible();
  const d = await page.evaluate(() => ({ doc: document.documentElement.scrollWidth, vista: window.innerWidth, hoja: document.querySelector('#hoja').scrollWidth, ancho: document.querySelector('#hoja').clientWidth }));
  expect(d.doc).toBeLessThanOrEqual(d.vista + 1);
  expect(d.hoja).toBeLessThanOrEqual(d.ancho + 1);
});

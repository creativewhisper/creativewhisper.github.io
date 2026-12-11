// Fase 9 (5-dic-2026) · Una sola cabecera y un título principal por pantalla. Dentro de Mi cuenta el panel de escucha ya no
// repite su cabecera («Digital Whisper · Panel de gerencia», el nombre, el asistente): queda una barra con «En vivo» y
// «Actualizar», con la misma letra de Mi cuenta. En «Contenido» se ve solo el contenido y la tarjeta de cantidades va plegada;
// en «Conversaciones» no se repite la pestaña «Contenido». Las pestañas de Mi cuenta van en una fila y, en el celular, la
// cabecera ocupa dos filas y la ayuda vive en la barra de pestañas (sin botón flotante encima del texto).
// Las respuestas del servidor se simulan (recorrido-datos.mjs).
import { test, expect } from '@playwright/test';
import { montar } from './recorrido-datos.mjs';

const T = 'b'.repeat(32);
const marcoDe = (page) => page.frameLocator('section[data-v="panel"] iframe');
// Los títulos principales que una persona (o un lector de pantalla) encuentra: los de la página y los del panel de adentro.
async function titulos(page) {
  const ver = () => [...document.querySelectorAll('h1')].filter((e) => e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden').map((e) => e.textContent.trim());
  const fuera = await page.evaluate(ver), f = page.frames().find((x) => x !== page.mainFrame() && /\/escucha\//.test(x.url()));
  return [...fuera, ...(f ? await f.evaluate(ver) : [])];
}

test('Mi cuenta → Conversaciones: el panel va sin su cabecera, con una sola barra, y no repite «Contenido»', async ({ page }) => {
  await montar(page);
  await page.goto('/cuenta/?lang=es#panel');
  const m = marcoDe(page);
  await expect(m.locator('#vPanel')).toBeVisible();
  await expect(m.locator('.tit h1')).toBeHidden();                                   // «Digital Whisper · Panel de gerencia» ya no se apila
  await expect(m.locator('#logo')).toBeHidden(); await expect(m.locator('#nombreCuenta')).toBeHidden(); await expect(m.locator('#boscoChip')).toBeHidden();
  await expect(m.locator('#btnActualizar')).toBeVisible();                           // lo útil de la barra sigue
  await expect(m.locator('#btnHablar')).toBeVisible();
  await expect(m.locator('#tabs [data-tab="resumen"]')).toBeVisible();
  await expect(m.locator('#tabs [data-tab="contenido"]')).toBeHidden();              // para eso está la pestaña Contenido de Mi cuenta
  expect(await titulos(page)).toEqual(['Conversaciones']);                           // un solo título principal
  // La misma letra que Mi cuenta.
  const letra = (f) => f.evaluate(() => getComputedStyle(document.body).fontFamily.split(',')[0].replace(/["']/g, ''));
  expect(await letra(page.frames().find((x) => /\/escucha\//.test(x.url())))).toBe(await letra(page));
});

test('Mi cuenta → Contenido: se ve solo el contenido y las cantidades van plegadas con su resumen', async ({ page }) => {
  await montar(page);
  await page.goto('/cuenta/?lang=es#contenido');
  const m = marcoDe(page);
  await expect(m.locator('#tContenido')).toBeVisible();
  await expect(m.locator('header.top')).toBeHidden(); await expect(m.locator('#tabs')).toBeHidden(); await expect(m.locator('.filtros')).toBeHidden(); await expect(m.locator('.cs-pasos')).toBeHidden();
  await expect(m.locator('#csLista [data-id]').first()).toBeVisible();                // las piezas, a la vista
  expect(await titulos(page)).toEqual(['Contenido']);
  const d = page.locator('#pzMas');
  await expect(d).not.toHaveAttribute('open', '');
  await expect(page.locator('#pzRes')).toContainText('5 publicaciones por semana · 1 historia al día · 0 reels');
  await expect(page.locator('#pzGuardar')).toBeHidden();
  await d.locator('summary').click();
  await expect(page.locator('#pzGuardar')).toBeVisible();
  await page.locator('[data-pz="posts"][data-d="1"]').click();                       // al cambiar una cantidad sigue abierta
  await expect(page.locator('#pz-posts')).toHaveText('6');
  await expect(d).toHaveAttribute('open', '');
});

test('Mi cuenta: si adentro se pasa de conversaciones a contenido, Mi cuenta marca su pestaña (y al revés)', async ({ page }) => {
  await montar(page);
  await page.goto('/cuenta/?lang=es#panel');
  const m = marcoDe(page);
  await expect(m.locator('#vPanel')).toBeVisible();
  await m.locator('#tabs [data-tab="casos"]').click();
  await page.frames().find((x) => /\/escucha\//.test(x.url())).evaluate(() => irA('contenido'));   // p. ej. al preparar una pieza desde un comentario
  await expect(page.locator('#tabs button.on')).toHaveText('Contenido');
  await expect(m.locator('#tabs')).toBeHidden();
  await page.locator('#tabs button[data-v="panel"]').click();
  await expect(page.locator('#tabs button.on')).toHaveText('Conversaciones');
  await expect(m.locator('#tabs [data-tab="resumen"]')).toHaveClass(/on/);
  // Entre pestañas de conversaciones, el panel se queda donde estaba al volver de otra pestaña de Mi cuenta.
  await m.locator('#tabs [data-tab="casos"]').click();
  await page.locator('#tabs button[data-v="plan"]').click();
  await page.locator('#tabs button[data-v="panel"]').click();
  await expect(m.locator('#tabs [data-tab="casos"]')).toHaveClass(/on/);
});

test('Mi cuenta: cada pestaña tiene un solo título principal y las pestañas van en una fila', async ({ page, isMobile }) => {
  await montar(page, { sesion: true });
  await page.goto('/cuenta/?lang=es#inicio');
  await expect(page.locator('section[data-v="inicio"] h1')).toContainText('Hola');
  for (const [v, listo] of [['inicio', 'section[data-v="inicio"] h1'], ['conexiones', '.canal'], ['archivos', '.arch'], ['plan', '#planes'], ['ajustes', '#aNombre'], ['escalar', '#qaCab'], ['ia', 'section[data-v="ia"] h2']]) {
    // (MC1 · 10-dic) Quién atiende y Conexiones de IA son partes de Conexiones: se llega por su subpestaña.
    if (v === 'escalar' || v === 'ia') { await page.locator('#tabs button[data-v="conexiones"]').click(); await page.locator(`#subCon [data-sub="${v}"]`).click(); }
    else await page.locator(`#tabs button[data-v="${v}"]`).click();
    await page.locator(listo).first().waitFor();
    expect((await titulos(page)).length, `títulos principales en «${v}»`).toBe(1);
  }
  if (!isMobile) expect(new Set(await page.locator('#tabs button[data-v]').evaluateAll((bs) => bs.map((b) => b.offsetTop))).size, 'las pestañas no caen a una segunda fila').toBe(1);
});

test('Mi cuenta en el celular: cabecera en dos filas y la ayuda es el círculo flotante abajo a la derecha (B1 · 10 y 11-dic)', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'solo en el celular');
  await montar(page);
  await page.goto('/cuenta/?lang=es#ajustes');
  await page.locator('#aNombre').waitFor();
  expect((await page.locator('header').boundingBox()).height).toBeLessThan(140);     // antes, tres filas (unos 185 px)
  // (B1 · 10-dic, Matías) La ayuda ya no va en la barra de pestañas: el círculo flota abajo a la derecha y no tapa botones.
  await expect(page.locator('#ayudaTab')).toHaveCount(0);   // (00:28) sin pestaña «?»
  const ayuda = page.locator('.ae-b');
  await expect(ayuda).toBeVisible();
  const r = await ayuda.boundingBox(); expect(r.height).toBeGreaterThanOrEqual(44); expect(r.x + r.width).toBeGreaterThan(page.viewportSize().width - 40);
  await ayuda.click();
  await expect(page.locator('.ae-p')).toBeVisible();
  await expect(page.locator('#aeTexto')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
});

test('El panel solo (con su enlace) conserva su cabecera y su título', async ({ page }) => {
  await montar(page);
  await page.goto(`/escucha/#t=${T}`);
  await page.waitForSelector('#famBox .fam');
  await expect(page.locator('.tit h1')).toHaveText('Digital Whisper · Panel de gerencia');
  await expect(page.locator('#tabs [data-tab="contenido"]')).toBeVisible();
  expect(await titulos(page)).toHaveLength(1);
  // Las pantallas de «enlace no válido» y «abriendo» también tienen su título.
  await page.route('**/functions/v1/panel-cliente', (r) => r.fulfill({ status: 404, json: {} }));
  await page.goto('/escucha/#t=' + 'c'.repeat(32)); await page.reload();
  await expect(page.locator('#vError h1')).toHaveText('Enlace no válido');
});

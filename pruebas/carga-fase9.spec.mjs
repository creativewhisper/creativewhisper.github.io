// Fase 9 (5-dic-2026) · Carga. Al entrar a Studio cada dato se pide una sola vez y lo que no depende de otra cosa sale al
// mismo tiempo; el Inicio no espera a Mercado ni a los gustos. Al volver a una pantalla ya vista, se pinta de inmediato con
// lo que hay y se pone al día por detrás. Las miniaturas se cargan cuando se van a ver. El panel de escucha deja de consultar
// cuando nadie lo mira (pestaña del navegador en segundo plano, u otra pestaña de Mi cuenta) y se pone al día al volver.
// El código de Mi cuenta y del panel vive en archivos con «?v=» (antes iba dentro de la página y se bajaba entero cada vez).
// Las respuestas del servidor se simulan (recorrido-datos.mjs).
import { test, expect } from '@playwright/test';
import { montar } from './recorrido-datos.mjs';

const T = 'b'.repeat(32);
const veces = (pedidos, k) => pedidos.filter((x) => x === k).length;
const lento = (page, funcion, accion, ms) => page.route(`**/functions/v1/${funcion}`, async (r) => { if (!accion || (r.request().postDataJSON() || {}).accion === accion) await new Promise((ok) => setTimeout(ok, ms)); return r.fallback(); });

test('Studio: al entrar, cada dato se pide una sola vez', async ({ page }) => {
  const pedidos = [];
  await montar(page, { pedidos, demora: 150 });
  await page.goto('/panel/?lang=es#/inicio');
  await page.locator('#app[data-v="inicio"] .cifras').waitFor();
  await page.waitForTimeout(1800);                                    // lo que llega por detrás (Mercado, gustos)
  for (const k of ['cuenta:inicio', 'cuenta:arranque', 'panel:posts', 'mercado:estado', 'mercado:gustos']) expect(veces(pedidos, k), `${k} (pedidos: ${pedidos.join(' ')})`).toBe(1);
});

test('Studio: «inicio» y «arranque» salen al mismo tiempo, no uno detrás del otro', async ({ page }) => {
  const t = {};
  page.on('request', (r) => { if (/cuenta-cliente$/.test(r.url())) { const a = (r.postDataJSON() || {}).accion; if (!t['pide_' + a]) t['pide_' + a] = Date.now(); } });
  page.on('response', (r) => { if (/cuenta-cliente$/.test(r.url())) { const a = (r.request().postDataJSON() || {}).accion; if (!t['llega_' + a]) t['llega_' + a] = Date.now(); } });
  await montar(page, { demora: 400 });
  await page.goto('/panel/?lang=es#/inicio');
  await page.locator('#app[data-v="inicio"] .cifras').waitFor();
  expect(t.pide_arranque, 'el arranque se pidió antes de que llegara el inicio').toBeLessThan(t.llega_inicio);
});

test('Studio: el Inicio se ve sin esperar a Mercado ni a los gustos', async ({ page }) => {
  await montar(page);
  await lento(page, 'mercado-cliente', null, 4000);
  const t0 = Date.now();
  await page.goto('/panel/?lang=es#/inicio');
  await page.locator('#app[data-v="inicio"] .cifras').waitFor();
  expect(Date.now() - t0, 'el Inicio no esperó a Mercado').toBeLessThan(3500);
});

test('Studio: al volver a una pantalla ya vista se pinta de inmediato y se pone al día por detrás', async ({ page, isMobile }) => {
  const pedidos = []; let aprobadas = false;
  await montar(page, { pedidos, cambios: { panel: { posts: (b, base) => (aprobadas ? { ...base, posts: base.posts.map((p) => (p.id === 801 ? { ...p, estado: 'aprobado' } : p)) } : undefined) } } });
  await page.goto('/panel/?lang=es#/inicio');
  await page.locator('#app[data-v="inicio"] .cifras').waitFor();
  const ir = async (v) => { if (isMobile && !['inicio', 'aprobar', 'crear'].includes(v)) { await page.locator('#navMas').click(); await page.locator(`#navHoja a[href="#/${v}"]`).click(); } else { const a = page.locator(`${isMobile ? 'nav.movil-nav' : 'aside.lado'} a[href="#/${v}"]`); if (!isMobile && !(await a.isVisible())) await page.locator('#ladoMas summary').click();   // (N14) Tu semana, Tu marca, Canales y Estado van dentro de «Más»
    await a.click(); } };
  await ir('estado'); await page.locator('#app[data-v="estado"] h1').waitFor();
  // Desde ahora el servidor tarda 3 segundos: las pantallas ya vistas no lo esperan.
  await lento(page, 'panel-cliente', 'posts', 3000); await lento(page, 'cuenta-cliente', null, 3000);
  aprobadas = true;                                                   // y, mientras tanto, alguien aprobó una pieza en otro lado
  const antes = veces(pedidos, 'panel:posts');
  let t0 = Date.now();
  await ir('inicio'); await page.locator('#app[data-v="inicio"] .cifras').waitFor();
  expect(Date.now() - t0, 'el Inicio se pintó sin esperar').toBeLessThan(1500);
  await expect(page.locator('#app[data-v="inicio"] .cifra b').first()).toHaveText('6');       // primero, lo que ya se sabía
  await expect(page.locator('#app[data-v="inicio"] .cifra b').first()).toHaveText('5', { timeout: 8000 });   // y enseguida, lo nuevo
  expect(veces(pedidos, 'panel:posts')).toBe(antes + 1);              // un solo viaje para ponerse al día
  t0 = Date.now();
  await ir('estado'); await page.locator('#app[data-v="estado"] h1').waitFor();
  expect(Date.now() - t0, 'Estado se pintó sin esperar').toBeLessThan(1500);
});

test('Las miniaturas se cargan cuando se van a ver (Aprobar, Tu marca, Archivos y Contenido)', async ({ page }) => {
  await montar(page);
  const sinDiferir = (sel) => page.evaluate((s) => [...document.querySelectorAll(s)].filter((e) => e.getAttribute('loading') !== 'lazy' || e.getAttribute('decoding') !== 'async').map((e) => (e.getAttribute('src') || '').slice(-28)), sel);
  for (const [u, miniaturas] of [['/panel/?lang=es#/aprobar', '.pz-t img'], ['/panel/?lang=es#/marca', '.act-l img, .rec-mini img'], ['/cuenta/?lang=es#archivos', '.ca-f img']]) {
    await page.goto('about:blank'); await page.goto(u); await page.locator(miniaturas).first().waitFor();
    expect(await page.locator(miniaturas).count(), `hay miniaturas en ${u}`).toBeGreaterThan(1);
    expect(await sinDiferir(miniaturas), `miniaturas sin carga diferida en ${u}`).toEqual([]);
  }
  await page.goto('about:blank'); await page.goto(`/escucha/#t=${T}`); await page.waitForSelector('#famBox .fam');
  await page.locator('#tabs [data-tab="contenido"]').click();
  await page.locator('#csLista img').first().waitFor();
  expect(await sinDiferir('#csLista img'), 'miniaturas sin carga diferida en Contenido').toEqual([]);
});

test('Panel de escucha: con la pestaña en segundo plano no consulta; al volver se pone al día', async ({ page }) => {
  const pedidos = [];
  await montar(page, { pedidos });
  await page.goto(`/escucha/#t=${T}`);
  await page.waitForSelector('#famBox .fam');
  const datos = () => veces(pedidos, 'panel:datos');
  // Con el panel a la vista, consulta cada 5 segundos.
  const a = datos();
  await expect.poll(datos, { timeout: 9000 }).toBeGreaterThan(a);
  // En segundo plano, se queda quieto.
  await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' }); document.dispatchEvent(new Event('visibilitychange')); });
  await page.waitForTimeout(600);
  const b = datos();
  await page.waitForTimeout(6500);
  expect(datos(), 'no pidió nada mientras nadie miraba').toBe(b);
  // Al volver, pide enseguida (sin esperar el siguiente turno).
  await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => false }); Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'visible' }); document.dispatchEvent(new Event('visibilitychange')); });
  await expect.poll(datos, { timeout: 2500 }).toBeGreaterThan(b);
});

test('Mi cuenta: el panel de adentro no consulta mientras se mira otra pestaña', async ({ page }) => {
  const pedidos = [];
  await montar(page, { pedidos });
  await page.goto('/cuenta/?lang=es#panel');
  await page.frameLocator('section[data-v="panel"] iframe').locator('#famBox .fam').first().waitFor();
  const datos = () => veces(pedidos, 'panel:datos');
  await page.locator('#tabs button[data-v="plan"]').click();
  await page.locator('#planes').waitFor();
  await page.waitForTimeout(600);
  const b = datos();
  await page.waitForTimeout(6500);
  expect(datos(), 'el panel escondido no pidió nada').toBe(b);
  await page.locator('#tabs button[data-v="panel"]').click();
  await expect.poll(datos, { timeout: 6000 }).toBeGreaterThan(b);     // al volver, se pone al día
});

test('Studio, Mi cuenta y el panel traen su código en archivos con «?v=», no dentro de la página', async ({ request }) => {
  for (const p of ['/panel/', '/cuenta/', '/escucha/']) {
    const html = await (await request.get(p)).text();
    expect(html, `código dentro de ${p}`).not.toMatch(/<script>/);
    expect(html, `estilos dentro de ${p}`).not.toMatch(/<style[\s>]/);
    const propios = [...html.matchAll(/<script[^>]*\ssrc="([^"]+)"|<link[^>]*rel="stylesheet"[^>]*\shref="([^"]+)"/g)].map((m) => m[1] || m[2]).filter((u) => !/^https?:/.test(u));
    expect(propios.length, `archivos propios en ${p}`).toBeGreaterThan(3);
    expect(propios.filter((u) => !/\?v=\d+$/.test(u)), `archivos sin «?v=» en ${p}`).toEqual([]);
  }
  // La página queda liviana: lo que pesa va en archivos que el navegador guarda.
  expect((await (await request.get('/cuenta/')).text()).length).toBeLessThan(20_000);
  expect((await (await request.get('/escucha/')).text()).length).toBeLessThan(40_000);
});

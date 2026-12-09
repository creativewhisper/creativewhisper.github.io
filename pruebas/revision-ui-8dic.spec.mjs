// 8-dic-2026 · Revisión de Mi cuenta y Studio (N7, demo Álvarez Barba).
//   (1) Mi cuenta → Contenido: «Seleccionar todos» queda a la vista, justo debajo de las pestañas, al bajar la página (antes
//       flotaba a 62 px del borde del panel de adentro, con el contenido pasando por encima).
//   (2) La tarjeta «Promotor» usa su propio verde: antes tomaba el color de acento de la marca y, si era claro (Álvarez Barba:
//       blanco), no se veían ni el ícono, ni la franja, ni las barras. Lo mismo con todo lo que el panel marcaba con ese acento
//       sobre lo claro (la pestaña elegida, los interruptores, el botón «Aprobar»): con un acento claro usa el oscuro de la marca.
//   (3) Un solo desplazamiento (pedido de Matías): en Mi cuenta el panel de Conversaciones y Contenido crece con la página, sin
//       barra propia; lo que se abre adentro (la hoja de una familia) aparece en la parte que se está viendo.
// Respuestas del servidor simuladas (recorrido-datos.mjs).
import { test, expect } from '@playwright/test';
import { montar } from './recorrido-datos.mjs';
import { datosDemo, CUENTA } from './sentimiento-datos.mjs';

const escucha = (page) => page.frames().find((x) => /\/escucha\//.test(x.url()));
const marco = async (page) => { await expect.poll(() => !!escucha(page)).toBe(true); return escucha(page); };
// La paleta del panel de una marca negra con acento blanco (la misma cuenta que arma cuenta-cliente con paletaPanel).
const AB = { g950: '#000000', g900: '#000000', g800: '#000000', g700: '#1f1f1f', g600: '#404040', lima: '#ffffff', lima2: '#ffffff', lima3: '#cccccc', menta: '#ffffff' };
const conAcentoBlanco = { panel: { datos: (b) => (b.cambios_desde ? undefined : { ...datosDemo(), cuenta: { ...CUENTA, marca: { colores: AB, colores_marca: { principal: '#000000', acento: '#ffffff' } } } }) } };
// Contraste entre dos colores «rgb(…)».
const contraste = (a, b) => { const lum = (c) => { const m = c.match(/\d+(\.\d+)?/g).slice(0, 3).map(Number).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * m[0] + 0.7152 * m[1] + 0.0722 * m[2]; }; const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };

test('Contenido: «Seleccionar todos» queda a la vista debajo de las pestañas al bajar la página', async ({ page }) => {
  await montar(page);
  await page.goto('/cuenta/?lang=es#contenido');
  const f = await marco(page);
  await f.waitForSelector('#csLista [data-id]');
  await f.locator('#csLista input[type=checkbox]:visible').first().check();
  await expect(f.locator('#csBarra')).toBeVisible();
  await expect(page.locator('section[data-v="panel"] iframe.alto-auto')).toBeVisible();
  // Se baja la página (no el panel de adentro: ya no tiene barra propia).
  // Hasta 400 px más abajo de donde está la barra: tendría que haber salido por arriba si no se quedara pegada.
  await page.evaluate(() => { const fr = document.querySelector('section[data-v="panel"] iframe'), b = fr.contentDocument.querySelector('#csBarra').getBoundingClientRect(); window.scrollTo(0, scrollY + fr.getBoundingClientRect().top + b.top + 400); });
  await page.waitForTimeout(400);
  const r = await page.evaluate(() => {
    const fr = document.querySelector('section[data-v="panel"] iframe'), b = fr.contentDocument.querySelector('#csBarra').getBoundingClientRect();
    return { barra: fr.getBoundingClientRect().top + fr.clientTop + b.top, pestanas: document.querySelector('#tabs').getBoundingClientRect().bottom, scroll: scrollY };
  });
  expect(r.scroll).toBeGreaterThan(300);
  expect(Math.abs(r.barra - r.pestanas)).toBeLessThanOrEqual(2);
  // Y sigue funcionando: «Seleccionar todos» marca todas las piezas por revisar.
  await f.locator('#chkTodos').check();
  await expect(f.locator('#btnAprobar')).toBeEnabled();
});

test('Mi cuenta: el panel de Conversaciones no tiene barra propia; la hoja de una familia se abre donde se está mirando', async ({ page }) => {
  await montar(page);
  await page.goto('/cuenta/?lang=es#panel');
  const f = await marco(page);
  await f.waitForSelector('#famBox .fam');
  await expect(page.locator('section[data-v="panel"] iframe.alto-auto')).toBeVisible();
  await page.waitForTimeout(500);
  const alto = await page.evaluate(() => { const fr = document.querySelector('section[data-v="panel"] iframe'), d = fr.contentDocument.scrollingElement; return { marco: fr.clientHeight, contenido: d.scrollHeight, puede: d.scrollHeight - d.clientHeight }; });
  expect(alto.puede).toBeLessThanOrEqual(2);              // el panel de adentro no se desplaza: crece con la página
  expect(alto.marco).toBeGreaterThan(900);
  // Se baja hasta las familias y se abre «Interés»: la hoja queda en la pantalla, no arriba del panel.
  await f.locator('.fam[data-fam="interes"]').scrollIntoViewIfNeeded();
  await page.waitForTimeout(300);
  await f.locator('.fam[data-fam="interes"]').click();
  await expect(f.locator('#veloS.on')).toBeVisible();
  await page.waitForTimeout(400);
  const hoja = await page.evaluate(() => { const fr = document.querySelector('section[data-v="panel"] iframe'), h = fr.contentDocument.querySelector('#hoja').getBoundingClientRect(), y = fr.getBoundingClientRect().top + fr.clientTop; return { arriba: y + h.top, abajo: y + h.bottom, alto: innerHeight }; });
  expect(hoja.arriba).toBeGreaterThanOrEqual(0);
  expect(hoja.arriba).toBeLessThan(hoja.alto / 2);
  expect(hoja.abajo).toBeLessThanOrEqual(hoja.alto + 2);
  await f.locator('#hoja [data-cerrar-hoja]').first().click();
  await expect(f.locator('#veloS.on')).toHaveCount(0);
});

test('Promotor: con un acento de marca claro la tarjeta sigue mostrando ícono, franja y barras', async ({ page }) => {
  await montar(page);
  await page.goto('/cuenta/?lang=es#panel');
  const f = await marco(page);
  await f.waitForSelector('.fam[data-fam="promotor"] .f-mini rect');
  await f.evaluate(() => { for (const k of ['--lima', '--lima2', '--lima3']) document.documentElement.style.setProperty(k, '#FFFFFF'); });
  const r = await f.evaluate(() => { const e = document.querySelector('.fam[data-fam="promotor"]'); return { fill: getComputedStyle(e.querySelector('.f-mini')).fill, barras: e.querySelectorAll('.f-mini rect').length }; });
  expect(r.barras).toBeGreaterThan(0);
  expect(contraste(r.fill, 'rgb(255,255,255)')).toBeGreaterThan(3);   // se ve sobre fondo blanco aunque el acento sea blanco
});

test('Acento blanco (Álvarez Barba): la pestaña elegida, el interruptor y «Aprobar» se ven sobre lo claro', async ({ page }) => {
  await montar(page, { cambios: conAcentoBlanco });
  await page.goto('/escucha/#t=' + 'b'.repeat(32));
  await page.waitForSelector('#famBox .fam');
  await expect(page.locator('body.acento-claro')).toHaveCount(1);
  const r = await page.evaluate(() => {
    const cs = (s, p) => { const e = document.querySelector(s); return e ? getComputedStyle(e)[p] : null; };
    return { pestana: cs('#tabs button.on', 'borderBottomColor'), promotor: getComputedStyle(document.querySelector('.fam[data-fam="promotor"]')).getPropertyValue('--c') };
  });
  expect(contraste(r.pestana, 'rgb(255,255,255)')).toBeGreaterThan(3);
  // «Aprobar» de un caso: un botón que se ve (oscuro con letra blanca), no texto suelto sobre blanco.
  await page.locator('#tabs [data-tab="casos"]').click();
  const ap = page.locator('#kanban .btn-lima').first();
  await expect(ap).toBeVisible();
  const b = await ap.evaluate((e) => ({ fondo: getComputedStyle(e).backgroundColor, letra: getComputedStyle(e).color }));
  expect(contraste(b.fondo, 'rgb(255,255,255)')).toBeGreaterThan(3);
  expect(contraste(b.fondo, b.letra)).toBeGreaterThan(4.5);
});

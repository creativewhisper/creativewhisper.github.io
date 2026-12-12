// B2 · 11-dic-2026 (Matías, 21:33, desde el celular): «El asistente se mueve raro mientras navego por la página de la app».
// Causa: assets/arrastrable.js (B1) volvía a calcular el lugar del círculo en cada scroll y en cada cambio de la página
// (MutationObserver) para no tapar botones, títulos ni campos: se corría arriba y abajo al bajar, al cambiar de sección y al cargar
// contenido, y no siempre volvía. Ahora el círculo queda anclado con CSS a la esquina de abajo y nada lo recalcula.
// Lo que se prueba, a 390 (celular, con pantalla táctil) y a 1366:
//   · no se mueve más de 2 px mientras se navega (Studio: Inicio, Aprobar, Mercado, Competencia, Ads y «Más secciones»; Mi cuenta
//     y sus pestañas; el panel de escucha y sus pestañas), se baja la página o carga contenido debajo de él;
//   · en el celular, cuando la barra del navegador aparece o se esconde, sigue a la misma distancia de la esquina;
//   · solo cambia de lugar al arrastrarlo con presión larga, y ahí se queda (también al navegar y al volver a abrir la página);
//   · si una hoja o ventana lo tapa, se oculta sin moverse y vuelve a aparecer en el mismo lugar al cerrarla;
//   · con «reducir movimiento», nada se anima.
// Respuestas del servidor simuladas (recorrido-datos.mjs y sentimiento-datos.mjs).
import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { montar } from './recorrido-datos.mjs';
import { servidor } from './sentimiento-datos.mjs';

const T = 'b'.repeat(32);
// Competencia encendida, con los datos de prueba de C3 (los mismos de competidores-c3.spec.mjs).
const COMP = () => JSON.parse(readFileSync(new URL('./competencia-c3-datos.json', import.meta.url)));
const esCel = (ti) => ti.project.name === 'cel';
const TOLERA = 2;

// Cada cuadro anota dónde está el círculo mientras se ve: la distancia de su esquina anclada al borde (derecho o izquierdo) y al de
// abajo. Así se ven también los brincos que duran un instante, no solo dónde quedó al final.
const vigilar = () => {
  window.__cwPos = [];
  const loop = () => {
    const b = document.querySelector('.cw-arr');
    if (b && !b.hidden) {
      const r = b.getBoundingClientRect(), s = getComputedStyle(b);
      if (r.width && s.visibility !== 'hidden' && s.opacity !== '0' && !b.classList.contains('cw-arr-alzado')) {
        const izq = r.left + r.width / 2 < innerWidth / 2;
        window.__cwPos.push({ x: Math.round(izq ? r.left : innerWidth - r.right), y: Math.round(innerHeight - r.bottom), izq, paso: window.__cwPaso || '' });
      }
    }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
};
// Lo que se movió desde la primera vez que se vio en esta página: { dx, dy, donde }.
const deriva = (page) => page.evaluate(() => {
  const p = window.__cwPos || []; if (!p.length) return { dx: 0, dy: 0, n: 0, donde: '' };
  let dx = 0, dy = 0, donde = '';
  for (const q of p) { const a = Math.abs(q.x - p[0].x), b = Math.abs(q.y - p[0].y); if (a > dx || b > dy) donde = `${q.paso} (${q.x}, ${q.y}) vs (${p[0].x}, ${p[0].y})`; dx = Math.max(dx, a); dy = Math.max(dy, b); }
  return { dx, dy, n: p.length, donde, lado: p[0].izq ? 'izq' : 'der' };
});
const paso = (page, t) => page.evaluate((x) => { window.__cwPaso = x; }, t);
const quieto = async (page, donde) => {
  const d = await deriva(page);
  expect(d.n, `se vio el círculo en ${donde}`).toBeGreaterThan(5);
  expect(Math.max(d.dx, d.dy), `el círculo se movió en ${donde}: ${d.donde}`).toBeLessThanOrEqual(TOLERA);
  return d;
};
// Bajar y subir la página de a poco (rueda en la compu; en el celular el mismo desplazamiento de la página).
async function bajarYSubir(page, n = 4) {
  for (let i = 0; i < n; i++) { await page.mouse.wheel(0, 350); await page.waitForTimeout(140); }
  await page.waitForTimeout(250);
  for (let i = 0; i < n; i++) { await page.mouse.wheel(0, -350); await page.waitForTimeout(140); }
  await page.waitForTimeout(250);
}
// Ir a una sección de Studio como lo hace una persona: la barra de abajo o «Más secciones» en el celular; el menú del lado en la compu.
async function irStudio(page, cel, r) {
  await paso(page, `Studio #/${r}`);
  if (cel) {
    const a = page.locator(`nav.movil-nav a[href="#/${r}"]`);
    if (await a.count()) await a.tap();
    else {
      await page.locator('#navMas').tap(); await expect(page.locator('#navHoja')).toBeVisible();
      await page.waitForTimeout(200);
      await page.locator(`#navHoja a[href="#/${r}"]`).tap();
      await expect(page.locator('#navHoja')).toBeHidden();
    }
  } else {
    const a = page.locator(`aside.lado a[href="#/${r}"]`);
    if (!(await a.isVisible())) await page.locator('#ladoMas > summary').click();
    await a.click();
  }
  await expect(page).toHaveURL(new RegExp(`#/${r}`));
  await page.waitForTimeout(500);
}
async function presionLargaYArrastrar(page, el, x, y) {
  const r = await el.boundingBox(), cx = r.x + r.width / 2, cy = r.y + r.height / 2;
  const tactil = await page.evaluate(() => matchMedia('(pointer: coarse)').matches);
  if (tactil) {
    const cdp = await page.context().newCDPSession(page), tp = (a, b) => [{ x: a, y: b, id: 1 }];
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: tp(cx, cy) });
    await page.waitForTimeout(550);
    for (let i = 1; i <= 8; i++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: tp(cx + ((x - cx) * i) / 8, cy + ((y - cy) * i) / 8) });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await cdp.detach();
  } else {
    await page.mouse.move(cx, cy); await page.mouse.down();
    await page.waitForTimeout(550);
    for (let i = 1; i <= 8; i++) await page.mouse.move(cx + ((x - cx) * i) / 8, cy + ((y - cy) * i) / 8);
    await page.mouse.up();
  }
  await page.waitForTimeout(450);
}
const caja = (page, sel = '.cw-arr') => page.evaluate((s) => { const r = document.querySelector(s).getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; }, sel);
const cerca = (a, b) => Math.abs(a.x - b.x) <= TOLERA && Math.abs(a.y - b.y) <= TOLERA;

test('Studio: el círculo no se mueve al pasar por Inicio, Aprobar, Mercado, Competencia, Ads y «Más secciones», ni al bajar la página', async ({ page }, ti) => {
  const cel = esCel(ti);
  await page.addInitScript(vigilar);
  await montar(page, { cambios: { panel: { competencia_ver: () => COMP() } } });
  await page.goto('/panel/?lang=es#/inicio');
  await expect(page.locator('#aeAbrir')).toBeVisible();
  await page.waitForTimeout(600);
  await paso(page, 'Studio #/inicio'); await bajarYSubir(page);
  for (const r of ['aprobar', 'mercado', 'competencia', 'ads', 'inicio']) { await irStudio(page, cel, r); await bajarYSubir(page); }
  // «Más secciones» abierta y cerrada sin elegir nada (en la compu, el «Más» del menú del lado).
  await paso(page, '«Más secciones»');
  if (cel) { await page.locator('#navMas').tap(); await expect(page.locator('#navHoja')).toBeVisible(); await page.keyboard.press('Escape'); await expect(page.locator('#navHoja')).toBeHidden(); }
  else { await page.locator('#ladoMas > summary').click(); await page.waitForTimeout(300); await page.locator('#ladoMas > summary').click(); }
  await page.waitForTimeout(400);
  const d = await quieto(page, 'Studio');
  expect(d.lado, 'sigue a la derecha').toBe('der');
  // Abajo a la derecha: en el celular, encima de la barra de abajo.
  const b = await caja(page, '#aeAbrir'), vp = page.viewportSize();
  expect(b.x + b.w).toBeGreaterThanOrEqual(vp.width - 40);
  if (cel) expect(b.y + b.h).toBeLessThanOrEqual((await page.locator('nav.movil-nav').boundingBox()).y + 0.5);
  else expect(b.y + b.h).toBeGreaterThan(vp.height - 40);
});

test('Mi cuenta: el círculo no se mueve al cambiar de pestaña ni al bajar la página', async ({ page }) => {
  await page.addInitScript(vigilar);
  await montar(page, { sesion: true });
  await page.goto('/cuenta/?lang=es#inicio');
  await expect(page.locator('#aeAbrir')).toBeVisible();
  await page.waitForTimeout(600);
  await paso(page, 'Mi cuenta · inicio'); await bajarYSubir(page);
  for (const v of ['panel', 'contenido', 'conexiones', 'archivos', 'plan', 'ajustes', 'inicio']) {
    await paso(page, `Mi cuenta · ${v}`);
    await page.locator(`nav.tabs button[data-v="${v}"]`).click();
    await page.waitForTimeout(400);
    await bajarYSubir(page, 3);
  }
  const d = await quieto(page, 'Mi cuenta');
  expect(d.lado).toBe('der');
});

test('Panel de escucha: el círculo de la guía no se mueve al cambiar de pestaña ni al bajar la página', async ({ page }) => {
  await page.addInitScript(vigilar);
  const s = servidor(); await page.route('**/functions/v1/**', s.responder);
  await page.goto(`/escucha/#t=${T}`);
  await page.waitForSelector('#famBox .fam');
  await expect(page.locator('#guiaBtn')).toBeVisible();
  await page.waitForTimeout(400);
  await paso(page, 'escucha · resumen'); await bajarYSubir(page, 6);
  for (const tab of ['atender', 'casos', 'contenido']) {
    await paso(page, `escucha · ${tab}`);
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.locator(`#tabs [data-tab="${tab}"]`).click();
    await page.waitForTimeout(400);
    await bajarYSubir(page, 3);
  }
  await quieto(page, 'el panel de escucha');
});

test('Contenido que llega debajo del círculo (botones, enlaces, títulos) no lo mueve', async ({ page }) => {
  await page.addInitScript(vigilar);
  await montar(page);
  await page.goto('/panel/?lang=es#/inicio');
  await expect(page.locator('#aeAbrir')).toBeVisible();
  await page.waitForTimeout(600);
  // Llegan botones a lo ancho justo donde está el círculo, como cuando carga una lista (con la página quieta y después bajándola).
  await paso(page, 'contenido nuevo');
  await page.evaluate(() => {
    const c = document.querySelector('#cont') || document.body, d = document.createElement('div'); d.id = 'llegada';
    d.innerHTML = Array.from({ length: 30 }, (_, i) => `<h3>Título ${i}</h3><button type="button" style="display:block;width:100%;min-height:48px">Botón ${i}</button><a href="#/inicio" style="display:block">Enlace ${i}</a>`).join('');
    c.prepend(d);
  });
  await page.waitForTimeout(600);
  await bajarYSubir(page, 5);
  await page.evaluate(() => document.getElementById('llegada').remove());
  await page.waitForTimeout(400);
  await quieto(page, 'la carga de contenido');
});

test('Celular: cuando la barra del navegador aparece o se esconde, el círculo queda a la misma distancia de la esquina', async ({ page }, ti) => {
  test.skip(!esCel(ti), 'en el celular');
  await page.addInitScript(vigilar);
  await montar(page);
  await page.goto('/panel/?lang=es#/inicio');
  await expect(page.locator('#aeAbrir')).toBeVisible();
  await page.waitForTimeout(600);
  for (const alto of [900, 790, 844, 900, 844]) { await paso(page, `alto ${alto}`); await page.setViewportSize({ width: 390, height: alto }); await page.waitForTimeout(250); await page.mouse.wheel(0, 200); await page.waitForTimeout(150); }
  await quieto(page, 'los cambios de la barra del navegador');
});

test('Solo se mueve al arrastrarlo con presión larga; después se queda ahí al navegar, al bajar y al volver a abrir la página', async ({ page }, ti) => {
  const cel = esCel(ti);
  await montar(page);
  await page.goto('/panel/?lang=es#/inicio');
  const b = page.locator('#aeAbrir'); await expect(b).toBeVisible();
  await page.waitForTimeout(500);
  const antes = await caja(page, '#aeAbrir'), vp = page.viewportSize();
  // Un toque corto no lo mueve.
  await b.click(); await expect(page.locator('.ae-p')).toBeVisible(); await page.locator('.ae-p .ae-h button').click();
  expect(cerca(await caja(page, '#aeAbrir'), antes), 'un toque no lo mueve').toBe(true);
  // Presión larga: lo lleva a la izquierda, a media altura. Eso sí lo mueve.
  await presionLargaYArrastrar(page, b, 70, vp.height * 0.45);
  const puesto = await caja(page, '#aeAbrir');
  expect(Math.abs(puesto.x - 12), 'pegado al borde izquierdo').toBeLessThanOrEqual(TOLERA);
  expect(Math.abs(puesto.y - antes.y), 'subió').toBeGreaterThan(100);
  // Desde ahí, ni la navegación ni el desplazamiento lo mueven.
  await page.evaluate(vigilar);
  await bajarYSubir(page);
  for (const r of ['aprobar', 'inicio']) { await irStudio(page, cel, r); await bajarYSubir(page, 3); }
  const d = await quieto(page, 'Studio después de moverlo');
  expect(d.lado).toBe('izq');
  // Y al volver a abrir la página, está en el mismo lugar.
  await page.reload(); await expect(b).toBeVisible(); await page.waitForTimeout(500);
  expect(cerca(await caja(page, '#aeAbrir'), puesto), 'al volver a abrir, en el mismo lugar').toBe(true);
});

test('Si una hoja o ventana lo tapa, se oculta sin moverse y vuelve a aparecer en su lugar exacto al cerrarla', async ({ page }, ti) => {
  const cel = esCel(ti);
  await montar(page);
  await page.goto('/panel/?lang=es#/inicio');
  const b = page.locator('#aeAbrir'); await expect(b).toBeVisible();
  await page.waitForTimeout(500);
  const antes = await caja(page, '#aeAbrir');
  if (cel) {
    // «Más secciones» es una hoja que sube desde abajo y tapa la esquina.
    await page.locator('#navMas').tap(); await expect(page.locator('#navHoja')).toBeVisible();
  } else {
    // Una ventana (como la hoja de Recrear o la de Agendar) que llega hasta la esquina de abajo a la derecha.
    await page.evaluate(() => { const d = document.createElement('dialog'); d.id = 'hojaPrueba'; d.style.cssText = 'margin:0;inset:auto 0 0 auto;width:520px;height:70vh;padding:20px'; d.innerHTML = '<p>Hoja de prueba</p><button type="button" onclick="this.closest(\'dialog\').close()">Cerrar</button>'; document.body.appendChild(d); d.showModal(); });
  }
  await expect(b, 'oculto mientras la hoja lo tapa').toBeHidden();
  expect(cerca(await caja(page, '#aeAbrir'), antes), 'no se movió debajo de la hoja').toBe(true);
  if (cel) { await page.keyboard.press('Escape'); await expect(page.locator('#navHoja')).toBeHidden(); }
  else await page.locator('#hojaPrueba button').click();
  await expect(b, 'vuelve a aparecer al cerrar').toBeVisible();
  expect(cerca(await caja(page, '#aeAbrir'), antes), 'en su lugar exacto').toBe(true);
  // Una ventana chica en el centro no lo tapa: sigue a la vista y en su lugar.
  await page.evaluate(() => { const d = document.createElement('dialog'); d.id = 'chica'; d.style.cssText = 'width:240px;height:120px'; d.textContent = 'Ventana chica'; document.body.appendChild(d); d.showModal(); });
  await page.waitForTimeout(200);
  await expect(b).toBeVisible();
  expect(cerca(await caja(page, '#aeAbrir'), antes)).toBe(true);
  await page.evaluate(() => document.getElementById('chica').close());
});

test('Con «reducir movimiento», nada se anima: ni al soltarlo ni al ocultarse bajo una hoja', async ({ browser }, ti) => {
  test.skip(esCel(ti), 'una vez basta');
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 800 }, reducedMotion: 'reduce', baseURL: ti.project.use.baseURL });
  const page = await ctx.newPage();
  await montar(page); await page.goto('/panel/?lang=es#/inicio');
  const b = page.locator('#aeAbrir'); await expect(b).toBeVisible();
  const r = await b.boundingBox(), cx = r.x + r.width / 2, cy = r.y + r.height / 2;
  await page.mouse.move(cx, cy); await page.mouse.down(); await page.waitForTimeout(550);
  for (let i = 1; i <= 6; i++) await page.mouse.move(cx - (cx - 80) * i / 6, cy - (cy - 300) * i / 6);
  await page.mouse.up();
  expect(await b.evaluate((e) => e.getAnimations().length), 'sin animación al soltarlo').toBe(0);
  await page.evaluate(() => { const d = document.createElement('dialog'); d.style.cssText = 'margin:0;inset:0;width:100vw;height:100vh;max-width:none;max-height:none'; document.body.appendChild(d); d.showModal(); });
  await expect(b).toBeHidden();
  const d = await b.evaluate((e) => getComputedStyle(e).transitionDuration);
  expect(d.split(',').every((x) => parseFloat(x) === 0), 'se oculta sin transición').toBe(true);
  await ctx.close();
});

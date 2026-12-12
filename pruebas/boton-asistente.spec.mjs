// B1 · 10-dic-2026 (Matías, 00:11): el botón del asistente (el círculo de CW) reemplaza a «Ayuda» en la barra del celular.
//   · En el celular (Studio, Mi cuenta y el panel de escucha) flota abajo a la DERECHA (11-dic, Matías 14:58; antes, a la izquierda), encima de la barra de abajo, y al final de
//     cada pantalla no tapa botones. (B2 · 11-dic) Se queda quieto: no se corre al bajar ni al navegar. En la compu se queda donde estaba.
//   · Un toque abre el chat. Con presión larga (400 ms) se arrastra; al soltar se pega al borde más cercano, sin salirse de la
//     pantalla ni tapar la barra. La posición se recuerda (localStorage). «Volver a su lugar» lo devuelve.
//   · Con «reducir movimiento», sin animaciones.
// Respuestas del servidor simuladas (recorrido-datos.mjs y sentimiento-datos.mjs).
import { test, expect } from '@playwright/test';
import { montar } from './recorrido-datos.mjs';
import { servidor } from './sentimiento-datos.mjs';

const esCel = (ti) => ti.project.name === 'cel';
const T = 'b'.repeat(32);
// Con el dedo (eventos táctiles reales por CDP) en el celular; con el ratón en la compu.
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
// ¿El círculo tapa algo que se toca o un título? (mismo criterio que boton-flotante.spec.mjs, solo para el círculo)
// (B2 · 11-dic) El círculo ya no se corre para esquivar lo que pasa debajo (eso era lo que «se movía raro»): se queda quieto en su
// esquina. Se revisa al final de la pantalla, que deja ese espacio libre, y que bajar no lo mueve (ver asistente-quieto-b2.spec.mjs).
const tapaAlgo = (sel) => {
  const b = document.querySelector(sel); if (!b) return []; const a = b.getBoundingClientRect(), out = [];
  for (const e of document.querySelectorAll('button, a[href], input:not([type=hidden]), select, h1, h2, h3')) {
    if (b.contains(e) || !e.getBoundingClientRect().width) continue;
    let f = e; while (f && f !== document.body && getComputedStyle(f).position !== 'fixed') f = f.parentElement; if (f && f !== document.body) continue;
    const r = e.getBoundingClientRect(), x = Math.min(a.right, r.right) - Math.max(a.left, r.left), y = Math.min(a.bottom, r.bottom) - Math.max(a.top, r.top);
    if (x > 2 && y > 2) out.push((e.innerText || e.getAttribute('aria-label') || e.tagName).trim().slice(0, 30));
  }
  return out;
};

async function libreAlFinal(page, sel) {
  const antes = await page.locator(sel).boundingBox();
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight)); await page.waitForTimeout(300);
  expect(await page.evaluate(tapaAlgo, sel), 'al final de la pantalla no tapa nada').toEqual([]);
  const despues = await page.locator(sel).boundingBox();
  expect(Math.abs(despues.x - antes.x) + Math.abs(despues.y - antes.y), 'bajar no lo mueve').toBeLessThanOrEqual(2);
  await page.evaluate(() => window.scrollTo(0, 0));
}

for (const ancho of [390, 360]) test(`Studio en el celular (${ancho} px): sin «Ayuda» en la barra; el círculo abajo a la derecha abre el chat con un toque`, async ({ page }, ti) => {
  test.skip(!esCel(ti), 'en el celular');
  await page.setViewportSize({ width: ancho, height: 800 });
  await montar(page);
  await page.goto('/panel/?lang=es#/inicio');
  const nav = page.locator('nav.movil-nav'), b = page.locator('#aeAbrir');
  await expect(nav).toBeVisible();
  await expect(nav.locator('#navAyuda')).toHaveCount(0);
  const items = await nav.locator(':scope > a, :scope > button').evaluateAll((es) => es.map((e) => e.getBoundingClientRect().width));
  expect(Math.min(...items)).toBeGreaterThanOrEqual(ancho / items.length - 12);   // reparten el ancho
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(ancho);
  await expect(b).toBeVisible();
  const [r, n] = await Promise.all([b.boundingBox(), nav.boundingBox()]);
  expect(r.x + r.width).toBeGreaterThanOrEqual(ancho - 16); expect(r.y + r.height).toBeLessThanOrEqual(n.y + 0.5);
  await libreAlFinal(page, '#aeAbrir');
  await b.tap();
  await expect(page.locator('.ae-p')).toBeVisible();
});

test('Presión larga: se arrastra, se pega al borde más cercano, no tapa la barra, se recuerda y «Volver a su lugar» lo devuelve', async ({ page }, ti) => {
  await montar(page);
  await page.goto('/panel/?lang=es#/inicio');
  const b = page.locator('#aeAbrir');
  await expect(b).toBeVisible();
  const vp = page.viewportSize(), antes = await b.boundingBox();
  // Un toque corto no lo mueve (y abre el chat).
  await b.click(); await expect(page.locator('.ae-p')).toBeVisible(); await page.locator('.ae-p .ae-h button').click();
  expect(await b.boundingBox()).toEqual(antes);
  // Presión larga y arrastre hacia el otro lado, un poco más arriba que la mitad: se pega a ese borde y no abre el chat.
  const destinoX = antes.x < vp.width / 2 ? vp.width - 70 : 70;
  await presionLargaYArrastrar(page, b, destinoX, vp.height * 0.4);
  await expect(page.locator('.ae-p')).toBeHidden();
  let r = await b.boundingBox();
  if (destinoX > vp.width / 2) expect(Math.abs(vp.width - (r.x + r.width) - 12)).toBeLessThanOrEqual(2); else expect(Math.abs(r.x - 12)).toBeLessThanOrEqual(2);
  expect(r.y).toBeGreaterThan(0); expect(r.y + r.height).toBeLessThanOrEqual(vp.height);
  if (esCel(ti)) expect(r.y + r.height).toBeLessThanOrEqual((await page.locator('nav.movil-nav').boundingBox()).y + 0.5);
  expect(await page.evaluate(() => Object.keys(localStorage).some((k) => k.startsWith('cw-boton2:studio:')))).toBe(true);
  await expect(page.locator('.cw-arr-volver')).toBeVisible();
  // Arrastrarlo hasta abajo del todo: nunca queda encima de la barra ni fuera de la pantalla.
  await presionLargaYArrastrar(page, b, destinoX, vp.height + 40);
  r = await b.boundingBox();
  expect(r.y + r.height).toBeLessThanOrEqual(vp.height);
  if (esCel(ti)) expect(r.y + r.height).toBeLessThanOrEqual((await page.locator('nav.movil-nav').boundingBox()).y + 0.5);
  // Se recuerda al volver a abrir la página.
  await presionLargaYArrastrar(page, b, destinoX, vp.height * 0.4);
  const guardada = await b.boundingBox();
  await page.reload(); await expect(b).toBeVisible(); await page.waitForTimeout(400);
  const otra = await b.boundingBox();
  expect(Math.abs(otra.x - guardada.x)).toBeLessThanOrEqual(2); expect(Math.abs(otra.y - guardada.y)).toBeLessThanOrEqual(40);
  // Dentro del chat se ofrece devolverlo; también funciona la pastilla.
  await b.click(); await expect(page.locator('.ae-vuelve')).toBeVisible();
  await page.locator('.ae-vuelve').click(); await page.locator('.ae-p .ae-h button').click(); await page.waitForTimeout(400);
  const vuelto = await b.boundingBox();
  expect(Math.abs(vuelto.x - antes.x)).toBeLessThanOrEqual(2);
  expect(await page.evaluate(() => Object.keys(localStorage).some((k) => k.startsWith('cw-boton2:studio:')))).toBe(false);
});

test('Con «reducir movimiento», el círculo no se anima al pegarse ni al levantarse', async ({ browser }, ti) => {
  test.skip(esCel(ti), 'una vez basta');
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 800 }, reducedMotion: 'reduce', baseURL: ti.project.use.baseURL });
  const page = await ctx.newPage();
  await montar(page); await page.goto('/panel/?lang=es#/inicio');
  const b = page.locator('#aeAbrir'); await expect(b).toBeVisible();
  await presionLargaYArrastrar(page, b, 80, 300);
  const d = await b.evaluate((e) => getComputedStyle(e).transitionDuration);
  expect(d.split(',').every((x) => parseFloat(x) === 0)).toBe(true);
  await ctx.close();
});

test('Mi cuenta en el celular: el círculo abajo a la derecha abre el chat y se arrastra', async ({ page }, ti) => {
  test.skip(!esCel(ti), 'en el celular');
  await montar(page, { sesion: true });
  await page.goto('/cuenta/?lang=es#inicio');
  const b = page.locator('#aeAbrir'); await expect(b).toBeVisible();
  await expect(page.locator('#ayudaTab')).toHaveCount(0);   // (00:28) sin pestaña «?»
  { const q = await b.boundingBox(); expect(q.x + q.width).toBeGreaterThanOrEqual(page.viewportSize().width - 16); }
  await libreAlFinal(page, '#aeAbrir');
  await presionLargaYArrastrar(page, b, 60, 400);
  const r = await b.boundingBox(); expect(r.x).toBeLessThanOrEqual(16);
  await b.tap(); await expect(page.locator('.ae-p')).toBeVisible();
});

test('Panel de escucha en el celular: el círculo de la guía abajo a la derecha, sin «Ayuda» en los filtros, y se arrastra', async ({ page }, ti) => {
  test.skip(!esCel(ti), 'en el celular');
  const s = servidor(); await page.route('**/functions/v1/**', s.responder);
  await page.goto(`/escucha/#t=${T}`);
  const b = page.locator('#guiaBtn'); await expect(b).toBeVisible();
  await expect(page.locator('#fbGuia')).toBeHidden();
  { const q = await b.boundingBox(); expect(q.x + q.width).toBeGreaterThanOrEqual(page.viewportSize().width - 16); }
  await presionLargaYArrastrar(page, b, 60, 300);
  const r = await b.boundingBox(); expect(r.x).toBeLessThanOrEqual(16);
  await b.tap(); await expect(page.locator('#guia')).toBeVisible();
});

test('En la compu el círculo sigue abajo a la derecha (Studio) y también se mueve con presión larga', async ({ page }, ti) => {
  test.skip(esCel(ti), 'en la compu');
  await montar(page); await page.goto('/panel/?lang=es#/inicio');
  const b = page.locator('#aeAbrir'); await expect(b).toBeVisible();
  const r = await b.boundingBox(); expect(r.x).toBeGreaterThan(1366 - 100); expect(r.y).toBeGreaterThan(800 - 120);
  await presionLargaYArrastrar(page, b, 400, 300);
  const r2 = await b.boundingBox(); expect(r2.x).toBeLessThan(400);   // se pegó a la izquierda (más allá del menú lateral no se va)
  await b.click(); await expect(page.locator('.ae-p')).toBeVisible();
});

// (00:26, Matías) «Al cambiar a Studio desaparece el ícono del agente, y viceversa»: el círculo tiene que estar SIEMPRE, en todas
// las páginas con asistente, apenas carga la página. Mi cuenta → Studio → Mi cuenta → panel de escucha, también como app instalada.
for (const instalada of [false, true]) test(`El círculo está en cada página al pasar de una a otra y abre el chat${instalada ? ' (app instalada)' : ''}`, async ({ page }, ti) => {
  if (instalada) {
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Emulation.setEmulatedMedia', { features: [{ name: 'display-mode', value: 'standalone' }] }).catch(() => {});
    await page.addInitScript(() => { const mm = window.matchMedia.bind(window); window.matchMedia = (q) => (/display-mode:\s*standalone/.test(q) ? { matches: true, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} } : mm(q)); try { Object.defineProperty(navigator, 'standalone', { value: true }); } catch (e) { /* ya existe */ } });
  }
  await montar(page, { sesion: true });
  const pasos = [['/cuenta/?lang=es#inicio', '#aeAbrir', '.ae-p'], ['/panel/?lang=es#/inicio', '#aeAbrir', '.ae-p'], ['/cuenta/?lang=es#contenido', '#aeAbrir', '.ae-p'], [`/escucha/#t=${T}`, '#guiaBtn', '#guia']];
  for (const [u, sel, chat] of pasos) {
    await page.goto(u);
    if (instalada) expect(await page.evaluate(() => matchMedia('(display-mode: standalone)').matches)).toBe(true);
    const b = page.locator(sel);
    await expect(b, `el círculo en ${u}`).toBeVisible({ timeout: 8000 });
    const r = await b.boundingBox(), vp = page.viewportSize();
    expect(r.x >= 0 && r.y >= 0 && r.x + r.width <= vp.width && r.y + r.height <= vp.height, `dentro de la pantalla en ${u}`).toBe(true);
    // html{scrollbar-gutter:stable} guarda 15px para la barra de desplazamiento aunque no se dibuje: el círculo queda a 16px de ella.
    expect(r.x + r.width, `abajo a la derecha en ${u}`).toBeGreaterThanOrEqual(vp.width - 40);
    await b.click();
    await expect(page.locator(chat), `el chat se abre en ${u}`).toBeVisible();
  }
});

// (11-dic, MC1) Quien llega desde Studio a conectar algo ve «← Volver a Studio» fijo abajo: no puede quedar debajo del círculo.
test('«Volver a Studio» de Mi cuenta no se cruza con el círculo del asistente', async ({ page }) => {
  await montar(page, { sesion: true });
  await page.goto('/cuenta/?lang=es&volver=panel#conexiones');
  const v = page.locator('#volverPanel'), b = page.locator('#aeAbrir');
  await expect(v).toBeVisible({ timeout: 8000 }); await expect(b).toBeVisible();
  await page.waitForTimeout(400);
  const r1 = await v.boundingBox(), r2 = await b.boundingBox(), vp = page.viewportSize();
  const cruza = r1.x < r2.x + r2.width && r2.x < r1.x + r1.width && r1.y < r2.y + r2.height && r2.y < r1.y + r1.height;
  expect(cruza, 'el botón y el círculo no se cruzan').toBe(false);
  expect(r1.x >= 0 && r1.x + r1.width <= vp.width && r1.y + r1.height <= vp.height, 'el botón entra en la pantalla').toBe(true);
  expect(r1.x, 'el botón va a la izquierda').toBeLessThan(vp.width / 2);
  await b.click(); await expect(page.locator('.ae-p')).toBeVisible();
});

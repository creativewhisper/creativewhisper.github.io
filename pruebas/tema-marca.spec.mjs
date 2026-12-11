// B1 · 9-dic-2026 · El color y el logo de cada marca (assets/tema-marca.js), pedido de Matías para la reunión de Álvarez Barba.
//   · Solo con tema.activo (config.ui.tema_marca): sin eso, Studio y el panel se ven como antes (la tira «Marca: Todas ▾»).
//   · Al elegir una marca, la franja, la cabecera y los acentos pasan a sus colores con un degradado; con «reducir movimiento»,
//     sin animación. «Todas» vuelve a los colores de CW. El texto sobre el acento contrasta 4,5 a 1 o más.
//   · Cambio rápido: avatares en el menú lateral, el chip de la cabecera, Ctrl/⌘ + K con buscador y Alt + 0…5; en el celular,
//     el avatar de la barra de abajo (toque largo = selector; toque = «Tu marca»), y todo cabe en 360 px.
//   · El logo reemplaza la letra; si no carga, vuelve la letra. En Mi cuenta → Archivos, «Logos de las marcas» para subirlos.
// Las respuestas del servidor se simulan (recorrido-datos.mjs y tema-marca-datos.mjs): no se usa ninguna cuenta real.
import { test, expect } from '@playwright/test';
import { montar } from './recorrido-datos.mjs';
import { cambios, tema, MARCAS, logoPrueba } from './tema-marca-datos.mjs';
import { servidor as servidorEscucha, datosDemo, CUENTA } from './sentimiento-datos.mjs';

const esCel = (ti) => ti.project.name === 'cel';
async function studio(page, o = {}, hash = '#/inicio') {
  if (o.marca) await page.addInitScript((m) => { try { localStorage.setItem('dw-marca:u:7', m); } catch (e) { /* sin almacenamiento */ } }, o.marca);
  const pedidos = [];
  await montar(page, { cambios: cambios(o), pedidos });
  await page.route('https://ejemplo.test/logo-prueba-**', (r) => (o.logoRoto ? r.fulfill({ status: 404, body: '' }) : r.fulfill(logoPrueba(r.request().url()))));
  await page.goto('/panel/?lang=es' + hash);
  return pedidos;
}
const css = (page, sel, prop) => page.locator(sel).first().evaluate((e, p) => getComputedStyle(e)[p], prop);
const rgb = (h) => `rgb(${[1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)).join(', ')})`;
const raizVar = (page, v) => page.evaluate((x) => getComputedStyle(document.documentElement).getPropertyValue(x).trim(), v);

test('Sin el tema (las demás cuentas): Studio queda como antes, con la tira «Marca» y sin avatares ni chip', async ({ page }) => {
  await studio(page, { activo: false });
  await expect(page.locator('#marcaHost select option')).toHaveText(['Todas', ...MARCAS]);
  await expect(page.locator('html')).not.toHaveClass(/tm-on/);
  await expect(page.locator('.tm-lado, .tm-nav, .cabeza .tm-chip')).toHaveCount(0);
  await expect(page.locator('#tmChip')).toBeHidden();
});

test('Con el tema: la marca elegida pinta la franja, la cabecera y los acentos; «Todas» vuelve a los colores de CW', async ({ page }, ti) => {
  test.skip(esCel(ti), 'en la computadora (el celular tiene su prueba)');
  await studio(page);
  await expect(page.locator('html')).toHaveClass(/tm-on/);
  await expect(page.locator('#marcaHost')).toBeHidden();   // la tira se cambia por el chip y los avatares
  await expect(page.locator('.tm-lado .tm-avb')).toHaveCount(MARCAS.length + 1);
  await expect(page.locator('.cabeza .tm-chip')).toContainText('Todas');
  await expect.poll(() => css(page, '.franja i', 'backgroundColor')).toBe(rgb('#F5A300'));
  await page.locator('.tm-lado [data-tm-elegir="BMW"]').click();
  await expect(page.locator('html')).toHaveAttribute('data-tm-marca', 'BMW');
  await expect(page.locator('.cabeza .tm-chip')).toContainText('BMW');
  await expect(page.locator('.tm-lado [data-tm-elegir="BMW"]')).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(() => css(page, '.franja i:nth-child(5)', 'backgroundColor'), { timeout: 3000 }).toBe(rgb('#1C69D4'));
  await expect.poll(() => css(page, '.btn.pri', 'backgroundColor'), { timeout: 3000 }).toBe(rgb('#1C69D4'));
  expect(await css(page, '.btn.pri', 'color')).toBe(rgb('#FFFFFF'));
  // El filtro de marca de siempre también cambió (Aprobar y el Inicio se filtran por BMW).
  expect(await page.evaluate(() => Marcas.valor())).toBe('BMW');
  // «Todas»: los colores de CW.
  await page.locator('.tm-lado [data-tm-elegir=""]').click();
  await expect(page.locator('html')).toHaveAttribute('data-tm-marca', 'todas');
  await expect.poll(() => css(page, '.franja i', 'backgroundColor'), { timeout: 3000 }).toBe(rgb('#F5A300'));
  expect(await css(page, '.btn.pri', 'color')).toBe(rgb('#0A0908'));
});

test('El cambio de color es un degradado animado; con «reducir movimiento» cambia de una vez', async ({ browser }, ti) => {
  test.skip(esCel(ti), 'una vez basta');
  for (const reducir of [false, true]) {
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 800 }, reducedMotion: reducir ? 'reduce' : 'no-preference', baseURL: ti.project.use.baseURL });
    const page = await ctx.newPage();
    await studio(page);
    await expect(page.locator('.tm-lado [data-tm-elegir="MINI"]')).toBeVisible();
    const dur = await page.evaluate(() => getComputedStyle(document.documentElement).transitionDuration);
    if (reducir) expect(dur.split(',').every((x) => parseFloat(x) === 0)).toBe(true); else expect(dur).toContain('0.7s');
    // A los 150 ms: con animación todavía va a medio camino; sin animación ya llegó.
    const color = await page.evaluate(async () => { document.querySelector('.tm-lado [data-tm-elegir="MINI"]').click(); await new Promise((ok) => setTimeout(ok, 150)); return getComputedStyle(document.querySelector('.franja i')).backgroundColor; });
    if (reducir) expect(color).toBe(rgb('#D7263D')); else expect(color).not.toBe(rgb('#D7263D'));
    await expect.poll(() => css(page, '.franja i', 'backgroundColor'), { timeout: 3000 }).toBe(rgb('#D7263D'));
    await ctx.close();
  }
});

test('Ctrl/⌘ + K abre «Cambiar de marca» con buscador; Alt + número cambia directo; Escape cierra', async ({ page }, ti) => {
  test.skip(esCel(ti), 'atajos de teclado: en la computadora');
  await studio(page);
  await expect(page.locator('.tm-lado')).toBeVisible();
  await page.keyboard.press('Control+k');
  const sel = page.locator('dialog.tm-sel');
  await expect(sel).toBeVisible();
  await expect(sel.locator('.tm-q')).toBeFocused();
  await expect(sel.locator('.tm-op')).toHaveCount(MARCAS.length + 1);
  await expect(sel.locator('.tm-op').nth(1)).toContainText('BMW');
  await expect(sel.locator('.tm-op').nth(1)).toContainText('por aprobar');   // cuántas piezas espera cada marca
  await expect(sel.locator('.tm-op').nth(1).locator('.tm-sw i')).toHaveCount(5);   // su paleta
  await sel.locator('.tm-q').fill('dio');
  await expect(sel.locator('.tm-op:not([hidden])')).toHaveCount(1);
  await page.keyboard.press('Enter');
  await expect(sel).toBeHidden();
  await expect(page.locator('html')).toHaveAttribute('data-tm-marca', 'DIOR');
  await expect(page.locator('.tm-toast')).toContainText('DIOR');
  await page.keyboard.press('Alt+2');
  await expect(page.locator('html')).toHaveAttribute('data-tm-marca', MARCAS[1]);
  await page.keyboard.press('Alt+0');
  await expect(page.locator('html')).toHaveAttribute('data-tm-marca', 'todas');
  await page.keyboard.press('Meta+k');
  await expect(sel).toBeVisible();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Escape');
  await expect(sel).toBeHidden();
  // Escribiendo en un campo (el buscador del selector), Alt + número no se lleva la tecla.
  await page.keyboard.press('Control+k');
  await expect(sel.locator('.tm-q')).toBeFocused();
  await page.keyboard.press('Alt+1');
  await page.waitForTimeout(300);
  await expect(page.locator('html')).toHaveAttribute('data-tm-marca', 'todas');
  await expect(sel).toBeVisible();
});

test('Celular: el chip de arriba abre el selector con un toque; el avatar de abajo, con un toque largo; todo cabe en 360 px', async ({ page }, ti) => {
  test.skip(!esCel(ti), 'en el celular');
  await studio(page, { marca: 'MINI' });
  const nav = page.locator('.movil-nav .tm-nav');
  await expect(nav).toBeVisible();
  await expect(nav).toContainText('MINI');
  // Un toque en el chip de la cabecera.
  await page.locator('.cabeza .tm-chip').tap();
  const sel = page.locator('dialog.tm-sel');
  await expect(sel).toBeVisible();
  const caja = await sel.locator('.tm-sel-c').boundingBox();
  expect(caja.y + caja.height).toBeGreaterThan(844 - 2);   // hoja abajo
  await sel.locator('[data-tm-elegir="BMW Motorrad"]').tap();
  await expect(sel).toBeHidden();
  await expect(nav).toContainText('BMW Motorrad');
  await expect(page.locator('html')).toHaveAttribute('data-tm-marca', 'BMW Motorrad');
  // Toque largo en el avatar: abre el selector y no navega.
  const b = await nav.boundingBox(), x = b.x + b.width / 2, y = b.y + b.height / 2;
  await page.dispatchEvent('.movil-nav .tm-nav', 'pointerdown', { clientX: x, clientY: y, pointerType: 'touch', isPrimary: true });
  await page.waitForTimeout(600);
  await page.dispatchEvent('.movil-nav .tm-nav', 'pointerup', { clientX: x, clientY: y, pointerType: 'touch', isPrimary: true });
  await page.dispatchEvent('.movil-nav .tm-nav', 'click');
  await expect(sel).toBeVisible();
  expect(page.url()).toContain('#/inicio');
  await page.keyboard.press('Escape');
  // Un toque normal lleva a «Tu marca».
  await nav.tap();
  await expect(page).toHaveURL(/#\/marca/);
  // 360 px: la cabecera y la barra de abajo caben, y lo que se toca mide 44 px o más.
  await page.setViewportSize({ width: 360, height: 780 });
  await page.waitForTimeout(300);
  const m = await page.evaluate(() => ({ doc: document.documentElement.scrollWidth, cab: document.querySelector('.cabeza').scrollWidth, nav: document.querySelector('.movil-nav').scrollWidth,
    chico: [...document.querySelectorAll('.movil-nav > *, .cabeza .tm-chip')].map((e) => e.getBoundingClientRect()).filter((r) => r.width < 44 || r.height < 44).length }));
  expect(m).toEqual({ doc: 360, cab: 360, nav: 360, chico: 0 });
});

test('El logo de la marca reemplaza la letra en los avatares, el chip y el selector; si no carga, vuelve la letra', async ({ page }, ti) => {
  test.skip(esCel(ti), 'una vez basta');
  await studio(page, { marca: 'BMW', logos: { BMW: 'contener', MINI: 'cubrir' } });
  await expect(page.locator('.cabeza .tm-chip .tm-av img')).toHaveAttribute('src', /logo-prueba-BMW/);
  await expect(page.locator('.tm-lado [data-tm-elegir="MINI"] .tm-av img')).toHaveClass('cubrir');   // foto de perfil: llena el círculo
  await expect(page.locator('.tm-lado [data-tm-elegir="BMW"] .tm-av img')).toHaveClass('contener');   // logo subido: entero
  await expect(page.locator('.tm-lado [data-tm-elegir="DIOR"] .tm-av')).toHaveText('D');   // sin logo, la letra
  expect(await page.locator('.tm-lado [data-tm-elegir="BMW"] .tm-av img').evaluate((i) => i.naturalWidth)).toBeGreaterThan(0);
});

test('Un logo que no carga deja la letra', async ({ page }, ti) => {
  test.skip(esCel(ti), 'una vez basta');
  await studio(page, { marca: 'BMW', logos: { BMW: 'contener' }, logoRoto: true });
  await expect(page.locator('.tm-lado [data-tm-elegir="BMW"] .tm-av')).toHaveText('B');
  await expect(page.locator('.tm-lado [data-tm-elegir="BMW"] .tm-av img')).toHaveCount(0);
});

test('Contraste: el texto sobre el acento y el acento para texto llegan a 4,5 a 1 en todas las marcas', async ({ page }, ti) => {
  test.skip(esCel(ti), 'una vez basta');
  await studio(page);
  await expect(page.locator('.tm-lado')).toBeVisible();
  const r = await page.evaluate((ms) => ms.map((m) => { TemaMarca.elegir(m); const g = (v) => getComputedStyle(document.documentElement).getPropertyValue(v).trim();
    const ac = document.documentElement.style.getPropertyValue('--tm-ac'), tx = document.documentElement.style.getPropertyValue('--tm-actx'), o = document.documentElement.style.getPropertyValue('--tm-ac-o');
    return { m, sobre: TemaMarca._ratio(ac, tx), texto: TemaMarca._ratio(o, '#FFFFFF'), marca: g('--marca-ac') !== '' }; }), ['', ...MARCAS]);
  for (const x of r) { expect(x.sobre, x.m).toBeGreaterThanOrEqual(4.5); expect(x.texto, x.m).toBeGreaterThanOrEqual(4.5); expect(x.marca).toBe(true); }
});

test('Panel de escucha: el filtro de marca es el chip con su avatar; la marca pinta la cabecera y «Todas» la deja como antes', async ({ page }) => {
  const s = servidorEscucha({ datos: { ...datosDemo(), cuenta: { ...CUENTA, marcas: MARCAS, yo: 'u:7' } }, manejar: (a) => (a === 'marcas' ? { marcas: MARCAS, uso: [], yo: 'u:7', tema: tema() } : undefined) });
  await page.route('**/functions/v1/**', s.responder);
  await page.goto(`/escucha/#t=${'b'.repeat(32)}`);
  const chip = page.locator('#marcaHost .tm-chip');
  await expect(chip).toBeVisible();
  await expect(chip).toContainText('Todas');
  await expect(page.locator('.top .tm-franja i')).toHaveCount(5);
  await page.waitForTimeout(900);
  const antes = await css(page, '.top', 'backgroundColor');
  expect(antes).toBe(await page.evaluate(() => { const d = document.createElement('i'); d.style.color = getComputedStyle(document.documentElement).getPropertyValue('--g900'); document.body.append(d); const c = getComputedStyle(d).color; d.remove(); return c; }));   // «Todas» = la cabecera de la cuenta, como antes
  await chip.click();
  await page.locator('dialog.tm-sel [data-tm-elegir="BMW"]').click();
  await expect(chip).toContainText('BMW');
  expect(await page.evaluate(() => Marcas.valor())).toBe('BMW');
  await expect.poll(() => css(page, '.top', 'backgroundColor'), { timeout: 3000 }).not.toBe(antes);
  // Blanco sobre la cabecera: 7 a 1 o más.
  expect(await page.evaluate(() => TemaMarca._ratio(document.documentElement.style.getPropertyValue('--tm-top'), '#FFFFFF'))).toBeGreaterThanOrEqual(7);
  await chip.click();
  await page.locator('dialog.tm-sel [data-tm-elegir=""]').click();
  await expect.poll(() => css(page, '.top', 'backgroundColor'), { timeout: 3000 }).toBe(antes);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(await page.evaluate(() => innerWidth));
});

test('Panel de escucha sin el tema: el filtro de marca sigue siendo el menú de siempre', async ({ page }) => {
  const s = servidorEscucha({ datos: { ...datosDemo(), cuenta: { ...CUENTA, marcas: MARCAS, yo: 'u:7' } }, manejar: (a) => (a === 'marcas' ? { marcas: MARCAS, uso: [], yo: 'u:7', tema: { activo: false } } : undefined) });
  await page.route('**/functions/v1/**', s.responder);
  await page.goto(`/escucha/#t=${'b'.repeat(32)}`);
  await expect(page.locator('#marcaHost select')).toBeAttached();
  await expect(page.locator('#marcaHost .tm-chip, .tm-franja')).toHaveCount(0);
  await expect(page.locator('html')).not.toHaveClass(/tm-on/);
});

test('Mi cuenta → Archivos: «Logos de las marcas» sube el logo de una marca (y solo aparece con el tema)', async ({ page }) => {
  const pedidos = [], subidos = [];
  let t = tema({ logos: { MINI: 'cubrir' } });
  await montar(page, { sesion: true, pedidos, cambios: { cuenta: {
    marcas_logos: () => ({ activo: true, marcas: t.marcas }),
    marca_logo: (b) => { subidos.push(b); t = tema({ logos: { MINI: 'cubrir', [b.marca]: 'contener' } }); return { activo: true, marcas: t.marcas }; } } } });
  await page.route('https://ejemplo.test/logo-prueba-**', (r) => r.fulfill(logoPrueba(r.request().url())));
  await page.goto('/cuenta/?lang=es#archivos');
  const caja = page.locator('#lmCaja');
  await expect(caja).toContainText('Logos de las marcas');
  await expect(caja.locator('.lm-f')).toHaveCount(MARCAS.length);
  await expect(caja.locator('.lm-f', { hasText: 'MINI' })).toContainText('Foto de perfil de su Instagram');
  await expect(caja.locator('.lm-f', { hasText: 'DIOR' })).toContainText('Sin logo');
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
  await caja.locator('[data-lm-subir="DIOR"]').click();
  await caja.locator('#lmArch').setInputFiles({ name: 'dior.png', mimeType: 'image/png', buffer: png });
  await expect.poll(() => subidos.length).toBe(1);
  expect(subidos[0].marca).toBe('DIOR');
  expect(subidos[0].datos).toMatch(/^data:image\/(png|webp)/);
  await expect(page.locator('#lmCaja .lm-f', { hasText: 'DIOR' })).toContainText('Logo subido');
  await expect(page.locator('#lmCaja')).toContainText('Listo: el logo de DIOR');
});

test('Mi cuenta → Archivos sin el tema: no aparece «Logos de las marcas»', async ({ page }) => {
  await montar(page, { sesion: true, cambios: { cuenta: { marcas_logos: { activo: false, marcas: [] } } } });
  await page.goto('/cuenta/?lang=es#archivos');
  await expect(page.locator('section[data-v="archivos"]')).toContainText('Tus fotos y videos');
  await expect(page.locator('#lmCaja')).toHaveCount(0);
});

test('Con el tema, en una computadora baja (1366 × 768) el menú lateral con los avatares se ve entero', async ({ page }, ti) => {
  test.skip(esCel(ti), 'solo en la computadora');
  await page.setViewportSize({ width: 1366, height: 768 });
  await studio(page);
  await expect(page.locator('.tm-lado .tm-avb')).toHaveCount(MARCAS.length + 1);
  const r = await page.evaluate(() => { const l = document.querySelector('aside.lado'), c = l.querySelector('.credito a.btn').getBoundingClientRect(); return { cabe: l.scrollHeight <= l.clientHeight + 1, boton: c.bottom <= innerHeight, chicos: [...l.querySelectorAll('.tm-avb')].filter((b) => b.getBoundingClientRect().height < 32).length }; });
  expect(r).toEqual({ cabe: true, boton: true, chicos: 0 });
});

// (9-dic, 20:49, Matías: «así en todas las páginas que tengan el asistente») El ícono del asistente, para todas las cuentas.
const CW5 = ['rgb(245, 163, 0)', 'rgb(227, 38, 54)', 'rgb(255, 215, 189)', 'rgb(62, 163, 152)', 'rgb(10, 9, 8)'];
async function esIcono(boton, lado) {
  const r = await boton.evaluate((e) => { const s = getComputedStyle(e), q = e.getBoundingClientRect(); return { w: Math.round(q.width), h: Math.round(q.height), fondo: getComputedStyle(e, '::before').backgroundImage, borde: s.borderTopColor, radio: s.borderRadius, nombre: e.getAttribute('aria-label') || '', texto: [...e.querySelectorAll('span')].map((x) => x.getBoundingClientRect().width).every((w) => w <= 1), img: [...e.querySelectorAll('img')].filter((x) => x.getBoundingClientRect().width > 0).length }; });
  expect(r.w).toBe(lado); expect(r.h).toBe(lado); expect(r.radio).toBe('50%'); expect(r.borde).toBe('rgb(255, 255, 255)');
  for (const c of CW5) expect(r.fondo).toContain(c);
  expect(r.fondo).not.toContain('rgb(205, 191, 166)');   // sin el arena: el negro de CW
  expect(r.nombre).toMatch(/ayud|help|pregúnta|dudas/i); expect(r.texto).toBe(true); expect(r.img).toBe(0);   // sin texto a la vista, sin cara ni robot
}
for (const activo of [true, false]) test(`El asistente flotante de Studio es el círculo de CW, sin texto, y abre el mismo chat (${activo ? 'con' : 'sin'} el tema)`, async ({ page }, ti) => {
  test.skip(esCel(ti), 'en el celular la ayuda de Studio vive en la barra de abajo');
  await studio(page, { activo });
  const b = page.locator('#aeAbrir');
  await expect(b).toBeVisible();
  await esIcono(b, 60);
  await b.click();
  await expect(page.locator('.ae-p')).toBeVisible();
});
test('El botón de la guía del panel de escucha es el mismo círculo de CW y abre la guía', async ({ page }) => {
  const s = servidorEscucha({});
  await page.route('**/functions/v1/**', s.responder);
  await page.goto(`/escucha/#t=${'b'.repeat(32)}`);
  await page.waitForSelector('#vPanel:not(.oculto)');   // (T1) la página se ve cuando ya cargó (antes se preguntaba en el primer instante)
  const b = page.locator('#guiaBtn');
  if (!(await b.isVisible())) { await expect(page.locator('#fbGuia')).toBeVisible(); return; }   // en el celular la ayuda va en la barra de filtros
  await esIcono(b, page.viewportSize().width < 720 ? 56 : 60);
  await b.click();
  await expect(page.locator('#guia')).toBeVisible();
});
test('El asistente de la página de entrada de Mi cuenta es el círculo de CW', async ({ page }) => {
  await page.route('**/functions/v1/**', (r) => r.fulfill({ json: {} }));
  await page.goto('/cuenta/?lang=es');
  const b = page.locator('#aeAbrir');
  await expect(b).toBeVisible();
  await esIcono(b, page.viewportSize().width < 720 ? 56 : 60);
  await b.click();
  await expect(page.locator('.ae-p')).toBeVisible();
});

// (9-dic, 23:00, Matías) «Todas» = un círculo con el color de cada marca de la cuenta, en el chip, los avatares y el selector.
test('«Todas» es un círculo con el color de cada marca (no una letra ni un logo), en el chip, el menú y el selector', async ({ page }, ti) => {
  await studio(page, ti.project.name === 'cel' ? {} : {});
  const sel = esCel(ti) ? '.cabeza .tm-chip .tm-av' : '.tm-lado [data-tm-elegir=""] .tm-av';
  await expect(page.locator(sel)).toHaveClass(/tm-todas/);
  const fondo = await page.locator(sel).evaluate((e) => getComputedStyle(e).backgroundImage);
  expect(fondo).toContain('conic-gradient');
  for (const c of ['rgb(28, 105, 212)', 'rgb(215, 38, 61)', 'rgb(184, 151, 90)', 'rgb(245, 163, 0)']) expect(fondo).toContain(c);   // BMW, MINI, DIOR, Marketplace
  expect(fondo).toContain('rgb(22, 88, 142)');   // Motorrad: su acento se parece al rojo de MINI, va su azul
  await expect(page.locator(sel)).toHaveText('');
  await expect(page.locator(sel).locator('img')).toHaveCount(0);
  const b = await page.locator(sel).evaluate((e) => getComputedStyle(e).borderTopColor);
  expect(b).toBe('rgb(255, 255, 255)');
  if (esCel(ti)) await page.locator('.cabeza .tm-chip').tap(); else await page.keyboard.press('Control+k');
  await expect(page.locator('dialog.tm-sel .tm-op').first().locator('.tm-av')).toHaveClass(/tm-todas/);
});
test('Con una sola marca no hay «Todas» ni tema (no hace falta)', async ({ page }, ti) => {
  test.skip(esCel(ti), 'una vez basta');
  await montar(page, { cambios: { panel: { marcas: { marcas: ['BMW'], uso: [], yo: 'u:7', tema: tema() } } } });
  await page.goto('/panel/?lang=es#/inicio');
  await expect(page.locator('.lado')).toBeVisible();
  await page.waitForTimeout(800);
  await expect(page.locator('.tm-todas, .tm-lado, .cabeza .tm-chip')).toHaveCount(0);
});
test('Panel de escucha: «Todas» también es el círculo de las marcas', async ({ page }) => {
  const s = servidorEscucha({ datos: { ...datosDemo(), cuenta: { ...CUENTA, marcas: MARCAS, yo: 'u:7' } }, manejar: (a) => (a === 'marcas' ? { marcas: MARCAS, uso: [], yo: 'u:7', tema: tema() } : undefined) });
  await page.route('**/functions/v1/**', s.responder);
  await page.goto(`/escucha/#t=${'b'.repeat(32)}`);
  await expect(page.locator('#marcaHost .tm-chip .tm-av')).toHaveClass(/tm-todas/);
});

// (9-dic, 23:00) La web de CW (portada y páginas con el asistente de CW): el mismo círculo, sin texto. Las webs de las marcas no cambian.
test('Portada de CW: el botón del asistente es el círculo de CW, sin texto, y abre el chat', async ({ page }) => {
  await page.route('https://creativewhisper.net/asistente/asistente.js', (r) => r.fulfill({ path: '../asistente/asistente.js', contentType: 'text/javascript' }));
  await page.route('**/functions/v1/**', (r) => r.fulfill({ json: {} }));
  await page.goto('/');
  const fab = page.locator('#cw-asistente .fab');
  await expect(fab).toBeVisible({ timeout: 15000 });
  const r = await fab.evaluate((e) => { const s = getComputedStyle(e), q = e.getBoundingClientRect(), t = e.querySelector('.txt').getBoundingClientRect(); return { w: Math.round(q.width), h: Math.round(q.height), radio: s.borderRadius, fondo: getComputedStyle(e, '::before').backgroundImage, borde: s.borderTopColor, nombre: e.getAttribute('aria-label') || '', txt: t.width <= 1 }; });
  const lado = page.viewportSize().width < 720 ? 56 : 60;
  expect([r.w, r.h, r.radio, r.borde, r.txt]).toEqual([lado, lado, '50%', 'rgb(255, 255, 255)', true]);
  for (const c of ['rgb(245, 163, 0)', 'rgb(227, 38, 54)', 'rgb(255, 215, 189)', 'rgb(62, 163, 152)', 'rgb(10, 9, 8)']) expect(r.fondo).toContain(c);
  expect(r.nombre.length).toBeGreaterThan(3);
  await fab.click();
  await expect(page.locator('#cw-asistente .chat')).toBeVisible();
});
test('La web de una marca (otro «sitio») conserva su botón con texto', async ({ page }) => {
  await page.route('**/functions/v1/**', (r) => r.fulfill({ json: {} }));
  await page.setContent('<!doctype html><html lang="es"><body><script>window.CW_ASISTENTE = { sitio: "torote" };</script></body></html>');
  await page.addScriptTag({ path: '../asistente/asistente.js' });
  const fab = page.locator('#cw-asistente .fab');
  await expect(fab).toBeVisible({ timeout: 15000 });
  await expect(fab).not.toHaveClass(/circulo/);
  expect(await fab.locator('.txt').evaluate((e) => e.getBoundingClientRect().width)).toBeGreaterThan(20);
});

// (9-dic, 23:55, Matías) El reporte de competencia lleva el logo de la marca arriba a la derecha, sobre «Preparado por».
import { readFileSync as leerB1 } from 'node:fs';
const DC = JSON.parse(leerB1(new URL('./competencia-e5c-datos.json', import.meta.url)));
async function reporte(page, o = {}) {
  if (o.marca) await page.addInitScript((m) => { try { localStorage.setItem('dw-marca:u:7', m); } catch (e) { /* sin almacenamiento */ } }, o.marca);
  await page.addInitScript(() => { sessionStorage.setItem('cw-cuenta-token', 'a'.repeat(32)); });
  await page.route('**/functions/v1/agente-*', (r) => r.fulfill({ json: {} }));
  await page.route('**/functions/v1/mercado-cliente', (r) => r.fulfill({ json: { activo: false } }));
  await page.route('https://ejemplo.test/**', (r) => r.fulfill(logoPrueba(r.request().url())));
  await page.route('https://scontent.cdninstagram.com/**', (r) => r.fulfill({ status: 404, body: '' }));
  await page.route('**/functions/v1/cuenta-cliente', async (r) => { const b = r.request().postDataJSON() || {};
    await r.fulfill({ json: b.accion === 'inicio' ? { cuenta: { nombre: 'Álvarez Barba', etapa: 'activa', trato: 'usted', modo_demo: true }, usuario: { nombre: 'Gerencia', rol: 'dueno' }, plan: { nombre: 'Empresas', plan: 'empresas' }, plan_tope: true, conexiones: [], panel: { token: 'b'.repeat(32) }, consumo: { total: null, usados: 40, restantes: null, nivel: 'sin_tope' } }
      : b.accion === 'arranque' ? { terminado: true, paso: 6, pasos: [] } : b.accion === 'panel_token' ? { token: 'b'.repeat(32) } : {} }); });
  const { _nota, ...d } = DC;
  await page.route('**/functions/v1/panel-cliente', async (r) => { const b = r.request().postDataJSON() || {};
    if (b.accion === 'posts') return r.fulfill({ json: { posts: [], yo: { rol: 'dueno', puede_editar: true, puede_aprobar: true }, horas: null, cierre: null, producciones: [] } });
    if (b.accion === 'marcas') return r.fulfill({ json: { marcas: MARCAS, yo: 'u:7', uso: [], tema: tema({ activo: o.activo !== false, logos: o.logos || {} }) } });
    if (b.accion === 'avisos') return r.fulfill({ json: { avisos: [], no_leidos: 0, yo: { rol: 'dueno' }, push: { disponible: false } } });
    if (b.accion === 'competencia_ver') return r.fulfill({ json: { ...d, reportes: [{ mes: d.mes, formal: true, numero: 1, de: 6 }] } });
    if (b.accion === 'competencia_reporte') return r.fulfill({ json: { empresa: 'Álvarez Barba', reporte: { mes: d.mes, formal: true, numero: 1, de: 6, competidores: d.competidores, por_marca: { BMW: d.resumen.BMW, DIOR: d.resumen.DIOR }, todas: d.resumen.todas, propuestas: [], propias: d.propias, cambios: [] } } });
    return r.fulfill({ json: {} });
  });
  await page.goto('/panel/?lang=es#/competencia');
  await page.locator('[data-cx-rep]').first().click();
  await expect(page.locator('.rp-hoja')).toBeVisible();
}
test('Reporte de competencia: el logo de BMW va arriba a la derecha, sobre «Preparado por», y se imprime', async ({ page }) => {
  await reporte(page, { marca: 'BMW', logos: { BMW: 'cubrir' } });
  await expect(page.locator('.rp-cab')).toContainText(/reporte 1 de 6/i);
  const logo = page.locator('.rp-meta .rp-logo .tm-av');
  await expect(logo.locator('img')).toHaveAttribute('src', /logo-prueba-BMW/);
  const [l, p, cab] = await Promise.all([logo.boundingBox(), page.locator('.rp-meta .mono').first().boundingBox(), page.locator('.rp-cab').boundingBox()]);
  expect(l.y + l.height).toBeLessThanOrEqual(p.y + 1);   // encima de «Preparado por»
  expect(l.x).toBeGreaterThan(cab.x + cab.width / 2);   // a la derecha (en el celular, junto al título)
  const h1 = await page.locator('.rp-cab h1').boundingBox();
  expect(h1.x + h1.width <= l.x + 1 || h1.y >= l.y + l.height).toBe(true);   // no tapa el título
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.emulateMedia({ media: 'print' });
  await expect(logo).toBeVisible();
  expect(await logo.evaluate((e) => getComputedStyle(e).printColorAdjust || getComputedStyle(e).webkitPrintColorAdjust)).toBe('exact');
});
test('Reporte de competencia: sin logo va la letra; en «Todas», el círculo de las marcas', async ({ page }, ti) => {
  test.skip(esCel(ti), 'una vez basta');
  await reporte(page, { marca: 'DIOR' });
  await expect(page.locator('.rp-meta .rp-logo .tm-av')).toHaveText('D');
  await page.locator('[data-rp-cerrar]').click();
  await page.evaluate(() => Marcas.elegir(''));
  await page.locator('[data-cx-rep]').first().click();
  await expect(page.locator('.rp-meta .rp-logo .tm-av')).toHaveClass(/tm-todas/);
});
test('Reporte de competencia sin el tema: la cabecera queda como antes', async ({ page }, ti) => {
  test.skip(esCel(ti), 'una vez basta');
  await reporte(page, { marca: 'BMW', activo: false });
  await expect(page.locator('.rp-meta')).toContainText('Preparado por');
  await expect(page.locator('.rp-logo')).toHaveCount(0);
});

// I1 · 10-dic-2026 · «Instalar Digital Whisper» en la computadora (pedido de Matías, 00:15).
// Un botón visible en Studio (menú lateral, abajo; «Más secciones» en el celular), en Mi cuenta y en el panel de escucha.
// El evento beforeinstallprompt se emula (Chromium de pruebas no lo dispara solo). Respuestas simuladas: no se instala nada de verdad.
// CAPTURAS=<carpeta> guarda las capturas (i1-capturas).
import { test, expect } from '@playwright/test';

const captura = async (page, nombre) => { if (process.env.CAPTURAS) { await page.waitForTimeout(300); await page.screenshot({ path: `${process.env.CAPTURAS}/${nombre}-${page.viewportSize().width}.png` }); } };
const SAFARI = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_2) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.2 Safari/605.1.15';
const FIREFOX = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:133.0) Gecko/20100101 Firefox/133.0';
const ENLACE = 'a'.repeat(32);

// El evento falso: prompt() cuenta las veces; userChoice responde lo que diga la prueba.
const FALSO = () => {
  window.__prompts = 0;
  window.__bip = (outcome = 'accepted') => { const e = new Event('beforeinstallprompt', { cancelable: true }); e.prompt = async () => { window.__prompts++; }; e.userChoice = Promise.resolve({ outcome, platform: 'web' }); window.dispatchEvent(e); };
};
const enApp = () => { const mm = window.matchMedia.bind(window); window.matchMedia = (q) => (/display-mode:\s*standalone/.test(q) ? { matches: true, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} } : mm(q)); };

async function studio(page, { hash = '#/inicio', lang = 'es', token = true, pedidos = [] } = {}) {
  await page.addInitScript(FALSO);
  if (token) await page.addInitScript((t) => { if (!sessionStorage.getItem('cw-cuenta-token')) sessionStorage.setItem('cw-cuenta-token', t); }, ENLACE);
  await page.route('**/functions/v1/cuenta-cliente', async (r) => { const b = r.request().postDataJSON() || {}; pedidos.push(b);
    await r.fulfill({ json: b.accion === 'inicio' ? { cuenta: { nombre: 'Bataka', etapa: 'activa' }, usuario: { nombre: 'Prueba', rol: 'admin' }, plan: { nombre: 'Completo', plan: 'completo' }, conexiones: [], panel: { token: 'b'.repeat(32) } }
      : b.accion === 'arranque' ? { terminado: true, paso: 6, pasos: [] } : b.accion === 'panel_token' ? { token: 'b'.repeat(32) } : {} }); });
  await page.route('**/functions/v1/panel-cliente', (r) => { const b = r.request().postDataJSON() || {}; r.fulfill({ json: b.accion === 'posts' ? { posts: [] } : b.accion === 'avisos' ? { avisos: [], no_leidos: 0 } : { ok: true } }); });
  await page.route('**/functions/v1/mercado-cliente', (r) => r.fulfill({ json: {} }));
  await page.route('**/functions/v1/agente-*', (r) => r.fulfill({ json: {} }));
  await page.goto(`/panel/?lang=${lang}${hash}`);
  await page.waitForTimeout(600);
}
const esCel = (page) => page.viewportSize().width < 600;
// Dónde va el botón: computadora, el menú lateral; celular, la hoja «Más secciones».
async function boton(page) {
  if (esCel(page)) { if (!(await page.locator('#navHoja[open]').count())) await page.locator('#navMas').click(); return page.locator('#navHoja .nav-hoja-pie .dwi-b'); }
  return page.locator('.lado .abajo .dwi-b');
}
async function sinDesborde(page) { const a = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]); expect(a[0], 'nada se sale de la pantalla').toBeLessThanOrEqual(a[1] + 1); }

test('Chrome/Edge: sin el aviso del navegador no sale; con él sale, se toca, instala y desaparece', async ({ page }) => {
  await studio(page);
  await expect(page.locator('.dwi-b')).toHaveCount(0);
  await page.evaluate(() => window.__bip('accepted'));
  const b = await boton(page);
  await expect(b).toBeVisible();
  await expect(b).toHaveText('Instalar Digital Whisper');
  await expect(b.locator('img')).toHaveAttribute('src', '/assets/pwa/icono-192.png');
  await captura(page, 'studio-boton');
  await sinDesborde(page);
  await b.click();
  await expect.poll(() => page.evaluate(() => window.__prompts)).toBe(1);
  await page.evaluate(() => window.dispatchEvent(new Event('appinstalled')));
  if (esCel(page)) { await page.keyboard.press('Escape'); await page.locator('#navMas').click(); }
  await expect(page.locator('.dwi-b')).toHaveCount(0);
  // Al instalar, el enlace de la cuenta queda listo para la ventana de la app (no se imprime: solo se compara).
  expect(await page.evaluate((t) => localStorage.getItem('cw-app-cuenta') === t, ENLACE)).toBe(true);
});

test('Cancelar la instalación: el botón se va y el enlace no queda guardado', async ({ page }) => {
  await studio(page);
  await page.evaluate(() => window.__bip('dismissed'));
  await (await boton(page)).click();
  await expect.poll(() => page.evaluate(() => window.__prompts)).toBe(1);
  expect(await page.evaluate(() => localStorage.getItem('cw-app-cuenta'))).toBeNull();
});

test('La campana y el botón comparten el mismo aviso del navegador (no se pisan)', async ({ page }) => {
  test.skip(esCel(page), 'la campana se prueba en la computadora');
  await studio(page);
  await page.evaluate(() => window.__bip('accepted'));
  await expect(page.locator('.lado .abajo .dwi-b')).toBeVisible();
  await page.locator('#campanaHost .cp-b').click();
  const enCampana = page.locator('[data-cp="instalar"]');
  await expect(enCampana).toBeVisible();
  await enCampana.click();
  await expect.poll(() => page.evaluate(() => window.__prompts)).toBe(1);
  await expect(page.locator('.dwi-b'), 'ya se usó el aviso: el botón del menú se va').toHaveCount(0);
});

test('Ya instalada (standalone): no sale, y la app abre la cuenta con el enlace recordado', async ({ page }) => {
  await page.addInitScript(enApp);
  await page.addInitScript((t) => localStorage.setItem('cw-app-cuenta', t), ENLACE);
  const pedidos = [];
  await studio(page, { token: false, pedidos });
  await page.evaluate(() => window.__bip('accepted'));
  await page.waitForTimeout(300);
  await expect(page.locator('.dwi-b')).toHaveCount(0);
  expect(pedidos.some((b) => b.accion === 'inicio' && b.t === ENLACE), 'Studio entra con el enlace recordado').toBe(true);
  await expect(page.locator(esCel(page) ? '.movil-nav' : '.lado')).toBeVisible();
  // Salir (la página quita el enlace de la sesión): la app lo olvida.
  await page.evaluate(() => sessionStorage.removeItem('cw-cuenta-token'));
  await expect.poll(() => page.evaluate(() => localStorage.getItem('cw-app-cuenta')), { timeout: 4000 }).toBeNull();
});

test('Ya instalada, sin enlace ni correo: Studio pide ingresar (un paso claro)', async ({ page }) => {
  await page.addInitScript(enApp);
  await studio(page, { token: false });
  await expect(page.getByRole('link', { name: 'Ingresar' })).toBeVisible();
});

for (const lang of ['es', 'en']) {
  test(`Safari en Mac: la hoja «Archivo → Agregar al Dock» (${lang})`, async ({ browser }, info) => {
    const vp = info.project.use.viewport;
    const ctx = await browser.newContext({ userAgent: SAFARI, viewport: vp, baseURL: info.project.use.baseURL || 'http://127.0.0.1:4173' }); const page = await ctx.newPage();
    await studio(page, { lang });
    const b = await boton(page);
    await expect(b).toBeVisible();
    await expect(b).toHaveText(lang === 'en' ? 'Install Digital Whisper' : 'Instalar Digital Whisper');
    await b.click();
    const h = page.locator('#dwiHoja');
    await expect(h).toBeVisible();
    await expect(h).toContainText(lang === 'en' ? 'File → Add to Dock' : 'Archivo → Agregar al Dock');
    await expect(h).toContainText(lang === 'en' ? 'The first time, sign in with your email.' : 'La primera vez, ingresa con tu correo.');
    await expect(h.locator('svg.dwi-dib')).toBeVisible();
    const bb = await h.boundingBox(); expect(bb.width).toBeLessThanOrEqual(vp.width);
    await captura(page, `safari-hoja-${lang}`);
    await sinDesborde(page);
    await h.locator('[data-dwi-cerrar]').click();
    await expect(h).toBeHidden();
    await ctx.close();
  });
}

test('Firefox en la computadora: una línea, se instala desde Chrome, Edge o Safari', async ({ browser }, info) => {
  test.skip(info.project.name === 'cel', 'Firefox en la computadora');
  const ctx = await browser.newContext({ userAgent: FIREFOX, viewport: info.project.use.viewport, baseURL: info.project.use.baseURL || 'http://127.0.0.1:4173' }); const page = await ctx.newPage();
  await studio(page);
  await page.locator('.lado .abajo .dwi-b').click();
  await expect(page.locator('#dwiHoja')).toContainText('Abre Digital Whisper en Chrome, Edge o Safari');
  await captura(page, 'firefox-hoja');
  await ctx.close();
});

test('Mi cuenta y el panel de escucha también lo llevan (cabecera)', async ({ page }) => {
  await page.addInitScript(FALSO);
  await page.route('**/functions/v1/**', (r) => r.fulfill({ status: 401, json: { error: 'sin sesión' } }));
  await page.goto('/cuenta/?lang=es');
  await page.evaluate(() => window.__bip('accepted'));
  const c = page.locator('header .cab > .dwi-b');
  await expect(c).toBeVisible();
  await expect(c).toHaveAttribute('aria-label', 'Instalar Digital Whisper');
  const hijos = await page.locator('header .cab > *').evaluateAll((xs) => xs.map((x) => x.id || x.className));
  expect(hijos.indexOf('campanaHost') - hijos.findIndex((x) => /dwi-b/.test(x)), 'va justo antes de la campana').toBe(1);
  await captura(page, 'cuenta-boton');
  await sinDesborde(page);
  await page.goto('/escucha/');
  await page.evaluate(() => window.__bip('accepted'));
  await expect(page.locator('#vPanel .top .acciones > .dwi-b')).toHaveCount(1);
});

test('El manifiesto: nombre, id, inicio, alcance, íconos y los atajos Aprobar, Competencia y Mi cuenta (con inglés)', async ({ request }) => {
  const m = await (await request.get('/manifest-dw.webmanifest')).json();
  expect(m.name).toBe('Digital Whisper'); expect(m.id).toBe('/panel/'); expect(m.start_url).toBe('/panel/'); expect(m.scope).toBe('/'); expect(m.display).toBe('standalone');
  expect(m.icons.map((i) => i.sizes)).toEqual(expect.arrayContaining(['192x192', '512x512']));
  expect(m.icons.some((i) => i.purpose === 'maskable')).toBe(true);
  expect(m.shortcuts.map((s) => s.url)).toEqual(['/panel/#/aprobar', '/panel/#/competencia', '/cuenta/']);
  expect(m.shortcuts.map((s) => s.name_localized.en.value)).toEqual(['Approve content', 'Competition', 'My account']);
  expect(m.handle_links).toBe('preferred');
  for (const i of m.icons) expect((await request.get(i.src)).ok(), i.src).toBe(true);
});

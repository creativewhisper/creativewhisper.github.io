// Ancho en computadora: /cuenta/, el panel de gerencia que va dentro (/escucha/, en un iframe) y /panel/ usan el ancho de una
// pantalla grande (a 1920 px el contenedor principal mide más de 1300 px) y nada se sale de la pantalla en el celular (390 px).
// Las respuestas del servidor se simulan: no se entra a ninguna cuenta real.
import { test, expect } from '@playwright/test';

function datos() {
  const ahora = Date.now(), S = ['positivo', 'neutral', 'negativo'], C = ['whatsapp', 'instagram', 'web'], K = ['consulta', 'queja', 'interes'];
  const mensajes = Array.from({ length: 60 }, (_, i) => ({ i, t: new Date(ahora - i * 2 * 3600e3).toISOString(), z: 'z' + (i % 20), s: S[i % 3], p: 40 + (i * 7) % 50, x: 'Hola, ¿cuánto cuesta?', c: C[i % 3], k: K[i % 3], m: 'precios', ic: i % 4 === 0 }));
  const casos = Array.from({ length: 4 }, (_, i) => ({ id: 'c' + i, codigo: 'Q-' + i, creado: new Date(ahora - i * 5 * 3600e3).toISOString(), estado: 'abierto', prioridad: 'media', area: 'operaciones', canal: 'whatsapp', tipo: 'queja', resumen: 'Llegó tarde', tema: 'envíos', z: 'z' + i }));
  return { mensajes, casos, opiniones: [], sorteo: [], interesados: [], generado: new Date().toISOString(), cuenta: { nombre: 'Prueba', asistente: 'Taka', config: { modulos: { interesados: true } } } };
}

async function sesion(page) {
  // Playwright prueba primero la última ruta registrada: la general va antes que las específicas.
  await page.route('**/functions/v1/**', (r) => r.fulfill({ json: {} }));   // app-cliente, alta-cliente, agentes: vacías
  await page.addInitScript(() => { try { sessionStorage.setItem('cw-cuenta-token', 'a'.repeat(32)); } catch (e) { /* nada */ } });
  await page.route('**/functions/v1/cuenta-cliente', async (r) => { const b = r.request().postDataJSON() || {};
    const j = b.accion === 'inicio' ? { cuenta: { nombre: 'Prueba', etapa: 'activa' }, usuario: { nombre: 'Prueba', rol: 'admin' }, plan: { nombre: 'Empresas' }, conexiones: [], panel: { token: 'b'.repeat(32) }, pasos: [], resumen: {} }
      : b.accion === 'arranque' ? { terminado: true, paso: 6, pasos: [] } : b.accion === 'panel_token' ? { token: 'b'.repeat(32) } : {};
    await r.fulfill({ json: j }); });
  const D = datos();
  await page.route('**/functions/v1/panel-cliente', (r) => { const b = r.request().postDataJSON() || {}; return r.fulfill({ json: b.accion === 'datos' ? D : b.accion === 'posts' ? { posts: [] } : {} }); });
  await page.route('**/functions/v1/mercado-cliente', (r) => r.fulfill({ status: 403, json: { sin_modulo: true } }));
  await page.route('**/auth/v1/**', (r) => r.fulfill({ json: {} }));
  await page.route('**/rest/v1/**', (r) => r.fulfill({ json: [] }));
}
const desborde = (p) => p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
const panelDentro = (page) => page.frameLocator('iframe.panel');

test.describe('computadora de 1920 px', () => {
  test.beforeEach(({}, info) => test.skip(info.project.name !== 'pc', 'solo en computadora'));
  test.use({ viewport: { width: 1920, height: 1080 } });

  test('/cuenta/: el contenedor principal mide más de 1300 px y el panel de gerencia usa 4 columnas sin cortar los filtros', async ({ page }) => {
    await sesion(page);
    await page.goto('/cuenta/#panel');
    await expect(page.locator('iframe.panel')).toBeVisible();
    expect((await page.locator('main').boundingBox()).width).toBeGreaterThan(1300);
    expect(await desborde(page)).toBeLessThanOrEqual(1);
    const f = panelDentro(page);
    await expect(f.locator('#kpis .kpi').first()).toBeVisible();
    const marco = page.frames().find((x) => x.url().includes('/escucha/'));
    const m = await marco.evaluate(() => { const b = document.querySelector('#barra'), k = document.querySelector('#kpis');
      return { cols: getComputedStyle(k).gridTemplateColumns.split(' ').length, n: k.children.length, barra: b.scrollWidth - b.clientWidth, doc: document.documentElement.scrollWidth - document.documentElement.clientWidth }; });
    expect(m.cols).toBe(m.n >= 7 ? 4 : 6);   // 8-dic: con «Para atender» son 7 u 8 indicadores, de 4 en 4
    expect(m.barra).toBeLessThanOrEqual(1);   // la barra de filtros cabe (o pasa a dos líneas), no se corta
    expect(m.doc).toBeLessThanOrEqual(1);
  });

  test('/panel/: el contenedor principal mide más de 1300 px', async ({ page }) => {
    await sesion(page);
    await page.goto('/panel/#/inicio');
    await expect(page.locator('.cont').first()).toBeVisible();
    // El panel vuelve a pintar .cont cuando llegan los datos: se mide hasta que quede, no en un instante en que puede no existir.
    await expect.poll(async () => (await page.locator('.cont').first().boundingBox())?.width ?? 0).toBeGreaterThan(1300);
    expect(await desborde(page)).toBeLessThanOrEqual(1);
  });
});

test.describe('celular de 390 px', () => {
  test.beforeEach(({}, info) => test.skip(info.project.name !== 'cel', 'solo en celular'));

  for (const ruta of ['/cuenta/#inicio', '/cuenta/#panel', '/panel/#/inicio']) {
    test(`${ruta}: nada se sale de la pantalla`, async ({ page }) => {
      await sesion(page);
      await page.goto(ruta);
      await page.waitForLoadState('networkidle');
      await page.waitForTimeout(800);
      expect(page.viewportSize().width).toBe(390);
      expect(await desborde(page)).toBeLessThanOrEqual(1);
      if (ruta.includes('panel') && ruta.startsWith('/cuenta/')) {
        await expect(panelDentro(page).locator('#kpis .kpi').first()).toBeVisible();
        const marco = page.frames().find((x) => x.url().includes('/escucha/'));
        expect(await marco.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1);
      }
    });
  }
});

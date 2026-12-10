// M2 · 9-dic-2026 · Capturas de Studio → Mercado de Álvarez Barba, antes y después del rediseño (pedido de Matías, 23:18).
// Solo corre con M2_DATOS=<archivo .json> (las publicaciones que devolvía el ranking de AB, con las direcciones de las portadas
// que sirve Instagram mientras están vigentes; ese archivo NO va al repositorio) y CAPTURAS=<carpeta>. ANTES=1 simula la respuesta
// del servidor de antes (las publicaciones sin «por qué» también llegaban). Todo lo demás se simula: no se crea nada ni se gasta.
import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { MARCAS, tema } from './tema-marca-datos.mjs';

const ARCH = process.env.M2_DATOS, ANTES = process.env.ANTES === '1';
test.skip(!ARCH || !process.env.CAPTURAS, 'solo para las capturas de M2');
const DATOS = ARCH ? JSON.parse(readFileSync(ARCH, 'utf8')) : [];

const fila = (p) => ({ ...p, medido: '2026-12-10T04:34:00Z', dia: 'lunes', hora: 10, analisis: ANTES && p.nueva ? null : { ...p.analisis, idea: p.analisis.por_que, dia: 'lunes', hora: 10 } });
function ranking(b) {
  const xs = DATOS.map(fila).filter((p) => !b.marca || p.marca === b.marca);
  const vis = ANTES ? xs : xs.filter((p) => p.analisis);
  return { dias: b.dias || 7, filtro: {}, total: xs.length, sin_explicar: xs.length - vis.length, cuentas: vis.filter((p) => p.puntaje != null), hashtags: vis.filter((p) => p.puntaje == null) };
}
const cargarImagenes = async (page) => { await page.evaluate(async () => { document.querySelectorAll('img[loading=lazy]').forEach((i) => { i.loading = 'eager'; }); for (let y = 0; y < document.body.scrollHeight; y += 500) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 120)); } window.scrollTo(0, 0); });
  await page.waitForFunction(() => [...document.querySelectorAll('#cont img')].every((i) => i.complete && i.naturalWidth > 0), null, { timeout: 40_000 }).catch(() => {}); await page.waitForTimeout(1500); };
const captura = async (page, nombre, entera = true) => { if (entera) await cargarImagenes(page); await page.screenshot({ path: `${process.env.CAPTURAS}/${ANTES ? 'antes' : 'despues'}-${nombre}-${page.viewportSize().width}.png`, fullPage: entera }); };

async function studio(page) {
  await page.addInitScript(() => { sessionStorage.setItem('cw-cuenta-token', 'a'.repeat(32)); });
  await page.route('**/functions/v1/agente-*', (r) => r.fulfill({ json: {} }));
  await page.route('https://www.instagram.com/**', (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html><meta charset="utf-8"><body style="margin:0;display:grid;place-items:center;height:100vh;font:15px sans-serif;background:#fafafa;color:#555">Visor oficial de Instagram</body>' }));
  await page.route('**/functions/v1/cuenta-cliente', async (r) => { const b = r.request().postDataJSON() || {};
    await r.fulfill({ json: b.accion === 'inicio' ? { cuenta: { nombre: 'Álvarez Barba', slug: 'alvarez-barba', etapa: 'activa', trato: 'usted', modo_demo: true }, usuario: { nombre: 'Gerencia', rol: 'dueno' }, plan: { nombre: 'Empresas', plan: 'empresas' }, plan_tope: true, conexiones: [], panel: { token: 'b'.repeat(32) }, consumo: { total: null, usados: 40, restantes: null, nivel: 'sin_tope' } }
      : b.accion === 'arranque' ? { terminado: true, paso: 6, pasos: [] } : b.accion === 'panel_token' ? { token: 'b'.repeat(32) } : {} }); });
  await page.route('**/functions/v1/panel-cliente', async (r) => { const b = r.request().postDataJSON() || {};
    if (b.accion === 'marcas') return r.fulfill({ json: { marcas: MARCAS, uso: [], yo: 'u:7', tema: tema() } });
    if (b.accion === 'posts') return r.fulfill({ json: { posts: [], yo: { rol: 'dueno', puede_editar: true, puede_aprobar: true }, marcas: MARCAS } });
    if (b.accion === 'avisos') return r.fulfill({ json: { avisos: [], no_leidos: 0, yo: { rol: 'dueno' }, push: { disponible: false } } });
    if (b.accion === 'producciones') return r.fulfill({ json: { producciones: [], marcas: MARCAS, sedes: [], puedo: { pedir: true }, trato: 'usted' } });
    return r.fulfill({ json: {} }); });
  await page.route('**/functions/v1/mercado-cliente', async (r) => { const b = r.request().postDataJSON() || {};
    const cu = [...new Set(DATOS.filter((p) => p.cuenta).map((p) => p.cuenta))];
    const est = { activo: true, imagenes: true, permiso_fotos: true, referencias: true, ideas: false, industria: 'autos', hashtags: ['missdior'], hashtags_info: [{ etiqueta: 'missdior', marca: 'DIOR', alcance: 'global' }],
      cuentas: cu.map((u, i) => { const p = DATOS.find((x) => x.cuenta === u); return { id: i + 1, usuario: u, origen: 'cuenta', activo: true, seguidores: p.seguidores, marca: p.marca, alcance: p.alcance }; }),
      ultima: { id: 40, creado: '2026-12-10T04:30:00Z', terminado: '2026-12-10T04:35:00Z', estado: 'lista', cuentas: 24, posts: 593, hashtags: 1, analizados: 24, avisos: [], cruce: null },
      sugeridas: [], productos: [], tarifa: { investigacion: 10, imagen_ia: 2, pieza: 3 }, limite: { cuentas: 24, hashtags: 3 }, creditos: null };
    const j = b.accion === 'estado' ? est : b.accion === 'ranking' ? ranking(b) : b.accion === 'recreadas' ? { recreadas: [], referencias: [] } : b.accion === 'estilo_ver' ? { marcas: [] } : {};
    await r.fulfill({ json: j }); });
  await page.goto('/panel/?lang=es#/mercado');
  await expect(page.locator('#cont h1')).toContainText('Qué funciona', { timeout: 20_000 });
}

test('Mercado de AB · página entera, al abrir y el visor', async ({ page }) => {
  test.setTimeout(180_000);
  await studio(page);
  await cargarImagenes(page);
  await captura(page, '01-mercado-al-abrir', false);
  await captura(page, '02-mercado-entera');
  if (ANTES) {
    await page.locator('.mk-p').first().scrollIntoViewIfNeeded();
    await captura(page, '03-sin-explicacion', false);
    return;
  }
  await page.locator('.mk-gi').first().locator('[data-mk-ver]').click();
  await expect(page.locator('#cxVisor')).toBeVisible();
  await page.waitForTimeout(600);
  await captura(page, '03-visor-abierto', false);
  await page.locator('#cxVisor [data-recrear]').click();
  await expect(page.locator('#hdHoja')).toBeVisible();
  await page.waitForTimeout(400);
  await captura(page, '04-hoja-recrear-agendar', false);
  await page.locator('#hdHoja .hd-bot [data-hd-cancelar]').click();
  await page.locator('#cxVisor .cx-v-c [data-cx-cerrar]').click();
  // Un hashtag (#missdior): también con «Recrear con mi marca».
  await page.locator('select[data-mk-hashtag]').selectOption('missdior');
  await expect(page.locator('.mk-gi')).toHaveCount(DATOS.filter((p) => p.hashtag).length);
  await cargarImagenes(page);
  await captura(page, '05-filtro-hashtag', false);
  await page.locator('select[data-mk-hashtag]').selectOption('');
  await page.locator('details[data-pleg="ranking"] > summary').click();
  await page.locator('details[data-pleg="ranking"]').scrollIntoViewIfNeeded();
  await captura(page, '06-plegados-ranking-abierto', false);
});

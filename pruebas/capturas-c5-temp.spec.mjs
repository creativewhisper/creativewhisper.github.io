// TEMPORAL (C5 · 12-dic): capturas de antes y después de Studio → Competencia, para mostrárselas a Matías. Se quita antes de unir.
// «Antes» sirve la versión de main (capturas-antes/), «después» la de esta rama. Mismos datos que competencia-c5.spec.mjs.
import { test, expect } from '@playwright/test';
import { readFileSync, mkdirSync } from 'node:fs';

const D = JSON.parse(readFileSync(new URL('./competencia-c3-datos.json', import.meta.url)));
const ANTES_JS = readFileSync(new URL('./capturas-antes/competencia.js', import.meta.url), 'utf8');
const ANTES_CSS = readFileSync(new URL('./capturas-antes/competencia.css', import.meta.url), 'utf8');
const DIR = new URL('./capturas-c5/', import.meta.url).pathname;
mkdirSync(DIR, { recursive: true });
// Una imagen de color para cada portada (el visor real no se usa aquí).
const COLORES = ['#2b2b2b', '#8a6d3b', '#3b5b8a', '#6b3b8a', '#3b8a6d', '#8a3b3b', '#555', '#a0825a'];
const svg = (i) => `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="500"><rect width="400" height="500" fill="${COLORES[i % COLORES.length]}"/></svg>`;
const conPortadas = (o) => (o ? { ...o, galeria: (o.galeria || []).map((g) => ({ ...g, portada: `https://scontent.cdninstagram.com/v/prueba-${g.id}.jpg` })) } : o);
const ver = (trato) => { const { _nota, ...d } = JSON.parse(JSON.stringify(D)); return { ...d, trato, competidores: d.competidores.map((c) => ({ ...c, organico: conPortadas(c.organico) })), propias: d.propias.map(conPortadas) }; };

async function studio(page, antes, trato = 'usted') {
  let n = 0;
  if (antes) {
    await page.route('**/panel/competencia.js*', (r) => r.fulfill({ body: ANTES_JS, contentType: 'application/javascript' }));
    await page.route('**/panel/competencia.css*', (r) => r.fulfill({ body: ANTES_CSS, contentType: 'text/css' }));
  }
  await page.route(/https:\/\/[a-z0-9.-]+\.cdninstagram\.com\//, (r) => r.fulfill({ body: svg(n++), contentType: 'image/svg+xml' }));
  await page.route('**/functions/v1/agente-*', (r) => r.fulfill({ json: {} }));
  await page.route('**/functions/v1/mercado-cliente', (r) => r.fulfill({ json: { activo: false } }));
  await page.addInitScript(() => { sessionStorage.setItem('cw-cuenta-token', 'a'.repeat(32)); });
  await page.route('**/functions/v1/cuenta-cliente', async (r) => { const b = r.request().postDataJSON() || {};
    await r.fulfill({ json: b.accion === 'inicio' ? { cuenta: { nombre: 'Álvarez Barba', etapa: 'activa', trato, modo_demo: true }, usuario: { nombre: 'Gerencia', rol: 'dueno' }, plan: { nombre: 'Empresas', plan: 'empresas' }, plan_tope: true, conexiones: [], panel: { token: 'b'.repeat(32) }, consumo: { total: null, usados: 40, restantes: null, nivel: 'sin_tope' } }
      : b.accion === 'arranque' ? { terminado: true, paso: 6, pasos: [] } : b.accion === 'panel_token' ? { token: 'b'.repeat(32) } : {} }); });
  await page.route('**/functions/v1/panel-cliente', async (r) => { const b = r.request().postDataJSON() || {};
    if (b.accion === 'posts') return r.fulfill({ json: { posts: [], yo: { rol: 'dueno', puede_editar: true, puede_aprobar: true }, horas: null, cierre: null, producciones: [] } });
    if (b.accion === 'marcas') return r.fulfill({ json: { marcas: D.marcas, yo: 'u:7', uso: [] } });
    if (b.accion === 'avisos') return r.fulfill({ json: { avisos: [], no_leidos: 0, yo: { rol: 'dueno' }, push: { disponible: false } } });
    if (b.accion === 'competencia_ver') return r.fulfill({ json: ver(trato) });
    return r.fulfill({ json: {} });
  });
  await page.goto('/panel/?lang=es#/competencia');
  await expect(page.locator('#cxAds')).toBeVisible({ timeout: 20_000 });
  await page.evaluate(async () => { document.querySelectorAll('img[loading=lazy]').forEach((i) => { i.loading = 'eager'; }); for (let y = 0; y < document.body.scrollHeight; y += 600) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 60)); } window.scrollTo(0, 0); });
  await page.waitForTimeout(400);
}

for (const cuando of ['antes', 'despues']) {
  test(`capturas · ${cuando}`, async ({ page }) => {
    await studio(page, cuando === 'antes');
    const w = page.viewportSize().width;
    await page.screenshot({ path: `${DIR}${cuando}-al-abrir-${w}.jpg`, type: 'jpeg', quality: 70 });
    await page.screenshot({ path: `${DIR}${cuando}-entera-${w}.jpg`, type: 'jpeg', quality: 60, fullPage: true });
    const alto = await page.evaluate(() => document.documentElement.scrollHeight);
    const palabras = await page.evaluate(() => [...document.querySelector('.cxc-main').children].filter((e) => !e.classList.contains('cx-pleg')).map((e) => e.innerText).join(' ').split(/\s+/).filter(Boolean).length);
    console.log(`MEDIDA ${cuando} ${w}: alto ${alto} px, palabras a la vista ${palabras}`);
  });
}

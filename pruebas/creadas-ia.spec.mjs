// IMG1 · 11-dic-2026 · Mi cuenta → Archivos: las imágenes creadas por la IA van solas en «Creadas por la IA / <marca>»,
// separadas de las fotos reales (pedido de Matías del 11-dic, 18:14). Se ven y se descargan; no se eligen, no se arrastran
// ni se mueven a una carpeta de fotos reales. A 1366 y a 390, de tú, de usted y en inglés.
// El servidor se simula: no se mueve, sube ni borra nada real.
import { test, expect as expectBase } from '@playwright/test';
const expect = expectBase.configure({ timeout: 15000 });
test.describe.configure({ timeout: 120000 });
import { archivos as base, marcas, IMG } from './archivos-a3-datos.mjs';

const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
const foto = async (page, nombre, info) => { if (process.env.CAPTURAS) await page.screenshot({ path: `${process.env.CAPTURAS}/${nombre}-${info.project.name === 'pc' ? 1366 : 390}.png`, fullPage: true }); };
// Las 4 de Ads (H1) que están en Archivos con procedencia «ia», y 3 creadas que no están en Archivos (cli_imagenes_ia).
const IA_EN_ARCHIVOS = [[552, 'BMW', 'Ad · BMW iX3 · El primero de una nueva era'], [553, 'DIOR', 'Ad · Miss Dior · Un perfume que huele a amor'], [554, 'MINI', 'Ad · Colores del Countryman'], [555, 'Marketplace', 'Ad · Llantas run flat: cómo cotizar']]
  .map(([id, marca, titulo]) => ({ id, tipo: 'foto', marca, titulo, nombre: titulo, carpeta_id: null, en_uso: 0, origen: 'cw', procedencia: 'ia', ia: true, url: `${IMG}ia${id}.jpg` }));
const CREADAS = [
  { id: 'ia-273', imagen_id: 273, tipo: 'foto', procedencia: 'ia', ia: true, solo_lectura: true, titulo: 'BMW X5 en la montaña', nombre: 'BMW X5 en la montaña', marca: 'BMW', url: `${IMG}c273.jpg`, post_id: 160, en_uso: 0 },
  { id: 'ia-95', imagen_id: 95, tipo: 'foto', procedencia: 'ia', ia: true, solo_lectura: true, titulo: 'Miss Dior con rosas', nombre: 'Miss Dior con rosas', marca: 'DIOR', url: `${IMG}c95.jpg`, post_id: null, en_uso: 0 },
  { id: 'ia-90', imagen_id: 90, tipo: 'foto', procedencia: 'ia', ia: true, solo_lectura: true, titulo: 'Imagen con IA 90', nombre: 'Imagen con IA 90', marca: null, url: `${IMG}c90.jpg`, post_id: null, en_uso: 0 },
];

function servidor() {
  const st = { archivos: [...base().map((f) => ({ ...f, procedencia: 'cliente' })), ...IA_EN_ARCHIVOS.map((f) => ({ ...f }))], pedidos: [] };
  const r = {
    archivos: () => ({ archivos: st.archivos, creadas: CREADAS, almacenamiento: { bytes: 52428800, limite_bytes: null }, carpetas: [], marcas: marcas(), sugerencias: [], yo: 'u:7', con_carpetas: true }),
    archivos_mover: (b) => ({ ok: true, movidos: b.ids.length, carpeta_id: b.carpeta_id }),
  };
  return { st, r };
}
async function abrir(page, { usted = false, idioma = 'es', srv = servidor() } = {}) {
  await page.addInitScript(() => { sessionStorage.setItem('cw-cuenta-token', 'a'.repeat(32)); });
  await page.route('https://ejemplo.test/**', (r) => r.fulfill({ body: PNG, contentType: 'image/png' }));
  await page.route('**/functions/v1/cuenta-cliente', async (rt) => { const b = rt.request().postDataJSON() || {}; srv.st.pedidos.push({ a: b.accion, b });
    const j = b.accion === 'inicio' ? { cuenta: { nombre: 'Álvarez Barba', etapa: 'activa', slug: 'alvarez-barba', ...(usted ? { trato: 'usted' } : {}) }, usuario: { nombre: 'Prueba', rol: 'admin' }, plan: { nombre: 'Empresas' }, conexiones: [], panel: { token: 'b'.repeat(32) }, consumo: { total: 1000, usados: 40, restantes: 960 } }
      : srv.r[b.accion] ? srv.r[b.accion](b) : b.accion === 'marcas_logos' ? { activo: false, marcas: [] } : b.accion === 'arranque' ? { terminado: true, paso: 6, pasos: [] } : {};
    await rt.fulfill({ json: j }); });
  await page.route('**/functions/v1/panel-cliente', (r) => r.fulfill({ json: {} }));
  await page.route('**/functions/v1/agente-*', (r) => r.fulfill({ json: {} }));
  await page.goto(`/cuenta/?lang=${idioma}#archivos`);
  await page.evaluate(() => document.querySelector('#tabs button[data-v="archivos"]')?.click());
  await expect(page.locator('#caRaiz .ca-grupo').first()).toBeVisible();
  return srv;
}
const sinDesborde = async (page) => expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(1);
const unSoloScroll = async (page) => expect(await page.evaluate(() => [...document.querySelectorAll('#caRaiz, #caRaiz *')].filter((e) => { const s = getComputedStyle(e); return /(auto|scroll)/.test(s.overflowY) && e.scrollHeight > e.clientHeight + 2; }).length)).toBe(0);
const IDS_IA = [552, 553, 554, 555];

for (const usted of [false, true]) {
  const de = usted ? 'de usted' : 'de tú';
  test(`Creadas por la IA (${de}): van aparte, por marca, y no se mezclan con las fotos reales`, async ({ page }, info) => {
    await abrir(page, { usted });
    const ca = page.locator('#caRaiz');
    // Entre las fotos reales no hay ninguna creada por la IA.
    for (const id of IDS_IA) await expect(ca.locator(`.ca-f[data-f="${id}"]`)).toHaveCount(0);
    await expect(ca.locator('.ca-f[data-f="431"]')).toHaveCount(1);
    // Su carpeta propia, con las 7 (4 de Archivos + 3 creadas).
    const car = ca.locator('[data-carpeta-ia]');
    await expect(car).toContainText('Creadas por la IA');
    await expect(car.locator('.ca-c-pie small')).toHaveText('7');
    await sinDesborde(page);
    await car.locator('[data-abrir-ia-carpeta]').click();
    await expect(ca.locator('.ca-migas')).toContainText('Creadas por la IA');
    await expect(ca.locator('.ca-ia-ayuda').first()).toContainText('nunca se usan como referencia');
    // En «Todas», por marca: «Creadas por la IA / BMW», etc., y las sin marca al final.
    await expect(ca.locator('[data-grupo-ia]')).toHaveCount(5);
    await expect(ca.locator('[data-grupo-ia="BMW"] .ca-gcab')).toContainText('Creadas por la IA / BMW');
    await expect(ca.locator('[data-grupo-ia="BMW"] .ca-ia')).toHaveCount(2);
    await expect(ca.locator('[data-grupo-ia="__sin__"] .ca-ia')).toHaveCount(1);
    // Cada una con su etiqueta «IA»; sin casilla para elegir y sin arrastrar.
    await expect(ca.locator('.ca-ia .ca-iab').first()).toHaveText('IA');
    await expect(ca.locator('.ca-ia .ca-chk')).toHaveCount(0);
    await expect(ca.locator('.ca-ia[draggable="true"]')).toHaveCount(0);
    await unSoloScroll(page); await sinDesborde(page);
    await foto(page, usted ? 'img1-creadas-usted' : 'img1-creadas', info);
    // La hoja: en grande, «Descargar» (descarga directa) y, si es de una pieza, «Ver la pieza en Studio». No hay «Mover a».
    await ca.locator('[data-abrir-ia="ia-273"]').click();
    const h = page.locator('#caHojaIa');
    await expect(h).toContainText('BMW X5 en la montaña');
    await expect(h.locator('[data-ia-bajar]')).toHaveAttribute('href', /c273\.jpg.*download=/);
    await expect(h.locator('a[href*="#/aprobar?pz=160"]')).toHaveCount(1);
    await expect(h.locator('[data-h-mover]')).toHaveCount(0);
    await foto(page, 'img1-hoja', info);
    await h.locator('[data-cerrar]').click();
    // Con una marca elegida: «Creadas por la IA / DIOR», solo las de DIOR.
    await page.locator('#caMarca').click();
    await page.locator('.ca-menu [role=menuitem]', { hasText: 'DIOR' }).click();
    await expect(ca.locator('.ca-ia-cab h3')).toHaveText('Creadas por la IA / DIOR');
    await expect(ca.locator('.ca-ia')).toHaveCount(2);
    await sinDesborde(page);
  });
}

test('Creadas por la IA: «Elegir todos» y «Mover a» nunca las incluyen; buscar las muestra aparte', async ({ page }) => {
  const srv = await abrir(page);
  const ca = page.locator('#caRaiz');
  await ca.locator('#caElegir').click();
  await ca.locator('.ca-f[data-f="431"] .ca-f-b').click();   // con «Elegir varios», tocar la foto la elige
  await page.locator('[data-sel-todo]').click();
  // La barra de lo elegido no tapa la esquina de abajo a la derecha (el círculo del asistente).
  const bar = await page.locator('.ca-sel').boundingBox(), vw = page.viewportSize().width;
  expect(bar.x + bar.width).toBeLessThanOrEqual(vw - 76);
  await page.locator('[data-mover-sel]').click();
  await page.locator('.ca-menu [role=menuitem]').first().click();   // «Sin carpeta»
  await expect.poll(() => srv.st.pedidos.filter((p) => p.a === 'archivos_mover').length).toBe(1);
  const ids = srv.st.pedidos.find((p) => p.a === 'archivos_mover').b.ids;
  expect(ids.length).toBeGreaterThan(10);
  for (const id of IDS_IA) expect(ids).not.toContain(id);
  // Buscar «Dior»: las reales arriba y, aparte, las creadas por la IA.
  await ca.locator('#caBuscar').fill('Dior');
  await expect(ca.locator('.ca-sub', { hasText: 'Creadas por la IA' })).toBeVisible();
  await expect(ca.locator('.ca-ia')).toHaveCount(2);
  await expect(ca.locator('.ca-f[data-f="445"]')).toHaveCount(1);
});

test('Creadas por la IA en inglés: «Created by AI / BMW» sin recargar', async ({ page }) => {
  await abrir(page, { idioma: 'en' });
  const ca = page.locator('#caRaiz');
  await expect(ca.locator('[data-carpeta-ia]')).toContainText('Created by AI');
  await ca.locator('[data-abrir-ia-carpeta]').click();
  await expect(ca.locator('[data-grupo-ia="BMW"] .ca-gcab')).toContainText('Created by AI / BMW');
  await expect(ca.locator('.ca-ia-ayuda').first()).toContainText('never used as a reference');
  await expect(ca.locator('.ca-ia .ca-iab').first()).toHaveText('AI');
  await ca.locator('[data-abrir-ia="ia-95"]').click();
  await expect(page.locator('#caHojaIa [data-ia-bajar]')).toContainText('Download');
  await sinDesborde(page);
});

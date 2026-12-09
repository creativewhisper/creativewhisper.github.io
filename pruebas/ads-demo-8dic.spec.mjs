// 8-dic (demo Álvarez Barba; sirve para cualquier cuenta en modo demo): Studio → Ads muestra el ciclo completo de un ad
// (por aprobar → listo para lanzar → en circulación → pausado → terminado, y descartado con su motivo). Cada ad dice su
// objetivo, a dónde llega la persona, sus fechas y su presupuesto diario × días. En modo demo, los ads de EJEMPLO traen
// resultados inventados marcados «ejemplo» y lo usado cuenta en la barra del mes («Usado X de Y»); una cuenta real sigue con
// «Sin conectar». La nota del presupuesto (Google Ads) se ve. Textos de usted con config.trato = 'usted'. Lanzar sigue apagado.
// Cada ad muestra su pieza de referencia (un post de la cuenta, con enlace a Aprobar) o dice que todavía usa una foto de Archivos.
// Los datos son los mismos 14 ads (y 1 descartado) de supabase-funciones/fase11/ads-demo-8dic/datos (ads-demo-8dic-datos.json).
// Las respuestas del servidor se simulan: no se envía nada ni se gasta nada.
import { test, expect } from '@playwright/test';
import { readFileSync, existsSync } from 'node:fs';

const DATOS = JSON.parse(readFileSync(new URL('./ads-demo-8dic-datos.json', import.meta.url)));
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
const MARCAS = ['MINI', 'BMW Motorrad', 'DIOR', 'Marketplace', 'BMW'];
const FALTA_UD = ['Que Creative Whisper encienda los ads en el servidor.', 'Que Meta apruebe el permiso para crear ads (ads_management). Está en revisión de la app.', 'Conectar su cuenta publicitaria de Meta.'];
const COMP = ['listo', 'lanzado', 'pausado', 'terminado'];
const r2 = (n) => Math.round(n * 100) / 100;
// Imágenes de las piezas para las capturas (si están en esta computadora); si no, un píxel.
const IMGS = process.env.IMGS_PIEZAS || '';
// La imagen: la lámina de la pieza (p<id>.jpg) o, sin pieza, la foto de Archivos (m<id>.jpg).
const img = (a) => { const f = a.post_id ? `p${a.post_id}.jpg` : a.medio_id ? `m${a.medio_id}.jpg` : null; return f && (!IMGS || existsSync(`${IMGS}/${f}`)) ? `https://ejemplo.test/${f}` : null; };

// Lo mismo que calcula panel-cliente/ads.ts → ver() con los ads de ejemplo (modo demo).
function ver({ demo = true, trato = 'usted', ads = DATOS.ads, descartados = DATOS.descartados } = {}) {
  const vis = (a) => (demo ? a : { ...a, demo: false, ejemplo: null });   // una cuenta real no ve ads de ejemplo: sus ads no traen resultados
  const lista = ads.map((a) => ({ ...vis(a), imagen: img(a) })), desc = descartados.map((a) => ({ ...vis(a), imagen: img(a) }));
  const por_marca = MARCAS.map((m) => {
    const de = lista.filter((a) => a.marca === m), comp = de.filter((a) => COMP.includes(a.estado)), tope = DATOS.topes[m];
    const c = comp.reduce((s, a) => s + a.presupuesto_usd, 0), ej = comp.map((a) => a.ejemplo).filter(Boolean), g = r2(ej.reduce((s, x) => s + x.gasto_usd, 0));
    const suma = (k) => ej.filter((x) => x.resultado === k).reduce((s, x) => s + x.cantidad, 0);
    return { marca: m, tope, comprometido: c, restante: r2(tope - c), uso_pct: Math.round((100 * c) / tope), por_aprobar: de.filter((a) => a.estado === 'por_aprobar').length, listos: de.filter((a) => a.estado === 'listo').length,
      activos: de.filter((a) => a.estado === 'lanzado').length, pausados: de.filter((a) => a.estado === 'pausado').length, terminados: de.filter((a) => a.estado === 'terminado').length, descartados: desc.filter((a) => a.marca === m).length,
      gastado_usd: null, resultados: null, usado_usd: ej.length ? g : null, usado_pct: ej.length ? Math.round((100 * g) / tope) : null,
      ejemplo: ej.length ? { gasto_usd: g, leads: suma('leads'), mensajes: suma('mensajes'), alcance: ej.reduce((s, x) => s + x.alcance, 0), al: '2026-12-08' } : null, nota: DATOS.notas[m] || null };
  });
  const ud = trato === 'usted';
  return { listo_db: true, mes: '2026-12-01', hoy: '2026-12-09', marcas: MARCAS, por_marca, trato, modo_demo: demo, ads: lista, descartados: desc, ejemplo: demo,
    conexion: { conectado: false, motivo: ud ? 'Su cuenta publicitaria todavía no está conectada: Meta está revisando el permiso de ads.' : 'Tu cuenta publicitaria todavía no está conectada: Meta está revisando el permiso de ads.' },
    lanzar: { encendido: false, meta: 'sin_pedir', cuenta_anuncios: false, falta: ud ? FALTA_UD : FALTA_UD.map((x) => x.replace('su cuenta', 'tu cuenta')) }, puedo: { editar: true, aprobar: true, presupuesto: true } };
}

async function studio(page, opciones = {}, hash = '#/ads', lang = 'es') {
  const st = { pedidos: [], datos: ver(opciones) };
  page.on('dialog', (d) => { throw new Error('ventana del navegador: ' + d.message()); });
  await page.route('https://ejemplo.test/**', (r) => { const f = IMGS && `${IMGS}/${r.request().url().split('/').pop()}`; return f && existsSync(f) ? r.fulfill({ body: readFileSync(f), contentType: 'image/jpeg' }) : r.fulfill({ body: PNG, contentType: 'image/png' }); });
  await page.route('**/functions/v1/agente-*', (r) => r.fulfill({ json: {} }));
  await page.route('**/functions/v1/mercado-cliente', (r) => r.fulfill({ json: { activo: false } }));
  await page.addInitScript(() => { sessionStorage.setItem('cw-cuenta-token', 'a'.repeat(32)); });
  await page.route('**/functions/v1/cuenta-cliente', async (r) => { const b = r.request().postDataJSON() || {};
    await r.fulfill({ json: b.accion === 'inicio' ? { cuenta: { nombre: 'Álvarez Barba', etapa: 'activa' }, usuario: { nombre: 'Gerencia', rol: 'dueno' }, plan: { nombre: 'Empresas' }, conexiones: [], panel: { token: 'b'.repeat(32) }, consumo: { total: 100, usados: 40, restantes: 60 } }
      : b.accion === 'arranque' ? { terminado: true, paso: 6, pasos: [] } : b.accion === 'panel_token' ? { token: 'b'.repeat(32) } : {} }); });
  await page.route('**/functions/v1/panel-cliente', async (r) => { const b = r.request().postDataJSON() || {}; st.pedidos.push({ a: b.accion, b });
    if (b.accion === 'posts') return r.fulfill({ json: { posts: [], yo: { rol: 'dueno', puede_editar: true, puede_aprobar: true }, horas: null, cierre: null, producciones: [] } });
    if (b.accion === 'marcas') return r.fulfill({ json: { marcas: MARCAS, yo: 'u:7', uso: [] } });
    if (b.accion === 'avisos') return r.fulfill({ json: { avisos: [], no_leidos: 0, yo: { rol: 'dueno' }, push: { disponible: false } } });
    if (b.accion === 'ads_ver') return r.fulfill({ json: st.datos });
    if (b.accion === 'ad_editar') { const a = st.datos.ads.find((x) => x.id === b.id); Object.assign(a, b.objetivo != null ? { objetivo: b.objetivo } : {}, b.destino != null ? { destino: b.destino } : {}, b.inicio != null ? { inicio: b.inicio } : {}); return r.fulfill({ json: { ok: true } }); }
    if (b.accion === 'ad_lanzar') return r.fulfill({ status: 409, json: { apagado: true, error: 'Es un ad de ejemplo: no se lanza ni gasta nada.' } });
    return r.fulfill({ json: {} });
  });
  await page.goto(`/panel/?lang=${lang}${hash}`);
  return st;
}
const marca = (page, n) => page.locator(`[data-ads-marca="${n}"]`);
const ad = (page, id) => page.locator(`#ad-${id}`);
const captura = async (page, nombre) => { if (process.env.CAPTURAS) await page.screenshot({ path: `${process.env.CAPTURAS}/${nombre}-${page.viewportSize().width}.png`, fullPage: true }); };
async function sinDesborde(page) {
  const ancho = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]);
  expect(ancho[0], 'nada se sale de la pantalla').toBeLessThanOrEqual(ancho[1] + 1);
}

test('Ads de ejemplo · el ciclo completo, de usted, con resultados marcados «ejemplo» y lo usado del mes', async ({ page }) => {
  const st = await studio(page);
  await expect(page.locator('#cont h1')).toHaveText('Ads');
  await expect(page.locator('.ad-seg')).toContainText('Ningún ad se lanza ni gasta sin su aprobación');
  await expect(page.locator('.ad-demo')).toContainText('Ads de ejemplo');
  await expect(page.locator('.ad-demo')).toContainText('no cuentan como gasto real');
  // El ciclo: cuántos hay en cada etapa.
  const paso = (st) => page.locator(`.ad-ciclo [data-ads-ir="${st}"] b`);
  await expect(paso('por_aprobar')).toHaveText('2'); await expect(paso('listo')).toHaveText('2'); await expect(paso('lanzado')).toHaveText('6');
  await expect(paso('pausado')).toHaveText('2'); await expect(paso('terminado')).toHaveText('2'); await expect(paso('descartado')).toHaveText('1');
  // El presupuesto del mes: total, por marca, usado de ejemplo y la nota de Google Ads.
  await expect(page.locator('.ad-total')).toContainText(/4\.?650/);
  await expect(marca(page, 'BMW')).toContainText(/US\$ 1\.?950 al mes/);
  await expect(marca(page, 'BMW').locator('.ad-usado')).toContainText(/Usado US\$ 625,50 de US\$ 1\.?950/);
  await expect(marca(page, 'BMW').locator('.ad-usado .ad-ej')).toHaveText('ejemplo');
  await expect(marca(page, 'BMW')).toContainText(/Aprobado US\$ 1\.?690 · Queda US\$ 260/);
  await expect(marca(page, 'BMW')).toContainText('va en el 87 %');
  await expect(marca(page, 'BMW').locator('.ad-kpi .sin')).toHaveCount(0);
  await expect(marca(page, 'BMW').locator('.ad-kpi')).toContainText('43 leads · 56 conversaciones');
  await expect(marca(page, 'BMW').locator('.ad-nota')).toContainText('Google Ads: US$ 500 al mes, aparte');
  await expect(marca(page, 'MINI').locator('.ad-nota')).toContainText('Google Ads');
  await expect(marca(page, 'DIOR').locator('.ad-nota')).toHaveCount(0);
  // Cada etapa en su sección; los que corrieron traen resultados de ejemplo.
  for (const [sec, n] of [['por_aprobar', 2], ['listo', 2], ['lanzado', 6], ['pausado', 2], ['terminado', 2]]) await expect(page.locator(`[data-ads-sec="${sec}"] .ad`)).toHaveCount(n);
  await expect(page.locator('[data-ads-sec="lanzado"] .ad .ad-res')).toHaveCount(6);
  await expect(page.locator('[data-ads-sec="por_aprobar"] .ad .ad-res, [data-ads-sec="listo"] .ad .ad-res')).toHaveCount(0);
  const vivo = ad(page, 2002);   // ¿Hay iX3 disponible? · en circulación
  await expect(vivo.locator('.ad-et')).toHaveText('En circulación');
  await expect(vivo.locator('.ad-meta')).toContainText('Mensajes · WhatsApp');
  await expect(vivo.locator('.ad-meta')).toContainText('del 2 al 21 de dic');
  await expect(vivo.locator('.ad-meta')).toContainText('US$ 25 al día × 20 días = US$ 500');
  await expect(vivo.locator('.ad-res .ad-ej')).toHaveText('ejemplo');
  await expect(vivo.locator('.ad-res')).toContainText('Gastado US$ 173,60 de US$ 500');
  await expect(vivo.locator('.ad-res')).toContainText(/Alcance\s*23\.587/);
  await expect(vivo.locator('.ad-res')).toContainText(/Conversaciones\s*56/);
  await expect(vivo.locator('.ad-res')).toContainText(/Costo por conversación\s*US\$ 3,10/);
  await expect(ad(page, 2001).locator('.ad-res')).toContainText(/Costo por lead\s*US\$ 9,60/);   // terminado · formulario
  await expect(ad(page, 2001).locator('.ad-meta')).toContainText('Clientes potenciales · formulario de Meta');
  await expect(ad(page, 2004).locator('.ad-res-n')).toContainText('Pausado el 5-dic');
  await expect(ad(page, 2006).locator('.ad-et')).toHaveText('Por aprobar');
  // La pieza de referencia de cada ad: el título lleva a la pieza en Aprobar; la descartada va sin enlace; sin pieza, se dice.
  await expect(vivo.locator('.ad-pz a')).toHaveText('«¿Hay iX3 disponible? Así lo confirma»');
  await expect(vivo.locator('.ad-pz a')).toHaveAttribute('href', '#/aprobar?pz=147');
  await expect(ad(page, 2009).locator('.ad-pz')).toContainText('Pieza de referencia: «Precio MINI Cooper eléctrico»');
  await expect(ad(page, 2009).locator('.ad-pz a')).toHaveCount(0);
  await expect(ad(page, 2010).locator('.ad-pz.sin-pz')).toContainText('todavía no tiene su pieza');
  const conPieza = DATOS.ads.filter((a) => a.pieza).length;
  await expect(page.locator('.ad .ad-pz:not(.sin-pz)')).toHaveCount(conPieza);
  await expect(page.locator('.ad .ad-pz')).toHaveCount(DATOS.ads.length);
  await expect(ad(page, 2006).getByRole('button', { name: 'Aprobar' })).toBeVisible();
  // Lanzar: apagado (y un ad de ejemplo no se lanza).
  await expect(ad(page, 2005).getByRole('button', { name: 'Lanzar en pausa', exact: true })).toBeDisabled();
  await expect(page.locator('.ad-falta li')).toHaveText(FALTA_UD);
  // Descartado: plegado, con su motivo.
  const des = page.locator('[data-ads-sec="descartado"]');
  await expect(des.locator('.ad-desc')).toBeHidden();
  await page.locator('.ad-ciclo [data-ads-ir="descartado"]').click();
  await expect(des.locator('.ad-desc')).toBeVisible();
  await expect(des.locator('.ad-desc')).toContainText('Motivo: Repite «¿Hay iX3 disponible?»');
  await expect(des.locator('.ad-desc')).toContainText('Lo descartó Gerencia (ejemplo)');
  await sinDesborde(page);
  expect(st.pedidos.some((p) => p.a === 'ad_lanzar')).toBe(false);
  await captura(page, 'ads-todas');
});

test('Ads de ejemplo · el filtro de marca muestra solo esa marca, con su ciclo y su presupuesto', async ({ page }) => {
  await studio(page);
  for (const [m, n, us] of [['MINI', 3, /281,50/], ['DIOR', 3, /203,90/], ['BMW Motorrad', 1, /222,40/], ['Marketplace', 1, /79,60/], ['BMW', 6, /625,50/]]) {
    await page.locator('#marcaHost').locator('select').selectOption({ label: m });
    await expect(page.locator('[data-ads-marca]')).toHaveCount(1);
    await expect(marca(page, m).locator('.ad-usado')).toContainText(us);
    await expect(page.locator('.ad')).toHaveCount(n);
    await sinDesborde(page);
    await captura(page, 'ads-' + m.toLowerCase().replace(/\s+/g, '-'));
  }
});

test('Ads · una cuenta real (sin modo demo) sigue con «Sin conectar» y sin la etiqueta «ejemplo»', async ({ page }) => {
  await studio(page, { demo: false, trato: 'tu' });
  await expect(page.locator('.ad-seg')).toContainText('sin tu aprobación');
  await expect(page.locator('.ad-demo')).toHaveCount(0);
  await expect(page.locator('.ad-ej')).toHaveCount(0);
  await expect(marca(page, 'BMW').locator('.ad-kpi .sin')).toHaveText(['Sin conectar', 'Sin conectar']);
  await expect(marca(page, 'BMW').locator('.ad-usado')).toHaveCount(0);
  await expect(ad(page, 2002).locator('.ad-res-sin')).toContainText('Sin conectar');
  await expect(ad(page, 2002).locator('.ad-res')).toHaveCount(0);
});

test('Ads · editar objetivo, a dónde llega y la fecha de inicio', async ({ page }) => {
  const st = await studio(page);
  await ad(page, 2006).getByRole('button', { name: 'Editar' }).click();
  const f = page.locator('[data-ad-form="2006"]');
  await expect(f.locator('select[name="objetivo"]')).toHaveValue('mensajes');
  await f.locator('select[name="objetivo"]').selectOption('clientes_potenciales');
  await f.locator('select[name="destino"]').selectOption('formulario');
  await f.locator('input[name="inicio"]').fill('2026-12-20');
  await expect(f.locator('select[name="dias"]')).toHaveValue('10');
  await f.getByRole('button', { name: 'Guardar' }).click();
  await expect(page.locator('.toast')).toHaveText('Guardado.');
  const ed = st.pedidos.find((p) => p.a === 'ad_editar').b;
  expect(ed).toMatchObject({ accion: 'ad_editar', id: 2006, objetivo: 'clientes_potenciales', destino: 'formulario', inicio: '2026-12-20' });
  expect(Object.keys(ed).filter((k) => !['accion', 'id', 'token', 'v'].includes(k)).sort(), JSON.stringify(ed)).toEqual(['destino', 'inicio', 'objetivo']);   // solo lo que cambió
});

test('Ads de ejemplo · en inglés no quedan textos en español de esta pantalla', async ({ page }) => {
  await studio(page, {}, '#/ads', 'en');
  await expect(page.locator('.ad-demo')).toContainText('Sample ads');
  await expect(page.locator('.ad-ciclo')).toContainText('Running');
  await expect(ad(page, 2002).locator('.ad-res')).toContainText('Cost per conversation');
  await expect(ad(page, 2002).locator('.ad-meta')).toContainText('Dec 2–21');
  const texto = await page.locator('.ad-ciclo, .ad-pres .ad-m-c, .ad-pres .ad-kpi dt, .ad-meta dt, .ad-res dt, .ad-et, .ad-sec h2').allInnerTexts();
  for (const x of texto) expect(x, x).not.toMatch(/\b(Por aprobar|En circulación|Pausado|Terminado|Descartado|Objetivo|Fechas|Presupuesto|Alcance|Impresiones|Costo|al mes)\b/);
});

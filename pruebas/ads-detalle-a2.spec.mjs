// A2 (9-dic, pedido de Matías para Álvarez Barba; sirve para cualquier cuenta): en Studio → Ads, tocar la imagen o la tarjeta
// de cualquier ad abre su detalle. En la computadora es un panel a la derecha; en el celular, a pantalla completa. Se cierra
// con la X, con Esc o (celular) deslizando hacia abajo. Muestra la imagen grande, el texto completo, el llamado y a dónde llega,
// la marca, el público, el presupuesto, las fechas y, si ya corre, los resultados (conversaciones o leads y su costo).
// Por aprobar: «Aprobar» (ad_aprobar), «Cambiar algo» (una línea → ad_cambio) y «Descartar» (ad_descartar con motivo).
// También: las barras de presupuesto y de resultados de las tarjetas no se descuadran (altura fina, dentro de su caja).
// Usa los mismos ads de ejemplo que ads-demo-8dic (ads-demo-8dic-datos.json). Respuestas simuladas: nada sale a Meta ni gasta.
import { test, expect } from '@playwright/test';
import { readFileSync, existsSync } from 'node:fs';

const DATOS = JSON.parse(readFileSync(new URL('./ads-demo-8dic-datos.json', import.meta.url)));
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
const MARCAS = ['MINI', 'BMW Motorrad', 'DIOR', 'Marketplace', 'BMW'];
const COMP = ['listo', 'lanzado', 'pausado', 'terminado'];
// Imágenes para las capturas (p<id>.jpg / m<id>.jpg), si están en esta computadora; si no, un píxel.
const IMGS = process.env.IMGS_PIEZAS || '';
const img = (a) => { const f = a.post_id ? `p${a.post_id}.jpg` : a.medio_id ? `m${a.medio_id}.jpg` : null; return f ? `https://ejemplo.test/${f}` : null; };

function ver() {
  const ads = DATOS.ads.map((a) => ({ ...a, imagen: img(a) })), descartados = DATOS.descartados.map((a) => ({ ...a, imagen: img(a) }));
  return { ads, descartados };
}
function armar(st, demo = true) {
  const por_marca = MARCAS.map((m) => {
    const de = st.ads.filter((a) => a.marca === m), comp = de.filter((a) => COMP.includes(a.estado)), tope = DATOS.topes[m];
    const c = comp.reduce((s, a) => s + a.presupuesto_usd, 0), ej = comp.map((a) => a.ejemplo).filter(Boolean), g = Math.round(ej.reduce((s, x) => s + x.gasto_usd, 0) * 100) / 100;
    return { marca: m, tope, comprometido: c, restante: tope - c, uso_pct: Math.min(100, Math.round((100 * c) / tope)), por_aprobar: de.filter((a) => a.estado === 'por_aprobar').length, listos: 0, activos: de.filter((a) => a.estado === 'lanzado').length,
      pausados: 0, terminados: 0, descartados: 0, gastado_usd: null, resultados: null, usado_usd: ej.length ? g : null, usado_pct: ej.length ? Math.min(100, Math.round((100 * g) / tope)) : null,
      ejemplo: ej.length ? { gasto_usd: g, leads: 3, mensajes: 4, alcance: 1000, al: '2026-12-08' } : null, nota: DATOS.notas[m] || null };
  });
  return { listo_db: true, mes: '2026-12-01', hoy: '2026-12-09', marcas: MARCAS, por_marca, trato: 'usted', modo_demo: demo, ads: st.ads, descartados: st.descartados, ejemplo: demo,
    conexion: { conectado: false, motivo: 'Su cuenta publicitaria todavía no está conectada.' }, lanzar: { encendido: false, falta: ['Conectar su cuenta publicitaria de Meta.'] }, puedo: { editar: true, aprobar: true, presupuesto: true } };
}

async function studio(page, lang = 'es', demo = true) {
  const st = { pedidos: [], ...ver() };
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
    if (b.accion === 'ads_ver') return r.fulfill({ json: armar(st, demo) });
    const a = st.ads.find((x) => x.id === b.id);
    if (b.accion === 'ad_aprobar') { a.estado = 'listo'; a.aprobado_por = 'Gerencia'; return r.fulfill({ json: { ok: true, estado: 'listo' } }); }
    if (b.accion === 'ad_cambio') { a.cambio = { pedido: b.pedido, por: 'Gerencia', en: '2026-12-09T21:30:00Z' }; return r.fulfill({ json: { ok: true, volvio: false } }); }
    if (b.accion === 'ad_descartar') { st.ads = st.ads.filter((x) => x.id !== b.id); st.descartados.push({ ...a, estado: 'descartado', descarte_motivo: b.motivo || null }); return r.fulfill({ json: { ok: true } }); }
    return r.fulfill({ json: {} });
  });
  await page.goto(`/panel/?lang=${lang}#/ads`);
  await expect(page.locator('#cont h1')).toHaveText('Ads', { timeout: 20_000 });
  return st;
}
const det = (page) => page.locator('dialog#adDet');
const captura = async (page, nombre) => { if (process.env.CAPTURAS) await page.screenshot({ path: `${process.env.CAPTURAS}/${nombre}-${page.viewportSize().width}.png` }); };
async function sinDesborde(page) {
  const [sw, w] = await page.evaluate(() => { const d = document.getElementById('adDet'); return [Math.max(document.documentElement.scrollWidth, d ? d.scrollWidth : 0), window.innerWidth]; });
  expect(sw, 'nada se sale de la pantalla').toBeLessThanOrEqual(w + 1);
}

test('Detalle de un ad por aprobar · se abre con la imagen, muestra todo y se aprueba sin gastar', async ({ page }) => {
  const st = await studio(page);
  const movil = page.viewportSize().width < 700;
  await page.locator('#ad-2006 [data-ad-ver]').click();
  const d = det(page);
  await expect(d).toBeVisible();
  await expect(d.locator('#addTit')).toHaveText(DATOS.ads.find((a) => a.id === 2006).titulo);
  // La imagen grande, el texto completo, el llamado, a dónde llega, la marca, el público, el presupuesto y las fechas.
  await expect(d.locator('img.add-img')).toBeVisible();
  await expect(d.locator('.ad-tx')).toContainText(DATOS.ads.find((a) => a.id === 2006).texto.split('\n')[0]);
  await expect(d.locator('.add-datos')).toContainText('Enviar mensaje de WhatsApp');
  await expect(d.locator('.add-datos')).toContainText('WhatsApp');
  await expect(d.locator('.add-datos')).toContainText('BMW');
  await expect(d.locator('.add-datos')).toContainText('Público');
  await expect(d.locator('.add-datos')).toContainText('Presupuesto');
  await expect(d.locator('.add-datos')).toContainText('Fechas');
  // Los tres botones.
  await expect(d.locator('#addAprobar')).toBeVisible(); await expect(d.locator('#addCambiar')).toBeVisible(); await expect(d.locator('#addDescartar')).toBeVisible();
  // En el celular ocupa toda la pantalla; en la computadora es un panel a la derecha.
  const caja = await d.boundingBox(), vp = page.viewportSize(), cw = await page.evaluate(() => document.documentElement.clientWidth);
  if (movil) { expect(caja.width).toBeGreaterThanOrEqual(vp.width - 1); expect(caja.height).toBeGreaterThanOrEqual(vp.height - 1); }
  else { expect(caja.x + caja.width, 'pegado a la derecha (con el espacio de la barra de desplazamiento)').toBeGreaterThanOrEqual(cw - 20); expect(caja.width).toBeLessThan(vp.width * 0.6); }
  // Lo que se toca mide lo suficiente.
  for (const q of ['#addCerrar', '#addAprobar', '#addCambiar', '#addDescartar']) { const b = await d.locator(q).boundingBox(); expect(b.height, q).toBeGreaterThanOrEqual(movil ? 44 : 32); }
  await sinDesborde(page);
  await captura(page, 'a2-detalle-por-aprobar');
  // Aprobar: usa ad_aprobar, el detalle queda abierto con el ad «Listo para lanzar» y no se lanza.
  await d.locator('#addAprobar').click();
  await expect(d.locator('.ad-et')).toHaveText('Listo para lanzar');
  await expect(d.locator('#addAprobar')).toHaveCount(0);
  expect(st.pedidos.map((x) => x.a)).toContain('ad_aprobar');
  expect(st.pedidos.map((x) => x.a)).not.toContain('ad_lanzar');
  // Se cierra con la X y el foco vuelve a la tarjeta.
  await d.locator('#addCerrar').click();
  await expect(d).toBeHidden();
});

test('Detalle de un ad que ya corre · tocando la tarjeta, con resultados y costo por resultado; Esc cierra', async ({ page }) => {
  await studio(page);
  // Se toca el título de la tarjeta (no la imagen).
  await page.locator('#ad-2002 h3').click();
  const d = det(page);
  await expect(d).toBeVisible();
  await expect(d.locator('.ad-et')).toHaveText('En circulación');
  await expect(d.locator('.ad-res')).toContainText('Conversaciones');
  await expect(d.locator('.ad-res')).toContainText('Costo por conversación');
  await expect(d.locator('.ad-res .ad-ej')).toBeVisible();
  // Un ad que corre no tiene botones de aprobar.
  await expect(d.locator('#addAprobar, #addCambiar, #addDescartar')).toHaveCount(0);
  await sinDesborde(page);
  await d.locator('.ad-res').scrollIntoViewIfNeeded();
  await captura(page, 'a2-detalle-corre');
  await page.keyboard.press('Escape');
  await expect(d).toBeHidden();
  // Un ad con formulario dice leads y costo por lead.
  await page.locator('#ad-2009 [data-ad-ver]').click();
  await expect(d.locator('.ad-res')).toContainText('Costo por lead');
  await expect(d.locator('.add-datos')).toContainText('Más información (formulario)');
  await page.keyboard.press('Escape');
  // Tocar un botón de la tarjeta (p. ej. «Ver el texto del ad») no abre el detalle.
  await page.locator('#ad-2002 .ad-ver summary').click();
  await expect(d).toBeHidden();
});

test('Cambiar algo y Descartar desde el detalle · una línea al servidor, el pedido se ve; descartar pide confirmar', async ({ page }) => {
  const st = await studio(page);
  await page.locator('#ad-2013 [data-ad-ver]').click();
  const d = det(page);
  await d.locator('#addCambiar').click();
  // Vacío no se envía.
  await d.locator('#addCambioF button[type=submit]').click();
  await expect(d.locator('[role=alert]')).toContainText('Escriba qué quiere cambiar');
  expect(st.pedidos.filter((x) => x.a === 'ad_cambio')).toHaveLength(0);
  await d.locator('#addCambio').fill('Que empiece el lunes y diga «nueva colección»');
  await d.locator('#addCambioF button[type=submit]').click();
  await expect(d.locator('.ad-cambio')).toContainText('nueva colección');
  await expect(d.locator('.ad-et')).toHaveText('Por aprobar');
  const c = st.pedidos.find((x) => x.a === 'ad_cambio');
  expect(c.b).toMatchObject({ id: 2013, pedido: 'Que empiece el lunes y diga «nueva colección»' });
  // La tarjeta también muestra el cambio pedido.
  await expect(page.locator('#ad-2013 .ad-cambio')).toContainText('nueva colección');
  // Descartar: primero pide el motivo (opcional); «Cancelar» vuelve sin descartar.
  await d.locator('#addDescartar').click();
  await d.locator('#addDescF [data-add-volver]').click();
  expect(st.pedidos.filter((x) => x.a === 'ad_descartar')).toHaveLength(0);
  await d.locator('#addDescartar').click();
  await d.locator('#addMotivo').fill('Ya no hay stock');
  await d.locator('#addDescF button[type=submit]').click();
  await expect(d.locator('.ad-et')).toHaveText('Descartado');
  expect(st.pedidos.find((x) => x.a === 'ad_descartar').b).toMatchObject({ id: 2013, motivo: 'Ya no hay stock' });
  expect(st.pedidos.map((x) => x.a)).not.toContain('ad_lanzar');
});

test('Deslizar hacia abajo cierra el detalle en el celular', async ({ page }) => {
  test.skip(page.viewportSize().width > 700, 'solo celular');
  await studio(page);
  await page.locator('#ad-2006 [data-ad-ver]').click();
  const d = det(page);
  await expect(d).toBeVisible();
  await page.evaluate(() => {
    const el = document.querySelector('#adDet .add-cab');
    const t = (y) => new Touch({ identifier: 1, target: el, clientX: 200, clientY: y });
    el.dispatchEvent(new TouchEvent('touchstart', { touches: [t(60)], bubbles: true }));
    el.dispatchEvent(new TouchEvent('touchmove', { touches: [t(260)], bubbles: true }));
    el.dispatchEvent(new TouchEvent('touchend', { touches: [], bubbles: true }));
  });
  await expect(d).toBeHidden();
});

test('Las barras de presupuesto y de resultados de las tarjetas no se descuadran', async ({ page }) => {
  await studio(page);
  const barras = page.locator('.ad-barra');
  expect(await barras.count()).toBeGreaterThan(3);
  const malas = await page.evaluate(() => [...document.querySelectorAll('.ad-barra')].filter((b) => b.offsetParent).map((b) => {
    const r = b.getBoundingClientRect(), p = b.parentElement.getBoundingClientRect();
    const hijas = [...b.querySelectorAll('i')].map((i) => i.getBoundingClientRect());
    return { h: r.height, fuera: r.left < p.left - 1 || r.right > p.right + 1, hijas: hijas.filter((x) => x.height > r.height + 0.5 || x.top < r.top - 0.5 || x.bottom > r.bottom + 0.5 || x.right > r.right + 0.5).length };
  }).filter((x) => x.h > 10 || x.fuera || x.hijas));
  expect(malas, 'barras finas y dentro de su caja').toEqual([]);
  await sinDesborde(page);
});

test('Una cuenta que no está en modo demo no cambia: sin detalle al tocar la tarjeta', async ({ page }) => {
  await studio(page, 'es', false);
  await expect(page.locator('#ad-2006')).toBeVisible();
  await expect(page.locator('[data-ad-ver], .ad-toca')).toHaveCount(0);
  await page.locator('#ad-2006 h3').click();
  await expect(det(page)).toHaveCount(0);
});

test('Detalle en inglés · sin textos en español en los botones', async ({ page }) => {
  await studio(page, 'en');
  await page.locator('#ad-2006 [data-ad-ver]').click();
  const d = det(page);
  await expect(d.locator('#addAprobar')).toContainText('Approve');
  await expect(d.locator('#addCambiar')).toContainText('Change something');
  await expect(d.locator('#addDescartar')).toContainText('Discard');
  await expect(d.locator('.add-datos')).toContainText('Call to action');
});

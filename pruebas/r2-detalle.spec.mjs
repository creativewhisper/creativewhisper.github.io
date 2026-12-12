// R2 · 9-dic-2026 · «¿Desea agregar algún detalle?» antes de cada Recrear, y referencias en «Agendar producción».
// Matías, 21:38: «Cuando se aplaste "recrear para mi marca", ya sea en Ads o en Mercado, quiero que se abra algo para que el cliente
// igualmente pueda dejar una descripción». 21:42: si la referencia es un reel, en cuentas Empresas, también «Agendar una producción»,
// y el formulario de Producción admite fotos, videos, enlaces y detalles.
// Todo con respuestas simuladas: no se crea ninguna pieza, no se usa Higgsfield, no se gastan créditos, no se sube nada de verdad.
// CAPTURAS=<carpeta> guarda las capturas (r2-capturas).
import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
// (V1 · 11-dic) Una fecha que todavía no pasa: una pieza por revisar con la fecha pasada ya no está en la semana (va en «Se pasó su fecha»).
const FUTURA = new Date(Date.now() + 3 * 86_400_000).toISOString();

const DC = JSON.parse(readFileSync(new URL('./competencia-e5c-datos.json', import.meta.url)));
const MALO = '<img src=x onerror="window.__xss=1">';
const svg = (t, c = '#3A3F47') => `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="500"><rect width="400" height="500" fill="${c}"/><text x="200" y="250" font-family="sans-serif" font-size="28" fill="#fff" text-anchor="middle">${t}</text></svg>`;
const captura = async (page, nombre, entera = false) => { if (process.env.CAPTURAS) { await page.waitForTimeout(300); await page.screenshot({ path: `${process.env.CAPTURAS}/${nombre}-${page.viewportSize().width}.png`, fullPage: entera }); } };
async function sinDesborde(page) { const a = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]); expect(a[0], 'nada se sale de la pantalla').toBeLessThanOrEqual(a[1] + 1); }
const portadaDe = (id) => `https://scontent.cdninstagram.com/v/prueba-${id}.jpg`;

// ---------- Mercado (cuenta de tú) ----------
const post = (id, cuenta, extra = {}) => ({ id, cuenta, hashtag: null, enlace: `https://www.instagram.com/p/AbC${id}/`, tipo: 'IMAGE', portada: portadaDe(id), publicado: '2026-11-27T18:00:00Z', me_gusta: 1200, comentarios: 80, vistas: null, seguidores: 8000, medido: '2026-11-29T15:00:00Z', puntaje: 170, dia: 'viernes', hora: 13,
  analisis: { formato: 'foto', gancho: 'pregunta directa', escena: 'Una lata sobre hielo', tema: 'producto frío', por_que: 'Se entiende en un segundo.', idea: 'Mostrar el producto.', dia: 'viernes', hora: 13 }, ...extra });
async function mercado(page, { plan = 'completo', pedidos = [], hash = '#/mercado', produccion = null } = {}) {
  await page.route(/https:\/\/[a-z0-9.-]+\.cdninstagram\.com\//, (r) => r.fulfill({ contentType: 'image/svg+xml', body: svg('portada', '#2C7E74') }));
  await page.addInitScript(() => { sessionStorage.setItem('cw-cuenta-token', 'a'.repeat(32)); });
  await page.route('**/functions/v1/cuenta-cliente', async (r) => { const b = r.request().postDataJSON() || {};
    await r.fulfill({ json: b.accion === 'inicio' ? { cuenta: { nombre: 'Bataka', etapa: 'activa' }, usuario: { nombre: 'Prueba', rol: 'admin' }, plan: { nombre: plan === 'empresas' ? 'Empresas' : 'Completo', plan }, conexiones: [], panel: { token: 'b'.repeat(32) } }
      : b.accion === 'arranque' ? { terminado: true, paso: 6, pasos: [] } : b.accion === 'panel_token' ? { token: 'b'.repeat(32) } : {} }); });
  await page.route('**/functions/v1/panel-cliente', async (r) => { const b = r.request().postDataJSON() || {}; pedidos.push({ a: 'panel:' + b.accion, b });
    if (b.accion === 'producciones') return r.fulfill({ json: produccion || { producciones: [], marcas: [], sedes: [], puedo: { pedir: true }, trato: 'tu' } });
    await r.fulfill({ json: b.accion === 'posts' ? { posts: [] } : { ok: true } }); });
  await page.route('**/functions/v1/mercado-cliente', async (r) => { const b = r.request().postDataJSON() || {}; pedidos.push({ a: b.accion, b });
    const est = { activo: true, imagenes: true, permiso_fotos: true, industria: 'bebidas', hashtags: [], cuentas: [{ id: 2, usuario: 'marcachica', origen: 'cuenta', activo: true, seguidores: 8000 }], ultima: null, sugeridas: [], productos: [{ id: 373, nombre: 'lata' }], tarifa: { investigacion: 10, imagen_ia: 2, pieza: 3 }, limite: { cuentas: 12, hashtags: 3 }, referencias: true };
    const j = b.accion === 'estado' ? est : b.accion === 'ranking' ? { dias: b.dias, total: 2, cuentas: [post(11, 'marcachica'), post(14, 'marcareel', { tipo: 'VIDEO', analisis: { ...post(0).analisis, formato: 'reel', tema: 'el ritual de la mañana' } })], hashtags: [] }
      : b.accion === 'recreadas' ? { recreadas: [] } : b.accion === 'recrear' ? { ok: true, id: 9 } : b.accion === 'referencia' ? { ok: true, referencia: 3 } : {};
    await r.fulfill({ json: j }); });
  await page.route('**/functions/v1/agente-*', (r) => r.fulfill({ json: {} }));
  await page.goto(`/panel/?lang=es${hash}`);
}

test('Mercado · «Recrear con mi marca» abre la hoja: miniatura, «¿Quieres agregar algún detalle?», ejemplos, el costo, Crear y Cancelar; cancelar no pide nada', async ({ page }) => {
  const pedidos = []; await mercado(page, { pedidos });
  await page.locator('[data-recrear="11"]').click();
  const h = page.locator('#hdHoja');
  await expect(h).toBeVisible();
  await expect(h.locator('.hd-mini img')).toHaveAttribute('src', portadaDe(11));
  await expect(h.locator('.hd-ref-t b')).toContainText('@marcachica');
  await expect(h.locator('label[for="hdDetalle"]')).toContainText('¿Quieres agregar algún detalle?');
  await expect(h.locator('#hdDetalle')).toHaveAttribute('placeholder', /el modelo X5 en blanco · para el evento del sábado · sin personas/);
  await expect(h.locator('#hdDetalle')).toHaveAttribute('maxlength', '300');
  await expect(h.locator('.hd-costo')).toContainText('Usa hasta 5 créditos');
  await expect(h.locator('[data-hd-crear]')).toHaveText('Crear');
  await expect(h.locator('[data-hd-prod]'), 'una foto no ofrece producción').toHaveCount(0);
  await h.locator('#hdDetalle').fill('el modelo X5 en blanco');
  await expect(h.locator('.hd-cuenta')).toHaveText('22/300');
  await captura(page, 'mercado-hoja');
  if (page.viewportSize().width < 500) {   // en el celular la hoja ocupa toda la pantalla
    const bb = await h.boundingBox(); expect(bb.width).toBeGreaterThanOrEqual(page.viewportSize().width - 1); expect(bb.height).toBeGreaterThanOrEqual(page.viewportSize().height - 1);
  } else { const bb = await h.boundingBox(); expect(bb.width).toBeLessThanOrEqual(500); }
  await sinDesborde(page);
  await h.locator('.hd-bot button', { hasText: 'Cancelar' }).click();
  await expect(h).toBeHidden();
  expect(pedidos.filter((p) => p.a === 'recrear').length, 'cancelar no pide nada').toBe(0);
  // Con detalle: viaja como «detalle»; el resto del pedido es el de siempre.
  await page.locator('[data-recrear="11"]').click();
  await h.locator('#hdDetalle').fill('  el modelo X5\n en blanco  ');
  await h.locator('[data-hd-crear]').click();
  await expect.poll(() => pedidos.filter((p) => p.a === 'recrear').length).toBe(1);
  expect(pedidos.find((p) => p.a === 'recrear').b).toMatchObject({ accion: 'recrear', post: 11, detalle: 'el modelo X5 en blanco' });
});

test('Mercado · vacío funciona igual que hoy (sin «detalle»); un reel en una cuenta que no es Empresas no ofrece producción', async ({ page }) => {
  const pedidos = []; await mercado(page, { pedidos });
  await page.locator('[data-recrear="14"]').click();
  await expect(page.locator('#hdHoja [data-hd-prod]')).toHaveCount(0);
  await expect(page.locator('#hdHoja [data-hd-crear]')).toHaveText('Crear');
  await page.locator('#hdHoja [data-hd-crear]').click();
  await expect.poll(() => pedidos.filter((p) => p.a === 'recrear').length).toBe(1);
  const b = pedidos.find((p) => p.a === 'recrear').b;
  expect(b).toMatchObject({ accion: 'recrear', post: 14 });
  expect('detalle' in b).toBeFalsy();
});

test('Mercado · un reel en una cuenta Empresas: «Hacer una foto o carrusel con esta idea» o «Agendar una producción», que abre Producción ya llena', async ({ page }) => {
  const pedidos = []; await mercado(page, { pedidos, plan: 'empresas' });
  await page.locator('[data-recrear="14"]').click();
  const h = page.locator('#hdHoja');
  await expect(h.locator('[data-hd-crear]')).toHaveText('Hacer una foto o carrusel con esta idea');
  await expect(h.locator('[data-hd-prod]')).toHaveText('Agendar una producción');
  await h.locator('#hdDetalle').fill('con el auto blanco, al amanecer');
  await captura(page, 'mercado-hoja-reel-empresas');
  await h.locator('[data-hd-prod]').click();
  await expect(page).toHaveURL(/#\/produccion/);
  await expect(page.locator('#prForm')).toBeVisible();
  await expect(page.locator('.pr-desde')).toContainText('Viene de «Recrear»');
  await expect(page.locator('#prQue')).toHaveValue(/el ritual de la mañana/);
  await expect(page.locator('#prDet')).toHaveValue('con el auto blanco, al amanecer');
  await expect(page.locator('#prRefs .pr-ref')).toHaveCount(1);
  await expect(page.locator('#prRefs .pr-ref img')).toHaveAttribute('src', portadaDe(14));
  await expect(page.locator('#prRefs')).toContainText('instagram.com/p/AbC14');
  expect(pedidos.filter((p) => p.a === 'recrear').length, 'no se recrea nada').toBe(0);
  await sinDesborde(page);
});

test('Recrear algo que me gustó · al enviar se abre la hoja con la captura y el detalle viaja con la referencia', async ({ page }) => {
  const pedidos = []; await mercado(page, { pedidos });
  await page.locator('#mkReferencia').click();
  await page.locator('#mkRefEnlace').fill('https://www.example.com/promo');
  await page.locator('#mkRefEnviar').click();
  const h = page.locator('#hdHoja');
  await expect(h).toBeVisible(); await expect(h.locator('.hd-ref-t b')).toHaveText('example.com');
  await h.locator('#hdDetalle').fill('para el evento del sábado');
  await h.locator('[data-hd-crear]').click();
  await expect.poll(() => pedidos.filter((p) => p.a === 'referencia').length).toBe(1);
  expect(pedidos.find((p) => p.a === 'referencia').b).toMatchObject({ enlace: 'https://www.example.com/promo', detalle: 'para el evento del sábado' });
});

// ---------- Competencia (Empresas, de usted) ----------
const conPortadas = (o) => (o ? { ...o, galeria: (o.galeria || []).map((g) => ({ ...g, portada: portadaDe(g.id) })) } : o);
async function competencia(page, st = { pedidos: [], mercado: [] }) {
  await page.route(/https:\/\/[a-z0-9.-]+\.cdninstagram\.com\//, (r) => r.fulfill({ contentType: 'image/svg+xml', body: svg('portada', '#1C69D4') }));
  await page.route('https://www.instagram.com/**', (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html><body>visor simulado</body>' }));
  await page.route('**/functions/v1/agente-*', (r) => r.fulfill({ json: {} }));
  await page.route('**/functions/v1/mercado-cliente', async (r) => { const b = r.request().postDataJSON() || {}; st.mercado.push(b);
    if (b.accion === 'estado') return r.fulfill({ json: { activo: false, imagenes: true, permiso_fotos: true, tarifa: { imagen_ia: 2, pieza: 3 }, creditos: null } });
    if (b.accion === 'recrear') return r.fulfill({ json: { ok: true, id: 900 } });
    return r.fulfill({ json: { activo: false } }); });
  await page.addInitScript(() => { sessionStorage.setItem('cw-cuenta-token', 'a'.repeat(32)); });
  await page.route('**/functions/v1/cuenta-cliente', async (r) => { const b = r.request().postDataJSON() || {};
    await r.fulfill({ json: b.accion === 'inicio' ? { cuenta: { nombre: 'Álvarez Barba', etapa: 'activa', trato: 'usted', modo_demo: true }, usuario: { nombre: 'Gerencia', rol: 'dueno' }, plan: { nombre: 'Empresas', plan: 'empresas' }, plan_tope: true, conexiones: [], panel: { token: 'b'.repeat(32) }, consumo: { total: null, usados: 40, restantes: null, nivel: 'sin_tope' } }
      : b.accion === 'arranque' ? { terminado: true, paso: 6, pasos: [] } : b.accion === 'panel_token' ? { token: 'b'.repeat(32) } : {} }); });
  const { _nota, ...d } = DC; const datos = { ...d, competidores: d.competidores.map((c) => ({ ...c, organico: conPortadas(c.organico) })), propias: d.propias.map(conPortadas) };
  await page.route('**/functions/v1/panel-cliente', async (r) => { const b = r.request().postDataJSON() || {}; st.pedidos.push(b);
    if (b.accion === 'posts') return r.fulfill({ json: { posts: [], yo: { rol: 'dueno', puede_editar: true, puede_aprobar: true }, producciones: [] } });
    if (b.accion === 'marcas') return r.fulfill({ json: { marcas: DC.marcas, yo: 'u:7', uso: [] } });
    if (b.accion === 'avisos') return r.fulfill({ json: { avisos: [], no_leidos: 0, yo: { rol: 'dueno' }, push: { disponible: false } } });
    if (b.accion === 'competencia_ver') return r.fulfill({ json: datos });
    if (b.accion === 'producciones') return r.fulfill({ json: { producciones: [], marcas: ['BMW', 'MINI'], sedes: [], puedo: { pedir: true }, trato: 'usted' } });
    if (b.accion === 'ads_ver') return r.fulfill({ json: { listo_db: false } });
    return r.fulfill({ json: {} }); });
  await page.goto('/panel/?lang=es#/competencia');
  await expect(page.locator('#cont h1')).toHaveText('Qué hace su competencia.', { timeout: 20_000 });
  return st;
}

test('Competencia · «Hacer una así con mi marca» abre la hoja de usted con miniatura, costo y «Crear»; el detalle va al Recrear', async ({ page }) => {
  const st = await competencia(page);
  await page.locator('.cx-g').first().locator('[data-cx-asi]').click();
  const h = page.locator('#hdHoja');
  await expect(h).toBeVisible();
  await expect(h.locator('h3')).toHaveText('Hacer una así con su marca');
  await expect(h.locator('label[for="hdDetalle"]')).toContainText('¿Desea agregar algún detalle?');
  await expect(h).toContainText('Si lo deja vacío, se hace igual.');
  await expect(h.locator('.hd-mini img')).toBeVisible();
  await expect(h.locator('.hd-costo')).toContainText('Usa hasta 21 créditos');
  await expect(h.locator('[data-hd-crear]')).toHaveText('Crear · 21 créditos');
  await h.locator('#hdDetalle').fill('el modelo X5 en blanco');
  await captura(page, 'competencia-hoja');
  await sinDesborde(page);
  await h.locator('[data-hd-crear]').click();
  await expect.poll(() => st.mercado.filter((b) => b.accion === 'recrear').length).toBe(1);
  expect(st.mercado.find((b) => b.accion === 'recrear')).toMatchObject({ post: 1576, detalle: 'el modelo X5 en blanco' });
});

test('Competencia · un reel (Empresas) ofrece «Agendar una producción» y abre Producción con el enlace, la miniatura y el detalle', async ({ page }) => {
  const st = await competencia(page);
  const reel = page.locator('.cx-g', { hasText: 'Reel' }).first();
  await reel.locator('[data-cx-asi]').click();
  const h = page.locator('#hdHoja');
  await expect(h.locator('[data-hd-prod]')).toHaveText('Agendar una producción');
  await expect(h.locator('[data-hd-crear]')).toContainText('Hacer una foto o carrusel');
  await h.locator('#hdDetalle').fill('para el evento del sábado');
  await captura(page, 'competencia-hoja-reel');
  await h.locator('[data-hd-prod]').click();
  await expect(page).toHaveURL(/#\/produccion/);
  await expect(page.locator('.pr-desde')).toContainText('ya pusimos la referencia y su detalle');
  await expect(page.locator('#prDet')).toHaveValue('para el evento del sábado');
  await expect(page.locator('#prRefs .pr-ref')).toHaveCount(1);
  await expect(page.locator('#prRefs')).toContainText('De Competencia');
  expect(st.mercado.filter((b) => b.accion === 'recrear').length).toBe(0);
  await captura(page, 'produccion-desde-reel', true);
});

// ---------- Producción: referencias y detalles ----------
test('Producción · fotos, videos, enlaces y detalles: se validan, viajan con el pedido, se suben con su permiso y se confirman (simulado)', async ({ page }) => {
  const pedidos = [], subidas = [];
  await page.route('**/storage/v1/object/upload/sign/**', async (r) => { subidas.push(r.request().url()); await r.fulfill({ json: { Key: 'ok' } }); });
  await mercado(page, { pedidos, plan: 'empresas', hash: '#/produccion' });
  await page.unroute('**/functions/v1/panel-cliente');
  await page.route('**/functions/v1/panel-cliente', async (r) => { const b = r.request().postDataJSON() || {}; pedidos.push({ a: 'panel:' + b.accion, b });
    if (b.accion === 'producciones') return r.fulfill({ json: { producciones: [{ id: 4, fecha: '2026-12-20', hora: '10:00', franja: 'mañana', sede: 'Showroom', marca: null, que: 'Reel del evento', estado: 'solicitada', pasada: false, detalles: `Con el X5 ${MALO}`, referencias: [{ tipo: 'archivo', video: false, nombre: 'a', bytes: 9 }, { tipo: 'archivo', video: true, nombre: 'b', bytes: 9 }, { tipo: 'enlace', url: 'https://www.youtube.com/watch?v=1' }] }], marcas: [], sedes: [], puedo: { pedir: true }, trato: 'tu',
      referencias: { max_foto_mb: 6, max_video_mb: 100, max_archivos: 6, max_enlaces: 6 } } });
    if (b.accion === 'agendar_produccion') return r.fulfill({ json: { ok: true, id: 55, subidas: (b.archivos || []).map((a, i) => ({ ruta: `bataka/produccion/55-x${i}.${a.mime === 'video/mp4' ? 'mp4' : 'png'}`, token: 'prueba', mime: a.mime, nombre: a.nombre })), bucket: 'cli-medios' } });
    if (b.accion === 'produccion_ref_confirmar') return r.fulfill({ json: { ok: true, subidos: 2, fallaron: 0 } });
    return r.fulfill({ json: b.accion === 'posts' ? { posts: [] } : { ok: true } }); });
  await page.reload();
  await expect(page.locator('#prForm')).toBeVisible({ timeout: 20_000 });
  // Lo agendado muestra detalles (como texto) y cuántas referencias tiene.
  await expect(page.locator('.pr-det')).toContainText('Con el X5 <img');
  expect(await page.evaluate(() => window.__xss)).toBeFalsy();
  await expect(page.locator('.pr-nref')).toContainText('1 foto · 1 video · 1 enlace de referencia');
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
  await page.locator('#prArch').setInputFiles([{ name: 'idea.png', mimeType: 'image/png', buffer: png }, { name: 'toma.mp4', mimeType: 'video/mp4', buffer: Buffer.alloc(2048) }, { name: 'nota.pdf', mimeType: 'application/pdf', buffer: Buffer.alloc(10) }]);
  await expect(page.locator('#prRefErr')).toContainText('«nota.pdf» no se puede subir');
  await expect(page.locator('#prRefs .pr-ref')).toHaveCount(2);
  await page.locator('#prEnlace').fill('http://inseguro.com/x'); await page.locator('#prEnlAdd').click();
  await expect(page.locator('#prRefErr')).toContainText('https://');
  await page.locator('#prEnlace').fill('https://www.instagram.com/reel/XyZ/'); await page.locator('#prEnlAdd').click();
  await expect(page.locator('#prRefs .pr-ref')).toHaveCount(3);
  await page.locator('#prFecha').fill('2027-01-15'); await page.locator('#prSede').fill('Showroom Cumbayá');
  await page.locator('#prQue').fill('Reel del lanzamiento'); await page.locator('#prDet').fill('Como el video que subí, con el X5 blanco');
  await captura(page, 'produccion-referencias', true);
  await sinDesborde(page);
  await page.locator('#prEnviar').click();
  await expect.poll(() => pedidos.filter((p) => p.a === 'panel:produccion_ref_confirmar').length).toBe(1);
  const b = pedidos.find((p) => p.a === 'panel:agendar_produccion').b;
  expect(b).toMatchObject({ v2: true, que: 'Reel del lanzamiento', detalles: 'Como el video que subí, con el X5 blanco', enlaces: [{ url: 'https://www.instagram.com/reel/XyZ/', de: null }] });
  expect(b.archivos.map((a) => a.mime)).toEqual(['image/png', 'video/mp4']);
  expect(JSON.stringify(b)).not.toContain('iVBOR');   // los archivos no van dentro del pedido: van directo al almacenamiento
  expect(subidas.length).toBe(2);
  expect(subidas.every((u) => /\/object\/upload\/sign\/cli-medios\/bataka\/produccion\/55-/.test(u))).toBeTruthy();
  expect(pedidos.find((p) => p.a === 'panel:produccion_ref_confirmar').b).toMatchObject({ id: 55, final: true });
  await expect(page.locator('.toast')).toContainText('Pedido enviado');
});

// ---------- Aprobar: el detalle del cliente en una línea ----------
test('Aprobar · la pieza recreada muestra en una línea el detalle que pidió el cliente (como texto)', async ({ page }) => {
  await page.addInitScript(() => { sessionStorage.setItem('cw-cuenta-token', 'a'.repeat(32)); });
  await page.route('**/functions/v1/cuenta-cliente', async (r) => { const b = r.request().postDataJSON() || {};
    await r.fulfill({ json: b.accion === 'inicio' ? { cuenta: { nombre: 'Bataka', etapa: 'activa' }, usuario: { nombre: 'Prueba', rol: 'admin' }, plan: { nombre: 'Completo', plan: 'completo' }, conexiones: [], panel: { token: 'b'.repeat(32) } }
      : b.accion === 'arranque' ? { terminado: true, paso: 6, pasos: [] } : b.accion === 'panel_token' ? { token: 'b'.repeat(32) } : {} }); });
  const p = (id, det) => ({ id, lote: '2026-12-07', orden: 90, formato: 'Post', red: 'Instagram', titulo: `Pieza ${id}`, estado: 'por_revisar', programar_en: FUTURA, slides: [null], texto: 'Hola', hashtags: [], origen: 'manual', clase: 'post', por_que: 'Idea tomada de una publicación que funcionó en tu mercado.',
    senal: { id: 'MERCADO', tipo: 'mercado', tema: 'producto frío', enlace: 'https://www.instagram.com/p/AbC11/', ...(det ? { detalle: det } : {}) }, mercado: true, confirmar: [] });
  await page.route('**/functions/v1/panel-cliente', async (r) => { const b = r.request().postDataJSON() || {};
    await r.fulfill({ json: b.accion === 'posts' ? { posts: [p(1, `el modelo X5 en blanco ${MALO}`), p(2, null)], yo: { rol: 'admin', puede_editar: true, puede_aprobar: true } } : b.accion === 'avisos' ? { avisos: [], no_leidos: 0 } : {} }); });
  await page.route('**/functions/v1/mercado-cliente', (r) => r.fulfill({ json: { activo: false } }));
  await page.route('**/functions/v1/agente-*', (r) => r.fulfill({ json: {} }));
  await page.goto('/panel/?lang=es#/aprobar');
  const t1 = page.locator('[data-pzt="1"]');
  await expect(t1.locator('.pz-t-det')).toContainText('Tu detalle: «el modelo X5 en blanco <img');
  await expect(page.locator('[data-pzt="2"] .pz-t-det')).toHaveCount(0);
  expect(await page.evaluate(() => window.__xss)).toBeFalsy();
  const lh = await t1.locator('.pz-t-det').evaluate((e) => [e.getBoundingClientRect().height, parseFloat(getComputedStyle(e).lineHeight)]);
  expect(lh[0], 'una sola línea').toBeLessThanOrEqual(lh[1] * 1.5);
});

// ---------- Oficina: la tarjeta de la producción muestra detalles, enlaces y los archivos (pedidos al abrir) ----------
test('Oficina · la tarjeta de la producción trae los detalles y los enlaces; los archivos se piden al tocar «Ver» (direcciones de 1 hora)', async ({ page }) => {
  const { montar } = await import('./oficina-datos.mjs');
  await montar(page);
  const pedidos = [];
  const card = { id: 2401, de_agente: 'vinculo', para_agente: 'matias', asunto: 'Te necesito: confirmar el día de producción de Autos del Valle', contenido: 'Pedido de producción.\n\n[auto:cli-produccion:55]', historial: null, estado: 'requiere_aprobacion', tipo: 'aprobacion', creado_en: '2026-12-09T19:00:00Z',
    tarjeta: { tipo: 'decision', produccion_id: 55, resumen: 'Autos del Valle quiere un día de producción: viernes 15 de enero · 10:00 en Showroom', recomendacion: 'hacer', urgencia: 'esta semana',
      produccion: { empresa_id: 'e-autos', id: 55, detalles: `Con el X5 blanco ${MALO}`, enlaces: ['https://www.instagram.com/reel/XyZ/', 'javascript:alert(1)'], archivos: 2 } } };
  await page.route(/\/rest\/v1\/tablero_agentes/, (r) => r.fulfill({ json: new URL(r.request().url()).searchParams.get('estado') === 'eq.hecho' ? [] : [card] }));
  await page.route('**/functions/v1/panel-cliente', async (r) => { const b = r.request().postDataJSON() || {}; pedidos.push(b);
    if (b.accion === 'produccion_refs') return r.fulfill({ json: { id: 55, archivos: [{ nombre: 'idea', video: false, url: 'https://ejemplo.invalid/a.png' }, { nombre: 'toma', video: true, url: 'https://ejemplo.invalid/b.mp4' }], enlaces: [] } });
    return r.fulfill({ json: { cuentas: [] } }); });
  await page.route('https://ejemplo.invalid/**', (r) => r.fulfill({ contentType: 'image/svg+xml', body: svg('ref') }));
  await page.goto('/oficina/');
  const c = page.locator('.card[data-id="2401"]');
  await expect(c.locator('.prod-refs')).toContainText('Detalles: Con el X5 blanco <img');
  expect(await page.evaluate(() => window.__xss)).toBeFalsy();
  await expect(c.locator('.prod-refs a[href="https://www.instagram.com/reel/XyZ/"]')).toHaveCount(1);
  await expect(c.locator('.prod-refs a[href^="javascript"]')).toHaveCount(0);
  expect(pedidos.filter((b) => b.accion === 'produccion_refs').length, 'los archivos no se piden solos').toBe(0);
  await c.locator('[data-prod-ver]').click();
  await expect.poll(() => pedidos.find((b) => b.accion === 'produccion_refs')).toMatchObject({ empresa_id: 'e-autos', id: 55 });
  await expect(c.locator('.prod-arch img')).toHaveCount(1);
  await expect(c.locator('.prod-arch')).toContainText('toma');
  await captura(page, 'oficina-produccion-refs');
});

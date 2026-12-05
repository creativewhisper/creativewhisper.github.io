// Revisión del 4-dic-2026 · Fase 5: avisos y trabajo en equipo. La campana (Studio, Mi cuenta y el panel de escucha cuando va solo),
// los comentarios y la propuesta «el administrador propone, el dueño aprueba» dentro de la pieza abierta en grande, y la app instalable
// (manifiesto, ícono, service worker prudente). Las respuestas del servidor se simulan: no se envía nada a nadie ni se publica nada.
import { test, expect } from '@playwright/test';

const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
const IMG = 'https://ejemplo.test/';
const dia = (n) => { const d = new Date(Date.now() - 5 * 3600e3); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const en = (n, h) => new Date(`${dia(n)}T${h}:00-05:00`).toISOString();
const ahora = () => new Date().toISOString();
const hace = (min) => new Date(Date.now() - min * 60000).toISOString();

const posts = () => [
  { id: 801, lote: dia(1), formato: 'Post', red: 'Instagram', titulo: 'Sí hacemos envíos', origen: 'tanda', clase: 'post', estado: 'por_revisar', version: 1, programar_en: en(1, '13:00'), slides: [IMG + 'a.jpg'], texto: 'Hacemos envíos a todo Quito.', hashtags: ['#Quito'], senal: { id: 'BASE', tipo: 'base', tema: 'información de la empresa' }, por_que: 'Información de tu negocio.', codigo: 'lun-1', comentarios: 2 },
  { id: 802, lote: dia(1), formato: 'Post', red: 'Instagram', titulo: 'Viernes de piña', origen: 'manual', clase: 'post', estado: 'por_revisar', version: 1, programar_en: en(2, '13:00'), slides: [IMG + 'b.jpg'], texto: 'Viernes de piña.', hashtags: [], senal: { id: 'PEDIDO', tipo: 'pedido' }, por_que: 'Lo pediste tú.' },
];
const avisos = () => [
  { id: 1, tipo: 'por_aprobar', nivel: 'atencion', titulo: '2 posts por aprobar', texto: 'Revísalos y apruébalos: nada sale sin que lo apruebes.', cantidad: 2, destino: { v: 'aprobar', post: 801 }, url: '/panel/#/aprobar?pz=801', actualizado: hace(3), leido: false },
  { id: 2, tipo: 'caso', nivel: 'urgente', titulo: 'Queja nueva: <b>Juan</b>', texto: 'Dice que el pedido llegó tarde.', cantidad: 1, destino: { v: 'casos', caso: 55 }, url: '/cuenta/#panel?caso=55', actualizado: hace(30), leido: false },
  { id: 3, tipo: 'canal', nivel: 'urgente', titulo: 'Instagram se desconectó', texto: 'Vuelve a conectarlo para que sigan saliendo tus publicaciones.', cantidad: 1, destino: { v: 'canales' }, url: '/panel/#/canales', actualizado: hace(90), leido: false },
  { id: 4, tipo: 'publicada', nivel: 'info', titulo: 'Se publicó 1 pieza', texto: '', cantidad: 1, destino: { v: 'aprobar' }, url: '/panel/#/aprobar', actualizado: hace(2000), leido: true },
];

// Servidor simulado de panel-cliente (en memoria).
function servidor({ rol = 'dueno', puedeAprobar = true, puedeEditar = true, lista = posts, comentarios = {}, propuestas = {}, pedidos = [] } = {}) {
  const yo = { rol, nombre: 'Prueba', puede_editar: puedeEditar, puede_aprobar: puedeAprobar };
  const st = { avisos: avisos(), comentarios, propuestas, yo, pedidos };
  st.manejar = async (r) => {
    const b = r.request().postDataJSON() || {}; pedidos.push({ a: 'panel:' + b.accion, b });
    const sin = st.avisos.filter((a) => !a.leido).length;
    const lista_ = () => lista().map((p) => ({ ...p, ...(st.propuestas[p.id] ? { propuesta: st.propuestas[p.id] } : {}), comentarios: (st.comentarios[p.id] || []).filter((c) => c.tipo === 'comentario').length }));
    const j = b.accion === 'avisos' ? { avisos: st.avisos, no_leidos: sin, yo, push: { disponible: false } }
      : b.accion === 'avisos_leer' ? (() => { if (b.todos) st.avisos.forEach((a) => (a.leido = true)); else st.avisos.filter((a) => (b.ids || []).includes(a.id)).forEach((a) => (a.leido = true)); return { avisos: st.avisos, no_leidos: st.avisos.filter((a) => !a.leido).length, yo, push: { disponible: false } }; })()
      : b.accion === 'comentarios' ? { comentarios: st.comentarios[b.post] || [], propuesta: st.propuestas[b.post] || null, yo, version: 1 }
      : b.accion === 'comentar' ? (() => { (st.comentarios[b.post] ||= []).push({ id: Date.now(), tipo: 'comentario', autor: 'Prueba', rol, texto: b.texto, creado: ahora(), mio: true }); return { comentarios: st.comentarios[b.post], propuesta: null, yo, version: 1 }; })()
      : b.accion === 'posts' ? { posts: lista_(), yo, horas: null, cierre: null, redes_conectadas: true, producciones: [] }
      : b.accion === 'revisar_posts' ? (puedeAprobar ? { ok: true, aprobados: (b.aprobar || []).length } : { ok: true, propuestos: (b.aprobar || []).length, aprobados: 0 })
      : b.accion === 'datos' ? { mensajes: [], casos: [], opiniones: [], sorteo: [], interesados: [], generado: ahora(), cuenta: { nombre: 'Bataka', asistente: 'Taka', config: {} } }
      : b.accion === 'por_que' ? { id: b.id, mensajes: [] } : {};
    await r.fulfill({ json: j });
  };
  return st;
}
async function comunes(page) {
  page.on('dialog', (d) => { throw new Error('ventana del navegador: ' + d.message()); });
  await page.route('https://ejemplo.test/**', (r) => r.fulfill({ body: PNG, contentType: 'image/png' }));
  await page.route('**/functions/v1/agente-*', (r) => r.fulfill({ json: {} }));
  await page.route('**/functions/v1/mercado-cliente', (r) => r.fulfill({ json: {} }));
}
async function studio(page, st, { hash = '#/aprobar' } = {}) {
  await comunes(page);
  await page.addInitScript(() => { sessionStorage.setItem('cw-cuenta-token', 'a'.repeat(32)); });
  await page.route('**/functions/v1/cuenta-cliente', async (r) => { const b = r.request().postDataJSON() || {}; st.pedidos.push({ a: 'cuenta:' + b.accion, b });
    await r.fulfill({ json: b.accion === 'inicio' ? { cuenta: { nombre: 'Bataka', etapa: 'activa' }, usuario: { nombre: 'Prueba', rol: st.yo.rol }, plan: { nombre: 'Empresas' }, conexiones: [], panel: { token: 'b'.repeat(32) }, consumo: { total: 100, usados: 40, restantes: 60 } }
      : b.accion === 'arranque' ? { terminado: true, paso: 6, pasos: [] } : b.accion === 'panel_token' ? { token: 'b'.repeat(32) } : {} }); });
  await page.route('**/functions/v1/panel-cliente', st.manejar);
  await page.goto(`/panel/?lang=es${hash}`);
}
async function cuenta(page, st, { hash = '#inicio' } = {}) {
  await comunes(page);
  await page.addInitScript(() => { sessionStorage.setItem('cw-cuenta-token', 'a'.repeat(32)); });
  await page.route('**/functions/v1/cuenta-cliente', async (r) => { const b = r.request().postDataJSON() || {}; st.pedidos.push({ a: 'cuenta:' + b.accion, b });
    await r.fulfill({ json: b.accion === 'inicio' ? { cuenta: { nombre: 'Bataka', etapa: 'activa', slug: 'bataka' }, usuario: { nombre: 'Prueba', rol: st.yo.rol }, plan: { nombre: 'Empresas' }, conexiones: [], panel: { token: 'b'.repeat(32) }, consumo: {}, resumen: {} }
      : b.accion === 'panel_token' ? { token: 'b'.repeat(32) } : b.accion === 'conexiones' ? { conexiones: [] } : {} }); });
  await page.route('**/functions/v1/panel-cliente', st.manejar);
  await page.goto(`/cuenta/?lang=es${hash}`);
}

test('Studio · campana: contador, avisos escapados, «Marcar todo como leído» y cada aviso abre su lugar', async ({ page }) => {
  const st = servidor(); await studio(page, st, { hash: '#/inicio' });
  const b = page.locator('#campanaHost .cp-b');
  await expect(b).toBeVisible();
  await expect(b.locator('.cp-n')).toHaveText('3');
  await expect(b).toHaveAttribute('aria-label', /3 sin leer/);
  await b.click();
  const p = page.locator('#campanaHost .cp-p');
  await expect(p).toBeVisible();
  await expect(p.locator('.cp-a')).toHaveCount(4);
  await expect(p.locator('.cp-a.nuevo')).toHaveCount(3);
  await expect(p.locator('.cp-a', { hasText: 'Queja nueva' }).locator('b')).toHaveText('Queja nueva: <b>Juan</b>');   // lo del cliente va escapado
  expect(await p.locator('.cp-a b b').count()).toBe(0);
  // Un aviso de «canal»: abre Canales y lo marca leído.
  await p.locator('.cp-a', { hasText: 'Instagram se desconectó' }).click();
  await expect(page).toHaveURL(/#\/canales$/);
  await expect.poll(() => st.pedidos.find((x) => x.a === 'panel:avisos_leer' && x.b.ids)?.b.ids).toEqual([3]);
  await expect(b.locator('.cp-n')).toHaveText('2');
  // Marcar todo.
  await b.click();
  await p.locator('[data-cp="todo"]').click();
  await expect(b.locator('.cp-n')).toHaveCount(0);
  await expect(p.locator('.cp-a.nuevo')).toHaveCount(0);
  await expect.poll(() => st.pedidos.some((x) => x.a === 'panel:avisos_leer' && x.b.todos === true)).toBe(true);
  await expect(p.locator('[data-cp="todo"]')).toHaveCount(0);
});

test('Studio · campana: un aviso de «posts por aprobar» abre esa pieza en grande, con sus comentarios', async ({ page }) => {
  const st = servidor({ comentarios: { 801: [{ id: 1, tipo: 'comentario', autor: 'Ana', rol: 'admin', texto: 'Cambiaría la foto <img src=x onerror=alert(1)>', creado: hace(60), mio: false }, { id: 2, tipo: 'comentario', autor: 'Prueba', rol: 'dueno', texto: 'Estoy de acuerdo.', creado: hace(10), mio: true }] } });
  await studio(page, st, { hash: '#/inicio' });
  await page.locator('#campanaHost .cp-b').click();
  await page.locator('#campanaHost .cp-a', { hasText: '2 posts por aprobar' }).click();
  await expect(page).toHaveURL(/#\/aprobar$/);
  const m = page.locator('dialog#pzModal'); await expect(m).toBeVisible();
  const eq = m.locator('[data-eq="801"]'); await expect(eq).toBeVisible();
  await expect(eq.locator('.eq-c')).toHaveCount(2);
  await expect(eq.locator('.eq-c').first()).toContainText('Cambiaría la foto <img src=x onerror=alert(1)>');   // texto, no HTML
  expect(await eq.locator('img').count()).toBe(0);
  await expect(eq.locator('[data-eq-n]')).toHaveText('(2)');
  // Escribir un comentario nuevo.
  await eq.locator('textarea').fill('Lo apruebo mañana.');
  await eq.locator('button[type="submit"]').click();
  await expect.poll(() => st.pedidos.find((x) => x.a === 'panel:comentar')?.b).toMatchObject({ post: 801, texto: 'Lo apruebo mañana.' });
  await expect(eq.locator('.eq-c')).toHaveCount(3);
  await expect(eq.locator('.eq-c.mio').last()).toContainText('Lo apruebo mañana.');
});

test('Studio · «Aprobar» llega por la dirección del aviso del celular (#/aprobar?pz=ID)', async ({ page }) => {
  const st = servidor(); await studio(page, st, { hash: '#/aprobar?pz=802' });
  await expect(page.locator('dialog#pzModal')).toBeVisible();
  await expect(page.locator('dialog#pzModal [data-eq="802"]')).toBeVisible();
  await expect(page).toHaveURL(/#\/aprobar$/);   // la dirección queda limpia
});

test('Studio · el dueño aprueba: ve la propuesta de quien administra y el botón dice «Aprobar»', async ({ page }) => {
  const st = servidor({ propuestas: { 801: { quien: 'Ana', cuando: hace(20), nota: '' } } });
  await studio(page, st, { hash: '#/aprobar?pz=801' });
  const m = page.locator('dialog#pzModal');
  await expect(m.locator('.eq-prop')).toContainText('Ana propone aprobarla');
  await expect(m.locator('[data-ac="aprobar"]')).toHaveText('Aprobar');
  await m.locator('[data-ac="aprobar"]').click();
  await expect.poll(() => st.pedidos.find((x) => x.a === 'panel:revisar_posts')?.b.aprobar).toEqual([801]);
});

test('Studio · quien administra propone: los botones dicen «Proponer» y avisa que lo aprueba el dueño', async ({ page }) => {
  const st = servidor({ rol: 'admin', puedeAprobar: false });
  await studio(page, st, { hash: '#/aprobar?pz=801' });
  const m = page.locator('dialog#pzModal');
  await expect(m.locator('.eq-quien')).toContainText('Tú propones y quien administra la cuenta aprueba');
  await expect(m.locator('[data-ac="aprobar"]')).toHaveText('Proponer');
  await expect(page.locator('#apTodo, [data-apdia]').first()).toContainText('Proponer');
  await m.locator('[data-ac="aprobar"]').click();
  await expect.poll(() => st.pedidos.find((x) => x.a === 'panel:revisar_posts')?.b.aprobar).toEqual([801]);
  await expect(page.locator('.toast')).toContainText('se lo propusiste a quien aprueba');
});

test('Studio · quien solo lee ve los comentarios y no puede escribir', async ({ page }) => {
  const st = servidor({ rol: 'lector', puedeAprobar: false, puedeEditar: false, comentarios: { 801: [{ id: 1, tipo: 'comentario', autor: 'Ana', rol: 'admin', texto: 'Hola', creado: hace(5), mio: false }] } });
  await studio(page, st, { hash: '#/aprobar?pz=801' });
  const eq = page.locator('dialog#pzModal [data-eq="801"]');
  await expect(eq.locator('.eq-c')).toHaveCount(1);
  await expect(eq.locator('textarea')).toHaveCount(0);
  await expect(eq).toContainText('Tu acceso es de lectura');
});

test('Mi cuenta · campana: está en el encabezado, y un aviso de pieza abre «Contenido» con esa pieza en grande', async ({ page }) => {
  const st = servidor(); await cuenta(page, st);
  const b = page.locator('header #campanaHost .cp-b');
  await expect(b.locator('.cp-n')).toHaveText('3');
  await b.click();
  await page.locator('#campanaHost .cp-a', { hasText: '2 posts por aprobar' }).click();
  await expect(page.locator('#tabs button[data-v="contenido"]')).toHaveClass(/on/);
  const f = page.frameLocator('iframe.panel');
  await expect(f.locator('dialog#csVisor')).toBeVisible({ timeout: 20000 });
  await expect(f.locator('dialog#csVisor [data-eq="801"]')).toBeVisible();
  await expect(f.locator('#campanaHost .cp-b')).toHaveCount(0);   // dentro de Mi cuenta no se repite la campana
});

test('Mi cuenta · campana: un aviso de caso abre Conversaciones y un aviso de canal abre Conexiones', async ({ page }) => {
  const st = servidor(); await cuenta(page, st);
  await page.locator('#campanaHost .cp-b').click();
  await page.locator('#campanaHost .cp-a', { hasText: 'Instagram se desconectó' }).click();
  await expect(page.locator('#tabs button[data-v="conexiones"]')).toHaveClass(/on/);
  await page.locator('#campanaHost .cp-b').click();
  await page.locator('#campanaHost .cp-a', { hasText: 'Queja nueva' }).click();
  await expect(page.locator('#tabs button[data-v="panel"]')).toHaveClass(/on/);
});

test('Mi cuenta · la dirección #contenido?pz=ID (aviso del celular) abre esa pieza', async ({ page }) => {
  const st = servidor(); await cuenta(page, st, { hash: '#contenido?pz=802' });
  await expect(page.locator('#tabs button[data-v="contenido"]')).toHaveClass(/on/);
  await expect(page.frameLocator('iframe.panel').locator('dialog#csVisor [data-eq="802"]')).toBeVisible({ timeout: 20000 });
  await expect(page).toHaveURL(/#contenido$/);
});

test('Panel de escucha solo (sin Mi cuenta): trae su propia campana, pide el nombre solo si entra con el enlace compartido', async ({ page }) => {
  const st = servidor({ rol: 'enlace' }); await comunes(page);
  await page.route('**/functions/v1/**', (r) => r.fulfill({ json: {} }));
  await page.route('**/functions/v1/panel-cliente', st.manejar);
  await page.goto(`/escucha/#t=${'b'.repeat(32)}&contenido`);
  await page.evaluate(() => irA('contenido')); await page.evaluate(() => cargarPosts(true));
  await expect(page.locator('#campanaHost .cp-b .cp-n')).toHaveText('3');
  await page.locator('#campanaHost .cp-b').click();
  await page.locator('#campanaHost .cp-a', { hasText: '2 posts por aprobar' }).click();
  const v = page.locator('dialog#csVisor'); await expect(v).toBeVisible();
  await expect(v.locator('[data-eq="801"]')).toBeVisible();
  await v.locator('[data-csv="aprobar"]').click();
  await expect(page.locator('dialog#pzTexto')).toContainText('¿Quién aprueba?');   // el enlace compartido de antes sigue igual
});

test('Panel de escucha con su propia persona: no pregunta el nombre y propone si no aprueba', async ({ page }) => {
  const st = servidor({ rol: 'admin', puedeAprobar: false }); await comunes(page);
  await page.route('**/functions/v1/**', (r) => r.fulfill({ json: {} }));
  await page.route('**/functions/v1/panel-cliente', st.manejar);
  await page.goto(`/escucha/#t=${'b'.repeat(32)}&contenido`);
  await page.evaluate(() => irA('contenido')); await page.evaluate(() => cargarPosts(true));
  await page.locator('.cs-fila[data-post="801"] [data-cs="abrir"]').first().click();
  const v = page.locator('dialog#csVisor');
  await expect(v.locator('[data-csv="aprobar"]')).toHaveText('Proponer');
  await v.locator('[data-csv="aprobar"]').click();
  await expect.poll(() => st.pedidos.find((x) => x.a === 'panel:revisar_posts')?.b).toMatchObject({ aprobar: [801], quien: 'Prueba' });
  expect(await page.locator('dialog#pzTexto[open]').count()).toBe(0);
});

test('App instalable: manifiesto con ícono de Creative Whisper, íconos que existen y service worker prudente', async ({ page, request }) => {
  const m = await (await request.get('/manifest-dw.webmanifest')).json();
  expect(m.name).toBe('Digital Whisper'); expect(m.display).toBe('standalone'); expect(m.start_url).toBe('/panel/');
  expect(m.icons.some((i) => i.sizes === '512x512' && i.purpose === 'maskable')).toBe(true);
  for (const i of m.icons) { const r = await request.get(i.src); expect(r.status(), i.src).toBe(200); expect(r.headers()['content-type']).toMatch(/image\/png/); }
  const sw = await request.get('/sw-dw.js'); expect(sw.status()).toBe(200);
  const js = await sw.text();
  expect(js).toMatch(/no-cache/); expect(js).toMatch(/skipWaiting/); expect(js).toMatch(/clients\.claim/);
  expect(js).not.toMatch(/cache\.addAll|caches\.match\(\s*['"]\/panel/);   // no precarga nada: la red manda
  for (const ruta of ['/panel/', '/cuenta/', '/escucha/']) {
    const h = await (await request.get(ruta)).text();
    expect(h, ruta).toMatch(/rel="manifest" href="\.\.\/manifest-dw\.webmanifest"/);
    expect(h, ruta).toMatch(/apple-touch-icon/);
  }
});

test('App instalable: el service worker se registra en Studio, sirve páginas con la red primero y avisa sin conexión', async ({ page, context }) => {
  const st = servidor(); await studio(page, st, { hash: '#/inicio' });
  await page.evaluate(() => navigator.serviceWorker.ready);
  const reg = await page.evaluate(async () => { const r = await navigator.serviceWorker.getRegistration(); return { scope: r.scope, activo: !!r.active }; });
  expect(reg.scope).toMatch(/\/panel\/$/); expect(reg.activo).toBe(true);
  await page.reload();                              // ya con el service worker al mando: esta carga deja la copia de respaldo
  await expect(page.locator('#campanaHost .cp-b')).toBeVisible();
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  await context.setOffline(true);
  const resp = await page.goto('/panel/?lang=es#/inicio').catch(() => null);
  const t = await page.title();
  expect(/Studio|Sin conexión/.test(t)).toBe(true);   // o la copia de la página, o el aviso amable: nunca el error del navegador
  await context.setOffline(false);
});

test('Móvil: la campana no desborda el ancho en Studio ni en Mi cuenta', async ({ page }, info) => {
  test.skip(info.project.name !== 'cel', 'solo en celular');
  const st = servidor(); await studio(page, st, { hash: '#/inicio' });
  await page.locator('#campanaHost .cp-b').click();
  await expect(page.locator('#campanaHost .cp-p')).toBeVisible();
  const caja = await page.locator('#campanaHost .cp-p').boundingBox();
  expect(caja.x).toBeGreaterThanOrEqual(0); expect(caja.x + caja.width).toBeLessThanOrEqual(390);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});
test('Móvil: la campana en Mi cuenta cabe y se puede tocar', async ({ page }, info) => {
  test.skip(info.project.name !== 'cel', 'solo en celular');
  const st = servidor(); await cuenta(page, st);
  const b = page.locator('#campanaHost .cp-b'); await expect(b).toBeVisible();
  const bb = await b.boundingBox(); expect(bb.width).toBeGreaterThanOrEqual(40); expect(bb.x + bb.width).toBeLessThanOrEqual(390);
  await b.click();
  const caja = await page.locator('#campanaHost .cp-p').boundingBox();
  expect(caja.x).toBeGreaterThanOrEqual(0); expect(caja.x + caja.width).toBeLessThanOrEqual(390);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

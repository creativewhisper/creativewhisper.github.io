// Studio (2-dic-2026): el nombre, el paso entre «Mi cuenta» y Studio, las portadas del Mercado con «Ver aquí»,
// «Crear un post» y lo creado por la cuenta en «Aprobar». Las respuestas del servidor se simulan: no se llama a Instagram,
// a la IA ni a ninguna cuenta real.
import { test, expect } from '@playwright/test';
// (V1 · 11-dic) Una fecha que todavía no pasa: una pieza por revisar con la fecha pasada ya no está en la semana (va en «Se pasó su fecha»).
const FUTURA = new Date(Date.now() + 3 * 86_400_000).toISOString();

const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
const post = (id, extra = {}) => ({ id, cuenta: 'marcachica', hashtag: null, enlace: `https://www.instagram.com/p/AbC${id}/`, tipo: 'IMAGE', publicado: '2026-11-27T18:00:00Z', me_gusta: 1200, comentarios: 40, vistas: null, seguidores: 9000, puntaje: 140, dia: 'viernes', hora: 13, analisis: { formato: 'foto', tema: 'lata fría', gancho: 'pregunta', escena: 'una lata', por_que: 'Se entiende en un segundo.', idea: 'mostrar el producto' }, ...extra });
const manual = { id: 501, lote: '2026-11-30', formato: 'Post', titulo: 'Lanzamiento maracuyá', origen: 'manual', clase: 'post', estado: 'por_revisar', programar_en: FUTURA, slides: ['https://ejemplo.test/a.jpg'], texto: 'Nuevo sabor.', senal: { id: 'PEDIDO' }, por_que: 'Lo pediste tú.', codigo: null };

async function abrir(page, { hash = '#/inicio', pedidos = [], posts = [], opciones = { ia: false, productos: [], max_fotos: 10 }, rol = 'admin', recreadas = [], mercado = {} } = {}) {
  await page.addInitScript(() => { sessionStorage.setItem('cw-cuenta-token', 'a'.repeat(32)); });
  await page.route('**/functions/v1/cuenta-cliente', async (r) => { const b = r.request().postDataJSON() || {}; pedidos.push({ a: 'cuenta:' + b.accion, b });
    const j = b.accion === 'inicio' ? { cuenta: { nombre: 'Bataka', etapa: 'activa' }, usuario: { nombre: 'Prueba', rol }, plan: { nombre: 'Empresas' }, conexiones: [], panel: { token: 'b'.repeat(32) } }
      : b.accion === 'arranque' ? { terminado: true, paso: 6, pasos: [] } : b.accion === 'panel_token' ? { token: 'b'.repeat(32) } : b.accion === 'archivo_subir' ? { ok: true, id: 77 } : {};
    await r.fulfill({ json: j }); });
  await page.route('**/functions/v1/panel-cliente', async (r) => { const b = r.request().postDataJSON() || {}; pedidos.push({ a: 'panel:' + b.accion, b }); await r.fulfill({ json: b.accion === 'posts' ? { posts } : {} }); });
  await page.route('**/functions/v1/mercado-cliente', async (r) => { const b = r.request().postDataJSON() || {}; pedidos.push({ a: b.accion, b });
    const j = b.accion === 'estado' ? { activo: true, imagenes: false, cuentas: [], hashtags: [], sugeridas: [], productos: [], tarifa: {}, ultima: null }
      : b.accion === 'ranking' ? { dias: 7, total: 2, cuentas: [post(11, { portada: 'https://scontent.cdninstagram.com/v/x.jpg' }), post(12, { tipo: 'VIDEO', portada: 'https://otro.ejemplo/x.jpg' })], hashtags: [] }
      : b.accion === 'recreadas' ? { recreadas, referencias: [] } : b.accion === 'crear_opciones' ? opciones
      : b.accion === 'crear_post' ? { ok: true, post: 501, formato: 'Post' } : {};
    await r.fulfill({ json: mercado[b.accion] ?? j }); });
  await page.route('https://scontent.cdninstagram.com/**', (r) => r.fulfill({ body: PNG, contentType: 'image/png' }));
  await page.route('https://www.instagram.com/**', (r) => r.fulfill({ body: '<html><body>embed</body></html>', contentType: 'text/html' }));
  await page.route('**/functions/v1/agente-*', (r) => r.fulfill({ json: {} }));
  await page.goto(`/panel/?lang=es${hash}`);
}

test('Studio: se llama Studio y la cabecera lleva a «Mi cuenta»', async ({ page }) => {
  await abrir(page);
  await expect(page).toHaveTitle(/Studio/);
  await expect(page.locator('header .logo')).toContainText('Studio');
  const sw = page.locator('header .saltar');
  await expect(sw.locator('a#aClasico')).toHaveText('Mi cuenta');
  await expect(sw.locator('a#aClasico')).toHaveAttribute('href', '../cuenta/');
  await expect(sw.locator('.on')).toHaveText('Studio');
  await expect(page.locator('aside.lado a[href="#/crear"]')).toBeAttached();
});

test('Mercado: cada post muestra su portada de Instagram y al tocarla se abre el visor de Digital Whisper', async ({ page }) => {
  await abrir(page, { hash: '#/mercado' });
  // (M2 · 9-dic) La cuadrícula en grande, como Competencia.
  await expect(page.locator('.mk-gi')).toHaveCount(2);
  await expect(page.locator('.mk-gi').first().locator('.cx-g-img img')).toHaveAttribute('src', /cdninstagram\.com/);
  // Una dirección que no es de Instagram no se pinta: queda el ícono.
  await expect(page.locator('.mk-gi').nth(1).locator('.cx-g-img img')).toHaveCount(0);
  await expect(page.locator('.mk-gi').nth(1).locator('.cx-g-img')).toHaveClass(/sin/);
  await page.locator('.mk-gi').first().locator('[data-mk-ver]').click();
  const d = page.locator('dialog#cxVisor');
  await expect(d).toBeVisible();
  await expect(d.locator('iframe')).toHaveAttribute('src', 'https://www.instagram.com/p/AbC11/embed/captioned/');
  await expect(d.locator('.cx-v-q')).toContainText('Se entiende en un segundo.');
  await d.locator('.cx-v-c [data-cx-cerrar]').click();
  await expect(d).toBeHidden();
  // El ranking detallado sigue, plegado: su «Ver aquí» abre el mismo visor.
  await page.locator('details[data-pleg="ranking"] > summary').click();
  await expect(page.locator('.mk-p')).toHaveCount(2);
  await page.locator('.mk-p').first().locator('.mk-b [data-mk-ver]').click();
  await expect(d).toBeVisible();
});

test('Crear un post: con su foto tal cual llega al servidor y queda en «Aprobar»', async ({ page }) => {
  const pedidos = [];
  await abrir(page, { hash: '#/crear', pedidos, posts: [manual] });
  await expect(page.locator('h1')).toContainText('Crear un post');
  await expect(page.locator('input[name="crModo"][value="ia"]')).toBeDisabled();   // la cuenta no tiene imágenes nuevas
  await page.locator('#crDesc').fill('Este viernes lanzamos el sabor maracuyá.');
  await page.locator('#crCrear').click();
  await expect(page.locator('.aviso.mal')).toContainText('Sube al menos una foto');
  await page.locator('#crArchivos').setInputFiles({ name: 'foto.png', mimeType: 'image/png', buffer: PNG });
  await expect(page.locator('.cr-f')).toHaveCount(1);
  await page.locator('#crCrear').click();
  await expect(page).toHaveURL(/#\/aprobar$/);
  const p = pedidos.find((x) => x.a === 'crear_post');
  expect(p.b.modo).toBe('propio'); expect(p.b.medios).toEqual([77]); expect(p.b.descripcion).toContain('maracuyá');
  expect(pedidos.find((x) => x.a === 'cuenta:archivo_subir').b.tipo).toBe('foto');
  // Lo creado por la cuenta se ve en «Aprobar» y se puede aprobar.
  await expect(page.locator('.pz-t .pz-or-tuyo').first()).toContainText('Tu pedido');   // (Fase 4) el tablero dice de dónde salió
  await expect(page.locator('#detalle')).toContainText('Lanzamiento maracuyá');
  await expect(page.locator('#detalle [data-ac="aprobar"]')).toBeVisible();
});

test('Crear un post: quien solo puede leer no ve el formulario', async ({ page }) => {
  await abrir(page, { hash: '#/crear', rol: 'lector' });
  await expect(page.locator('aside.lado a[href="#/crear"]')).toHaveCount(0);
});

test('Mercado: toda publicación que se muestra trae su «por qué» y se puede recrear, también las de hashtag (M2)', async ({ page }) => {
  await abrir(page);
  await page.route('**/functions/v1/mercado-cliente', async (r) => { const b = r.request().postDataJSON() || {};
    const j = b.accion === 'estado' ? { activo: true, imagenes: true, cuentas: [], hashtags: [], sugeridas: [], productos: [{ id: 1, nombre: 'Lata' }], tarifa: {}, ultima: null }
      : b.accion === 'ranking' ? { dias: 7, total: 3, sin_explicar: 4, cuentas: [post(21), post(23, { analisis: null })], hashtags: [post(22, { cuenta: null, hashtag: 'energydrink', seguidores: null, puntaje: null })] } : b.accion === 'recreadas' ? { recreadas: [], referencias: [] } : {};
    await r.fulfill({ json: j }); });
  await page.goto('/panel/?lang=es&x=1#/mercado');
  await expect(page.locator('.mk-gi')).toHaveCount(2);                                            // la que llegó sin «por qué» no se muestra
  await expect(page.locator('.mk-gi').first()).toContainText('Se entiende en un segundo.');
  await expect(page.locator('#cont')).not.toContainText('Sin explicación');
  await expect(page.locator('#cont')).toContainText('4 publicaciones más se explican en la próxima investigación');
  await expect(page.locator('.mk-gi').nth(1)).toContainText('#energydrink');
  await expect(page.locator('.mk-gi').nth(1).locator('[data-recrear]')).toBeVisible();           // de un hashtag: también se recrea
});

test('Aprobar: un dato «[confirmar…]» se corrige ahí mismo y lo creado por la cuenta también puede pedir un cambio', async ({ page }) => {
  const pedidos = [];
  const conDato = { ...manual, id: 502, titulo: 'Carrito de gracias', texto: 'Este jueves, [confirmar: 10%] de descuento en tu carrito.', confirmar: ['10%'] };
  await abrir(page, { hash: '#/aprobar', pedidos, posts: [conDato, { ...manual, id: 503, titulo: 'Otro creado' }] });
  await page.locator('[data-pz="502"]').click();
  const d = page.locator('#detalle');
  await expect(d.locator('mark.conf')).toHaveText('[confirmar: 10%]');
  await expect(d.locator('.aviso')).toContainText('10%');
  await expect(d.locator('[data-ac="aprobar"]')).toBeDisabled();
  await d.locator('[data-ac="editar"]').click();
  const ta = d.locator('#edTexto');
  await expect(ta).toBeFocused();
  expect(await ta.evaluate((x) => x.value.slice(x.selectionStart, x.selectionEnd))).toBe('[confirmar: 10%]');
  // Si se guarda con el «[confirmar…]» todavía, no se manda.
  await d.locator('#fEdTexto button[type="submit"]').click();
  await page.keyboard.type('15%');
  await d.locator('#fEdTexto button[type="submit"]').click();
  await expect.poll(() => pedidos.filter((x) => x.a === 'panel:revisar_posts').length).toBe(1);
  const ed = pedidos.find((x) => x.a === 'panel:revisar_posts').b.editar;
  expect(ed).toEqual({ id: 502, texto: 'Este jueves, 15% de descuento en tu carrito.' });
  // Lo creado por la cuenta no tiene código: «Pedir cambio» va por la pieza.
  await page.keyboard.press('Escape');   // la pieza abierta se ve encima de la grilla: se cierra para tocar otra
  await page.locator('[data-pz="503"]').click();
  await page.locator('#detalle [data-ac="cambio"]').click();
  await page.locator('#edCambio').fill('Que la foto sea más clara.');
  await page.locator('#fEdCambio button[type="submit"]').click();
  await expect.poll(() => pedidos.filter((x) => x.a === 'panel:revisar_posts').length).toBe(2);
  expect(pedidos.filter((x) => x.a === 'panel:revisar_posts')[1].b.ajustar).toEqual({ id: 503, comentario: 'Que la foto sea más clara.' });
});

test('Aprobar: quien solo puede leer ve el dato por confirmar pero no los botones', async ({ page }) => {
  const conDato = { ...manual, id: 502, texto: 'Hoy [confirmar: precio] la lata.', confirmar: ['precio'] };
  await abrir(page, { hash: '#/aprobar', posts: [conDato], rol: 'lector' });
  await page.locator('[data-pz="502"]').click();
  await expect(page.locator('#detalle .aviso')).toContainText('precio');
  await expect(page.locator('#detalle [data-ac]')).toHaveCount(0);
});

test('Mercado: lo recreado como carrusel dice cuántas láminas tiene y que las está terminando', async ({ page }) => {
  await abrir(page);
  await page.route('**/functions/v1/mercado-cliente', async (r) => { const b = r.request().postDataJSON() || {};
    const j = b.accion === 'estado' ? { activo: true, imagenes: true, cuentas: [], hashtags: [], sugeridas: [], productos: [{ id: 1, nombre: 'Lata' }], tarifa: {}, ultima: null }
      : b.accion === 'ranking' ? { dias: 7, total: 1, cuentas: [post(21)], hashtags: [] }
      : b.accion === 'recreadas' ? { recreadas: [{ id: 92, estado: 'lista', post: null, titulo: 'Brindis a medias', texto: 'Si el brindis…', url: null, fuente: 'mercado', laminas: 5 }], referencias: [] }
      : b.accion === 'recrear' ? { ok: true, id: 92, laminas: 5 } : {};
    await r.fulfill({ json: j }); });
  await page.goto('/panel/?lang=es&x=2#/mercado');
  await expect(page.getByText('Carrusel · 5 láminas')).toBeVisible();
  await expect(page.getByText('Terminando las láminas…')).toBeVisible();
  await page.locator('.mk-gi').first().locator('[data-recrear]').click();
  await page.locator('dialog#hdHoja [data-hd-crear]').click();   // primero se confirma el costo (R2: en la hoja del detalle)
  await expect(page.getByText('Se está armando un carrusel de 5 láminas', { exact: false })).toBeVisible();
});

// Créditos a la vista (2-dic): medidor, ficha de la cabecera, costo antes de recrear y «Mejorar plan» si no alcanza.
async function conCreditos(page, consumo, estadoExtra = {}) {
  await page.addInitScript(() => { sessionStorage.setItem('cw-cuenta-token', 'a'.repeat(32)); });
  const pedidos = [];
  await page.route('**/functions/v1/cuenta-cliente', async (r) => { const b = r.request().postDataJSON() || {}; pedidos.push('cuenta:' + b.accion + (b.permitir != null ? ':' + b.permitir : ''));
    const j = b.accion === 'inicio' ? { cuenta: { nombre: 'Bataka', etapa: 'activa' }, usuario: { nombre: 'Prueba', rol: 'admin' }, plan: { nombre: 'Esencial' }, conexiones: [], panel: { token: 'b'.repeat(32) }, consumo }
      : b.accion === 'arranque' ? { terminado: true, paso: 6, pasos: [] } : b.accion === 'panel_token' ? { token: 'b'.repeat(32) } : b.accion === 'consumo' ? { consumo } : b.accion === 'fotos_permiso' ? { ok: true, disponible: true, permiso: true } : {};
    await r.fulfill({ json: j }); });
  await page.route('**/functions/v1/panel-cliente', (r) => r.fulfill({ json: { posts: [] } }));
  await page.route('**/functions/v1/mercado-cliente', async (r) => { const b = r.request().postDataJSON() || {}; pedidos.push('mercado:' + b.accion);
    const j = b.accion === 'estado' ? { activo: true, imagenes: true, permiso_fotos: true, cuentas: [], hashtags: [], sugeridas: [], productos: [{ id: 1, nombre: 'Lata' }], tarifa: { imagen_ia: 4, pieza: 3, investigacion: 10, ideas: 2 }, ultima: null, creditos: consumo, ...estadoExtra }
      : b.accion === 'ranking' ? { dias: 7, total: 1, cuentas: [post(21, { tipo: 'CAROUSEL_ALBUM', laminas: 5 })], hashtags: [] }
      : b.accion === 'recreadas' ? { recreadas: [], referencias: [] } : b.accion === 'recrear' ? { ok: true, id: 1, laminas: 5 } : b.accion === 'gustos' ? { gustos: null } : {};
    await r.fulfill({ json: j }); });
  await page.route('**/functions/v1/agente-*', (r) => r.fulfill({ json: {} }));
  return pedidos;
}
const ok = { usados: 40, total: 300, restantes: 260, pct: 13.3, nivel: 'ok', reinicia: '2027-01-01' };

test('Créditos: el costado y la cabecera muestran lo que queda y siempre «Mejorar plan»', async ({ page, isMobile }) => {
  await conCreditos(page, ok);
  await page.goto('/panel/?lang=es#/inicio');
  await expect(page.locator('#credChip')).toHaveText(/260 créditos/);
  await expect(page.locator('#credChip')).toHaveAttribute('href', '../cuenta/#plan');
  if (isMobile) await expect(page.locator('.credito-inicio .credito a')).toHaveText(/Mejorar plan/);
  if (!isMobile) { await expect(page.locator('.lado .credito')).toContainText('de 300 te quedan'); await expect(page.locator('.lado .credito a')).toHaveText(/Mejorar plan/); }
});

test('Créditos: recrear dice el costo antes de gastar y se puede cancelar', async ({ page }) => {
  const pedidos = await conCreditos(page, ok);
  await page.goto('/panel/?lang=es#/mercado');
  const b = page.locator('[data-recrear]').first();
  await expect(b).toContainText('Recrear con mi marca');   // (M2) en la cuadrícula el botón es corto; el costo va en la hoja y en el visor
  await b.click();
  await expect(page.locator('dialog#hdHoja .hd-costo')).toContainText('Usa hasta 23 créditos');
  const d = page.locator('dialog#hdHoja');   // (R2 · 9-dic) la hoja «¿Quieres agregar algún detalle?» con el costo
  await expect(d).toContainText('carrusel de 5 láminas'); await expect(d).toContainText('Te quedan 260');
  await d.locator('.hd-bot button', { hasText: 'Cancelar' }).click();
  expect(pedidos.includes('mercado:recrear')).toBe(false);
  await b.click(); await d.locator('[data-hd-crear]').click();
  await expect.poll(() => pedidos.includes('mercado:recrear')).toBe(true);
});

test('Créditos: si no alcanza, el botón es «Mejorar plan» y no se gasta', async ({ page }) => {
  const pedidos = await conCreditos(page, { usados: 296, total: 300, restantes: 4, pct: 98.7, nivel: 'cerca', reinicia: '2027-01-01' });
  await page.goto('/panel/?lang=es#/mercado');
  await expect(page.locator('a', { hasText: 'Mejorar plan para recrear' })).toHaveAttribute('href', '../cuenta/#plan');
  await expect(page.locator('a', { hasText: 'Mejorar plan para investigar' })).toBeVisible();
  await expect(page.locator('#credChip')).toHaveClass(/cerca/);
  expect(pedidos.includes('mercado:recrear')).toBe(false);
});

test('Recrear: sin permiso para usar la foto del producto, lo pide antes de gastar', async ({ page }) => {
  const pedidos = await conCreditos(page, ok, { permiso_fotos: false });
  await page.goto('/panel/?lang=es#/mercado');
  await page.locator('[data-recrear]').first().click();
  const d = page.locator('dialog#stDialogo');
  await expect(d).toContainText('Permite usar la foto de tu producto');
  await d.locator('button[value="si"]').click();
  await expect.poll(() => pedidos.includes('cuenta:fotos_permiso:true')).toBe(true);
  await expect(page.locator('dialog#hdHoja')).toContainText('carrusel de 5 láminas');
});

test('Studio: volver a pintar la misma pantalla no recarga las imágenes ni repite la animación (sin parpadeo)', async ({ page }) => {
  await abrir(page, { hash: '#/mercado' });
  const sel = 'img[src*="scontent.cdninstagram.com"]';
  await page.locator(sel).first().scrollIntoViewIfNeeded();
  await page.waitForFunction((s) => { const i = document.querySelector(s); return !!i && i.complete && i.naturalWidth > 0; }, sel);
  await page.evaluate((s) => { document.querySelector(s)._vieja = true; }, sel);
  await page.evaluate(() => window.pintar());   // lo mismo que hace Mercado cada 5 s mientras recrea
  expect(await page.evaluate((s) => document.querySelector(s)._vieja === true, sel)).toBe(true);
  await page.evaluate(() => { location.hash = '#/inicio'; });
  await page.waitForFunction(() => document.querySelector('#app')?.dataset.v === 'inicio');
  await page.evaluate(() => window.pintar());   // lo mismo que pasa cuando llega «lo aprendido»
  await expect(page.locator('#cont .entra')).toHaveCount(0);
});

test('Recrear: se ve la imagen que descartó el control, con lo que vio, y la persona decide usarla', async ({ page }) => {
  const pedidos = [];
  const rec = { id: 140, creado: '2026-12-02T20:00:00Z', estado: 'descartada', post: null, motivo: 'El control de calidad la descartó.', titulo: 'Sala secreta en medio de la nada', texto: null, url: 'https://scontent.cdninstagram.com/v/descartada.jpg', fuente: 'mercado', laminas: 3,
    revision: { motivo: 'La lata sale torcida y el logo se ve borroso.', notas: { forma: 5, logo: 4, escena: 8 }, intrusos: false, entera: true } };
  await abrir(page, { hash: '#/mercado', pedidos, recreadas: [rec] });
  const tarjeta = page.locator('figure', { hasText: 'Sala secreta en medio de la nada' });
  await expect(tarjeta.locator('img[src*="descartada.jpg"]')).toBeVisible();
  await expect(tarjeta).toContainText('La lata sale torcida');
  await expect(tarjeta).toContainText('Logo 4/10');
  await tarjeta.getByRole('button', { name: 'Usarla igual' }).click();
  await page.locator('dialog#stDialogo button[value="si"]').click();
  await expect.poll(() => pedidos.find((x) => x.a === 'revisar_descartada')?.b).toMatchObject({ id: 140, decision: 'usar' });
});

test('Aprobar: la pieza se abre grande encima; se puede cambiar su día y hora o descartarla', async ({ page }) => {
  const pedidos = [];
  await abrir(page, { hash: '#/aprobar', pedidos, posts: [{ ...manual, id: 504, titulo: 'Para descartar' }] });
  await page.locator('[data-pz="504"]').click();
  const d = page.locator('dialog#pzModal');
  await expect(d).toBeVisible();
  await d.locator('[data-ac="fecha"]').click();
  await d.locator('#pzFecha').fill('2026-12-20T10:30');
  await d.locator('#fFecha button[type="submit"]').click();
  await expect.poll(() => pedidos.find((x) => x.a === 'panel:revisar_posts' && x.b.reprogramar)?.b.reprogramar.id).toBe(504);
  await page.locator('dialog#pzModal [data-ac="descartar"]').click();
  await page.locator('dialog#stDialogo button[value="si"]').click();
  await expect.poll(() => pedidos.find((x) => x.a === 'panel:revisar_posts' && x.b.descartar)?.b.descartar.id).toBe(504);
});

test('Crear un post: si el control no aprueba la imagen, se ve por qué, qué hacer para que salga mejor y se decide', async ({ page }) => {
  const pedidos = [];
  const revision = { url: 'https://scontent.cdninstagram.com/v/no-paso.jpg', motivo: 'La etiqueta se ve inventada.', notas: { etiqueta: 4, logo: 5 }, intrusos: false, entera: true,
    consejos: ['Sube fotos de tu producto desde varios ángulos (frente, lados y atrás), nítidas, con buena luz y fondo liso: así la etiqueta, el logo y los colores salen fieles.'] };
  await abrir(page, { hash: '#/crear', pedidos, opciones: { ia: true, permiso_fotos: true, productos: [{ id: 1, nombre: 'lata' }], max_fotos: 10 },
    mercado: { crear_post: { ok: true, imagen: 150 }, crear_estado: { estado: 'descartada', post: null, imagen: 150, motivo: 'El control de calidad no aprobó la imagen.', revisable: true, revision } } });
  await page.locator('#crDesc').fill('Una lata en la playa al atardecer, fresca.');
  await page.locator('input[name="crModo"][value="ia"]').check();
  await page.locator('#crCrear').click();
  await expect(page.getByText('Por qué no pasó')).toBeVisible({ timeout: 15000 });
  await expect(page.locator('.cr-rev')).toContainText('varios ángulos');
  await expect(page.locator('.cr-rev img')).toBeVisible();
  await page.locator('[data-cr-usar]').click();
  await expect.poll(() => pedidos.find((x) => x.a === 'revisar_descartada')?.b).toMatchObject({ id: 150, decision: 'usar' });
});

test('Crear un post: lo que no pasó el control queda a la vista al volver, con su motivo, y se puede descartar', async ({ page }) => {
  const pedidos = [];
  const revision = { url: 'https://scontent.cdninstagram.com/v/no-paso2.jpg', motivo: 'Se ve pegada, con poca sombra.', notas: { integracion: 5 }, intrusos: false, entera: true, consejos: ['Describe mejor la escena.'] };
  await abrir(page, { hash: '#/crear', pedidos, opciones: { ia: true, permiso_fotos: true, productos: [{ id: 1, nombre: 'lata' }], max_fotos: 10, por_revisar: [{ id: 160, titulo: 'Carrito piña flash', descripcion: 'Misma imagen con otro modelo', revision }] } });
  await expect(page.getByText('Lo que no pasó el control de calidad')).toBeVisible();
  await expect(page.locator('.cr-pr')).toContainText('Se ve pegada');
  await page.locator('[data-cr-quitar="160"]').click();
  await expect.poll(() => pedidos.find((x) => x.a === 'revisar_descartada')?.b).toMatchObject({ id: 160, decision: 'descartar' });
  await expect(page.locator('.cr-pr')).toHaveCount(0);
});


// Studio (2-dic-2026): el nombre, el paso entre «Mi cuenta» y Studio, las portadas del Mercado con «Ver aquí»,
// «Crear un post» y lo creado por la cuenta en «Aprobar». Las respuestas del servidor se simulan: no se llama a Instagram,
// a la IA ni a ninguna cuenta real.
import { test, expect } from '@playwright/test';

const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
const post = (id, extra = {}) => ({ id, cuenta: 'marcachica', hashtag: null, enlace: `https://www.instagram.com/p/AbC${id}/`, tipo: 'IMAGE', publicado: '2026-11-27T18:00:00Z', me_gusta: 1200, comentarios: 40, vistas: null, seguidores: 9000, puntaje: 140, dia: 'viernes', hora: 13, analisis: null, ...extra });
const manual = { id: 501, lote: '2026-11-30', formato: 'Post', titulo: 'Lanzamiento maracuyá', origen: 'manual', clase: 'post', estado: 'por_revisar', programar_en: '2026-12-04T18:00:00Z', slides: ['https://ejemplo.test/a.jpg'], texto: 'Nuevo sabor.', senal: { id: 'PEDIDO' }, por_que: 'Lo pediste tú.', codigo: null };

async function abrir(page, { hash = '#/inicio', pedidos = [], posts = [], opciones = { ia: false, productos: [], max_fotos: 10 }, rol = 'admin' } = {}) {
  await page.addInitScript(() => { sessionStorage.setItem('cw-cuenta-token', 'a'.repeat(32)); });
  await page.route('**/functions/v1/cuenta-cliente', async (r) => { const b = r.request().postDataJSON() || {}; pedidos.push({ a: 'cuenta:' + b.accion, b });
    const j = b.accion === 'inicio' ? { cuenta: { nombre: 'Bataka', etapa: 'activa' }, usuario: { nombre: 'Prueba', rol }, plan: { nombre: 'Empresas' }, conexiones: [], panel: { token: 'b'.repeat(32) } }
      : b.accion === 'arranque' ? { terminado: true, paso: 6, pasos: [] } : b.accion === 'panel_token' ? { token: 'b'.repeat(32) } : b.accion === 'archivo_subir' ? { ok: true, id: 77 } : {};
    await r.fulfill({ json: j }); });
  await page.route('**/functions/v1/panel-cliente', async (r) => { const b = r.request().postDataJSON() || {}; pedidos.push({ a: 'panel:' + b.accion, b }); await r.fulfill({ json: b.accion === 'posts' ? { posts } : {} }); });
  await page.route('**/functions/v1/mercado-cliente', async (r) => { const b = r.request().postDataJSON() || {}; pedidos.push({ a: b.accion, b });
    const j = b.accion === 'estado' ? { activo: true, imagenes: false, cuentas: [], hashtags: [], sugeridas: [], productos: [], tarifa: {}, ultima: null }
      : b.accion === 'ranking' ? { dias: 7, total: 2, cuentas: [post(11, { portada: 'https://scontent.cdninstagram.com/v/x.jpg' }), post(12, { tipo: 'VIDEO', portada: 'https://otro.ejemplo/x.jpg' })], hashtags: [] }
      : b.accion === 'recreadas' ? { recreadas: [], referencias: [] } : b.accion === 'crear_opciones' ? opciones
      : b.accion === 'crear_post' ? { ok: true, post: 501, formato: 'Post' } : {};
    await r.fulfill({ json: j }); });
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

test('Mercado: cada post muestra su portada de Instagram y «Ver aquí» lo abre dentro del panel', async ({ page }) => {
  await abrir(page, { hash: '#/mercado' });
  await expect(page.locator('.mk-p')).toHaveCount(2);
  await expect(page.locator('.mk-p').first().locator('.mk-portada img')).toHaveAttribute('src', /cdninstagram\.com/);
  // Una dirección que no es de Instagram no se pinta: queda el ícono.
  await expect(page.locator('.mk-p').nth(1).locator('.mk-portada img')).toHaveCount(0);
  await expect(page.locator('.mk-p').nth(1).locator('.mk-portada')).toHaveClass(/sin/);
  await page.locator('.mk-p').first().locator('.mk-b [data-ver]').click();
  const d = page.locator('dialog#mkVer');
  await expect(d).toBeVisible();
  await expect(d.locator('iframe')).toHaveAttribute('src', 'https://www.instagram.com/p/AbC11/embed/captioned/');
  await d.locator('[data-cerrar]').click();
  await expect(d).toBeHidden();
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
  await expect(page.locator('text=Creados por ti')).toBeVisible();
  await expect(page.locator('#detalle')).toContainText('Lanzamiento maracuyá');
  await expect(page.locator('#detalle [data-ac="aprobar"]')).toBeVisible();
});

test('Crear un post: quien solo puede leer no ve el formulario', async ({ page }) => {
  await abrir(page, { hash: '#/crear', rol: 'lector' });
  await expect(page.locator('aside.lado a[href="#/crear"]')).toHaveCount(0);
});

test('Mercado: cualquier post de una cuenta de la lista se puede recrear, aunque no tenga explicación todavía', async ({ page }) => {
  await abrir(page);
  await page.route('**/functions/v1/mercado-cliente', async (r) => { const b = r.request().postDataJSON() || {};
    const j = b.accion === 'estado' ? { activo: true, imagenes: true, cuentas: [], hashtags: [], sugeridas: [], productos: [{ id: 1, nombre: 'Lata' }], tarifa: {}, ultima: null }
      : b.accion === 'ranking' ? { dias: 7, total: 2, cuentas: [post(21), post(22, { cuenta: null, hashtag: 'energydrink' })], hashtags: [] } : b.accion === 'recreadas' ? { recreadas: [], referencias: [] } : {};
    await r.fulfill({ json: j }); });
  await page.goto('/panel/?lang=es&x=1#/mercado');
  await expect(page.locator('.mk-p').first().locator('[data-recrear]')).toBeVisible();          // sin explicación, pero de una cuenta
  await expect(page.locator('.mk-p').first()).toContainText('si la recreas, primero la analizamos');
  await expect(page.locator('.mk-p').nth(1).locator('[data-recrear]')).toHaveCount(0);           // de un hashtag: no se recrea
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
  await page.locator('.mk-p').first().locator('[data-recrear]').click();
  await expect(page.getByText('carrusel de 5 láminas', { exact: false })).toBeVisible();
});

// Revisión del 4-dic-2026 · Fase 1: «Crear un post» por la ruta escena cuando la cuenta dio permiso de fotos, con la galería
// «Foto de producto de referencia» (miniaturas, hasta 2, subir otra, nombres para personas), «Ver cómo la vamos a pedir» y
// la opción de historia. Las respuestas del servidor se simulan: no se llama a la IA ni se genera ninguna imagen.
import { test, expect } from '@playwright/test';

const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
const IMG = 'https://ejemplo.test/';
// Con CAPTURAS=<carpeta> guarda una captura de cada pantalla nueva (para revisar a ojo); sin eso, no hace nada.
const foto = async (page, nombre, info) => { if (process.env.CAPTURAS) await page.screenshot({ path: `${process.env.CAPTURAS}/${nombre}-${info.project.name}.png`, fullPage: true }); };
const prods = [{ id: 373, nombre: 'Lata piña · frente', url: IMG + 'p373.png' }, { id: 374, nombre: 'Lata piña · ángulo', url: IMG + 'p374.png' }, { id: 376, nombre: 'Lata cereza · frente', url: IMG + 'p376.png' }];
const escena = { lugar: 'Mesa de madera en una terraza', luz: 'Tarde, cálida', encuadre: 'Vertical, de cerca', quien: 'Una mano sostiene la lata', producto: 'Una lata de frente, al centro', frase: 'Viernes de piña', evitar: 'Otras marcas y textos' };
const manual = (id, extra = {}) => ({ id, lote: '2026-11-30', formato: 'Post', titulo: 'Lanzamiento piña', origen: 'manual', clase: 'post', estado: 'por_revisar', version: 1, programar_en: '2026-12-06T18:00:00Z', slides: [IMG + `s${id}.jpg`], texto: 'Llega el sabor piña. Pruébalo este viernes.', hashtags: [], senal: { id: 'PEDIDO' }, por_que: 'Lo pediste tú.', codigo: null, ...extra });

async function studio(page, { hash = '#/crear', pedidos = [], posts = [], opciones = {}, mercado = {}, cuenta = {}, rol = 'admin' } = {}) {
  await page.addInitScript(() => { sessionStorage.setItem('cw-cuenta-token', 'a'.repeat(32)); });
  await page.route('https://ejemplo.test/**', (r) => r.fulfill({ body: PNG, contentType: 'image/png' }));
  await page.route('**/functions/v1/cuenta-cliente', async (r) => { const b = r.request().postDataJSON() || {}; pedidos.push({ a: 'cuenta:' + b.accion, b });
    const j = b.accion === 'inicio' ? { cuenta: { nombre: 'Bataka', etapa: 'activa' }, usuario: { nombre: 'Prueba', rol }, plan: { nombre: 'Empresas' }, conexiones: [], panel: { token: 'b'.repeat(32) }, consumo: { total: 100, usados: 40, restantes: 60 } }
      : b.accion === 'arranque' ? { terminado: true, paso: 6, pasos: [] } : b.accion === 'panel_token' ? { token: 'b'.repeat(32) } : b.accion === 'archivo_subir' ? { ok: true, id: 900 } : b.accion === 'fotos_permiso' ? { disponible: true, permiso: b.permitir === true } : {};
    const x = typeof cuenta[b.accion] === 'function' ? cuenta[b.accion](b) : cuenta[b.accion];
    if (x && x.__status) return r.fulfill({ status: x.__status, json: x.json });
    await r.fulfill({ json: x ?? j }); });
  await page.route('**/functions/v1/panel-cliente', async (r) => { const b = r.request().postDataJSON() || {}; pedidos.push({ a: 'panel:' + b.accion, b }); await r.fulfill({ json: b.accion === 'posts' ? { posts: typeof posts === 'function' ? posts() : posts } : { ok: true } }); });
  await page.route('**/functions/v1/mercado-cliente', async (r) => { const b = r.request().postDataJSON() || {}; pedidos.push({ a: b.accion, b });
    const j = b.accion === 'estado' ? { activo: false } : b.accion === 'crear_opciones' ? { ia: true, permiso_fotos: true, ruta: 'escena', max_refs: 2, productos: prods, max_fotos: 10, tarifa: { pieza: 3, imagen_ia: 2 }, ...(typeof opciones === 'function' ? opciones() : opciones) } : {};
    const x = typeof mercado[b.accion] === 'function' ? mercado[b.accion](b) : mercado[b.accion];
    if (x && x.__status) return r.fulfill({ status: x.__status, json: x.json });
    await r.fulfill({ json: x ?? j }); });
  await page.route('**/functions/v1/agente-*', (r) => r.fulfill({ json: {} }));
  await page.goto(`/panel/?lang=es${hash}`);
}

test('Crear un post: con permiso sale por la ruta escena; la galería deja elegir 2 fotos con nombres humanos', async ({ page }) => {
  const pedidos = [];
  await studio(page, { pedidos, mercado: { crear_post: { ok: true, imagen: 300, ruta: 'escena' }, crear_estado: { estado: 'armando' } } });
  await page.locator('#crDesc').fill('Este viernes lanzamos el sabor piña, algo fresco.');
  await page.locator('input[name="crModo"][value="ia"]').check();
  // No hay menú desplegable: hay miniaturas que se tocan, con nombres para personas.
  await expect(page.locator('#crProd')).toHaveCount(0);
  const gal = page.locator('.cr-gal');
  await expect(gal.locator('[data-prod]')).toHaveCount(3);
  await expect(gal.locator('[data-prod="373"]')).toContainText('Lata piña · frente');
  await expect(gal.locator('[data-prod="373"] img')).toHaveAttribute('src', /p373\.png/);
  await expect(gal).not.toContainText('lata-pina');
  await expect(gal.locator('[data-prod="373"]')).toHaveAttribute('aria-pressed', 'true');   // la primera viene elegida
  await gal.locator('[data-prod="374"]').click();
  await expect(gal.locator('[aria-pressed="true"]')).toHaveCount(2);
  await gal.locator('[data-prod="376"]').click();                                           // la tercera reemplaza a la más vieja: nunca más de 2
  await expect(gal.locator('[aria-pressed="true"]')).toHaveCount(2);
  await expect(gal.locator('[data-prod="373"]')).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('#crPermLinea')).toHaveCount(0);                                // ya dio permiso: no se le pide
  await page.locator('#crCrear').click();
  await expect.poll(() => pedidos.find((x) => x.a === 'crear_post')?.b).toMatchObject({ modo: 'ia', productos: [374, 376], producto: 374, formato: 'post' });
  expect(pedidos.find((x) => x.a === 'crear_post').b.escena).toBeUndefined();               // no miró la escena: la arma el servidor
  await expect(page.locator('.aviso.info')).toContainText('Armando tu imagen');
});

test('Crear un post: «Ver cómo la vamos a pedir» muestra la escena, se ajusta y viaja con el pedido (sin gastar antes)', async ({ page }, info) => {
  const pedidos = [];
  await studio(page, { pedidos, mercado: { crear_escena: { ok: true, escena, producto: 373 }, crear_post: { ok: true, imagen: 301 }, crear_estado: { estado: 'armando' } } });
  await page.locator('#crDesc').fill('Este viernes lanzamos el sabor piña, algo fresco.');
  await page.locator('input[name="crModo"][value="ia"]').check();
  await expect(page.locator('#crEscena')).toHaveCount(0);                                   // es opcional: cerrado de entrada
  await page.locator('#crVerEsc').click();
  const e = page.locator('#crEscena');
  await expect(e).toBeVisible();
  for (const k of ['lugar', 'luz', 'encuadre', 'quien', 'producto', 'frase', 'evitar']) await expect(e.locator(`[data-esc="${k}"]`)).toHaveValue(escena[k]);
  expect(pedidos.filter((x) => x.a === 'crear_post')).toHaveLength(0);                       // ver la escena no crea ni gasta
  await e.locator('[data-esc="luz"]').fill('Mediodía, luz dura de playa');
  await e.locator('[data-esc="frase"]').fill('');
  await page.locator('[data-fmt="historia"]').click();
  await foto(page, 'crear-escena', info);
  await expect(e.locator('[data-esc="luz"]')).toHaveValue('Mediodía, luz dura de playa');   // cambiar otra cosa no borra lo ajustado
  await page.locator('#crCrear').click();
  await expect.poll(() => pedidos.find((x) => x.a === 'crear_post')?.b.escena).toMatchObject({ lugar: escena.lugar, luz: 'Mediodía, luz dura de playa', frase: '' });
  expect(pedidos.find((x) => x.a === 'crear_post').b.formato).toBe('historia');
});

test('Crear un post: sin permiso sigue la ruta de antes y una línea dice qué se gana; al permitir pasa a la ruta escena', async ({ page }, info) => {
  const pedidos = []; let permiso = false;
  await studio(page, { pedidos, opciones: () => (permiso ? {} : { permiso_fotos: false, ruta: 'actual' }), cuenta: { fotos_permiso: (b) => { if (b.permitir) permiso = true; return { disponible: true, permiso }; } },
    mercado: { crear_post: { ok: true, imagen: 302 }, crear_estado: { estado: 'armando' } } });
  await page.locator('#crDesc').fill('Una lata fría en la playa, para el fin de semana.');
  await page.locator('input[name="crModo"][value="ia"]').check();
  const linea = page.locator('#crPermLinea');
  await expect(linea).toContainText('foto real');
  await foto(page, 'crear-sin-permiso', info);
  await expect(page.locator('#crVerEsc')).toHaveCount(0);                                   // la escena es de la ruta nueva
  // Sin permiso se puede crear igual (ruta de antes): nadie queda bloqueado y solo se elige una foto.
  await page.locator('.cr-gal [data-prod="374"]').click();
  await expect(page.locator('.cr-gal [aria-pressed="true"]')).toHaveCount(1);
  await page.locator('#crPermitir').click();
  const d = page.locator('#stDialogo');
  await expect(d).toContainText('Higgsfield');                                              // dice a quién se le envía la foto
  await d.locator('button[value="si"]').click();
  await expect.poll(() => pedidos.find((x) => x.a === 'cuenta:fotos_permiso')?.b.permitir).toBe(true);
  await expect(linea).toHaveCount(0);
  await expect(page.locator('#crVerEsc')).toBeVisible();
  await expect(page.locator('#crDesc')).toHaveValue(/lata fría/);                           // no perdió lo que había escrito
});

test('Crear un post: se sube una foto de producto nueva ahí mismo y queda elegida', async ({ page }) => {
  const pedidos = []; let lista = prods;
  await studio(page, { pedidos, opciones: () => ({ productos: lista }), cuenta: { archivo_subir: () => { lista = [...prods, { id: 900, nombre: 'Foto de producto 4', url: IMG + 'p900.png' }]; return { ok: true, id: 900 }; } } });
  await page.locator('input[name="crModo"][value="ia"]').check();
  await expect(page.locator('#crProdMas')).toContainText('Subir otra foto');
  await page.locator('#crProdArch').setInputFiles({ name: 'IMG_2231.png', mimeType: 'image/png', buffer: PNG });
  await expect(page.locator('.cr-gal [data-prod]')).toHaveCount(4);
  await expect(page.locator('.cr-gal [data-prod="900"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.cr-gal')).not.toContainText('IMG_2231');
});


// N9 (8-dic noche): «Reel en video» en «Crear un post», solo con imagen nueva y si la cuenta lo tiene encendido.
test('Crear un post: «Reel en video» arma el guion, dice el costo antes y empieza solo al confirmar', async ({ page }) => {
  const pedidos = [];
  const rv = { encendido: true, permitido: true, sin_tope: true, creditos: 40, tope: null, quedan: null };
  await studio(page, { pedidos, opciones: { reel_video: rv }, mercado: { reel_plan: { ok: true, id: 55, plan: { cierre: 'Visítenos', con_texto: false, tomas: [{ n: 1, frase: '' }, { n: 2, frase: '' }] }, costo: { creditos: 63 } }, reel_empezar: { ok: true, id: 55, estado: 'cuadros' }, reel_ver: { reels: [], info: rv } } });
  await page.locator('input[name="crModo"][value="ia"]').check();
  await expect(page.locator('.cr')).toContainText('cada intento extra que tampoco pase usa 2 créditos');
  await page.locator('[data-fmt="reel_video"]').click();
  await expect(page.locator('.cr')).toContainText('Un reel de 2 o 3 tomas con tu producto real');
  await expect(page.locator('.cr')).toContainText('Sin tope de reels en video este mes');
  await page.locator('#crDesc').fill('Un reel del lanzamiento del nuevo modelo este sábado en el showroom');
  await page.locator('.cr-galeria button, [data-prod]').first().click().catch(() => {});
  await page.locator('#crCrear').click();
  const d = page.locator('dialog#stDialogo');
  await expect(page.locator('#crCrear')).toContainText('Hacer el reel en video · 40 créditos');
  await expect(d).toContainText('Reel en video · 40 créditos');
  await d.locator('button[value="cancelar"]').click();
  expect(pedidos.filter((p) => p.a === 'reel_empezar')).toHaveLength(0);
  expect(pedidos.find((p) => p.a === 'reel_plan').b.descripcion).toContain('lanzamiento');
  await page.locator('#crCrear').click();
  await page.locator('dialog#stDialogo button[value="si"]').click();
  await expect.poll(() => pedidos.find((p) => p.a === 'reel_empezar')?.b?.id).toBe(55);
});
test('Crear un post: sin video encendido no aparece «Reel en video»', async ({ page }) => {
  await studio(page, { opciones: { reel_video: { encendido: false } } });
  await page.locator('input[name="crModo"][value="ia"]').check();
  await expect(page.locator('[data-fmt="historia"]')).toBeVisible();
  await expect(page.locator('[data-fmt="reel_video"]')).toHaveCount(0);
});

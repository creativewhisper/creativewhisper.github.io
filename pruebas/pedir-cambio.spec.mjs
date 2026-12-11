// Revisión del 4-dic-2026 · Fase 1: «Pedir cambio» automático en «Aprobar» de Studio y en la pestaña Contenido de Mi cuenta:
// el texto cambia al momento, la imagen avisa el costo antes, una lámina sola, pregunta o equipo, antes y después, y volver.
// Las respuestas del servidor se simulan: no se llama a la IA ni se genera ninguna imagen.
import { test, expect } from '@playwright/test';

const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
const IMG = 'https://ejemplo.test/';
// Con CAPTURAS=<carpeta> guarda una captura de cada pantalla nueva (para revisar a ojo); sin eso, no hace nada.
const foto = async (page, nombre, info) => { if (process.env.CAPTURAS) await page.screenshot({ path: `${process.env.CAPTURAS}/${nombre}-${info.project.name}.png`, fullPage: true }); };
const prods = [{ id: 373, nombre: 'Lata piña · frente', url: IMG + 'p373.png' }, { id: 374, nombre: 'Lata piña · ángulo', url: IMG + 'p374.png' }, { id: 376, nombre: 'Lata cereza · frente', url: IMG + 'p376.png' }];
const escena = { lugar: 'Mesa de madera en una terraza', luz: 'Tarde, cálida', encuadre: 'Vertical, de cerca', quien: 'Una mano sostiene la lata', producto: 'Una lata de frente, al centro', frase: 'Viernes de piña', evitar: 'Otras marcas y textos' };
// (V1 · 11-dic) Una fecha que todavía no pasa: una pieza con fecha pasada ya no está en la semana (va en «Se pasó su fecha»).
const FUTURA = new Date(Date.now() + 3 * 86_400_000).toISOString();
const manual = (id, extra = {}) => ({ id, lote: '2026-11-30', formato: 'Post', titulo: 'Lanzamiento piña', origen: 'manual', clase: 'post', estado: 'por_revisar', version: 1, programar_en: FUTURA, slides: [IMG + `s${id}.jpg`], texto: 'Llega el sabor piña. Pruébalo este viernes.', hashtags: [], senal: { id: 'PEDIDO' }, por_que: 'Lo pediste tú.', codigo: null, ...extra });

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

test('Pedir cambio (Studio): el texto se cambia al momento, se ve el antes y el después y se puede volver', async ({ page }, info) => {
  const pedidos = []; let texto = 'Llega el sabor piña. Pruébalo este viernes.', version = 1;
  const nuevo = 'Llega el sabor piña. Fresco, sin vueltas. Pruébalo este viernes.';
  await studio(page, { hash: '#/aprobar', pedidos, posts: () => [manual(601, { texto, version })],
    mercado: { cambio: () => { const antes = texto; texto = nuevo; version = 2; return { ok: true, hecho: true, tipo: 'texto', resumen: 'Tono más directo.', antes: { texto: antes }, despues: { texto: nuevo }, confirmar: [], version: 2, puede_volver: true }; },
      cambio_volver: () => { texto = 'Llega el sabor piña. Pruébalo este viernes.'; version = 3; return { ok: true, post: 601, version: 3, puede_volver: true, ultimo: { tipo: 'volver' }, antes: { texto: nuevo, slides: [IMG + 's601.jpg'] }, despues: { texto, slides: [IMG + 's601.jpg'] } }; } } });
  await page.locator('[data-pz="601"]').click();
  await page.locator('#detalle [data-ac="cambio"]').click();
  await expect(page.locator('#fEdCambio')).toContainText('El texto se cambia al momento');
  await page.locator('#edCambio').fill('Más directo, menos formal.');
  await page.locator('#fEdCambio button[type="submit"]').click();
  await expect.poll(() => pedidos.find((x) => x.a === 'cambio')?.b).toMatchObject({ post: 601, comentario: 'Más directo, menos formal.' });
  expect(pedidos.filter((x) => x.a === 'panel:revisar_posts')).toHaveLength(0);              // no fue a la tarjeta del equipo
  const ad = page.locator('#cbAntesDespues');
  await expect(ad).toContainText('Antes'); await expect(ad).toContainText('Ahora');
  await expect(ad).toContainText('Pruébalo este viernes.'); await expect(ad).toContainText('Fresco, sin vueltas.');
  await expect(page.locator('#pzTexto')).toContainText('Fresco, sin vueltas.');
  await foto(page, 'cambio-antes-despues', info);
  await page.locator('#cbVolver').click();
  await expect.poll(() => pedidos.find((x) => x.a === 'cambio_volver')?.b.post).toBe(601);
  await expect(page.locator('#pzTexto')).not.toContainText('Fresco, sin vueltas.');
  await expect(page.locator('#cbAntesDespues')).toContainText('Volviste a la versión anterior');
});

test('Pedir cambio (Studio): la imagen avisa el costo antes; al confirmar se rehace solo esa lámina', async ({ page }, info) => {
  const pedidos = []; let enCurso = false;
  const carrusel = manual(602, { formato: 'Carrusel', slides: [IMG + 'a.jpg', IMG + 'b.jpg', IMG + 'c.jpg'] });
  await studio(page, { hash: '#/aprobar', pedidos, posts: () => [{ ...carrusel, estado: enCurso ? 'ajuste' : 'por_revisar' }],
    mercado: { cambio: (b) => b.confirmar ? ((enCurso = true), { ok: true, en_curso: true, imagen: 777, lamina: 2, creditos: 2 }) : { confirmar: true, tipo: 'imagen', lamina: 2, laminas: 3, creditos: 2, restantes: 58, resumen: 'La foto con más luz.', plan: { cambio_imagen: 'más luz', lamina: 2 } },
      cambio_estado: () => (enCurso ? { post: 602, en_curso: { imagen: 777, lamina: 2 } } : {}) } });
  await page.locator('[data-pz="602"]').click();
  await page.locator('#detalle [data-ac="cambio"]').click();
  await page.locator('#edCambio').fill('La foto de la segunda lámina con más luz.');
  await page.locator('#edLamina').selectOption('2');
  await page.locator('#fEdCambio button[type="submit"]').click();
  const d = page.locator('#stDialogo');
  await expect(d).toContainText('2 créditos'); await expect(d).toContainText('te quedan 58'); await expect(d).toContainText('lámina 2');
  await foto(page, 'cambio-costo', info);
  expect(pedidos.filter((x) => x.a === 'cambio')).toHaveLength(1);
  expect(pedidos.find((x) => x.a === 'cambio').b.confirmar).toBeUndefined();                // todavía no se gastó nada
  await d.locator('button[value="si"]').click();
  await expect.poll(() => pedidos.filter((x) => x.a === 'cambio').length).toBe(2);
  expect(pedidos.filter((x) => x.a === 'cambio')[1].b).toMatchObject({ confirmar: true, plan: { lamina: 2 } });
  await expect(page.locator('.cb-curso')).toContainText('rehaciendo la imagen');
  await expect(page.locator('.cb-curso')).toContainText('lámina 2');
});

test('Pedir cambio (Studio): si se cancela el costo no se gasta; una duda se pregunta en una línea; lo que no se puede va al equipo', async ({ page }) => {
  const pedidos = []; let modo = 'costo';
  await studio(page, { hash: '#/aprobar', pedidos, posts: [manual(603)],
    mercado: { cambio: () => modo === 'costo' ? { confirmar: true, tipo: 'imagen', lamina: 1, laminas: 1, creditos: 2, restantes: 1, plan: { cambio_imagen: 'x', lamina: 1 } } : modo === 'pregunta' ? { pregunta: '¿Qué precio quieres poner?' } : { equipo: true, motivo: 'Es un video: lo ajusta nuestro equipo.' } } });
  await page.locator('[data-pz="603"]').click();
  await page.locator('#detalle [data-ac="cambio"]').click();
  await page.locator('#edCambio').fill('Otra foto.');
  await page.locator('#fEdCambio button[type="submit"]').click();
  await page.locator('#stDialogo button[value="cancelar"]').click();
  expect(pedidos.filter((x) => x.a === 'cambio')).toHaveLength(1);
  expect(pedidos.filter((x) => x.a === 'panel:revisar_posts')).toHaveLength(0);
  modo = 'pregunta';
  await page.locator('#detalle [data-ac="cambio"]').click();
  await page.locator('#edCambio').fill('Pon el precio.');
  await page.locator('#fEdCambio button[type="submit"]').click();
  await expect(page.locator('#fEdCambio label')).toContainText('¿Qué precio quieres poner?');
  await expect(page.locator('#edCambio')).toHaveValue('Pon el precio.');                     // no pierde lo escrito
  modo = 'equipo';
  await page.locator('#edCambio').fill('Pon el precio: 2 dólares, y cambia la música.');
  await page.locator('#fEdCambio button[type="submit"]').click();
  await expect.poll(() => pedidos.find((x) => x.a === 'panel:revisar_posts')?.b.ajustar).toEqual({ id: 603, comentario: 'Pon el precio: 2 dólares, y cambia la música.' });
  await expect(page.locator('.toast')).toContainText('nuestro equipo');
});


// ---------- Mi cuenta · Contenido (panel de escucha) ----------
async function contenido(page, { pedidos = [], posts, mercado = {} } = {}) {
  await page.route('https://ejemplo.test/**', (r) => r.fulfill({ body: PNG, contentType: 'image/png' }));
  await page.route('**/functions/v1/**', (r) => r.fulfill({ json: {} }));
  await page.route('**/functions/v1/panel-cliente', async (r) => { const b = r.request().postDataJSON() || {}; pedidos.push({ a: 'panel:' + b.accion, b });
    const j = b.accion === 'posts' ? { posts: typeof posts === 'function' ? posts() : posts, redes_conectadas: true, producciones: [], cierre: null } : b.accion === 'datos' ? { mensajes: [], casos: [], opiniones: [], sorteo: [], interesados: [], generado: new Date().toISOString(), cuenta: { nombre: 'Prueba', asistente: 'Taka', config: {} } } : { ok: true };
    await r.fulfill({ json: j }); });
  await page.route('**/functions/v1/mercado-cliente', async (r) => { const b = r.request().postDataJSON() || {}; pedidos.push({ a: b.accion, b }); const x = typeof mercado[b.accion] === 'function' ? mercado[b.accion](b) : mercado[b.accion]; await r.fulfill({ json: x ?? {} }); });
  await page.goto(`/escucha/#t=${'b'.repeat(32)}&contenido`);
  await page.evaluate(() => irA('contenido'));
  await page.evaluate(() => cargarPosts(true));
}
const dePanel = (id, extra = {}) => ({ id, lote: '2026-11-30', orden: 1, formato: 'Post', red: 'Instagram', titulo: 'Lanzamiento piña', senal: { id: 'PEDIDO', tipo: 'pedido' }, por_que: 'Lo pediste tú.', texto: 'Llega el sabor piña. Pruébalo este viernes.', hashtags: [], programar_en: FUTURA, version: 1, estado: 'por_revisar', comentario: null, ajuste_slide: null, slides: [IMG + `c${id}.jpg`], codigo: null, origen: 'tanda', clase: 'post', confirmar: [], ...extra });
test('Contenido (Mi cuenta): pedir cambio reescribe el texto al momento, muestra antes y después, y la imagen avisa el costo', async ({ page }, info) => {
  const pedidos = []; let texto = 'Llega el sabor piña. Pruébalo este viernes.', paso = 'texto';
  await contenido(page, { pedidos, posts: () => [dePanel(701, { texto })],
    mercado: { cambio: (b) => { if (paso === 'texto') { const antes = texto; texto = 'Llega el sabor piña. Sin vueltas.'; return { ok: true, hecho: true, tipo: 'texto', antes: { texto: antes }, despues: { texto }, confirmar: [], version: 2, puede_volver: true }; }
      return b.confirmar ? { ok: true, en_curso: true, imagen: 801, lamina: 1 } : { confirmar: true, tipo: 'imagen', lamina: 1, laminas: 1, creditos: 2, restantes: 40, plan: { cambio_imagen: 'más luz', lamina: 1 } }; },
      cambio_estado: () => ({ post: 701, en_curso: { imagen: 801, lamina: 1 } }) } });
  const fila = page.locator('.cs-fila[data-post="701"]');
  await expect(fila).toBeVisible({ timeout: 15000 });
  await fila.locator('[data-cs="ajustar"]').click();
  await expect(fila.locator('.cs-form-aj')).toContainText('El texto se cambia al momento');
  await fila.locator('textarea').fill('Más corto.');
  await fila.locator('[data-cs="enviar-aj"]').click();
  await expect.poll(() => pedidos.find((x) => x.a === 'cambio')?.b).toMatchObject({ post: 701, comentario: 'Más corto.' });
  await expect(fila.locator('.cs-ad')).toContainText('Antes'); await expect(fila.locator('.cs-ad')).toContainText('Sin vueltas.');
  await expect(fila.locator('[data-cs="volver"]')).toBeVisible();
  expect(pedidos.filter((x) => x.a === 'panel:revisar_posts')).toHaveLength(0);
  // Ahora un cambio de imagen: primero el costo, sin gastar.
  paso = 'imagen';
  await fila.locator('[data-cs="ajustar"]').click();
  await fila.locator('textarea').fill('La foto con más luz.');
  await fila.locator('[data-cs="enviar-aj"]').click();
  await foto(page, 'contenido-cambio', info);
  await expect(fila.locator('.cs-costo')).toContainText('2 créditos'); await expect(fila.locator('.cs-costo')).toContainText('te quedan 40');
  expect(pedidos.filter((x) => x.a === 'cambio' && x.b.confirmar)).toHaveLength(0);
  await fila.locator('[data-cs="rehacer"]').click();
  await expect.poll(() => pedidos.filter((x) => x.a === 'cambio' && x.b.confirmar).length).toBe(1);
  await expect(fila.locator('.cs-aj')).toContainText('rehaciendo la imagen');
});

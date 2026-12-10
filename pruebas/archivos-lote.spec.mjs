// Revisión del 4-dic-2026 · Fase 1: archivos en lote en «Tu marca» (Studio) y en «Archivos» (Mi cuenta): casillas,
// «Seleccionar todo», contador, una sola confirmación con cuántos se borran y aviso si alguno está en una pieza pendiente.
// Las respuestas del servidor se simulan: no se borra nada real.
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

test('Tu marca: los archivos se eligen con casillas y se borran juntos, con una confirmación que avisa lo que está en uso', async ({ page }, info) => {
  const pedidos = [];
  const arch = [{ id: 1, tipo: 'recorte', titulo: 'lata-pina-frente', nombre: 'Lata piña · frente', en_uso: 2, url: IMG + '1.png' }, { id: 2, tipo: 'recorte', titulo: 'IMG_2231', nombre: 'Producto 2', en_uso: 0, url: IMG + '2.png' }, { id: 3, tipo: 'fondo', titulo: 'fondo-azul', nombre: 'Fondo azul', en_uso: 0, url: IMG + '3.png' }];
  const marca = { puede_cambiar: true, marca: {}, fuentes: {}, recortes: arch.slice(0, 2).map((a) => ({ id: a.id, titulo: a.titulo, url: a.url, transparente: true })), fondos: [{ id: 3, titulo: 'fondo-azul', url: IMG + '3.png' }], fotos: 0, estilo: null, colores: {} };
  await studio(page, { hash: '#/marca', pedidos, cuenta: { marca, archivos: { archivos: arch }, conexiones: { conexiones: [] }, marca_vista: { imagen: IMG + 'v.png' }, archivo_borrar: { ok: true, borrados: 2 } } });
  // (8-dic) Los productos recortados van en una línea compacta (sin casillas ni «quitar fondo»); el lote queda para los fondos.
  // El borrado en lote de todo tipo de archivo sigue en Mi cuenta → Archivos (prueba de abajo).
  const lote = page.locator('#mkLote');
  await expect(lote).toBeVisible();
  await expect(page.locator('#recLinea [data-rec="1"]')).toHaveAttribute('title', 'Lata piña · frente');   // nombre humano, no el del archivo
  await expect(page.locator('#recLinea')).not.toContainText('IMG_2231');
  await expect(page.locator('#mkBorrar')).toBeDisabled();
  await page.locator('#mkTodo').check();
  await expect(page.locator('#mkN')).toHaveText(/^1 elegido/);
  await foto(page, 'marca-lote', info);
  await page.locator('#mkBorrar').click();
  const d = page.locator('#stDialogo');
  await expect(d).toContainText('¿Borrar 1 archivo?');
  expect(pedidos.filter((x) => x.a === 'cuenta:archivo_borrar')).toHaveLength(0);            // todavía no se borró nada
  await d.locator('button[value="todo"]').click();
  await expect.poll(() => pedidos.find((x) => x.a === 'cuenta:archivo_borrar')?.b).toMatchObject({ ids: [3] });
  expect(pedidos.filter((x) => x.a === 'cuenta:archivo_borrar')).toHaveLength(1);            // una sola llamada para todos
});

async function cuenta(page, { pedidos = [], archivos, borrar = { ok: true, borrados: 2 } } = {}) {
  await page.addInitScript(() => { sessionStorage.setItem('cw-cuenta-token', 'a'.repeat(32)); });
  await page.route('https://ejemplo.test/**', (r) => r.fulfill({ body: PNG, contentType: 'image/png' }));
  await page.route('**/functions/v1/cuenta-cliente', async (r) => { const b = r.request().postDataJSON() || {}; pedidos.push({ a: b.accion, b });
    const j = b.accion === 'inicio' ? { cuenta: { nombre: 'Bataka', etapa: 'activa', slug: 'bataka' }, usuario: { nombre: 'Prueba', rol: 'admin' }, plan: { nombre: 'Empresas' }, conexiones: [], panel: { token: 'b'.repeat(32) }, consumo: {}, resumen: {} }
      : b.accion === 'archivos' ? { archivos: typeof archivos === 'function' ? archivos() : archivos, almacenamiento: { bytes: 1000, limite_bytes: null } } : b.accion === 'archivo_borrar' ? (typeof borrar === 'function' ? borrar(b) : borrar) : {};
    if (j && j.__status) return r.fulfill({ status: j.__status, json: j.json });
    await r.fulfill({ json: j }); });
  await page.route('**/functions/v1/panel-cliente', (r) => r.fulfill({ json: {} }));
  await page.route('**/functions/v1/agente-*', (r) => r.fulfill({ json: {} }));
  await page.goto('/cuenta/?lang=es#archivos');
}
test('Mi cuenta · Archivos: casillas, «Elegir todos», contador y una sola confirmación con cuántos se borran', async ({ page }, info) => {
  // (A3 · 10-dic) La pestaña ahora va por carpetas y por marca (cuenta/archivos.js): las casillas y la barra de lo elegido son
  // las nuevas; el borrado en lote (una confirmación, aviso de lo que está en uso, una sola llamada) es el mismo de siempre.
  const pedidos = []; let lista = [1, 2, 3, 4].map((i) => ({ id: i, tipo: 'foto', titulo: `IMG_22${i}`, nombre: `Foto ${i}`, en_uso: i === 2 ? 1 : 0, url: IMG + `f${i}.jpg`, origen: 'cw' }));
  await cuenta(page, { pedidos, archivos: () => lista, borrar: (b) => { lista = lista.filter((f) => !b.ids.includes(f.id) || (b.solo_libres && f.en_uso)); return { ok: true, borrados: 4 - lista.length }; } });
  const s = page.locator('section[data-v="archivos"]');
  await expect(s.locator('.ca-f')).toHaveCount(4);
  await expect(s.locator('.ca-f').first()).toContainText('Foto 1');                          // nombre humano
  await expect(s).not.toContainText('IMG_22');
  await expect(s.locator('.ca-f .ca-uso')).toHaveCount(1);                                   // la que está en una pieza pendiente lo dice
  await expect(s.locator('[data-borrar]')).toHaveCount(0);                                   // no hay «×» de uno en uno
  await expect(s.locator('[data-borrar-sel]')).toHaveCount(0);                               // sin nada elegido, no hay barra
  await s.locator('#caElegir').click();
  await s.locator('[data-abrir="1"]').click(); await s.locator('[data-abrir="3"]').click();
  await expect(s.locator('.ca-sel b')).toHaveText('2 elegidos');
  await expect(s.locator('[data-borrar-sel]')).toHaveText('Borrar 2');
  await s.locator('[data-sel-todo]').click();
  await expect(s.locator('.ca-sel b')).toHaveText('4 elegidos');
  await s.locator('[data-borrar-sel]').click();
  const d = page.locator('#dlg');
  await expect(d).toContainText('¿Borrar 4 archivos?');
  await expect(d.locator('#arcUso')).toContainText('1 está en una pieza que todavía no se publica');
  await foto(page, 'cuenta-lote', info);
  expect(pedidos.filter((x) => x.a === 'archivo_borrar')).toHaveLength(0);
  await d.locator('[data-lote="libres"]').click();
  await expect.poll(() => pedidos.find((x) => x.a === 'archivo_borrar')?.b).toMatchObject({ ids: [1, 2, 3, 4], solo_libres: true });
  await expect(s.locator('.ca-f')).toHaveCount(1);                                           // quedó la que está en uso
  await expect(page.locator('#caAviso')).toContainText('Se borraron 3 archivos');
  expect(pedidos.filter((x) => x.a === 'archivo_borrar')).toHaveLength(1);
});


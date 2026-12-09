// 8-dic-2026 (pedido de Matías): Studio sin «Productos recortados» y «Crear un post» que funciona en una cuenta sin recortes
// (un concesionario: fotos normales de cada marca en Archivos). Las respuestas del servidor se simulan: no se pide ninguna imagen.
import { test, expect } from '@playwright/test';

const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
const JPG = Buffer.from('/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAAA//EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AN//Z', 'base64');
const IMG = 'https://ejemplo.test/';
const foto = async (page, nombre, info) => { if (process.env.CAPTURAS) await page.screenshot({ path: `${process.env.CAPTURAS}/${nombre}-${info.project.name}.png`, fullPage: true }); };
const fotosBMW = [{ id: 432, nombre: 'iX3 · lateral en una colina', url: IMG + 'f432.jpg', tipo: 'foto' }, { id: 443, nombre: 'iX3 · cargando', url: IMG + 'f443.jpg', tipo: 'foto' }];
const fotosMINI = [{ id: 450, nombre: 'MINI Countryman rojo', url: IMG + 'f450.jpg', tipo: 'foto' }];

async function studio(page, { hash = '#/crear', pedidos = [], mercado = {}, cuenta = {}, marcas = ['BMW', 'MINI'] } = {}) {
  await page.addInitScript(() => { sessionStorage.setItem('cw-cuenta-token', 'a'.repeat(32)); });
  await page.route('https://ejemplo.test/**', (r) => r.fulfill({ body: /\.jpg$/.test(r.request().url()) ? JPG : PNG, contentType: /\.jpg$/.test(r.request().url()) ? 'image/jpeg' : 'image/png' }));
  await page.route('**/functions/v1/cuenta-cliente', async (r) => { const b = r.request().postDataJSON() || {}; pedidos.push({ a: 'cuenta:' + b.accion, b });
    const j = b.accion === 'inicio' ? { cuenta: { nombre: 'Álvarez Barba', etapa: 'activa' }, usuario: { nombre: 'Prueba', rol: 'admin' }, plan: { nombre: 'Empresas' }, conexiones: [], panel: { token: 'b'.repeat(32) }, consumo: { total: null, usados: 4, restantes: null } }
      : b.accion === 'arranque' ? { terminado: true, paso: 6, pasos: [] } : b.accion === 'panel_token' ? { token: 'b'.repeat(32) } : b.accion === 'archivo_subir' ? { ok: true, id: 900 } : {};
    const x = typeof cuenta[b.accion] === 'function' ? cuenta[b.accion](b) : cuenta[b.accion];
    await r.fulfill({ json: x ?? j }); });
  await page.route('**/functions/v1/panel-cliente', async (r) => { const b = r.request().postDataJSON() || {}; pedidos.push({ a: 'panel:' + b.accion, b });
    await r.fulfill({ json: b.accion === 'posts' ? { posts: [], marcas } : b.accion === 'marcas' ? { marcas, uso: [] } : { ok: true } }); });
  await page.route('**/functions/v1/mercado-cliente', async (r) => { const b = r.request().postDataJSON() || {}; pedidos.push({ a: b.accion, b });
    const j = b.accion === 'estado' ? { activo: false } : b.accion === 'crear_opciones' ? { ia: true, permiso_fotos: true, ruta: 'escena', max_refs: 2, productos: b.marca === 'MINI' ? fotosMINI : fotosBMW, marca: b.marca ?? null, max_fotos: 10, tarifa: { pieza: 3, imagen_ia: 2 } } : {};
    const x = typeof mercado[b.accion] === 'function' ? mercado[b.accion](b) : mercado[b.accion];
    await r.fulfill({ json: x ?? j }); });
  await page.route('**/functions/v1/agente-*', (r) => r.fulfill({ json: {} }));
  await page.goto(`/panel/?lang=es${hash}`);
}
const marcaSin = { puede_cambiar: true, marca: { estilo: { plantilla: 'ritmo' } }, fuentes: { hanken_grotesk: { nombre: 'Hanken Grotesk', uso: ['titulo', 'texto'] } }, recortes: [], fondos: [], fotos: 24, estilo: null, colores: {} };
const archivos = { archivos: [{ id: 432, tipo: 'foto', titulo: 'iX3 colina', nombre: 'iX3 · colina', url: IMG + 'f432.jpg', en_uso: 1 }, { id: 443, tipo: 'foto', titulo: 'iX3 cargando', nombre: 'iX3 · cargando', url: IMG + 'f443.jpg', en_uso: 0 }] };

test('Tu marca: sin productos recortados no aparece esa sección ni «Quitar fondo»', async ({ page }, info) => {
  const pedidos = [];
  await studio(page, { hash: '#/marca', pedidos, cuenta: { marca: marcaSin, archivos, conexiones: { conexiones: [] }, marca_vista: { imagen: IMG + 'v.png' } } });
  await expect(page.locator('h1')).toContainText('Tu marca');
  await expect(page.locator('h2', { hasText: 'Productos recortados' })).toHaveCount(0);
  await expect(page.getByText(/Toca una para quitárselo/)).toHaveCount(0);
  await expect(page.locator('[data-fondo-q]')).toHaveCount(0);
  await expect(page.locator('#recLinea')).toHaveCount(0);
  await foto(page, 'marca-sin-recortes', info);
});

test('Tu marca: con productos recortados (Bataká) se ven en una línea compacta, sin la cuadrícula de quitar fondo', async ({ page }, info) => {
  const pedidos = [];
  const m = { ...marcaSin, recortes: [{ id: 1, titulo: 'lata-pina-frente', url: IMG + '1.png', transparente: true }, { id: 2, titulo: 'lata-cereza', url: IMG + '2.png', transparente: true }] };
  await studio(page, { hash: '#/marca', pedidos, cuenta: { marca: m, archivos, conexiones: { conexiones: [] }, marca_vista: { imagen: IMG + 'v.png' } } });
  const linea = page.locator('#recLinea');
  await expect(linea).toContainText('Productos recortados · 2');
  await expect(linea.locator('[data-rec]')).toHaveCount(2);
  await expect(page.locator('[data-fondo-q]')).toHaveCount(0);
  await expect(page.getByText(/Toca una para quitárselo/)).toHaveCount(0);
  await linea.locator('[data-rec="2"]').click();
  await expect(page.locator('#recLinea [data-rec="2"]')).toHaveAttribute('aria-pressed', 'true');
  await foto(page, 'marca-con-recortes', info);
});

test('Crear un post sin recortes: elige una foto normal de la marca, sube otra sin quitarle el fondo y pide con la marca', async ({ page }, info) => {
  const pedidos = [];
  await studio(page, { pedidos, mercado: { crear_post: { ok: true, imagen: 300, ruta: 'escena' }, crear_estado: { estado: 'armando' } } });
  await page.locator('#crDesc').fill('El iX3 en una carretera de la Sierra, para invitar a la prueba de manejo.');
  await page.locator('input[name="crModo"][value="ia"]').check();
  const gal = page.locator('.cr-gal');
  await expect(gal.locator('[data-prod]')).toHaveCount(2);
  await expect(gal.locator('[data-prod="432"]')).toContainText('iX3 · lateral en una colina');
  await expect(page.getByText('Primero sube un producto recortado')).toHaveCount(0);
  // Cambiar de marca: la galería muestra las fotos de esa marca.
  await page.locator('[data-crmarca="MINI"]').click();
  await expect.poll(() => pedidos.filter((x) => x.a === 'crear_opciones').at(-1)?.b?.marca).toBe('MINI');
  await expect(gal.locator('[data-prod]')).toHaveCount(1);
  await expect(gal.locator('[data-prod="450"]')).toHaveAttribute('aria-pressed', 'true');
  await page.locator('[data-crmarca="BMW"]').click();
  await expect(gal.locator('[data-prod="432"]')).toBeVisible();
  // Subir otra foto: va tal cual como foto (sin «quitar fondo»).
  await page.locator('#crProdArch').setInputFiles({ name: 'ix3.jpg', mimeType: 'image/jpeg', buffer: JPG });
  await expect.poll(() => pedidos.find((x) => x.a === 'cuenta:archivo_subir')?.b?.tipo).toBe('foto');
  expect(pedidos.some((x) => x.a === 'cuenta:quitar_fondo')).toBe(false);
  await foto(page, 'crear-sin-recortes', info);
  await page.locator('#crCrear').click();
  await expect.poll(() => pedidos.find((x) => x.a === 'crear_post')?.b).toMatchObject({ modo: 'ia', marca: 'BMW', formato: 'post' });
  await expect(page.locator('.aviso.info')).toContainText('Armando tu imagen');
});

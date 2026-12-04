// Revisión 4-dic · Fase 2 (mejora 1): la prueba diaria del sitio real. La Action «Pruebas de la web» la corre cada mañana
// (07:23 de Quito) contra creativewhisper.net junto con todas las demás; a las 07:51 la oficina lee el resultado y, si falló,
// le deja una tarjeta a Matías (Oficina → Salud). Sin gasto: lo que necesita sesión usa respuestas simuladas y nada se crea,
// se aprueba ni se cobra de verdad. Lo único real sin simular son las páginas y que las funciones respondan sin sesión.
import { test, expect } from '@playwright/test';

const SUPABASE = 'https://jlyrymgbykhpktabvlkl.supabase.co/functions/v1/';
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');

test('diaria · las páginas y las funciones responden (sin sesión, sin gasto)', async ({ request, baseURL }, info) => {
  test.skip(info.project.name !== 'pc', 'una vez por corrida basta');
  for (const ruta of ['/', '/panel/', '/cuenta/', '/escucha/', '/oficina/']) {
    const r = await request.get(new URL(ruta, baseURL).toString());
    expect(r.status(), `la página ${ruta}`).toBe(200);
  }
  // Sin sesión, cada función debe contestar rápido con un 4xx («no autorizado» o «falta algo»), nunca con un 5xx ni en silencio.
  for (const f of ['panel-cliente', 'cuenta-cliente', 'mercado-cliente', 'canales-cliente', 'alta-cliente', 'api-cliente']) {
    const t0 = Date.now();
    const r = await request.post(SUPABASE + f, { data: {}, timeout: 20_000 });
    expect(r.status(), `la función ${f}`).toBeGreaterThanOrEqual(400);
    expect(r.status(), `la función ${f}`).toBeLessThan(500);
    expect(Date.now() - t0, `la función ${f} tardó`).toBeLessThan(15_000);
  }
});

test('diaria · entrar: Mi cuenta pide correo y contraseña', async ({ page }) => {
  const fallos = [];
  page.on('pageerror', (e) => fallos.push(String(e).slice(0, 200)));
  await page.goto('/cuenta/');
  await expect(page.locator('#vEntrar')).toBeVisible();
  await expect(page.locator('#claveCorreo')).toBeVisible();
  await expect(page.locator('#clave')).toBeVisible();
  expect(fallos).toEqual([]);
});

test('diaria · recorrido: créditos a la vista, crear un post, aprobarlo (todo simulado, nada se cobra)', async ({ page }) => {
  const pedidos = [], fallos = [];
  let posts = [];
  page.on('pageerror', (e) => fallos.push(String(e).slice(0, 200)));
  await page.addInitScript(() => { sessionStorage.setItem('cw-cuenta-token', 'a'.repeat(32)); });
  // Ninguna función real recibe nada de este recorrido.
  await page.route('**/functions/v1/**', async (r) => {
    const f = new URL(r.request().url()).pathname.split('/').pop(), b = r.request().postDataJSON() || {};
    pedidos.push({ f, a: b.accion, b });
    let j = {};
    if (f === 'cuenta-cliente') j = b.accion === 'inicio' ? { cuenta: { nombre: 'Cuenta de prueba', etapa: 'activa' }, usuario: { nombre: 'Prueba', rol: 'admin' }, plan: { nombre: 'Esencial' }, conexiones: [], panel: { token: 'b'.repeat(32) }, consumo: { total: 100, usados: 40, restantes: 60, pct: 40, nivel: 'ok', reinicia: '2027-01-01', proyeccion: 80 } }
      : b.accion === 'arranque' ? { terminado: true, paso: 6, pasos: [] } : b.accion === 'panel_token' ? { token: 'b'.repeat(32) } : b.accion === 'archivo_subir' ? { ok: true, id: 77 } : {};
    else if (f === 'panel-cliente') {
      if (b.accion === 'revisar_posts') { posts = posts.map((p) => ((b.aprobar || []).includes(p.id) ? { ...p, estado: 'aprobado' } : p)); j = { ok: true, aprobados: (b.aprobar || []).length }; }
      else j = b.accion === 'posts' ? { posts } : {};
    } else if (f === 'mercado-cliente') {
      if (b.accion === 'crear_post') { posts = [{ id: 501, lote: '2026-11-30', formato: 'Post', titulo: 'Prueba diaria', origen: 'manual', clase: 'post', estado: 'por_revisar', programar_en: '2026-12-31T18:00:00Z', slides: ['https://ejemplo.test/a.png'], texto: 'Texto de prueba.', senal: { id: 'PEDIDO' }, por_que: 'Lo pediste tú.', codigo: null }]; j = { ok: true, post: 501, formato: 'Post' }; }
      else j = b.accion === 'estado' ? { activo: false } : b.accion === 'crear_opciones' ? { ia: false, productos: [], max_fotos: 10 } : {};
    }
    await r.fulfill({ json: j });
  });
  await page.route('https://ejemplo.test/**', (r) => r.fulfill({ body: PNG, contentType: 'image/png' }));
  await page.goto('/panel/?lang=es#/inicio');
  // Créditos: siempre a la vista, con lo que queda.
  await expect(page.locator('#credChip')).toContainText('60');
  // Crear un post con una foto propia.
  await page.goto('/panel/?lang=es#/crear');
  await expect(page.locator('#crDesc')).toBeVisible();
  await page.locator('#crDesc').fill('Prueba diaria: un post con mi foto.');
  await page.locator('#crArchivos').setInputFiles({ name: 'foto.png', mimeType: 'image/png', buffer: PNG });
  await expect(page.locator('.cr-f')).toHaveCount(1);
  await page.locator('#crCrear').click();
  await expect(page).toHaveURL(/#\/aprobar$/);
  expect(pedidos.find((x) => x.a === 'crear_post')?.b.modo).toBe('propio');
  // Aprobarlo.
  await expect(page.locator('#detalle [data-ac="aprobar"]')).toBeVisible();
  await page.locator('#detalle [data-ac="aprobar"]').click();
  await expect.poll(() => pedidos.find((x) => x.a === 'revisar_posts')?.b.aprobar).toEqual([501]);
  expect(fallos).toEqual([]);
});

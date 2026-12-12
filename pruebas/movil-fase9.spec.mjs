// Fase 9 (5-dic-2026) · El celular y los botones. En Studio la barra de abajo llega a todas las secciones (tres a un toque,
// la ayuda y «Más» con las demás, Mi cuenta y el idioma) y la ayuda ya no flota encima del texto. «Aprobar» ya no tiene la
// barra fija que tapaba las piezas ni el campo «Pedir cambio por código»: «Aprobar todo» va en el título y al final, y
// aprueba lo mismo que cuenta. Los códigos (lun-1, S-mar-2) ya no se ven. En el celular lo que se toca mide 44 px o más y,
// en la computadora, los botones miden 32 px o más. Las respuestas del servidor se simulan (recorrido-datos.mjs).
import { test, expect } from '@playwright/test';
import { montar, medir } from './recorrido-datos.mjs';

const T = 'b'.repeat(32);
const sinDesborde = async (page) => expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), 'nada se sale de la pantalla').toBeLessThanOrEqual(0);

test('Studio en el celular: la barra de abajo llega a todas las secciones con «Más»', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'solo en el celular');
  await montar(page);
  await page.goto('/panel/?lang=es#/inicio');
  const nav = page.locator('nav.movil-nav');
  await expect(nav.locator('a')).toHaveText([/Inicio/, /Aprobar/, /Crear/]);
  // (B1 · 10-dic, Matías) «Ayuda» ya no va en la barra: el círculo del asistente flota abajo a la derecha (boton-asistente.spec.mjs).
  await expect(nav.locator('#navAyuda')).toHaveCount(0); await expect(nav.locator('#navMas')).toHaveText('Más');
  await sinDesborde(page);
  await nav.locator('#navMas').click();
  const hoja = page.locator('dialog#navHoja');
  await expect(hoja).toBeVisible();
  await expect(hoja.locator('.nav-hoja-l a')).toHaveText(['Mercado', 'Ads', 'Producción', 'Tu semana', 'Tu marca', 'Canales', 'Estado']);   // las que antes no se alcanzaban
  await expect(hoja.getByRole('link', { name: 'Ir a Mi cuenta' })).toHaveAttribute('href', '../cuenta/');
  await hoja.getByRole('link', { name: 'Estado' }).click();
  await expect(hoja).toBeHidden();
  await expect(page.locator('#app[data-v="estado"] h1')).toHaveText('Estado');
  await expect(page.locator('#navMas')).toHaveClass(/on/); await expect(page.locator('#navMas')).toHaveText('Estado');   // siempre se sabe dónde se está
  // El idioma se cambia desde «Más» (en la cabecera ya no cabía).
  await expect(page.locator('#idioma')).toBeHidden();
  await page.locator('#navMas').click(); await page.locator('#navIdioma').click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.locator('#app[data-v="estado"] h1')).toHaveText('Status');
});

test('Studio en el celular: la ayuda es el círculo flotante abajo a la derecha, encima de la barra (B1 · 10 y 11-dic)', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'solo en el celular');
  await montar(page);
  await page.goto('/panel/?lang=es#/canales');
  await expect(page.locator('#app[data-v="canales"] h1')).toBeVisible();
  const b = page.locator('.ae-b'); await expect(b).toBeVisible();
  const [r, n] = await Promise.all([b.boundingBox(), page.locator('nav.movil-nav').boundingBox()]);
  expect(r.x + r.width).toBeGreaterThan(page.viewportSize().width - 40); expect(r.y + r.height).toBeLessThanOrEqual(n.y);
  await b.click();
  await expect(page.locator('.ae-p')).toBeVisible();
  await expect(page.locator('#aeTexto')).toBeVisible();
});

test('Studio en un celular angosto (360 px): la cabecera y la barra caben', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'solo en el celular');
  await page.setViewportSize({ width: 360, height: 740 });
  await montar(page);
  for (const v of ['inicio', 'aprobar', 'mercado']) { await page.goto(`/panel/?lang=es#/${v}`); await page.locator(`#app[data-v="${v}"] h1`).waitFor(); await sinDesborde(page); }
  const caja = await page.locator('header.cabeza').boundingBox();
  for (const s of ['#campanaHost', '#credChip', '.saltar']) { const b = await page.locator(s).boundingBox(); expect(b.x + b.width, `${s} dentro de la cabecera`).toBeLessThanOrEqual(caja.width + 0.5); }
});

test('Aprobar: sin barra fija ni «Pedir cambio por código»; «Aprobar todo» aprueba lo mismo que cuenta', async ({ page }) => {
  const pedidos = []; let cuerpo = null;
  await montar(page, { pedidos, cambios: { panel: { revisar_posts: (b) => { cuerpo = b; return { ok: true, aprobados: (b.aprobar || []).length }; } } } });
  await page.goto('/panel/?lang=es#/aprobar');
  await expect(page.locator('.pz-t').first()).toBeVisible();
  await expect(page.locator('.barra-ap')).toHaveCount(0); await expect(page.locator('#codK, #fCod')).toHaveCount(0);
  // Nada fijo encima de las piezas (más allá de la cabecera y, en el celular, la barra de abajo).
  const fijos = await page.evaluate(() => [...document.querySelectorAll('#cont *')].filter((e) => ['fixed', 'sticky'].includes(getComputedStyle(e).position) && e.getBoundingClientRect().height > 0).map((e) => e.className));
  expect(fijos).toEqual([]);
  // Hay 5 por revisar y 1 en ajuste; dos son opciones del mismo pedido (primero se elige una): «Aprobar todo» cuenta y aprueba 4.
  const todo = page.locator('#apTodo');
  await expect(todo).toHaveText('Aprobar todo (4)');
  await expect(page.locator('.ap-fin [data-aptodo]')).toHaveText('Aprobar todo (4)');   // y otra vez al final de la lista
  await todo.click();
  await expect.poll(() => cuerpo?.aprobar).toEqual(expect.arrayContaining([801, 802, 805, 807]));
  expect(cuerpo.aprobar).toHaveLength(4);
});

test('Los códigos de las piezas (lun-1, S-mar-2) ya no se ven en Studio ni en el panel', async ({ page }) => {
  await montar(page);
  for (const [v, listo] of [['inicio', '.cifras'], ['aprobar', '.pz-t'], ['estado', '#app[data-v="estado"] .tbl'], ['semana', '#semGuardar']]) {
    await page.goto(`/panel/?lang=es#/${v}`); await page.locator(listo).first().waitFor();
    await expect(page.locator('#cont'), `códigos en «${v}»`).not.toContainText(/\b(S-)?(lun|mar|mie|jue|vie|sab|dom)-\d\b/);
  }
  await page.goto(`/escucha/#t=${T}`); await page.waitForSelector('#famBox .fam');
  await page.locator('#tabs [data-tab="contenido"]').click();
  await expect(page.locator('#csLista [data-post="801"]')).toBeVisible();
  await expect(page.locator('#csCod, #csCodK, .cs-k')).toHaveCount(0);
  await expect(page.locator('#tContenido')).not.toContainText(/\b(S-)?(lun|mar|mie|jue|vie|sab|dom)-\d\b/);
  await expect(page.locator('#tContenido')).not.toContainText('por código');
  await expect(page.locator('#tContenido')).toContainText('1 historia');           // y los números se dicen bien
  await expect(page.locator('#tContenido')).not.toContainText('1 historias');
});

// Tamaño de toque: en el celular, 44 px; en la computadora, 32 px. Se mide igual que en el recorrido.
const PANTALLAS = [['/panel/?lang=es#/inicio', '.cifras'], ['/panel/?lang=es#/aprobar', '.pz-t'], ['/panel/?lang=es#/mercado', '.mk-gi'], ['/panel/?lang=es#/crear', '#crDesc'], ['/panel/?lang=es#/canales', '#app[data-v="canales"] .fila-c'],
  ['/cuenta/?lang=es#inicio', 'section[data-v="inicio"] h1'], ['/cuenta/?lang=es#plan', '#planes'], ['/cuenta/?lang=es#archivos', '.ca-f'], [`/escucha/#t=${T}`, '#famBox .fam']];
test('Lo que se toca tiene buen tamaño: 44 px en el celular y 32 px en la computadora', async ({ page, isMobile }) => {
  test.setTimeout(120_000);
  await montar(page);
  for (const [u, listo] of PANTALLAS) {
    await page.goto('about:blank'); await page.goto(u); await page.locator(listo).first().waitFor(); await page.waitForTimeout(700);   // (Mi cuenta lee su pestaña al cargar)
    const m = await page.evaluate(medir, !!isMobile);
    // Los deslizadores del sistema y el logotipo de la cabecera no cuentan.
    const chicos = m.chicos.filter((x) => !/^input#n-|^a\.logo/.test(x));
    expect(chicos, `botones chicos en ${u}`).toEqual([]);
    expect(m.sinNombre, `botones o enlaces sin nombre en ${u}`).toEqual([]);
  }
});

test('Studio en una computadora baja (1366 × 768): el menú lateral se ve entero', async ({ page, isMobile }) => {
  test.skip(!!isMobile, 'solo en la computadora');
  await page.setViewportSize({ width: 1366, height: 768 });
  await montar(page);
  await page.goto('/panel/?lang=es#/inicio');
  await page.locator('.cifras').waitFor();
  const r = await page.evaluate(() => { const l = document.querySelector('aside.lado'), c = l.querySelector('.credito a.btn').getBoundingClientRect(); return { cabe: l.scrollHeight <= l.clientHeight + 1, boton: c.bottom <= window.innerHeight }; });
  expect(r.cabe, 'el menú no queda cortado').toBe(true);
  expect(r.boton, '«Mejorar plan» a la vista').toBe(true);
  // El botón del asistente no tapa el último botón de la pantalla.
  await page.goto('/panel/?lang=es#/canales'); await page.locator('#app[data-v="canales"] .fila-c').first().waitFor();
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  const a = await page.locator('.ae-b').boundingBox(), b = await page.getByRole('link', { name: 'Conectar mi IA' }).boundingBox();
  expect(b.y + b.height <= a.y || b.x + b.width <= a.x, '«Conectar mi IA» queda libre').toBe(true);
});

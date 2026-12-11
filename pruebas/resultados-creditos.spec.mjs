// Revisión 4-dic · Fase 2: «A este ritmo te alcanzan hasta el…» con «Mejorar plan» (mejora 9), en Studio y en Mi cuenta,
// y «Lo que funcionó · Haz más de esto» en el Inicio de Studio (mejora 4). Las respuestas del servidor se simulan.
import { test, expect } from '@playwright/test';

const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
// El mes de los créditos termina dentro de 1 a 2 meses: el ritmo cabe siempre dentro de la prueba, cualquier día que corra.
const reinicia = (() => { const d = new Date(); return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 2, 1)).toISOString().slice(0, 10); })();
const CORTO = { total: 100, usados: 40, restantes: 60, pct: 40, nivel: 'ok', reinicia, proyeccion: 300 };   // 10 al día: alcanza 6 días
const SOBRA = { total: 100, usados: 2, restantes: 98, pct: 2, nivel: 'ok', reinicia, proyeccion: 1 };
const RES = { medidos: 4, mediana_alcance: 500,
  posts: [{ id: 104, titulo: 'Piña bajo el sol', formato: 'Carrusel', tema: 'sabores', portada: 'https://ejemplo.test/p.png', alcance: 900, guardados: 10, compartidos: 4, comentarios: 5, rel_alcance: 1.8, rel_interaccion: 1.78, veredicto: 'funciono' },
    { id: 105, titulo: 'Precio de la semana', formato: 'Post', tema: 'precio', alcance: 250, rel_alcance: 0.5, veredicto: 'bajo' }],
  haz_mas: [{ tipo: 'formato', valor: 'Carrusel', veces: 2, rel: 1.6 }], evita: [{ tipo: 'tema', valor: 'precio', veces: 2, rel: 0.53 }] };

async function studio(page, { consumo = CORTO, gustos = null, hash = '#/inicio', lang = 'es' } = {}) {
  await page.addInitScript(() => { sessionStorage.setItem('cw-cuenta-token', 'a'.repeat(32)); });
  await page.route('https://ejemplo.test/**', (r) => r.fulfill({ body: PNG, contentType: 'image/png' }));
  await page.route('**/functions/v1/cuenta-cliente', async (r) => { const b = r.request().postDataJSON() || {};
    await r.fulfill({ json: b.accion === 'inicio' ? { cuenta: { nombre: 'Bataka', etapa: 'activa' }, usuario: { nombre: 'Prueba', rol: 'admin' }, plan: { nombre: 'Esencial' }, conexiones: [], panel: { token: 'b'.repeat(32) }, consumo }
      : b.accion === 'arranque' ? { terminado: true, paso: 6, pasos: [] } : b.accion === 'panel_token' ? { token: 'b'.repeat(32) } : {} }); });
  await page.route('**/functions/v1/panel-cliente', (r) => r.fulfill({ json: { posts: [] } }));
  await page.route('**/functions/v1/mercado-cliente', async (r) => { const b = r.request().postDataJSON() || {};
    await r.fulfill({ json: b.accion === 'gustos' ? { gustos } : b.accion === 'estado' ? { activo: false } : b.accion === 'crear_opciones' ? { ia: false, productos: [], max_fotos: 10 } : {} }); });
  await page.route('**/functions/v1/agente-*', (r) => r.fulfill({ json: {} }));
  await page.goto(`/panel/?lang=${lang}${hash}`);
}

test('Studio · créditos: «A este ritmo te alcanzan hasta el…» y «Mejorar plan» resaltado', async ({ page }) => {
  await studio(page);
  const c = page.locator('.credito-inicio .credito');
  await expect(c.locator('[data-ritmo]')).toContainText('A este ritmo te alcanzan hasta el');
  await expect(c.locator('a.btn', { hasText: 'Mejorar plan' })).toHaveClass(/pri/);
  await expect(c.locator('a.btn', { hasText: 'Mejorar plan' })).toHaveAttribute('href', /cuenta\/#plan/);
  await expect(page.locator('#credChip')).toHaveAttribute('title', /A este ritmo te alcanzan hasta el/);
});

test('Studio · créditos: si alcanzan, lo dice sin apurar', async ({ page }) => {
  await studio(page, { consumo: SOBRA });
  const c = page.locator('.credito-inicio .credito');
  await expect(c.locator('[data-ritmo]')).toHaveText('A este ritmo te alcanzan para todo el mes.');
  await expect(c.locator('a.btn', { hasText: 'Mejorar plan' })).not.toHaveClass(/pri/);
});

test('Studio · créditos: en inglés no queda español', async ({ page }) => {
  await studio(page, { lang: 'en' });
  await expect(page.locator('.credito-inicio [data-ritmo]')).toContainText('At this pace they last until');
});

test('Studio · Lo que funcionó: veredicto, «haz más de esto» y crear uno parecido con el pedido escrito', async ({ page }) => {
  await studio(page, { consumo: SOBRA, gustos: { le_gusta: [], evita: [], basado_en: 0, resultados: RES } });
  const r = page.locator('#resFunciono');
  await expect(r).toContainText('Lo que funcionó');
  await expect(r).toContainText('Piña bajo el sol');
  await expect(r).toContainText('1,8× tu promedio');
  await expect(r).not.toContainText('Precio de la semana');                 // lo que no funcionó no se muestra como ejemplo
  await expect(r).toContainText('Formato Carrusel (1,6×)');
  await expect(r).toContainText('Funcionó menos: Tema «precio» (0,5×)');
  // (F · 11-dic) «Haz más de esto» pasa por la hoja del detalle, como todo botón de recrear o parecido. Cancelar no hace nada.
  await r.locator('[data-parecido="104"]').click();
  const hoja = page.locator('dialog#hdHoja');
  await expect(hoja.locator('#hdDetalle')).toBeVisible();
  await expect(hoja.locator('label[for="hdDetalle"]')).toContainText(/agregar algún detalle/);
  await hoja.locator('.hd-bot button', { hasText: 'Cancelar' }).click();
  await expect(page).toHaveURL(/#\/inicio$/);
  await r.locator('[data-parecido="104"]').click();
  await hoja.locator('#hdDetalle').fill('con la lata nueva');
  await hoja.locator('.hd-bot button', { hasText: 'Seguir en Crear un post' }).click();
  await expect(page).toHaveURL(/#\/crear$/);
  await expect(page.locator('#crDesc')).toHaveValue(/Piña bajo el sol/);
  await expect(page.locator('#crDesc')).toHaveValue(/Detalle: con la lata nueva/);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
});

test('Studio · Lo que funcionó: sin publicaciones medidas no aparece', async ({ page }) => {
  await studio(page, { gustos: { le_gusta: ['Carruseles'], evita: [], basado_en: 6, resultados: { medidos: 0 } } });
  await expect(page.locator('h2', { hasText: 'Lo que aprendimos' })).toBeVisible();
  await expect(page.locator('#resFunciono')).toHaveCount(0);
});

test('Mi cuenta · consumo: «A este ritmo te alcanzan hasta el…» con «Mejorar plan»', async ({ page }) => {
  await page.addInitScript(() => { sessionStorage.setItem('cw-cuenta-token', 'a'.repeat(32)); });
  await page.route('**/functions/v1/cuenta-cliente', async (r) => { const b = r.request().postDataJSON() || {};
    await r.fulfill({ json: b.accion === 'inicio' ? { cuenta: { nombre: 'Bataka', etapa: 'activa', slug: 'bataka' }, usuario: { nombre: 'Prueba', rol: 'admin' }, plan: { nombre: 'Esencial', plan: 'esencial', limites: {} }, conexiones: [], panel: { token: 'b'.repeat(32) }, consumo: CORTO, resumen: {} } : {} }); });
  await page.route('**/functions/v1/panel-cliente', (r) => r.fulfill({ json: {} }));
  await page.route('**/functions/v1/agente-*', (r) => r.fulfill({ json: {} }));
  await page.goto('/cuenta/?lang=es#inicio');
  const p = page.locator('[data-ritmo]').first();
  await expect(p).toContainText('A este ritmo te alcanzan hasta el');
  await expect(p.locator('[data-planes]')).toHaveText('Mejorar plan');
});

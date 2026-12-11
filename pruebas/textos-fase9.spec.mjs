// Fase 9 (5-dic-2026) · Textos e íconos. Los emojis que quedaban como ícono (canales, tarjetas de Inicio, botones de Mercado,
// Conexiones de Mi cuenta, el alta) pasan a íconos propios en SVG: un emoji se dibuja distinto en cada teléfono. «Tus datos»
// queda completo en inglés (el diálogo de borrado había quedado en español) y habla del equipo, no de una persona. En el
// panel, la letra de los botones principales se elige por contraste con el color de la cuenta. Respuestas simuladas.
import { test, expect } from '@playwright/test';
import { montar, medir } from './recorrido-datos.mjs';

const T = 'b'.repeat(32);
// Un texto con tildes, eñes o signos de apertura a la vista, fuera de lo que escribió la cuenta, es español sin traducir.
const ESPANOL = /[áéíóúñ¿¡]/;

test('Sin emojis como ícono: Studio, Mi cuenta y el panel usan íconos propios', async ({ page, isMobile }) => {
  test.setTimeout(120_000);
  await montar(page, { sesion: true });
  const pantallas = [['/panel/?lang=es#/inicio', '.cifras'], ['/panel/?lang=es#/mercado', '.mk-gi'], ['/panel/?lang=es#/semana', '#semGuardar'], ['/panel/?lang=es#/marca', '#app[data-v="marca"] h1'], ['/panel/?lang=es#/canales', '#app[data-v="canales"] .fila-c'], ['/panel/?lang=es#/estado', '#app[data-v="estado"] .tbl'],
    ['/cuenta/?lang=es#conexiones', '.canal'], ['/cuenta/?lang=es#archivos', '.arch'], ['/cuenta/?lang=es#ia', 'section[data-v="ia"] h2'], [`/escucha/#t=${T}`, '#famBox .fam']];
  for (const [u, listo] of pantallas) {
    await page.goto('about:blank'); await page.goto(u); await page.locator(listo).first().waitFor(); await page.waitForTimeout(500);
    expect((await page.evaluate(medir, !!isMobile)).emojis, `emojis como ícono en ${u}`).toEqual([]);
  }
});

test('Los canales se reconocen por su ícono en Studio y en Mi cuenta', async ({ page }) => {
  await montar(page);
  await page.goto('/panel/?lang=es#/canales');
  const filas = page.locator('#app[data-v="canales"] .tarjeta .fila-c');
  await expect(filas.first()).toBeVisible();
  expect(await filas.locator('.ic svg.pz-i').count()).toBe(await filas.count());       // cada canal, con su ícono
  await page.goto('about:blank'); await page.goto('/cuenta/?lang=es#conexiones');
  const canales = page.locator('section[data-v="conexiones"] .canal');
  await expect(canales.first()).toBeVisible();
  expect(await canales.locator('.ic svg.i').count()).toBe(await canales.count());
  // El ícono se dibuja de verdad (el dibujo existe en la página).
  expect(await page.evaluate(() => [...document.querySelectorAll('.canal .ic use')].every((u) => document.querySelector(u.getAttribute('href'))))).toBe(true);
});

test('Tus datos en inglés: el diálogo de borrado, sus avisos y la descarga quedan traducidos', async ({ page }) => {
  await montar(page, { cambios: { cuenta: { datos_borrar: (b) => (b.paso === 'confirmar' ? { __status: 400, json: { error: 'El nombre no coincide o pasó el tiempo. Vuelve a empezar.' } } : undefined) } } });
  await page.route('https://ejemplo.test/datos.json', (r) => r.fulfill({ body: '{}', contentType: 'application/json', headers: { 'content-disposition': 'attachment; filename="datos.json"' } }));
  await page.goto('/cuenta/?lang=en#ajustes');
  await expect(page.locator('#datosTarjeta h2')).toHaveText('Your data');
  await page.locator('#datosBajar').click();
  await expect(page.locator('#datosAviso')).toHaveText('Done: 120 records. The link is valid for 1 hour.');
  await page.locator('#datosBorrar').click();
  const d = page.locator('#dlg');
  await expect(d).toContainText('This cannot be undone.');
  await expect(d).toContainText('the team reviews it with you first');
  await expect(d).toContainText('To confirm, type the name of your account:');
  await expect(d.locator('label b')).toHaveText('Café Prueba');                          // el nombre de la cuenta no se traduce
  expect((await d.innerText()).replace('Café Prueba', ''), 'nada en español en el diálogo').not.toMatch(ESPANOL);
  await page.locator('#datosEscrito').fill('Otra');
  await page.locator('#datosConfirmar').click();
  await expect(page.locator('#datosAvisoDlg')).toHaveText('The name does not match or the time ran out. Please start again.');   // también lo que responde el servidor
});

test('Tus datos en español: se habla del equipo, no de una persona', async ({ page }) => {
  await montar(page);
  await page.goto('/cuenta/?lang=es#ajustes');
  await page.locator('#datosBorrar').click();
  await expect(page.locator('#dlg')).toContainText('el equipo lo revisa contigo antes');
  await expect(page.locator('#dlg')).not.toContainText('Matías');
});

test('Quién atiende en inglés: lo que hereda un tipo de caso también se traduce', async ({ page }) => {
  // (MC1 · 10-dic) Diseño nuevo: la tarjeta de «Queja grave» sin persona propia muestra a quien recibe «Otras quejas».
  await montar(page);
  await page.goto('/cuenta/?lang=en#escalar');
  await expect(page.locator('#qaCab')).toBeVisible();
  const t = page.locator('#qaCab [data-qa-tipo="queja_grave"]');
  await expect(t).toContainText('Serious complaint');
  await expect(t).toContainText('Luis Mora');
  await expect(t).toContainText('Same as other complaints');
  await expect(page.locator('#qaCab')).not.toContainText(/Como otras quejas|Queja grave|Nadie/);
});

test('Panel de escucha: la letra de los botones principales contrasta con el color de la cuenta', async ({ page }) => {
  await montar(page);
  await page.goto(`/escucha/#t=${T}`);
  await page.waitForSelector('#famBox .fam');
  const r = await page.locator('.btn-lima').first().evaluate((b) => {
    const lum = (c) => { const [r, g, bl] = c.match(/[\d.]+/g).map(Number).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * bl; };
    const s = getComputedStyle(b), a = lum(s.color), f = lum(s.backgroundColor);
    return (Math.max(a, f) + 0.05) / (Math.min(a, f) + 0.05);
  });
  expect(r, 'contraste del botón principal').toBeGreaterThanOrEqual(4.5);
});

test('El alta: los pasos y los canales llevan íconos propios, sin emojis, también en inglés', async ({ page }) => {
  await page.route('**/functions/v1/alta-cliente', (r) => r.fulfill({ json: (r.request().postDataJSON() || {}).accion === 'abrir' ? { empresa: { nombre: 'Café Prueba', vertical: 'restaurante' }, pasos: {}, datos: {}, estado_alta: 'en_curso', videos: {}, pide_ruc: true, legales: {} } : { ok: true } }));
  await page.route('**/functions/v1/cuenta-cliente', (r) => r.fulfill({ json: (r.request().postDataJSON() || {}).accion === 'conexiones' ? { conexiones: [] } : { asistente: {}, web: {} } }));
  await page.route('**/functions/v1/agente-*', (r) => r.fulfill({ json: {} }));
  await page.goto(`/alta/?lang=en#a=${'a'.repeat(64)}`);
  const lista = page.locator('section[data-paso="inicio"] .lista-meta li');
  await expect(lista).toHaveCount(3);
  await expect(lista.locator('svg.i')).toHaveCount(3);
  await expect(lista.first()).toContainText('Your website address');
  await expect(page.locator('section[data-paso="inicio"] h2')).toHaveText(/^Hi,\s*Café Prueba$/);
  const texto = await page.locator('section[data-paso="inicio"]').innerText();
  expect(texto).not.toMatch(/\p{Extended_Pictographic}/u);
  expect(texto.replace('Café Prueba', ''), 'nada en español en la bienvenida').not.toMatch(ESPANOL);
});

// Pestaña Contenido de «Mi cuenta» (2-dic-2026): se vuelve a pedir cada 20 s. Si nada cambió (aparte de las firmas temporales
// de las imágenes), la lista y el teléfono no se vuelven a armar; así no parpadean. Respuestas simuladas.
import { test, expect } from '@playwright/test';

const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');

test('Contenido: la vuelta automática no recarga las imágenes ni vuelve a armar la lista', async ({ page }) => {
  let firma = 0;
  const post = () => ({ id: 7, lote: '2026-11-30', formato: 'Post', titulo: 'Lanzamiento', origen: 'tanda', clase: 'post', estado: 'por_revisar', programar_en: '2026-12-04T18:00:00Z',
    slides: [`https://jlyrymgbykhpktabvlkl.supabase.co/storage/v1/object/sign/cli-medios/bataka/x.jpg?token=t${++firma}`], texto: 'Nuevo sabor.', por_que: 'Prueba.' });
  await page.route('**/functions/v1/**', (r) => r.fulfill({ json: {} }));
  await page.route('**/functions/v1/panel-cliente', (r) => { const b = r.request().postDataJSON() || {};
    return r.fulfill({ json: b.accion === 'datos' ? { mensajes: [], casos: [], opiniones: [], sorteo: [], interesados: [], generado: new Date().toISOString(), cuenta: { nombre: 'Prueba', asistente: 'Taka', config: {} } } : b.accion === 'posts' ? { posts: [post()], redes_conectadas: true } : {} }); });
  await page.route('**/storage/v1/object/sign/**', (r) => r.fulfill({ body: PNG, contentType: 'image/png' }));
  // (Fase 4) La vista «Lista y teléfono»: el teléfono solo se ve ahí (en el tablero queda escondido).
  await page.addInitScript(() => { try { localStorage.setItem('cw-contenido-vista', JSON.stringify({ modo: 'lista' })); } catch (e) { /* sin almacenamiento */ } });
  await page.goto(`/escucha/#t=${'b'.repeat(32)}&contenido`);
  await page.evaluate(() => irA('contenido'));
  await page.evaluate(() => cargarPosts(true));
  const img = '#tel img[src*="/object/sign/"]';
  await page.waitForFunction((s) => { const i = document.querySelector(s); return !!i && i.complete && i.naturalWidth > 0; }, img);
  await page.evaluate((s) => { document.querySelector(s)._vieja = true; document.querySelector('#csLista').firstElementChild._vieja = true; }, img);
  await page.evaluate(() => cargarPosts(true));   // la vuelta de cada 20 s: llega la misma pieza con otra firma
  expect(await page.evaluate((s) => document.querySelector(s)._vieja === true && document.querySelector('#csLista').firstElementChild._vieja === true, img)).toBe(true);
});

// 9-dic-2026 · N18: un enlace en mantenimiento (su SHA-256 en assets/mantenimiento.json) muestra solo
// «Estamos haciendo mantenimiento para mejorar su experiencia» en Studio, el panel de escucha y Mi cuenta, sin llamar
// a ninguna función ni mostrar nada de la cuenta. Cualquier otro enlace (y quien entra con su correo) sigue igual.
// La lista se simula: un token de prueba cuyo hash va en una lista de prueba. No se usa ninguna clave real.
// Con N18_CAPTURAS=<carpeta> guarda una captura de la pantalla en cada tamaño.
import { test, expect } from '@playwright/test';
import { createHash } from 'node:crypto';
import { montar } from './recorrido-datos.mjs';

const MANT = 'd'.repeat(32);                 // token de prueba «en mantenimiento»
const OTRO = 'b'.repeat(32);                 // otro enlace cualquiera
const sha = (t) => createHash('sha256').update(t, 'utf8').digest('hex');
const TITULO = 'Estamos haciendo mantenimiento para mejorar su experiencia';

async function lista(page, hashes = [sha(MANT)]) {
  const pedidas = { n: 0 };
  await page.route('**/assets/mantenimiento.json*', (r) => { pedidas.n++; return r.fulfill({ json: { hashes: typeof hashes === 'function' ? hashes(pedidas.n) : hashes } }); });
  return pedidas;
}
// Todo lo que la página pide al servidor de la cuenta (funciones, base, sesión).
function servidor(page) {
  const v = [];
  page.on('request', (q) => { if (/\.supabase\.co\//.test(q.url())) v.push(q.url()); });
  return v;
}
async function verMantenimiento(page, api) {
  const m = page.locator('#cwMant');
  await expect(m).toBeVisible();
  await expect(m.getByRole('heading', { level: 1 })).toHaveText(TITULO);
  await expect(m).toContainText('Volveremos pronto.');
  await expect(m).toContainText('Digital Whisper');
  await expect(m.locator('a, button, img, input')).toHaveCount(0);   // sin enlaces, botones ni logo de la cuenta
  await page.waitForTimeout(1200);
  expect(api, 'ninguna llamada al servidor de la cuenta').toEqual([]);
  // Solo se ve la pantalla de mantenimiento: nada de la cuenta (ni su nombre) a la vista.
  const visible = await page.evaluate(() => [...document.body.children].filter((e) => e.id !== 'cwMant' && e.getClientRects().length && getComputedStyle(e).display !== 'none').map((e) => e.id || e.tagName));
  expect(visible).toEqual([]);
  await expect(page.getByText('Café Prueba')).toHaveCount(0);
  expect(await page.title()).toBe('Mantenimiento · Digital Whisper');
  const ancho = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]);
  expect(ancho[0]).toBeLessThanOrEqual(ancho[1]);
  const caja = await m.getByRole('heading', { level: 1 }).boundingBox();
  expect(caja.x).toBeGreaterThanOrEqual(0);
  expect(caja.x + caja.width).toBeLessThanOrEqual(ancho[1]);
}

test('Mi cuenta con el enlace en mantenimiento (#t=): solo el mantenimiento, sin llamar a la API', async ({ page }, info) => {
  await montar(page);
  await page.addInitScript(() => { try { sessionStorage.removeItem('cw-cuenta-token'); } catch (e) { /* sin almacenamiento */ } });
  await lista(page); const api = servidor(page);
  await page.goto(`/cuenta/?lang=es#t=${MANT}`);
  await verMantenimiento(page, api);
  if (process.env.N18_CAPTURAS) await page.screenshot({ path: `${process.env.N18_CAPTURAS}/mantenimiento-${info.project.name === 'cel' ? '390' : '1366'}.png` });
});

test('Studio con el enlace en mantenimiento (guardado en la pestaña): solo el mantenimiento', async ({ page }) => {
  await montar(page);
  await page.addInitScript((t) => { try { sessionStorage.setItem('cw-cuenta-token', t); } catch (e) { /* sin almacenamiento */ } }, MANT);
  await lista(page); const api = servidor(page);
  await page.goto('/panel/?lang=es#/inicio');
  await verMantenimiento(page, api);
});

test('Panel de escucha con el enlace en mantenimiento (#t= y al recargar): solo el mantenimiento', async ({ page }) => {
  await montar(page);
  await lista(page); const api = servidor(page);
  await page.goto(`/escucha/#t=${MANT}`);
  await verMantenimiento(page, api);
  await page.goto('/escucha/');                 // sin la clave en la dirección: la que guardó la pestaña
  await verMantenimiento(page, api);
});

test('Otro enlace abre normal en Mi cuenta, Studio y el panel de escucha', async ({ page }) => {
  const pedidos = [];
  await montar(page, { pedidos });
  const l = await lista(page);
  await page.goto(`/cuenta/?lang=es#inicio`);   // montar deja otro enlace en la pestaña
  await expect(page.locator('#tabs')).toBeVisible();
  await expect(page.locator('#cwMant')).toHaveCount(0);
  expect(pedidos).toContain('cuenta:inicio');
  await page.goto('/panel/?lang=es#/inicio');
  await expect(page.locator('#cwMant')).toHaveCount(0);
  await expect.poll(() => pedidos.filter((p) => p === 'cuenta:inicio').length).toBeGreaterThan(1);
  await page.goto(`/escucha/#t=${OTRO}`);
  await expect(page.locator('#famBox .fam').first()).toBeVisible();
  await expect(page.locator('#cwMant')).toHaveCount(0);
  expect(l.n).toBeGreaterThan(0);              // se comparó con la lista y no estaba
});

test('Quien entra sin enlace no pide la lista ni espera nada', async ({ page }) => {
  await page.addInitScript(() => { try { sessionStorage.clear(); } catch (e) { /* sin almacenamiento */ } });
  const l = await lista(page);
  await page.goto('/cuenta/?lang=es');
  await expect(page.locator('#vEntrar')).toBeVisible();
  await expect(page.locator('#cwMant')).toHaveCount(0);
  expect(l.n).toBe(0);
});

test('Si la API responde que el enlace no vale y está en la lista, sale el mantenimiento y no el error', async ({ page }) => {
  // La página abrió cuando el enlace aún no estaba en la lista; luego se agrega y el servidor lo rechaza.
  await montar(page, { cambios: { cuenta: { inicio: { __status: 404, json: { error: 'Enlace no válido o vencido' } } } } });
  await page.addInitScript(() => { try { sessionStorage.removeItem('cw-cuenta-token'); } catch (e) { /* sin almacenamiento */ } });
  await lista(page, (n) => (n === 1 ? [] : [sha(MANT)]));
  await page.goto(`/cuenta/?lang=es#t=${MANT}`);
  await expect(page.locator('#cwMant')).toBeVisible();
  await expect(page.locator('#cwMant h1')).toHaveText(TITULO);
  await expect(page.locator('#vEntrar')).toBeHidden();
});

test('Si la API rechaza un enlace que no está en la lista, sigue el aviso de siempre', async ({ page }) => {
  await montar(page, { cambios: { cuenta: { inicio: { __status: 404, json: { error: 'Enlace no válido o vencido' } } } } });
  await page.addInitScript(() => { try { sessionStorage.removeItem('cw-cuenta-token'); } catch (e) { /* sin almacenamiento */ } });
  await lista(page);
  await page.goto(`/cuenta/?lang=es#t=${OTRO}`);
  await expect(page.locator('#vEntrar')).toBeVisible();
  await expect(page.locator('#cwMant')).toHaveCount(0);
});

test('Panel de escucha ya abierto («En vivo»): cuando la API rechaza el enlace de la lista, el refresco muestra el mantenimiento', async ({ page }) => {
  await montar(page);
  await lista(page, (n) => (n === 1 ? [] : [sha(MANT)]));   // al abrir aún no estaba en la lista
  await page.goto(`/escucha/#t=${MANT}`);
  await expect(page.locator('#famBox .fam').first()).toBeVisible();
  await expect(page.locator('#cwMant')).toHaveCount(0);
  // Se revoca el enlace: desde ahora todas las funciones responden que no vale.
  await page.route('**/functions/v1/*-cliente', (r) => r.fulfill({ status: 404, json: { error: 'Enlace no válido' } }));
  await expect(page.locator('#cwMant')).toBeVisible({ timeout: 15000 });
  await expect(page.locator('#cwMant h1')).toHaveText(TITULO);
  await expect(page.getByText('Café Prueba')).toHaveCount(0);
  await page.reload();                                       // y al recargar, de una vez
  await expect(page.locator('#cwMant')).toBeVisible();
});

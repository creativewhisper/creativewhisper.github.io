// Fase 11B · 10 · Biblioteca de industria en la oficina: el formulario manda «curar» a la función biblioteca. Todo simulado: no se llama a ninguna función real.
import { test, expect } from '@playwright/test';

const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const jwt = `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub: 'u-prueba', role: 'authenticated', aud: 'authenticated', email: 'admin@ejemplo.invalid', aal: 'aal1', session_id: 's1', exp: Math.floor(Date.now() / 1000) + 3600 })}.c2lnbmF0dXJh`;
const usuario = { id: 'u-prueba', aud: 'authenticated', role: 'authenticated', email: 'admin@ejemplo.invalid', factors: [], app_metadata: {}, user_metadata: {}, created_at: '2026-01-01T00:00:00Z' };
const sesion = { access_token: jwt, refresh_token: 'r', token_type: 'bearer', expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600, user: usuario };
const PNG = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';

async function preparar(page) {
  const llamadas = [];
  await page.addInitScript(([k, s]) => { try { localStorage.setItem(k, s); } catch (e) { /* nada */ } }, ['cw-oficina-movil', JSON.stringify(sesion)]);
  await page.route('**/auth/v1/user', (r) => r.fulfill({ json: usuario }));
  await page.route('**/auth/v1/token?grant_type=refresh_token', (r) => r.fulfill({ json: sesion }));
  await page.route('**/rest/v1/rpc/es_admin', (r) => r.fulfill({ json: true }));
  await page.route('**/functions/v1/biblioteca', (r) => {
    const cuerpo = JSON.parse(r.request().postData() || '{}'); llamadas.push(cuerpo);
    r.fulfill({ json: { ok: true, id: 1, ficha: { industria: cuerpo.industria, formato: 'foto', gancho: 'Pregunta directa', escena: 'Lata sobre hielo', tema: 'Refresco', cta: 'ninguno', emocion: 'antojo', puntos: 120 } } });
  });
  await page.route('**/functions/v1/!(biblioteca)', (r) => r.fulfill({ json: {} }));
  await page.route(/\/rest\/v1\/(?!rpc\/)/, (r) => r.fulfill({ json: [] }));
  return llamadas;
}

test('oficina · Biblioteca: pide captura o texto, y manda «curar» con la industria', async ({ page }) => {
  const llamadas = await preparar(page);
  await page.goto('/oficina/');
  await expect(page.locator('#vApp')).toBeVisible();
  await page.locator('nav button[data-tab="bib"]').click();
  await expect(page.locator('#bibForm')).toBeVisible();
  await page.locator('#bibEnviar').click();
  await expect(page.locator('#bibRes')).toContainText('Sube una captura o pega el texto');
  expect(llamadas.length).toBe(0);
  await page.locator('#bibInd').selectOption('ropa_deportiva');
  await page.locator('#bibImg').setInputFiles({ name: 'pieza.png', mimeType: 'image/png', buffer: Buffer.from(PNG, 'base64') });
  await page.locator('#bibNota').fill('2 M de vistas');
  await page.locator('#bibEnviar').click();
  await expect(page.locator('#bibRes')).toContainText('Guardada (ropa_deportiva)');
  expect(llamadas.length).toBe(1);
  expect(llamadas[0].accion).toBe('curar');
  expect(llamadas[0].industria).toBe('ropa_deportiva');
  expect(llamadas[0].captura).toMatch(/^data:image\/png;base64,/);
  expect(llamadas[0].nota).toBe('2 M de vistas');
  await expect(page.locator('#bibCont')).toContainText('1');
});

test('oficina · Biblioteca: si la función responde con error, lo dice y no cuenta', async ({ page }) => {
  await preparar(page);
  await page.route('**/functions/v1/biblioteca', (r) => r.fulfill({ status: 429, json: { error: 'Hoy ya se cargaron 60 piezas. Sigue mañana.' } }));
  await page.goto('/oficina/');
  await page.locator('nav button[data-tab="bib"]').click();
  await page.locator('#bibTxt').fill('Texto de una pieza');
  await page.locator('#bibEnviar').click();
  await expect(page.locator('#bibRes')).toContainText('No se guardó: Hoy ya se cargaron 60 piezas');
  await expect(page.locator('#bibCont')).toHaveText('');
});

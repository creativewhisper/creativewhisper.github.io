// 10-dic · D1 (demo Álvarez Barba; vale para toda cuenta de usted): en el panel de escucha, lo que responde app-cliente al aprobar o
// resolver un caso, y los avisos del piloto automático, salen de usted. Una cuenta de tú sigue igual. Respuestas simuladas.
import { test, expect } from '@playwright/test';
import { servidor, datosDemo, CUENTA } from './sentimiento-datos.mjs';

const T = 'd'.repeat(32);
async function abrir(page, trato, app) {
  const d = datosDemo(); d.cuenta = { ...CUENTA, trato, modo_demo: true };
  const s = servidor({ datos: d });
  await page.route('**/functions/v1/**', s.responder);
  // app-cliente con las respuestas de la prueba (la última ruta registrada gana).
  await page.route('**/functions/v1/app-cliente', async (route) => {
    const b = JSON.parse(route.request().postData() || '{}');
    const r = app(b); if (r) return route.fulfill(r);
    return route.fallback();
  });
  await page.goto(`/escucha/#t=${T}`);
  await page.waitForSelector('#vPanel:not(.oculto)');
}
const toasts = (page) => page.locator('#toasts');

test('Panel de usted: los errores de app-cliente al aprobar y resolver, y el piloto, de usted', async ({ page }) => {
  await abrir(page, 'usted', (b) => b.accion === 'aprobar' ? { status: 409, json: { error: 'Ese caso ya está resuelto.' } } : b.accion === 'caso' ? { status: 500, json: { error: 'TypeError: x is undefined' } } : null);
  const id = await page.evaluate(() => [...S.casos.values()].find((c) => c.estado !== 'resuelto')?.id);
  expect(id).toBeTruthy();
  await page.evaluate((i) => aprobarCaso(i), id);
  await expect(toasts(page)).toContainText('Ese caso ya está resuelto.');
  await page.evaluate((i) => cambiarEstado(i, 'resuelto'), id);
  await expect(toasts(page)).toContainText('Inténtelo otra vez');
  await expect(toasts(page)).not.toContainText('Inténtalo');
  await page.evaluate(() => toastTxt('Retomaste el control'));
  await expect(toasts(page)).toContainText('Retomó el control');  await page.evaluate(() => irA('aprende'));
  await expect(page.locator('#vPanel')).not.toContainText('recomendándote');
});

test('Panel de tú: sigue igual', async ({ page }) => {
  await abrir(page, 'tu', (b) => b.accion === 'caso' ? { status: 500, json: { error: 'TypeError: x is undefined' } } : null);
  const id = await page.evaluate(() => [...S.casos.values()].find((c) => c.estado !== 'resuelto')?.id);
  await page.evaluate((i) => cambiarEstado(i, 'resuelto'), id);
  await expect(toasts(page)).toContainText('Inténtalo otra vez');
  await page.evaluate(() => toastTxt('Retomaste el control'));
  await expect(toasts(page)).toContainText('Retomaste el control');
});

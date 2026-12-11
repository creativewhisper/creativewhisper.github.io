// CAL1 · capturas del calendario (solo con CAPTURAS=carpeta; MOMENTO=antes|despues). No es una prueba: no corre en el CI.
import { test } from '@playwright/test';
import { studio, contenido } from './calendario-cal1-datos.mjs';
const C = process.env.CAPTURAS, M = process.env.MOMENTO || 'despues';
test.skip(!C, 'solo capturas');
const foto = (page, n, info) => page.screenshot({ path: `${C}/${M}-${n}-${info.project.name === 'pc' ? 1366 : 390}.png`, fullPage: true });
const cal = async (page) => { await page.locator('[data-pzvista="calendario"]').first().click(); await page.waitForTimeout(500); };
test('captura · Studio → Aprobar → Calendario', async ({ page }, info) => {
  await studio(page); await cal(page); await foto(page, 'studio-calendario', info);
  if (M === 'antes') return;
  await page.locator('[data-pzcalir="-1"]').click(); await page.waitForTimeout(300); await foto(page, 'studio-mes-pasado', info);
  await page.locator('[data-pzcalhoy]').click(); await page.locator('[data-pzcalir="1"]').click(); await page.waitForTimeout(300); await foto(page, 'studio-mes-siguiente', info);
  await page.locator('[data-pzcalhoy]').click(); await page.locator('[data-pzcalvista="semana"]').click(); await page.waitForTimeout(300); await foto(page, 'studio-semana', info);
  await page.locator('[data-pzcalvista="dia"]').click(); await page.locator('[data-pzcalir="1"]').click(); await page.locator('[data-pzcalir="1"]').click(); await page.waitForTimeout(300); await foto(page, 'studio-dia', info);
});
test('captura · Studio en inglés y una sola marca', async ({ page }, info) => {
  test.skip(M === 'antes');
  await studio(page, { idioma: 'en', marcas: false }); await cal(page); await foto(page, 'studio-ingles-una-marca', info);
});
test('captura · Mi cuenta → Contenido → Calendario', async ({ page }, info) => {
  await contenido(page); await cal(page); await foto(page, 'contenido-calendario', info);
  if (M === 'antes') return;
  await page.locator('[data-pzcalir="-1"]').click(); await page.waitForTimeout(300); await foto(page, 'contenido-mes-pasado', info);
});

// 9-dic · N12 (prueba final de la demo de Álvarez Barba; vale para toda cuenta en modo demo): en Studio → Mercado, «Ideas del día»
// sale de las publicaciones propias de la cuenta. Una cuenta de demostración no tiene Instagram propio conectado (sus canales
// dicen «Demostración»), así que no se le pide «conecta tu Instagram»: la sección no se pinta. Una cuenta real sin Instagram
// sigue viendo el aviso para conectarlo. Respuestas simuladas (recorrido-datos.mjs): no se guarda ni se envía nada.
import { test, expect } from '@playwright/test';
import { montar, inicio } from './recorrido-datos.mjs';

const SIN_CONEXION = { activo: true, dia: '2026-12-09', ideas: [], motivo: 'sin_conexion' };
const cuentaDe = (extra) => { const i = inicio(); return { ...i, cuenta: { ...i.cuenta, ...extra } }; };

test('Mercado · una cuenta de demostración no ve «Ideas del día» vacía pidiendo conectar Instagram', async ({ page }) => {
  await montar(page, { cambios: { cuenta: { inicio: cuentaDe({ modo_demo: true, trato: 'usted' }) }, mercado: { ideas: SIN_CONEXION } } });
  await page.goto('/panel/?lang=es#/mercado');
  await expect(page.locator('#app[data-v="mercado"] h1')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Lo que funciona' })).toBeVisible();          // la pantalla terminó de pintarse (M2: la cuadrícula)
  await expect(page.locator('#mkIdeasT')).toHaveCount(0);
  await expect(page.locator('#app')).not.toContainText(/Conect[ae] (tu|su) Instagram en «Canales»/);
});

test('Mercado · una cuenta real sin Instagram sigue viendo el aviso para conectarlo', async ({ page }) => {
  await montar(page, { cambios: { mercado: { ideas: SIN_CONEXION } } });
  await page.goto('/panel/?lang=es#/mercado');
  await expect(page.locator('#mkIdeasT')).toBeVisible();
  await expect(page.locator('#app')).toContainText('Conecta tu Instagram en «Canales»');
});

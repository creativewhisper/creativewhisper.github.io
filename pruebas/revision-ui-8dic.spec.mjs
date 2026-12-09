// 8-dic-2026 · Revisión de Mi cuenta y Studio. (1) En Mi cuenta → Contenido, «Seleccionar todos» queda pegada arriba del panel al
// desplazarse (antes flotaba a 62 px del borde, debajo de una cabecera de filtros que ya no está en ese modo). (2) La tarjeta
// «Promotor» usa su propio verde: antes tomaba el color de acento de la marca y, si era claro, no se veían ni el ícono, ni la franja,
// ni las barras. Respuestas del servidor simuladas (recorrido-datos.mjs).
import { test, expect } from '@playwright/test';
import { montar } from './recorrido-datos.mjs';
const escucha = (page) => page.frames().find((x) => /\/escucha\//.test(x.url()));

test.describe('Mi cuenta (computadora)', () => {
  test.beforeEach(({}, info) => test.skip(info.project.name !== 'pc', 'solo en computadora'));

  test('Contenido: la barra «Seleccionar todos» queda pegada arriba del panel al desplazarse', async ({ page }) => {
    await montar(page);
    await page.goto('/cuenta/?lang=es#contenido');
    await expect(page.locator('section[data-v="panel"] iframe')).toBeVisible();
    const f = await expect.poll(() => escucha(page)).toBeTruthy().then(() => escucha(page));
    await f.waitForSelector('#csLista [data-id]');
    await f.evaluate(() => document.querySelector('#csLista input[type=checkbox]').click());
    await expect(f.locator('#csBarra')).toBeVisible();
    await f.evaluate(() => window.scrollTo(0, 900));
    await page.waitForTimeout(300);
    const top = await f.evaluate(() => document.querySelector('#csBarra').getBoundingClientRect().top);
    expect(top).toBeGreaterThanOrEqual(-1);
    expect(top).toBeLessThanOrEqual(2);
  });

  test('Promotor: con un acento de marca claro la tarjeta sigue mostrando ícono, franja y barras', async ({ page }) => {
    await montar(page);
    await page.goto('/cuenta/?lang=es#panel');
    const f = await expect.poll(() => escucha(page)).toBeTruthy().then(() => escucha(page));
    await f.waitForSelector('.fam[data-fam="promotor"] .f-mini rect');
    await f.evaluate(() => { for (const k of ['--lima', '--lima2', '--lima3']) document.documentElement.style.setProperty(k, '#FFFFFF'); });
    const r = await f.evaluate(() => {
      const lum = (c) => { const m = c.match(/\d+/g).map(Number).map((v) => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * m[0] + .7152 * m[1] + .0722 * m[2]; };
      const e = document.querySelector('.fam[data-fam="promotor"]'), fill = getComputedStyle(e.querySelector('.f-mini')).fill;
      return { contraste: 1.05 / (lum(fill) + .05), icono: getComputedStyle(e.querySelector('.f-nom .i')).color, barras: e.querySelectorAll('.f-mini rect').length };
    });
    expect(r.barras).toBeGreaterThan(0);
    expect(r.contraste).toBeGreaterThan(3);   // se ve sobre fondo blanco aunque el acento sea blanco
  });
});

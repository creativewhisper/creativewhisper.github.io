// 8-dic-2026 · Un solo desplazamiento por pantalla (pedido de Matías, N7): en Mi cuenta, Studio y el panel de escucha la página
// es lo único que se desplaza. Ninguna lista, tabla, tarjeta ni el panel de adentro de Mi cuenta tiene su propia barra vertical.
// Lo que flota encima mientras está abierto (una ventana, la hoja de un caso, el chat del asistente, la campana) sí puede
// desplazarse: la página de atrás queda quieta. Respuestas del servidor simuladas (recorrido-datos.mjs).
import { test, expect } from '@playwright/test';
import { montar } from './recorrido-datos.mjs';

const T = 'b'.repeat(32);
const PANTALLAS = [
  ...['inicio', 'panel', 'contenido', 'conexiones', 'archivos', 'plan', 'ajustes', 'escalar'].map((h) => ({ n: `Mi cuenta · ${h}`, u: `/cuenta/?lang=es#${h}`, marco: h === 'panel' || h === 'contenido' })),
  ...['inicio', 'aprobar', 'crear', 'mercado', 'ads', 'semana', 'marca', 'canales', 'estado'].map((h) => ({ n: `Studio · ${h}`, u: `/panel/?lang=es#/${h}` })),
  ...['resumen', 'casos', 'conv', 'aprende', 'contenido'].map((t) => ({ n: `Panel de escucha · ${t}`, u: `/escucha/#t=${T}`, tab: t })),
];

// Lo que tiene su propia barra vertical, fuera de lo que flota abierto.
const propias = () => {
  const flota = 'dialog[open], .velo, .modal-velo, .guia, .ae-p, .cp-p, .pop, #tip';
  const out = [];
  for (const e of document.querySelectorAll('body *')) {
    if (e.closest(flota)) continue;
    const cs = getComputedStyle(e);
    if (!/(auto|scroll|overlay)/.test(cs.overflowY) || e.scrollHeight <= e.clientHeight + 4 || e.clientHeight < 20) continue;
    if (e.checkVisibility && !e.checkVisibility({ checkVisibilityCSS: true })) continue;
    out.push(`${e.tagName.toLowerCase()}${e.id ? '#' + e.id : ''}.${String(e.className).trim().split(/\s+/).slice(0, 2).join('.')} (${e.clientHeight}/${e.scrollHeight} px)`);
  }
  return out;
};

for (const P of PANTALLAS) {
  test(`Un solo desplazamiento · ${P.n}`, async ({ page }) => {
    await montar(page);
    await page.goto(P.u);
    if (P.tab) { await page.waitForSelector('#famBox .fam'); if (P.tab !== 'resumen') await page.locator(`#tabs [data-tab="${P.tab}"]`).click(); }
    await page.waitForLoadState('networkidle').catch(() => {});
    await page.waitForTimeout(1200);
    const fuera = await page.evaluate(propias);
    expect(fuera, 'contenedores con barra propia').toEqual([]);
    if (P.marco) {
      await expect(page.locator('section[data-v="panel"] iframe.alto-auto')).toBeVisible();
      const f = page.frames().find((x) => /\/escucha\//.test(x.url()));
      await page.waitForTimeout(600);
      const dentro = await f.evaluate(propias);
      expect(dentro, 'contenedores con barra propia dentro del panel').toEqual([]);
      const sobra = await f.evaluate(() => document.scrollingElement.scrollHeight - document.scrollingElement.clientHeight);
      expect(sobra, 'el panel de adentro no se desplaza: crece con la página').toBeLessThanOrEqual(2);
    }
  });
}

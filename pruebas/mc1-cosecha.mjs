// MC1 · herramienta: junta los textos del panel de escucha que todavía no tienen inglés (CWIdioma.faltan), recorriendo sus pestañas
// dentro de Mi cuenta en inglés. Datos simulados.  node mc1-cosecha.mjs BASE SALIDA.json
import { chromium } from '@playwright/test';
import { writeFileSync } from 'node:fs';
import { cuentaAB, cuentaTu } from './mi-cuenta-mc1-datos.mjs';
const [BASE = 'http://127.0.0.1:4192', OUT = 'cosecha.json'] = process.argv.slice(2);
const b = await chromium.launch(); const todo = new Map();
for (const [w, cel] of [[1366, false], [390, true]]) for (const [nombre, montar] of [['tu', cuentaTu], ['ab', cuentaAB]]) for (const v of ['panel', 'contenido']) {
  const ctx = await b.newContext({ viewport: { width: w, height: 844 }, isMobile: cel, hasTouch: cel }); const page = await ctx.newPage();
  await montar(page, {}); await page.goto(`${BASE}/cuenta/?lang=en#${v}`); await page.waitForTimeout(4000);
  const f = page.frames().find((x) => /escucha/.test(x.url())); if (!f) { console.log('sin marco', nombre, v); await ctx.close(); continue; }
  const juntar = async (donde) => { const l = await f.evaluate(() => { const vis = document.body.innerText; return [...(window.CWIdioma?.faltan || [])].filter((x) => vis.includes(x)); }).catch(() => []); for (const x of l) if (!todo.has(x)) todo.set(x, `${nombre}/${v}/${donde}/${w}`); };
  await juntar('inicio');
  for (const t of ['resumen', 'casos', 'atender', 'conv', 'aprende', 'contenido']) { try { await f.locator(`#tabs [data-tab="${t}"]`).click({ timeout: 3000 }); await page.waitForTimeout(1800); await juntar(t);
    const abrir = { casos: '#kanban .tarjeta', conv: '#lista .conv, .conv', contenido: '[data-pz]' }[t]; if (abrir) { await f.locator(abrir).first().click({ timeout: 2000 }).catch(() => {}); await page.waitForTimeout(1500); await juntar(t + '-abierto'); await page.keyboard.press('Escape'); await page.waitForTimeout(500); }
  } catch (e) { /* pestaña que no está */ } }
  await ctx.close();
}
await b.close();
writeFileSync(OUT, JSON.stringify(Object.fromEntries(todo), null, 1));
console.log(todo.size, 'textos');

// MC1 · capturas de Mi cuenta (Conexiones, Quién atiende, Conexiones de IA y Plan y consumo) a 1366 y 390, con la cuenta «ab»
// (Empresas, de usted, 5 marcas) y la cuenta «tu» (Esencial, de tú). Datos simulados: nada sale a ningún servidor.
// Uso: node mc1-capturas.mjs BASE CARPETA [prefijo]     (BASE: un servidor local que sirve el repo, p. ej. http://127.0.0.1:4192)
import { chromium } from '@playwright/test';
import { cuentaAB, cuentaTu } from './mi-cuenta-mc1-datos.mjs';
const [BASE = 'http://127.0.0.1:4192', OUT = 'mc1-capturas', PRE = ''] = process.argv.slice(2);
const b = await chromium.launch();
for (const [w, h, cel] of [[1366, 800, false], [390, 844, true]]) {
  for (const [nombre, montar] of [['ab', cuentaAB], ['tu', cuentaTu]]) {
    for (const v of ['conexiones', 'escalar', 'ia', 'plan']) {
      for (const lang of v === 'plan' || v === 'escalar' ? ['es', 'en'] : ['es']) {
        const ctx = await b.newContext({ viewport: { width: w, height: h }, isMobile: cel, hasTouch: cel, deviceScaleFactor: cel ? 2 : 1 });
        const page = await ctx.newPage();
        await montar(page, {});
        await page.goto(`${BASE}/cuenta/?lang=${lang}#${v}`);
        await page.waitForTimeout(2500);
        await page.evaluate(() => document.querySelector('.ae-p:not([hidden]) [aria-label="Cerrar"], .ae-p:not([hidden]) .ae-x')?.click());
        await page.waitForTimeout(300);
        await page.screenshot({ path: `${OUT}/${PRE}${nombre}-${v}-${lang}-${w}.png`, fullPage: true });
        await ctx.close();
      }
    }
  }
}
await b.close();

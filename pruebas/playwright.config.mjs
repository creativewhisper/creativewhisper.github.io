// Pruebas de creativewhisper.net. Sin BASE se sirve esta copia del repo en local (lo que va a publicarse);
// con BASE=https://creativewhisper.net se prueba lo que está publicado.
import { defineConfig } from '@playwright/test';
const BASE = process.env.BASE || 'http://127.0.0.1:4173';
// (F · 11-dic) El panel de escucha entra con «Más detalle» plegado y recuerda en el navegador los bloques que cada persona deja
// abiertos («escucha-plegados»). Las pruebas de siempre revisan lo que hay dentro de cada bloque (las familias, las cifras, las
// ideas…): corren como alguien que ya los abrió todos. La entrada con todo plegado la prueba escucha-esencial.spec.mjs, que
// empieza sin nada guardado.
export const PLEGADOS = ['sentir', 'marcas', 'dicen', 'ventas', 'contenido', 'cifras', 'piloto', 'lectura'];
const ABIERTO = { cookies: [], origins: [{ origin: new URL(BASE).origin, localStorage: [{ name: 'escucha-plegados', value: JSON.stringify(PLEGADOS) }] }] };
export default defineConfig({
  testDir: '.',
  outputDir: 'resultados',
  timeout: 60_000,
  retries: process.env.CI ? 1 : 0,
  workers: 4,
  reporter: [['list'], ['html', { outputFolder: 'informe', open: 'never' }]],
  use: { baseURL: BASE, screenshot: 'only-on-failure', trace: 'retain-on-failure', storageState: ABIERTO },
  webServer: process.env.BASE ? undefined : { command: 'python3 -m http.server 4173 --bind 127.0.0.1 --directory ..', url: 'http://127.0.0.1:4173/robots.txt', reuseExistingServer: true },
  projects: [
    { name: 'pc', use: { browserName: 'chromium', viewport: { width: 1366, height: 800 } } },
    { name: 'cel', use: { browserName: 'chromium', viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } },
  ],
});

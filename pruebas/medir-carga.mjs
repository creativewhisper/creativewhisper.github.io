// Medición de carga (4-dic-2026): cuánto pesa y cuánto tarda cada pantalla del cliente, en computadora y en celular.
// Uso: node medir-carga.mjs [BASE]   (por defecto, lo publicado). No entra a ninguna cuenta: mide la pantalla de entrada
// real y, con una sesión simulada (respuestas vacías al instante), cuántos viajes al servidor hace cada pantalla al abrir.
import { chromium } from '@playwright/test';
const BASE = process.argv[2] || 'https://creativewhisper.net';
const PAG = ['/panel/', '/cuenta/', '/escucha/'];
const DISP = { pc: { viewport: { width: 1366, height: 800 } }, cel: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } };
const med = (a) => a.sort((x, y) => x - y)[Math.floor(a.length / 2)];
const b = await chromium.launch(); const out = [];
for (const [d, conf] of Object.entries(DISP)) for (const p of PAG) for (const sesion of [false, true]) {
  const dcl = [], fcp = [], load = []; let pedidos = 0, kb = 0, fn = [], js = 0;
  for (let i = 0; i < 3; i++) {
    const ctx = await b.newContext(conf), page = await ctx.newPage(); let n = 0, bytes = 0, jsb = 0; const f = [];
    if (sesion) { await page.addInitScript(() => { sessionStorage.setItem('cw-cuenta-token', 'a'.repeat(32)); });
      await page.route('**/functions/v1/**', async (r) => { const j = r.request().postDataJSON?.() || {}; f.push(r.request().url().split('/').pop() + ':' + (j.accion || ''));
        await r.fulfill({ json: j.accion === 'inicio' ? { cuenta: { nombre: 'Prueba', etapa: 'activa' }, usuario: { nombre: 'Prueba', rol: 'admin' }, plan: { nombre: 'Empresas' }, conexiones: [], panel: { token: 'b'.repeat(32) } } : j.accion === 'arranque' ? { terminado: true, paso: 6, pasos: [] } : j.accion === 'panel_token' ? { token: 'b'.repeat(32) } : {} }); });
      await page.route('**/rest/v1/**', (r) => { f.push('rest'); r.fulfill({ json: [] }); }); await page.route('**/auth/v1/**', (r) => { f.push('auth'); r.fulfill({ json: {} }); }); }
    page.on('response', async (r) => { n++; try { const h = await r.allHeaders(); const l = Number(h['content-length'] || 0) || (await r.body().catch(() => Buffer.alloc(0))).length; bytes += l; if (/\.js(\?|$)/.test(r.url())) jsb += l; } catch {} });
    await page.goto(BASE + p + '?lang=es', { waitUntil: 'load' }); await page.waitForTimeout(2500);
    const t = await page.evaluate(() => { const nv = performance.getEntriesByType('navigation')[0], pt = performance.getEntriesByName('first-contentful-paint')[0]; return { dcl: nv.domContentLoadedEventEnd, load: nv.loadEventEnd, fcp: pt ? pt.startTime : null }; });
    dcl.push(t.dcl); load.push(t.load); if (t.fcp) fcp.push(t.fcp); pedidos = n; kb = Math.round(bytes / 1024); js = Math.round(jsb / 1024); fn = f; await ctx.close();
  }
  out.push({ pantalla: p, equipo: d, sesion: sesion ? 'simulada' : 'sin entrar', primer_pintado_ms: Math.round(med(fcp)), dom_listo_ms: Math.round(med(dcl)), carga_ms: Math.round(med(load)), pedidos, kb, js_kb: js, viajes_al_servidor: fn.length, cuales: [...new Set(fn)].join(' ') });
}
await b.close(); console.log(JSON.stringify(out, null, 1));

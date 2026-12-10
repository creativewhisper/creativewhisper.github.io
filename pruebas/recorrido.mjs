// Recorrido de cliente nuevo (Fase 9 · 5-dic-2026): abre cada pantalla del cliente con una cuenta simulada, en computadora
// (1366 px) y en celular (390 px), guarda una captura y anota lo que un cliente notaría: más de un título principal, textos
// técnicos o en otro idioma, botones chicos para el dedo, imágenes sin descripción, emojis usados como íconos, desbordes y
// errores de la página. No entra a ninguna cuenta real, no envía nada y no usa claves.
// Uso: node recorrido.mjs [BASE] [carpeta-de-capturas] [filtro]      (BASE por defecto: http://127.0.0.1:4173)
import { chromium } from '@playwright/test';
import fs from 'node:fs';
import { montar, medir } from './recorrido-datos.mjs';
import { AXE } from './util.mjs';

const BASE = process.argv[2] || 'http://127.0.0.1:4173', DIR = process.argv[3] || 'resultados/recorrido', FILTRO = process.argv[4] || '';
const DISP = { pc: { viewport: { width: 1366, height: 800 } }, cel: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } };
const T = 'b'.repeat(32);
fs.mkdirSync(DIR, { recursive: true });

// Cada pantalla: nombre, dirección, lo que hay que esperar y, si hace falta, algo que tocar antes de mirar.
const studio = (h) => `/panel/?lang=es#/${h}`, cuenta = (h) => `/cuenta/?lang=es#${h}`;
const PANTALLAS = [
  { n: 'studio-inicio', u: studio('inicio'), esperar: '#app[data-v="inicio"] .cifras' },
  { n: 'studio-aprobar', u: studio('aprobar'), esperar: '.pz-t' },
  { n: 'studio-aprobar-pieza', u: studio('aprobar'), esperar: '.pz-t', hacer: async (p) => { await p.locator('[data-pz="801"]').first().click(); await p.waitForSelector('dialog#pzModal[open]'); } },
  { n: 'studio-aprobar-calendario', u: studio('aprobar'), esperar: '.pz-t', hacer: async (p) => { await p.locator('[data-pzvista="calendario"]').click(); await p.waitForTimeout(400); } },
  { n: 'studio-crear', u: studio('crear'), esperar: '#crDesc' },
  { n: 'studio-mercado', u: studio('mercado'), esperar: '.mk-gi' },
  { n: 'studio-semana', u: studio('semana'), esperar: '#app[data-v="semana"] h1' },
  { n: 'studio-marca', u: studio('marca'), esperar: '#app[data-v="marca"] h1' },
  { n: 'studio-canales', u: studio('canales'), esperar: '#app[data-v="canales"] h1' },
  { n: 'studio-flujo', u: studio('flujo'), esperar: '#flTexto' },
  { n: 'studio-estado', u: studio('estado'), esperar: '#app[data-v="estado"] h1' },
  { n: 'studio-campana', u: studio('inicio'), esperar: '#campanaHost .cp-b', hacer: async (p) => { await p.locator('#campanaHost .cp-b').click(); await p.waitForSelector('#campanaHost .cp-p'); } },
  { n: 'studio-asistente', u: studio('inicio'), esperar: '#aeAbrir', hacer: async (p) => { await p.locator('#navAyuda:visible, .ae-b:visible').first().click(); await p.waitForTimeout(500); } },
  { n: 'studio-mas', u: studio('canales'), esperar: '#app[data-v="canales"] h1', soloCel: true, hacer: async (p) => { await p.locator('#navMas').click(); await p.waitForSelector('#navHoja[open]'); } },
  { n: 'studio-arranque-1', u: studio('arranque/1'), esperar: '#aWeb', opciones: { nuevo: true } },
  { n: 'studio-arranque-2', u: studio('arranque/2'), esperar: '.opc', opciones: { nuevo: true } },
  { n: 'studio-sin-entrar', u: studio('inicio'), esperar: '#app h1', sinSesion: true },
  { n: 'cuenta-inicio', u: cuenta('inicio'), esperar: 'section[data-v="inicio"] h1' },
  { n: 'cuenta-conversaciones', u: cuenta('panel'), esperar: 'section[data-v="panel"] iframe', marco: '#vPanel:not(.oculto)' },
  { n: 'cuenta-contenido', u: cuenta('contenido'), esperar: '#piezas', marco: '#vPanel:not(.oculto)' },
  { n: 'cuenta-conexiones', u: cuenta('conexiones'), esperar: 'section[data-v="conexiones"] .canal' },
  { n: 'cuenta-archivos', u: cuenta('archivos'), esperar: 'section[data-v="archivos"] .ca-f' },
  { n: 'cuenta-plan', u: cuenta('plan'), esperar: '#planes' },
  { n: 'cuenta-ajustes', u: cuenta('ajustes'), esperar: '#datosTarjeta' },
  { n: 'cuenta-ajustes-borrar-datos', u: cuenta('ajustes'), esperar: '#datosBorrar', hacer: async (p) => { await p.locator('#datosBorrar').click(); await p.waitForSelector('#datosEscrito'); } },
  { n: 'cuenta-quien-atiende', u: cuenta('escalar'), esperar: '#qaCab' },
  { n: 'cuenta-ia', u: cuenta('ia'), esperar: 'section[data-v="ia"] h2', opciones: { sesion: true } },
  { n: 'cuenta-campana', u: cuenta('inicio'), esperar: '#campanaHost .cp-b', hacer: async (p) => { await p.locator('#campanaHost .cp-b').click(); await p.waitForSelector('#campanaHost .cp-p'); } },
  { n: 'cuenta-sin-entrar', u: '/cuenta/?lang=es', esperar: '#vEntrar:not([hidden])', sinSesion: true },
  { n: 'escucha-resumen', u: `/escucha/#t=${T}`, esperar: '#esencial .es-sentir' },
  { n: 'escucha-resumen-detalle', u: `/escucha/#t=${T}`, esperar: '#esencial .es-sentir', hacer: async (p) => { await p.locator('#esTodo').click(); await p.waitForSelector('#famBox .fam'); } },   // (F · 11-dic) «Más detalle», todo abierto
  { n: 'escucha-casos', u: `/escucha/#t=${T}`, esperar: '#esencial .es-sentir', hacer: async (p) => { await p.locator('#tabs [data-tab="casos"]').click(); await p.waitForSelector('#kanban'); } },
  { n: 'escucha-caso-abierto', u: `/escucha/#t=${T}`, esperar: '#esencial .es-sentir', hacer: async (p) => { await p.locator('#tabs [data-tab="casos"]').click(); await p.locator('#kanban [data-caso], #kanban .caso, #kanban article').first().click(); await p.waitForTimeout(700); } },
  { n: 'escucha-conversaciones', u: `/escucha/#t=${T}`, esperar: '#esencial .es-sentir', hacer: async (p) => { await p.locator('#tabs [data-tab="conv"]').click(); await p.waitForTimeout(400); } },
  { n: 'escucha-aprende', u: `/escucha/#t=${T}`, esperar: '#esencial .es-sentir', hacer: async (p) => { await p.locator('#tabs [data-tab="aprende"]').click(); await p.waitForTimeout(900); } },
  { n: 'escucha-contenido', u: `/escucha/#t=${T}`, esperar: '#esencial .es-sentir', hacer: async (p) => { await p.locator('#tabs [data-tab="contenido"]').click(); await p.waitForTimeout(900); } },
  { n: 'escucha-familia', u: `/escucha/#t=${T}`, esperar: '#esencial .es-sentir', hacer: async (p) => { await p.locator('#esencial .es-ley [data-fam="interes"]').click(); await p.waitForSelector('#hoja'); } },
  { n: 'escucha-campana', u: `/escucha/#t=${T}`, esperar: '#campanaHost .cp-b', hacer: async (p) => { await p.locator('#campanaHost .cp-b').click(); await p.waitForSelector('#campanaHost .cp-p'); } },
  { n: 'escucha-enlace-malo', u: '/escucha/', esperar: '#vError:not(.oculto)', sinSesion: true },
  { n: 'alta-sin-enlace', u: '/alta/?lang=es', esperar: 'body', sinSesion: true },
];

const b = await chromium.launch(), out = [];
for (const [d, conf] of Object.entries(DISP)) for (const P of PANTALLAS) {
  if ((FILTRO && !new RegExp(FILTRO).test(`${P.n}-${d}`)) || (P.soloCel && d !== 'cel')) continue;
  const ctx = await b.newContext({ ...conf, locale: 'es-EC', timezoneId: 'America/Guayaquil' }), page = await ctx.newPage(), errores = [], dialogos = [];
  page.on('console', (m) => { if (m.type() === 'error' && !/favicon|ERR_FAILED|net::|Failed to load resource/.test(m.text())) errores.push('consola: ' + m.text().slice(0, 160)); });
  page.on('pageerror', (e) => errores.push('página: ' + String(e).slice(0, 160)));
  page.on('dialog', (x) => { dialogos.push(`${x.type()}: ${x.message().slice(0, 80)}`); x.dismiss().catch(() => {}); });
  let fila = { n: P.n, d };
  try {
    const pedidos = [];
    if (P.sinSesion) { await page.route('**/functions/v1/**', (r) => r.fulfill({ status: 404, json: { error: 'Ese enlace no es válido.' } })); await page.route('**/auth/v1/**', (r) => r.fulfill({ json: {} })); }
    else await montar(page, { pedidos, ...(P.opciones || {}) });
    await page.goto(BASE + P.u, { waitUntil: 'load' });
    await page.waitForSelector(P.esperar, { timeout: 12000 });
    const marco = P.marco ? page.frames().find((f) => /\/escucha\//.test(f.url())) : null;
    if (marco) await marco.waitForSelector(P.marco, { timeout: 12000 });
    await page.waitForTimeout(900);
    if (P.hacer) await P.hacer(page);
    await page.waitForTimeout(500);
    const m = await page.evaluate(medir, d === 'cel'), dentro = marco ? await marco.evaluate(medir, d === 'cel') : null;
    // Accesibilidad con axe (contraste, nombres, etiquetas, un título principal): solo lo grave o serio.
    await page.evaluate(AXE);
    const ax = await page.evaluate(async () => { const r = await window.axe.run(document, { resultTypes: ['violations'], runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'best-practice'] } }); return r.violations.filter((v) => ['critical', 'serious'].includes(v.impact) || ['page-has-heading-one', 'heading-order'].includes(v.id)).map((v) => `${v.id} (${v.nodes.length}): ${v.nodes.slice(0, 2).map((n) => n.target.join(' ').slice(0, 70)).join(' | ')}`); }).catch((e) => ['axe no corrió: ' + String(e).slice(0, 80)]);
    await page.screenshot({ path: `${DIR}/${P.n}-${d}.png`, fullPage: !/campana|asistente|pieza|familia|caso-abierto|borrar-datos|studio-mas/.test(P.n) });
    fila = { ...fila, h1: [...m.h1, ...(dentro ? dentro.h1.map((x) => '[panel] ' + x) : [])], chicos: [...m.chicos, ...(dentro ? dentro.chicos.map((x) => '[panel] ' + x) : [])], sinNombre: [...m.sinNombre, ...(dentro?.sinNombre || [])], sinAlt: [...m.sinAlt, ...(dentro?.sinAlt || [])],
      sinDiferir: m.sinDiferir + (dentro?.sinDiferir || 0), emojis: [...new Set([...m.emojis, ...(dentro?.emojis || [])])], tecnico: [...m.tecnico, ...(dentro?.tecnico || [])], usted: [...m.usted, ...(dentro?.usted || [])], desborde: Math.max(m.desborde, dentro?.desborde || 0), alto: m.alto, titulo: m.titulo, axe: ax, dialogos, errores, viajes: pedidos.length };
  } catch (e) { fila.fallo = String(e).slice(0, 220); fila.errores = errores; await page.screenshot({ path: `${DIR}/${P.n}-${d}-FALLO.png` }).catch(() => {}); }
  out.push(fila); await ctx.close();
  console.error(`${fila.fallo ? '✗' : '·'} ${P.n}-${d}${fila.fallo ? ' ' + fila.fallo : ''}`);
}
await b.close();
fs.writeFileSync(`${DIR}/recorrido.json`, JSON.stringify(out, null, 1));
// Resumen a la vista.
const suma = (k) => out.reduce((a, f) => a + ((f[k] || []).length || 0), 0);
console.log(JSON.stringify({ pantallas: out.length, fallaron: out.filter((f) => f.fallo).map((f) => `${f.n}-${f.d}`), con_mas_de_un_h1: out.filter((f) => (f.h1 || []).length > 1).map((f) => `${f.n}-${f.d} (${f.h1.length})`), sin_h1: out.filter((f) => f.h1 && !f.h1.length).map((f) => `${f.n}-${f.d}`),
  botones_chicos: suma('chicos'), sin_nombre: suma('sinNombre'), sin_alt: suma('sinAlt'), con_emojis: out.filter((f) => (f.emojis || []).length).map((f) => `${f.n}-${f.d}: ${f.emojis.join(' ')}`), texto_tecnico: out.filter((f) => (f.tecnico || []).length).map((f) => `${f.n}-${f.d}: ${f.tecnico[0]}`),
  usted: out.filter((f) => (f.usted || []).length).map((f) => `${f.n}-${f.d}: ${f.usted[0]}`), desborde: out.filter((f) => f.desborde > 0).map((f) => `${f.n}-${f.d} (${f.desborde}px)`), ventanas_del_navegador: out.filter((f) => (f.dialogos || []).length).map((f) => `${f.n}-${f.d}`), errores: out.filter((f) => (f.errores || []).length).map((f) => `${f.n}-${f.d}: ${f.errores[0]}`), axe: out.filter((f) => (f.axe || []).length).map((f) => `${f.n}-${f.d}: ${f.axe.join(' ; ')}`) }, null, 1));

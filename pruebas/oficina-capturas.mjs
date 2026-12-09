// Oficina CW · capturas de la versión de computadora y del celular, con datos simulados (oficina-datos.mjs).
// Uso:  node oficina-capturas.mjs [BASE] [carpeta] [escritorio|celular|todo]
//   escritorio → 1366 × 768 y 1920 × 1080 (cada sección y el detalle de una cuenta)
//   celular    → 390 × 844, cada pestaña; además guarda el HTML de cada pantalla (para comparar antes y después)
// No entra a ninguna cuenta real: todas las respuestas del servidor se simulan y nada sale a la red de Supabase.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { chromium } from '@playwright/test';
import { montar } from './oficina-datos.mjs';

const BASE = process.argv[2] || 'http://127.0.0.1:4173';
const OUT = process.argv[3] || 'resultados/oficina-capturas';
const QUE = process.argv[4] || 'todo';
fs.mkdirSync(OUT, { recursive: true });
const notas = [];
const nav = await chromium.launch({ args: ['--lang=es-419'] });   // fechas y botones del navegador en español, como los verá Matías

async function abrir(vp, movil) {
  const ctx = await nav.newContext({ viewport: vp, deviceScaleFactor: movil ? 2 : 1, isMobile: !!movil, hasTouch: !!movil, locale: 'es-EC', timezoneId: 'America/Guayaquil' });
  const page = await ctx.newPage();
  const errores = [];
  page.on('pageerror', (e) => errores.push(String(e).slice(0, 300)));
  page.on('console', (m) => { if (m.type() === 'error') errores.push('consola: ' + m.text().slice(0, 300)); });
  page.on('dialog', (d) => d.dismiss());   // toda confirmación se cancela: nada «se hace» durante las capturas
  const llamadas = await montar(page);
  await page.goto(BASE + '/oficina/');
  await page.locator('#vApp').waitFor({ state: 'visible' });
  await page.evaluate(() => document.fonts.ready);
  return { ctx, page, errores, llamadas };
}
const quieto = (page, ms = 450) => page.waitForTimeout(ms);
const tab = async (page, t) => { await page.locator(`nav button[data-tab="${t}"]`).click(); await quieto(page, 700); };
async function foto(page, nombre) {
  await page.evaluate(() => document.querySelectorAll('.toast').forEach((x) => x.remove()));
  await page.screenshot({ path: path.join(OUT, nombre + '.png') });
  return nombre;
}
// Medidas que deben cumplirse en cualquier pantalla: sin scroll de lado y, en computadora, una sola barra por zona.
async function medir(page, nombre, zonasTambien = true) {
  const m = await page.evaluate(() => {
    const desborda = document.documentElement.scrollWidth > window.innerWidth + 1;
    const zonas = [...document.querySelectorAll('#cuerpo, #escLista, nav')].filter((z) => z.offsetParent !== null);
    const anidadas = [];
    for (const z of zonas) for (const x of z.querySelectorAll('*')) {
      const s = getComputedStyle(x);
      if ((s.overflowY === 'auto' || s.overflowY === 'scroll') && x.scrollHeight > x.clientHeight + 1 && x.offsetParent !== null && !['TEXTAREA', 'SELECT'].includes(x.tagName)) anidadas.push((x.id ? '#' + x.id : '.' + String(x.className).split(' ')[0]) + ' dentro de ' + (z.id ? '#' + z.id : z.tagName));
    }
    const deLado = zonas.filter((z) => z.scrollWidth > z.clientWidth + 1).map((z) => (z.id ? '#' + z.id : z.tagName));
    return { desborda, anidadas, deLado };
  });
  if (m.desborda) notas.push(`${nombre}: la página se desborda de lado`);
  if (zonasTambien && m.deLado.length) notas.push(`${nombre}: se corta o se desborda de lado → ${m.deLado.join(', ')}`);
  if (zonasTambien && m.anidadas.length) notas.push(`${nombre}: caja con barra propia dentro de otra → ${[...new Set(m.anidadas)].join(', ')}`);
}

// La entrada es la misma de siempre (correo, contraseña y, si está activo, el código del segundo factor): solo se ve centrada.
async function entrada(vp, nombre, movil) {
  const ctx = await nav.newContext({ viewport: vp, deviceScaleFactor: movil ? 2 : 1, isMobile: !!movil, hasTouch: !!movil, locale: 'es-EC', timezoneId: 'America/Guayaquil' });
  const page = await ctx.newPage(); await montar(page, { sesion: false });
  await page.goto(BASE + '/oficina/'); await page.locator('#vLogin').waitFor({ state: 'visible' }); await page.evaluate(() => document.fonts.ready);
  await foto(page, nombre); await ctx.close();
}

async function escritorio(ancho, alto) {
  const { ctx, page, errores, llamadas } = await abrir({ width: ancho, height: alto }, false);
  const n = (s) => `pc-${ancho}-${s}`;
  const activo = await page.evaluate(() => document.documentElement.classList.contains('esc'));
  if (!activo) notas.push(`${ancho}: la versión de computadora NO se activó`);
  await quieto(page, 600); await medir(page, n('01-para-ti')); await foto(page, n('01-para-ti'));
  await tab(page, 'wa'); await medir(page, n('02-whatsapp')); await foto(page, n('02-whatsapp'));
  await tab(page, 'cli'); await quieto(page, 500); await medir(page, n('03-clientes-tabla')); await foto(page, n('03-clientes-tabla'));
  if (activo) {
    await page.locator('#escLista tr[data-esc-cuenta="e-autos"]').click(); await quieto(page, 600); await medir(page, n('04-clientes-detalle')); await foto(page, n('04-clientes-detalle'));
    await page.locator('[data-esc-tab="enlaces"]').click(); await quieto(page, 800); await medir(page, n('05-clientes-enlaces')); await foto(page, n('05-clientes-enlaces'));
    // «Revocar» pide confirmación: aquí se cancela y se comprueba que NO se llamó a la función.
    const antes = llamadas.filter((x) => x.accion === 'enlace_revocar').length;
    let pregunta = '';
    page.once('dialog', (d) => { pregunta = d.message(); });
    await page.locator('#cuerpo [data-esc-revocar]').first().click(); await quieto(page, 300);
    if (!/Revocar el enlace de/.test(pregunta)) notas.push(`${ancho}: «Revocar» no pidió confirmación`);
    if (llamadas.filter((x) => x.accion === 'enlace_revocar').length !== antes) notas.push(`${ancho}: «Revocar» llamó a la función aunque se canceló`);
    await page.locator('[data-esc-tab="plan"]').click(); await quieto(page, 800); await medir(page, n('06-clientes-plan-pagos')); await foto(page, n('06-clientes-plan-pagos'));
    await page.locator('[data-esc-tab="salud"]').click(); await quieto(page, 800); await medir(page, n('07-clientes-salud-uso')); await foto(page, n('07-clientes-salud-uso'));
    await page.locator('[data-esc-tab="resumen"]').click();
    await page.locator('#escFiltroEtapa').selectOption('prueba'); await quieto(page, 300); await foto(page, n('08-clientes-filtro-etapa'));
    await page.locator('#escFiltroEtapa').selectOption('');
    await page.locator('[data-esc-cerrar]').click(); await quieto(page, 200);
    await page.locator('#escFiltroAlertas').selectOption('alerta'); await quieto(page, 300); await foto(page, n('08b-clientes-filtro-alertas'));
    await page.locator('#escFiltroAlertas').selectOption('');
    await page.locator('#escBuscar').fill('clin'); await quieto(page, 300);
    if (await page.locator('#escLista tbody tr[data-esc-cuenta]').count() !== 1) notas.push(`${ancho}: el buscador no filtró la tabla`);
    await page.locator('#escBuscar').fill(''); await quieto(page, 200);
    await page.locator('[data-esc-nuevo]').click(); await quieto(page, 600); await medir(page, n('12-clientes-nuevo')); await foto(page, n('12-clientes-nuevo'));
    await page.locator('[data-esc-sub="producto"]').click(); await quieto(page, 900); await medir(page, n('13-clientes-el-producto')); await foto(page, n('13-clientes-el-producto'));
    await page.locator('[data-esc-sub="ia"]').click(); await quieto(page, 900); await medir(page, n('14-clientes-conexiones-ia')); await foto(page, n('14-clientes-conexiones-ia'));
    await page.locator('[data-esc-sub="salud"]').click(); await quieto(page, 900); await medir(page, n('15-clientes-salud-servicio')); await foto(page, n('15-clientes-salud-servicio'));
    await page.locator('[data-esc-sub="cuentas"]').click(); await quieto(page, 600);
    if (ancho === 1366) {
      // Ningún enlace con clave en la página: ni en el texto ni en los atributos.
      const conClave = await page.evaluate(() => /#t=|[?&]t=|token=|ALERTAS/.test(document.documentElement.outerHTML));
      if (conClave) notas.push('1366: hay un enlace con clave en el HTML de la página');
      const generan = llamadas.filter((x) => ['acceso', 'enlace_crear', 'enlace', 'nuevo'].includes(x.accion)).length;
      if (generan) notas.push(`1366: se generó un enlace sin que nadie lo tocara (${generan})`);
    }
  }
  await tab(page, 'chat'); await medir(page, n('09-chat')); await foto(page, n('09-chat'));
  await tab(page, 'bib'); await medir(page, n('10-biblioteca')); await foto(page, n('10-biblioteca'));
  await tab(page, 'salud'); await quieto(page, 500); await medir(page, n('11-salud')); await foto(page, n('11-salud'));
  if (errores.length) notas.push(`${ancho}: errores → ${[...new Set(errores)].join(' | ')}`);
  await ctx.close();
}

async function celular() {
  const { ctx, page, errores } = await abrir({ width: 390, height: 844 }, true);
  const html = {};
  const guarda = async (nombre) => {
    await medir(page, 'cel-' + nombre, false); await foto(page, 'cel-390-' + nombre);
    html[nombre] = await page.evaluate(() => [...document.body.children].filter((x) => x.tagName !== 'SCRIPT').map((x) => x.outerHTML).join('\n').replace(/\s+/g, ' '));   // todo lo que se ve; el código no
  };
  if (await page.evaluate(() => document.documentElement.classList.contains('esc'))) notas.push('390: la versión de computadora se activó en el celular');
  await quieto(page, 600); await guarda('01-para-ti');
  await tab(page, 'wa'); await guarda('02-whatsapp');
  await page.locator('#cuerpo button[data-tel]').first().click(); await quieto(page, 700); await guarda('03-whatsapp-chat');
  await page.locator('#cuerpo [data-volver]').click(); await quieto(page, 500);
  await tab(page, 'chat'); await guarda('04-chat');
  await tab(page, 'cli'); await quieto(page, 600); await guarda('05-clientes');
  await page.locator('#cuerpo .card.cli').first().scrollIntoViewIfNeeded(); await quieto(page, 200); await guarda('06-clientes-cuenta');
  await page.locator('#cuerpo .card.cli details[data-plan] > summary').first().click(); await quieto(page, 700); await guarda('07-clientes-plan');
  await page.locator('#cuerpo .card.cli details[data-salud] > summary').first().click(); await quieto(page, 900);
  await page.locator('#cuerpo .card.cli details[data-salud]').first().scrollIntoViewIfNeeded(); await guarda('08-clientes-salud');
  await tab(page, 'bib'); await guarda('09-biblioteca');
  await tab(page, 'salud'); await quieto(page, 500); await guarda('10-salud');
  fs.writeFileSync(path.join(OUT, 'cel-390-html.json'), JSON.stringify(html));
  const huellas = Object.fromEntries(Object.entries(html).map(([k, v]) => [k, crypto.createHash('sha256').update(v).digest('hex').slice(0, 16)]));
  fs.writeFileSync(path.join(OUT, 'cel-390-huellas.json'), JSON.stringify(huellas, null, 1));
  if (errores.length) notas.push(`390: errores → ${[...new Set(errores)].join(' | ')}`);
  await ctx.close();
}

if (QUE === 'escritorio' || QUE === 'todo') { await entrada({ width: 1366, height: 768 }, 'pc-1366-00-entrar'); await escritorio(1366, 768); await escritorio(1920, 1080); }
if (QUE === 'celular' || QUE === 'todo') { await entrada({ width: 390, height: 844 }, 'cel-390-00-entrar', true); await celular(); }
await nav.close();
fs.writeFileSync(path.join(OUT, 'notas.txt'), notas.join('\n') + '\n');
console.log(notas.length ? 'NOTAS:\n' + notas.join('\n') : 'Sin notas: nada se desborda, una barra por zona y sin errores.');

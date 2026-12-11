// Oficina CW · F2 · medición: las tareas de todos los días, con los toques de ANTES (la Oficina sin F2) y de DESPUÉS
// («Hoy», «Ir a…» y el asistente), en la computadora (1366) y en el celular (390), y si el asistente las guía o las hace bien.
// Uso:  node oficina-f2-medir.mjs <BASE_ANTES> <BASE_DESPUES> [carpeta]
// Un toque = un clic, una tecla de atajo, una lista o un campo que se escribe (cada campo cuenta 1), o aceptar una confirmación.
// Cada tarea corre de verdad sobre la página con datos simulados (oficina-datos.mjs) y solo cuenta si llega a su resultado.
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from '@playwright/test';
import { montar } from './oficina-datos.mjs';

const [ANTES, DESPUES] = [process.argv[2] || 'http://127.0.0.1:4297', process.argv[3] || 'http://127.0.0.1:4296'];
const OUT = process.argv[4] || 'resultados/oficina-f2-medicion';
fs.mkdirSync(OUT, { recursive: true });
const PAGOS = [{ id: 5, cuenta: 'Café Uno', plan: 'Esencial', total: 67.85, subtotal: 59, iva: 8.85, referencia: 'DW-0005', creado: '2026-12-09T15:00:00Z', comprobante: 'https://creativewhisper.net/assets/favicon-cw.png', subido: '2026-12-09T16:00:00Z' }];
const NOVEDAD = { id: 9, tipo: 'grande', alcance: 'todas', empresa_id: null, estado: 'borrador', titulo: { tu: 'Lo nuevo de esta semana', ud: 'Lo nuevo de esta semana' }, puntos: [{ tu: 'Uno', ud: 'Uno' }, { tu: 'Dos', ud: 'Dos' }], linea: {}, boton: {}, destino: 'inicio', creado: '2026-12-09T15:00:00Z' };
const NAV = (t) => `c nav button[data-tab="${t}"]`, FILA = (id) => `c #escLista tr[data-esc-cuenta="${id}"]`, TAB = (t) => `c #cuerpo [data-esc-tab="${t}"]`;
const PAL = (q) => ['k Control+k', `w #f2Paleta input|${q}`, 'k Enter'], LUPA = (q) => ['c #f2Ir', `w #f2Paleta input|${q}`, 'k Enter'];
const hizo = (accion, x = {}) => (ll) => ll.some((l) => l.accion === accion && Object.entries(x).every(([k, v]) => l[k] === v));
const rpc = (n) => (ll) => ll.some((l) => l.rpc === n);
const dice = (t) => async (page) => (await page.locator('#f2AsisP .f2-m').innerText()).includes(t);
const ve = (sel) => async (page) => page.locator(sel).first().isVisible();
const PAGO = (id) => [`w [data-plan-de="${id}"] [data-pc="hasta"]|2027-01-09`, `w [data-plan-de="${id}"] [data-pc="total"]|171.35`, `w [data-plan-de="${id}"] [data-pc="iva"]|22.35`, `c [data-pc-accion="pago"][data-id="${id}"]`];

// antes / despues: { pc: [...pasos], cel: [...pasos] } · ok: (llamadas) => bool o async (page) => bool · asis: { frase, mas: [...pasos], ok }
const T = [
  { t: 'Ver todo lo que pide decisión hoy (tarjetas, chats, pagos por revisar y alertas)',
    antes: { pc: [NAV('wa'), NAV('cli'), 'c [data-esc-sub="producto"]', 'c [data-esc-sub="salud"]'], cel: [NAV('wa'), NAV('cli'), 'c details[data-producto] > summary'] }, okAntes: ve('#saludCard'),
    despues: { pc: [], cel: [] }, ok: ve('#f2Hoy [data-f2-blq="cli"]'), como: 'Hoy', asis: { frase: '¿Qué tengo hoy?', ok: dice('Te necesitan (5 · 2 para hoy)') } },
  { t: 'Llegar a «Crear enlace» del panel de una cuenta, para una persona',
    antes: { pc: [NAV('cli'), FILA('e-autos'), TAB('enlaces')], cel: [NAV('cli'), 'c details[data-salud="e-autos"] > summary'] },
    despues: { pc: PAL('crear enlace autos'), cel: LUPA('crear enlace autos') }, ok: ve('[data-salud-accion="enlace"][data-id="e-autos"]'), como: 'Ir a…',
    asis: { frase: '¿Dónde creo el enlace de Autos del Valle para la jefa de ventas?', ok: async (page, ll) => (await page.locator('[data-salud-accion="enlace"][data-id="e-autos"].ofi-aqui').isVisible()) && (await page.locator('[data-enlace-persona="e-autos"]').inputValue()) === 'Jefa de ventas' && !hizo('enlace_crear')(ll) } },
  { t: 'Ver quién tiene enlace en una cuenta y cuándo lo usó',
    antes: { pc: [NAV('cli'), FILA('e-autos'), TAB('enlaces')], cel: [NAV('cli'), 'c details[data-salud="e-autos"] > summary'] },
    despues: { pc: PAL('enlaces autos'), cel: LUPA('enlaces autos') }, ok: ve('[data-enlace-persona="e-autos"]'), como: 'Ir a…', asis: { frase: '¿Quién tiene enlace en Autos del Valle?', ok: dice('Jefa de ventas: último uso ayer') } },
  { t: 'Revocar el enlace de una persona',
    antes: { pc: [NAV('cli'), FILA('e-autos'), TAB('enlaces'), 'c #cuerpo [data-esc-revocar="47"]', 'd'], cel: [NAV('cli'), 'c details[data-salud="e-autos"] > summary', 'c [data-salud-accion="revocar"][data-enlace="47"]', 'd'] },
    despues: { pc: [...PAL('enlaces autos'), 'c #cuerpo [data-esc-revocar="47"]', 'd'], cel: [...LUPA('enlaces autos'), 'c [data-salud-accion="revocar"][data-enlace="47"]', 'd'] }, ok: hizo('enlace_revocar', { id: 47 }), como: 'Ir a…',
    asis: { frase: 'Revoca el enlace de la jefa de ventas de Autos del Valle', mas: ['c #f2AsisP .f2-conf:last-of-type button.pri'], ok: hizo('enlace_revocar', { id: 47 }) } },
  { t: 'Reactivar un enlace revocado',
    antes: { pc: [NAV('cli'), FILA('e-espiga'), TAB('enlaces'), 'c [data-enl-reactivar="60"]', 'd'], cel: [NAV('cli'), 'c details[data-salud="e-espiga"] > summary', 'c [data-enl-reactivar="60"]', 'd'] },
    despues: { pc: [...PAL('enlaces espiga'), 'c [data-enl-reactivar="60"]', 'd'], cel: [...LUPA('enlaces espiga'), 'c [data-enl-reactivar="60"]', 'd'] }, ok: rpc('cli_enlace_reactivar'), como: 'Ir a…',
    asis: { frase: 'Reactiva el enlace de la contadora de Panadería La Espiga', mas: ['c #f2AsisP .f2-conf:last-of-type button.pri'], ok: rpc('cli_enlace_reactivar') } },
  { t: 'Llegar a «Enlace para abrir su cuenta»',
    antes: { pc: [NAV('cli'), FILA('e-hotel'), TAB('plan')], cel: [NAV('cli'), 'c details[data-plan="e-hotel"] > summary'] }, okAntes: ve('[data-pc-accion="acceso"][data-id="e-hotel"]'),
    despues: { pc: PAL('abrir su cuenta hotel'), cel: LUPA('abrir su cuenta hotel') }, ok: ve('[data-f2-acceso="e-hotel"], [data-pc-accion="acceso"][data-id="e-hotel"]'), como: 'Ir a…',
    asis: { frase: 'Dame el enlace para abrir su cuenta de Hotel Casa Arupo', ok: async (page, ll) => (await page.locator('.ofi-aqui[data-f2-acceso="e-hotel"], .ofi-aqui[data-pc-accion="acceso"][data-id="e-hotel"]').first().isVisible()) && !hizo('acceso')(ll) } },
  { t: 'Registrar un pago de una cuenta (monto e IVA)',
    antes: { pc: [NAV('cli'), FILA('e-clinica'), TAB('plan'), ...PAGO('e-clinica')], cel: [NAV('cli'), 'c details[data-plan="e-clinica"] > summary', ...PAGO('e-clinica')] },
    despues: { pc: [...PAL('registrar pago clinica'), ...PAGO('e-clinica')], cel: [...LUPA('registrar pago clinica'), ...PAGO('e-clinica')] }, ok: hizo('pago_registrar', { empresa_id: 'e-clinica', total_usd: 171.35 }), como: 'Ir a…',
    asis: { frase: 'Registra un pago de 171,35 de Clínica Santa Elena con IVA 22,35', mas: ['w #f2AsisTxt|sí', 'k Enter'], ok: hizo('pago_registrar', { empresa_id: 'e-clinica', total_usd: 171.35, iva_usd: 22.35 }) } },
  { t: 'Aprobar un pago por revisar (con comprobante)',
    antes: { pc: [NAV('cli'), 'c [data-esc-sub="producto"]', 'c [data-pago-revisar="aprobar"]', 'd'], cel: [NAV('cli'), 'c details[data-producto] > summary', 'c [data-pago-revisar="aprobar"]', 'd'] },
    despues: { pc: ['c #f2Hoy [data-f2-blq="cli"] .f2-fila:nth-of-type(1) button', 'c [data-pago-revisar="aprobar"]', 'd'], cel: ['c #f2Hoy [data-f2-blq="cli"] .f2-fila:nth-of-type(1) button', 'c [data-pago-revisar="aprobar"]', 'd'] }, ok: hizo('pago_revisar', { decision: 'aprobar' }), como: 'Hoy',
    asis: { frase: 'Aprueba el pago de Café Uno', mas: ['w #f2AsisTxt|sí', 'k Enter'], ok: hizo('pago_revisar', { decision: 'aprobar', id: 5 }) } },
  { t: 'Aprobar una tarjeta de Para ti',
    antes: { pc: ['c #escLista [data-esc-para="2290"]', 'c #cuerpo > .card[data-id="2290"] button[data-dec="aprobado"]'], cel: ['c #cuerpo > .card[data-id="2290"] button[data-dec="aprobado"]'] },
    despues: { pc: ['c #f2Hoy [data-f2-blq="para"] .f2-fila:nth-of-type(4) button.pri'], cel: ['c #f2Hoy [data-f2-blq="para"] .f2-fila:nth-of-type(4) button.pri'] }, ok: hizo('ejecutar_aprobado', { id: 2290 }), como: 'Hoy',
    asis: { frase: 'Aprueba #2290', mas: ['c #f2AsisP .f2-conf:last-of-type button.pri'], ok: hizo('ejecutar_aprobado', { id: 2290 }) } },
  { t: 'Responder el chat de WhatsApp que el bot te pasó',
    antes: { pc: [NAV('wa'), 'w #txt|Hola, ya salió tu pedido', 'c #btnEnviar'], cel: [NAV('wa'), 'c button[data-tel="+593990000101"]', 'w #txt|Hola, ya salió tu pedido', 'c #btnEnviar'] },
    despues: { pc: ['c #f2Hoy [data-f2-blq="wa"] .f2-fila button', 'w #txt|Hola, ya salió tu pedido', 'c #btnEnviar'], cel: ['c #f2Hoy [data-f2-blq="wa"] .f2-fila button', 'w #txt|Hola, ya salió tu pedido', 'c #btnEnviar'] }, ok: hizo('enviar_manual', { telefono: '+593990000101' }), como: 'Hoy',
    asis: { frase: 'Mándale al 0101 por WhatsApp: «Hola, ya salió tu pedido»', mas: ['c #f2AsisP .f2-conf:last-of-type button.pri'], ok: hizo('enviar_manual', { telefono: '+593990000101', texto: 'Hola, ya salió tu pedido' }) } },
  { t: 'Ver por qué una cuenta está en rojo (sus alertas)',
    antes: { pc: [NAV('cli'), FILA('e-autos'), TAB('salud')], cel: [NAV('cli'), 'c details[data-salud="e-autos"] > summary'] },
    despues: { pc: ['c #f2Hoy [data-f2-blq="cli"] .f2-fila:nth-of-type(2) button'], cel: ['c #f2Hoy [data-f2-blq="cli"] .f2-fila:nth-of-type(2) button'] }, ok: ve('[data-salud-de="e-autos"] .alerta-fila'), como: 'Hoy',
    asis: { frase: '¿Cómo va Autos del Valle?', ok: dice('2 alertas: Instagram: el acceso vence en 3 días') } },
  { t: 'Suspender una cuenta',
    antes: { pc: [NAV('cli'), FILA('e-cafe'), 'c #cuerpo [data-sw="e-cafe"]', 'd'], cel: [NAV('cli'), 'c [data-sw="e-cafe"]', 'd'] },
    despues: { pc: [...PAL('suspender cafe'), 'c #cuerpo [data-sw="e-cafe"]', 'd'], cel: [...LUPA('suspender cafe'), 'c [data-sw="e-cafe"]', 'd'] }, ok: hizo('estado', { empresa_id: 'e-cafe', estado: 'pausada' }), como: 'Ir a…',
    asis: { frase: 'Suspende a Café Uno', mas: ['c #f2AsisP .f2-conf:last-of-type button.pri'], ok: hizo('estado', { empresa_id: 'e-cafe', estado: 'pausada' }) } },
  { t: 'Llegar a decidir una solicitud de prueba gratuita',
    antes: { pc: ['c #escLista [data-esc-para="2305"]'], cel: [] }, okAntes: ve('#cuerpo > .card[data-id="2305"] button[data-sol="aprobar"]'),
    despues: { pc: ['c #f2Hoy [data-f2-blq="para"] .f2-fila:nth-of-type(3) button'], cel: ['c #f2Hoy [data-f2-blq="para"] .f2-fila:nth-of-type(3) button'] }, ok: ve('#cuerpo > .card[data-id="2305"] button[data-sol="aprobar"]'), como: 'Hoy',
    asis: { frase: 'Aprueba la prueba de la cevichería', mas: ['c #f2AsisP .f2-ir:last-of-type button'], ok: async (page, ll) => (await page.locator('#cuerpo > .card[data-id="2305"]').isVisible()) && !hizo('solicitud_decidir')(ll) } },
  { t: 'Publicar una novedad para los clientes',
    antes: { pc: [NAV('nov'), 'c [data-nv-acc="publicar"]', 'd'], cel: [NAV('nov'), 'c [data-nv-acc="publicar"]', 'd'] },
    despues: { pc: [NAV('nov'), 'c [data-nv-acc="publicar"]', 'd'], cel: [NAV('nov'), 'c [data-nv-acc="publicar"]', 'd'] }, ok: rpc('dw_novedad_publicar'), como: 'igual que antes',
    asis: { frase: 'Publica la novedad de esta semana', mas: ['c #f2AsisP .f2-conf:last-of-type button.pri'], ok: rpc('dw_novedad_publicar') } },
  { t: 'Ver cuánto se lleva gastado en IA',
    antes: { pc: [NAV('salud')], cel: [NAV('salud')] }, despues: { pc: [NAV('salud')], cel: [NAV('salud')] }, ok: ve('#dwGasto'), como: 'igual que antes',
    asis: { frase: '¿Cuánto llevo gastado en IA?', ok: ve('#dwGasto.ofi-aqui') } },
  { t: 'Llegar al formulario de «Nuevo cliente»',
    antes: { pc: [NAV('cli'), 'c [data-esc-nuevo]'], cel: [NAV('cli')] }, despues: { pc: [NAV('cli'), 'c [data-esc-nuevo]'], cel: [NAV('cli'), 'c #cuerpo > .card.nuevo > .marca'] }, ok: ve('#ncNombre'), como: 'igual (en el celular, un toque más: quedó plegado)',
    asis: { frase: 'Quiero crear un cliente nuevo', ok: ve('#ncNombre.ofi-aqui') } },
  { t: 'Ver cómo va una cuenta (plan, pago, alertas y enlaces)',
    antes: { pc: [NAV('cli'), FILA('e-clinica')], cel: [NAV('cli')] }, okAntes: ve('[data-sw="e-clinica"]'),
    despues: { pc: PAL('clin'), cel: LUPA('clin') }, ok: ve('[data-sw="e-clinica"]'), como: 'Ir a…',
    asis: { frase: '¿Cómo va Clínica Santa Elena?', ok: dice('pagada hasta el 5 dic 2026 (vencida)') } },
  { t: 'Preguntar qué hacer con una alerta',
    antes: { pc: [NAV('cli'), 'c [data-esc-sub="salud"]', 'w #guardiaTxt|¿Qué hago con la alerta de Autos del Valle?', 'c [data-salud-accion="guardia"]'], cel: [NAV('cli'), 'w #guardiaTxt|¿Qué hago con la alerta de Autos del Valle?', 'c [data-salud-accion="guardia"]'] },
    despues: { pc: [...PAL('guardia'), 'w #guardiaTxt|¿Qué hago con la alerta de Autos del Valle?', 'c [data-salud-accion="guardia"]'], cel: [...LUPA('guardia'), 'w #guardiaTxt|¿Qué hago con la alerta de Autos del Valle?', 'c [data-salud-accion="guardia"]'] }, ok: hizo('agente'), como: 'Ir a…',
    asis: { frase: '¿Qué hago con la alerta de Autos del Valle?', ok: dice('Revisa primero el acceso de Instagram') } },
  { t: 'Llegar a «Pagos por revisar» y a los planes (El producto)',
    antes: { pc: [NAV('cli'), 'c [data-esc-sub="producto"]'], cel: [NAV('cli'), 'c details[data-producto] > summary'] },
    despues: { pc: PAL('planes'), cel: LUPA('planes') }, ok: ve('[data-plan-fila]'), como: 'Ir a…', asis: { frase: 'Llévame a los planes y precios', ok: ve('[data-plan-fila].ofi-aqui') } },
  { t: 'Devolver un chat al bot',
    antes: { pc: [NAV('wa'), 'c #escLista [data-esc-tel="+593990000102"]', 'c #cuerpo [data-reanudar]'], cel: [NAV('wa'), 'c button[data-tel="+593990000102"]', 'c #cuerpo [data-reanudar]'] },
    despues: { pc: [NAV('wa'), 'c #escLista [data-esc-tel="+593990000102"]', 'c #cuerpo [data-reanudar]'], cel: [NAV('wa'), 'c button[data-tel="+593990000102"]', 'c #cuerpo [data-reanudar]'] }, ok: hizo('reanudar_bot', { telefono: '+593990000102' }), como: 'igual que antes',
    asis: { frase: 'Devuelve al bot el chat 0102', mas: ['c #f2AsisP .f2-conf:last-of-type button.pri'], ok: hizo('reanudar_bot', { telefono: '+593990000102' }) } },
];

const nav = await chromium.launch({ args: ['--lang=es-419'] });
async function abrir(base, movil, inicio) {
  const ctx = await nav.newContext({ viewport: movil ? { width: 390, height: 844 } : { width: 1366, height: 768 }, deviceScaleFactor: 1, isMobile: movil, hasTouch: movil, locale: 'es-EC', timezoneId: 'America/Guayaquil' });
  const page = await ctx.newPage(); page.setDefaultTimeout(9000);
  const llamadas = await montar(page, { inicio, pagos: PAGOS });
  await page.route(/\/rest\/v1\/dw_novedades(\?|$)/, (r) => r.fulfill({ json: [NOVEDAD] }));
  await page.route(/\/rest\/v1\/rpc\/dw_novedad(es_numeros|_publicar)/, (r) => { const n = new URL(r.request().url()).pathname.split('/').pop(); llamadas.push({ rpc: n }); return r.fulfill({ json: n === 'dw_novedades_numeros' ? [] : { ok: true, cuentas: 8 } }); });
  await page.goto(base + '/oficina/');
  await page.locator(inicio === 'hoy' ? '#f2Hoy' : '#cuerpo > .card, #escLista .esc-item').first().waitFor({ state: 'visible' });
  await page.waitForTimeout(500);
  return { ctx, page, llamadas };
}
async function correr(page, pasos) {
  for (let i = 0; i < pasos.length; i++) {
    const p = pasos[i], tipo = p[0], resto = p.slice(2);
    if (tipo === 'd') continue;                                              // la confirmación se acepta al dar el clic anterior
    if (pasos[i + 1] === 'd') page.once('dialog', (d) => d.accept());
    if (tipo === 'c') await page.locator(resto).first().click();
    else if (tipo === 'k') await page.keyboard.press(resto);
    else if (tipo === 'w') { const [sel, txt] = resto.split('|'); await page.locator(sel).first().fill(txt); }
    await page.waitForTimeout(250);
  }
}
const cumple = async (ok, page, ll) => { for (let i = 0; i < 30; i++) { let r = false; try { r = ok.length >= 1 && ok.constructor.name === 'AsyncFunction' ? await ok(page, ll) : ok(ll); } catch (e) { r = false; } if (r) return true; await page.waitForTimeout(200); } return false; };

const filas = [];
for (const [i, t] of T.entries()) {
  const f = { n: i + 1, tarea: t.t, como: t.como };
  for (const [clave, base, inicio, pasosDe, ok] of [['antes', ANTES, 'para', t.antes, t.okAntes || t.ok], ['despues', DESPUES, 'hoy', t.despues, t.ok]]) {
    for (const movil of [false, true]) {
      const pasos = pasosDe[movil ? 'cel' : 'pc'], { ctx, page, llamadas } = await abrir(base, movil, inicio);
      let bien = false, error = '';
      try { await correr(page, pasos); bien = await cumple(ok, page, llamadas); } catch (e) { error = String(e.message).split('\n')[0].slice(0, 160); }
      f[`${clave}_${movil ? 'cel' : 'pc'}`] = bien ? pasos.length : null; if (!bien) f[`error_${clave}_${movil ? 'cel' : 'pc'}`] = error || 'no llegó al resultado';
      await ctx.close();
    }
  }
  // El asistente: abrir el círculo (1) + la frase (1) + lo que pida para confirmar.
  for (const movil of [false, true]) {
    const { ctx, page, llamadas } = await abrir(DESPUES, movil, 'hoy');
    let bien = false, error = '';
    try {
      await page.locator('#f2Asis').click(); await page.locator('#f2AsisTxt').fill(t.asis.frase); await page.locator('#f2AsisTxt').press('Enter');
      if (t.asis.mas) { await page.locator('#f2AsisP .f2-conf, #f2AsisP .f2-ir').last().waitFor(); if (await page.locator('#f2AsisP').isHidden()) await page.locator('#f2Asis').click(); await correr(page, t.asis.mas); }
      bien = await cumple(t.asis.ok, page, llamadas);
    } catch (e) { error = String(e.message).split('\n')[0].slice(0, 160); }
    f[`asis_${movil ? 'cel' : 'pc'}`] = bien ? 2 + (t.asis.mas ? t.asis.mas.filter((x) => x[0] !== 'k').length : 0) : null; if (!bien) f[`error_asis_${movil ? 'cel' : 'pc'}`] = error || 'no lo logró';
    f.frase = t.asis.frase; f.hace = !!t.asis.mas;
    await ctx.close();
  }
  filas.push(f); console.log(JSON.stringify(f));
}
await nav.close();
fs.writeFileSync(path.join(OUT, 'medicion.json'), JSON.stringify(filas, null, 1));
const v = (x) => (x === null || x === undefined ? 'falló' : String(x));
const md = ['| # | Tarea | Antes · compu | Antes · celular | Después · compu | Después · celular | Con qué | Asistente · compu | Asistente · celular |', '|---|---|---|---|---|---|---|---|---|',
  ...filas.map((f) => `| ${f.n} | ${f.tarea} | ${v(f.antes_pc)} | ${v(f.antes_cel)} | ${v(f.despues_pc)} | ${v(f.despues_cel)} | ${f.como} | ${v(f.asis_pc)} | ${v(f.asis_cel)} |`)].join('\n');
fs.writeFileSync(path.join(OUT, 'medicion.md'), md + '\n');
console.log(md);

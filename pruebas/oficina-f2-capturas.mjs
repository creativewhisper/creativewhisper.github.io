// Oficina CW · capturas de «Hoy», «Ir a…» y el asistente (F2), con datos simulados (oficina-datos.mjs).
// Uso:  node oficina-f2-capturas.mjs [BASE] [carpeta]
// No entra a ninguna cuenta real: todas las respuestas del servidor se simulan y nada sale a la red de Supabase.
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from '@playwright/test';
import { montar } from './oficina-datos.mjs';

const BASE = process.argv[2] || 'http://127.0.0.1:4173';
const OUT = process.argv[3] || 'resultados/oficina-f2-capturas';
fs.mkdirSync(OUT, { recursive: true });
const notas = [];
const nav = await chromium.launch({ args: ['--lang=es-419'] });
const PAGOS = [{ id: 5, cuenta: 'Café Uno', plan: 'Esencial', total: 67.85, subtotal: 59, iva: 8.85, referencia: 'DW-0005', creado: '2026-12-09T15:00:00Z', comprobante: 'https://creativewhisper.net/assets/favicon-cw.png', subido: '2026-12-09T16:00:00Z' }];

async function abrir(vp, movil) {
  const ctx = await nav.newContext({ viewport: vp, deviceScaleFactor: movil ? 2 : 1, isMobile: !!movil, hasTouch: !!movil, locale: 'es-EC', timezoneId: 'America/Guayaquil' });
  const page = await ctx.newPage();
  const errores = [];
  page.on('pageerror', (e) => errores.push(String(e).slice(0, 300)));
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errores.push('consola: ' + m.text().slice(0, 300)); });
  page.on('dialog', (d) => d.dismiss());
  const llamadas = await montar(page, { inicio: 'hoy', pagos: PAGOS });
  await page.goto(BASE + '/oficina/');
  await page.locator('#f2Hoy').waitFor({ state: 'visible' });
  await page.evaluate(() => document.fonts.ready);
  return { ctx, page, errores, llamadas };
}
const quieto = (page, ms = 500) => page.waitForTimeout(ms);
async function foto(page, nombre) {
  await page.evaluate(() => document.querySelectorAll('.toast').forEach((x) => x.remove()));
  const desborda = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
  if (desborda) notas.push(`${nombre}: la página se desborda de lado`);
  await page.screenshot({ path: path.join(OUT, nombre + '.png') });
}
const pedir = async (page, texto) => { await page.locator('#f2AsisTxt').fill(texto); await page.locator('#f2AsisTxt').press('Enter'); };

for (const [pre, vp, movil] of [['pc-1366', { width: 1366, height: 768 }, false], ['cel-390', { width: 390, height: 844 }, true]]) {
  const { ctx, page, errores } = await abrir(vp, movil);
  await quieto(page, 900); await foto(page, `${pre}-01-hoy`);
  // Ir a… (Ctrl + K o la lupa)
  if (movil) await page.locator('#f2Ir').click(); else await page.keyboard.press('Control+k');
  await page.locator('#f2Paleta input').fill('enlaces autos'); await quieto(page); await foto(page, `${pre}-02-ir-a`);
  await page.locator('#f2Paleta input').press('Enter'); await quieto(page, 1600); await foto(page, `${pre}-03-ir-a-llego-enlaces`);
  // El asistente: guía
  await page.locator('#f2Asis').click(); await quieto(page); await foto(page, `${pre}-04-asistente`);
  await pedir(page, '¿Dónde creo el enlace de Autos del Valle para la jefa de ventas?'); await quieto(page, 2200);
  if (movil) { await foto(page, `${pre}-05-asistente-guia-llego`); await page.locator('#f2Asis').click(); await quieto(page); }
  await foto(page, `${pre}-05b-asistente-guia`);
  // Lo hace él: un toque
  await pedir(page, 'Revoca el enlace de la jefa de ventas de Autos del Valle'); await page.locator('.f2-conf').last().waitFor(); await quieto(page); await foto(page, `${pre}-06-asistente-confirma`);
  await page.locator('.f2-conf').last().getByRole('button', { name: 'Confirmar' }).click(); await quieto(page, 1200); await foto(page, `${pre}-07-asistente-hecho`);
  // Dinero: repite el monto y espera «sí»
  await pedir(page, 'Registra un pago de 171,35 de Clínica Santa Elena con IVA 22,35'); await page.locator('.f2-conf.n2').last().waitFor(); await quieto(page); await foto(page, `${pre}-08-asistente-dinero`);
  await pedir(page, 'no'); await quieto(page);
  // Consulta
  await pedir(page, '¿Qué tengo hoy?'); await quieto(page, 900); await foto(page, `${pre}-09-asistente-resumen`);
  await page.locator('[data-f2a="cerrar"]').click();
  // Clientes en el celular: el salto a una cuenta y «Nuevo cliente» plegado
  if (movil) { await page.locator('nav button[data-tab="cli"]').click(); await page.locator('#f2Salto').waitFor(); await quieto(page, 700); await foto(page, `${pre}-10-clientes`); }
  else { await page.locator('nav button[data-tab="cli"]').click(); await page.locator('#escLista tr[data-esc-cuenta="e-autos"]').click(); await page.locator('#cuerpo [data-esc-tab="enlaces"]').click(); await page.locator('.f2-otros').waitFor(); await quieto(page, 700); await foto(page, `${pre}-10-clientes-enlaces-todos`); }
  if (errores.length) notas.push(`${pre}: ${errores.join(' | ')}`);
  await ctx.close();
}
await nav.close();
fs.writeFileSync(path.join(OUT, 'notas.txt'), notas.join('\n') || 'Sin notas.');
console.log(notas.length ? notas.join('\n') : 'Sin notas: nada se desborda y sin errores.');

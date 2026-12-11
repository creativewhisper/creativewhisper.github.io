// Revisión del 4-dic · Fase 3: el panel de escucha tutea, usa íconos propios (SVG) en lugar de emojis en la navegación,
// los títulos y los botones, y muestra un solo asistente por pantalla. Las respuestas del servidor se simulan.
import { test, expect } from '@playwright/test';
import { servidor } from './sentimiento-datos.mjs';

const T = 'b'.repeat(32);
const EMOJI = /[\u{1F000}-\u{1FAFF}\u{2600}-\u{26FF}\u{2B00}-\u{2BFF}\u{23E9}-\u{23FA}]/u;
const USTED = /\b(usted|ustedes|toque|escanee|decida|escríbame|hábleme|pregúntele|su nombre|sus cuentas)\b/i;
async function abrir(page, extra = '') {
  const s = servidor();
  await page.route('**/functions/v1/**', s.responder);
  await page.goto(`/escucha/#t=${T}${extra}`);
  await page.waitForSelector('#vPanel:not(.oculto)');
  return s;
}

test('El panel tutea: no queda «usted» en ninguna pestaña', async ({ page }) => {
  await abrir(page);
  for (const tab of ['resumen', 'casos', 'conv', 'contenido']) {
    await page.evaluate((t) => irA(t), tab);
    await page.waitForTimeout(150);
    const texto = await page.evaluate(() => document.querySelector('#vPanel').innerText + ' ' + [...document.querySelectorAll('#vPanel [placeholder]')].map((e) => e.placeholder).join(' '));
    expect(texto.match(USTED), `pestaña ${tab}`).toBeNull();
  }
  // El detalle de un caso y la guía del panel también.
  await page.evaluate(() => irA('casos'));
  await page.locator('.tarjeta[data-caso]').first().click();
  await expect(page.locator('#lateral')).toContainText('Decidir');
  expect((await page.locator('#lateral').innerText()).match(USTED)).toBeNull();
  await page.evaluate(() => { cerrarLateral(); abrirGuia(); });
  await expect(page.locator('#guia')).toContainText('te acompaño');
  await expect(page.locator('#guiaTxt')).toHaveAttribute('placeholder', /Pregúntale/);
});

test('Íconos propios: la navegación, los títulos y los botones no usan emojis', async ({ page }) => {
  await abrir(page);
  // El juego de íconos está cargado y cada <use> apunta a un símbolo que existe.
  const rotos = await page.evaluate(() => [...document.querySelectorAll('svg.i use')].map((u) => u.getAttribute('href')).filter((h) => !document.querySelector(h)));
  expect(rotos).toEqual([]);
  for (const sel of ['#tabs', 'header.top .acciones', '#kpis .et', '#tResumen .caja h2', '#piloto']) {
    const textos = await page.locator(sel).allInnerTexts();
    for (const t of textos) expect(t.match(EMOJI), `${sel}: ${t.slice(0, 40)}`).toBeNull();
  }
  await expect(page.locator('#tabs button[data-tab="contenido"] svg.i')).toHaveCount(1);
  await expect(page.locator('#btnGenerar svg.i')).toHaveCount(1);
  expect(await page.locator('#tResumen .caja h2 .ic svg.i').count()).toBeGreaterThan(8);
  // Las áreas llegan de la cuenta con un emoji: se cambian por su ícono.
  await page.evaluate(() => irA('casos'));
  const tarjeta = page.locator('.tarjeta[data-caso]').first();
  await expect(tarjeta.locator('.ar svg.i')).toHaveCount(1);
  expect((await tarjeta.innerText()).match(EMOJI)).toBeNull();
  for (const b of await tarjeta.locator('button').all()) await expect(b.locator('svg.i')).toHaveCount(1);
});

test('Un solo asistente: suelto, el panel muestra su botón; dentro de Mi cuenta, no', async ({ page }, info) => {
  await abrir(page);
  if (info.project.name === 'cel') {
    // (B1 · 10-dic, Matías) En el celular el círculo flota abajo a la derecha (11-dic) (y no tapa botones); «Ayuda» ya no va en los filtros.
    await expect(page.locator('#fbGuia')).toBeHidden();
    await expect(page.locator('#guiaBtn')).toBeVisible();
    { const q = await page.locator('#guiaBtn').boundingBox(); expect(q.x + q.width).toBeGreaterThan(page.viewportSize().width - 40); }
    await page.locator('#guiaBtn').click();
    await expect(page.locator('#guia')).toBeVisible();
    await page.locator('#guiaX').click();
  } else {
    await expect(page.locator('#guiaBtn')).toBeVisible();
    await expect(page.locator('#guiaBtn')).toContainText(/¿Te ayudo con el panel\?|^$/);
  }
  // Dentro de un marco (como en Mi cuenta): sin botón flotante, y al abrir la guía se le avisa a la página de afuera.
  const s = servidor();
  await page.route('**/functions/v1/**', s.responder);
  await page.setContent(`<body style="margin:0"><iframe id="m" style="width:100%;height:90vh;border:0" src="/escucha/#t=${T}"></iframe><script>window.avisos=[];addEventListener("message",(e)=>{if(e.data&&e.data.cw==="panel-guia")avisos.push(e.data.abierta)})</script></body>`);
  const marco = page.frameLocator('#m');
  await marco.locator('#vPanel:not(.oculto)').waitFor();
  await expect(marco.locator('#guiaBtn')).toBeHidden();
  await marco.locator('#btnHablar').click();
  await expect(marco.locator('#guia')).toBeVisible();
  await expect.poll(() => page.evaluate(() => window.avisos)).toEqual([true]);
  await marco.locator('#guiaX').click();
  await expect.poll(() => page.evaluate(() => window.avisos)).toEqual([true, false]);
  await expect(marco.locator('#guiaBtn')).toBeHidden();
});

// E5c · 10-dic-2026 · Studio → Competencia rediseñada (pedido de Matías del 9-dic): menos texto, las imágenes de lo que les funcionó
// con su visor, los anuncios en tarjetas compactas y las acciones de un toque.
// Datos: competencia-e5c-datos.json, lo que devolvió panel-cliente en vivo para Álvarez Barba el 10-dic (competencia_vista, solo
// lectura). Las portadas se simulan con imágenes de prueba (vencen en días); con PORTADAS=<archivo .json {id: dirección}> se usan las
// direcciones reales que sirve Instagram, solo para las capturas. Las respuestas del servidor se simulan: no se crea ninguna pieza,
// no se gastan créditos y no se aprueba nada de verdad. CAPTURAS=<carpeta> guarda las capturas.
import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';

const D = JSON.parse(readFileSync(new URL('./competencia-e5c-datos.json', import.meta.url)));
const VIVAS = process.env.PORTADAS ? JSON.parse(readFileSync(process.env.PORTADAS, 'utf8')) : null;
const portada = (id) => VIVAS?.[id] || `https://scontent.cdninstagram.com/v/prueba-${id}.jpg`;
const conPortadas = (o) => (o ? { ...o, galeria: (o.galeria || []).map((g) => ({ ...g, portada: portada(g.id) })), mejores: (o.galeria || []).slice(0, 2) } : o);
function ver(cambios = {}) {
  const { _nota, ...d } = D;
  return { ...d, competidores: d.competidores.map((c) => ({ ...c, organico: conPortadas(c.organico) })), propias: d.propias.map(conPortadas), ...cambios };
}
// Antes de una captura de página entera se recorre la página para que carguen las imágenes diferidas (loading="lazy").
const cargarImagenes = async (page) => { await page.evaluate(async () => { document.querySelectorAll('img[loading=lazy]').forEach((i) => { i.loading = 'eager'; i.decoding = 'sync'; }); for (let y = 0; y < document.body.scrollHeight; y += 600) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 60)); } window.scrollTo(0, 0); });
  await page.waitForFunction(() => [...document.querySelectorAll('.cx-g-img img')].every((i) => i.complete), null, { timeout: 30_000 }).catch(() => {}); await page.evaluate(() => Promise.all([...document.querySelectorAll('.cx-g-img img')].map((i) => i.decode().catch(() => {})))); await page.waitForTimeout(800); };
const captura = async (page, nombre, entera = true) => { if (process.env.CAPTURAS && entera) await cargarImagenes(page); if (process.env.CAPTURAS) await page.screenshot({ path: `${process.env.CAPTURAS}/${nombre}-${page.viewportSize().width}.png`, fullPage: entera }); };
async function sinDesborde(page) {
  const a = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]);
  expect(a[0], 'nada se sale de la pantalla').toBeLessThanOrEqual(a[1] + 1);
}
const COLORES = ['#3A3F47', '#8A5A00', '#2C7E74', '#6B6259', '#1C69D4', '#A33', '#556', '#774'];
const svg = (id) => `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="500"><rect width="400" height="500" fill="${COLORES[Number(id) % COLORES.length]}"/><text x="200" y="250" font-family="sans-serif" font-size="28" fill="#fff" text-anchor="middle">portada ${id}</text></svg>`;

async function studio(page, { datos = ver(), rol = 'dueno', mercado = {} } = {}, hash = '#/competencia') {
  const st = { pedidos: [], mercado: [] };
  if (!VIVAS) await page.route(/https:\/\/[a-z0-9.-]+\.cdninstagram\.com\//, (r) => { const id = (r.request().url().match(/prueba-(\d+)/) || [])[1] || '0'; return r.fulfill({ contentType: 'image/svg+xml', body: svg(id) }); });
  if (!VIVAS) await page.route('https://www.instagram.com/**', (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html><meta charset="utf-8"><body style="margin:0;display:grid;place-items:center;height:100vh;font:16px sans-serif;background:#fafafa">Visor oficial de Instagram (simulado en la prueba)</body>' }));
  await page.route('**/functions/v1/agente-*', (r) => r.fulfill({ json: {} }));
  await page.route('**/functions/v1/mercado-cliente', async (r) => { const b = r.request().postDataJSON() || {}; st.mercado.push(b);
    if (b.accion === 'estado') return r.fulfill({ json: { activo: false, imagenes: true, permiso_fotos: true, tarifa: { imagen_ia: 2, pieza: 3 }, creditos: null, ...mercado } });
    if (b.accion === 'recrear') return r.fulfill({ json: { ok: true, id: 900 } });   // simulación: no se pide ninguna imagen
    return r.fulfill({ json: { activo: false } }); });
  await page.addInitScript(() => { sessionStorage.setItem('cw-cuenta-token', 'a'.repeat(32)); });
  await page.route('**/functions/v1/cuenta-cliente', async (r) => { const b = r.request().postDataJSON() || {};
    await r.fulfill({ json: b.accion === 'inicio' ? { cuenta: { nombre: 'Álvarez Barba', etapa: 'activa', trato: 'usted', modo_demo: true }, usuario: { nombre: 'Gerencia', rol }, plan: { nombre: 'Empresas', plan: 'empresas' }, plan_tope: true, conexiones: [], panel: { token: 'b'.repeat(32) }, consumo: { total: null, usados: 40, restantes: null, nivel: 'sin_tope' } }
      : b.accion === 'arranque' ? { terminado: true, paso: 6, pasos: [] } : b.accion === 'panel_token' ? { token: 'b'.repeat(32) } : {} }); });
  await page.route('**/functions/v1/panel-cliente', async (r) => { const b = r.request().postDataJSON() || {}; st.pedidos.push(b);
    if (b.accion === 'posts') return r.fulfill({ json: { posts: [], yo: { rol, puede_editar: rol !== 'lector', puede_aprobar: rol !== 'lector' }, horas: null, cierre: null, producciones: [] } });
    if (b.accion === 'marcas') return r.fulfill({ json: { marcas: D.marcas, yo: 'u:7', uso: [] } });
    if (b.accion === 'avisos') return r.fulfill({ json: { avisos: [], no_leidos: 0, yo: { rol }, push: { disponible: false } } });
    if (b.accion === 'competencia_ver') return r.fulfill({ json: datos });
    if (b.accion === 'competencia_usar') return r.fulfill({ json: { ok: true, para: b.para, marca: 'BMW', formato: 'carrusel', pedido: 'Un carrusel para BMW: Taller oficial · cómo agendar la cita.' } });
    if (['competencia_sugerir', 'competencia_descartar', 'competencia_aprobar'].includes(b.accion)) return r.fulfill({ json: { ok: true } });
    if (b.accion === 'ads_ver') return r.fulfill({ json: { listo_db: false } });
    return r.fulfill({ json: {} });
  });
  await page.goto(`/panel/?lang=es${hash}`);
  await expect(page.locator('#cont h1')).toHaveText('Qué hace su competencia.', { timeout: 20_000 });
  return st;
}
const elegirMarca = (page, m) => page.evaluate((x) => Marcas.elegir(x), m);

test('Competencia · arriba, de un vistazo: la frase, las barras contra los 4 de Ecuador, las imágenes, los anuncios y las propuestas', async ({ page }) => {
  await studio(page);
  // 1 · Una sola frase de conclusión y las dos comparaciones (la propia, marcada).
  await expect(page.locator('.cx-concl')).toHaveText('@bmw.ecuador publica más que todos, pero logra menos respuesta por seguidor que Porsche, Volvo y Audi.');
  const bars = page.locator('.cx-bar');
  await expect(bars).toHaveCount(2);
  await expect(bars.nth(0).locator('li')).toHaveCount(5);
  await expect(bars.nth(0).locator('li').first()).toContainText('Porsche');
  await expect(bars.nth(0).locator('li.suya')).toContainText('0,61');
  await expect(bars.nth(1).locator('li').first()).toHaveClass(/suya/);   // la que más publica
  await expect(bars.nth(1).locator('li.suya')).toContainText('6,3');
  // 2 · Lo que les funcionó: 8 imágenes (2 por competidor), de la mejor a la peor, con cuenta, formato y respuesta.
  const g = page.locator('.cx-g');
  await expect(g).toHaveCount(8);
  await expect(g.first()).toContainText('Porsche');
  await expect(g.first().locator('.cx-g-f')).toContainText('Carrusel · 9');
  await expect(g.first().locator('.cx-g-r')).toContainText('11,2');
  await expect(g.first().locator('img')).toHaveAttribute('src', /cdninstagram\.com/);
  await expect(page.locator('.cx-g', { hasText: 'Audi' }).first().locator('.cx-g-f')).toContainText('Reel');
  // 3 · Sus anuncios: los que llevan más tiempo (Audi, 170 días, primero) y los nuevos; «Ver el anuncio» va a la Biblioteca de Meta.
  // (C4 · 11-dic) Ahora van primero, con el título «Los anuncios de su competencia»; el orden lo prueba competencia-c4.spec.mjs.
  const ads = page.locator('#cxAds');
  await expect(ads.locator('h2')).toHaveText('Los anuncios de su competencia');
  await expect(ads.locator('.cx-s-a')).toHaveText('~155 activos en Meta entre los 4');
  await expect(ads.locator('.cx-pmini')).toContainText('estimación');
  await expect(ads.locator('.cx-pm').first()).toContainText('Audi');
  await expect(ads.locator('.cx-pm').first()).toContainText('100 · alta');
  const largos = ads.locator('.cx-ads2').first().locator('.cx-ad2');
  await expect(largos).toHaveCount(4);
  await expect(largos.first()).toContainText('All New Audi Q5');
  await expect(largos.first().locator('.cx-ad2-d')).toHaveText('Activo desde el 22 jun');
  await expect(largos.first().locator('.cx-ad2-n')).toHaveText('170 días');
  await expect(largos.first().locator('a', { hasText: 'Ver el anuncio' })).toHaveAttribute('href', 'https://www.facebook.com/ads/library/?id=4613847318837468');
  await expect(largos.nth(1)).toContainText('Porsche');   // de a uno por competidor
  const nuevos = ads.locator('.cx-ads2').nth(1).locator('.cx-ad2');
  await expect(nuevos).toHaveCount(4);
  await expect(nuevos.first()).toContainText('Taller oficial (Service Factory)');   // el más reciente: 2 dic
  await expect(nuevos.filter({ hasText: 'Volvo' }).first()).toContainText('Una noche en Mashpi Lodge');   // con oferta, primero
  // 4 · Las propuestas que pasaron la coherencia, con sus tres botones.
  await expect(page.locator('.cx-p2')).toHaveCount(2);
  await expect(page.locator('.cx-p2').first().locator('[data-cx-aprobar]')).toHaveText(/Aprobar/);
  await expect(page.locator('.cx-p2').first().locator('[data-cx-descartar]')).toHaveText('No me interesa');
  await expect(page.locator('.cx-s', { hasText: 'Qué podría responder' }).locator('.cx-fuente')).toContainText('1 propuesta no pasó la revisión');
  // Otras marcas, abajo y plegado, la nota en una línea. Lo de ejemplo no aparece arriba (ya hay anuncios reales).
  await expect(page.locator('.cx-faltan li')).toHaveCount(4);
  await expect(page.locator('details.cx-det')).toHaveCount(2);
  for (const d of await page.locator('details.cx-det').all()) await expect(d).not.toHaveAttribute('open', '');
  await expect(page.locator('.cx-nota1')).toContainText('no se puede saber cuánto invierte la competencia');
  await expect(page.locator('.cx-nota1 summary')).toHaveText('Más información');
  await expect(page.locator('.cx-ejemplo')).toHaveCount(0);
  const texto = await page.locator('#cont').innerText();
  expect(texto).not.toMatch(/cuánto pautaron:|invirti[óo]\s+\$/i);
  await sinDesborde(page);
  await captura(page, 'despues-01-todas');
  await captura(page, 'despues-01-todas-al-abrir', false);
});

test('Competencia · al tocar una imagen se abre el visor de Digital Whisper con el visor oficial de Instagram, los números y las acciones', async ({ page }) => {
  await studio(page);
  await page.locator('.cx-g-img').first().click();
  const v = page.locator('#cxVisor');
  await expect(v).toBeVisible();
  await expect(v.locator('iframe')).toHaveAttribute('src', 'https://www.instagram.com/p/DfqCoapDWuo/embed/captioned/');
  await expect(v.locator('h3')).toHaveText('Edición especial inspirada en un país');
  await expect(v.locator('.cx-v-r b')).toHaveText('11,21');
  await expect(v.locator('.cx-v-n')).toContainText('66 me gusta');
  await expect(v.locator('.cx-v-q')).toContainText('invita a deslizar el carrusel');
  await expect(v.locator('a', { hasText: 'Ver en Instagram' })).toHaveAttribute('href', 'https://www.instagram.com/p/DfqCoapDWuo/');
  await expect(v.locator('[data-cx-asi]')).toContainText('Hacer una así con mi marca');
  await expect(v.locator('[data-cx-pedir-g]')).toHaveText(/Pedir un post así/);
  await sinDesborde(page);
  await captura(page, 'despues-02-visor-abierto', false);
  await v.locator('.cx-v-c [data-cx-cerrar]').click();
  await expect(v).toBeHidden();
  // Un reel: el visor oficial reproduce el video.
  await page.locator('.cx-g', { hasText: 'Audi' }).first().locator('.cx-g-img').click();
  await expect(page.locator('#cxVisor iframe')).toHaveAttribute('src', /\/p\/Df3K2uVj4J1\/embed\/captioned\//);
  await expect(page.locator('#cxVisor .cx-v-n')).toContainText('2.332 reproducciones');
});

test('Competencia · «Hacer una así con mi marca» dice los créditos antes de confirmar; cancelar no pide nada y confirmar usa el Recrear de Mercado (simulado)', async ({ page }) => {
  const st = await studio(page);
  await page.locator('.cx-g').first().locator('[data-cx-asi]').click();
  const d = page.locator('#hdHoja');   // (R2 · 9-dic) la hoja «¿Desea agregar algún detalle?»
  await expect(d).toBeVisible();
  await expect(d.locator('h3')).toHaveText('Hacer una así con su marca');
  await expect(d).toContainText('¿Desea agregar algún detalle?');
  await expect(d).toContainText('Usa hasta 21 créditos');          // carrusel de 9 láminas: 2 × 9 + 3
  await expect(d).toContainText('pasa el control anti-copia');
  await captura(page, 'despues-03-hacer-una-asi-costo', false);
  await d.locator('.hd-bot button', { hasText: 'Cancelar' }).click();
  expect(st.mercado.filter((b) => b.accion === 'recrear').length, 'sin confirmar no se pide nada').toBe(0);
  // Confirmar (con la respuesta simulada): la llamada es el Recrear de Mercado con la publicación elegida.
  await page.locator('.cx-g').first().locator('[data-cx-asi]').click();
  await d.locator('[data-hd-crear]').click();
  await expect.poll(() => st.mercado.filter((b) => b.accion === 'recrear').length).toBe(1);
  expect(st.mercado.find((b) => b.accion === 'recrear')).toMatchObject({ post: 1576 });
  await expect(page.locator('.toast')).toContainText('Le llegará a «Aprobar»');
});

test('Competencia · sin créditos suficientes no se ofrece hacerla', async ({ page }) => {
  const st = await studio(page);
  await page.evaluate(() => { window.alcanza = () => ({ ok: false, restantes: 1, total: 100 }); });
  await page.locator('.cx-g').first().locator('[data-cx-asi]').click();
  await expect(page.locator('#stDialogo')).toContainText('No le alcanzan los créditos');
  await page.locator('#stDialogo button').click();
  expect(st.mercado.filter((b) => b.accion === 'recrear').length).toBe(0);
});

test('Competencia · «Pedir un post así» desde el visor abre «Crear un post» con la referencia escrita', async ({ page }) => {
  await studio(page);
  await page.locator('.cx-g-img').first().click();
  await page.locator('#cxVisor [data-cx-pedir-g]').click();
  await page.locator('#hdHoja #hdDetalle').fill('en rojo');   // (M2 · 23:27) primero la hoja del detalle
  await page.locator('#hdHoja [data-hd-crear]').click();
  await expect(page).toHaveURL(/#\/crear/);
  await expect(page.locator('#cont textarea').first()).toHaveValue(/Detalle: en rojo/);
  await expect(page.locator('#cont textarea').first()).toHaveValue(/Edición especial inspirada en un país.*Referencia: https:\/\/www\.instagram\.com\/p\/DfqCoapDWuo\//s);
});

test('Competencia · propuestas: «Aprobar» la deja aprobada, «No me interesa» la quita y «Pedir un post así» lleva el pedido a Crear', async ({ page }) => {
  const st = await studio(page);
  const p1 = page.locator('.cx-p2').first();
  await p1.locator('[data-cx-aprobar]').click();
  await expect.poll(() => st.pedidos.filter((p) => p.accion === 'competencia_aprobar').length).toBe(1);
  expect(st.pedidos.find((p) => p.accion === 'competencia_aprobar')).toMatchObject({ ref: 'comp:2026-12:bmw:3' });
  await expect(page.locator('.cx-p2.ok')).toContainText('Aprobada: Creative Whisper la prepara');
  await captura(page, 'despues-04-propuesta-aprobada', false);
  await page.locator('[data-cx-descartar="comp:2026-12:bmw:2"]').click();
  await expect(page.locator('.cx-p2')).toHaveCount(1);
  expect(st.pedidos.find((p) => p.accion === 'competencia_descartar')).toMatchObject({ ref: 'comp:2026-12:bmw:2' });
});

test('Competencia · «Pedir un post así» en una propuesta usa competencia_usar y abre Crear', async ({ page }) => {
  const st = await studio(page);
  await page.locator('.cx-p2').nth(1).locator('[data-cx-usar]').click();
  await page.locator('#hdHoja [data-hd-crear]').click();   // (M2 · 23:27) primero la hoja del detalle
  await expect(page).toHaveURL(/#\/crear/);
  expect(st.pedidos.find((p) => p.accion === 'competencia_usar')).toMatchObject({ ref: 'comp:2026-12:bmw:2', para: 'post' });
});

test('Competencia · BMW: lo mismo filtrado; MINI y DIOR dicen «Falta decidir a quién mirar» con un solo botón', async ({ page }) => {
  const st = await studio(page);
  await elegirMarca(page, 'BMW');
  await expect(page.locator('.cx-concl')).toContainText('@bmw.ecuador publica más que todos');
  await expect(page.locator('.cx-faltan')).toHaveCount(0);
  await sinDesborde(page);
  await captura(page, 'despues-05-bmw');
  await elegirMarca(page, 'MINI');
  await expect(page.locator('.cx-def h2')).toHaveText('Falta decidir a quién mirar.');
  await expect(page.locator('.cx-def button')).toHaveCount(1);
  await expect(page.locator('.cx-g')).toHaveCount(0);
  await page.locator('.cx-def [data-cx-proponer]').click();
  await page.locator('#cxSugTx').fill('Marca uno, marca dos');
  await page.locator('#stDialogo button', { hasText: 'Enviar' }).click();
  await expect.poll(() => st.pedidos.filter((p) => p.accion === 'competencia_sugerir').length).toBe(1);
  expect(st.pedidos.find((p) => p.accion === 'competencia_sugerir')).toMatchObject({ marca: 'MINI', texto: 'Marca uno, marca dos' });
  await sinDesborde(page);
  await captura(page, 'despues-06-mini-por-definir');
  await elegirMarca(page, 'DIOR');
  await expect(page.locator('.cx-def')).toContainText('@alvarezbarbaec');
});

// (C3 · 10-dic) El detalle es compacto (pedido de Matías del 9-dic, 23:54): los mismos datos, con el desglose detrás de ⓘ.
test('Competencia · abajo y plegado: el detalle por competidor conserva el índice v3, la cuenta global de referencia y la nota completa', async ({ page }) => {
  await studio(page);
  await page.locator('details.cx-det summary', { hasText: 'Detalle por competidor' }).click();
  const audi = page.locator('.cxd', { hasText: '@audi_ecuador' });
  await expect(audi.locator('.cxd-k')).toContainText('~110 anuncios activos');
  await audi.locator('.cxd-i > summary').click();
  await expect(audi.locator('.cxd-i ul')).toContainText('sin dato de lugares');
  await expect(audi.locator('.cxd-i ul')).toContainText('Cuenta global @audi');
  await expect(audi.locator('.cxd-i ul')).toContainText('5 en detalle');
  await page.locator('.cx-nota1 summary').click();
  await expect(page.locator('.cx-nota')).toContainText('Cuánto invierte la competencia en anuncios.');
  await sinDesborde(page);
  await captura(page, 'despues-07-detalle-abierto');
});

test('Competencia · una portada vencida se ve como ícono y la publicación igual se abre', async ({ page }) => {
  const d = ver(); d.competidores[2].organico.galeria[0].portada = null;
  await studio(page, { datos: d });
  const t1 = page.locator('.cx-g').first();
  await expect(t1.locator('.cx-g-img')).toHaveClass(/sin/);
  await t1.locator('.cx-g-img').click();
  await expect(page.locator('#cxVisor iframe')).toHaveAttribute('src', /DfqCoapDWuo/);
});

test('Competencia · con acceso de lectura se ve todo, pero sin botones que cambien algo', async ({ page }) => {
  await studio(page, { rol: 'lector' });
  await expect(page.locator('.cx-g')).toHaveCount(8);
  await expect(page.locator('[data-cx-asi], [data-cx-adasi], [data-cx-aprobar], [data-cx-descartar], [data-cx-proponer]')).toHaveCount(0);
});

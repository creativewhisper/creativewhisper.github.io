// C5 · 12-dic-2026 · Studio → Competencia, más simple (pedido de Matías, 12-dic 12:21: «En la pestaña de competencia… que primero
// salga lo que les funcionó este mes y lo demás… más sencillo para comunicar al cliente sin tanto texto»). Antes C4 (11-dic) ponía
// primero los anuncios; ahora, a 1366 (pc) y a 390 (cel):
// · lo primero es lo que les funcionó este mes (las imágenes con «Hacer una así»), y se ve sin bajar; en el celular, en una tira;
// · después sus anuncios: 4 tarjetas cortas (2 que llevan más tiempo y 2 nuevas, de competidores distintos), cada una con el
//   competidor, «170 días» o «Nuevo», el titular, la oferta si hay, «Hacer un ad así» y «Ver el anuncio»; el resto en el detalle;
// · su marca frente a la competencia, «Ideas para responder» (sin propuestas no hay bloque), las otras marcas y lo plegado;
// · fuera de la vista: la línea de fechas, la presión, los subtítulos de grupo y las notas de fuente;
// · en el detalle, cada competidor sigue empezando por sus anuncios; «Hacer un ad así» abre la hoja y sigue en «Crear un ad»;
// · tú, usted e inglés; quien solo lee no tiene los botones de hacer.
// Datos: competencia-c3-datos.json (competencia_vista de Álvarez Barba del 10-dic, más Ducati y Harley-Davidson). Las respuestas del
// servidor se simulan: no se crea ningún ad ni pieza, no se gastan créditos y no se aprueba nada.

import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';

const D = JSON.parse(readFileSync(new URL('./competencia-c3-datos.json', import.meta.url)));
const portada = (id) => `https://scontent.cdninstagram.com/v/prueba-${id}.jpg`;
const conPortadas = (o) => (o ? { ...o, galeria: (o.galeria || []).map((g) => ({ ...g, portada: portada(g.id) })) } : o);
const copia = (x) => JSON.parse(JSON.stringify(x));
const ver = (trato) => { const { _nota, ...d } = copia(D); return { ...d, trato, competidores: d.competidores.map((c) => ({ ...c, organico: conPortadas(c.organico) })), propias: d.propias.map(conPortadas) }; };
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mN8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg==', 'base64');
const MARCAS = D.marcas;
const adsVer = { listo_db: true, mes: '2026-12-01', hoy: '2026-12-11', marcas: MARCAS, trato: 'tu', modo_demo: true, ejemplo: false, ads: [], descartados: [], puedo: { editar: true, aprobar: true },
  por_marca: MARCAS.map((m) => ({ marca: m, tope: 1000, comprometido: 0, restante: 1000, uso_pct: 0, por_aprobar: 0 })) };

async function studio(page, { trato = 'tu', plan = 'empresas', rol = 'dueno', lang = 'es', mod = (d) => d } = {}) {
  const st = { pedidos: [] };
  await page.route(/https:\/\/[a-z0-9.-]+\.cdninstagram\.com\//, (r) => r.fulfill({ body: PNG, contentType: 'image/png' }));
  await page.route('https://www.instagram.com/**', (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html><body>Visor de Instagram (simulado)</body>' }));
  await page.route('**/functions/v1/agente-*', (r) => r.fulfill({ json: {} }));
  await page.route('**/functions/v1/mercado-cliente', (r) => { st.pedidos.push('mercado:' + (r.request().postDataJSON() || {}).accion); return r.fulfill({ json: { activo: false, imagenes: true, permiso_fotos: true, tarifa: { imagen_ia: 2, pieza: 3 } } }); });
  await page.addInitScript(() => { sessionStorage.setItem('cw-cuenta-token', 'a'.repeat(32)); });
  await page.route('**/functions/v1/cuenta-cliente', async (r) => { const b = r.request().postDataJSON() || {};
    await r.fulfill({ json: b.accion === 'inicio' ? { cuenta: { nombre: 'Álvarez Barba', etapa: 'activa', trato, modo_demo: true }, usuario: { nombre: 'Gerencia', rol }, plan: { nombre: plan === 'empresas' ? 'Empresas' : 'Completo', plan }, plan_tope: plan === 'empresas', conexiones: [], panel: { token: 'b'.repeat(32) }, consumo: { total: null, usados: 40, restantes: null, nivel: 'sin_tope' } }
      : b.accion === 'arranque' ? { terminado: true, paso: 6, pasos: [] } : b.accion === 'panel_token' ? { token: 'b'.repeat(32) } : {} }); });
  await page.route('**/functions/v1/panel-cliente', async (r) => { const b = r.request().postDataJSON() || {}; st.pedidos.push(b.accion);
    if (b.accion === 'posts') return r.fulfill({ json: { posts: [], yo: { rol, puede_editar: rol !== 'lector', puede_aprobar: rol !== 'lector' }, horas: null, cierre: null, producciones: [] } });
    if (b.accion === 'marcas') return r.fulfill({ json: { marcas: MARCAS, yo: 'u:7', uso: [] } });
    if (b.accion === 'avisos') return r.fulfill({ json: { avisos: [], no_leidos: 0, yo: { rol }, push: { disponible: false } } });
    if (b.accion === 'competencia_ver') return r.fulfill({ json: mod(ver(trato)) });
    if (b.accion === 'ads_ver') return r.fulfill({ json: { ...adsVer, trato } });
    if (b.accion === 'producciones') return r.fulfill({ json: { producciones: [], marcas: [], sedes: [], puedo: { pedir: true }, trato } });
    return r.fulfill({ json: {} });
  });
  await page.goto(`/panel/?lang=${lang}#/competencia`);
  await expect(page.locator('#cxAds')).toBeVisible({ timeout: 20_000 });
  return st;
}
async function sinDesborde(page) { const a = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]); expect(a[0], 'nada se sale de la pantalla').toBeLessThanOrEqual(a[1] + 1); }
const elegirMarca = (page, m) => page.evaluate((x) => Marcas.elegir(x), m);
// Lo que hay en la columna de Competencia, en el orden de la página: un nombre por bloque.
const bloques = (page) => page.evaluate(() => [...document.querySelector('.cxc-main').children].map((e) =>
  e.id === 'cxFun' ? 'funciono' : e.id === 'cxAds' ? 'anuncios' : e.classList.contains('cx-top') ? 'linea' : e.classList.contains('cx-frente') ? 'frente'
    : e.classList.contains('cx-ideas') ? 'propuestas' : e.classList.contains('cx-faltan') ? 'otras' : e.classList.contains('cx-pleg') ? 'plegado' : e.className || e.tagName));
const arriba = async (loc) => (await loc.boundingBox()).y;
// Lo que se ve sin abrir nada (todo menos lo plegado de abajo).
const vista = (page) => page.locator('.cxc-main > :not(.cx-pleg)');

test('Competencia · lo primero es lo que les funcionó este mes y se ve sin bajar; después los anuncios y lo demás, en orden', async ({ page }) => {
  await studio(page);
  const vh = page.viewportSize().height;
  await expect(page.locator('#cxFun h2')).toHaveText('Lo que les funcionó este mes');
  expect(await bloques(page)).toEqual(['funciono', 'anuncios', 'frente', 'frente', 'propuestas', 'otras', 'plegado']);
  // Sin bajar: el título y la primera imagen están en la primera pantalla.
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
  expect(await arriba(page.locator('#cxFun h2'))).toBeLessThan(vh);
  expect(await arriba(page.locator('#cxFun .cx-g-img').first()), 'la primera imagen se ve al abrir').toBeLessThan(vh - 60);
  // En el orden de la página: lo que les funcionó < sus anuncios < su marca frente a la competencia < ideas < detalle.
  const ys = [];
  for (const sel of ['#cxFun', '#cxAds', '.cx-frente', '.cx-resp2', '#cxDet']) ys.push(await arriba(page.locator(sel).first()));
  expect([...ys].sort((a, b) => a - b)).toEqual(ys);
  // Menos texto a la vista: sin la línea de fechas, sin la presión, sin subtítulos de grupo y sin notas de fuente fuera de lo plegado.
  await expect(page.locator('.cx-top')).toHaveCount(0);
  await expect(page.locator('#cxAds .cx-pmini, #cxAds .cx-sub')).toHaveCount(0);
  await expect(vista(page).locator('.cx-fuente, .cx-bar-n')).toHaveCount(0);
  await sinDesborde(page);
});

test('Competencia · lo que les funcionó: 8 imágenes con «Hacer una así»; en el celular, en una tira que se desliza', async ({ page }) => {
  await studio(page);
  const g = page.locator('#cxFun .cx-g');
  await expect(g).toHaveCount(8);
  await expect(page.locator('#cxFun [data-cx-asi]')).toHaveCount(8);
  await expect(g.first()).toContainText('Porsche');
  await expect(page.locator('#cxFun .cx-s-a')).toHaveText('Toca una para verla');
  const gal = page.locator('#cxFun .cx-gal');
  if (page.viewportSize().width < 500) {
    expect(await gal.evaluate((e) => getComputedStyle(e).display)).toBe('flex');
    expect(await gal.evaluate((e) => e.scrollWidth > e.clientWidth + 10), 'la tira se desliza').toBe(true);
    // Los anuncios quedan cerca: el título de los anuncios está a menos de dos pantallas.
    expect(await arriba(page.locator('#cxAds h2'))).toBeLessThan(page.viewportSize().height * 2);
  } else {
    expect(await gal.evaluate((e) => getComputedStyle(e).display)).toBe('grid');
  }
  await sinDesborde(page);
});

test('Competencia · sus anuncios: 4 tarjetas cortas (2 que llevan más tiempo y 2 nuevos), y el resto a un toque', async ({ page }) => {
  await studio(page);
  const ads = page.locator('#cxAds');
  await expect(ads.locator('h2')).toHaveText('Los anuncios de tu competencia');
  await expect(ads.locator('.cx-s-a')).toHaveText('~155 activos · revisados el 9 dic');
  const c = ads.locator('.cx-ad2');
  await expect(c).toHaveCount(4);
  // De a uno por competidor: Audi y Porsche (los que llevan más tiempo), Volvo y Mercedes-Benz (los nuevos).
  expect(await c.locator('.cx-ad2-q b').allInnerTexts()).toEqual(['Audi', 'Porsche', 'Volvo', 'Mercedes-Benz']);
  const a1 = c.first();
  await expect(a1.locator('.cx-ad2-q .cxc-av')).toBeVisible();
  await expect(a1.locator('.cx-ad2-q .mk-tg')).toHaveText('BMW');   // «Todas» con varias marcas: dice con cuál compite
  await expect(a1.locator('.cx-ad2-n')).toHaveText('170 días');
  await expect(a1.locator('.cx-ad2-n')).toHaveClass(/largo/);
  await expect(a1.locator('.cx-ad2-n')).toHaveAttribute('title', 'Activo desde el 22 jun');
  await expect(a1.locator('h4')).toHaveText('All New Audi Q5');
  await expect(a1.locator('a', { hasText: 'Ver el anuncio' })).toHaveAttribute('href', 'https://www.facebook.com/ads/library/?id=4613847318837468');
  await expect(c.nth(2).locator('.cx-ad2-n')).toHaveText('Nuevo');
  await expect(c.nth(2).locator('.cx-ad2-o')).toHaveText('Una noche en Mashpi Lodge');
  // Cada tarjeta: el titular, como mucho la oferta y los dos botones. Sin el mensaje, el llamado ni la fecha escrita.
  for (let i = 0; i < 4; i++) {
    const t = c.nth(i);
    await expect(t.locator('[data-cx-adasi]')).toHaveCount(1);
    await expect(t.locator('a', { hasText: 'Ver el anuncio' })).toHaveCount(1);
    await expect(t.locator('dl, .cx-ad2-d')).toHaveCount(0);
    expect(await t.locator('p').count()).toBeLessThanOrEqual(1);
    expect(await t.locator('.cx-ad2-q b').evaluate((b) => b.scrollWidth <= b.clientWidth + 1), 'el nombre del competidor se lee entero').toBe(true);
  }
  // «Ver los 20 anuncios» abre el detalle por competidor y lleva ahí.
  const mas = ads.locator('[data-cx-vertodos]');
  await expect(mas).toHaveText('Ver los 20 anuncios');
  await mas.click();
  await expect(page.locator('#cxDet')).toHaveAttribute('open', '');
  await expect.poll(async () => (await page.locator('#cxDet').boundingBox()).y).toBeLessThan(page.viewportSize().height / 2);
  // Con una marca elegida: sin la etiqueta de marca, y el mismo orden.
  await elegirMarca(page, 'BMW');
  await expect(page.locator('#cxAds .cx-ad2').first().locator('.mk-tg')).toHaveCount(0);
  expect((await bloques(page)).slice(0, 2)).toEqual(['funciono', 'anuncios']);
  // El panel de la derecha de C3 sigue (en el celular, su botón arriba).
  if (page.viewportSize().width < 700) await expect(page.locator('[data-cxc-hoja]')).toBeVisible();
  else await expect(page.locator('.cxc-panel')).toBeVisible();
  await sinDesborde(page);
});

test('Competencia · ideas para responder: título, texto corto y los tres botones; sin propuestas no hay bloque', async ({ page }) => {
  await studio(page);
  await expect(page.locator('.cx-ideas h2')).toHaveText('Ideas para responder');
  const p = page.locator('.cx-p2');
  await expect(p).toHaveCount(2);
  await expect(p.first().locator('h3')).toHaveText('BMW · el momento de la entrega');
  await expect(p.first().locator('[data-cx-aprobar]')).toHaveText(/Aprobar/);
  await expect(p.first().locator('[data-cx-usar]')).toHaveText(/Pedir un post así/);
  await expect(p.first().locator('[data-cx-descartar]')).toHaveText('No me interesa');
  await expect(page.locator('.cx-p2-q')).toHaveCount(0);
  await expect(page.locator('.cx-ideas')).not.toContainText('Revisada');
  await expect(page.locator('.cx-ideas')).not.toContainText('no pasó la revisión');
  // El texto se corta a 3 líneas.
  expect(await p.first().locator('> p').evaluate((e) => getComputedStyle(e).webkitLineClamp)).toBe('3');
  const p2 = await page.context().newPage();
  await studio(p2, { mod: (d) => ({ ...d, propuestas: [] }) });
  await expect(p2.locator('.cx-ideas')).toHaveCount(0);
  await expect(p2.locator('.cxc-main')).not.toContainText('Las propuestas llegan');
  await p2.close();
});

test('Competencia · en el detalle, cada competidor empieza por sus anuncios y la cuenta propia va al final', async ({ page }) => {
  await studio(page);
  await page.locator('details.cx-det summary', { hasText: 'Detalle por competidor' }).click();
  const audi = page.locator('.cxd', { hasText: '@audi_ecuador' });
  await expect(audi.locator('.cxd-ads')).toBeVisible();
  const orden = await audi.evaluate((el) => [...el.children].map((x) => (x.matches('header') ? 'cabeza' : x.classList.contains('cxd-ads') ? 'anuncios' : x.classList.contains('cxd-todos') ? 'ver-todos' : x.classList.contains('cxd-k') ? 'linea' : x.classList.contains('cxd-posts') ? 'posts' : x.className)));
  expect(orden).toEqual(['cabeza', 'anuncios', 'ver-todos', 'linea', 'posts']);
  expect(await arriba(audi.locator('.cxd-ads'))).toBeLessThan(await arriba(audi.locator('.cxd-k')));
  expect(await arriba(audi.locator('.cxd-k'))).toBeLessThan(await arriba(audi.locator('.cxd-posts')));
  await expect(audi.locator('.cxd-ads [data-cx-adasi]').first()).toBeVisible();
  // Sin anuncios (Ducati): la línea dice «Sin anuncios activos» primero.
  const ducati = page.locator('.cxd', { hasText: '@ducati.ecuador' });
  await expect(ducati.locator('.cxd-ads')).toHaveCount(0);
  await expect(ducati.locator('.cxd-k')).toContainText('Sin anuncios activos');
  // La cuenta propia, después de los competidores.
  const ids = await page.locator('.cxd-l > .cxd').evaluateAll((xs) => xs.map((x) => (x.classList.contains('propia') ? 'propia' : 'competidor')));
  expect(ids.indexOf('propia')).toBeGreaterThan(ids.lastIndexOf('competidor'));
  await sinDesborde(page);
});

for (const plan of ['empresas', 'completo']) {
  const empresas = plan === 'empresas';
  test(`Competencia · «Hacer un ad así» abre la hoja del detalle${empresas ? ' con «Agendar una producción» (Empresas)' : ' sin «Agendar» (suscripción)'} y sigue en «Crear un ad»`, async ({ page }) => {
    const st = await studio(page, { plan });
    await page.locator('#cxAds [data-cx-adasi]').first().click();
    const h = page.locator('dialog#hdHoja');
    await expect(h).toBeVisible();
    await expect(h.locator('#hdTit')).toHaveText('Hacer un ad así');
    await expect(h).toContainText('Audi · All New Audi Q5');
    await expect(h).toContainText('Preparar el ad no usa créditos');
    await expect(h.locator('[data-hd-prod]')).toHaveCount(empresas ? 1 : 0);
    if (page.viewportSize().width < 500) expect((await h.boundingBox()).width).toBeGreaterThanOrEqual(page.viewportSize().width - 1);
    // Cancelar no hace nada.
    await h.locator('.hd-bot button', { hasText: 'Cancelar' }).click();
    await expect(h).toBeHidden();
    await expect(page).toHaveURL(/#\/competencia/);
    // Seguir: «Crear un ad» con el anuncio como referencia escrita y el detalle.
    await page.locator('#cxAds [data-cx-adasi]').first().click();
    await h.locator('#hdDetalle').fill('con el X3 en blanco');
    await h.locator('[data-hd-crear]').click();
    await expect(page).toHaveURL(/#\/ads/);
    const ped = page.locator('#adnPedido');
    await expect(ped).toHaveValue(/Un ad como «All New Audi Q5», que otra marca tiene activo desde el 22 jun/);
    await expect(ped).toHaveValue(/sin copiar su texto ni nombrar a esa marca\. Referencia: https:\/\/www\.facebook\.com\/ads\/library\/\?id=4613847318837468/);
    await expect(ped).toHaveValue(/Detalle: con el X3 en blanco/);
    if (empresas) {   // «Agendar una producción»: Producción ya llena con la referencia y el detalle.
      await page.goto('/panel/?lang=es&b=1#/competencia');
      await expect(page.locator('#cxAds')).toBeVisible({ timeout: 20_000 });
      await page.locator('#cxAds [data-cx-adasi]').first().click();
      await h.locator('#hdDetalle').fill('en el showroom');
      await h.locator('[data-hd-prod]').click();
      await expect(page).toHaveURL(/#\/produccion/);
      await expect(page.locator('#prDet')).toHaveValue('en el showroom');
      await expect(page.locator('#prRefs')).toContainText('De Competencia');
    }
    // Nada se pidió al servidor: ni un ad, ni una pieza, ni una producción.
    expect(st.pedidos.filter((a) => ['ad_crear', 'ad_preparar', 'agendar_produccion', 'mercado:recrear'].includes(a))).toEqual([]);
  });
}

test('Competencia · de usted y en inglés, el mismo orden y los textos de cada trato', async ({ page }) => {
  await studio(page, { trato: 'usted' });
  await expect(page.locator('#cxAds h2')).toHaveText('Los anuncios de su competencia');
  await expect(page.locator('.cx-frente h2').first()).toHaveText('Su marca frente a la competencia');
  await expect(page.locator('#cxFun .cx-s-a')).toHaveText('Toque una para verla');
  expect((await bloques(page)).slice(0, 3)).toEqual(['funciono', 'anuncios', 'frente']);
  await page.locator('#cxAds [data-cx-adasi]').first().click();
  await expect(page.locator('#hdHoja')).toContainText('nada sale sin su aprobación');
  await page.locator('#hdHoja .hd-bot button', { hasText: 'Cancelar' }).click();
  // De tú (AB desde el 11-dic) en otra página.
  const p2 = await page.context().newPage();
  await studio(p2, { trato: 'tu' });
  await expect(p2.locator('.cx-frente h2').first()).toHaveText('Tu marca frente a la competencia');
  await expect(p2.locator('#cxFun .cx-s-a')).toHaveText('Toca una para verla');
  await p2.locator('#cxAds [data-cx-adasi]').first().click();
  await expect(p2.locator('#hdHoja')).toContainText('nada sale sin tu aprobación');
  await p2.close();
  // En inglés.
  const p3 = await page.context().newPage();
  await studio(p3, { lang: 'en' });
  await expect(p3.locator('#cxFun h2')).toHaveText('What worked for them this month');
  await expect(p3.locator('#cxAds h2')).toHaveText("Your competitors' ads");
  await expect(p3.locator('#cxAds .cx-ad2-n').first()).toHaveText('170 days');
  await expect(p3.locator('#cxAds .cx-ad2-n').nth(2)).toHaveText('New');
  await expect(p3.locator('#cxAds [data-cx-vertodos]')).toHaveText('See all 20 ads');
  await expect(p3.locator('.cx-ideas h2')).toHaveText('Ideas to respond');
  await expect(p3.locator('#cxAds [data-cx-adasi]').first()).toHaveText(/Make an ad like it/);
  await expect(p3.locator('#cxAds .cx-ad2').first().locator('a')).toHaveText(/View the ad/);
  expect((await bloques(p3)).slice(0, 2)).toEqual(['funciono', 'anuncios']);
  await sinDesborde(p3);
  await p3.close();
});

test('Competencia · con acceso de lectura se ve lo mismo, con «Ver el anuncio» y sin botones de hacer', async ({ page }) => {
  await studio(page, { rol: 'lector' });
  expect((await bloques(page)).slice(0, 2)).toEqual(['funciono', 'anuncios']);
  await expect(page.locator('#cxAds .cx-ad2')).toHaveCount(4);
  await expect(page.locator('[data-cx-adasi], [data-cx-asi], [data-cx-aprobar]')).toHaveCount(0);
  await expect(page.locator('#cxAds .cx-ad2 a', { hasText: 'Ver el anuncio' })).toHaveCount(4);
  await expect(page.locator('#cxAds [data-cx-vertodos]')).toHaveCount(1);
});

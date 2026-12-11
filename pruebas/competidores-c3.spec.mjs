// C3 · 10-dic-2026 · Studio → Competencia: «Sus competidores» a la derecha (se amplía y se minimiza; hoja desde abajo en el celular),
// agregar (con la comprobación y el tope de Mercado), pausar, quitar y deshacer; Empresas y suscripción; usted y tú. Y el detalle por
// competidor compacto (pedido de Matías del 9-dic, 23:54): la línea de 5 segundos, los posts en grande, lo de fondo detrás de ⓘ y
// ningún bloque vacío.
// Datos: competencia-c3-datos.json (competencia_vista de Álvarez Barba del 10-dic, más Ducati y Harley-Davidson). Las respuestas del
// servidor se simulan: no se agrega ni se quita ningún competidor real. CAPTURAS=<carpeta> guarda las capturas.
import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';

const D = JSON.parse(readFileSync(new URL('./competencia-c3-datos.json', import.meta.url)));
const portada = (id) => `https://scontent.cdninstagram.com/v/prueba-${id}.jpg`;
const conPortadas = (o) => (o ? { ...o, galeria: (o.galeria || []).map((g) => ({ ...g, portada: portada(g.id) })) } : o);
const copia = (x) => JSON.parse(JSON.stringify(x));
function ver(cambios = {}) {
  const { _nota, ...d } = copia(D);
  return { ...d, competidores: d.competidores.map((c) => ({ ...c, organico: conPortadas(c.organico) })), propias: d.propias.map(conPortadas), ...cambios };
}
const COLORES = ['#3A3F47', '#8A5A00', '#2C7E74', '#6B6259', '#1C69D4', '#A33', '#556', '#774'];
const svg = (id) => `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="500"><rect width="400" height="500" fill="${COLORES[Number(id) % COLORES.length]}"/><text x="200" y="250" font-family="sans-serif" font-size="28" fill="#fff" text-anchor="middle">portada ${id}</text></svg>`;
const captura = async (page, nombre, loc = null) => { if (!process.env.CAPTURAS) return; await page.waitForTimeout(400); const p = `${process.env.CAPTURAS}/${nombre}-${page.viewportSize().width}.png`; if (loc) { await loc.scrollIntoViewIfNeeded(); const b = await loc.boundingBox(), y = await page.evaluate(() => window.scrollY); await page.screenshot({ path: p, fullPage: true, clip: { x: b.x, y: b.y + y, width: b.width, height: b.height } }); } else await page.screenshot({ path: p, fullPage: false }); };
async function sinDesborde(page) { const a = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]); expect(a[0], 'nada se sale de la pantalla').toBeLessThanOrEqual(a[1] + 1); }
const esCel = (page) => page.viewportSize().width < 700;

// Studio con la pestaña, con un servidor simulado que recuerda lo que se agrega, pausa o quita.
async function studio(page, { datos = ver(), rol = 'dueno', trato = 'usted', plan = 'empresas', lleno = false, lento = false } = {}, hash = '#/competencia') {
  const st = { pedidos: [], datos };
  if (trato !== 'usted') datos.trato = 'tu';
  await page.route(/https:\/\/[a-z0-9.-]+\.cdninstagram\.com\//, (r) => { const id = (r.request().url().match(/prueba-(\d+)/) || [])[1] || '0'; return r.fulfill({ contentType: 'image/svg+xml', body: svg(id) }); });
  await page.route('https://www.instagram.com/**', (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html><body>Visor de Instagram (simulado)</body>' }));
  await page.route('**/functions/v1/agente-*', (r) => r.fulfill({ json: {} }));
  await page.route('**/functions/v1/mercado-cliente', (r) => r.fulfill({ json: { activo: false, imagenes: true, permiso_fotos: true, tarifa: { imagen_ia: 2, pieza: 3 } } }));
  await page.addInitScript(() => { sessionStorage.setItem('cw-cuenta-token', 'a'.repeat(32)); });
  await page.route('**/functions/v1/cuenta-cliente', async (r) => { const b = r.request().postDataJSON() || {};
    await r.fulfill({ json: b.accion === 'inicio' ? { cuenta: { nombre: 'Álvarez Barba', etapa: 'activa', trato, modo_demo: true }, usuario: { nombre: 'Gerencia', rol }, plan: { nombre: plan === 'empresas' ? 'Empresas' : 'Pro', plan }, plan_tope: plan === 'empresas', conexiones: [], panel: { token: 'b'.repeat(32) }, consumo: { total: null, usados: 40, restantes: null, nivel: 'sin_tope' } }
      : b.accion === 'arranque' ? { terminado: true, paso: 6, pasos: [] } : b.accion === 'panel_token' ? { token: 'b'.repeat(32) } : {} }); });
  let sec = 900;
  await page.route('**/functions/v1/panel-cliente', async (r) => { const b = r.request().postDataJSON() || {}; st.pedidos.push(b); const G = st.datos.gestion;
    if (b.accion === 'posts') return r.fulfill({ json: { posts: [], yo: { rol, puede_editar: rol !== 'lector', puede_aprobar: rol !== 'lector' }, horas: null, cierre: null, producciones: [] } });
    if (b.accion === 'marcas') return r.fulfill({ json: { marcas: D.marcas, yo: 'u:7', uso: [] } });
    if (b.accion === 'avisos') return r.fulfill({ json: { avisos: [], no_leidos: 0, yo: { rol }, push: { disponible: false } } });
    if (b.accion === 'competencia_ver') { if (lento) { lento = false; await new Promise((ok) => setTimeout(ok, 2500)); } return r.fulfill({ json: copia(st.datos) }); }
    if (b.accion === 'competencia_agregar') {
      if (lleno && !b.cambiar_por) return r.fulfill({ status: 409, json: { error: 'Mercado ya lee 24 de 24 cuentas. Para sumar a Lleno, elija a quién reemplaza.', lleno: true, tope: 24, cuentas: 24, cambiables: [{ id: 4, nombre: 'Volvo', marca: 'BMW', libera: 1 }, { id: 15, nombre: 'Ducati', marca: 'BMW Motorrad', libera: 1 }] } });
      if (b.cambiar_por) G.lista = G.lista.filter((c) => c.id !== b.cambiar_por);
      const id = ++sec; G.lista.push({ id, nombre: b.nombre, marca: b.marca || 'BMW', usuario: String(b.instagram).replace(/^@/, ''), ig: 'comprobada', pausado: false, origen: 'cliente', entra_desde: G.empresas ? '2027-01-01' : null, en_revision: !G.empresas, anuncios: null, indice: null, avatar: null });
      return r.fulfill({ json: { ok: true, id, empresas: G.empresas, entra_desde: G.empresas ? '2027-01-01' : null, ig_estado: 'comprobada' } });
    }
    if (b.accion === 'competencia_competidor') { const c = G.lista.find((x) => x.id === b.id) || st.quitado;
      if (b.hacer === 'pausar') c.pausado = true; if (b.hacer === 'reanudar') c.pausado = false;
      if (b.hacer === 'quitar') { st.quitado = c; G.lista = G.lista.filter((x) => x.id !== b.id); }
      if (b.hacer === 'deshacer' && st.quitado) { G.lista.push(st.quitado); st.quitado = null; }
      return r.fulfill({ json: { ok: true } }); }
    if (b.accion === 'competencia_captura_leer') return r.fulfill({ json: { ok: true, lectura: { titular: 'Café a domicilio', mensaje: 'Entrega en el día', formato: 'imagen', lugares: [], versiones: 2, activo_desde: '2026-12-01', coincide: true, dudas: [] } } });
    if (b.accion === 'competencia_captura_guardar') return r.fulfill({ json: { ok: true, id: 77 } });
    if (b.accion === 'ads_ver') return r.fulfill({ json: { listo_db: false } });
    return r.fulfill({ json: {} });
  });
  await page.goto(`/panel/?lang=es${hash}`);
  await expect(page.locator('#cont h1')).toBeVisible({ timeout: 20_000 });
  if (hash === '#/competencia') await expect(page.locator('#cont h1')).toContainText('competencia');
  return st;
}
const elegirMarca = (page, m) => page.evaluate((x) => Marcas.elegir(x), m);
// La lista: en la computadora, la columna; en el celular, la hoja (se abre con el botón de arriba).
async function lista(page) {
  if (esCel(page)) { if (await page.locator('#cxcHoja[open]').count()) return page.locator('#cxcHoja'); await page.locator('[data-cxc-hoja]').click(); const h = page.locator('#cxcHoja'); await expect(h).toBeVisible(); return h; }
  const a = page.locator('.cxc-panel'); await expect(a).toBeVisible(); return a;
}

test('Sus competidores · a la derecha en la computadora (se minimiza y se recuerda), hoja desde abajo en el celular', async ({ page }) => {
  await studio(page);
  await elegirMarca(page, 'BMW');
  if (esCel(page)) {
    await expect(page.locator('.cxc-panel')).toBeHidden();
    await expect(page.locator('[data-cxc-hoja]')).toContainText('Sus competidores');
    const h = await lista(page);
    await expect(h.locator('.cxc-f')).toHaveCount(4);
    const caja = await h.boundingBox(); expect(caja.y + caja.height).toBeGreaterThan(page.viewportSize().height - 4);   // pegada abajo
    await captura(page, 'c3-01-panel-abierto');
    await h.locator('[data-cxc-cerrar]').first().click(); await expect(h).toBeHidden();
  } else {
    const a = page.locator('.cxc-panel'); await expect(a).toBeVisible();
    await expect(a.locator('h2')).toHaveText('Sus competidores');
    await expect(a.locator('.cxc-f')).toHaveCount(4);
    await expect(a.locator('.cxc-tope')).toHaveText(/24\/24/);
    // Un solo desplazamiento: la columna va fija con la página y no tiene barra propia.
    const s = await a.evaluate((x) => { const c = getComputedStyle(x); return { pos: c.position, ov: c.overflowY, sobra: x.scrollHeight - x.clientHeight }; });
    expect(s.pos).toBe('sticky'); expect(['visible', 'clip']).toContain(s.ov); expect(s.sobra).toBeLessThanOrEqual(1);
    await captura(page, 'c3-01-panel-abierto');
    await a.locator('[data-cxc-plegar]').click();
    await expect(page.locator('.cxc-lay')).toHaveClass(/min/);
    await expect(a.locator('.cxc-franja .cxc-fb')).toHaveCount(5);   // «+» y 4 avatares
    expect((await a.boundingBox()).width).toBeLessThan(80);
    await captura(page, 'c3-02-panel-minimizado');
    await page.reload(); await expect(page.locator('#cont h1')).toBeVisible();
    await expect(page.locator('.cxc-lay')).toHaveClass(/min/);   // se recuerda en este navegador
    await page.locator('[data-cxc-plegar]').click();
    await expect(page.locator('.cxc-lay')).not.toHaveClass(/min/);
  }
  // Con «Todas» y varias marcas, la lista se pliega por marca.
  await elegirMarca(page, '');
  const l = await lista(page);
  await expect(l.locator('.cxc-g')).toHaveCount(2);   // BMW y BMW Motorrad
  await sinDesborde(page);
});

test('Agregar · Empresas: pide nombre, Instagram y marca; entra a la revisión del mes siguiente', async ({ page }) => {
  const st = await studio(page);
  await elegirMarca(page, 'BMW');
  const l = await lista(page);
  await l.locator('[data-cxc-agregar]').first().click();
  const d = page.locator('#cxcAgregar'); await expect(d).toBeVisible();
  await expect(d.locator('select[name=marca]')).toHaveValue('BMW');   // la marca del filtro
  await expect(d).toContainText('enero');
  await d.locator('[type=submit]').click();
  await expect(d.locator('.cxc-err')).toContainText('Complete');   // de usted
  await d.locator('[name=nombre]').fill('Jaguar');
  await d.locator('[name=instagram]').fill('@jaguar_ec');
  await d.locator('summary').click(); await d.locator('[name=web]').fill('jaguar.ec');
  await captura(page, 'c3-03-agregar');
  await d.locator('[type=submit]').click();
  await expect(d).toBeHidden();
  const p = st.pedidos.find((x) => x.accion === 'competencia_agregar');
  expect(p).toMatchObject({ nombre: 'Jaguar', instagram: '@jaguar_ec', marca: 'BMW', web: 'jaguar.ec' });
  await expect(page.locator('.toast')).toContainText('Entra a la revisión de enero');
  const l2 = await lista(page);
  await expect(l2.locator('.cxc-f', { hasText: 'Jaguar' })).toContainText('Desde enero');
  await sinDesborde(page);
});

test('Agregar · Mercado lleno: ofrece cambiarlo por uno de la lista y no quita nada solo', async ({ page }) => {
  const st = await studio(page, { lleno: true });
  await elegirMarca(page, 'BMW');
  const l = await lista(page);
  await l.locator('[data-cxc-agregar]').first().click();
  const d = page.locator('#cxcAgregar');
  await d.locator('[name=nombre]').fill('Lleno'); await d.locator('[name=instagram]').fill('lleno.ec');
  await d.locator('[type=submit]').click();
  await expect(d.locator('h3')).toHaveText('Mercado está lleno');
  await expect(d.locator('.cxc-lleno')).toContainText('24/24');
  await expect(d.locator('.cxc-cambio label')).toHaveCount(2);
  const ok = d.locator('[type=submit]'); await expect(ok).toBeDisabled();
  expect(st.pedidos.filter((x) => x.accion === 'competencia_competidor')).toHaveLength(0);
  await captura(page, 'c3-04-tope-lleno');
  await d.locator('.cxc-cambio label', { hasText: 'Volvo' }).click();
  await ok.click(); await expect(d).toBeHidden();
  expect(st.pedidos.filter((x) => x.accion === 'competencia_agregar').pop()).toMatchObject({ nombre: 'Lleno', cambiar_por: 4 });
});

test('Pausar, quitar (con confirmación) y deshacer', async ({ page }) => {
  const st = await studio(page);
  await elegirMarca(page, 'BMW');
  let l = await lista(page);
  await l.locator('.cxc-f', { hasText: 'Porsche' }).locator('[data-cxc-menu]').click();
  await page.locator('.cxc-menu [data-cxc-hacer=pausar]').click();
  await expect(page.locator('.cxc-toast')).toContainText('Porsche: en pausa.');
  expect(st.pedidos.filter((x) => x.accion === 'competencia_competidor').pop()).toMatchObject({ id: 3, hacer: 'pausar' });
  await page.locator('.cxc-toast .cxc-dh').click();
  await expect.poll(() => st.pedidos.filter((x) => x.accion === 'competencia_competidor').pop()?.hacer).toBe('reanudar');
  l = await lista(page);
  await l.locator('.cxc-f', { hasText: 'Volvo' }).locator('[data-cxc-menu]').click();
  await page.locator('.cxc-menu [data-cxc-hacer=quitar]').click();
  const dlg = page.locator('#stDialogo'); await expect(dlg).toContainText('¿Quitar a Volvo?');
  await dlg.locator('button[value=cancelar]').click();
  expect(st.pedidos.filter((x) => x.hacer === 'quitar')).toHaveLength(0);   // cancelar no quita
  await l.locator('.cxc-f', { hasText: 'Volvo' }).locator('[data-cxc-menu]').click();
  await page.locator('.cxc-menu [data-cxc-hacer=quitar]').click();
  await dlg.locator('button[value=si]').click();
  await expect(page.locator('.cxc-toast')).toContainText('Volvo: quitado.');
  await expect(l.locator('.cxc-f', { hasText: 'Volvo' })).toHaveCount(0);
  await page.locator('.cxc-toast .cxc-dh').click();
  await expect.poll(() => st.pedidos.filter((x) => x.accion === 'competencia_competidor').pop()?.hacer).toBe('deshacer');
  await expect(l.locator('.cxc-f', { hasText: 'Volvo' })).toHaveCount(1);
});

test('Suscripción y de tú: «Tus competidores», sin la revisión de CW y con «Subir captura de un anuncio»', async ({ page }) => {
  const datos = ver(); datos.gestion.empresas = false; datos.gestion.tope = 24;
  const st = await studio(page, { datos, trato: 'tu', plan: 'pro' });
  await elegirMarca(page, 'BMW');
  const l = await lista(page);
  await expect(l.locator('h2')).toHaveText('Tus competidores');
  await l.locator('[data-cxc-agregar]').first().click();
  const d = page.locator('#cxcAgregar');
  await expect(d).toContainText('próxima lectura'); await expect(d).not.toContainText('revisión de anuncios');
  await d.locator('[type=submit]').click(); await expect(d.locator('.cxc-err')).toContainText('Completa');   // de tú
  await d.locator('[data-cxc-cerrar]').first().click();
  await l.locator('.cxc-f', { hasText: 'Audi' }).locator('[data-cxc-menu]').click();
  await page.locator('.cxc-menu [data-cxc-hacer=captura]').click();
  const c = page.locator('#cxcCaptura'); await expect(c).toBeVisible();
  await c.locator('[name=img]').setInputFiles({ name: 'ad.png', mimeType: 'image/png', buffer: Buffer.from('89504e470d0a1a0a' + '00'.repeat(200), 'hex') });
  await c.locator('[name=enlace]').fill('https://www.facebook.com/ads/library/?id=123456789');
  await c.locator('[type=submit]').click();
  await expect(c.locator('[name=titular]')).toHaveValue('Café a domicilio');
  await c.locator('[type=submit]').click(); await expect(c).toBeHidden();
  expect(st.pedidos.find((x) => x.accion === 'competencia_captura_guardar')).toMatchObject({ competidor_id: 2, enlace: 'https://www.facebook.com/ads/library/?id=123456789', activo_desde: '2026-12-01' });
});

test('Quien solo lee ve la lista, pero sin agregar ni el menú', async ({ page }) => {
  await studio(page, { rol: 'lector' });
  const l = await lista(page);
  await expect(l.locator('.cxc-f').first()).toBeVisible();
  await expect(l.locator('[data-cxc-agregar]')).toHaveCount(0);
  await expect(l.locator('[data-cxc-menu]')).toHaveCount(0);
});

test('Detalle por competidor · la línea de 5 segundos, los posts en grande, ⓘ plegado y ningún bloque vacío', async ({ page }) => {
  await studio(page);
  await elegirMarca(page, 'BMW');
  await page.locator('#cxDet > summary').click();
  const audi = page.locator('#cxd-2');
  await expect(audi.locator('.cxd-k')).toContainText('anuncios activos');
  await expect(audi.locator('.cxd-k')).toContainText('presión');
  await expect(audi.locator('.cxd-k')).toContainText('estimación');
  await expect(audi.locator('.cxd-k')).toContainText('su mejor post');
  await expect(audi.locator('.cxd-posts .cx-g-img')).toHaveCount(4);
  await expect(audi.locator('.cxd-i ul')).toBeHidden();   // el desglose, detrás de ⓘ
  await expect(audi.locator('p')).toHaveCount(await audi.locator('.cx-ad2 p').count());   // ningún párrafo fuera de los anuncios
  await audi.locator('.cxd-posts .cx-g-img').first().click();
  await expect(page.locator('dialog[open]')).toBeVisible();   // el visor que ya existe
  await page.locator('dialog[open] [data-cx-cerrar]:visible').first().click();
  await captura(page, 'c3-05-detalle-audi', audi);
  // Desde la lista: lleva al detalle.
  if (!esCel(page)) { await page.locator('.cxc-ancho [data-cxc-ir="1"]').click(); await expect(page.locator('#cxd-1')).toBeInViewport(); }
  await elegirMarca(page, 'BMW Motorrad');
  await expect(page.locator('#cxd-15')).toBeVisible();   // el detalle sigue abierto al cambiar de marca
  const harley = page.locator('#cxd-6'), ducati = page.locator('#cxd-15');
  await expect(harley.locator('.cxd-k')).toHaveText('Sin anuncios activos');
  await expect(harley.locator('.cxd-posts, .cxd-ads')).toHaveCount(0);   // sin datos, sin cajas
  await expect(ducati.locator('.cxd-posts .cx-g-img')).toHaveCount(4);
  await expect(ducati.locator('.cxd-ads')).toHaveCount(0);
  // Sin huecos grandes: cada tarjeta mide lo que su contenido.
  const alto = await harley.evaluate((x) => x.getBoundingClientRect().height); expect(alto).toBeLessThan(160);
  await captura(page, 'c3-06-detalle-motorrad', page.locator('#cxDet'));
  await sinDesborde(page);
});

// Pedido de Matías (10-dic, 00:09): lo nuevo también está en la app del celular, dentro de «Más secciones» / «More sections»,
// aunque la hoja se abra antes de que termine de cargar la pestaña. En español y en inglés (cambiando el idioma desde la hoja).
test('Celular · «Más secciones» → Competencia → Sus competidores, en español y en inglés', async ({ page }) => {
  test.skip(!esCel(page), 'solo en el celular');
  await studio(page, { lento: true }, '#/inicio');   // la pestaña tarda en contestar: la hoja se abre antes
  await page.locator('#navMas').click();
  const mas = page.locator('#navHoja'); await expect(mas).toBeVisible();
  const comp = mas.locator('a[href="#/competencia"]');
  await expect(comp).toHaveText(/Competencia/, { timeout: 10_000 });   // aparece aunque la hoja se abrió antes de saberlo
  await comp.click();
  await expect(page.locator('#cont h1')).toHaveText('Qué hace su competencia.');
  await page.locator('[data-cxc-hoja]').click();
  await expect(page.locator('#cxcHoja h2')).toHaveText('Sus competidores');
  await captura(page, 'c3-07-mas-es');
  await page.locator('#cxcHoja [data-cxc-cerrar]').first().click();
  // En inglés, desde la misma hoja «Más».
  await page.locator('#navMas').click();
  await page.locator('#navIdioma').click();
  await expect(page.locator('#cont h1')).toHaveText('What your competition does.', { timeout: 20_000 });
  await page.locator('#navMas').click();
  await expect(page.locator('#navHoja b').first()).toHaveText('More sections');
  await expect(page.locator('#navHoja a[href="#/competencia"]')).toHaveText(/Competition/);
  await page.locator('#navHoja a[href="#/competencia"]').click();
  await page.locator('[data-cxc-hoja]').click();
  const h = page.locator('#cxcHoja');
  await expect(h.locator('h2')).toHaveText('Your competitors');
  await expect(h.locator('[data-cxc-agregar]')).toContainText('Add competitor');
  await h.locator('[data-cxc-agregar]').click();
  await expect(page.locator('#cxcAgregar h3')).toHaveText('Add competitor');
  await captura(page, 'c3-08-mas-en');
  await sinDesborde(page);
});

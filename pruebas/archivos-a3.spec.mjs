// A3 · 10-dic-2026 · Mi cuenta → Archivos ordenado por carpetas y por marca (pedido de Matías del 9-dic, 23:47).
// Cubre, a 1366 y a 390, de tú y de usted: el filtro «Marca ▾» y la agrupación por marca en «Todas» (con «Sin marca» y
// «Asignar marca»); crear, renombrar y borrar una carpeta (los archivos vuelven a «Sin carpeta», con confirmación); mover un
// archivo arrastrándolo (computadora) y con presión larga + «Mover a» (celular); subir dentro de una carpeta (queda ahí y con
// la marca elegida); aceptar una carpeta sugerida; buscar por nombre; un solo desplazamiento; y todo en inglés sin recargar.
// El servidor se simula con estado: no se crea, mueve ni sube nada real.
import { test, expect as expectBase } from '@playwright/test';
// Con varias pruebas a la vez la máquina va lenta: cada espera tiene hasta 15 s.
const expect = expectBase.configure({ timeout: 15000 });
test.describe.configure({ timeout: 120000 });
import { archivos as base, marcas, IMG } from './archivos-a3-datos.mjs';

const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
const foto = async (page, nombre, info) => { if (process.env.CAPTURAS) await page.screenshot({ path: `${process.env.CAPTURAS}/${nombre}-${info.project.name === 'pc' ? 1366 : 390}.png`, fullPage: true }); };

// Un servidor de mentira con estado: carpetas, movimientos, marcas y subidas.
function servidor() {
  const st = { archivos: base(), carpetas: [], sig: 10, pedidos: [] };
  const sug = () => { const s = []; const v = st.archivos.filter((f) => !f.carpeta_id && f.tipo === 'video'); if (v.length >= 3 && !st.carpetas.some((c) => c.nombre === 'Videos' && !c.marca)) s.push({ clave: 'tipo:video', nombre: 'Videos', marca: null, n: v.length, ids: v.map((f) => f.id) });
    const ix = st.archivos.filter((f) => !f.carpeta_id && f.marca === 'BMW' && /^iX3/.test(f.titulo)); if (ix.length >= 3 && !st.carpetas.some((c) => c.nombre === 'iX3')) s.push({ clave: 'modelo:iX3', nombre: 'iX3', marca: 'BMW', n: ix.length, ids: ix.map((f) => f.id) }); return s; };
  const r = {
    archivos: () => ({ archivos: st.archivos, almacenamiento: { bytes: 52428800, limite_bytes: null }, carpetas: st.carpetas.map((c) => ({ ...c, n: st.archivos.filter((f) => f.carpeta_id === c.id).length })), marcas: marcas(), sugerencias: sug(), yo: 'u:7', con_carpetas: true }),
    carpeta_crear: (b) => { if (st.carpetas.some((c) => c.nombre.toLowerCase() === b.nombre.toLowerCase() && (c.marca || null) === (b.marca || null))) return { __status: 409, json: { error: 'Ya hay una carpeta con ese nombre.' } }; const c = { id: ++st.sig, nombre: b.nombre, marca: b.marca || null }; st.carpetas.push(c); return { ok: true, carpeta: c }; },
    carpeta_cambiar: (b) => { const c = st.carpetas.find((x) => x.id === b.id); if (b.nombre) c.nombre = b.nombre; if ('marca' in b) c.marca = b.marca || null; return { ok: true }; },
    carpeta_borrar: (b) => { const n = st.archivos.filter((f) => f.carpeta_id === b.id).length; st.archivos.forEach((f) => { if (f.carpeta_id === b.id) f.carpeta_id = null; }); st.carpetas = st.carpetas.filter((c) => c.id !== b.id); return { ok: true, sin_carpeta: n }; },
    archivos_mover: (b) => { let n = 0; st.archivos.forEach((f) => { if (b.ids.includes(f.id)) { f.carpeta_id = b.carpeta_id; n++; } }); return { ok: true, movidos: n, carpeta_id: b.carpeta_id }; },
    archivos_marca: (b) => { let n = 0; st.archivos.forEach((f) => { if (b.ids.includes(f.id)) { f.marca = b.marca; n++; } }); return { ok: true, cambiados: n, marca: b.marca }; },
    carpeta_sugerida: (b) => { const s = sug().find((x) => x.clave === b.clave && (x.marca || null) === (b.marca || null)); const c = { id: ++st.sig, nombre: s.nombre, marca: s.marca }; st.carpetas.push(c); st.archivos.forEach((f) => { if (s.ids.includes(f.id)) f.carpeta_id = c.id; }); return { ok: true, carpeta: c, movidos: s.ids.length }; },
    archivo_subir: (b) => { const f = { id: 900 + st.archivos.length, tipo: 'foto', marca: b.marca ?? null, titulo: b.nombre, nombre: b.nombre.replace(/\.\w+$/, ''), carpeta_id: b.carpeta_id ?? null, en_uso: 0, origen: 'cw', url: IMG + 'nueva.jpg' }; st.archivos.unshift(f); return { ok: true, id: f.id }; },
  };
  return { st, r };
}

async function abrir(page, { usted = false, idioma = 'es', srv = servidor() } = {}) {
  await page.addInitScript(() => { sessionStorage.setItem('cw-cuenta-token', 'a'.repeat(32)); });
  await page.route('https://ejemplo.test/**', (r) => r.fulfill({ body: PNG, contentType: 'image/png' }));
  await page.route('**/functions/v1/cuenta-cliente', async (rt) => { const b = rt.request().postDataJSON() || {}; srv.st.pedidos.push({ a: b.accion, b });
    const j = b.accion === 'inicio' ? { cuenta: { nombre: 'Álvarez Barba', etapa: 'activa', slug: 'alvarez-barba', ...(usted ? { trato: 'usted' } : {}) }, usuario: { nombre: 'Prueba', rol: 'admin' }, plan: { nombre: 'Empresas' }, conexiones: [], panel: { token: 'b'.repeat(32) }, consumo: {}, resumen: {} }
      : srv.r[b.accion] ? srv.r[b.accion](b) : b.accion === 'marcas_logos' ? { activo: false, marcas: [] } : {};
    if (j && j.__status) return rt.fulfill({ status: j.__status, json: j.json });
    await rt.fulfill({ json: j }); });
  await page.route('**/functions/v1/panel-cliente', (r) => r.fulfill({ json: {} }));
  await page.route('**/functions/v1/agente-*', (r) => r.fulfill({ json: {} }));
  await page.goto(`/cuenta/?lang=${idioma}#archivos`);
  await page.evaluate(() => document.querySelector('#tabs button[data-v="archivos"]')?.click());
  await expect(page.locator('#caRaiz .ca-grupo').first()).toBeVisible();
  return srv;
}
const sinDesborde = async (page) => expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(1);
// Un solo desplazamiento: dentro de Archivos nada tiene su propio scroll.
const unSoloScroll = async (page) => expect(await page.evaluate(() => [...document.querySelectorAll('#caRaiz, #caRaiz *')].filter((e) => { const s = getComputedStyle(e); return /(auto|scroll)/.test(s.overflowY) && e.scrollHeight > e.clientHeight + 2; }).map((e) => e.className))).toEqual([]);

for (const usted of [false, true]) {
  const de = usted ? 'de usted' : 'de tú';
  test(`Archivos (${de}): «Todas» agrupa por marca con su logo, «Sin marca» se asigna a un toque y «Marca ▾» filtra`, async ({ page }, info) => {
    const srv = await abrir(page, { usted });
    const ca = page.locator('#caRaiz');
    // En «Todas»: un grupo por marca, en el orden de la cuenta, y «Sin marca» al final.
    await expect(ca.locator('.ca-grupo')).toHaveCount(6);
    await expect(ca.locator('.ca-grupo .ca-gcab > span:not(.ca-av)').first()).toHaveText('BMW');
    await expect(ca.locator('.ca-grupo').last()).toContainText('Sin marca');
    await expect(ca.locator('.ca-grupo[data-grupo="BMW"] .ca-f')).toHaveCount(19);
    await expect(ca.locator('.ca-grupo[data-grupo="BMW"] .ca-av')).toBeVisible();
    await expect(ca.locator('.ca-sug')).toContainText('iX3');                                   // carpetas sugeridas, no impuestas
    expect(srv.st.carpetas).toHaveLength(0);
    await unSoloScroll(page); await sinDesborde(page);
    await foto(page, 'a3-por-marca', info);
    // «Sin marca» → «Asignar marca» (los dos de una vez).
    await ca.locator('.ca-grupo').last().locator('select[data-marca-ids]').selectOption('MINI');
    await expect.poll(() => srv.st.pedidos.find((p) => p.a === 'archivos_marca')?.b).toMatchObject({ ids: [600, 601], marca: 'MINI' });
    await expect(ca.locator('.ca-grupo')).toHaveCount(5);
    // «Marca ▾» → BMW: solo BMW, con su color, y queda recordada para Studio (misma clave).
    await ca.locator('#caMarca').click();
    await ca.locator('.ca-menu button', { hasText: 'BMW Motorrad' }).waitFor();
    await ca.locator('.ca-menu button:has(span:text-is("BMW"))').click();
    await expect(ca.locator('#caMarca')).toContainText('BMW');
    await expect(ca.locator('.ca-grupo')).toHaveCount(0);
    await expect(ca.locator('.ca-grid .ca-f')).toHaveCount(19);
    expect(await page.evaluate(() => localStorage.getItem('dw-marca:u:7'))).toBe('BMW');
    expect(await ca.evaluate((e) => getComputedStyle(e).getPropertyValue('--ca-ac').trim())).toBe('#1C69D4');
    await expect(page.locator('.ca-migas')).toContainText('BMW');
    // Buscar por nombre.
    await ca.locator('#caBuscar').fill('x5');
    await expect(ca.locator('.ca-res')).toContainText('4');
    await expect(ca.locator('.ca-grid .ca-f')).toHaveCount(4);
  });

  test(`Archivos (${de}): crear, renombrar y borrar una carpeta; los archivos vuelven a «Sin carpeta»`, async ({ page }, info) => {
    const srv = await abrir(page, { usted });
    const ca = page.locator('#caRaiz');
    await ca.locator('#caNueva').click();
    const d = page.locator('#dlg');
    await expect(d.locator('h2')).toHaveText('Nueva carpeta');
    await d.locator('#caNom').fill('Lanzamiento iX3');
    await d.locator('#caCm').selectOption('BMW');
    await d.locator('button[type=submit]').click();
    await expect.poll(() => srv.st.carpetas).toEqual([{ id: 11, nombre: 'Lanzamiento iX3', marca: 'BMW' }]);
    const car = ca.locator('.ca-carpeta[data-carpeta="11"]');
    await expect(car).toContainText('Lanzamiento iX3');
    // Una carpeta con el mismo nombre en la misma marca: el aviso se ve en el diálogo.
    await ca.locator('#caNueva').click(); await d.locator('#caNom').fill('lanzamiento ix3'); await d.locator('#caCm').selectOption('BMW'); await d.locator('button[type=submit]').click();
    await expect(d.locator('#caDlgErr')).toBeVisible(); await d.locator('[data-cerrar]').click();
    // Renombrar desde el menú de la carpeta.
    await car.locator('[data-c-menu]').click();
    await ca.locator('.ca-menu button', { hasText: usted ? /Renombrar/ : /Renombrar/ }).click();
    await d.locator('#caNom').fill('iX3 · lanzamiento');
    await d.locator('button[type=submit]').click();
    await expect.poll(() => srv.st.carpetas[0].nombre).toBe('iX3 · lanzamiento');
    // Mover dos archivos con «Elegir varios» + «Mover a ▾».
    await ca.locator('#caElegir').click();
    await ca.locator('[data-abrir="431"]').click(); await ca.locator('[data-abrir="432"]').click();
    await expect(ca.locator('.ca-sel')).toContainText('2');
    await ca.locator('[data-mover-sel]').click();
    await ca.locator('.ca-menu button', { hasText: 'iX3 · lanzamiento' }).click();
    await expect.poll(() => srv.st.pedidos.find((p) => p.a === 'archivos_mover')?.b).toEqual(expect.objectContaining({ ids: [431, 432], carpeta_id: 11 }));
    // Dentro de la carpeta: migas «Marca › Carpeta».
    await ca.locator('[data-abrir-carpeta="11"]').click();
    await expect(page.locator('.ca-migas')).toContainText('iX3 · lanzamiento');
    await expect(ca.locator('.ca-grid .ca-f')).toHaveCount(2);
    await unSoloScroll(page); await sinDesborde(page);
    await foto(page, 'a3-carpeta', info);
    // Borrar: confirma antes y dice que los archivos no se borran.
    await ca.locator('[data-c-borrar="11"]').click();
    await expect(d).toContainText(usted ? 'no se borran' : 'no se borran');
    expect(srv.st.pedidos.some((p) => p.a === 'carpeta_borrar')).toBe(false);
    await d.locator('[data-conf="si"]').click();
    await expect.poll(() => srv.st.carpetas.length).toBe(0);
    expect(srv.st.archivos.filter((f) => [431, 432].includes(f.id)).map((f) => f.carpeta_id)).toEqual([null, null]);
    expect(srv.st.archivos).toHaveLength(base().length);                                       // ningún archivo se borró
    await expect(ca.locator('#caAviso')).toContainText('Sin carpeta');
  });
}

test('Archivos: mover un archivo (arrastrando en la computadora; con presión larga y «Mover a» en el celular)', async ({ page }, info) => {
  const srv = servidor(); srv.st.carpetas.push({ id: 5, nombre: 'Countryman', marca: 'MINI' });
  await abrir(page, { srv });
  const ca = page.locator('#caRaiz');
  if (info.project.name === 'pc') {
    // (un archivo de la primera fila: el que se arrastra y la carpeta están a la vista a la vez)
    await ca.locator('.ca-f[data-f="432"]').dragTo(ca.locator('.ca-carpeta[data-carpeta="5"]'));
    await expect.poll(() => srv.st.pedidos.find((p) => p.a === 'archivos_mover')?.b).toEqual(expect.objectContaining({ ids: [432], carpeta_id: 5 }));
    await expect(ca.locator('.ca-carpeta[data-carpeta="5"] small')).toHaveText('1');
    // Y de vuelta a «Sin carpeta» soltándolo en la miga de la raíz.
    await ca.locator('[data-abrir-carpeta="5"]').click();
    await ca.locator('.ca-f[data-f="432"]').dragTo(ca.locator('[data-ir-raiz]'));
    await expect.poll(() => srv.st.archivos.find((f) => f.id === 432).carpeta_id).toBe(null);
  } else {
    const b = ca.locator('[data-abrir="448"]'); await b.scrollIntoViewIfNeeded();
    const box = await b.boundingBox();
    await b.dispatchEvent('pointerdown', { pointerType: 'touch', clientX: box.x + 20, clientY: box.y + 20, isPrimary: true });
    await page.waitForTimeout(650);
    await b.dispatchEvent('pointerup', { pointerType: 'touch', clientX: box.x + 20, clientY: box.y + 20, isPrimary: true });
    const h = page.locator('#caHoja');
    await expect(h).toBeVisible();
    await expect(h.locator('#caHojaL')).toBeVisible();                                      // «Mover a» ya abierto
    await foto(page, 'a3-mover', info);
    await h.locator('#caHojaL button', { hasText: 'Countryman' }).click();
    await expect.poll(() => srv.st.archivos.find((f) => f.id === 448).carpeta_id).toBe(5);
  }
  await foto(page, info.project.name === 'pc' ? 'a3-mover' : 'a3-celular', info);
  await sinDesborde(page);
});

test('Archivos: subir dentro de una carpeta deja el archivo ahí y con la marca de la carpeta; la carpeta sugerida se acepta y se deshace', async ({ page }) => {
  const srv = servidor(); srv.st.carpetas.push({ id: 6, nombre: 'Showroom', marca: null });
  await abrir(page, { srv });
  const ca = page.locator('#caRaiz');
  // Marca DIOR + carpeta general «Showroom» → el archivo nuevo queda en Showroom y con la marca DIOR.
  await ca.locator('#caMarca').click(); await ca.locator('.ca-menu button', { hasText: 'DIOR' }).click();
  await ca.locator('[data-abrir-carpeta="6"]').click();
  await expect(page.locator('.ca-migas')).toContainText('DIOR');
  await expect(page.locator('.ca-migas')).toContainText('Showroom');
  await ca.locator('#caArch').setInputFiles({ name: 'evento-dior.png', mimeType: 'image/png', buffer: PNG });
  await expect.poll(() => srv.st.pedidos.find((p) => p.a === 'archivo_subir')?.b).toEqual(expect.objectContaining({ carpeta_id: 6, marca: 'DIOR', nombre: 'evento-dior.png' }));
  await expect(ca.locator('.ca-grid .ca-f')).toHaveCount(1);
  await expect(ca.locator('#caAviso')).toContainText('Showroom');
  // Volver a «Todas» y aceptar la sugerencia «Videos» (se crea con un toque y se puede deshacer).
  await ca.locator('[data-ir-raiz]').click();
  await ca.locator('#caMarca').click(); await ca.locator('.ca-menu button').first().click();
  await ca.locator('[data-sug="tipo:video"]').click();
  await expect.poll(() => srv.st.carpetas.some((c) => c.nombre === 'Videos')).toBe(true);
  await expect(ca.locator('[data-deshacer]')).toBeVisible();
  await ca.locator('[data-deshacer]').click();
  await expect.poll(() => srv.st.carpetas.some((c) => c.nombre === 'Videos')).toBe(false);
  // Ocultar una sugerencia: no vuelve (para esta persona).
  await ca.locator('[data-sug-no="modelo:iX3@BMW"]').click();
  await expect(ca.locator('[data-sug="modelo:iX3"]')).toHaveCount(0);
});

test('Archivos en inglés: al cambiar el idioma sin recargar no queda texto en español', async ({ page }) => {
  const srv = servidor(); srv.st.carpetas.push({ id: 7, nombre: 'Countryman', marca: 'MINI' });
  await abrir(page, { srv });
  await page.locator('#idioma').click();
  const ca = page.locator('#caRaiz');
  await expect(ca.locator('#caBuscar')).toHaveAttribute('placeholder', 'Search by name');
  const txt = await ca.innerText();
  for (const p of ['Marca', 'Subir', 'Nueva carpeta', 'Sin marca', 'Sin carpeta', 'Tus fotos', 'Carpetas sugeridas', 'Elegir', 'Buscar', 'Asignar']) expect(txt, p).not.toContain(p);
  expect(txt).toContain('All'); expect(txt).toContain('No brand'); expect(txt).toContain('Upload');
  await ca.locator('#caNueva').click();
  await expect(page.locator('#dlg h2')).toHaveText('New folder');
});

test('Studio · «Crear un post» → elegir de Archivos usa las mismas carpetas', async ({ page }) => {
  const ped = [];
  await page.addInitScript(() => { sessionStorage.setItem('cw-cuenta-token', 'a'.repeat(32)); });
  await page.route('https://ejemplo.test/**', (r) => r.fulfill({ body: PNG, contentType: 'image/png' }));
  await page.route('**/functions/v1/agente-*', (r) => r.fulfill({ json: {} }));
  await page.route('**/functions/v1/cuenta-cliente', async (r) => { const b = r.request().postDataJSON() || {}; ped.push(b.accion);
    await r.fulfill({ json: b.accion === 'inicio' ? { cuenta: { nombre: 'Álvarez Barba', etapa: 'activa' }, usuario: { nombre: 'Gerencia', rol: 'dueno' }, plan: { nombre: 'Empresas' }, conexiones: [], panel: { token: 'b'.repeat(32) }, consumo: { total: 1000, usados: 40, restantes: 960 } }
      : b.accion === 'arranque' ? { terminado: true, paso: 6, pasos: [] } : b.accion === 'panel_token' ? { token: 'b'.repeat(32) }
      : b.accion === 'archivo_carpetas' ? { carpetas: [{ id: 3, nombre: 'Countryman', marca: 'MINI' }, { id: 4, nombre: 'Videos', marca: null }], medios: { 448: 3, 450: 3, 510: 4 } } : {} }); });
  await page.route('**/functions/v1/panel-cliente', async (r) => { const b = r.request().postDataJSON() || {};
    await r.fulfill({ json: b.accion === 'posts' ? { posts: [], yo: { rol: 'dueno', puede_editar: true, puede_aprobar: true }, producciones: [] } : b.accion === 'marcas' ? { marcas: ['BMW', 'MINI'], yo: 'u:7', uso: [] } : { ok: true } }); });
  const arch = [{ id: 510, tipo: 'video', nombre: 'MINI Countryman · recorrido', url: IMG + 'v510.mp4', marca: 'MINI', portada: { id: 511, url: IMG + 'm511.jpg' } },
    { id: 448, tipo: 'foto', nombre: 'MINI Countryman rojo · frente', url: IMG + 'm448.jpg', marca: 'MINI' }, { id: 450, tipo: 'foto', nombre: 'MINI Countryman rojo · 3/4', url: IMG + 'm450.jpg', marca: 'MINI' }, { id: 462, tipo: 'foto', nombre: 'MINI Cooper · perfil', url: IMG + 'm462.jpg', marca: 'MINI' }];
  await page.route('**/functions/v1/mercado-cliente', async (r) => { const b = r.request().postDataJSON() || {};
    await r.fulfill({ json: b.accion === 'estado' ? { activo: false } : b.accion === 'crear_opciones' ? { ia: false, productos: [], max_fotos: 10, tarifa: { pieza: 3, imagen_ia: 4 }, archivos: arch } : {} }); });
  await page.goto('/panel/?lang=es#/crear');
  await page.locator('#crArch').click();
  const a = page.locator('#crArchivos2');
  await expect(a.locator('[data-arch]')).toHaveCount(4);
  await expect(a.locator('[data-arch-carp]')).toHaveCount(4);                                  // Todas · Countryman · Videos · Sin carpeta
  expect(ped).toContain('archivo_carpetas');
  await a.locator('[data-arch-carp="3"]').click();
  await expect(a.locator('[data-arch]')).toHaveCount(2);
  await a.locator('[data-arch-carp="0"]').click();
  await expect(a.locator('[data-arch]')).toHaveCount(1);
  await a.locator('[data-arch-carp=""]').click();
  await expect(a.locator('[data-arch]')).toHaveCount(4);
  await sinDesborde(page);
});

test('Archivos · el asistente propone mover y lo hace con un toque («Sí, hacerlo»); la pestaña se pone al día sola', async ({ page }) => {
  const srv = servidor(); let vuelta = 0;
  const TAREA = { tipo: 'archivos', accion: 'mover', ids: [431, 432, 433], carpeta_id: null, carpeta_nombre: 'iX3', carpeta_marca: 'BMW', crear: true, marca: null, resumen: 'carpeta nueva «iX3» de BMW y 3 archivos → «iX3»' };
  srv.r.agente = (b) => {
    if (vuelta++ === 0) return { texto: 'Le propongo crear la carpeta «iX3» de BMW y mover ahí 3 fotos. Toque «Sí, hacerlo».', tarea: TAREA, tarjetas: [{ tipo: 'archivos', titulo: 'Mover 3 archivos a «iX3»', detalle: 'se crea la carpeta · BMW — No se borra nada.', etiqueta: 'Archivos', botones: [{ texto: 'Sí, hacerlo', decir: 'Sí, hágalo' }] }] };
    // El toque manda «Sí, hágalo» con la propuesta: el servidor hace lo propuesto y avisa el cambio.
    expect(b.mensajes.at(-1).texto).toBe('Sí, hágalo'); expect(b.tarea).toMatchObject({ tipo: 'archivos', ids: [431, 432, 433] });
    srv.r.carpeta_crear({ nombre: 'iX3', marca: 'BMW' }); srv.r.archivos_mover({ ids: [431, 432, 433], carpeta_id: srv.st.sig });
    return { texto: 'Listo: 3 archivos están en «iX3».', tarea: null, cambio: 'archivos', tarjetas: [{ tipo: 'archivos', titulo: 'Listo: 3 archivos están en «iX3».', etiqueta: 'Archivos' }] };
  };
  await abrir(page, { usted: true, srv });
  await expect(page.locator('#caRaiz .ca-carpeta')).toHaveCount(0);
  await page.waitForSelector('#aeAbrir', { state: 'attached' });
  if (!(await page.locator('#aeTexto').isVisible())) await page.locator('#aeAbrir:visible, #ayudaTab:visible').first().click();
  await page.locator('#aeTexto').fill('Ponga las fotos del iX3 en una carpeta'); await page.locator('#aeTexto').press('Enter');
  const tj = page.locator('.ae-tj', { hasText: 'Mover 3 archivos' });
  await expect(tj).toBeVisible();
  expect(srv.st.carpetas).toHaveLength(0);                                                    // la propuesta no cambia nada
  await tj.locator('[data-decir]').click();
  await expect(tj.locator('[data-decir]')).toBeDisabled();                                    // un solo toque
  await expect.poll(() => srv.st.carpetas.map((c) => c.nombre)).toEqual(['iX3']);
  await expect(page.locator('#caRaiz .ca-carpeta')).toHaveCount(1);                           // la pestaña se puso al día sola
  await expect(page.locator('#caRaiz .ca-carpeta')).toContainText('iX3');
});

// 8-dic-2026 · N3 · «Crear con lo archivado» (demo Álvarez Barba; sirve para todas las cuentas).
//   · «Crear un post»: además de subir, se eligen fotos y videos de Archivos (de la marca). Lo de Archivos no se borra al
//     quitarlo. Una foto (o la portada de un video) lleva el texto de la marca encima; el video va tal cual, como reel.
//   · «Crear un ad» (Studio → Ads): la persona escribe lo que quiere; se prepara el borrador, se pregunta lo que falta, se
//     elige la pieza, se dice el costo en créditos y el ad queda POR APROBAR dentro de lo que queda del mes de la marca.
// Las respuestas del servidor se simulan: no se llama a la IA, no se crea ningún ad ni se gasta nada.
import { test, expect } from '@playwright/test';
import { readFileSync, existsSync } from 'node:fs';

const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
const IMG = 'https://ejemplo.test/';
const IMGS = process.env.IMGS_PIEZAS || '';
const MARCAS = ['BMW', 'MINI', 'DIOR'];
const captura = async (page, nombre) => { if (process.env.CAPTURAS) await page.screenshot({ path: `${process.env.CAPTURAS}/${nombre}-${page.viewportSize().width}.png`, fullPage: true }); };
async function sinDesborde(page) { const a = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]); expect(a[0], 'nada se sale de la pantalla').toBeLessThanOrEqual(a[1] + 1); }
const ARCHIVOS = {
  DIOR: [{ id: 453, tipo: 'foto', nombre: 'DIOR Sauvage EDP · frasco', url: IMG + 'm453.jpg', marca: 'DIOR', orientacion: 'vertical' }, { id: 449, tipo: 'foto', nombre: 'DIOR Sauvage EDP · frasco con caja', url: IMG + 'm449.jpg', marca: 'DIOR' }, { id: 445, tipo: 'foto', nombre: 'Miss Dior EDP · frasco', url: IMG + 'm445.jpg', marca: 'DIOR' }],
  MINI: [{ id: 510, tipo: 'video', nombre: 'MINI Countryman · recorrido', url: IMG + 'v510.mp4', marca: 'MINI', portada: { id: 511, url: IMG + 'm511.jpg' } }, { id: 512, tipo: 'video', nombre: 'MINI Cooper · calle', url: IMG + 'v512.mp4', marca: 'MINI', portada: null },
    { id: 448, tipo: 'foto', nombre: 'MINI Countryman rojo · frente', url: IMG + 'm448.jpg', marca: 'MINI' }, { id: 450, tipo: 'foto', nombre: 'MINI Countryman rojo · 3/4', url: IMG + 'm450.jpg', marca: 'MINI' }],
};
const opciones = (marca) => ({ ia: true, permiso_fotos: true, ruta: 'escena', max_refs: 2, max_fotos: 10, max_opciones: 3, tarifa: { pieza: 3, imagen_ia: 4 }, marca: marca || null, video: { propio: true, ia: { disponible: false } },
  productos: (ARCHIVOS[marca] || []).filter((a) => a.tipo === 'foto').map((a) => ({ id: a.id, nombre: a.nombre, url: a.url, tipo: 'foto' })), archivos: marca ? ARCHIVOS[marca] || [] : [...ARCHIVOS.DIOR, ...ARCHIVOS.MINI] });
const adsVer = (extra = []) => ({ listo_db: true, mes: '2026-12-01', hoy: '2026-12-08', marcas: MARCAS, trato: 'usted', modo_demo: true, ejemplo: false, descartados: [],
  por_marca: [{ marca: 'BMW', tope: 1950, comprometido: 1690, restante: 260 }, { marca: 'MINI', tope: 850, comprometido: 650, restante: 200 }, { marca: 'DIOR', tope: 750, comprometido: 615, restante: 135 }].map((f) => ({ uso_pct: Math.round((100 * f.comprometido) / f.tope), por_aprobar: extra.filter((a) => a.marca === f.marca).length, listos: 0, activos: 1, pausados: 0, terminados: 0, descartados: 0, gastado_usd: null, resultados: null, usado_usd: null, usado_pct: null, ejemplo: null, nota: null, ...f })),
  ads: extra, conexion: { conectado: false, motivo: 'Su cuenta publicitaria todavía no está conectada: Meta está revisando el permiso de ads.' }, lanzar: { encendido: false, meta: 'sin_pedir', cuenta_anuncios: false, falta: ['Que Meta apruebe el permiso para crear ads (ads_management).'] }, puedo: { editar: true, aprobar: true, presupuesto: true } });
const PEDIDO = 'Open house de colores del Countryman este sábado, US$ 200';
const preparado = (b) => { const resp = (b.respuestas || []).length > 0;
  return { ok: true, pedido: b.pedido, respuestas: b.respuestas || [], marcas: MARCAS, puedo: { editar: true, aprobar: true },
    borrador: { marca: b.marca || 'MINI', titulo: 'Open house de colores del Countryman', confirmar: resp ? [] : ['hora', 'sede'], avisos: [],
      texto: resp ? 'Este sábado, venga a conocer los colores del MINI Countryman en nuestro open house. Lo esperamos de 10:00 a 16:00 en el showroom MINI de Cumbayá. Escríbanos y reserve su visita.' : 'Este sábado, venga a conocer los colores del MINI Countryman en nuestro open house. Lo esperamos a las [confirmar: hora] en [confirmar: sede]. Escríbanos y reserve su visita.',
      publico: { edad: '18 a 54', lugar: 'Quito', intereses: ['MINI'], texto: 'Personas en Quito de 25 a 54 años interesadas en MINI y en SUV compactos.' }, objetivo: 'mensajes', destino: 'whatsapp', inicio: '2026-12-09', dias: b.dias || 4, fin: '2026-12-12', presupuesto_usd: b.presupuesto_usd ?? 200, diario_usd: 50, evento: '2026-12-12' },
    preguntas: resp ? [] : [{ campo: 'hora', pregunta: '¿A qué hora empieza el open house?' }, { campo: 'lugar', pregunta: '¿En qué sede será?' }],
    presupuesto: { marca: 'MINI', tope: 850, restante: 200, cabe: true, aviso: null, puede_subir: true },
    piezas: [{ id: 159, titulo: 'MINI Countryman: espacio para todo', estado: 'aprobado', formato: 'Post', video: false, imagen: IMG + 'p159.jpg' }],
    archivos: ARCHIVOS.MINI.filter((a) => a.tipo === 'foto').map((a) => ({ id: a.id, nombre: a.nombre, imagen: a.url })),
    costo: { ad: 0, pieza_existente: 0, foto_archivos: 0, imagen_nueva: 7, imagen_nueva_ok: true, creditos: { restantes: 960, total: 1000 }, texto: 'Crear el ad no usa créditos.' } }; };

async function studio(page, { hash = '#/crear', mercado = {}, panel = {}, cuenta = {}, rol = 'dueno' } = {}) {
  const st = { pedidos: [], ads: [] };
  page.on('dialog', (d) => { throw new Error('ventana del navegador: ' + d.message()); });
  await page.addInitScript(() => { sessionStorage.setItem('cw-cuenta-token', 'a'.repeat(32)); });
  await page.route('https://ejemplo.test/**', (r) => { const f = IMGS && `${IMGS}/${r.request().url().split('/').pop()}`; return f && existsSync(f) ? r.fulfill({ body: readFileSync(f), contentType: 'image/jpeg' }) : r.fulfill({ body: PNG, contentType: 'image/png' }); });
  await page.route('**/functions/v1/agente-*', (r) => r.fulfill({ json: {} }));
  await page.route('**/functions/v1/cuenta-cliente', async (r) => { const b = r.request().postDataJSON() || {}; st.pedidos.push({ a: 'cuenta:' + b.accion, b });
    const x = typeof cuenta[b.accion] === 'function' ? cuenta[b.accion](b) : cuenta[b.accion];
    await r.fulfill({ json: x ?? (b.accion === 'inicio' ? { cuenta: { nombre: 'Álvarez Barba', etapa: 'activa' }, usuario: { nombre: 'Gerencia', rol }, plan: { nombre: 'Empresas' }, conexiones: [], panel: { token: 'b'.repeat(32) }, consumo: { total: 1000, usados: 40, restantes: 960 } }
      : b.accion === 'arranque' ? { terminado: true, paso: 6, pasos: [] } : b.accion === 'panel_token' ? { token: 'b'.repeat(32) } : b.accion === 'archivo_subir' ? { ok: true, id: 900 } : {}) }); });
  await page.route('**/functions/v1/panel-cliente', async (r) => { const b = r.request().postDataJSON() || {}; st.pedidos.push({ a: 'panel:' + b.accion, b });
    const x = typeof panel[b.accion] === 'function' ? panel[b.accion](b, st) : panel[b.accion];
    if (x && x.__status) return r.fulfill({ status: x.__status, json: x.json });
    if (x) return r.fulfill({ json: x });
    if (b.accion === 'posts') return r.fulfill({ json: { posts: [], yo: { rol, puede_editar: rol !== 'lector', puede_aprobar: rol === 'dueno' }, horas: null, cierre: null, producciones: [] } });
    if (b.accion === 'marcas') return r.fulfill({ json: { marcas: MARCAS, yo: 'u:7', uso: [] } });
    if (b.accion === 'avisos') return r.fulfill({ json: { avisos: [], no_leidos: 0, yo: { rol }, push: { disponible: false } } });
    if (b.accion === 'ads_ver') return r.fulfill({ json: adsVer(st.ads) });
    if (b.accion === 'ad_preparar') return r.fulfill({ json: preparado(b) });
    if (b.accion === 'ad_crear') { const a = { id: 70 + st.ads.length, marca: b.marca, post_id: b.post_id ?? null, origen: 'crear', estado: 'por_aprobar', titulo: b.titulo, por_que: `Lo pidió (Gerencia) en «Crear un ad»: «${b.pedido}».`, publico: b.publico, texto: b.texto, confirmar: [], avisos: [],
        presupuesto_usd: b.presupuesto_usd, dias: b.dias, diario_usd: b.presupuesto_usd / b.dias, mes: '2026-12-01', objetivo: b.objetivo, destino: b.destino, inicio: b.inicio, fin: '2026-12-12', imagen: b.medio_id ? IMG + `m${b.medio_id}.jpg` : IMG + `p${b.post_id}.jpg`,
        pieza: b.post_id ? { id: b.post_id, titulo: 'MINI Countryman: espacio para todo', estado: 'aprobado' } : null, foto_archivos: !!b.medio_id, gastado_usd: null, resultados: null, demo: false, ejemplo: null };
      st.ads.unshift(a); return r.fulfill({ json: { ok: true, id: a.id, estado: 'por_aprobar' } }); }
    return r.fulfill({ json: { ok: true } }); });
  await page.route('**/functions/v1/mercado-cliente', async (r) => { const b = r.request().postDataJSON() || {}; st.pedidos.push({ a: b.accion, b });
    const x = typeof mercado[b.accion] === 'function' ? mercado[b.accion](b, st) : mercado[b.accion];
    if (x && x.__status) return r.fulfill({ status: x.__status, json: x.json });
    await r.fulfill({ json: x ?? (b.accion === 'estado' ? { activo: false } : b.accion === 'crear_opciones' ? opciones(b.marca) : {}) }); });
  await page.goto(`/panel/?lang=es${hash}`);
  return st;
}
const de = (st, a) => st.pedidos.filter((x) => x.a === a);

test('Crear un post · una foto de Archivos de la marca, con el texto de la marca encima; lo de Archivos no se borra', async ({ page }) => {
  let vueltas = 0;
  const st = await studio(page, { mercado: { crear_post: { ok: true, post: 170, formato: 'Post', estado: 'preparando', con_plantilla: true }, crear_estado: () => ({ estado: ++vueltas >= 1 ? 'en_cola' : 'armando', post: 170 }) } });
  await page.locator('#crDesc').fill('Sauvage para regalar en Navidad: elegante y directo.');
  await expect(page.locator('#crArch')).toHaveText(/Elegir de Archivos/);
  await expect(page.locator('#crArchivos2')).toHaveCount(0);                                  // el selector empieza cerrado
  await page.locator('[data-crmarca="DIOR"]').click();
  await expect.poll(() => de(st, 'crear_opciones').pop()?.b.marca).toBe('DIOR');             // la marca filtra lo de Archivos
  await page.locator('#crArch').click();
  const arch = page.locator('#crArchivos2');
  await expect(arch).toContainText('Sus Archivos · DIOR');   // (8-dic) esta cuenta es de usted (trato en ads_ver)
  await expect(arch.locator('[data-arch]')).toHaveCount(3);
  await expect(arch.locator('[data-arch="453"] img')).toHaveAttribute('src', /m453\.jpg/);
  await arch.locator('[data-arch="453"]').click();
  await expect(arch.locator('[data-arch="453"]')).toHaveAttribute('aria-pressed', 'true');
  await arch.locator('[data-arch="449"]').click();
  await expect(page.locator('.cr-medios .cr-f')).toHaveCount(2);
  await expect(page.locator('#crConTexto')).toHaveCount(0);                                   // con dos fotos es carrusel: va tal cual
  await page.locator('.cr-medios [data-quitar="1"]').click();                                 // se quita una: NO se borra de Archivos
  await expect(page.locator('.cr-medios .cr-f')).toHaveCount(1);
  expect(de(st, 'cuenta:archivo_borrar')).toHaveLength(0);
  await expect(page.locator('#crConTexto')).toBeChecked();                                    // una foto: con el texto de la marca, por defecto
  await expect(page.locator('.cr-texto')).toContainText('Con el texto de la marca encima');
  await sinDesborde(page); await captura(page, 'crear-post-archivos-dior');
  await page.locator('#crCrear').click();
  await expect.poll(() => de(st, 'crear_post')[0]?.b).toMatchObject({ modo: 'propio', medios: [453], plantilla: true, marca: 'DIOR', formato: 'post' });
  await expect.poll(() => de(st, 'crear_estado')[0]?.b.post).toBe(170);                       // espera a que se arme la plantilla
  await expect(page).toHaveURL(/#\/aprobar/, { timeout: 15000 });
  expect(de(st, 'cuenta:archivo_borrar')).toHaveLength(0);
  expect(de(st, 'cuenta:archivo_subir')).toHaveLength(0);                                     // no se volvió a subir nada
});

test('Crear un post · un video de Archivos va como reel con su portada guardada; sin marcar el texto, va tal cual', async ({ page }) => {
  const st = await studio(page, { mercado: { crear_post: { ok: true, post: 171, formato: 'Reel', estado: 'por_revisar', con_plantilla: false } } });
  await page.locator('#crDesc').fill('El Countryman recorre la ciudad: venga a conocerlo.');
  await page.locator('[data-crmarca="MINI"]').click();
  await page.locator('#crArch').click();
  const arch = page.locator('#crArchivos2');
  await expect(arch.locator('[data-arch="510"]')).toContainText('Video · MINI Countryman · recorrido');
  await expect(arch.locator('[data-arch="510"] .cr-a-play')).toHaveCount(1);
  await arch.locator('[data-arch="448"]').click();                                            // con una foto elegida, un video no entra
  await arch.locator('[data-arch="510"]').click();
  await expect(page.locator('#toast, .toast').first()).toContainText(/fotos o un solo video/);
  await arch.locator('[data-arch="448"]').click();                                            // se quita la foto y entra el video
  await arch.locator('[data-arch="510"]').click();
  await expect(page.locator('.cr-medios .cr-f')).toHaveCount(1);
  await expect(page.locator('.cr-medios .cr-f .cr-v')).toHaveCount(1);
  await expect(page.locator('.cr-medios .cr-f img')).toHaveAttribute('src', /m511\.jpg/);     // su portada guardada: no se baja el video
  await expect(page.locator('.cr-texto')).toContainText('El video va tal cual, como reel');
  await expect(page.locator('[data-fmt="historia"]')).toBeDisabled();
  await expect(page.locator('#crVideoIa')).toHaveCount(0);                                    // el video con IA todavía no está encendido
  await sinDesborde(page); await captura(page, 'crear-post-video-archivos');
  await page.locator('#crConTexto').uncheck();
  await page.locator('#crCrear').click();
  await expect.poll(() => de(st, 'crear_post')[0]?.b).toMatchObject({ modo: 'propio', medios: [510, 511], plantilla: false, marca: 'MINI' });
  await expect(page).toHaveURL(/#\/aprobar/);
  expect(de(st, 'crear_estado')).toHaveLength(0);
  expect(de(st, 'cuenta:archivo_borrar')).toHaveLength(0);                                    // ni el video ni su portada se borran
});

test('Crear un post · una cuenta sin nada en Archivos no ve el botón y todo sigue como antes', async ({ page }) => {
  const st = await studio(page, { mercado: { crear_opciones: { ia: false, productos: [], max_fotos: 10, tarifa: { pieza: 3, imagen_ia: 4 } }, crear_post: { ok: true, post: 172, formato: 'Post' } } });
  await expect(page.locator('#crElegir')).toContainText('Subir fotos o video');
  await expect(page.locator('#crArch')).toHaveCount(0);
  await expect(page.locator('#crCrear')).toHaveText('Crear el post');
  expect(st.pedidos.some((x) => x.a === 'crear_opciones')).toBe(true);
});

test('Crear un ad · pregunta lo que falta, dice el costo y lo que queda del mes, y queda por aprobar con su pieza', async ({ page }) => {
  const st = await studio(page, { hash: '#/ads', mercado: { crear_post: { ok: true, post: 173, formato: 'Post', estado: 'por_revisar', con_plantilla: true, ad: 70 } } });
  await expect(page.locator('#adNuevo')).toHaveCount(0);
  await page.locator('#adsCrear').click();
  const n = page.locator('#adNuevo');
  await expect(n).toContainText('¿Qué quiere anunciar?');                                     // de usted
  await expect(n).toContainText('no usa créditos ni gasta dinero');
  await n.locator('#adnPreparar').click();
  await expect(n.locator('.aviso.mal')).toContainText('Cuéntenos un poco más');               // vacío: no se llama al servidor
  expect(de(st, 'panel:ad_preparar')).toHaveLength(0);
  await n.locator('#adnPedido').fill(PEDIDO);
  await sinDesborde(page); await captura(page, 'crear-ad-1-pedido');
  await n.locator('#adnPreparar').click();
  await expect.poll(() => de(st, 'panel:ad_preparar')[0]?.b).toMatchObject({ pedido: PEDIDO });
  // El borrador: lo que falta se pregunta y queda marcado; el monto y los días salen del pedido.
  await expect(n.locator('#adnPreguntas')).toContainText('¿A qué hora empieza el open house?');
  await expect(n.locator('#adnPreguntas')).toContainText('No inventamos fechas, horas, precios ni promociones');
  await expect(n.locator('textarea[name="texto"]')).toHaveValue(/\[confirmar: hora\]/);
  await expect(n.locator('input[name="monto"]')).toHaveValue('200');
  await expect(n.locator('input[name="dias"]')).toHaveValue('4');
  await expect(n.locator('#adnCuenta')).toContainText('US$ 50 al día × 4 días = US$ 200');
  await expect(n.locator('#adnCuenta')).toContainText('del 9 al 12 de dic');
  await expect(n.locator('#adnCuenta')).toContainText('Quedan US$ 200 de US$ 850 de MINI este mes');
  await expect(n.locator('select[name="objetivo"]')).toHaveValue('mensajes');
  await expect(n.locator('select[name="destino"]')).toHaveValue('whatsapp');
  // La pieza: las que ya tiene y las fotos de Archivos; por defecto, la primera foto con el texto de la marca (0 créditos).
  await expect(n.locator('[data-adn-pz="pieza:159"]')).toContainText('MINI Countryman: espacio para todo');
  await expect(n.locator('[data-adn-pz="foto:448"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(n.locator('#adnCosto')).toContainText('Costo: 0 créditos');
  await expect(n.locator('#adnCosto')).toContainText('nada se lanza sin su aprobación');
  await n.locator('[data-adn-ia="1"]').click();                                               // imagen nueva con IA: dice su costo antes
  await expect(n.locator('#adnCosto')).toContainText('Costo: 7 créditos');
  await n.locator('[data-adn-ia="0"]').click();
  await captura(page, 'crear-ad-2-preguntas');
  // Responde lo que faltaba y actualiza: el texto ya no tiene nada por confirmar.
  await n.locator('[data-adn-resp="0"]').fill('De 10:00 a 16:00');
  await n.locator('[data-adn-resp="1"]').fill('Showroom MINI de Cumbayá');
  await n.locator('#adnActualizar').click();
  await expect.poll(() => de(st, 'panel:ad_preparar')[1]?.b).toMatchObject({ marca: 'MINI', presupuesto_usd: 200, dias: 4, respuestas: [{ pregunta: '¿A qué hora empieza el open house?', respuesta: 'De 10:00 a 16:00' }, { pregunta: '¿En qué sede será?', respuesta: 'Showroom MINI de Cumbayá' }] });
  await expect(n.locator('#adnPreguntas')).toHaveCount(0);
  await expect(n.locator('textarea[name="texto"]')).toHaveValue(/de 10:00 a 16:00 en el showroom MINI de Cumbayá/);
  await expect(n.locator('[data-adn-pz="foto:448"]')).toHaveAttribute('aria-pressed', 'true'); // la pieza elegida se conserva
  // Un monto que pasa lo que queda del mes no se manda.
  await n.locator('input[name="monto"]').fill('500'); await n.locator('input[name="monto"]').blur();
  await expect(n.locator('#adnCuenta')).toContainText('Pasa lo que queda');
  await n.locator('#adnCrear').click();
  await expect(n.locator('.aviso.mal')).toContainText('Pasa lo que queda del mes: quedan US$ 200 de US$ 850');
  expect(de(st, 'panel:ad_crear')).toHaveLength(0);
  await n.locator('input[name="monto"]').fill('200'); await n.locator('input[name="monto"]').blur();
  await sinDesborde(page); await captura(page, 'crear-ad-3-borrador');
  await n.locator('#adnCrear').click();
  await expect.poll(() => de(st, 'panel:ad_crear')[0]?.b).toMatchObject({ marca: 'MINI', presupuesto_usd: 200, dias: 4, inicio: '2026-12-09', objetivo: 'mensajes', destino: 'whatsapp', medio_id: 448, pedido: PEDIDO });
  expect(de(st, 'panel:ad_crear')[0].b.post_id).toBeUndefined();
  expect(de(st, 'panel:ad_crear')[0].b.respuestas).toHaveLength(2);
  // Su pieza se arma por el camino de «Crear un post», unida al ad.
  await expect.poll(() => de(st, 'crear_post')[0]?.b).toMatchObject({ modo: 'propio', medios: [448], plantilla: true, marca: 'MINI', ad: 70 });
  // El ad quedó POR APROBAR: nadie lo aprobó ni lo lanzó.
  await expect(page.locator('#adNuevo')).toHaveCount(0);
  const ad = page.locator('#ad-70');
  await expect(ad).toHaveAttribute('data-estado', 'por_aprobar');
  await expect(ad).toContainText('Su pedido');
  await expect(ad).toContainText('US$ 50 al día × 4 días = US$ 200');
  expect(st.pedidos.some((x) => ['panel:ad_aprobar', 'panel:ad_lanzar'].includes(x.a))).toBe(false);
  await sinDesborde(page); await captura(page, 'crear-ad-4-por-aprobar');
});

test('Crear un ad · con una pieza que ya existe no se arma otra; quien solo lee no ve el botón', async ({ page }) => {
  const st = await studio(page, { hash: '#/ads' });
  await page.locator('#adsCrear').click();
  const n = page.locator('#adNuevo');
  await n.locator('#adnPedido').fill(PEDIDO);
  await n.locator('[data-adn-marca="MINI"]').click();
  await n.locator('#adnPreparar').click();
  await expect.poll(() => de(st, 'panel:ad_preparar')[0]?.b.marca).toBe('MINI');
  await n.locator('[data-adn-pz="pieza:159"]').click();
  await expect(n.locator('.ad-n-ia')).toHaveCount(0);                                         // una pieza hecha no se rehace
  await expect(n.locator('#adnCosto')).toContainText('Costo: 0 créditos');
  await n.locator('#adnCrear').click();
  await expect.poll(() => de(st, 'panel:ad_crear')[0]?.b).toMatchObject({ post_id: 159, marca: 'MINI' });
  expect(de(st, 'panel:ad_crear')[0].b.medio_id).toBeUndefined();
  await expect(page.locator('#ad-70')).toContainText('Pieza de referencia');
  await page.waitForTimeout(300);
  expect(de(st, 'crear_post')).toHaveLength(0);
});

test('Crear un ad · quien solo lee no lo ve', async ({ page }) => {
  await studio(page, { hash: '#/ads', rol: 'lector', panel: { ads_ver: { ...adsVer(), puedo: { editar: false, aprobar: false, presupuesto: false } } } });
  await expect(page.locator('.ad-pres')).toContainText('Lo pone la persona dueña de la cuenta');
  await expect(page.locator('#adsCrear')).toHaveCount(0);
});

// (IMG1 · 11-dic) Una imagen creada por la IA se puede publicar tal cual, pero nunca es referencia de una imagen nueva.
test('Crear un post · (IMG1) una imagen creada por la IA lleva «IA»; en «Imagen nueva» se avisa que no se usa de referencia', async ({ page }) => {
  await studio(page, { mercado: { crear_opciones: (b) => { const o = opciones(b.marca); o.archivos = [{ id: 552, tipo: 'foto', nombre: 'Ad · Miss Dior · Un perfume que huele a amor', url: IMG + 'm552.jpg', marca: 'DIOR', procedencia: 'ia', ia: true }, ...o.archivos]; return o; } } });
  await page.locator('#crDesc').fill('Miss Dior para regalar en Navidad: elegante y directo.');
  await page.locator('[data-crmarca="DIOR"]').click();
  await page.locator('#crArch').click();
  const arch = page.locator('#crArchivos2');
  await expect(arch.locator('[data-arch="552"] .cr-ia')).toHaveText('IA');
  await expect(arch.locator('[data-arch="453"] .cr-ia')).toHaveCount(0);                     // las reales no la llevan
  await arch.locator('[data-arch="552"]').click();
  await expect(page.locator('#crIaRef')).toHaveCount(0);                                     // tal cual: se publica, sin aviso
  await page.locator('input[name="crModo"][value="ia"]').check();
  await expect(page.locator('#crIaRef')).toContainText('no se usan como referencia');
  await page.locator('input[name="crModo"][value="propio"]').check();
  await expect(page.locator('#crIaRef')).toHaveCount(0);
  await sinDesborde(page);
});

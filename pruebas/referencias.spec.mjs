// Fase 11B · 8b · «Recrear algo que me gustó» (desde un enlace o una captura) e «Ideas del día», en la pantalla «Mercado».
// Las respuestas del servidor se simulan aquí: no se llama a Instagram, a TikTok, a la IA ni a ninguna cuenta real.
import { test, expect } from '@playwright/test';
import zlib from 'node:zlib';

const MALO = '<img src=x onerror="window.__xss=1">';
const estado = (extra = {}) => ({ activo: true, imagenes: true, referencias: true, ideas: true, industria: 'bebidas_energeticas', hashtags: [], cuentas: [], ultima: null, sugeridas: [],
  productos: [{ id: 373, nombre: 'lata-pina-frente' }, { id: 376, nombre: 'lata-cereza-frente' }], tarifa: { investigacion: 10, imagen_ia: 3, pieza: 3, ideas: 2 }, limite: { cuentas: 12, hashtags: 3, referencias_dia: 8 }, ...extra });
const analisis = { formato: 'foto', gancho: 'pregunta directa', escena: `Una bebida sobre una mesa ${MALO}`, composicion: 'Producto al centro, fondo liso de color', texto_en_imagen: 'Un titular corto arriba', tema: 'producto frío', por_que: 'Se entiende en un segundo.', idea: 'Mostrar el producto en su mejor momento.' };
const idea = (id, orden, extra = {}) => ({ id, orden, estado: 'nueva', imagen_id: null, titulo: `Idea ${orden} ${orden === 1 ? MALO : ''}`, formato: 'foto', gancho: 'pregunta directa', tema: 'sabor piña', por_que: 'Tu foto de la lata con hielo tuvo 120 me gusta.', propuesta: 'Muestra la lata de cereza en la misma mesa.',
  fuente: { enlace: orden === 2 ? 'javascript:alert(1)' : `https://www.instagram.com/p/Propia${orden}/`, publicado: '2026-11-20T18:00:00Z', tipo: 'foto', me_gusta: 120, comentarios: 8 }, ...extra });

// Un PNG real (240×300, de un solo color), armado aquí: sirve como «captura».
function png(w = 240, h = 300) {
  const crc = (b) => { let c, n = ~0; for (const x of b) { c = (n ^ x) & 255; for (let k = 0; k < 8; k++) c = c & 1 ? (c >>> 1) ^ 0xedb88320 : c >>> 1; n = (n >>> 8) ^ c; } return ~n >>> 0; };
  const trozo = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2;
  const fila = Buffer.concat([Buffer.from([0]), Buffer.alloc(w * 3, 0xc8)]);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), trozo('IHDR', ihdr), trozo('IDAT', zlib.deflateSync(Buffer.concat(Array(h).fill(fila)))), trozo('IEND', Buffer.alloc(0))]);
}

async function abrir(page, { idioma = 'es', pedidos = [], recreadas = [], referencias = [], est = {}, ideas = [idea(1, 1), idea(2, 2), idea(3, 3), idea(4, 4)], ideasLeer = null, rol = 'admin', responder = null } = {}) {
  await page.addInitScript(() => { sessionStorage.setItem('cw-cuenta-token', 'a'.repeat(32)); });
  await page.route('**/functions/v1/cuenta-cliente', async (r) => { const b = r.request().postDataJSON() || {};
    const j = b.accion === 'inicio' ? { cuenta: { nombre: 'Bataka', etapa: 'activa' }, usuario: { nombre: 'Prueba', rol }, plan: { nombre: 'Empresas' }, conexiones: [], panel: { token: 'b'.repeat(32) } }
      : b.accion === 'arranque' ? { terminado: true, paso: 6, pasos: [] } : b.accion === 'panel_token' ? { token: 'b'.repeat(32) } : {};
    await r.fulfill({ json: j }); });
  await page.route('**/functions/v1/panel-cliente', async (r) => { const b = r.request().postDataJSON() || {}; pedidos.push({ a: 'panel:' + b.accion, b }); await r.fulfill({ json: b.accion === 'posts' ? { posts: [] } : { ok: true } }); });
  let generadas = false;   // el servidor de mentira recuerda, como el de verdad, qué ideas hay y en qué estado
  await page.route('**/functions/v1/mercado-cliente', async (r) => { const b = r.request().postDataJSON() || {}; pedidos.push({ a: b.accion, b });
    const propio = responder && responder(b); if (propio) return r.fulfill(propio);
    if (b.accion === 'ideas' && !b.solo_leer) generadas = true;
    if (b.accion === 'idea') { const i = ideas.find((x) => x.id === b.id); if (i) i.estado = b.hacer === 'crear' ? 'usada' : b.hacer === 'guardar' ? 'guardada' : 'descartada'; }
    const j = b.accion === 'estado' ? estado(est) : b.accion === 'ranking' ? { dias: b.dias, total: 0, cuentas: [], hashtags: [] } : b.accion === 'recreadas' ? { recreadas, referencias }
      : b.accion === 'ideas' ? { activo: true, dia: '2026-11-29', ideas: b.solo_leer && ideasLeer && !generadas ? ideasLeer : ideas } : b.accion === 'idea' ? { ok: true, id: 41 } : b.accion === 'referencia' ? { ok: true, referencia: 5 } : {};
    await r.fulfill({ json: j }); });
  await page.route('**/functions/v1/agente-*', (r) => r.fulfill({ json: {} }));
  // Nada de esta pantalla puede salir hacia una red social: si lo intenta, la prueba falla.
  await page.route(/https:\/\/([a-z0-9-]+\.)*(instagram|tiktok|cdninstagram|fbcdn)\.(com|net)\//, (r) => { pedidos.push({ a: 'RED:' + r.request().url() }); return r.abort(); });
  await page.goto(`/panel/?lang=${idioma}#/mercado`);
}

test('Referencia: el botón abre el formulario; un enlace de Instagram o TikTok sin captura pide la captura y no se envía nada', async ({ page }) => {
  const pedidos = []; await abrir(page, { pedidos });
  await expect(page.locator('#mkReferencia')).toContainText('Recrear algo que me gustó');
  await expect(page.locator('#mkRef')).toHaveCount(0);
  await page.locator('#mkReferencia').click();
  await expect(page.locator('#mkRef')).toBeVisible();
  await expect(page.locator('#mkReferencia')).toHaveAttribute('aria-expanded', 'true');
  for (const u of ['https://www.instagram.com/p/AbC123/', 'vm.tiktok.com/ZM123/']) {
    await page.locator('#mkRefEnlace').fill(u); await page.locator('#mkRefEnviar').click();
    await expect(page.locator('#mkRefErr')).toContainText(/captura/i);
    await expect(page.locator('#mkRefEnlace')).toHaveValue(u);               // lo escrito no se pierde
  }
  await page.locator('#mkRefEnlace').fill(''); await page.locator('#mkRefEnviar').click();
  await expect(page.locator('#mkRefErr')).toContainText('Pega un enlace o sube una captura');
  expect(pedidos.some((p) => p.a === 'referencia')).toBeFalsy();
  expect(pedidos.some((p) => String(p.a).startsWith('RED:'))).toBeFalsy();       // la página no pide nada a Instagram ni a TikTok
  await page.locator('#mkRefCerrar').click(); await expect(page.locator('#mkRef')).toHaveCount(0);
});

test('Referencia: con la captura se envía una sola vez (achicada, en JPG), con el enlace, el texto y el producto', async ({ page }) => {
  const pedidos = []; await abrir(page, { pedidos });
  await page.locator('#mkReferencia').click();
  await page.locator('#mkRefEnlace').fill('https://www.instagram.com/p/AbC123/');
  await page.locator('#mkRefTexto').fill('El texto del post que me gustó');
  await page.locator('#mkRefArchivo').setInputFiles({ name: 'captura.png', mimeType: 'image/png', buffer: png() });
  await expect(page.locator('.mk-arch img')).toBeVisible();
  await expect(page.locator('#mkRefEnlace')).toHaveValue('https://www.instagram.com/p/AbC123/');   // elegir la imagen no borra lo escrito
  await expect(page.locator('#mkRefTexto')).toHaveValue('El texto del post que me gustó');
  await page.locator('[data-refprod="376"]').click();                            // (Fase 4) galería de fotos, no un menú
  await expect(page.locator('[data-refprod="376"]')).toHaveAttribute('aria-pressed', 'true');
  await page.locator('#mkRefEnviar').click();
  // (R2 · 9-dic) Antes de crear se abre la hoja del detalle: con la captura en miniatura y el campo opcional.
  await expect(page.locator('#hdHoja')).toBeVisible();
  await expect(page.locator('#hdHoja .hd-mini img')).toBeVisible();
  await page.locator('#hdDetalle').fill('en la piscina, sin personas');
  await page.locator('#hdHoja [data-hd-crear]').click();
  await expect.poll(() => pedidos.filter((p) => p.a === 'referencia').length).toBe(1);
  const b = pedidos.find((p) => p.a === 'referencia').b;
  expect(b.detalle).toBe('en la piscina, sin personas');
  expect(b.enlace).toBe('https://www.instagram.com/p/AbC123/'); expect(b.texto).toBe('El texto del post que me gustó'); expect(b.producto).toBe(376);
  expect(b.captura.startsWith('/9j/')).toBeTruthy();                              // JPG en base64, sin el prefijo data:
  expect(b.captura.length).toBeGreaterThan(400); expect(b.captura.length).toBeLessThan(4_000_000);
  await expect(page.locator('#mkRef')).toHaveCount(0);                            // se cierra y queda limpio
  await page.locator('#mkReferencia').click();
  await expect(page.locator('#mkRefEnlace')).toHaveValue(''); await expect(page.locator('.mk-arch img')).toHaveCount(0);
  expect(pedidos.some((p) => String(p.a).startsWith('RED:'))).toBeFalsy();
});

test('Referencia: lo que no es una imagen no se envía; el aviso del servidor se muestra y el formulario sigue abierto', async ({ page }) => {
  const pedidos = [];
  await abrir(page, { pedidos, responder: (b) => (b.accion === 'referencia' ? { status: 400, json: { campo: 'captura', falta_captura: true, red: 'red', error: 'No leemos las páginas de esa red social: solo usamos lo que tú subes. Toma una captura de la publicación, súbela aquí y, si quieres, pega también su texto.' } } : null) });
  await page.locator('#mkReferencia').click();
  await page.locator('#mkRefArchivo').setInputFiles({ name: 'nota.png', mimeType: 'image/png', buffer: Buffer.from('esto no es una imagen') });
  await expect(page.locator('#mkRefErr')).toContainText('No se pudo abrir esa imagen');
  await expect(page.locator('.mk-arch img')).toHaveCount(0);
  await page.locator('#mkRefEnlace').fill('https://www.kwai.com/video/1');          // una red que el navegador no conoce: decide el servidor
  await page.locator('#mkRefEnviar').click();
  await page.locator('#hdHoja [data-hd-crear]').click();                           // (R2) la hoja del detalle, vacía: funciona igual
  await expect(page.locator('#mkRefErr')).toContainText('solo usamos lo que tú subes');
  await expect(page.locator('#mkRef')).toBeVisible();
  expect(pedidos.find((p) => p.a === 'referencia').b.captura).toBe('');
  expect('detalle' in pedidos.find((p) => p.a === 'referencia').b, 'vacío no manda detalle').toBeFalsy();
});

test('Referencia: el análisis y los motivos se escriben como texto; los enlaces solo son https', async ({ page }) => {
  await abrir(page, {
    recreadas: [{ id: 9, creado: '2026-11-29T15:05:00Z', estado: 'en_cola', post: 77, motivo: null, titulo: 'Lata fría', texto: 'TaKá piña, bien helada.', enlace: 'https://www.instagram.com/p/AbC11/', razon: 'x', url: null, fuente: 'referencia', analisis },
      { id: 8, creado: '2026-11-29T15:04:00Z', estado: 'descartada', post: null, motivo: 'Se parecía demasiado a tu referencia.', titulo: 'Otra', texto: null, enlace: null, razon: null, url: null, fuente: 'referencia', analisis: null }],
    referencias: [{ id: 5, creado: '2026-11-29T15:06:00Z', estado: 'procesando', motivo: null, enlace: 'https://tienda.com/campana', red: 'web', analisis: null },
      { id: 4, creado: '2026-11-29T15:03:00Z', estado: 'descartada', motivo: `El texto salió demasiado parecido al de tu referencia. No se propone: se recrea la idea, no la pieza. ${MALO}`, enlace: 'javascript:alert(1)', red: 'web', analisis }] });
  await expect(page.locator('.mk-r figure')).toHaveCount(4);
  await expect(page.locator('.mk-r')).toContainText('Analizando tu referencia');
  await expect(page.locator('.mk-r')).toContainText('Se parecía demasiado a tu referencia.');
  await expect(page.locator('.mk-r')).toContainText('demasiado parecido al de tu referencia');
  await expect(page.locator('.mk-r')).toContainText('De tu referencia');
  await page.locator('.mk-an summary').first().click();
  await expect(page.locator('.mk-an').first()).toContainText('Producto al centro, fondo liso de color');
  await expect(page.locator('.mk-an').first()).toContainText('Por qué podría funcionar');
  expect(await page.evaluate(() => window.__xss)).toBeUndefined();
  expect(await page.locator('.mk-r img[src="x"]').count()).toBe(0);
  const hrefs = await page.locator('.mk-r a').evaluateAll((as) => as.map((a) => a.getAttribute('href')));
  for (const h of hrefs) expect(h === '#' || h.startsWith('https://')).toBeTruthy();
  for (const a of await page.locator('.mk-r a').all()) await expect(a).toHaveAttribute('rel', /noopener/);
  await expect(page.locator('.mk-pie')).toContainText('la captura se borra al terminar');
});

test('Ideas del día: de 3 a 5 tarjetas para deslizar; guardar, pasar y crear piden al servidor', async ({ page }) => {
  const pedidos = []; await abrir(page, { pedidos });
  await expect(page.locator('#mkIdeasT')).toContainText('Ideas del día');
  await expect(page.locator('.mk-idea')).toHaveCount(4);
  await expect(page.locator('.mk-idea').first()).toContainText('1 / 4');
  await expect(page.locator('.mk-idea').first()).toContainText('Qué publicar');
  await expect(page.locator('.mk-idea').first()).toContainText('120');
  expect(await page.locator('.mk-ideas').evaluate((n) => getComputedStyle(n).scrollSnapType)).toContain('x');   // se desliza
  expect(await page.locator('.mk-ideas').evaluate((n) => n.scrollWidth > n.clientWidth)).toBeTruthy();
  expect(await page.evaluate(() => window.__xss)).toBeUndefined();
  const hrefs = await page.locator('.mk-idea a').evaluateAll((as) => as.map((a) => a.getAttribute('href')));
  for (const h of hrefs) expect(h === '#' || h.startsWith('https://www.instagram.com/')).toBeTruthy();
  expect(pedidos.filter((p) => p.a === 'ideas').every((p) => p.b.solo_leer === true)).toBeTruthy();           // ya había ideas: no se generan otra vez
  await page.locator('[data-idea="2"][data-hacer="guardar"]').click();
  await expect.poll(() => pedidos.some((p) => p.a === 'idea' && p.b.id === 2 && p.b.hacer === 'guardar')).toBeTruthy();
  await expect(page.locator('.mk-idea.on')).toContainText('Guardada');
  await page.locator('[data-idea="3"][data-hacer="descartar"]').click();
  await expect(page.locator('.mk-idea')).toHaveCount(3);
  await page.locator('[data-idea="1"][data-hacer="crear"]').click();
  await page.locator('dialog#hdHoja [data-hd-crear]').click();   // (M2 · 23:27) «Crear con mi producto» abre la hoja del detalle
  await expect.poll(() => pedidos.some((p) => p.a === 'idea' && p.b.id === 1 && p.b.hacer === 'crear')).toBeTruthy();
  await expect(page.locator('.mk-idea').first()).toContainText('En marcha');
  await expect(page.locator('[data-idea="1"]')).toHaveCount(0);                                              // una idea en marcha no se crea dos veces
  expect(pedidos.some((p) => /publicar/.test(String(p.a)))).toBeFalsy();
});

test('Ideas del día (8c): si hoy no hay, no se generan solas; el botón dice el costo y se piden una sola vez', async ({ page }) => {
  const pedidos = []; await abrir(page, { pedidos, ideasLeer: [] });
  await expect(page.locator('#mkIdear')).toHaveText(/Ideas del día · 2 créditos/);
  await expect(page.locator('.mk-s', { hasText: 'Ideas del día' })).toContainText('Volver a verlas no se cobra');
  expect(pedidos.filter((p) => p.a === 'ideas' && !p.b.solo_leer).length).toBe(0);                                // abrir la pantalla no cobra
  await page.locator('#mkIdear').click();
  await expect(page.locator('.mk-idea')).toHaveCount(4);
  await expect(page.locator('#mkIdear')).toHaveCount(0);
  expect(pedidos.filter((p) => p.a === 'ideas' && !p.b.solo_leer).length).toBe(1);
});
test('Ideas del día (8c): sin cupo, el 402 muestra el límite y no salen ideas; con 1 crédito dice «1 crédito»; en inglés, «credits»', async ({ page }) => {
  const pedidos = []; await abrir(page, { pedidos, ideasLeer: [], responder: (b) => (b.accion === 'ideas' && !b.solo_leer ? { status: 402, json: { error: 'Tu plan llegó a los créditos de este mes.', limite: true } } : null) });
  await page.locator('#mkIdear').click();
  await expect(page.locator('#mkIdeasErr')).toHaveText('Tu plan llegó a los créditos de este mes.');
  await expect(page.locator('#mkIdeasErr')).toHaveAttribute('role', 'alert');
  await expect(page.locator('.mk-idea')).toHaveCount(0);
  await expect(page.locator('#mkIdear')).toBeVisible();                                                          // se puede volver a intentar (p. ej. después de comprar créditos)
  const uno = await page.context().newPage(); await abrir(uno, { ideasLeer: [], est: { tarifa: { investigacion: 10, imagen_ia: 3, pieza: 3, ideas: 1 } } });
  await expect(uno.locator('#mkIdear')).toHaveText(/Ideas del día · 1 crédito$/);
  const en = await page.context().newPage();
  await abrir(en, { idioma: 'en', ideasLeer: [], responder: (b) => (b.accion === 'ideas' && !b.solo_leer ? { status: 402, json: { error: 'Tu plan llegó a los créditos de este mes.', limite: true } } : null) });
  await expect(en.locator('#mkIdear')).toHaveText(/Ideas of the day · 2 credits/);
  await en.locator('#mkIdear').click();
  await expect(en.locator('#mkIdeasErr')).toHaveText("Your plan has reached this month's credits.");
  const texto = await en.locator('#cont').innerText();
  for (const es of ['Ideas del', 'créditos', 'Tu plan', 'cobra']) expect(texto, `quedó «${es}» en la versión en inglés`).not.toContain(es);
});
test('Ideas del día: sin conexión de Instagram se explica y no se insiste', async ({ page }) => {
  const p2 = []; const otra = page;
  await abrir(otra, { pedidos: p2, responder: (b) => (b.accion === 'ideas' ? { json: b.solo_leer ? { activo: true, dia: '2026-11-29', ideas: [] } : { activo: true, dia: '2026-11-29', ideas: [], motivo: 'sin_conexion' } } : null) });
  await expect(otra.locator('#mkIdeasT')).toBeVisible();
  await expect(otra.locator('#mkIdear')).toBeVisible();
  await otra.locator('#mkIdear').click();
  await expect(otra.locator('.mk-s', { hasText: 'Ideas del día' }).locator('.vacio')).toContainText('Conecta tu Instagram');
  await expect(otra.locator('#mkIdear')).toHaveCount(0);
  await otra.locator('select[data-dias-sel]').selectOption('14'); await expect(otra.locator('.mk-s', { hasText: 'Ideas del día' }).locator('.vacio')).toContainText('Conecta tu Instagram');
  expect(p2.filter((p) => p.a === 'ideas' && !p.b.solo_leer).length).toBe(1);                                // con un motivo no se insiste
});

test('8b en inglés: sin textos en español', async ({ page }) => {
  await abrir(page, { idioma: 'en', referencias: [{ id: 4, creado: '2026-11-29T15:03:00Z', estado: 'descartada', motivo: 'El texto salió demasiado parecido al de tu referencia. No se propone: se recrea la idea, no la pieza.', enlace: 'https://tienda.com/a', red: 'web', analisis: null }],
    ideas: [idea(1, 1, { titulo: 'Cold can', gancho: 'direct question', tema: 'pineapple', por_que: 'Your photo got 120 likes.', propuesta: 'Show the cherry can.' }), idea(2, 2, { titulo: 'Desk', gancho: 'invitation', tema: 'work', por_que: 'It got comments.', propuesta: 'Ask for desk photos.' }), idea(3, 3, { titulo: 'Pack', gancho: 'number', tema: 'pack', por_que: 'It got saves.', propuesta: 'Show the pack.' })] });
  await expect(page.locator('#mkReferencia')).toContainText('Recreate something I liked');
  await expect(page.locator('#mkIdeasT')).toContainText('Ideas of the day');
  await page.locator('#mkReferencia').click();
  await page.locator('#mkRefEnlace').fill('https://www.instagram.com/p/AbC/'); await page.locator('#mkRefEnviar').click();
  await expect(page.locator('#mkRefErr')).toContainText('screenshot');
  const texto = await page.locator('#cont').innerText();
  for (const es of ['Recrear', 'Ideas del', 'captura', 'Captura', 'Enlace', 'referencia', 'Guardar', 'Paso', 'Crear', 'publicar', 'Gancho', 'créditos', 'parecido', 'Cancelar', 'Desliza', 'borra', 'Analizando', 'propuso']) expect(texto, `quedó «${es}» en la versión en inglés`).not.toContain(es);
});

test('8b: sin el permiso de la cuenta no hay botón ni ideas; quien solo lee no puede crear', async ({ page }) => {
  const pedidos = []; await abrir(page, { pedidos, est: { referencias: false, ideas: false } });
  await expect(page.locator('#mkInvestigar')).toBeVisible();
  await expect(page.locator('#mkReferencia')).toHaveCount(0); await expect(page.locator('#mkIdeasT')).toHaveCount(0);
  expect(pedidos.some((p) => p.a === 'ideas')).toBeFalsy();
  const p2 = []; const otra = await page.context().newPage(); await abrir(otra, { pedidos: p2, rol: 'lector' });
  await expect(otra.locator('.mk-idea')).toHaveCount(4);
  await expect(otra.locator('#mkReferencia')).toHaveCount(0); await expect(otra.locator('[data-idea]')).toHaveCount(0);
  expect(p2.filter((p) => p.a === 'ideas' && !p.b.solo_leer).length).toBe(0);
});

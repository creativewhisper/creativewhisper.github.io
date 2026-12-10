// 9-dic-2026 · N16 · Studio → Mercado → «Estilo de referencia» (pedido de Matías: «un método de investigación de posts de las
// marcas para revisar su estilo y partir desde ahí»). Para una cuenta con varias marcas:
//   · una sola sección, con la marca en un menú desplegable; el resumen de la guía (imagen, texto en la imagen, pie, hashtags),
//     la guía completa plegada y de 3 a 6 publicaciones que se miraron, cada una con su enlace a Instagram;
//   · «Volver a investigar» pide la investigación de ESA marca y pinta la guía nueva; mientras espera su hora, no se puede;
//   · una guía tomada de la web lo dice; una marca sin investigar lo dice y ofrece «Investigar el estilo»;
//   · lo que viene del servidor se escribe como texto (sin HTML), los enlaces solo van a Instagram y las portadas solo salen
//     de los servidores de Instagram; el trato de usted cambia la interfaz, nunca el texto de la guía;
//   · una cuenta de una sola marca no ve la sección ni la pide; quien solo lee no puede investigar; inglés completo.
// Las respuestas del servidor se simulan: no se llama a Instagram ni a la IA.
import { test, expect } from '@playwright/test';
import { abrirPlegados } from './util.mjs';

const MALO = process.env.CAPTURAS ? '' : '<img src=x onerror="window.__xss=1">';   // en las capturas del informe no va la cadena de prueba
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
const MARCAS = ['BMW', 'MINI', 'DIOR', 'Marketplace'];
const guia = (extra = {}) => ({ resumen: `El auto es el único protagonista: tomas limpias y casi ningún texto. Habla de tú a tu lector ${MALO}`,
  imagen: { luz: 'Hora azul o noche con las luces encendidas.', encuadre: 'Tres cuartos bajo o un detalle.', paleta: 'Negro, grafito y azul profundo.', escenarios: 'Arquitectura moderna o carretera vacía.', mostrar: 'La firma de luces y la silueta.', evitar: 'Frases sobre la imagen, precios y collages.' },
  prompt_imagen: 'precise, minimal automotive campaign photography', texto: { regla: 'Casi nunca; cuando lo hay, solo el nombre del modelo.', con_texto: 13 },
  tipografia: 'Sans geométrica, limpia, blanca.', prompt_tipografia: 'a clean geometric sans-serif', pie: { voz: 'Declarativa y segura, de pocas palabras.', largo: '1 o 2 líneas', persona: 'impersonal', cierre: 'El nombre del modelo.' }, hashtags: ['#BMW'], patron_hashtag: '#THE + nombre del modelo, como #THEM3', ...extra });
const ejemplo = (i, extra = {}) => ({ enlace: `https://www.instagram.com/p/EsT${i}/`, cuenta: 'bmw', tipo: 'IMAGE', publicado: '2026-12-05T12:00:00Z', portada: `https://scontent.cdninstagram.com/v/t51/${i}.jpg`, ...extra });
const estilos = () => ({ activo: true, trato: 'usted', marcas: [
  { marca: 'BMW', sin_guia: false, fuente: 'instagram', analizado: '2026-12-09T05:34:32Z', por: 'Creative Whisper', aviso: null, guia: guia(), cuentas: [{ usuario: 'bmw', alcance: 'global' }, { usuario: 'bmw.ecuador', alcance: 'ecuador' }], espera_min: 0,
    ejemplos: [ejemplo(1), ejemplo(2), ejemplo(3, { portada: null }), ejemplo(4, { enlace: 'javascript:alert(1)' }), ejemplo(5, { portada: 'https://evil.example/x.jpg' })] },
  { marca: 'MINI', sin_guia: false, fuente: 'instagram', analizado: '2026-12-09T05:41:12Z', por: 'Creative Whisper', aviso: null, guia: guia({ resumen: 'MINI publica con humor y color.', hashtags: ['#MINI'] }), cuentas: [{ usuario: 'mini', alcance: 'global' }], espera_min: 42, ejemplos: [ejemplo(7, { cuenta: 'mini' })] },
  { marca: 'DIOR', sin_guia: false, fuente: 'web', analizado: '2026-12-09T05:40:43Z', por: 'Creative Whisper', aviso: 'Guía tomada de la investigación en la web.', guia: guia({ resumen: 'El frasco como una joya.', texto: { regla: 'Ninguno.', con_texto: null }, hashtags: ['#DiorBeauty'] }), cuentas: [{ usuario: 'diorbeauty', alcance: 'global' }], espera_min: 0, ejemplos: [] },
  { marca: 'Marketplace', sin_guia: true, fuente: 'base', analizado: null, por: null, aviso: null, guia: guia({ resumen: 'El producto como protagonista, sin texto encima.', hashtags: [] }), cuentas: [], espera_min: 0, ejemplos: [] }] });

async function studio(page, { idioma = 'es', pedidos = [], varias = true, rol = 'dueno', trato = null, investigar = null } = {}) {
  page.on('dialog', (d) => { throw new Error('ventana del navegador: ' + d.message()); });
  await page.addInitScript(() => { sessionStorage.setItem('cw-cuenta-token', 'a'.repeat(32)); });
  await page.route('https://scontent.cdninstagram.com/**', (r) => r.fulfill({ body: PNG, contentType: 'image/png' }));
  await page.route('**/functions/v1/agente-*', (r) => r.fulfill({ json: {} }));
  await page.route('**/functions/v1/cuenta-cliente', async (r) => { const b = r.request().postDataJSON() || {};
    await r.fulfill({ json: b.accion === 'inicio' ? { cuenta: { nombre: 'Álvarez Barba', etapa: 'activa', ...(trato ? { trato } : {}) }, usuario: { nombre: 'Prueba', rol }, plan: { nombre: 'Empresas' }, conexiones: [], panel: { token: 'b'.repeat(32) }, consumo: { total: null, usados: 37, restantes: null } }
      : b.accion === 'arranque' ? { terminado: true, paso: 6, pasos: [] } : b.accion === 'panel_token' ? { token: 'b'.repeat(32) } : {} }); });
  await page.route('**/functions/v1/panel-cliente', async (r) => { const b = r.request().postDataJSON() || {};
    await r.fulfill({ json: b.accion === 'marcas' ? (varias ? { marcas: MARCAS, yo: 'u:7', uso: [] } : { marcas: [], yo: 'u:7', uso: [] }) : b.accion === 'posts' ? { posts: [] } : b.accion === 'avisos' ? { avisos: [], no_leidos: 0, push: { disponible: false } } : {} }); });
  const guardado = estilos();   // el servidor guarda la guía nueva: «estilo_ver» la devuelve después
  await page.route('**/functions/v1/mercado-cliente', async (r) => { const b = r.request().postDataJSON() || {}; pedidos.push({ a: b.accion, b });
    let j = {};
    if (b.accion === 'estado') j = { activo: true, imagenes: true, industria: 'autos_lujo', marcas: varias ? MARCAS : [], hashtags: [], hashtags_info: [], cuentas: [], ultima: null, sugeridas: [], productos: [], tarifa: { investigacion: 10, imagen_ia: 2, pieza: 3 }, limite: { cuentas: 24, hashtags: 9 }, creditos: { total: null, usados: 37, restantes: null, nivel: 'sin_tope' } };
    else if (b.accion === 'ranking') j = { dias: b.dias, cuentas: [], hashtags: [], total: 0 };
    else if (b.accion === 'recreadas') j = { recreadas: [], referencias: [] };
    else if (b.accion === 'estilo_ver') j = guardado;
    else if (b.accion === 'estilo_investigar') { if (investigar) return r.fulfill(investigar(b));
      const nuevo = { ...guardado.marcas.find((x) => x.marca === b.marca), sin_guia: false, fuente: 'instagram', analizado: '2026-12-09T07:00:00Z', espera_min: 60, guia: guia({ resumen: `Guía nueva de ${b.marca}.` }), ejemplos: [ejemplo(9), ejemplo(10), ejemplo(11)] };
      guardado.marcas = guardado.marcas.map((x) => (x.marca === b.marca ? nuevo : x)); j = { ok: true, publicaciones: 8, estilo: nuevo }; }
    await r.fulfill({ json: j }); });
  await page.goto(`/panel/?lang=${idioma}#/mercado`);
  await abrirPlegados(page, ['estilo']);   // (M2) plegado
}
const ultimo = (pedidos, a) => [...pedidos].reverse().find((p) => p.a === a)?.b;

test('Estilo de referencia: una sección con la marca en un menú, el resumen de la guía y las publicaciones que se miraron', async ({ page }) => {
  const pedidos = []; await studio(page, { pedidos });
  const s = page.locator('#mkEstilo');
  await expect(s.locator('h2')).toHaveText(/Estilo de referencia/i);
  await expect(page.locator('#mkEstilo')).toHaveCount(1);
  await expect(s.locator('select[data-estilo-marca] option')).toHaveText(MARCAS);
  await expect(s.locator('select[data-estilo-marca]')).toHaveValue('BMW');
  await expect(s).toContainText('El auto es el único protagonista');
  await expect(s).toContainText('Casi nunca; cuando lo hay, solo el nombre del modelo.');
  await expect(s).toContainText('13 % de lo que se miró lleva texto');
  await expect(s).toContainText('Declarativa y segura');
  await expect(s).toContainText('#BMW · Por modelo: #THE + nombre del modelo, como #THEM3');
  await expect(s).toContainText('@bmw');
  await expect(s.locator('.mk-est-cab')).not.toContainText('bmw.ecuador');            // se dice de qué cuentas globales salió
  await expect(s.locator('.mk-est-ej')).toHaveCount(5);
  await expect(s.locator('#mkEstInvestigar')).toHaveText(/Volver a investigar/);
  // La guía completa va plegada.
  await expect(s.locator('.mk-est-mas dd').first()).toBeHidden();
  await s.locator('.mk-est-mas summary').click();
  await expect(s.locator('.mk-est-mas')).toContainText('Negro, grafito y azul profundo.');
  expect(pedidos.filter((p) => p.a === 'estilo_ver').length).toBe(1);
});

test('Estilo de referencia: lo del servidor va como texto, los enlaces solo a Instagram y las portadas solo de Instagram', async ({ page }) => {
  await studio(page);
  const s = page.locator('#mkEstilo');
  await expect(s.locator('.mk-est-res')).toContainText('<img src=x');
  expect(await page.evaluate(() => window.__xss)).toBeUndefined();
  const hrefs = await s.locator('.mk-est-ej').evaluateAll((as) => as.map((a) => a.getAttribute('href')));
  for (const h of hrefs) expect(h === '#' || h.startsWith('https://www.instagram.com/')).toBeTruthy();
  expect(hrefs.filter((h) => h === '#').length).toBe(1);
  for (const a of await s.locator('.mk-est-ej').all()) { await expect(a).toHaveAttribute('rel', /noopener/); await expect(a).toHaveAttribute('target', '_blank'); }
  const srcs = await s.locator('.mk-est-ej img').evaluateAll((is) => is.map((i) => i.getAttribute('src')));
  expect(srcs.length).toBe(3);                                                     // sin portada o con una de otro sitio, no hay imagen
  for (const u of srcs) expect(u.startsWith('https://scontent.cdninstagram.com/')).toBeTruthy();
});

test('Estilo de referencia: cambiar de marca, guía de la web, marca sin investigar y la espera de una hora', async ({ page }) => {
  await studio(page);
  const s = page.locator('#mkEstilo'), sel = s.locator('select[data-estilo-marca]');
  await sel.selectOption('MINI');
  await expect(s).toContainText('MINI publica con humor y color.');
  await expect(s.locator('#mkEstInvestigar')).toBeDisabled();                       // se investigó hace poco
  await expect(s.locator('#mkEstInvestigar')).toHaveAttribute('title', /42 min/);
  await sel.selectOption('DIOR');
  await expect(s).toContainText('El frasco como una joya.');
  await expect(s).toContainText(/investigación en la web/i);
  await expect(s.locator('.mk-est-ej')).toHaveCount(0);
  await expect(s).not.toContainText('de lo que se miró lleva texto');
  await sel.selectOption('Marketplace');
  await expect(s).toContainText(/Todavía sin investigar/);
  await expect(s.locator('#mkEstInvestigar')).toHaveText(/Investigar el estilo/);
});

test('Estilo de referencia: «Volver a investigar» pide esa marca, pinta la guía nueva y avisa; si falla, lo dice', async ({ page }) => {
  const pedidos = []; await studio(page, { pedidos });
  const s = page.locator('#mkEstilo');
  await s.locator('#mkEstInvestigar').click();
  await expect(s).toContainText('Guía nueva de BMW.');
  await expect(s.locator('.mk-est-av')).toContainText('se miraron 8 publicaciones');
  await expect(s.locator('.mk-est-ej')).toHaveCount(3);
  await expect(s.locator('#mkEstInvestigar')).toBeDisabled();
  expect(ultimo(pedidos, 'estilo_investigar').marca).toBe('BMW');
  expect(pedidos.filter((p) => p.a === 'estilo_investigar').length).toBe(1);
});
test('Estilo de referencia: si la investigación no se puede repetir todavía, se dice y la guía queda', async ({ page }) => {
  await studio(page, { investigar: () => ({ status: 429, json: { error: 'El estilo de BMW se investigó hace poco. Puede repetirlo en una hora.', pronto: true } }) });
  const s = page.locator('#mkEstilo');
  await s.locator('#mkEstInvestigar').click();
  await expect(s.locator('.mk-est-av')).toContainText('se investigó hace poco');
  await expect(s).toContainText('El auto es el único protagonista');
});

test('Estilo de referencia: de usted cambia la interfaz, nunca el texto de la guía', async ({ page }) => {
  await studio(page, { trato: 'usted' });
  const s = page.locator('#mkEstilo');
  await expect(s.locator('.mk-est-res')).toContainText('Habla de tú a tu lector');    // la guía es un dato: no se convierte
  await expect(s.locator('h2')).toHaveText(/Estilo de referencia/i);
});

test('Estilo de referencia: una cuenta de una sola marca no ve la sección ni la pide; quien solo lee no investiga', async ({ page }) => {
  const pedidos = []; await studio(page, { pedidos, varias: false });
  await expect(page.locator('.mk-s').first()).toBeVisible();
  await expect(page.locator('#mkEstilo')).toHaveCount(0);
  expect(pedidos.some((p) => p.a === 'estilo_ver')).toBeFalsy();
});
test('Estilo de referencia: quien solo lee ve la guía, sin el botón de investigar', async ({ page }) => {
  await studio(page, { rol: 'lector' });
  await expect(page.locator('#mkEstilo')).toContainText('El auto es el único protagonista');
  await expect(page.locator('#mkEstInvestigar')).toHaveCount(0);
});

test('Estilo de referencia: en inglés la interfaz está en inglés y en el celular no se desborda', async ({ page }) => {
  await studio(page, { idioma: 'en' });
  const s = page.locator('#mkEstilo');
  await expect(s.locator('h2')).toHaveText(/Reference style/i);
  await expect(s.locator('#mkEstInvestigar')).toHaveText(/Research again/);
  await expect(s).toContainText('Text on the image');
  await expect(s).toContainText('13% of what was reviewed has text');
  await expect(s.locator('.mk-est-mas summary')).toHaveText('See the full guide');
  await expect(s).not.toContainText(/Volver a investigar|Texto en la imagen|Pie de la publicación|Publicaciones que se miraron/);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBeTruthy();
});

// Capturas para el informe (solo con CAPTURAS=<carpeta>; en la CI no corre).
test('Estilo de referencia: capturas', async ({ page }, info) => {
  test.skip(!process.env.CAPTURAS, 'solo para el informe');
  await studio(page, { trato: 'usted' });
  const s = page.locator('#mkEstilo');
  await s.locator('.mk-est-mas summary').click();
  await page.addStyleTag({ content: '.cabeza,.franja,.movil-nav,#marcaHost{display:none!important}' });   // la cabecera fija taparía el título
  await s.scrollIntoViewIfNeeded();
  await s.screenshot({ path: `${process.env.CAPTURAS}/estilo-de-referencia-${info.project.name === 'cel' ? '390' : '1366'}.png` });
});

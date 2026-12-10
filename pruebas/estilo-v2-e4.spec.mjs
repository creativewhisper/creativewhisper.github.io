// 10-dic-2026 · E4 · Studio → Mercado → «Estilo de referencia» con la guía v2:
//   · dice cuántas publicaciones se miraron, de qué cuentas y de qué fechas;
//   · «Lo que revisa el control de calidad en cada imagen»: las señas de la marca (las «clave» valen doble);
//   · «Ver lo que se midió»: el conteo imagen por imagen, plegado;
//   · «Lo que esta cuenta prefiere»: lo aprendido de sus decisiones en Aprobar (y lo dice cuando hay pocas);
//   · «Volver a investigar» corre en segundo plano: la pantalla pregunta hasta que termina y avisa; si falla, dice por qué;
//   · una guía v1 (sin señas ni muestra) se ve igual que antes; todo lo del servidor va como texto; inglés y celular.
// Las respuestas del servidor se simulan: no se llama a Instagram ni a la IA.
import { test, expect } from '@playwright/test';
import { abrirPlegados } from './util.mjs';

const MALO = process.env.CAPTURAS ? '' : '<img src=x onerror="window.__xss=1">';
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
const MARCAS = ['BMW', 'MINI', 'DIOR', 'Marketplace'];
const guia = (extra = {}) => ({ resumen: 'El auto es el único protagonista: tomas oscuras y limpias, casi sin texto.',
  imagen: { luz: 'Baja y dirigida: atardecer, noche o estudio oscuro.', encuadre: 'Tres cuartos bajo o un detalle.', paleta: 'Negro, grafito y un acento cálido.', escenarios: 'Estudio oscuro o un lugar real y limpio.', mostrar: 'El frontal y la firma de luces.', evitar: 'Precios, collages y frases largas.' },
  prompt_imagen: 'cinematic automotive photography', texto: { regla: 'Casi nunca; cuando lo hay, solo el nombre del modelo.', con_texto: 8 }, tipografia: 'Sans limpia, blanca.', prompt_tipografia: 'clean sans',
  pie: { voz: 'Frases cortas y seguras.', largo: '1 o 2 líneas', persona: 'impersonal', cierre: 'El nombre del modelo.' }, hashtags: ['#BMW'], patron_hashtag: '#THE + modelo, como #THEM3', ...extra });
const SENAS = [
  { id: 'luz', sena: `La luz es baja y dirigida: atardecer, noche o estudio oscuro; nunca plana. ${MALO}`, peso: 2 },
  { id: 'fondo', sena: 'El fondo es un lugar real y limpio o un estudio oscuro, sin objetos que distraigan.', peso: 1 },
  { id: 'encuadre', sena: 'En una toma exterior del producto entero, la vista es de tres cuartos o frontal.', peso: 1 },
  { id: 'distancia', sena: 'El producto o el detalle que se muestra llena el cuadro; nunca queda pequeño.', peso: 1 },
  { id: 'paleta', sena: 'La paleta de la imagen es oscura, con un solo acento cálido.', peso: 1 },
  { id: 'texto', sena: 'Sin texto gráfico añadido; como máximo, el nombre del modelo si se pidió.', peso: 2 },
  { id: 'personas', sena: 'Sin personas posando; si aparece alguien, es secundario.', peso: 1 }];
const MUESTRA = { publicaciones: 50, cuentas: ['bmw', 'bmw.ecuador'], por_cuenta: { bmw: 50, 'bmw.ecuador': 42 }, desde: '2026-11-02', hasta: '2026-12-09',
  medidas: { luz: { 'noche': 44, 'atardecer o amanecer': 30, 'estudio oscuro': 16, 'día natural': 10 }, fondo: { ciudad: 40, 'estudio liso': 30 }, encuadre: { 'tres cuartos': 52, detalle: 24 }, distancia: { 'producto entero': 70, 'primer plano': 26 }, texto: { ninguno: 92, 'una frase': 8 }, paleta: { oscura: 78 }, personas: { ninguna: 88 }, pieza: { 'foto de producto': 80 } },
  pie: { publicaciones: 50, caracteres: 96, lineas: 2, hashtags: 3, con_emoji: 40, con_pregunta: 12, sin_texto: 0 } };
const PREFIERE = { le_gusta: ['Pies de una o dos líneas, sin precios'], evita: [`Frases de disponibilidad ${MALO}`], pedidos: ['Solo el texto: quite la frase de precios y cierre con «Prueba de manejo · link en bio».'], basado_en: 6, conteo: { aprobadas: 4, cambios: 1, descartadas: 1 }, actualizado: '2026-12-10T12:00:00Z' };
const estilos = () => ({ activo: true, trato: 'usted', marcas: [
  { marca: 'BMW', sin_guia: false, fuente: 'instagram', analizado: '2026-12-10T15:00:00Z', por: 'Creative Whisper', aviso: null, guia: guia(), version: 2, senas: SENAS, muestra: MUESTRA, prefiere: PREFIERE, investigando: false, error_ultimo: null,
    cuentas: [{ usuario: 'bmw', alcance: 'global' }, { usuario: 'bmw.ecuador', alcance: 'ecuador' }], espera_min: 0, ejemplos: [{ enlace: 'https://www.instagram.com/p/EsT1/', cuenta: 'bmw', tipo: 'IMAGE', publicado: '2026-12-05T12:00:00Z', portada: 'https://scontent.cdninstagram.com/v/t51/1.jpg' }] },
  { marca: 'MINI', sin_guia: false, fuente: 'instagram', analizado: '2026-12-09T05:41:12Z', por: 'Creative Whisper', aviso: null, guia: guia({ resumen: 'MINI publica con humor y color.' }), version: 1, senas: [], muestra: null,
    prefiere: { le_gusta: [], evita: [], pedidos: ['Más corto, por favor.'], basado_en: 1, conteo: { aprobadas: 0, cambios: 1, descartadas: 0 }, actualizado: '2026-12-10T12:00:00Z' }, cuentas: [{ usuario: 'mini', alcance: 'global' }], espera_min: 0, ejemplos: [] },
  { marca: 'DIOR', sin_guia: false, fuente: 'instagram', analizado: '2026-12-09T05:40:43Z', por: 'Creative Whisper', aviso: null, guia: guia({ resumen: 'El frasco como una joya.' }), cuentas: [{ usuario: 'diorbeauty', alcance: 'global' }], espera_min: 0, ejemplos: [] },
  { marca: 'Marketplace', sin_guia: true, fuente: 'base', analizado: null, por: null, aviso: null, guia: guia({ resumen: 'El producto como protagonista.', hashtags: [] }), cuentas: [], espera_min: 0, ejemplos: [] }] });

async function studio(page, { idioma = 'es', pedidos = [], rol = 'dueno', trato = 'usted', fondo = 'ok', empieza = null } = {}) {
  page.on('dialog', (d) => { throw new Error('ventana del navegador: ' + d.message()); });
  await page.addInitScript(() => { sessionStorage.setItem('cw-cuenta-token', 'a'.repeat(32)); window.__estEsperaMs = 150; });
  await page.route('https://scontent.cdninstagram.com/**', (r) => r.fulfill({ body: PNG, contentType: 'image/png' }));
  await page.route('**/functions/v1/agente-*', (r) => r.fulfill({ json: {} }));
  await page.route('**/functions/v1/cuenta-cliente', async (r) => { const b = r.request().postDataJSON() || {};
    await r.fulfill({ json: b.accion === 'inicio' ? { cuenta: { nombre: 'Álvarez Barba', etapa: 'activa', ...(trato ? { trato } : {}) }, usuario: { nombre: 'Prueba', rol }, plan: { nombre: 'Empresas' }, conexiones: [], panel: { token: 'b'.repeat(32) } }
      : b.accion === 'arranque' ? { terminado: true, paso: 6, pasos: [] } : b.accion === 'panel_token' ? { token: 'b'.repeat(32) } : {} }); });
  await page.route('**/functions/v1/panel-cliente', async (r) => { const b = r.request().postDataJSON() || {};
    await r.fulfill({ json: b.accion === 'marcas' ? { marcas: MARCAS, yo: 'u:7', uso: [] } : b.accion === 'posts' ? { posts: [] } : b.accion === 'avisos' ? { avisos: [], no_leidos: 0, push: {} } : {} }); });
  const guardado = estilos(); let vueltas = 0;
  if (empieza) guardado.marcas = guardado.marcas.map((x) => (x.marca === empieza ? { ...x, investigando: true } : x));
  await page.route('**/functions/v1/mercado-cliente', async (r) => { const b = r.request().postDataJSON() || {}; pedidos.push({ a: b.accion, b });
    let j = {}, status = 200;
    if (b.accion === 'estado') j = { activo: true, imagenes: true, industria: 'autos_lujo', marcas: MARCAS, hashtags: [], hashtags_info: [], cuentas: [], ultima: null, sugeridas: [], productos: [], tarifa: { investigacion: 10 }, creditos: { restantes: 500, total: 1000 } };
    else if (b.accion === 'ranking') j = { dias: b.dias, cuentas: [], hashtags: [], total: 0 };
    else if (b.accion === 'recreadas') j = { recreadas: [], referencias: [] };
    else if (b.accion === 'estilo_ver') {
      const corriendo = guardado.marcas.find((x) => x.investigando);
      if (corriendo && ++vueltas >= 3) guardado.marcas = guardado.marcas.map((x) => (x.marca !== corriendo.marca ? x : fondo === 'ok'
        ? { ...x, investigando: false, version: 2, analizado: '2026-12-10T16:00:00Z', guia: guia({ resumen: `Guía nueva de ${x.marca}.` }), senas: SENAS, muestra: { ...MUESTRA, publicaciones: 47 } }
        : { ...x, investigando: false, error_ultimo: 'Instagram no dejó leer @mini con la conexión actual. La guía anterior sigue vigente.' }));
      j = guardado; }
    else if (b.accion === 'estilo_investigar') { status = 202; guardado.marcas = guardado.marcas.map((x) => (x.marca === b.marca ? { ...x, investigando: true } : x)); j = { ok: true, en_curso: true, marca: b.marca }; }
    await r.fulfill({ status, json: j }); });
  await page.goto(`/panel/?lang=${idioma}#/mercado`);
  await abrirPlegados(page, ['estilo']);   // (M2) plegado
}

test('Guía v2: cuántas publicaciones se miraron, las señas del control y lo que se midió', async ({ page }) => {
  await studio(page);
  const s = page.locator('#mkEstilo');
  await expect(s.locator('.mk-est-mu')).toContainText('50 publicaciones recientes');
  await expect(s.locator('.mk-est-mu')).toContainText('@bmw (50)');
  await expect(s.locator('.mk-est-mu')).toContainText('@bmw.ecuador (42, solo los pies, para la voz en español)');
  await expect(s).toContainText('Lo que revisa el control de calidad en cada imagen');
  await expect(s.locator('.mk-est-senas li')).toHaveCount(7);
  await expect(s.locator('.mk-est-senas li').first()).toContainText('La luz es baja y dirigida');
  await expect(s.locator('.mk-est-clave')).toHaveCount(2);
  await expect(s).toContainText('8 % de lo que se miró lleva texto');
  await expect(s.locator('.mk-est-med dd').first()).toBeHidden();
  await s.locator('.mk-est-med summary').click();
  await expect(s.locator('.mk-est-med')).toContainText('noche 44 %');
  await expect(s.locator('.mk-est-med')).toContainText('ninguno 92 %');
  await expect(s.locator('.mk-est-med')).toContainText('96 caracteres en 2 líneas');
  expect(await page.evaluate(() => window.__xss)).toBeUndefined();
  await expect(s.locator('.mk-est-senas li').first()).toContainText('<img src=x');
});

test('Guía v2: «Lo que esta cuenta prefiere» sale de sus decisiones; con pocas, lo dice', async ({ page }) => {
  await studio(page);
  const s = page.locator('#mkEstilo');
  await expect(s).toContainText('Lo que esta cuenta prefiere');
  await expect(s).toContainText('Aprendido de 6 decisiones en Aprobar (aprobadas: 4 · con cambios: 1 · descartadas: 1)');
  await expect(s.locator('.mk-est-pref')).toContainText('Pies de una o dos líneas, sin precios');
  await expect(s.locator('.mk-est-pref')).toContainText('Prueba de manejo · link en bio');
  expect(await page.evaluate(() => window.__xss)).toBeUndefined();
  await s.locator('select[data-estilo-marca]').selectOption('MINI');
  await expect(s).toContainText('Aprendido de 1 decisión en Aprobar');
  await expect(s).toContainText('Todavía hay pocas decisiones');
  await expect(s.locator('.mk-est-pref')).toContainText('Más corto, por favor.');
  // Una guía v1 se ve como antes: sin señas, sin muestra.
  await expect(s.locator('.mk-est-senas')).toHaveCount(0);
  await expect(s.locator('.mk-est-mu')).toHaveCount(0);
  await expect(s.locator('.mk-est-med')).toHaveCount(0);
  await s.locator('select[data-estilo-marca]').selectOption('DIOR');
  await expect(s).not.toContainText('Lo que esta cuenta prefiere');
});

test('Guía v2: «Volver a investigar» corre en segundo plano, la pantalla espera y avisa al terminar', async ({ page }) => {
  const pedidos = []; await studio(page, { pedidos });
  const s = page.locator('#mkEstilo');
  await s.locator('select[data-estilo-marca]').selectOption('MINI');
  await s.locator('#mkEstInvestigar').click();
  await expect(s.locator('#mkEstInvestigar')).toBeDisabled();
  await expect(s.locator('#mkEstInvestigar')).toContainText('Investigando');
  await expect(s).toContainText('Guía nueva de MINI.');
  await expect(s.locator('.mk-est-av')).toContainText('se miraron 47 publicaciones');
  await expect(s.locator('.mk-est-senas li')).toHaveCount(7);
  expect(pedidos.filter((p) => p.a === 'estilo_investigar').length).toBe(1);
  expect(pedidos.filter((p) => p.a === 'estilo_investigar')[0].b.marca).toBe('MINI');
});
test('Guía v2: si la investigación en segundo plano no sale, se dice por qué y la guía queda', async ({ page }) => {
  await studio(page, { fondo: 'falla' });
  const s = page.locator('#mkEstilo');
  await s.locator('select[data-estilo-marca]').selectOption('MINI');
  await s.locator('#mkEstInvestigar').click();
  await expect(s.locator('.mk-est-av')).toContainText('Instagram no dejó leer @mini');
  await expect(s).toContainText('MINI publica con humor y color.');
  await expect(s.locator('#mkEstInvestigar')).toBeEnabled();
});
test('Guía v2: si al abrir ya hay una investigación en curso, la pantalla la espera sola', async ({ page }) => {
  const pedidos = []; await studio(page, { pedidos, empieza: 'BMW' });
  const s = page.locator('#mkEstilo');
  await expect(s).toContainText('Guía nueva de BMW.');
  expect(pedidos.filter((p) => p.a === 'estilo_investigar').length).toBe(0);
});

test('Guía v2: quien solo lee ve todo, sin el botón; en inglés y en el celular no se desborda', async ({ page }) => {
  await studio(page, { idioma: 'en', rol: 'lector' });
  const s = page.locator('#mkEstilo');
  await expect(s.locator('#mkEstInvestigar')).toHaveCount(0);
  await expect(s).toContainText('What quality control checks in every image');
  await expect(s).toContainText('What this account prefers');
  await expect(s.locator('.mk-est-mu')).toContainText('50 recent posts');
  await expect(s.locator('.mk-est-med summary')).toHaveText('See what was measured in 50 posts');
  await expect(s).not.toContainText(/Lo que revisa|Lo que esta cuenta|publicaciones recientes|Ver lo que se midió|clave/);
  await s.locator('.mk-est-med summary').click();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBeTruthy();
});

// Capturas para el informe (solo con CAPTURAS=<carpeta>; en la CI no corre).
test('Guía v2: capturas', async ({ page }, info) => {
  test.skip(!process.env.CAPTURAS, 'solo para el informe');
  await studio(page);
  const s = page.locator('#mkEstilo');
  await s.locator('.mk-est-med summary').click();
  await page.addStyleTag({ content: '.cabeza,.franja,.movil-nav,#marcaHost{display:none!important}' });
  await s.scrollIntoViewIfNeeded();
  await s.screenshot({ path: `${process.env.CAPTURAS}/estilo-v2-simulado-${info.project.name === 'cel' ? '390' : '1366'}.png` });
});

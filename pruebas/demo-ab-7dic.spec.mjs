// 7-dic-2026 · Demo Álvarez Barba (sirve para cualquier cuenta con varias marcas):
//   · Studio → Mercado filtra por marca (la tira de marcas de la Fase 6) y por alcance (Todo, Ecuador, Global): el ranking, el
//     «por qué funcionó» y el cruce; «Investigar» se pide para ese filtro; cada cuenta y hashtag lleva su marca y su alcance.
//   · El panel de escucha: «Que decida qué se genera» (el modo automático), encenderlo pide un segundo toque.
//   · Aprobar: una pieza del sentimiento sin foto de su marca lo dice («Sube una foto de MINI en Archivos para usarla»).
// Las respuestas del servidor se simulan: no se llama a Instagram, a la IA ni a ninguna cuenta real.
import { test, expect } from '@playwright/test';
import { servidor as servidorEscucha } from './sentimiento-datos.mjs';
import { abrirPlegados } from './util.mjs';

const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
const MARCAS = ['BMW', 'MINI', 'DIOR'];
const CUENTAS = [
  { id: 8, usuario: 'bmw.ecuador', marca: 'BMW', alcance: 'ecuador', seguidores: 28877 }, { id: 9, usuario: 'alvarezbarbaec', marca: 'DIOR', alcance: 'ecuador', seguidores: 16147 },
  { id: 10, usuario: 'bmw', marca: 'BMW', alcance: 'global', seguidores: 44569196 }, { id: 11, usuario: 'mini', marca: 'MINI', alcance: 'global', seguidores: 2291439 },
  { id: 14, usuario: 'mercedesbenz', marca: null, alcance: 'global', seguidores: 39077143 }].map((c) => ({ ...c, origen: 'cuenta', activo: true, revisado: null, error: null }));
const HASH = [{ etiqueta: 'bmwix3', marca: 'BMW', alcance: 'global' }, { etiqueta: 'missdior', marca: 'DIOR', alcance: 'global' }];
const pasa = (x, b) => (!b.marca || x.marca === b.marca) && (!b.alcance || x.alcance === b.alcance);
const post = (id, c) => ({ id, cuenta: c.usuario, hashtag: null, marca: c.marca, alcance: c.alcance, enlace: `https://www.instagram.com/p/AbC${id}/`, tipo: 'IMAGE', publicado: '2026-12-05T18:00:00Z', me_gusta: 900, comentarios: 40, vistas: null, seguidores: c.seguidores, puntaje: 30 - id / 10, dia: 'viernes', hora: 13,
  analisis: { formato: 'foto', gancho: 'pregunta directa', escena: `Auto de ${c.usuario} en la ciudad`, tema: 'lanzamiento', por_que: `Funcionó en @${c.usuario}`, idea: 'Mostrar el producto en uso.', dia: 'viernes', hora: 13 } });
function servidor() {
  const st = { pedidos: [], cruces: {}, cuentas: CUENTAS.map((c) => ({ ...c })), hs: HASH.map((h) => ({ ...h })) };
  const estado = (b) => ({ activo: true, imagenes: false, industria: 'autos_lujo', marcas: MARCAS, filtro: { marca: b.marca || null, alcance: b.alcance || null }, hashtags: st.hs.map((h) => h.etiqueta), hashtags_info: st.hs, cuentas: st.cuentas,
    ultima: { id: 7, creado: '2026-12-07T03:23:05Z', estado: 'lista', cuentas: 10, posts: 310, hashtags: 2, analizados: 8, avisos: [], error: null, filtro: null,
      cruce: b.marca || b.alcance ? (st.cruces[`${b.marca || ''}|${b.alcance || ''}`] || null) ?? (b.marca === 'BMW' ? { cuando: '2026-12-07T03:24:00Z', sin_escucha: false, filtro: { marca: 'BMW' }, cruces: [{ mercado: 'El iX3 cargando al atardecer', clientes: 'Preguntan dónde se carga el iX3', oportunidad: 'Post que responde dónde se carga' }] } : null)
        : { cuando: '2026-12-07T03:24:00Z', sin_escucha: false, cruces: [{ mercado: 'Lanzamientos con el auto en movimiento', clientes: 'Preguntan precios', oportunidad: 'Mostrar el auto y llevar al asesor' }] } },
    sugeridas: b.marca === 'MINI' && b.alcance === 'ecuador' ? [{ usuario: 'mini.ecuador', nota: 'Cuenta local de MINI', seguidores: 12000, marca: 'MINI', alcance: 'ecuador', comprobada: true }] : [],
    productos: [], tarifa: { investigacion: 10, imagen_ia: 2, pieza: 3 }, limite: { cuentas: 24, hashtags: 9 }, creditos: { total: null, usados: 37, restantes: null, nivel: 'sin_tope' } });
  st.manejarMercado = async (r) => { const b = r.request().postDataJSON() || {}; st.pedidos.push({ a: b.accion, b });
    let j = {};
    if (b.accion === 'estado') j = estado(b);
    else if (b.accion === 'ranking') j = { dias: b.dias, cuentas: st.cuentas.filter((c) => pasa(c, b)).map((c) => post(c.id, c)), hashtags: [], total: 5 };
    else if (b.accion === 'recreadas') j = { recreadas: [], referencias: [] };
    else if (b.accion === 'investigar') j = { ok: true, corrida: 8 };
    else if (b.accion === 'cruce') { j = { ok: true, cruce: { cuando: '2026-12-08T01:00:00Z', sin_escucha: false, cruces: [{ mercado: 'MINI en colores vivos', clientes: 'Preguntan qué colores hay', oportunidad: 'Carrusel de colores' }] } }; st.cruces[`${b.marca || ''}|${b.alcance || ''}`] = j.cruce; }   // el servidor lo guarda (cli_mercado_cruces)
    else if (b.accion === 'lista') {
      if (b.editar) Object.assign(st.cuentas.find((c) => c.id === b.editar.id), { marca: b.editar.marca || null, alcance: b.editar.alcance });
      if (b.agregar) st.cuentas.push({ id: 99, usuario: String(b.agregar).replace('@', ''), marca: b.marca || null, alcance: b.alcance || 'global', origen: 'cuenta', activo: true, seguidores: null, error: null });
      if (b.hashtag) { const h = st.hs.find((x) => x.etiqueta === b.hashtag.etiqueta); Object.assign(h, { marca: b.hashtag.marca || null, alcance: b.hashtag.alcance }); }
      if (b.hashtag_quitar) st.hs = st.hs.filter((x) => x.etiqueta !== b.hashtag_quitar);
      j = { ok: true, ...estado({ marca: b.ver_marca, alcance: b.ver_alcance }) };
    }
    await r.fulfill({ json: j }); };
  st.manejarPanel = async (r) => { const b = r.request().postDataJSON() || {}; st.pedidos.push({ a: 'panel:' + b.accion, b });
    const j = b.accion === 'marcas' ? { marcas: MARCAS, yo: 'u:7', uso: [] } : b.accion === 'posts' ? { posts: st.posts || [], yo: { rol: 'dueno', puede_editar: true, puede_aprobar: true }, horas: null, cierre: null, redes_conectadas: true, producciones: [], marcas: MARCAS }
      : b.accion === 'avisos' ? { avisos: [], no_leidos: 0, push: { disponible: false } } : b.accion === 'comentarios' ? { comentarios: [], propuesta: null, version: 1 } : b.accion === 'por_que' ? { id: b.id, mensajes: [] } : {};
    await r.fulfill({ json: j }); };
  return st;
}
async function studio(page, st, hash = '#/mercado') {
  if (process.env.DBG) { page.on('pageerror', (e) => console.log('ERROR', e.message)); page.on('console', (m) => console.log('CONSOLA', m.text().slice(0, 300))); page.on('request', (r) => { if (/functions/.test(r.url())) console.log('PIDE', r.url().split('/').pop(), (r.postData() || '').slice(0, 150)); }); }
  page.on('dialog', (d) => { throw new Error('ventana del navegador: ' + d.message()); });
  await page.addInitScript(() => { sessionStorage.setItem('cw-cuenta-token', 'a'.repeat(32)); });
  await page.route('https://ejemplo.test/**', (r) => r.fulfill({ body: PNG, contentType: 'image/png' }));
  await page.route('**/functions/v1/agente-*', (r) => r.fulfill({ json: {} }));
  await page.route('**/functions/v1/cuenta-cliente', async (r) => { const b = r.request().postDataJSON() || {};
    await r.fulfill({ json: b.accion === 'inicio' ? { cuenta: { nombre: 'Álvarez Barba', etapa: 'activa' }, usuario: { nombre: 'Prueba', rol: 'dueno' }, plan: { nombre: 'Empresas' }, conexiones: [], panel: { token: 'b'.repeat(32) }, consumo: { total: null, usados: 37, restantes: null } }
      : b.accion === 'arranque' ? { terminado: true, paso: 6, pasos: [] } : b.accion === 'panel_token' ? { token: 'b'.repeat(32) } : {} }); });
  await page.route('**/functions/v1/panel-cliente', st.manejarPanel);
  await page.route('**/functions/v1/mercado-cliente', st.manejarMercado);
  await page.goto(`/panel/?lang=es${hash}`);
  if (hash === '#/mercado') await abrirPlegados(page, ['ranking', 'cruce', 'lista']);   // (M2) plegado
}
const ultimo = (st, a) => [...st.pedidos].reverse().find((p) => p.a === a)?.b;

test('Mercado · los filtros de marca y alcance filtran el ranking, el «por qué funcionó» y el cruce', async ({ page }) => {
  const st = servidor(); await studio(page, st);
  await expect(page.locator('.mk-p')).toHaveCount(5);
  await expect(page.locator('#marcaHost option')).toHaveText(['Todas', 'BMW', 'MINI', 'DIOR']);   // la misma tira de la Fase 6
  await expect(page.locator('select[data-alcance-sel] option')).toHaveText(['Todo', 'Ecuador', 'Global']);   // (8-dic) menú desplegable
  await expect(page.locator('.mk-p').first().locator('.mk-tg')).toHaveText('BMW · Ecuador');
  await expect(page.locator('.mk-x')).toContainText('Lanzamientos con el auto en movimiento');
  // Marca BMW: el pedido lleva la marca y el ranking queda en BMW (con su «por qué funcionó»).
  await page.locator('#marcaHost').locator('select').selectOption({ label: 'BMW' });
  await expect(page.locator('.mk-p')).toHaveCount(2);
  expect(ultimo(st, 'ranking').marca).toBe('BMW');
  await expect(page.locator('.mk-p').first()).toContainText('Funcionó en @bmw.ecuador');
  await expect(page.locator('.mk-x')).toContainText('Preguntan dónde se carga el iX3');
  await expect(page.locator('.mk-s h2', { hasText: 'Mercado vs. tus clientes' })).toContainText('BMW');
  await expect(page.locator('#mkInvestigar')).toContainText('Investigar BMW');
  // Y Ecuador: solo @bmw.ecuador.
  await page.locator('select[data-alcance-sel]').selectOption('ecuador');
  await expect(page.locator('select[data-alcance-sel]')).toHaveValue('ecuador');
  await expect(page.locator('.mk-p')).toHaveCount(1);
  expect(ultimo(st, 'ranking')).toMatchObject({ marca: 'BMW', alcance: 'ecuador' });
  await expect(page.locator('#mkInvestigar')).toContainText('Investigar BMW · Ecuador');
  await expect(page.locator('.mk-cu > span')).toHaveCount(1);   // la lista también muestra solo lo del filtro
  if (process.env.CAPTURAS) await page.screenshot({ path: `${process.env.CAPTURAS}/mercado-filtros-${page.viewportSize().width}.png`, fullPage: true });
  // El alcance se recuerda en este navegador.
  await page.reload();
  await expect(page.locator('select[data-alcance-sel]')).toHaveValue('ecuador');
});

test('Mercado · «Investigar MINI en Ecuador» va con su filtro, sugiere cuentas comprobadas y el cruce del filtro se arma a pedido', async ({ page }) => {
  const st = servidor(); await studio(page, st);
  await page.locator('#marcaHost').locator('select').selectOption({ label: 'MINI' });
  await page.locator('select[data-alcance-sel]').selectOption('ecuador');
  await expect(page.locator('#mkInvestigar')).toContainText('Investigar MINI · Ecuador');
  await expect(page.locator('.vacio', { hasText: 'Sin publicaciones de MINI · Ecuador' })).toBeVisible();
  await page.locator('#mkInvestigar').click();
  await expect.poll(() => ultimo(st, 'investigar')).toMatchObject({ marca: 'MINI', alcance: 'ecuador' });
  // La sugerida ya comprobada se agrega con su marca y su alcance.
  await page.locator('[data-sugerida="mini.ecuador"]').click();
  await expect.poll(() => ultimo(st, 'lista')).toMatchObject({ agregar: 'mini.ecuador', marca: 'MINI', alcance: 'ecuador' });
  // Sin cruce para este filtro: un botón lo arma (no lee Instagram).
  await page.locator('#mkCruce').click();
  await expect.poll(() => ultimo(st, 'cruce')).toMatchObject({ marca: 'MINI', alcance: 'ecuador' });
  await expect(page.locator('.mk-x')).toContainText('Preguntan qué colores hay');
  expect(st.pedidos.some((p) => /publicar/.test(p.a))).toBeFalsy();
});

test('Mercado · cada cuenta y hashtag tiene su marca y su alcance, y se cambian ahí mismo', async ({ page }) => {
  const st = servidor(); await studio(page, st);
  const chip = page.locator('.mk-cu > span', { hasText: '@mercedesbenz' });
  await expect(chip.locator('.mk-tg')).toHaveText('General · Global');
  await expect(page.locator('.mk-hs > span', { hasText: '#bmwix3' }).locator('.mk-tg')).toHaveText('BMW · Global');
  await chip.locator('.mk-tg').click();
  await page.locator('#mkEdMarca').selectOption('BMW'); await page.locator('#mkEdAlcance').selectOption('ecuador');
  await page.locator('#mkEditar button[type=submit]').click();
  await expect.poll(() => ultimo(st, 'lista')?.editar).toEqual({ id: 14, marca: 'BMW', alcance: 'ecuador' });
  await expect(page.locator('.mk-cu > span', { hasText: '@mercedesbenz' }).locator('.mk-tg')).toHaveText('BMW · Ecuador');
  // Agregar con marca y alcance.
  await page.locator('#mkUsuario').fill('@diorecuador'); await page.locator('#mkAgMarca').selectOption('DIOR'); await page.locator('#mkAgAlcance').selectOption('ecuador');
  await page.locator('#mkAgregar button').click();
  await expect.poll(() => ultimo(st, 'lista')).toMatchObject({ agregar: '@diorecuador', marca: 'DIOR', alcance: 'ecuador' });
  // Un hashtag también.
  await page.locator('.mk-hs > span', { hasText: '#missdior' }).locator('.mk-tg').click();
  await page.locator('#mkEdAlcance').selectOption('ecuador'); await page.locator('#mkEditar button[type=submit]').click();
  await expect.poll(() => ultimo(st, 'lista')?.hashtag).toEqual({ etiqueta: 'missdior', marca: 'DIOR', alcance: 'ecuador' });
  await page.locator('[data-hquitar="bmwix3"]').click();
  await expect.poll(() => ultimo(st, 'lista')?.hashtag_quitar).toBe('bmwix3');
  // Nada se sale de la pantalla.
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBeTruthy();
});

test('Aprobar · una pieza del sentimiento sin foto de su marca lo dice y la etiqueta «Tu gente» se ve', async ({ page }) => {
  const st = servidor();
  st.posts = [{ id: 148, lote: '2026-12-07', formato: 'Post', red: 'Instagram y Facebook', titulo: 'Precio MINI Cooper eléctrico', origen: 'tanda', clase: 'post', estado: 'por_revisar', version: 1, programar_en: new Date(Date.now() + 86400e3).toISOString(),
    slides: ['https://ejemplo.test/148.jpg'], texto: 'El precio lo confirma un asesor: [confirmar: precio vigente]', hashtags: [], marca: 'MINI', nota_cw: 'Sube una foto de MINI en Archivos para usarla.', confirmar: ['precio vigente'],
    senal: { id: 'SENT', tipo: 'pregunta', tema: 'precio', n: 18, personas: 18, origen: 'sentimiento', auto: true, mensaje_ids: [1, 2] }, por_que: '18 personas preguntaron sobre «precio». Por eso este post la responde. La eligió el modo automático: es de lo que más se repite y todavía no tenía pieza.' }];
  await studio(page, st, '#/aprobar');
  await expect(page.locator('.pz-t').first()).toContainText('Tu gente');
  await page.locator('.pz-t').first().click();
  await expect(page.locator('.pz-nota')).toContainText('Sube una foto de MINI en Archivos para usarla.');
  await expect(page.locator('#pzModal')).toContainText('La eligió el modo automático');
});

test('Panel de escucha · «Que decida qué se genera»: encenderlo pide un segundo toque y se puede elegir el máximo por día', async ({ page }) => {
  const s = servidorEscucha({ redes: { redes_ok: true, pieza: { creditos: 3, restantes: null }, redes: [], auto: { activo: false, max_dia: 3, hoy: 0 } },
    manejar: (a, b) => (a === 'contenido_auto' ? { ok: true, auto: { activo: b.activo ?? false, max_dia: b.max_dia ?? 3, hoy: 0 } } : undefined) });
  await page.route('**/functions/v1/**', s.responder);
  await page.goto(`/escucha/#t=${'b'.repeat(32)}`);
  await page.waitForSelector('#autoCont');
  await expect(page.locator('#autoCont')).toContainText('Que decida qué se genera');
  await expect(page.locator('#autoCont')).toContainText('Nada se publica sin tu aprobación');
  await page.locator('#autoBtn').click();
  await expect(page.locator('#autoBtn')).toHaveText('¿Encender? Toca otra vez');
  expect(s.pedidos.some((p) => p.accion === 'contenido_auto')).toBe(false);
  await page.locator('#autoBtn').click();
  await expect.poll(() => s.pedidos.find((p) => p.accion === 'contenido_auto')).toMatchObject({ activo: true, max_dia: 3 });
  await expect(page.locator('#autoCont')).toHaveClass(/on/);
  await expect(page.locator('#autoCont')).toContainText('Hoy: 0 de 3');
  await page.locator('#autoMax').selectOption('2');
  await expect.poll(() => s.pedidos.filter((p) => p.accion === 'contenido_auto').length).toBe(2);
  expect(s.pedidos.filter((p) => p.accion === 'contenido_auto')[1]).toMatchObject({ max_dia: 2 });
  if (process.env.CAPTURAS) await page.locator('#ideasBox').screenshot({ path: `${process.env.CAPTURAS}/auto-${page.viewportSize().width}.png` });
});

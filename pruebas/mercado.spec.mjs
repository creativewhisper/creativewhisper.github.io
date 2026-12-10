// Fase 11B · 8a · La pantalla «Mercado» del panel: «Investigar el mercado» y «Recrear con mi marca».
// Las respuestas del servidor se simulan aquí: no se llama a Instagram, a la IA ni a ninguna cuenta real.
import { test, expect } from '@playwright/test';

const MALO = '<img src=x onerror="window.__xss=1">';
const estado = (extra = {}) => ({ activo: true, imagenes: true, industria: 'bebidas_energeticas', hashtags: ['energydrink'],
  cuentas: [{ id: 1, usuario: 'marcagrande', origen: 'sistema', activo: true, seguidores: 2500000, revisado: '2026-11-29T15:00:00Z', error: null }, { id: 2, usuario: 'marcachica', origen: 'cuenta', activo: true, seguidores: 8000, revisado: null, error: null }],
  ultima: { id: 5, creado: '2026-11-29T15:00:00Z', terminado: '2026-11-29T15:01:00Z', estado: 'lista', cuentas: 2, posts: 37, hashtags: 1, analizados: 8, avisos: [], error: null,
    cruce: { cuando: '2026-11-29T15:01:00Z', sin_escucha: false, cruces: [{ mercado: 'Latas con hielo en primer plano', clientes: 'Preguntan por el envío', oportunidad: `Mostrar la lata fría y decir cómo llega ${MALO}` }] } },
  sugeridas: [{ usuario: 'otramarca', nota: 'Referente' }], productos: [{ id: 373, nombre: 'lata-pina-frente' }], tarifa: { investigacion: 10, imagen_ia: 2 }, limite: { cuentas: 12, hashtags: 3 }, ...extra });
const post = (id, cuenta, puntaje, extra = {}) => ({ id, cuenta, hashtag: null, enlace: `https://www.instagram.com/p/AbC${id}/`, tipo: 'IMAGE', publicado: '2026-11-27T18:00:00Z', me_gusta: 1200, comentarios: 80, vistas: null, seguidores: 8000, medido: '2026-11-29T15:00:00Z', puntaje, dia: 'viernes', hora: 13,
  analisis: { formato: 'foto', gancho: 'pregunta directa', escena: `Una lata sobre hielo ${MALO}`, tema: 'producto frío', por_que: 'Se entiende en un segundo.', idea: 'Mostrar el producto en su mejor momento.', dia: 'viernes', hora: 13 }, ...extra });
const ranking = (dias) => ({ dias, total: 3, cuentas: [post(11, 'marcachica', 170), post(12, 'marcagrande', 4.2, { enlace: 'javascript:alert(1)' })].slice(0, dias === 7 ? 2 : 1), hashtags: [post(13, null, null, { hashtag: 'energydrink', seguidores: null, analisis: null })] });

async function abrir(page, { idioma = 'es', pedidos = [], recreadas = [], activo = true } = {}) {
  await page.addInitScript(() => { sessionStorage.setItem('cw-cuenta-token', 'a'.repeat(32)); });
  await page.route('**/functions/v1/cuenta-cliente', async (r) => { const b = r.request().postDataJSON() || {};
    const j = b.accion === 'inicio' ? { cuenta: { nombre: 'Bataka', etapa: 'activa' }, usuario: { nombre: 'Prueba', rol: 'admin' }, plan: { nombre: 'Empresas' }, conexiones: [], panel: { token: 'b'.repeat(32) } }
      : b.accion === 'arranque' ? { terminado: true, paso: 6, pasos: [] } : b.accion === 'panel_token' ? { token: 'b'.repeat(32) } : {};
    await r.fulfill({ json: j }); });
  await page.route('**/functions/v1/panel-cliente', async (r) => { const b = r.request().postDataJSON() || {}; pedidos.push({ a: 'panel:' + b.accion, b }); await r.fulfill({ json: b.accion === 'posts' ? { posts: [] } : { ok: true, aprobados: 1 } }); });
  await page.route('**/functions/v1/mercado-cliente', async (r) => { const b = r.request().postDataJSON() || {}; pedidos.push({ a: b.accion, b });
    if (!activo) return r.fulfill({ status: 403, json: { error: 'sin módulo', sin_modulo: true } });
    const j = b.accion === 'estado' ? estado() : b.accion === 'ranking' ? ranking(b.dias) : b.accion === 'recreadas' ? { recreadas } : b.accion === 'investigar' ? { ok: true, corrida: 6 }
      : b.accion === 'recrear' ? { ok: true, id: 9 } : b.accion === 'lista' ? { ok: true, ...estado() } : b.accion === 'guia' ? { texto: 'Te conviene la idea del producto frío. [[accion:investigar|Investigar]]' } : {};
    await r.fulfill({ json: j }); });
  await page.route('**/functions/v1/agente-*', (r) => r.fulfill({ json: {} }));
  await page.goto(`/panel/?lang=${idioma}#/mercado`);   // ?lang fija el idioma (idioma.js)
}

test('Mercado: están los dos botones, el ranking de 7, 14 y 30 días y el cruce con la escucha', async ({ page }) => {
  const pedidos = []; await abrir(page, { pedidos });
  await expect(page.locator('#mkInvestigar')).toContainText('Investigar el mercado');
  await expect(page.locator('[data-recrear]').first()).toContainText('Recrear con mi marca');
  // (M2 · 9-dic) La cuadrícula: solo lo que tiene su «por qué» (el de hashtag llegó sin explicar y no se muestra).
  await expect(page.locator('.mk-gi')).toHaveCount(2);
  await expect(page.locator('.mk-gi').first()).toContainText('@marcachica');           // la cuenta chica va primero: el ranking está normalizado
  await expect(page.locator('.mk-gi').first()).toContainText(/por 1\.000/i);
  await expect(page.locator('.mk-gi').first()).toContainText('Se entiende en un segundo.');
  await expect(page.locator('#mkResumen')).toContainText('La de más respuesta');
  // El ranking detallado y el cruce, plegados.
  await expect(page.locator('.mk-x')).toHaveCount(0);
  await page.locator('details[data-pleg="ranking"] > summary').click();
  await expect(page.locator('.mk-p').first()).toContainText('Por qué funcionó');
  await page.locator('details[data-pleg="cruce"] > summary').click();
  await expect(page.locator('.mk-x')).toContainText('Preguntan por el envío');
  await expect(page.locator('select[data-dias-sel] option')).toHaveText(['7 días', '14 días', '30 días']);   // (8-dic) menú desplegable
  await page.locator('select[data-dias-sel]').selectOption('30');
  await expect(page.locator('select[data-dias-sel]')).toHaveValue('30');
  expect(pedidos.some((p) => p.a === 'ranking' && p.b.dias === 30)).toBeTruthy();
  await expect(page.locator('nav.movil-nav a[href="#/mercado"], aside.lado a[href="#/mercado"]').first()).toBeAttached();
});

test('Mercado: lo que viene de otras cuentas se escribe como texto y los enlaces solo van a Instagram', async ({ page }) => {
  await abrir(page);
  await expect(page.locator('.mk-gi').first()).toBeVisible();
  await page.locator('.mk-gi').first().locator('[data-mk-ver]').click();   // el visor: su «Ver en Instagram» también va solo a Instagram
  const hv = await page.locator('#cxVisor a').evaluateAll((as) => as.map((a) => a.getAttribute('href')));
  for (const h of hv) expect(h.startsWith('https://www.instagram.com/')).toBeTruthy();
  await page.locator('#cxVisor .cx-v-c [data-cx-cerrar]').click();
  await page.locator('details[data-pleg="ranking"] > summary').click();
  await expect(page.locator('.mk-p').first()).toBeVisible();
  expect(await page.evaluate(() => window.__xss)).toBeUndefined();
  expect(await page.locator('.mk-s img[src="x"]').count()).toBe(0);
  const hrefs = await page.locator('.mk-b a').evaluateAll((as) => as.map((a) => a.getAttribute('href')));
  for (const h of hrefs) expect(h === '#' || h.startsWith('https://www.instagram.com/')).toBeTruthy();
  for (const a of await page.locator('.mk-b a').all()) await expect(a).toHaveAttribute('rel', /noopener/);
});

test('Mercado: investigar y recrear piden al servidor; lo recreado queda por aprobar y nada se publica solo', async ({ page }) => {
  const pedidos = [];
  await abrir(page, { pedidos, recreadas: [{ id: 9, creado: '2026-11-29T15:05:00Z', estado: 'en_cola', post: 77, motivo: null, titulo: 'Lata fría', texto: 'TaKá piña, bien helada.', enlace: 'https://www.instagram.com/p/AbC11/', razon: 'Idea del producto frío', url: null },
    { id: 8, creado: '2026-11-29T15:04:00Z', estado: 'descartada', post: null, motivo: 'Se parecía demasiado al original.', titulo: 'Otra', texto: null, enlace: null, razon: null, url: null }] });
  await expect(page.locator('.mk-r figure')).toHaveCount(2);
  await expect(page.locator('.mk-r')).toContainText(/por aprobar/i);
  await expect(page.locator('.mk-r')).toContainText('Se parecía demasiado al original.');
  await expect(page.locator('.mk-pie')).toContainText('Nada se publica sin tu aprobación');
  await page.locator('#mkInvestigar').click();
  await expect.poll(() => pedidos.some((p) => p.a === 'investigar')).toBeTruthy();
  await page.locator('[data-recrear]').first().click();
  // Desde el 2-dic, antes de gastar se confirma el costo; desde el 9-dic (R2) en la hoja del detalle, que se puede dejar vacía.
  await page.locator('dialog#hdHoja [data-hd-crear]').click();
  await expect.poll(() => pedidos.some((p) => p.a === 'recrear' && p.b.post === 11)).toBeTruthy();
  expect('detalle' in pedidos.find((p) => p.a === 'recrear').b, 'vacío funciona igual que antes').toBeFalsy();
  await page.locator('[data-aprobar="77"]').click();
  await expect.poll(() => pedidos.some((p) => p.a === 'panel:revisar_posts' && p.b.aprobar?.[0] === 77)).toBeTruthy();
  expect(pedidos.some((p) => /publicar/.test(p.a))).toBeFalsy();
});

test('Mercado: la lista de cuentas es configurable y el asistente responde en la página', async ({ page }) => {
  const pedidos = []; await abrir(page, { pedidos });
  await page.locator('details[data-pleg="lista"] > summary').click();   // (M2) plegado
  await page.locator('details[data-pleg="chat"] > summary').click();
  await page.locator('#mkUsuario').fill('@nuevamarca'); await page.locator('#mkAgregar button').click();
  await expect.poll(() => pedidos.some((p) => p.a === 'lista' && p.b.agregar === '@nuevamarca')).toBeTruthy();
  await page.locator('[data-sugerida="otramarca"]').click();
  await expect.poll(() => pedidos.some((p) => p.a === 'lista' && p.b.sugerida === true)).toBeTruthy();
  await page.locator('[data-quitar="2"]').click();
  await expect.poll(() => pedidos.some((p) => p.a === 'lista' && p.b.quitar === 2)).toBeTruthy();
  await page.waitForLoadState('networkidle');   // la lista se recarga después de quitar: preguntar cuando terminó de pintar
  // Si la pantalla se repinta justo al escribir (pasa en máquinas lentas), se vuelve a escribir y a preguntar.
  await expect(async () => {
    await page.locator('#mkPregunta').fill('¿Qué recreo?'); await page.locator('#mkPreguntar button').click();
    await expect(page.locator('#mkCharla .el')).toContainText('producto frío', { timeout: 2500 });
  }).toPass({ timeout: 15000 });
  await expect(page.locator('#mkCharla .el')).not.toContainText('[[');
});

test('Mercado en inglés: sin textos en español', async ({ page }) => {
  await abrir(page, { idioma: 'en', recreadas: [{ id: 8, creado: '2026-11-29T15:04:00Z', estado: 'descartada', post: null, motivo: 'Se parecía demasiado al original.', titulo: 'Other', texto: null, enlace: null, razon: null, url: null }] });
  await expect(page.locator('#mkInvestigar')).toContainText('Research the market');
  await expect(page.locator('[data-recrear]').first()).toContainText('Recreate with my brand');
  const texto = await page.locator('#cont').evaluate((n) => { const c = n.cloneNode(true); c.querySelectorAll('.mk-pq, .mk-gi-q, .ayuda, .mk-x, .mk-ch, #mkCharla').forEach((x) => { if (!x.classList.contains('mk-pie')) x.remove(); }); return c.innerText; });
  for (const es of ['Investigar', 'Recrear', 'seguidores', 'días', 'Cuentas', 'Agregar', 'Guardar', 'Pregúntale', 'aprobación', 'Ranking por', 'viernes', 'parecía']) expect(texto, `quedó «${es}» en la versión en inglés`).not.toContain(es);
});

test('Mercado: una cuenta sin el módulo no ve la pantalla ni el menú', async ({ page }) => {
  await abrir(page, { activo: false });
  await expect(page.locator('aside.lado a[href="#/inicio"]')).toBeAttached();
  await expect(page.locator('a[href="#/mercado"]')).toHaveCount(0);
  await expect(page.locator('#mkInvestigar')).toHaveCount(0);
});

// M2 · 9-dic-2026 · Regla de Matías (23:27): TODO botón de recrear o parecido abre la hoja de R2 (panel/detalle.js) con
// «¿Desea agregar algún detalle?» y, solo en las cuentas Empresas, «Agendar una producción» para CUALQUIER referencia (foto,
// carrusel o reel). En las de suscripción no aparece. Esta prueba recorre todos esos botones, en la computadora y en el celular:
//   Studio → Mercado: «Recrear con mi marca» (cuadrícula, visor, ranking detallado y una de hashtag), «Pedir un post así» (visor),
//     «Recrear algo que me gustó», «Recrear como video» y «Crear con mi producto» (Ideas del día);
//   Studio → Competencia: «Hacer una así» (cuadrícula y visor), «Pedir un post así» (visor y propuesta);
//   Studio → Aprobar: «Hacer uno así» de los reels con alcance (reel e idea);
//   Panel de escucha: «Hacer uno así» (reels con alcance) y «Hacer contenido con esto» (el insight).
// Todo con respuestas simuladas: no se crea nada, no se gasta nada y no se agenda nada de verdad (cada hoja se cancela).
import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { servidor, datosDemo, CUENTA } from './sentimiento-datos.mjs';

const DC = JSON.parse(readFileSync(new URL('./competencia-e5c-datos.json', import.meta.url)));
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
const AN = (tema, formato = 'foto') => ({ formato, gancho: 'pregunta directa', escena: 'una escena', tema, por_que: 'Se entiende en un segundo y da ganas de comentar.', idea: 'mostrar el producto', dia: 'lunes', hora: 10 });
const post = (id, extra = {}) => ({ id, cuenta: 'marcachica', hashtag: null, enlace: `https://www.instagram.com/p/AbC${id}/`, tipo: 'IMAGE', portada: `https://scontent.cdninstagram.com/v/p${id}.jpg`, publicado: '2026-12-07T18:00:00Z', me_gusta: 1200, comentarios: 80, vistas: null, seguidores: 8000, puntaje: 170, dia: 'lunes', hora: 13, laminas: 1, analisis: AN('lata fría'), ...extra });
const REELS = { mercado: true, reels: [{ id: 33, enlace: 'https://www.instagram.com/reel/AbC2/', cuenta: 'marcagrande', vistas: 1489135, seguidores: 11480132, alcance: 0.13, portada: null, tema: 'festival de motor', gancho: 'En medio de la nada' }], ideas: [{ id: 7, titulo: 'TaKá TaKá en la tarde', gancho: 'El bajón de las 3', enlace: null }] };

// La hoja: siempre el campo del detalle; «Agendar una producción» solo en Empresas. Se cancela sin pedir nada.
async function hoja(page, empresas, que) {
  const h = page.locator('dialog#hdHoja');
  await expect(h, `${que}: abre la hoja`).toBeVisible();
  await expect(h.locator('#hdDetalle'), `${que}: el campo del detalle`).toBeVisible();
  await expect(h.locator('label[for="hdDetalle"]')).toContainText(/agregar algún detalle/);
  await expect(h.locator('[data-hd-prod]'), `${que}: «Agendar una producción» ${empresas ? 'sí' : 'no'}`).toHaveCount(empresas ? 1 : 0);
  if (page.viewportSize().width < 500) { const bb = await h.boundingBox(); expect(bb.width).toBeGreaterThanOrEqual(page.viewportSize().width - 1); }
  await h.locator('.hd-bot button', { hasText: /Cancelar|Cancel/ }).click();
  await expect(h).toBeHidden();
}

async function studio(page, plan, pedidos) {
  await page.addInitScript(() => { sessionStorage.setItem('cw-cuenta-token', 'a'.repeat(32)); });
  await page.route(/https:\/\/[a-z0-9.-]+\.cdninstagram\.com\//, (r) => r.fulfill({ body: PNG, contentType: 'image/png' }));
  await page.route('https://www.instagram.com/**', (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html><body>visor</body>' }));
  await page.route('**/functions/v1/agente-*', (r) => r.fulfill({ json: {} }));
  await page.route('**/functions/v1/cuenta-cliente', async (r) => { const b = r.request().postDataJSON() || {};
    await r.fulfill({ json: b.accion === 'inicio' ? { cuenta: { nombre: 'Prueba', etapa: 'activa' }, usuario: { nombre: 'Prueba', rol: 'dueno' }, plan: { nombre: plan === 'empresas' ? 'Empresas' : 'Completo', plan }, conexiones: [], panel: { token: 'b'.repeat(32) } }
      : b.accion === 'arranque' ? { terminado: true, paso: 6, pasos: [] } : b.accion === 'panel_token' ? { token: 'b'.repeat(32) } : {} }); });
  await page.route('**/functions/v1/panel-cliente', async (r) => { const b = r.request().postDataJSON() || {}; pedidos.push('panel:' + b.accion);
    if (b.accion === 'posts') return r.fulfill({ json: { posts: [], yo: { rol: 'dueno', puede_editar: true, puede_aprobar: true }, producciones: [] } });
    if (b.accion === 'reels') return r.fulfill({ json: REELS });
    if (b.accion === 'competencia_ver') { const { _nota, ...d } = DC; return r.fulfill({ json: { ...d, competidores: d.competidores.map((c) => ({ ...c, organico: c.organico ? { ...c.organico, galeria: (c.organico.galeria || []).map((g) => ({ ...g, portada: `https://scontent.cdninstagram.com/v/g${g.id}.jpg` })) } : c.organico })) } }); }
    if (b.accion === 'marcas') return r.fulfill({ json: { marcas: DC.marcas || [], uso: [], yo: 'u:7' } });
    if (b.accion === 'producciones') return r.fulfill({ json: { producciones: [], marcas: [], sedes: [], puedo: { pedir: true }, trato: 'tu' } });
    return r.fulfill({ json: {} }); });
  await page.route('**/functions/v1/mercado-cliente', async (r) => { const b = r.request().postDataJSON() || {}; pedidos.push(b.accion);
    const est = { activo: true, imagenes: true, permiso_fotos: true, referencias: true, ideas: true, industria: 'bebidas', hashtags: ['energydrink'], cuentas: [{ id: 2, usuario: 'marcachica', origen: 'cuenta', activo: true, seguidores: 8000 }], ultima: { id: 1, creado: '2026-12-08T15:00:00Z', estado: 'lista', cuentas: 1, posts: 4, avisos: [] },
      sugeridas: [], productos: [{ id: 373, nombre: 'lata' }], tarifa: { investigacion: 10, imagen_ia: 2, pieza: 3, ideas: 2 }, limite: { cuentas: 12, hashtags: 3 },
      reel_video: { encendido: true, permitido: true, creditos: 63, tope: 6, quedan: 6 } };
    const j = b.accion === 'estado' ? est
      : b.accion === 'ranking' ? { dias: 7, total: 4, sin_explicar: 0, cuentas: [post(11), post(14, { tipo: 'VIDEO', producto_tipo: 'REELS', enlace: 'https://www.instagram.com/reel/AbC14/', analisis: AN('el ritual de la mañana', 'reel') })], hashtags: [post(15, { cuenta: null, hashtag: 'energydrink', seguidores: null, puntaje: null, analisis: AN('lata en la playa') })] }
      : b.accion === 'recreadas' ? { recreadas: [], referencias: [] } : b.accion === 'reel_ver' ? { reels: [], info: est.reel_video }
      : b.accion === 'ideas' ? { ideas: [{ id: 5, titulo: 'La lata del viernes', formato: 'foto', tema: 'fin de semana', propuesta: 'Una foto de la lata al atardecer', gancho: 'pregunta', por_que: 'Te funcionó el viernes', estado: 'nueva' }] }
      : b.accion === 'estilo_ver' ? { marcas: [] } : {};
    await r.fulfill({ json: j }); });
}

for (const plan of ['empresas', 'completo']) {
  const empresas = plan === 'empresas';
  test(`Todos los botones de recrear de Studio abren la hoja · cuenta ${empresas ? 'Empresas (con «Agendar una producción»)' : 'de suscripción (sin «Agendar»)'}`, async ({ page }) => {
    const pedidos = []; await studio(page, plan, pedidos);
    // ---- Mercado ----
    await page.goto('/panel/?lang=es#/mercado');
    await expect(page.locator('.mk-gi')).toHaveCount(3);
    await page.locator('.mk-gi [data-recrear="11"]').click(); await hoja(page, empresas, 'Mercado · cuadrícula');
    await page.locator('.mk-gi [data-recrear="15"]').click(); await hoja(page, empresas, 'Mercado · cuadrícula, de un hashtag');
    await page.locator('.mk-gi [data-mk-ver="11"]').click();
    await page.locator('#cxVisor [data-recrear]').click(); await hoja(page, empresas, 'Mercado · visor, Recrear');
    await page.locator('#cxVisor [data-mk-pedir]').click(); await hoja(page, empresas, 'Mercado · visor, Pedir un post así');
    await page.locator('#cxVisor .cx-v-c [data-cx-cerrar]').click();
    await page.locator('details[data-pleg="ranking"] > summary').click();
    await page.locator('.mk-p [data-recrear="15"]').click(); await hoja(page, empresas, 'Mercado · ranking detallado, Por hashtag');
    await page.locator('.mk-p [data-reel-video="14"]').click(); await hoja(page, empresas, 'Mercado · Recrear como video');
    await page.locator('#mkReferencia').click(); await page.locator('#mkRefEnlace').fill('https://www.example.com/promo'); await page.locator('#mkRefEnviar').click();
    await hoja(page, empresas, 'Mercado · Recrear algo que me gustó');
    await page.locator('#mkRefCerrar').click();
    await page.locator('[data-idea="5"][data-hacer="crear"]').click(); await hoja(page, empresas, 'Mercado · Ideas del día, Crear con mi producto');
    // ---- Competencia ----
    await page.goto('/panel/?lang=es&c=1#/competencia');
    await expect(page.locator('.cx-g').first()).toBeVisible({ timeout: 20_000 });
    await page.locator('#cont [data-cx-asi]').first().click(); await hoja(page, empresas, 'Competencia · cuadrícula, Hacer una así');
    await page.locator('.cx-g-img').first().click();
    await page.locator('#cxVisor [data-cx-asi]').click(); await hoja(page, empresas, 'Competencia · visor, Hacer una así');
    await page.locator('#cxVisor [data-cx-pedir-g]').click(); await hoja(page, empresas, 'Competencia · visor, Pedir un post así');
    await page.locator('#cxVisor .cx-v-c [data-cx-cerrar]').click();
    await page.locator('.cx-p2 [data-cx-usar]').first().click(); await hoja(page, empresas, 'Competencia · propuesta, Pedir un post así');
    // (C4 · 11-dic) Los anuncios de la competencia, arriba y en el detalle: «Hacer un ad así».
    await page.locator('#cxAds [data-cx-adasi]').first().click(); await hoja(page, empresas, 'Competencia · anuncio, Hacer un ad así');
    await page.locator('details.cx-det summary', { hasText: 'Detalle por competidor' }).click();
    await page.locator('.cxd-ads [data-cx-adasi]').first().click(); await hoja(page, empresas, 'Competencia · detalle, Hacer un ad así');
    // ---- Aprobar: reels con alcance ----
    await page.goto('/panel/?lang=es&a=1#/aprobar');
    await page.locator('#pzReels [data-pzreel="33"]').click(); await hoja(page, empresas, 'Aprobar · reels con alcance, Hacer uno así');
    await page.locator('#pzReels [data-pzidea="7"]').click(); await hoja(page, empresas, 'Aprobar · idea, Hacer uno así');
    // Nada se pidió: ni recrear, ni referencia, ni idea, ni guion de reel, ni producción.
    expect(pedidos.filter((a) => ['recrear', 'referencia', 'idea', 'reel_plan', 'panel:agendar_produccion', 'panel:competencia_usar', 'panel:ad_crear'].includes(a))).toEqual([]);
  });

  test(`Panel de escucha: «Hacer uno así» y «Hacer contenido con esto» abren la hoja · ${empresas ? 'Empresas' : 'suscripción'}`, async ({ page }) => {
    const s = servidor({ datos: { ...datosDemo(), cuenta: { ...CUENTA, plan_codigo: empresas ? 'empresas' : 'completo' } }, manejar: (a) => (a === 'reels' ? REELS : undefined) });
    await page.route('**/functions/v1/**', s.responder);
    await page.goto(`/escucha/#t=${'b'.repeat(32)}`);
    await page.waitForSelector('#vPanel:not(.oculto)');
    await page.waitForSelector('#ideasBox .caja');
    await page.locator('#ideasBox .idea').first().locator('button').click();
    await page.locator('#pzOk').click(); await hoja(page, empresas, 'Escucha · Hacer contenido con esto');
    expect(s.pedidos.some((p) => p.accion === 'contenido_desde')).toBe(false);
    await page.evaluate(() => { if (typeof cerrarHoja === 'function') cerrarHoja(); irA('contenido'); });
    await page.evaluate(() => cargarPosts(true));
    await page.locator('#csReels [data-pzreel="33"]').click(); await hoja(page, empresas, 'Escucha · Hacer uno así');
    if (empresas) {   // «Agendar» llena el formulario de producción de este panel (agendar_produccion de siempre, con la referencia y el detalle)
      await page.locator('#csReels [data-pzreel="33"]').click();
      await page.locator('#hdHoja #hdDetalle').fill('con la lata de piña');
      await page.locator('#hdHoja [data-hd-prod]').click();
      await expect(page.locator('#prodIdea')).toHaveValue(/festival de motor.*con la lata de piña/s);
      await expect(page.locator('#prodRefNota')).toBeVisible();
      await page.locator('#prodFecha').fill(new Date(Date.now() + 3 * 864e5).toISOString().slice(0, 10));
      await page.locator('#formProd button[type=submit]').click();
      await expect.poll(() => s.pedidos.find((p) => p.accion === 'agendar_produccion')).toMatchObject({ enlaces: ['https://www.instagram.com/reel/AbC2/'], detalles: 'con la lata de piña' });
    }
  });
}

// Regla de Matías (10-dic, 00:09): todo lo nuevo en español y en inglés; cambiar el idioma cambia toda la pantalla, también el visor y la hoja.
test('Mercado en inglés a 390: la cuadrícula, el resumen, los filtros, el visor y la hoja, sin textos en español', async ({ page }) => {
  test.skip(page.viewportSize().width > 500, 'la pasada en inglés es en el celular');
  const pedidos = []; await studio(page, 'empresas', pedidos);
  await page.goto('/panel/?lang=en#/mercado');
  await expect(page.locator('.mk-gi')).toHaveCount(3);
  await expect(page.locator('#mkResumen')).toContainText('Top response');
  await expect(page.locator('#mkGalT')).toHaveText('What works');
  await expect(page.locator('.mk-fil')).toContainText('Format');
  await expect(page.locator('.mk-gi [data-recrear="11"]')).toHaveText('Recreate with my brand');
  await expect(page.locator('details[data-pleg="ranking"] > summary')).toContainText('Detailed ranking');
  await page.locator('.mk-gi [data-mk-ver="11"]').click();
  const v = page.locator('#cxVisor');
  await expect(v.locator('.cx-v-q .mono')).toHaveText('Why it worked');
  await expect(v.locator('[data-mk-pedir]')).toContainText('Request a post like it');
  await expect(v).toContainText('response per 1,000 followers');
  await v.locator('[data-recrear]').click();
  const h = page.locator('#hdHoja');
  await expect(h.locator('label[for="hdDetalle"]')).toContainText('Want to add any detail?');
  await expect(h.locator('[data-hd-prod]')).toHaveText('Schedule a production');
  await expect(h).toContainText('You can also produce something like it');
  const textos = await page.evaluate(() => [document.querySelector('#cont').innerText, document.querySelector('#cxVisor').innerText, document.querySelector('#hdHoja').innerText].join('\n'));
  for (const es of ['Recrear', 'Pedir un post', 'Por qué funcionó', 'Lo que funciona', 'Esta semana', 'La de más respuesta', 'Toca una', 'Formato:', 'Ranking detallado', 'Cuentas que miras', 'agregar algún detalle', 'Agendar', 'Ver en Instagram', 'interacciones']) expect(textos, `quedó «${es}» en inglés`).not.toContain(es);
});

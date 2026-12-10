// 7-dic-2026 · «Recrear como video» en la pantalla Mercado (planes Completo y Empresas y cuentas «sin tope»).
// Antes de pedir se ve «Recrear como video · 63 créditos» y lo que queda del mes; los demás planes ven «Disponible en el plan
// Completo»; el reel muestra cada paso, después el video grande, «Descargar» y «Mandar a Aprobar»; si no pasa el control no se
// cobra y se elige «Usarla igual» o «Descartar». Las respuestas del servidor se simulan: no se genera ningún video.
import { test, expect } from '@playwright/test';
import { abrirPlegados } from './util.mjs';

const MALO = '<img src=x onerror="window.__xss=1">';
const info = (x = {}) => ({ encendido: true, creditos: 63, segundos: 15, permitido: true, sin_tope: false, tope: 2, usados: 0, intentos: 0, quedan: 2, motivo: null, plan: 'completo', ...x });
const estado = (rv) => ({ activo: true, imagenes: true, permiso_fotos: true, industria: 'bebidas', hashtags: [], cuentas: [{ id: 1, usuario: 'marcagrande', origen: 'sistema', activo: true, seguidores: 900000 }],
  ultima: { id: 5, creado: '2026-12-06T15:00:00Z', estado: 'lista', cuentas: 1, posts: 9, avisos: [] }, sugeridas: [], productos: [{ id: 70, nombre: 'lata' }],
  tarifa: { investigacion: 10, imagen_ia: 4, pieza: 3, ideas: 2 }, limite: { cuentas: 12, hashtags: 3 }, creditos: { usados: 100, total: 5000, restantes: 4900 }, reel_video: rv });
const post = (id, tipo, formato) => ({ id, cuenta: 'marcagrande', hashtag: null, enlace: `https://www.instagram.com/reel/AbC${id}/`, tipo, publicado: '2026-12-05T18:00:00Z', me_gusta: 900, comentarios: 40, vistas: 80000, seguidores: 900000, puntaje: 1.1, dia: 'viernes', hora: 13,
  analisis: { formato, gancho: 'Calor', escena: 'Una lata en la playa', tema: 'calor', por_que: 'Gancho en un segundo.', idea: 'El producto rescata el día.' } });
const R = {
  activo: { id: 31, estado: 'pidiendo', paso: 2, de: 5, titulo: 'El calor no avisa', tomas: [{ n: 1, frase: 'El calor no avisa' }, { n: 2, frase: '' }], creditos: 0, creditos_reel: 63, video: null, control: null, revisable: false },
  listo: { id: 32, estado: 'listo', paso: 5, de: 5, titulo: 'Tu energía tampoco', texto: 'El calor no avisa.', tomas: [{ n: 1 }, { n: 2 }, { n: 3 }], segundos: 16.5, creditos: 63, creditos_reel: 63, video: 'https://ejemplo.test/r32.mp4', descarga: 'https://ejemplo.test/r32.mp4?download=reel-32.mp4', portada: 'https://ejemplo.test/r32.jpg', control: { veredicto: 'pasa' }, revisable: false },
  malo: { id: 33, estado: 'descartado', paso: 0, de: 5, titulo: `Lata ${MALO}`, tomas: [{ n: 1 }, { n: 2 }], segundos: 12.3, creditos: 0, creditos_reel: 63, video: 'https://ejemplo.test/r33.mp4', descarga: 'https://ejemplo.test/r33.mp4?download=reel-33.mp4',
    control: { veredicto: 'descartada', motivo: `Toma 2: tu producto cambia (forma, etiqueta, logo o color). ${MALO}`, cuadros: [{ toma: 1, pasa: true, url: 'https://ejemplo.test/c11.jpg' }, { toma: 2, pasa: false, motivo: 'El logo se deforma', url: 'https://ejemplo.test/c22.jpg' }] }, revisable: true },
  error: { id: 34, estado: 'error', paso: 0, de: 5, titulo: 'Otro', tomas: [], creditos: 0, video: null, control: null, revisable: false, motivo: 'El proveedor de video no pudo hacer una toma.' },
};

async function abrir(page, { idioma = 'es', pedidos = [], rv = info(), reels = [], plan } = {}) {
  await page.addInitScript(() => { sessionStorage.setItem('cw-cuenta-token', 'a'.repeat(32)); });
  await page.route('**/functions/v1/cuenta-cliente', async (r) => { const b = r.request().postDataJSON() || {};
    const j = b.accion === 'inicio' ? { cuenta: { nombre: 'Bataka', etapa: 'activa' }, usuario: { nombre: 'Prueba', rol: 'admin' }, plan: { nombre: 'Completo' }, conexiones: [], panel: { token: 'b'.repeat(32) }, consumo: { usados: 100, total: 5000 } }
      : b.accion === 'arranque' ? { terminado: true, paso: 6, pasos: [] } : b.accion === 'panel_token' ? { token: 'b'.repeat(32) } : {};
    await r.fulfill({ json: j }); });
  await page.route('**/functions/v1/panel-cliente', async (r) => { const b = r.request().postDataJSON() || {}; pedidos.push({ a: 'panel:' + b.accion, b }); await r.fulfill({ json: b.accion === 'posts' ? { posts: [] } : {} }); });
  await page.route('**/functions/v1/mercado-cliente', async (r) => { const b = r.request().postDataJSON() || {}; pedidos.push({ a: b.accion, b });
    const j = b.accion === 'estado' ? estado(rv) : b.accion === 'ranking' ? { dias: 7, cuentas: [post(11, 'VIDEO', 'reel'), post(12, 'IMAGE', 'foto')], hashtags: [] } : b.accion === 'recreadas' ? { recreadas: [] }
      : b.accion === 'reel_ver' ? { reels, info: rv } : b.accion === 'reel_plan' ? (plan ? plan(b) : { ok: true, id: 40, plan: { texto: 'x', cierre: 'Pídela hoy', tomas: [{ n: 1, frase: 'El calor no avisa' }, { n: 2, frase: `Tu energía ${MALO}` }, { n: 3, frase: '' }] }, costo: { creditos: 63, segundos: 15, tomas: 3 }, cupo: rv })
      : b.accion === 'reel_empezar' ? { ok: true, id: 40, estado: 'cuadros' } : b.accion === 'reel_aprobar' ? { ok: true, post: 77 } : b.accion === 'reel_decidir' ? { ok: true, estado: b.decision === 'usar' ? 'listo' : 'descartado', cobrado: b.decision === 'usar' ? 63 : 0 } : {};
    if (j && j.__status) return r.fulfill({ status: j.__status, json: j.json });
    await r.fulfill({ json: j }); });
  await page.route('https://ejemplo.test/**', (r) => r.fulfill({ status: 200, body: '', contentType: r.request().url().includes('.jpg') ? 'image/jpeg' : 'video/mp4' }));
  await page.route('**/functions/v1/agente-*', (r) => r.fulfill({ json: {} }));
  await page.goto(`/panel/?lang=${idioma}#/mercado`);
  await abrirPlegados(page, ['ranking']);   // (M2) el botón «Recrear como video» vive en el ranking detallado, plegado
}

test('Reels en video: el botón dice el costo y lo que queda del mes, solo en los reels', async ({ page }) => {
  await abrir(page);
  const b = page.locator('[data-reel-video]');
  await expect(b).toHaveCount(1);                                         // solo el reel; la foto no lo tiene
  await expect(b).toContainText('Recrear como video · 63 créditos');
  await expect(page.locator('.mk-rvq')).toContainText('Te quedan 2 de 2 reels en video este mes');
});

test('Reels en video: antes de pedir se ve el guion y el costo; cancelar no pide nada y confirmar empieza', async ({ page }) => {
  const pedidos = []; await abrir(page, { pedidos });
  await page.locator('[data-reel-video]').click();
  await page.locator('dialog#hdHoja [data-hd-crear]').click();   // (M2 · 23:27) primero la hoja del detalle; vacío, igual que antes
  const d = page.locator('dialog#stDialogo');
  await expect(d).toContainText('Toma 1 · 5 s · «El calor no avisa»');
  await expect(d).toContainText('Cierre de tu marca · «Pídela hoy»');
  await expect(d).toContainText('Recrear como video · 63 créditos');
  await expect(d).toContainText('Solo se cobra si pasa el control de calidad');
  await expect(d).toContainText('Te quedan 2 de 2 reels en video este mes');
  expect(await page.evaluate(() => window.__xss)).toBeUndefined();
  await d.locator('button[value="cancelar"]').click();
  expect(pedidos.filter((p) => p.a === 'reel_empezar')).toHaveLength(0);
  expect(pedidos.find((p) => p.a === 'reel_plan').b.post).toBe(11);
  await page.locator('[data-reel-video]').click();
  await page.locator('dialog#hdHoja [data-hd-crear]').click();
  await page.locator('dialog#stDialogo button[value="si"]').click();
  await expect.poll(() => pedidos.find((p) => p.a === 'reel_empezar')?.b).toMatchObject({ accion: 'reel_empezar', id: 40 });
});

test('Reels en video: los demás planes ven «Disponible en el plan Completo»', async ({ page }) => {
  const pedidos = []; await abrir(page, { pedidos, rv: info({ permitido: false, motivo: 'plan', plan: 'esencial', tope: null, quedan: null }) });
  const a = page.locator('.mk-p').first().locator('[data-reel-plan]');
  await expect(a).toContainText('Recrear como video · Disponible en el plan Completo');
  await expect(a).toHaveAttribute('href', /cuenta\/#plan/);
  await expect(page.locator('[data-reel-video]')).toHaveCount(0);
});

test('Reels en video: con el tope del mes usado, el botón lo dice; apagado no aparece', async ({ page }) => {
  await abrir(page, { rv: info({ usados: 2, quedan: 0, motivo: 'tope_mes' }) });
  await expect(page.locator('.mk-rvb').first()).toContainText('Ya usaste tus 2 de este mes');
  await expect(page.locator('.mk-rvb').first()).toBeDisabled();
});
test('Reels en video: con el interruptor apagado no hay botón ni sección', async ({ page }) => {
  const pedidos = []; await abrir(page, { pedidos, rv: info({ encendido: false }) });
  await expect(page.locator('.mk-p').first()).toBeVisible();
  await expect(page.locator('.mk-rvb')).toHaveCount(0);
  expect(pedidos.filter((p) => p.a === 'reel_ver')).toHaveLength(0);
});

test('Reels en video: el estado mientras se hace, el video grande, descargar y mandar a Aprobar', async ({ page }) => {
  const pedidos = []; await abrir(page, { pedidos, reels: [R.activo, R.listo, R.error] });
  const act = page.locator('#reel-31');
  await expect(act).toHaveAttribute('aria-busy', 'true');
  await expect(act.locator('[aria-current="step"]')).toContainText('Video de cada toma');
  await expect(act).toContainText('te avisamos en la campana');
  const listo = page.locator('#reel-32');
  await expect(listo.locator('video')).toHaveAttribute('src', 'https://ejemplo.test/r32.mp4');
  await expect(listo.locator('a[download]')).toHaveAttribute('href', /download=reel-32\.mp4/);
  await expect(listo).toContainText('Usó 63 créditos');
  await expect(page.locator('#reel-34')).toContainText('No se cobró');
  await listo.locator('[data-reel-aprobar]').click();
  await expect.poll(() => pedidos.find((p) => p.a === 'reel_aprobar')?.b?.id).toBe(32);
  await expect(page.locator('#toast, .toast').first()).toContainText(/Aprobar/);
});

test('Reels en video: si no pasa el control se ve por qué, no se cobra y se elige «Usarla igual» o «Descartar»', async ({ page }) => {
  const pedidos = []; await abrir(page, { pedidos, reels: [R.malo] });
  const k = page.locator('#reel-33');
  await expect(k).toContainText('No pasó el control');
  await expect(k).toContainText('Toma 2: tu producto cambia');
  await expect(k).toContainText('No se cobró');
  await expect(k.locator('.mk-rvc img')).toHaveCount(1);                   // solo el cuadro que no pasó
  expect(await page.evaluate(() => window.__xss)).toBeUndefined();
  await expect(k.locator('[data-reel-usar]')).toContainText('Usarla igual · 63 créditos');
  await k.locator('[data-reel-quitar]').click();
  await expect.poll(() => pedidos.find((p) => p.a === 'reel_decidir')?.b).toMatchObject({ id: 33, decision: 'descartar' });
  await page.locator('#reel-33 [data-reel-usar]').click();
  await expect(page.locator('dialog#stDialogo')).toContainText('Usa 63 créditos');
  await page.locator('dialog#stDialogo button[value="si"]').click();
  await expect.poll(() => pedidos.filter((p) => p.a === 'reel_decidir').map((p) => p.b.decision)).toContain('usar');
});

test('Reels en video: en inglés no quedan textos en español', async ({ page }) => {
  await abrir(page, { idioma: 'en', reels: [R.activo, R.listo, R.malo] });
  await expect(page.locator('[data-reel-video]')).toContainText('Recreate as video · 63 credits');
  await expect(page.locator('#mkReels')).toContainText('Video reels');
  const txt = await page.locator('#mkReels').innerText();
  for (const es of ['Recrear como video', 'Descargar', 'Mandar a Aprobar', 'Usarla igual', 'No se cobró', 'Te quedan', 'Video de cada toma']) expect(txt).not.toContain(es);
  await expect(page.locator('#reel-33')).toContainText('Use it anyway · 63 credits');
});

test('Reels en video: nada se sale de la pantalla en el celular', async ({ page }) => {
  await abrir(page, { reels: [R.activo, R.listo, R.malo] });
  await expect(page.locator('#reel-32 video')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1);
});

test('Reels en video: uno que no pasó ofrece «Intentar otra vez» y avisa que se cobra aunque no pase', async ({ page }) => {
  const pedidos = []; await abrir(page, { pedidos, reels: [R.malo] });
  const k = page.locator('#reel-33');
  await expect(k.locator('[data-reel-otra]')).toContainText('Intentar otra vez · 63 créditos');
  await expect(k).toContainText('se cobra aunque no pase el control');
  await k.locator('[data-reel-otra]').click();
  await expect(page.locator('dialog#stDialogo')).toContainText('usa 63 créditos aunque no pase el control de calidad');
  await page.locator('dialog#stDialogo button[value="si"]').click();
  await expect.poll(() => pedidos.find((p) => p.a === 'reel_reintentar')?.b?.id).toBe(33);
});

// Revisión del 4-dic-2026 · Fase 7: Ads por marca, SIN GASTO. El presupuesto del mes por marca, lo aprobado y lo que queda;
// lo gastado y los resultados «Sin conectar» (no se inventan); los ads por aprobar con su porqué, su público y su texto revisado;
// aprobar deja el ad «listo para lanzar»; lanzar está apagado y dice qué falta; y «Crear un post» como ad u orgánico.
// Las respuestas del servidor se simulan (con el mismo tope que pone el servidor): no se envía nada ni se gasta nada.
import { test, expect } from '@playwright/test';

const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
const IMG = 'https://ejemplo.test/';
const H = 3600e3;
const dia = (n) => { const d = new Date(Date.now() - 5 * H); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const en = (n, h) => new Date(`${dia(n)}T${h}:00-05:00`).toISOString();
const pz = (id, titulo, marca, extra = {}) => ({ id, lote: dia(1), formato: 'Post', red: 'Instagram', titulo, origen: 'manual', clase: 'post', estado: 'por_revisar', version: 1, programar_en: en(1 + (id % 3), '13:00'), slides: [IMG + id + '.jpg'], texto: 'Texto de ' + titulo, hashtags: [], senal: { id: 'PEDIDO', tipo: 'pedido' }, por_que: 'Lo pediste tú.', marca, comentarios: 0, uso: 'organico', ...extra });
const FALTA = ['Que Creative Whisper encienda los ads en el servidor.', 'Que Meta apruebe el permiso para crear ads (ads_management). Está en revisión de la app.', 'Conectar tu cuenta publicitaria de Meta.'];

// Un servidor de mentira con las mismas reglas que panel-cliente/ads.ts: el tope por marca no se pasa.
function servidor({ marcas = ['BMW', 'MINI'], rol = 'dueno', listo = true, topes = { BMW: 100 } } = {}) {
  const st = { pedidos: [], marcas, topes: { ...topes }, ads: [], sig: 500, lista: [pz(901, 'Serie 3 en oferta', 'BMW'), pz(902, 'Cooper eléctrico', 'MINI', { uso: 'ad' })],
    yo: { rol, nombre: 'Prueba', puede_editar: rol !== 'lector', puede_aprobar: rol === 'dueno' } };
  const comp = (m) => st.ads.filter((a) => a.marca === m && a.estado === 'listo').reduce((s, a) => s + a.presupuesto_usd, 0);
  const resto = (m, sin) => (st.topes[m] || 0) - comp(m) + (sin && sin.estado === 'listo' ? sin.presupuesto_usd : 0);
  const fila = (m) => { const t = st.topes[m] || null, c = comp(m), de = st.ads.filter((a) => a.marca === m);
    return { marca: m, tope: t, comprometido: c, restante: t ? t - c : null, uso_pct: t ? Math.round((100 * c) / t) : null, por_aprobar: de.filter((a) => a.estado === 'por_aprobar').length, listos: de.filter((a) => a.estado === 'listo').length, activos: 0, gastado_usd: null, resultados: null }; };
  const ver = () => (!listo ? { listo_db: false, puedo: { editar: st.yo.puede_editar, aprobar: st.yo.puede_aprobar } } : {
    listo_db: true, mes: dia(0).slice(0, 8) + '01', marcas: st.marcas, por_marca: (st.marcas.length >= 2 ? st.marcas : ['']).map(fila), ads: st.ads.filter((a) => a.estado !== 'descartado'),
    conexion: { conectado: false, motivo: 'Tu cuenta publicitaria todavía no está conectada: Meta está revisando el permiso de ads.' },
    lanzar: { encendido: false, meta: 'sin_pedir', cuenta_anuncios: false, falta: FALTA }, puedo: { editar: st.yo.puede_editar, aprobar: st.yo.puede_aprobar, presupuesto: st.yo.puede_aprobar } });
  const nuevoAd = (x) => { const a = { id: ++st.sig, estado: 'por_aprobar', dias: 7, confirmar: [], avisos: [], publico: { texto: 'Personas en Quito parecidas a quienes te escriben sobre «X1».', edad: '18 a 54' }, imagen: IMG + 'ad.jpg', ...x }; st.ads.push(a); return a; };
  st.manejar = async (r) => {
    const b = r.request().postDataJSON() || {}; st.pedidos.push({ a: b.accion, b });
    const no = (error) => r.fulfill({ status: 400, json: { error } });
    const a = st.ads.find((x) => x.id === Number(b.id));
    if (b.accion === 'posts') return r.fulfill({ json: { posts: st.lista, yo: st.yo, horas: null, cierre: null, producciones: [] } });
    if (b.accion === 'marcas') return r.fulfill({ json: { marcas: st.marcas, yo: 'u:7', uso: [] } });
    if (b.accion === 'avisos') return r.fulfill({ json: { avisos: st.avisos || [], no_leidos: (st.avisos || []).length, yo: st.yo, push: { disponible: false } } });
    if (b.accion === 'ads_ver') return r.fulfill({ json: ver() });
    if (b.accion === 'ads_presupuesto') { if (!st.yo.puede_aprobar) return r.fulfill({ status: 403, json: { error: 'El presupuesto lo pone la persona dueña de la cuenta.' } }); st.topes[b.marca] = Number(b.mensual_usd); return r.fulfill({ json: { ok: true } }); }
    if (b.accion === 'ads_proponer') {
      if (!st.topes.BMW) return r.fulfill({ json: { ok: true, creados: 0, motivo: 'sin_tope', sin_tope: ['BMW'] } });
      nuevoAd({ marca: 'BMW', origen: 'sentimiento', titulo: 'El X1 en Quito <b>ya</b>', por_que: '3 personas mostraron interés de compra sobre «X1».', texto: 'Pregúntanos por el X1 desde [confirmar: precio]. Escríbenos.', confirmar: ['precio'], presupuesto_usd: 25 });
      nuevoAd({ marca: 'BMW', origen: 'mercado', titulo: 'Ruta de fin de semana', por_que: 'En el Mercado, una publicación sobre «rutas» de @rutas.ec tuvo 1200 me gusta y 45 comentarios.', texto: 'Una ruta con tu BMW.', presupuesto_usd: 20 });
      return r.fulfill({ json: { ok: true, creados: 2 } });
    }
    if (b.accion === 'ad_aprobar') { if (!st.yo.puede_aprobar) return r.fulfill({ status: 403, json: { error: 'Los ads los aprueba la persona dueña de la cuenta.' } }); if (a.presupuesto_usd > resto(a.marca)) return no(`Pasa el tope del mes. Quedan US$ ${resto(a.marca).toFixed(2)} de US$ ${st.topes[a.marca].toFixed(2)}.`); a.estado = 'listo'; return r.fulfill({ json: { ok: true } }); }
    if (b.accion === 'ad_editar') { if (b.presupuesto_usd != null && b.presupuesto_usd > resto(a.marca, a)) return no(`Pasa el tope del mes. Quedan US$ ${resto(a.marca, a).toFixed(2)} de US$ ${st.topes[a.marca].toFixed(2)}.`);
      if (b.texto) a.texto = b.texto; if (b.presupuesto_usd != null) a.presupuesto_usd = b.presupuesto_usd; if (b.dias) a.dias = b.dias; const volvio = a.estado === 'listo'; a.estado = 'por_aprobar'; return r.fulfill({ json: { ok: true, volvio } }); }
    if (b.accion === 'ad_descartar') { a.estado = 'descartado'; return r.fulfill({ json: { ok: true } }); }
    if (b.accion === 'ad_lanzar') return r.fulfill({ status: 409, json: { apagado: true, error: 'Todavía no se puede lanzar.', falta: FALTA } });
    if (b.accion === 'ad_desde_post') { const p = st.lista.find((x) => x.id === b.post_id) || { marca: null, titulo: 'Nuevo' }, mk = st.marcas.length >= 2 ? p.marca || '' : ''; if (b.presupuesto_usd > resto(mk)) return no('Pasa el tope del mes.'); nuevoAd({ marca: mk, origen: 'crear', titulo: p.titulo, por_que: 'Lo pediste como ad al crear el post.', texto: 'x', presupuesto_usd: b.presupuesto_usd, dias: b.dias }); return r.fulfill({ json: { ok: true } }); }
    if (b.accion === 'post_marca') return r.fulfill({ json: { ok: true, marca: b.marca } });
    return r.fulfill({ json: {} });
  };
  return st;
}
async function studio(page, st, hash = '#/ads') {
  page.on('dialog', (d) => { throw new Error('ventana del navegador: ' + d.message()); });
  await page.route('https://ejemplo.test/**', (r) => r.fulfill({ body: PNG, contentType: 'image/png' }));
  await page.route('**/functions/v1/agente-*', (r) => r.fulfill({ json: {} }));
  await page.route('**/functions/v1/mercado-cliente', async (r) => { const b = r.request().postDataJSON() || {}; st.pedidos.push({ a: 'mercado:' + b.accion, b });
    if (b.accion === 'crear_post') st.lista.push(pz(950, 'Nuevo Serie 3', st.marcas.length >= 2 ? 'BMW' : null));
    await r.fulfill({ json: b.accion === 'crear_opciones' ? { ia: false, productos: [], tarifa: { pieza: 3, imagen_ia: 2 }, max_opciones: 1, por_revisar: [] } : b.accion === 'crear_post' ? { ok: true, post: 950 } : b.accion === 'estado' ? { activo: false } : {} }); });
  await page.addInitScript(() => { sessionStorage.setItem('cw-cuenta-token', 'a'.repeat(32)); });
  await page.route('**/functions/v1/cuenta-cliente', async (r) => { const b = r.request().postDataJSON() || {}; st.pedidos.push({ a: 'cuenta:' + b.accion, b });
    await r.fulfill({ json: b.accion === 'inicio' ? { cuenta: { nombre: 'Autos Prueba', etapa: 'activa' }, usuario: { nombre: 'Prueba', rol: st.yo.rol }, plan: { nombre: 'Empresas' }, conexiones: [], panel: { token: 'b'.repeat(32) }, consumo: { total: 100, usados: 40, restantes: 60 } }
      : b.accion === 'arranque' ? { terminado: true, paso: 6, pasos: [] } : b.accion === 'panel_token' ? { token: 'b'.repeat(32) } : b.accion === 'archivo_subir' ? { id: 77 } : {} }); });
  await page.route('**/functions/v1/panel-cliente', st.manejar);
  await page.goto(`/panel/?lang=es${hash}`);
}
const marca = (page, n) => page.locator(`[data-ads-marca="${n}"]`);

test('Ads · por marca: presupuesto, aprobado, lo que queda y «Sin conectar» en lo gastado y los resultados', async ({ page }) => {
  const st = servidor(); await studio(page, st);
  await expect(page.locator('#cont h1')).toHaveText('Ads');
  await expect(page.locator('.ad-seg')).toContainText('Ningún ad se lanza ni gasta sin tu aprobación');
  await expect(marca(page, 'BMW')).toContainText('US$ 100 al mes');
  await expect(marca(page, 'BMW')).toContainText('Queda US$ 100');
  await expect(marca(page, 'MINI')).toContainText('Sin presupuesto');
  await expect(marca(page, 'BMW').locator('.ad-kpi .sin')).toHaveText(['Sin conectar', 'Sin conectar']);   // gastado y resultados: nada inventado
  await expect(page.locator('.ad-falta')).toContainText('Para crear tus ads en Meta (apagados) falta');
  await expect(page.locator('.ad-falta li')).toHaveCount(3);
  await expect(page.locator('.lado a[href="#/ads"], .movil-nav a[href="#/ads"]').first()).toBeAttached();
  if (process.env.CAPTURAS) await page.screenshot({ path: `${process.env.CAPTURAS}/ads-${page.viewportSize().width}.png`, fullPage: true });
});

test('Ads · la dueña pone el presupuesto de una marca; el filtro de marca muestra solo esa marca', async ({ page }) => {
  const st = servidor(); await studio(page, st);
  await marca(page, 'MINI').locator('input').fill('60');
  await marca(page, 'MINI').getByRole('button', { name: 'Guardar' }).click();
  await expect(page.locator('.toast')).toHaveText('Listo: presupuesto guardado.');
  expect(st.pedidos.find((p) => p.a === 'ads_presupuesto').b).toMatchObject({ marca: 'MINI', mensual_usd: '60' });
  await expect(marca(page, 'MINI')).toContainText('US$ 60 al mes');
  await page.locator('#marcaHost').locator('select').selectOption({ label: 'BMW' });
  await expect(page.locator('[data-ads-marca]')).toHaveCount(1);
  await expect(marca(page, 'BMW')).toBeVisible();
});

test('Ads · proponer, ver el porqué, aprobar (no lanza) y el tope que no se pasa', async ({ page }) => {
  const st = servidor(); await studio(page, st);
  await page.locator('#adsProponer').click();
  await expect(page.locator('.toast')).toHaveText('Listo: 2 ads por aprobar.');
  const ads = page.locator('.ad');
  await expect(ads).toHaveCount(2);
  await expect(ads.first().locator('h3')).toHaveText('El X1 en Quito <b>ya</b>');   // lo que escribe el cliente va escapado
  await expect(ads.first()).toContainText('3 personas mostraron interés de compra');
  await expect(ads.first()).toContainText('Público sugerido');
  await expect(ads.first().locator('mark.conf')).toHaveCount(1);   // el texto revisado marca lo que hay que confirmar
  await expect(ads.first().locator('.pz-or-gente')).toBeVisible();
  await expect(ads.nth(1).locator('.pz-or-mercado')).toBeVisible();
  await expect(ads.nth(1)).toContainText('1200 me gusta y 45 comentarios');
  await ads.first().getByRole('button', { name: 'Aprobar' }).click();
  await expect(page.locator('.toast')).toContainText('listo para lanzar. No se gastó nada');
  await expect(page.locator('.ad .pill.ok')).toHaveText('Listo para lanzar');
  await expect(page.getByRole('button', { name: 'Lanzar' })).toBeDisabled();
  await expect(marca(page, 'BMW')).toContainText('Queda US$ 75');
  // Subir el otro por encima de lo que queda: el servidor lo rechaza y la pantalla lo dice.
  await page.locator('.ad', { hasText: 'Ruta de fin de semana' }).getByRole('button', { name: 'Editar' }).click();
  await page.locator('[data-ad-form] input[name="monto"]').fill('90');
  await page.locator('[data-ad-form]').getByRole('button', { name: 'Guardar' }).click();
  await expect(page.locator('.toast')).toContainText('Pasa el tope del mes. Quedan US$ 75.00');
  await page.locator('[data-ad-form] input[name="monto"]').fill('30');
  await page.locator('[data-ad-form]').getByRole('button', { name: 'Guardar' }).click();
  await expect(page.locator('.toast')).toHaveText('Guardado.');
  await page.locator('.ad', { hasText: 'Ruta de fin de semana' }).getByRole('button', { name: 'Descartar' }).click();
  await expect(page.locator('.ad', { hasText: 'Ruta de fin de semana' })).toHaveCount(0);
  expect(st.pedidos.some((p) => p.a === 'ad_lanzar')).toBe(false);
});

test('Ads · quien administra propone pero no aprueba ni pone presupuesto', async ({ page }) => {
  const st = servidor({ rol: 'admin' }); await studio(page, st);
  await expect(page.locator('[data-ads-tope]')).toHaveCount(0);
  await expect(page.locator('.ad-pres')).toContainText('Lo pone la persona dueña de la cuenta.');
  await page.locator('#adsProponer').click();
  await expect(page.locator('.ad')).toHaveCount(2);
  await expect(page.getByRole('button', { name: 'Aprobar' })).toHaveCount(0);
  await expect(page.locator('.ad').first()).toContainText('Lo aprueba la persona dueña de la cuenta.');
});

test('Ads · sin presupuesto no se propone nada', async ({ page }) => {
  const st = servidor({ topes: {} }); await studio(page, st);
  await page.locator('#adsProponer').click();
  await expect(page.locator('.toast')).toHaveText('Primero pon el presupuesto del mes.');
  await expect(page.locator('.ad')).toHaveCount(0);
});

test('Ads · si Ads todavía no está listo en la cuenta, lo dice y no muestra botones', async ({ page }) => {
  const st = servidor({ listo: false }); await studio(page, st);
  await expect(page.locator('#cont .vacio')).toContainText('Ads todavía no está listo en tu cuenta');
  await expect(page.locator('#adsProponer, [data-ads-tope]')).toHaveCount(0);
});

test('Crear un post · ¿ad u orgánico?: como ad pide monto y días dentro del tope y queda por aprobar en Ads', async ({ page }) => {
  const st = servidor({ marcas: ['bataka'], topes: { '': 50 } }); st.lista = [pz(901, 'Viernes de piña', null)]; await studio(page, st, '#/crear');
  await expect(page.locator('[data-uso="organico"]')).toHaveAttribute('aria-pressed', 'true');
  await page.locator('[data-uso="ad"]').click();
  await expect(page.locator('.cr-ad')).toBeVisible();
  await expect(page.locator('#cont')).toContainText('Quedan US$ 50 de US$ 50 este mes');
  await page.locator('#crDesc').fill('Lanzamos el sabor maracuyá este viernes, algo fresco.');
  await page.locator('#crArchivos').setInputFiles({ name: 'foto.png', mimeType: 'image/png', buffer: PNG });
  await expect(page.locator('.cr-f')).toHaveCount(1);
  await page.locator('#crAdMonto').fill('80');
  await page.locator('#crCrear').click();
  await expect(page.locator('.aviso.mal')).toContainText('entre US$ 1 y US$ 50');
  expect(st.pedidos.some((p) => p.a === 'mercado:crear_post')).toBe(false);   // no se gastó nada en armar el post
  await page.locator('#crAdMonto').fill('20');
  await page.locator('#crAdDias').selectOption('5');
  await page.locator('#crCrear').click();
  await expect(page.locator('.toast')).toContainText('su ad, por aprobar en «Ads». No se gastó nada');
  expect(st.pedidos.find((p) => p.a === 'ad_desde_post').b).toMatchObject({ post_id: 950, presupuesto_usd: 20, dias: 5 });
});

test('Aprobar · la pieza que es para un ad lleva la etiqueta «Ad»', async ({ page }) => {
  const st = servidor(); await studio(page, st, '#/aprobar');
  await expect(page.locator('.pz-t')).toHaveCount(2);
  await expect(page.locator('.pz-t', { hasText: 'Cooper eléctrico' }).locator('.pz-or-ad')).toHaveText('Ad');
  await expect(page.locator('.pz-t', { hasText: 'Serie 3 en oferta' }).locator('.pz-or-ad')).toHaveCount(0);
});

test('Campana · «1 ad por aprobar» lleva a Ads y trae ese ad a la vista', async ({ page }) => {
  const st = servidor(); st.ads.push({ id: 777, marca: 'BMW', origen: 'mercado', estado: 'por_aprobar', titulo: 'Ruta', por_que: 'x', texto: 'Una ruta.', publico: { texto: 'Gente' }, presupuesto_usd: 10, dias: 7, confirmar: [], avisos: [] });
  st.avisos = [{ id: 1, tipo: 'ads', nivel: 'atencion', titulo: '1 ad por aprobar', texto: 'Revisa el texto, el público y el presupuesto. Aprobar no gasta nada.', destino: { v: 'ads', ad: 777, marca: 'BMW' }, leido: false, actualizado: new Date().toISOString() }];
  await studio(page, st, '#/inicio');
  await page.locator('#campanaHost .cp-b').click();
  await page.locator('#campanaHost .cp-a', { hasText: '1 ad por aprobar' }).click();
  await expect(page).toHaveURL(/#\/ads$/);
  await expect(page.locator('#ad-777')).toBeInViewport();
});

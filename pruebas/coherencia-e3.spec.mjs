// dic-2026 · E3 · Coherencia de las recomendaciones (vale para toda cuenta con `config.contenido.coherencia`; hoy, Álvarez Barba).
//   · Panel de escucha: «De lo que dicen a contenido» con las propuestas que llegan del servidor ya evaluadas: ordenadas por
//     urgencia, con su porqué y su prioridad; las que ya tienen pieza no se repiten; lo que no pasó la revisión, plegado con su
//     motivo. Una pieza que no pasa dice por qué y que no se cobró. Sin esa lista, el panel sigue como siempre.
//   · Studio → Aprobar: «Por qué se hizo» dice que la pieza pasó la revisión y con qué prioridad.
//   · Studio → Mercado: cada cruce «Mercado vs. tus clientes» lleva su porqué.
//   · Oficina → Coherencia: la muestra mensual; confirmar, corregir y sumar un criterio al evaluador.
// Respuestas del servidor simuladas: no se llama a la IA ni a ninguna cuenta real. Con CAPTURAS=<carpeta> guarda las pantallas
// y con DATOS_E3=<archivo.json> usa esas respuestas (las reales de una cuenta) en vez de las de ejemplo.
import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import { servidor, datosDemo, redesDemo, CUENTA } from './sentimiento-datos.mjs';

const REAL = process.env.DATOS_E3 ? JSON.parse(fs.readFileSync(process.env.DATOS_E3, 'utf8')) : null;
const foto = async (page, nombre, info, o = {}) => { if (process.env.CAPTURAS) await page.screenshot({ path: `${process.env.CAPTURAS}/${nombre}-${info.project.name === 'cel' ? '390' : '1366'}.png`, fullPage: o.completa !== false }); };
const T = 'd'.repeat(32);
const PRO = REAL?.propuestas ?? [
  { tipo: 'queja', marca: 'BMW', pregunta: null, tema: 'queja de taller', n: 37, personas: 37, ids: [1, 2], clave: 'queja|BMW|queja de taller', ya: false, graves: 9, apta: true, motivo: null, prioridad: 'alta', puntaje: 118.5, por_que: '37 personas se quejaron de «taller» (37 mensajes por WhatsApp y la web), del 14 nov al 8 dic. 9 son graves.' },
  { tipo: 'queja', marca: 'BMW', pregunta: null, tema: 'queja de atención', n: 39, personas: 39, ids: [3], clave: 'queja|BMW|queja de atención', ya: false, graves: 0, apta: true, motivo: null, prioridad: 'alta', puntaje: 58.5, por_que: '39 personas se quejaron de «atención» (39 mensajes por WhatsApp y la web), del 18 nov al 5 dic.' },
  { tipo: 'queja', marca: 'DIOR', pregunta: null, tema: 'queja de atención', n: 14, personas: 14, ids: [4], clave: 'queja|DIOR|queja de atención', ya: false, graves: 0, apta: true, motivo: null, prioridad: 'alta', puntaje: 21, por_que: '14 personas se quejaron de «atención» (14 mensajes por la web y WhatsApp), del 9 nov al 5 dic.' },
  { tipo: 'pregunta', marca: 'BMW', pregunta: '¿Cuánto cuesta el X1?', tema: null, n: 24, personas: 24, ids: [5], clave: 'pregunta|BMW|¿cuánto cuesta el x1?', ya: true, graves: 0, apta: true, motivo: null, prioridad: 'alta', puntaje: 24, por_que: '24 personas preguntaron «¿Cuánto cuesta el X1?» (24 mensajes por WhatsApp, Facebook y la web), del 11 nov al 6 dic.' },
  { tipo: 'pregunta', marca: 'DIOR', pregunta: '¿Hacen envoltura para regalo?', tema: null, n: 18, personas: 18, ids: [6], clave: 'pregunta|DIOR|¿hacen envoltura para regalo?', ya: false, graves: 0, apta: true, motivo: null, prioridad: 'alta', puntaje: 18, por_que: '18 personas preguntaron «¿Hacen envoltura para regalo?» (18 mensajes por WhatsApp y la web), del 9 nov al 4 dic.' },
  { tipo: 'elogio', marca: 'MINI', pregunta: null, tema: null, n: 8, personas: 8, ids: [7], clave: 'elogio|MINI|', ya: false, graves: 0, apta: true, motivo: null, prioridad: 'media', puntaje: 8, por_que: '8 personas felicitaron (8 mensajes por Instagram y TikTok), del 28 nov al 6 dic.' },
  { tipo: 'pregunta', marca: 'BMW', pregunta: '¿Pueden revisar el auto hoy?', tema: null, n: 3, personas: 3, ids: [8], clave: 'pregunta|BMW|hoy', ya: false, graves: 0, apta: true, motivo: null, prioridad: 'media', puntaje: 3, por_que: '3 personas preguntaron «¿Pueden revisar el auto hoy?» (3 mensajes por WhatsApp), del 3 dic al 5 dic.' },
];
const FUERA = REAL?.propuestas_fuera ?? [{ tipo: 'queja', marca: 'MINI', tema: 'queja de taller', motivo: 'Es la queja de una sola persona: se atiende como caso, no con una publicación.' }];

async function panel(page, { evaluadas = true, manejar } = {}) {
  const d = datosDemo(); d.cuenta = { ...CUENTA, trato: REAL ? 'usted' : 'tu', ...(REAL?.cuenta ?? {}) };
  const s = servidor({ datos: d, redes: redesDemo(evaluadas ? { propuestas: PRO, propuestas_fuera: FUERA } : {}), manejar });
  await page.route('**/functions/v1/**', s.responder);
  await page.goto(`/escucha/#t=${T}`);
  await page.waitForSelector('#vPanel:not(.oculto)');
  await expect(page.locator('#ideasBox .caja')).toBeVisible();
  return s;
}

test('Panel de escucha: las propuestas llegan evaluadas, por urgencia, con su porqué y su prioridad', async ({ page }, info) => {
  await panel(page);
  const ideas = page.locator('#ideasBox .idea');
  await expect(ideas).toHaveCount(4);
  if (!REAL) {
    // La queja con mensajes graves va primero; como mucho dos del mismo tipo; la que ya tiene pieza no se repite.
    await expect(ideas.nth(0)).toContainText('Aclarar «Taller» · BMW');
    await expect(ideas.nth(0).locator('.idea-prio')).toHaveText('Prioridad alta');
    await expect(ideas.nth(0)).toContainText('Por qué: 37 personas se quejaron de «taller»');
    await expect(ideas.nth(0)).toContainText('9 son graves');
    await expect(page.locator('#ideasBox .idea[data-tipo="queja"]')).toHaveCount(2);
    await expect(page.locator('#ideasBox')).not.toContainText('¿Cuánto cuesta el X1?');
    await expect(ideas.nth(2)).toContainText('Responder «¿Hacen envoltura para regalo?»');
    await expect(ideas.nth(3)).toContainText('Mostrar lo que valoran de MINI');
    await expect(ideas.nth(3).locator('.idea-prio')).toHaveText('Prioridad media');
  }
  for (const i of await ideas.all()) { await expect(i.locator('.idea-prio')).toBeVisible(); await expect(i.locator('small')).toContainText('Por qué:'); }
  // Lo que no pasó la revisión se puede ver, con su motivo.
  const fuera = page.locator('#ideasBox .idea-fuera');
  if (FUERA.length) { await expect(fuera.locator('summary')).toContainText('no pasaron la revisión de coherencia'); await fuera.locator('summary').click(); await expect(fuera).toContainText(FUERA[0].motivo); }
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
  await page.locator('#ideasBox').scrollIntoViewIfNeeded();
  await foto(page, '01-panel-propuestas', info, { completa: false });
});

test('Panel de escucha: una pieza que no pasa la revisión dice por qué y que no se cobró; una que pasa lo muestra junto al porqué', async ({ page }, info) => {
  let n = 0;
  const descarte = REAL?.descarte ?? { error: 'No preparamos esta pieza: celebra «el mejor taller», que es justo lo que se critica. Puedes elegir otra señal o volver a intentarlo.', descartada: true, motivo: 'Coherente con el sentimiento: celebra «el mejor taller».', por_que: PRO[0].por_que };
  const lista = REAL?.lista ?? { ok: true, post: 501, titulo: 'BMW · cita de taller', formato: 'Carrusel', por_que: `${PRO[0].por_que} Da los pasos para pedir la cita. Por eso esta pieza lo aclara, sin exponer la queja.`, creditos: 3, confirmar: [], coherencia: { v: 1, veredicto: 'pasa', rehecha: true, cumple: 7, de: 7, prioridad: 'alta' }, prioridad: 'alta' };
  const s = await panel(page, { manejar: (a) => (a === 'contenido_desde' ? (++n === 1 ? { status: 422, json: descarte } : lista) : undefined) });
  await page.locator('#ideasBox .idea button').first().click();
  await expect(page.locator('.p-pq').first()).toContainText(PRO.find((x) => !x.ya).por_que.slice(0, 30));
  await expect(page.locator('.p-prio .idea-prio')).toBeVisible();
  await expect(page.locator('.p-lista')).toContainText('Revisión de coherencia');
  await page.locator('#pzOk').click(); await page.locator('#hdHoja [data-hd-crear]').click();   // (M2) la hoja del detalle
  await expect(page.locator('#pzErr')).toContainText('No preparamos esta pieza');
  await expect(page.locator('#pzErr')).toContainText('No se cobró ningún crédito.');
  await foto(page, '02-panel-pieza-descartada', info, { completa: false });
  await page.locator('#pzOk').click(); await page.locator('#hdHoja [data-hd-crear]').click();   // (M2) la hoja del detalle
  await expect(page.locator('.p-coh')).toContainText(/Revisión de coherencia: cumple \d de \d puntos/);
  if (!REAL) await expect(page.locator('.p-coh')).toContainText('se reescribió una vez');
  await foto(page, '03-panel-pieza-lista', info, { completa: false });
  const pedido = s.pedidos.filter((p) => p.accion === 'contenido_desde').pop();
  expect(pedido.tipo).toBe(PRO.find((x) => !x.ya).tipo); expect(pedido.ids.length).toBeGreaterThan(0);
});

test('Panel de escucha sin la lista del servidor: las propuestas se arman como siempre', async ({ page }) => {
  await panel(page, { evaluadas: false });
  await expect(page.locator('#ideasBox .idea-prio')).toHaveCount(0);
  await expect(page.locator('#ideasBox .idea-fuera')).toHaveCount(0);
  await expect(page.locator('#ideasBox')).toContainText('nada se publica sin tu aprobación');
});

// ---------- Studio ----------
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
const dia = (k) => { const d = new Date(Date.now() - 5 * 3600e3); d.setUTCDate(d.getUTCDate() + k); return d.toISOString().slice(0, 10); };
const POSTS = REAL?.posts ?? [
  { id: 901, lote: dia(1), formato: 'Carrusel', red: 'Instagram y Facebook', titulo: 'BMW · cita de taller', origen: 'tanda', clase: 'post', estado: 'por_revisar', version: 1, programar_en: new Date(`${dia(1)}T13:00:00-05:00`).toISOString(), slides: ['https://ejemplo.test/a.jpg'], texto: 'La cita de taller se pide en un mensaje.', hashtags: ['#BMW'], marca: 'BMW',
    senal: { id: 'SENT', tipo: 'queja', tema: 'queja de taller', n: 37, personas: 37, canales: ['whatsapp', 'web'], mensaje_ids: [1, 2], origen: 'sentimiento', de: 'queja', coherencia: { v: 1, veredicto: 'pasa', rehecha: true, cumple: 7, de: 7, prioridad: 'alta', linea: PRO[0].por_que } }, por_que: `${PRO[0].por_que} Da los pasos para pedir la cita. Por eso esta pieza lo aclara, sin exponer la queja.` },
  { id: 902, lote: dia(1), formato: 'Post', red: 'Instagram', titulo: 'Viernes de piña', origen: 'manual', clase: 'post', estado: 'por_revisar', version: 1, programar_en: new Date(`${dia(2)}T13:00:00-05:00`).toISOString(), slides: ['https://ejemplo.test/b.jpg'], texto: 'Viernes de piña.', hashtags: [], senal: { id: 'PEDIDO', tipo: 'pedido' }, por_que: 'Lo pediste tú.' },
];
const CRUCE = REAL?.cruce ?? { cuando: new Date().toISOString(), sin_escucha: false, filtro: null, coherencia: { v: 1, evaluados: 4, descartados: 1 }, cruces: [
  { mercado: 'Carruseles de pasos con el auto en el taller', clientes: 'Se quejan de no saber cómo va su auto', oportunidad: 'Carrusel con los pasos para pedir y seguir una cita de taller', por_que: PRO[0].por_que, prioridad: 'alta', coherencia: { v: 1, veredicto: 'pasa', rehecha: false, cumple: 5, de: 5 } },
  { mercado: 'Detalle del frasco con luz cálida', clientes: 'Preguntan por la envoltura de regalo', oportunidad: 'Post del frasco listo para regalar, con el dato de la envoltura', por_que: PRO[4].por_que, prioridad: 'alta', coherencia: { v: 1, veredicto: 'pasa', rehecha: true, cumple: 5, de: 5 } }] };
async function studio(page, hash) {
  page.on('dialog', (d) => { throw new Error('ventana del navegador: ' + d.message()); });
  await page.addInitScript(() => { sessionStorage.setItem('cw-cuenta-token', 'a'.repeat(32)); });
  await page.route('https://ejemplo.test/**', (r) => r.fulfill({ body: PNG, contentType: 'image/png' }));
  await page.route('**/functions/v1/cuenta-cliente', async (r) => { const b = r.request().postDataJSON() || {};
    await r.fulfill({ json: b.accion === 'inicio' ? { cuenta: { nombre: REAL?.cuenta?.nombre ?? 'Bataka', etapa: 'activa' }, usuario: { nombre: 'Prueba', rol: 'admin' }, plan: { nombre: 'Empresas' }, conexiones: [], panel: { token: 'b'.repeat(32) }, consumo: { total: 100, usados: 40, restantes: 60 } }
      : b.accion === 'arranque' ? { terminado: true, paso: 6, pasos: [] } : b.accion === 'panel_token' ? { token: 'b'.repeat(32) } : {} }); });
  await page.route('**/functions/v1/panel-cliente', async (r) => { const b = r.request().postDataJSON() || {};
    await r.fulfill({ json: b.accion === 'posts' ? { posts: POSTS, horas: null, cierre: null, redes_conectadas: true, producciones: [] } : b.accion === 'por_que' ? { id: b.id, mensajes: REAL?.mensajes ?? [{ i: 1, c: 'whatsapp', t: '2026-12-01T15:00:00Z', x: 'Dejé el auto el lunes y nadie me informa', k: 'queja', f: 'queja' }] }
      : b.accion === 'datos' ? { mensajes: [], casos: [], opiniones: [], sorteo: [], interesados: [], generado: new Date().toISOString(), cuenta: { nombre: 'Bataka', asistente: 'Taka', config: {} } } : { ok: true } }); });
  await page.route('**/functions/v1/mercado-cliente', async (r) => { const b = r.request().postDataJSON() || {};
    await r.fulfill({ json: b.accion === 'estado' ? { activo: true, puede: true, ideas: false, referencias: false, imagenes: true, industria: 'autos', cuentas: [{ id: 1, usuario: 'bmw', activo: true, origen: 'semilla', seguidores: 40000000, marca: null, alcance: 'global' }], hashtags: [], semillas: [], recortes: [], tarifa: {}, cada_horas: 24,
        ultima: { id: 5, creado: new Date().toISOString(), terminado: new Date().toISOString(), estado: 'lista', cuentas: 1, posts: 10, hashtags: 0, analizados: 8, avisos: [], cruce: CRUCE } }
      : b.accion === 'ranking' ? { dias: 7, cuentas: [], hashtags: [], total: 0 } : b.accion === 'recreadas' ? { recreadas: [], referencias: [] } : {} }); });
  await page.route('**/functions/v1/agente-*', (r) => r.fulfill({ json: {} }));
  await page.goto(`/panel/?lang=es${hash}`);
}

test('Studio → Aprobar: «Por qué se hizo» dice que la pieza pasó la revisión de coherencia y su prioridad', async ({ page }, info) => {
  await studio(page, '#/aprobar');
  const id = POSTS[0].id;
  await expect(page.locator(`.pz-t[data-pz="${id}"] .pz-t-pq`)).toContainText(POSTS[0].por_que.slice(0, 24));
  await page.locator(`[data-pzabrir="${id}"]`).click();
  const pq = page.locator(`[data-pq="${id}"]`);
  await expect(pq.locator('.pz-pq-coh')).toContainText(/Revisión de coherencia: cumple \d de \d puntos/);
  await expect(pq.locator('.pz-prio')).toHaveText(/Prioridad (alta|media|baja)/);
  if (!REAL) await expect(pq.locator('.pz-pq-coh')).toContainText('Se reescribió una vez');
  await pq.scrollIntoViewIfNeeded();
  await foto(page, '04-studio-aprobar-por-que', info, { completa: false });
  // Una pieza sin revisión (un pedido propio) no la muestra.
  if (!REAL) { await page.keyboard.press('Escape'); await page.locator('[data-pzabrir="902"]').click(); await expect(page.locator('[data-pq="902"]')).toBeVisible(); await expect(page.locator('[data-pq="902"] .pz-pq-coh')).toHaveCount(0); }
});

test('Studio → Mercado: cada cruce «Mercado vs. tus clientes» lleva su porqué', async ({ page }, info) => {
  await studio(page, '#/mercado');
  await page.locator('details[data-pleg="cruce"] > summary').click();   // (M2 · 9-dic) plegado
  const x = page.locator('.mk-x .tarjeta');
  await expect(x).toHaveCount(CRUCE.cruces.length);
  await expect(x.first().locator('.mk-pqc')).toContainText('Por qué:');
  await expect(x.first().locator('.mk-pqc')).toContainText(CRUCE.cruces[0].por_que.slice(0, 20));
  if (CRUCE.coherencia?.descartados) await expect(page.locator('.mk-s', { has: page.locator('.mk-x') })).toContainText('no pasaron la revisión de coherencia');
  await page.locator('.mk-x').scrollIntoViewIfNeeded();
  await foto(page, '05-studio-mercado-cruce', info, { completa: false });
});

// ---------- Oficina → Coherencia ----------
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const jwt = `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub: 'u-prueba', role: 'authenticated', aud: 'authenticated', email: 'admin@ejemplo.invalid', aal: 'aal1', session_id: 's1', exp: Math.floor(Date.now() / 1000) + 3600 })}.c2lnbmF0dXJh`;
const usuario = { id: 'u-prueba', aud: 'authenticated', role: 'authenticated', email: 'admin@ejemplo.invalid', factors: [], app_metadata: {}, user_metadata: {}, created_at: '2026-01-01T00:00:00Z' };
const sesion = { access_token: jwt, refresh_token: 'r', token_type: 'bearer', expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600, user: usuario };
const ok = (m) => ({ ok: true, motivo: m });
const REVISION = () => REAL?.revision ? structuredClone(REAL.revision) : { ok: true, mes: '2026-12-01', meses: ['2026-12-01'], cuentas: [{ id: 'e1', slug: 'cuenta-uno', nombre: 'Cuenta Uno' }], version: 1,
  resumen: { evaluadas: 24, pasaron: 15, rehechas: 5, descartadas: 4, por_punto: { a: { ok: 22, de: 24 }, b: { ok: 20, de: 23 }, c: { ok: 21, de: 23 }, d: { ok: 19, de: 23 }, e: { ok: 23, de: 23 }, f: { ok: 23, de: 23 }, g: { ok: 16, de: 24 } } },
  items: [
    { id: 1, cuenta: 'Cuenta Uno', empresa_id: 'e1', estado: 'pendiente', correccion: null, nota: null, cambia_evaluador: false, evaluacion: { id: 11, superficie: 'pieza_senal', marca: 'BMW', intento: 2, veredicto: 'descartada', prioridad: 'alta', motivo: 'Coherente con el sentimiento: celebra «el mejor taller», que es justo lo que se critica.',
      senal: { tipo: 'queja', linea: PRO[0].por_que }, propuesta: { titulo: 'El taller que cuida su BMW', texto: 'Orgullosos de tener el mejor taller de la ciudad.', formato: 'Post', imagen: [], hashtags: ['#BMW'] },
      puntos: { a: ok('37 mensajes comprobados.'), b: { ok: false, motivo: 'Celebra «el mejor taller», que es justo lo que se critica.' }, c: ok('Voz sobria.'), d: ok('Sin datos nuevos.'), e: ok('Un post para una idea.'), f: ok('No nombra a nadie.'), g: ok('Prioridad alta: es una queja con 9 mensajes graves.') },
      mensajes: [{ texto: 'Dejé el auto el lunes y nadie me informa', canal: 'whatsapp', categoria: 'queja', gravedad: 'media' }] } },
    { id: 2, cuenta: 'Cuenta Uno', empresa_id: 'e1', estado: 'pendiente', correccion: null, nota: null, cambia_evaluador: false, evaluacion: { id: 12, superficie: 'pieza_senal', marca: 'BMW', intento: 1, veredicto: 'pasa', prioridad: 'alta', motivo: null,
      senal: { tipo: 'pregunta', linea: PRO[3].por_que }, propuesta: { titulo: 'BMW X1 · cotización', texto: 'Líneas firmes y montañas de fondo. El BMW X1 se deja ver.\nPrueba de manejo · link en bio', formato: 'Post', imagen: [], hashtags: ['#BMW', '#THEX1'] },
      puntos: { a: ok('24 mensajes comprobados.'), b: ok('Dice cómo obtener el precio.'), c: ok('Voz de la marca.'), d: ok('Sin precios.'), e: ok('Un post.'), f: ok('No expone a nadie.'), g: ok('Prioridad alta: se repite mucho (24 mensajes).') }, mensajes: [] } }],
  criterios: [] };
async function oficina(page, estado) {
  const llamadas = [];
  await page.addInitScript(([k, s]) => { try { localStorage.setItem(k, s); } catch (e) { /* nada */ } }, ['cw-oficina-movil', JSON.stringify(sesion)]);
  await page.route('**/auth/v1/user', (r) => r.fulfill({ json: usuario }));
  await page.route('**/auth/v1/token?grant_type=refresh_token', (r) => r.fulfill({ json: sesion }));
  await page.route('**/auth/v1/factors**', (r) => r.fulfill({ json: [] }));
  await page.route('**/rest/v1/rpc/es_admin', (r) => r.fulfill({ json: true }));
  await page.route(/\/rest\/v1\/(?!rpc\/)/, (r) => r.fulfill({ json: [] }));
  await page.route('**/functions/v1/contenido-cliente', (r) => {
    const b = JSON.parse(r.request().postData() || '{}'); llamadas.push(b);
    if (b.accion === 'coherencia_revision') return r.fulfill({ json: estado.d });
    if (b.accion === 'coherencia_revisar') {
      const it = estado.d.items.find((i) => i.id === b.id); it.estado = b.estado; it.correccion = b.estado === 'corregida' ? b.correccion : null; it.nota = b.nota || null;
      if (b.cambia_evaluador && b.regla) estado.d.criterios.unshift({ id: 1, empresa_id: it.empresa_id, punto: Object.keys(b.correccion)[0], regla: b.regla, activo: true, por: 'Matías', creado: new Date().toISOString() });
      return r.fulfill({ json: { ok: true, estado: b.estado } });
    }
    if (b.accion === 'coherencia_criterio') { estado.d.criterios.find((c) => c.id === b.id).activo = b.activo; return r.fulfill({ json: { ok: true } }); }
    return r.fulfill({ json: { ok: true } });
  });
  await page.goto('/oficina/coherencia/');
  await expect(page.locator('#vApp')).toBeVisible();
  return llamadas;
}

test('Oficina → Coherencia: la muestra del mes con la nota de cada punto; confirmar una y corregir otra sumando un criterio', async ({ page }, info) => {
  const estado = { d: REVISION() }, llamadas = await oficina(page, estado);
  const items = page.locator('[data-item]');
  await expect(items).toHaveCount(estado.d.items.length);
  await expect(page.locator('.kpi').first()).toContainText('Evaluadas');
  await expect(page.locator('table').first()).toContainText('b) Coherente con el sentimiento');
  await expect(items.first().locator('.puntos li')).toHaveCount(Object.keys(estado.d.items[0].evaluacion.puntos).length);
  await expect(items.first().locator('.bloque').first()).toContainText(estado.d.items[0].evaluacion.senal.linea.slice(0, 20));
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
  await foto(page, '06-oficina-coherencia', info);
  // (P1, 9-dic) El resumen no llama «Descartadas» a lo que no pasó: incluye piezas viejas evaluadas en retroactivo.
  await expect(page.locator('.rejilla')).toContainText('No pasaron');
  await expect(page.locator('.rejilla')).not.toContainText('Descartadas');
  if (REAL) return;
  await expect(items.first().locator('.pill.descartada')).toHaveText('Descartada');
  // Confirmar la primera.
  await items.first().locator('[data-confirmar]').click();
  await expect(items.first().locator('.pill.hecha')).toHaveText('Confirmada');
  // Corregir la segunda: sin marcar un punto no se guarda; con el criterio, queda anotado.
  await items.nth(1).locator('[data-corregir]').click();
  await items.nth(1).locator('[data-guardar]').click();
  await expect(page.locator('#cErr')).toContainText('Marca qué punto');
  await items.nth(1).locator('[data-corr="b"]').check();
  await page.locator('#cNota').fill('Solo muestra el auto: no dice cómo saber el precio.');
  await page.locator('#cCambia').check();
  await page.locator('#cRegla').fill('Una pieza que solo muestra el producto no responde una pregunta de precio.');
  await items.nth(1).locator('[data-guardar]').click();
  await expect(items.nth(1).locator('.pill.hecha')).toHaveText('Corregida');
  await expect(items.nth(1)).toContainText('Tu corrección: en realidad no cumple.');
  await expect(page.locator('#cuerpo')).toContainText('Una pieza que solo muestra el producto no responde una pregunta de precio.');
  const g = llamadas.filter((l) => l.accion === 'coherencia_revisar');
  expect(g[0]).toMatchObject({ id: 1, estado: 'confirmada' });
  expect(g[1]).toMatchObject({ id: 2, estado: 'corregida', correccion: { b: { ok: false } }, cambia_evaluador: true });
  await foto(page, '07-oficina-coherencia-corregida', info);
});

test('Oficina → Coherencia: sin sesión pide entrar y no llama a ninguna función', async ({ page }) => {
  let n = 0; await page.route('**/functions/v1/**', (r) => { n++; return r.fulfill({ json: {} }); });
  await page.goto('/oficina/coherencia/');
  await expect(page.locator('#vLogin')).toBeVisible();
  await expect(page.locator('#vApp')).toBeHidden();
  expect(n).toBe(0);
});

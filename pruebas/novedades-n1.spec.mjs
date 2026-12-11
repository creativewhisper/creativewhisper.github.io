// N1 · 9-dic-2026 · Novedades de Digital Whisper y comentarios que llegan a la Oficina (pedido de Matías, 23:24, 23:30 y 23:32).
// - La novedad GRANDE sale como tarjeta al entrar (Studio, panel de escucha y Mi cuenta), una vez por persona: título, puntos
//   (3 a la vista y «Ver N más»), «Ver la novedad» lleva a su pantalla, «Después» la deja en la campana; de usted y de tú; no
//   tapa el ícono del asistente. Abajo, el pie fijo con el ícono del asistente: abre el chat listo para dejar una idea.
// - La MENOR va en la campana, con el mismo pie.
// - El asistente recibe el contexto técnico del último error y el «modo idea».
// - Oficina → Novedades (borradores, «Ver como cliente» a 1366 y 390, Publicar solo por la función de admin, números),
//   Comentarios (filtros, errores primero, la conversación), la tarjeta de «Para ti» y «Reactivar» un enlace revocado.
// Todo con respuestas simuladas: nada sale a ningún servidor. CAPTURAS=<carpeta> guarda las capturas (n1-capturas).
import { test, expect } from '@playwright/test';
import { montar } from './recorrido-datos.mjs';
import { servidor, datosDemo } from './sentimiento-datos.mjs';
import { montar as montarOficina } from './oficina-datos.mjs';

const captura = async (page, nombre, entera = false) => { if (process.env.CAPTURAS) { await page.waitForTimeout(350); await page.screenshot({ path: `${process.env.CAPTURAS}/${nombre}-${page.viewportSize().width}.png`, fullPage: entera }); } };
const sinDesborde = async (page) => { const a = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]); expect(a[0], 'nada se sale de la pantalla').toBeLessThanOrEqual(a[1] + 1); };
const MALO = '<img src=x onerror="window.__xss=1">';
const ESPERA = { timeout: 15_000 };   // Studio arma la tarjeta después de saber qué pantallas tiene la cuenta

// La novedad como la manda panel-cliente (ya filtrada para la cuenta y en su trato).
const NOV = (trato = 'ud', extra = {}) => ({ id: 7, trato, empresas: true, destino: 'aprobar', imagen: null, boton: null,
  titulo: trato === 'en' ? "What's new in Studio this week" : 'Lo nuevo de esta semana en Studio',
  puntos: trato === 'ud'
    ? [['Competencia: vea qué publica su competencia y cree algo mejor con un toque.', 'competencia'], ['«Recrear con mi marca» ahora le pregunta: «¿Desea agregar algún detalle?».', 'mercado'], ['Agende una producción con fotos, videos y referencias.', 'produccion'], ['Cada marca con su color: cámbiela rápido desde el chip de arriba.', 'marcas'], ['Toque un ad para ver su detalle.', 'ads']].map(([texto, ir]) => ({ texto, ir }))
    : [['Competencia: mira qué publica tu competencia y crea algo mejor con un toque.', 'competencia'], ['«Recrear con mi marca» ahora te pregunta si quieres agregar algún detalle.', 'mercado'], ['Toca un ad para ver su detalle.', 'ads'], [`El asistente nuevo prepara un post o un ad y te dice qué hay que atender. ${MALO}`, 'asistente']].map(([texto, ir]) => ({ texto, ir })),
  ...extra });
const AV_NOV = { id: 501, tipo: 'novedad', nivel: 'info', titulo: 'Videos en Crear', texto: '«Crear un post» y «Recrear» ahora usan también tus videos.', cantidad: 1, destino: { v: 'semana', novedad: 3 }, url: '/panel/#/semana', actualizado: new Date().toISOString(), leido: false };

// Studio con una novedad: «novedades» la da una sola vez (como la base, que la marca vista).
async function studio(page, { trato = 'ud', plan = 'empresas', nov = NOV(trato), avisos = null, pedidos = [] } = {}) {
  let dada = false; const marcas = [];
  const r = await montar(page, { pedidos, cambios: {
    cuenta: { inicio: (_b, base) => ({ ...base, cuenta: { ...base.cuenta, nombre: 'Álvarez Barba', trato: trato === 'ud' ? 'usted' : 'tu' }, plan: { ...base.plan, plan, nombre: plan === 'empresas' ? 'Empresas' : 'Esencial' } }),
      agente: (b) => { marcas.push({ agente: b }); return { texto: 'Lo anoté para el equipo.' }; } },
    panel: { novedades: () => { const x = dada ? null : nov; dada = true; return { novedad: x }; },
      novedad_marcar: (b) => { marcas.push(b); return { ok: true }; },
      ...(avisos ? { avisos: () => ({ avisos, no_leidos: avisos.filter((a) => !a.leido).length, yo: { rol: 'dueno', nombre: 'Ana' }, push: { disponible: false } }), avisos_leer: (b) => { marcas.push({ leer: b }); return { avisos: avisos.map((a) => ({ ...a, leido: true })), no_leidos: 0 }; } } : {}),
      falla: () => ({ __status: 500, json: { error: 'No se pudo completar.' } }) } } });
  await page.goto('/panel/?lang=es#/inicio');
  return { ...r, marcas };
}
const tarjeta = (page) => page.locator('section.nv');
const seCruzan = (a, b) => !(a.x + a.width <= b.x || b.x + b.width <= a.x || a.y + a.height <= b.y || b.y + b.height <= a.y);

test('Studio de usted (Empresas): la tarjeta sale al entrar, de usted, con 3 puntos y «Ver 2 más», el pie y sin tapar al asistente; «Ver la novedad» lleva a su pantalla y no vuelve a salir', async ({ page }) => {
  const { marcas } = await studio(page, { trato: 'ud' });
  const t = tarjeta(page);
  await expect(t).toBeVisible(ESPERA);
  await expect(t.locator('.nv-t')).toHaveText('Lo nuevo de esta semana en Studio');
  await expect(t.locator('.nv-l li:visible')).toHaveCount(3);
  await expect(t.locator('.nv-mas')).toHaveText('Ver 2 más');
  await expect(t.locator('.nv-p1')).toHaveText('Mejoramos continuamente para adaptarnos a sus necesidades y mejorar su experiencia.');
  await expect(t.locator('.nv-idea p')).toContainText('¿Tiene una idea para mejorar el servicio o cambiar algo? Escríbanos en el chat.');
  await expect(t.locator('.nv-burbuja')).toBeVisible();
  await expect(t.locator('[data-nv="ver"]')).toHaveText('Ver la novedad');
  await expect(t.locator('[data-nv="despues"].nv-btn')).toHaveText('Después');
  await expect.poll(() => marcas.filter((m) => m.que === 'visto').length, 'se marca vista al mostrarla').toBe(1);
  // No tapa el ícono del asistente ni la barra de abajo del celular; no se sale de la pantalla.
  const bb = await t.boundingBox(), vp = page.viewportSize();
  expect(bb.x).toBeGreaterThanOrEqual(0); expect(bb.x + bb.width).toBeLessThanOrEqual(vp.width); expect(bb.y + bb.height).toBeLessThanOrEqual(vp.height);
  for (const sel of ['.ae-b', 'nav.barra, .barra-abajo, #barraAbajo']) { const o = page.locator(sel).first(); if (await o.isVisible().catch(() => false)) expect(seCruzan(bb, await o.boundingBox()), `no tapa ${sel}`).toBe(false); }
  await sinDesborde(page);
  await captura(page, 'grande-usted');
  await t.locator('.nv-mas').click();
  await expect(t.locator('.nv-l li:visible')).toHaveCount(5);
  await expect(t.locator('.nv-mas')).toHaveText('Ver menos');
  await t.locator('[data-nv="ver"]').click();
  await expect(t).toHaveCount(0);
  await expect(page).toHaveURL(/#\/aprobar/);
  await expect.poll(() => marcas.some((m) => m.que === 'ver' && m.id === 7)).toBe(true);
  // Al volver a entrar ya no sale (el servidor ya no la manda).
  await page.reload(); await page.waitForTimeout(1500);
  await expect(tarjeta(page)).toHaveCount(0);
});

test('Studio de tú: textos de tú; «Después» la cierra y queda en la campana; lo que llega del servidor va escapado', async ({ page }) => {
  const { marcas } = await studio(page, { trato: 'tu' });
  const t = tarjeta(page);
  await expect(t).toBeVisible(ESPERA);
  await expect(t.locator('.nv-p1')).toHaveText('Mejoramos continuamente para adaptarnos a tus necesidades y mejorar tu experiencia.');
  await expect(t.locator('.nv-idea p')).toContainText('¿Tienes una idea para mejorar el servicio o cambiar algo? Escríbenos en el chat.');
  await expect(t.locator('.nv-l li').first()).toContainText('mira qué publica tu competencia');
  await t.locator('.nv-mas').click();
  await expect(t.locator('.nv-l li').last()).toContainText('<img src=x');
  expect(await page.evaluate(() => window.__xss)).toBeUndefined();
  await captura(page, 'grande-tu');
  await t.locator('.nv-btn[data-nv="despues"]').click();
  await expect(t).toHaveCount(0);
  await expect.poll(() => marcas.some((m) => m.que === 'despues')).toBe(true);
});

test('Suscripción: si el destino es de Empresas (Producción), el botón lleva a la pantalla del primer punto que sí tiene', async ({ page }) => {
  await studio(page, { trato: 'tu', plan: 'esencial', nov: NOV('tu', { destino: 'produccion', empresas: false, puntos: [{ texto: 'Agenda una producción.', ir: 'produccion' }, { texto: 'Toca un ad para ver su detalle.', ir: 'ads' }, { texto: 'El asistente nuevo.', ir: 'asistente' }] }) });
  const t = tarjeta(page);
  await expect(t).toBeVisible(ESPERA);
  // (el servidor ya no manda el punto de Producción a una suscripción; aquí se prueba solo a dónde lleva el botón)
  await expect(t.locator('[data-nv="ver"]')).toHaveAttribute('data-destino', 'ads');
});

test('La novedad menor va en la campana, con el pie de la idea; tocarla lleva a su pantalla', async ({ page }) => {
  const { marcas } = await studio(page, { trato: 'tu', nov: null, avisos: [AV_NOV] });
  await page.locator('#campanaHost .cp-b').click();
  const p = page.locator('#campanaHost .cp-p');
  await expect(p.locator('.cp-a').first()).toContainText('Videos en Crear');
  await expect(p.locator('.cp-a').first()).toContainText('ahora usan también tus videos');
  await expect(p.locator('.nv-pie')).toContainText('¿Tienes una idea para mejorar el servicio o cambiar algo?');
  await captura(page, 'menor-campana');
  await p.locator('.cp-a').first().click();
  await expect(page).toHaveURL(/#\/semana/);
  await expect.poll(() => marcas.some((m) => m.leer?.ids?.includes(501))).toBe(true);
});

test('El ícono del pie abre el asistente listo para la idea; el próximo mensaje va como idea y el contexto del último error viaja con él', async ({ page }) => {
  const { marcas } = await studio(page, { trato: 'ud' });
  await expect(tarjeta(page)).toBeVisible(ESPERA);
  // Una acción que falla deja su contexto técnico para el asistente.
  await page.evaluate(() => panel({ accion: 'falla' }).catch(() => {}));
  await tarjeta(page).locator('.nv-burbuja').click();
  const chat = page.locator('.ae-p');
  await expect(chat).toBeVisible();
  await expect(chat).toContainText('¿Qué idea tiene? Escríbala aquí y la anoto para el equipo.');
  await chat.locator('input, textarea').first().fill('Que el reporte semanal llegue por correo.');
  await chat.locator('input, textarea').first().press('Enter');
  await expect(chat).toContainText('Lo anoté para el equipo.');
  await captura(page, 'idea-chat');
  const pedido = () => marcas.filter((m) => m.agente).map((m) => m.agente);
  await expect.poll(() => pedido().length).toBe(1);
  expect(pedido()[0].modo).toBe('idea');
  expect(pedido()[0].ultimo_error).toMatchObject({ funcion: 'panel-cliente', accion: 'falla', estado: 500 });
  await chat.locator('input, textarea').first().fill('Gracias');
  await chat.locator('input, textarea').first().press('Enter');
  await expect.poll(() => pedido().length).toBe(2);
  expect(pedido()[1].modo, 'el modo idea es solo para el primer mensaje').toBeUndefined();
});

// ---------- Panel de escucha (enlace de panel, como el de las gerencias de AB) ----------
async function escucha(page, nov) {
  let dada = false; const marcas = [];
  const s = servidor({ datos: { ...datosDemo(), cuenta: { ...datosDemo().cuenta, trato: 'usted', modo_demo: true } } });
  s.estado.manejar = (a, b) => a === 'novedades' ? (() => { const x = dada ? null : nov; dada = true; return { novedad: x }; })()
    : a === 'novedad_marcar' ? (marcas.push(b), { ok: true }) : a === 'guia' ? (marcas.push({ guia: b }), { texto: 'Lo anoté para el equipo.' }) : a === 'avisos' ? { avisos: [], no_leidos: 0, push: null } : undefined;
  await page.route('**/functions/v1/**', s.responder);
  await page.goto(`/escucha/#t=${'b'.repeat(32)}`);
  await page.waitForSelector('#vPanel:not(.oculto)');
  return marcas;
}
test('Panel de escucha: la novedad sale también aquí, de usted; el ícono abre la guía para la idea', async ({ page }) => {
  const marcas = await escucha(page, NOV('ud'));
  const t = tarjeta(page);
  await expect(t).toBeVisible(ESPERA);
  await expect(t.locator('.nv-p1')).toContainText('sus necesidades');
  await expect(t.locator('[data-nv="ver"]'), 'Aprobar → la pestaña Contenido de este panel').toHaveAttribute('data-destino', 'aprobar');
  await sinDesborde(page);
  await captura(page, 'escucha-grande-usted');
  await t.locator('.nv-burbuja').click();
  await expect(page.locator('#guia')).toBeVisible();
  await expect(page.locator('#guiaMsgs')).toContainText('¿Qué idea tiene?');
  await page.locator('#guiaTxt').fill('Que el panel muestre también TikTok.');
  await page.locator('#guiaTxt').press('Enter');
  await expect.poll(() => marcas.find((m) => m.guia)?.guia.modo).toBe('idea');
  await captura(page, 'escucha-idea-guia');
});
test('Panel de escucha: si el destino no existe aquí (Competencia) y ningún punto tiene equivalente, solo «Entendido»', async ({ page }) => {
  await escucha(page, { ...NOV('ud'), destino: 'competencia', puntos: [{ texto: 'Competencia: vea qué publica su competencia.', ir: 'competencia' }, { texto: 'Toque un ad para ver su detalle.', ir: 'ads' }] });
  const t = tarjeta(page);
  await expect(t).toBeVisible(ESPERA);
  await expect(t.locator('[data-nv="ver"]')).toHaveCount(0);
  await expect(t.locator('.nv-btn')).toHaveText(['Entendido']);
});

// ---------- Mi cuenta ----------
test('Mi cuenta: la novedad también sale al entrar', async ({ page }) => {
  let dada = false;
  await montar(page, { cambios: { panel: { novedades: () => { const x = dada ? null : NOV('tu'); dada = true; return { novedad: x }; }, novedad_marcar: { ok: true } } } });
  await page.goto('/cuenta/?lang=es');
  await expect(tarjeta(page)).toBeVisible(ESPERA);
  await expect(tarjeta(page).locator('.nv-p1')).toContainText('tus necesidades');
  await captura(page, 'cuenta-grande-tu');
});

// ---------- Oficina ----------
const BORRADOR = { id: 1, tipo: 'grande', estado: 'borrador', alcance: 'todas', empresa_id: null, destino: 'competencia', imagen: null, nota: '[n1:grande-semana-9dic] Lo de la semana.', creado: '2026-12-10T04:36:00Z',
  titulo: { tu: 'Lo nuevo de esta semana en Studio', ud: 'Lo nuevo de esta semana en Studio', en: "What's new in Studio this week" }, linea: { tu: 'Toca para ver lo nuevo de esta semana.', ud: 'Toque para ver lo nuevo de esta semana.' }, boton: {},
  puntos: [{ tu: 'Competencia: mira qué publica tu competencia.', ud: 'Competencia: vea qué publica su competencia.', requiere: 'competencia', ir: 'competencia' }, { tu: 'Agenda una producción con fotos, videos y referencias.', ud: 'Agende una producción con fotos, videos y referencias.', solo: 'empresas', ir: 'produccion' }, { tu: 'Toca un ad para ver su detalle.', ud: 'Toque un ad para ver su detalle.', ir: 'ads' }, { tu: 'El asistente nuevo te dice qué hay que atender.', ud: 'El asistente nuevo le dice qué hay que atender.', ir: 'asistente' }] };
const PUBLICADA = { ...BORRADOR, id: 2, tipo: 'menor', estado: 'publicada', titulo: { tu: 'Videos en Crear', ud: 'Videos en Crear' }, linea: { tu: '«Crear un post» ahora usa tus videos.', ud: '«Crear un post» ahora usa sus videos.' }, puntos: [], destino: 'crear', publicada_en: '2026-12-10T05:00:00Z', publicada_por: 'matias@ejemplo.test', nota: null };
const COMENTARIOS = [
  { id: 11, empresa_id: 'e-autos', tipo: 'consejo', texto: 'Sería bueno programar las historias desde el celular.', donde: 'Tu semana', estado: 'nuevo', persona: 'Gerencia', creado: '2026-12-09T19:00:00Z', contexto: {}, conversacion: [{ r: 'persona', t: 'Una idea: programar historias desde el celular.' }, { r: 'asistente', t: 'Lo anoté para el equipo.' }] },
  { id: 12, empresa_id: 'e-cafe', tipo: 'error', texto: 'Al tocar «Recrear con mi marca» sale un error.', donde: 'Mercado', estado: 'nuevo', persona: 'Dueño', creado: '2026-12-09T18:00:00Z', contexto: { pantalla: 'mercado', respuesta: 'mercado-cliente 500', ultima_accion: { funcion: 'mercado-cliente', accion: 'recrear', estado: 500, respuesta: 'No se pudo completar.', hora: '2026-12-09T17:59:00Z' } }, conversacion: [{ r: 'persona', t: `No funciona Recrear ${MALO}` }, { r: 'asistente', t: 'Lo anoté para el equipo.' }] },
  { id: 13, empresa_id: 'e-autos', tipo: 'duda', texto: '¿Dónde se cambia el color de la marca?', donde: 'Tu marca', estado: 'revisando', persona: 'Jefa de ventas', creado: '2026-12-09T17:00:00Z', contexto: {}, conversacion: [] },
];
async function oficina(page) {
  const llamadas = await montarOficina(page), rpc = [];
  await page.route(/\/rest\/v1\/(dw_novedades|dw_comentarios|empresas)(\?|$)/, (r) => {
    const q = r.request(), u = new URL(q.url()), tabla = u.pathname.split('/').pop();
    if (q.method() !== 'GET' && q.method() !== 'HEAD') { llamadas.push({ tabla, metodo: q.method(), filtro: u.search, cuerpo: q.postData() }); return r.fulfill({ json: { id: 9 } }); }
    if (tabla === 'empresas') return r.fulfill({ json: [{ id: 'e-autos', nombre: 'Autos del Valle', slug: 'autos', config: { trato: 'usted' } }, { id: 'e-cafe', nombre: 'Café Prueba', slug: 'cafe', config: {} }] });
    if (tabla === 'dw_novedades') return r.fulfill({ json: [BORRADOR, PUBLICADA] });
    if (tabla === 'dw_comentarios') {
      if (q.method() === 'HEAD' || u.searchParams.get('select') === 'id') { const n = u.search.includes('tipo=eq.error') ? 1 : 2; return r.fulfill({ status: 200, headers: { 'content-range': `0-${n - 1}/${n}`, 'access-control-expose-headers': 'content-range' }, body: '' }); }
      return r.fulfill({ json: COMENTARIOS });
    }
  });
  await page.route('**/rest/v1/rpc/dw_*', (r) => { const fn = new URL(r.request().url()).pathname.split('/').pop(); rpc.push({ fn, cuerpo: r.request().postDataJSON() });
    return r.fulfill({ json: fn === 'dw_novedades_numeros' ? [{ novedad_id: 2, cuentas: 4, vieron: 9, tocaron: 3, despues: 0 }] : { ok: true, cuentas: 6 } }); });
  await page.route('**/rest/v1/rpc/cli_enlace_reactivar', (r) => { rpc.push({ fn: 'cli_enlace_reactivar', cuerpo: r.request().postDataJSON() }); return r.fulfill({ json: { ok: true, id: 41 } }); });
  await page.goto('/oficina/');
  await expect(page.locator('#vApp')).toBeVisible();
  return { llamadas, rpc };
}
test('Oficina: «Para ti» avisa de los comentarios nuevos; Comentarios los muestra con los errores primero, la conversación escapada y el estado', async ({ page }) => {
  const { llamadas } = await oficina(page);
  await expect(page.locator('.com-para')).toContainText('Entraron 2 comentarios nuevos (1 error)');
  await expect(page.locator('#numCom')).toHaveText('2');
  await captura(page, 'oficina-para-ti');
  await page.locator('.com-para [data-ir-com]').click();
  await expect(page.locator('#titulo')).toHaveText('Comentarios de clientes');
  const cs = page.locator('#cuerpo .com-c');
  await expect(cs.first()).toContainText('Error');
  await expect(cs.first()).toContainText('Café Prueba');
  await expect(cs.first().locator('details[open]')).toContainText('mercado-cliente · recrear · 500');
  await cs.first().locator('summary', { hasText: 'Ver la conversación' }).click();
  await expect(cs.first().locator('.com-conv')).toContainText('<img src=x');
  expect(await page.evaluate(() => window.__xss)).toBeUndefined();
  await captura(page, 'oficina-comentarios');
  await cs.first().locator('[data-com-est="resuelto"]').click();
  await expect.poll(() => llamadas.some((l) => l.tabla === 'dw_comentarios' && l.metodo === 'PATCH' && /id=eq\.12/.test(l.filtro) && /resuelto/.test(l.cuerpo))).toBe(true);
});
test('Oficina → Novedades: borrador y publicada con sus números; «Ver como cliente» a 1366 y 390 de usted y de tú; Publicar pide confirmación y va por la función de admin', async ({ page }) => {
  const { rpc } = await oficina(page);
  await page.locator('nav button[data-tab="nov"]').click();
  const b = page.locator('[data-nv-id="1"]'), p = page.locator('[data-nv-id="2"]');
  await expect(b).toContainText('Borrador (sin publicar)');
  await expect(p).toContainText('Publicada');
  await expect(p.locator('.nv-num')).toContainText('9 la vieron');
  await expect(p.locator('.nv-num')).toContainText('3 tocaron');
  await captura(page, 'oficina-novedades');
  await b.locator('[data-nv-acc="ver"]').click();
  const pv = page.locator('.nv-prev');
  await expect(pv.locator('iframe')).toHaveCount(2);
  const pc = pv.frameLocator('iframe[title="Vista a 1366"]'), cel = pv.frameLocator('iframe[title="Vista a 390"]');
  await expect(pc.locator('.nv-t')).toHaveText('Lo nuevo de esta semana en Studio');
  await expect(pc.locator('.nv-p1')).toContainText('sus necesidades');
  await expect(pc.locator('.nv-l')).toContainText('Agende una producción');
  await expect(cel.locator('section.nv')).toBeVisible();
  await page.waitForTimeout(process.env.CAPTURAS ? 3500 : 0);   // las fuentes del marco
  await captura(page, 'oficina-ver-como-cliente-usted');
  await pv.locator('[data-pv-k="tu"]').click(); await pv.locator('[data-pv-e="false"]').click();
  await expect(pc.locator('.nv-p1')).toContainText('tus necesidades');
  await expect(pc.locator('.nv-l')).not.toContainText('producción');
  await page.waitForTimeout(process.env.CAPTURAS ? 3500 : 0);   // las fuentes del marco
  await captura(page, 'oficina-ver-como-cliente-tu-suscripcion');
  await pv.locator('[data-pv-cerrar]').click();
  // Publicar: si no confirma, no se llama nada; si confirma, solo dw_novedad_publicar (la base exige la sesión de admin).
  page.once('dialog', (d) => d.dismiss());
  await b.locator('[data-nv-acc="publicar"]').click();
  expect(rpc.filter((x) => x.fn === 'dw_novedad_publicar')).toHaveLength(0);
  page.once('dialog', (d) => { expect(d.message()).toContain('La ve: todas las cuentas'); d.accept(); });
  await b.locator('[data-nv-acc="publicar"]').click();
  await expect.poll(() => rpc.find((x) => x.fn === 'dw_novedad_publicar')?.cuerpo).toEqual({ p_id: 1, p_resuelve: [] });
});
test('Oficina → Novedades: el editor guarda un borrador nuevo sin publicarlo', async ({ page }) => {
  const { llamadas } = await oficina(page);
  await page.locator('nav button[data-tab="nov"]').click();
  await page.locator('[data-nv-acc="nueva"]').click();
  await page.locator('[data-f="tipo"]').selectOption('menor');
  await page.locator('[data-f="titulo.tu"]').fill('Nuevo en Ads'); await page.locator('[data-f="titulo.ud"]').fill('Nuevo en Ads');
  await page.locator('[data-f="linea.tu"]').fill('Toca un ad para ver su detalle.'); await page.locator('[data-f="linea.ud"]').fill('Toque un ad para ver su detalle.');
  await page.locator('[data-f="destino"]').selectOption('ads');
  await captura(page, 'oficina-editor', true);
  await page.locator('[data-nv-acc="guardar"]').click();
  await expect.poll(() => llamadas.find((l) => l.tabla === 'dw_novedades' && l.metodo === 'POST')?.cuerpo || '').toContain('"tipo":"menor"');
  const c = JSON.parse(llamadas.find((l) => l.tabla === 'dw_novedades' && l.metodo === 'POST').cuerpo);
  expect(c.estado, 'nace borrador (la base no deja otra cosa)').toBeUndefined();
  expect(c.linea).toEqual({ tu: 'Toca un ad para ver su detalle.', ud: 'Toque un ad para ver su detalle.' });
});
test.describe('computadora', () => {
  test.skip(({ isMobile }) => !!isMobile, 'Enlaces está en el detalle de la computadora');
  test('Oficina → Enlaces: «Reactivar» un revocado que no venció, con confirmación y por la función de admin', async ({ page }) => {
    const { rpc } = await oficina(page);
    // Un revocado que todavía no vence, en la primera cuenta.
    await page.route('**/functions/v1/operacion-cliente', (r) => { const b = r.request().postDataJSON() || {};
      if (b.accion === 'enlaces') return r.fulfill({ json: { enlaces: [{ id: 41, tipo: 'panel', persona: 'Gerencia (demo)', creado: '2026-11-20T15:00:00Z', vence: '2027-02-18T15:00:00Z', ultimo_uso: '2026-12-09T15:00:00Z', usos: 30, revocado: '2026-12-09T17:15:00Z', vigente: false, reemplazado: false, reactivable: true }], ajustes: { dias: 90 } } });
      return r.fallback(); });
    await page.locator('nav button[data-tab="cli"]').click();
    await page.locator('#escLista tbody tr[data-esc-cuenta]').first().locator('.esc-nom').click();
    await page.locator('[data-esc-tab="enlaces"]').click();
    const btn = page.locator('[data-enl-reactivar="41"]');
    await expect(btn).toBeVisible();
    await captura(page, 'oficina-enlace-reactivar');
    page.once('dialog', (d) => d.dismiss()); await btn.click();
    expect(rpc.filter((x) => x.fn === 'cli_enlace_reactivar')).toHaveLength(0);
    page.once('dialog', (d) => { expect(d.message()).toContain('Es el MISMO enlace'); d.accept(); }); await btn.click();
    await expect.poll(() => rpc.find((x) => x.fn === 'cli_enlace_reactivar')?.cuerpo).toEqual({ p_id: 41 });
  });
});

// La conversación de prueba en vivo del 10-dic (Bataká, enlace de prueba ya revocado): esta es la respuesta real del asistente
// (cuenta-cliente) a un error contado por el cliente; aquí se repite con la página para la captura. Lo que anotó quedó en
// dw_comentarios (#3, tipo «error», con la última acción que falló y la hora).
const RESPUESTA_REAL = 'Lo anoté para el equipo, con el error que me contaste al tocar «Recrear con mi marca». Si puedes, prueba de nuevo en un rato y dime si vuelve a salir el mismo mensaje, o cópiame el texto exacto del error para anotarlo también.';
test('Conversación de prueba: el cliente cuenta un error y el asistente lo anota para el equipo', async ({ page }) => {
  const { marcas } = await studio(page, { trato: 'tu', nov: null });
  await page.evaluate(() => panel({ accion: 'falla' }).catch(() => {}));
  await page.route('**/functions/v1/cuenta-cliente', async (r) => { const b = r.request().postDataJSON() || {}; if (b.accion !== 'agente') return r.fallback(); marcas.push({ agente: b }); return r.fulfill({ json: { texto: RESPUESTA_REAL } }); });
  await page.waitForFunction(() => !!window.agenteDW);
  await page.evaluate(() => window.agenteDW.abrir());
  const chat = page.locator('.ae-p');
  await chat.locator('input, textarea').first().fill('Toqué «Recrear con mi marca» en Mercado y me salió un error. No funciona.');
  await chat.locator('input, textarea').first().press('Enter');
  await expect(chat).toContainText('Lo anoté para el equipo, con el error');
  await expect.poll(() => marcas.find((m) => m.agente)?.agente.ultimo_error?.accion).toBe('falla');
  await captura(page, 'asistente-registra-error');
});

// ---------- En inglés (regla de Matías, 10-dic 00:09: todo texto nuevo en español y en inglés; también en la app del celular) ----------
const NOV_EN = () => ({ ...NOV('ud'), destino: 'ads', titulo_en: "What's new in Studio this week", boton_en: null,
  puntos: [{ texto: 'Toque un ad para ver su detalle.', texto_en: 'Tap an ad to see its details.', ir: 'ads' }, { texto: 'Agende una producción con fotos, videos y referencias.', texto_en: 'Book a production day with photos, videos and references.', ir: 'produccion' }, { texto: 'El asistente nuevo le dice qué hay que atender.', texto_en: 'The new assistant tells you what needs attention.', ir: 'asistente' }] });
test('En inglés: la tarjeta y su pie salen en inglés y cambian a español junto con la página; «See what\'s new» abre su pantalla (también en el celular)', async ({ page }) => {
  let dada = false; const marcas = [];
  await montar(page, { cambios: { cuenta: { inicio: (_b, base) => ({ ...base, cuenta: { ...base.cuenta, trato: 'usted' }, plan: { ...base.plan, plan: 'empresas' } }) },
    panel: { novedades: (b) => { marcas.push({ pedido: b }); const x = dada ? null : NOV_EN(); dada = true; return { novedad: x }; }, novedad_marcar: (b) => { marcas.push(b); return { ok: true }; } } } });
  await page.goto('/panel/?lang=en#/inicio');
  const t = tarjeta(page);
  await expect(t).toBeVisible(ESPERA);
  expect(marcas.find((m) => m.pedido)?.pedido.idioma, 'se pide en español y llega el inglés al lado').toBe('es');
  await expect(t.locator('.nv-eti')).toHaveText("What's new");
  await expect(t.locator('.nv-t')).toHaveText("What's new in Studio this week");
  await expect(t.locator('.nv-l li').first()).toHaveText('Tap an ad to see its details.');
  await expect(t.locator('.nv-p1')).toHaveText("We're constantly improving to adapt to your needs and improve your experience.");
  await expect(t.locator('.nv-idea p')).toContainText('Have an idea to improve the service or change something? Write to us in the chat.');
  await expect(t.locator('[data-nv="ver"]')).toHaveText("See what's new");
  await expect(t.locator('.nv-btn[data-nv="despues"]')).toHaveText('Later');
  await sinDesborde(page);
  await captura(page, 'grande-ingles');
  // Cambia el idioma de la página: la tarjeta pasa a español (de usted) sin volver a pedirse.
  const cambiar = async (l) => { if (page.viewportSize().width > 500) await page.locator('#idioma').click(); else await page.evaluate((x) => CWIdioma.poner(x), l); };   // en el celular el botón del idioma vive en «Más»
  await cambiar('es');
  await expect(t.locator('.nv-t')).toHaveText('Lo nuevo de esta semana en Studio');
  await expect(t.locator('.nv-p1')).toContainText('sus necesidades');
  await expect(t.locator('[data-nv="ver"]')).toHaveText('Ver la novedad');
  expect(marcas.filter((m) => m.pedido)).toHaveLength(1);
  await cambiar('en');
  await expect(t.locator('.nv-t')).toHaveText("What's new in Studio this week");
  await t.locator('[data-nv="ver"]').click();
  await expect(page).toHaveURL(/#\/ads/);
  await expect(page.locator('#app')).toHaveAttribute('data-v', 'ads');
});
test('En inglés: la novedad menor y el pie de la campana, también en el celular', async ({ page }) => {
  const av = { ...AV_NOV, titulo: 'Videos in Create', texto: '“Create a post” and “Recreate” now use your videos too.' };
  await montar(page, { cambios: { panel: { novedades: { novedad: null }, avisos: { avisos: [av], no_leidos: 1, yo: { rol: 'dueno', nombre: 'Ana' }, push: { disponible: false } }, avisos_leer: { avisos: [{ ...av, leido: true }], no_leidos: 0 } } } });
  await page.goto('/panel/?lang=en#/inicio');
  await page.locator('#campanaHost .cp-b').click();
  const p = page.locator('#campanaHost .cp-p');
  await expect(p.locator('.cp-a').first()).toContainText('Videos in Create');
  await expect(p.locator('.nv-pie')).toContainText('Have an idea to improve the service or change something?');
  await captura(page, 'menor-campana-ingles');
  await p.locator('.cp-a').first().click();
  await expect(page).toHaveURL(/#\/semana/);
});

test('Panel de escucha en inglés (MC1): la novedad y su pie también salen en inglés', async ({ page }) => {
  let dada = false;
  const s = servidor({ datos: datosDemo() });
  s.estado.manejar = (a) => a === 'novedades' ? (() => { const x = dada ? null : NOV_EN(); dada = true; return { novedad: x }; })() : a === 'novedad_marcar' ? { ok: true } : a === 'avisos' ? { avisos: [], no_leidos: 0, push: null } : undefined;
  await page.route('**/functions/v1/**', s.responder);
  await page.goto(`/escucha/?lang=en#t=${'b'.repeat(32)}`);
  await page.waitForSelector('#vPanel:not(.oculto)');
  const t = tarjeta(page);
  await expect(t).toBeVisible(ESPERA);
  await expect(t.locator('.nv-t')).toHaveText("What's new in Studio this week");
  await expect(t.locator('.nv-p1')).toHaveText("We're constantly improving to adapt to your needs and improve your experience.");
  await captura(page, 'escucha-grande-ingles');
});

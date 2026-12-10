// E5b · 10-dic-2026 · Pestaña «Competencia» de Studio y su carga mensual en la Oficina (Biblioteca → Competencia).
// Datos: competencia-ab-datos.json, lo que devolvió panel-cliente en vivo para Álvarez Barba el 9-dic (publicaciones reales medidas
// por Mercado; el «Competidor de ejemplo» y sus anuncios son inventados y van marcados). Las respuestas del servidor se simulan:
// no se envía, no se guarda y no se gasta nada. CAPTURAS=<carpeta> guarda las capturas de página entera.
import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';

const D = JSON.parse(readFileSync(new URL('./competencia-ab-datos.json', import.meta.url)));
const vacio = { cifras: { propia: null, revisados: 0, mas_publica: null, competidores: 0, mas_respuesta: null, publicaciones: 0, anuncios_activos: null }, frases: [], funciona: [] };
const PROPUESTA = { ref: 'comp:2026-12:bmw:1', marca: 'BMW', titulo: 'Prueba de la pantalla', texto: 'Texto de una propuesta de prueba.', formato: 'carrusel', prioridad: 'media', por_que: '12 mensajes de clientes: pregunta sobre «prueba».', puntos: { a: { ok: true }, d: { ok: true }, h: { ok: true } } };
function ver({ activo = true, propuestas = [] } = {}) {
  if (!activo) return { activo: false };
  const t = { ...D.resumen_bmw, cifras: { ...D.resumen_bmw.cifras, propia: null }, frases: [D.resumen_bmw.frases[0], 'Porsche logra la mayor respuesta: 3,21 interacciones por cada 1.000 seguidores.', 'Mercedes-Benz es el que más publica: 17,8 veces por semana.'] };
  return { activo: true, mes: D.mes, trato: 'usted', modo_demo: true, medido: D.medido, revisado: null, revision: null, marcas: D.marcas, competidores: D.competidores, propias: D.propias,
    resumen: { todas: t, BMW: D.resumen_bmw, MINI: vacio, 'BMW Motorrad': vacio, DIOR: { ...vacio, cifras: { ...vacio.cifras, propia: { usuario: 'alvarezbarbaec', por_semana: 4.28, i1000: 1.67 } } }, Marketplace: vacio },
    cambios: [], propuestas, propuestas_de: propuestas.length ? '2026-12-01' : null, no_pasaron: propuestas.length ? { n: 1, lista: [] } : null, indice_version: 1, reportes: [], reportes_al_ano: 6, reporte_cada_meses: 2 };
}
const captura = async (page, nombre) => { if (process.env.CAPTURAS) await page.screenshot({ path: `${process.env.CAPTURAS}/vivo-${nombre}-${page.viewportSize().width}.png`, fullPage: true }); };
async function sinDesborde(page) {
  const a = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]);
  expect(a[0], 'nada se sale de la pantalla').toBeLessThanOrEqual(a[1] + 1);
}

async function studio(page, opciones = {}, hash = '#/competencia') {
  const st = { pedidos: [] };
  await page.route('**/functions/v1/agente-*', (r) => r.fulfill({ json: {} }));
  await page.route('**/functions/v1/mercado-cliente', (r) => r.fulfill({ json: { activo: false } }));
  await page.addInitScript(() => { sessionStorage.setItem('cw-cuenta-token', 'a'.repeat(32)); });
  await page.route('**/functions/v1/cuenta-cliente', async (r) => { const b = r.request().postDataJSON() || {};
    await r.fulfill({ json: b.accion === 'inicio' ? { cuenta: { nombre: 'Álvarez Barba', etapa: 'activa', trato: 'usted', modo_demo: true }, usuario: { nombre: 'Gerencia', rol: 'dueno' }, plan: { nombre: 'Empresas', plan: 'empresas' }, plan_tope: true, conexiones: [], panel: { token: 'b'.repeat(32) }, consumo: { total: null, usados: 40, restantes: null, nivel: 'sin_tope' } }
      : b.accion === 'arranque' ? { terminado: true, paso: 6, pasos: [] } : b.accion === 'panel_token' ? { token: 'b'.repeat(32) } : {} }); });
  await page.route('**/functions/v1/panel-cliente', async (r) => { const b = r.request().postDataJSON() || {}; st.pedidos.push(b);
    if (b.accion === 'posts') return r.fulfill({ json: { posts: [], yo: { rol: 'dueno', puede_editar: true, puede_aprobar: true }, horas: null, cierre: null, producciones: [] } });
    if (b.accion === 'marcas') return r.fulfill({ json: { marcas: opciones.marcas ?? D.marcas, yo: 'u:7', uso: [] } });
    if (b.accion === 'avisos') return r.fulfill({ json: { avisos: [], no_leidos: 0, yo: { rol: 'dueno' }, push: { disponible: false } } });
    if (b.accion === 'competencia_ver') return r.fulfill({ json: ver(opciones) });
    if (b.accion === 'competencia_usar') return r.fulfill({ json: { ok: true, para: b.para, marca: 'BMW', formato: 'carrusel', pedido: 'Un carrusel para BMW: Prueba de la pantalla.' } });
    if (b.accion === 'competencia_sugerir' || b.accion === 'competencia_descartar') return r.fulfill({ json: { ok: true } });
    if (b.accion === 'ads_ver') return r.fulfill({ json: { listo_db: false } });
    return r.fulfill({ json: {} });
  });
  await page.goto(`/panel/?lang=es${hash}`);
  return st;
}
const elegirMarca = (page, m) => page.evaluate((x) => Marcas.elegir(x), m);

test('Studio · una cuenta sin la pestaña encendida no ve la entrada y #/competencia la lleva a Inicio', async ({ page }) => {
  const st = await studio(page, { activo: false }, '#/competencia');
  await expect(page).toHaveURL(/#\/inicio/);
  await expect(page.locator('a[href="#/competencia"]')).toHaveCount(0);
  expect(st.pedidos.filter((p) => p.accion === 'competencia_ver').length).toBeGreaterThan(0);
});

test('Studio · Álvarez Barba, todas las marcas: datos reales, índice «estimación», sin revisar ≠ cero, ejemplo cercado y nota de transparencia', async ({ page }) => {
  await studio(page);
  await expect(page.locator('#cont h1')).toHaveText('Qué hace su competencia.');
  await expect(page.locator('a[href="#/competencia"]').first()).toBeAttached();
  // (P1, 9-dic) Como la cuenta real de AB (Empresas, créditos sin tope): el menú dice «Ver mi plan», sin invitar a mejorar.
  await expect(page.locator('#credLado')).toContainText('Ver mi plan');
  await expect(page.locator('#credLado')).not.toContainText('Mejorar plan');
  await expect(page.locator('.cx-origen')).toContainText('Publicaciones: medidas el 8 dic.');
  await expect(page.locator('.cx-origen')).toContainText('Anuncios: falta la primera revisión.');
  await expect(page.locator('.cx-tabla')).toContainText('Porsche · 3,21');
  await expect(page.locator('.cx-tabla')).toContainText('Por definir');
  // Presión: la palabra «estimación», «No es lo que invierten», y los 4 reales sin revisar (sin índice, no cero).
  const pres = page.locator('.cx-s', { hasText: 'Presión publicitaria' }).first();
  await expect(pres.locator('h2 .cx-est')).toHaveText('estimación');
  await expect(pres).toContainText('No es lo que invierten');
  await expect(pres.locator('.cx-barra.sin')).toHaveCount(4);
  await expect(pres.locator('.cx-pr.ej')).toContainText('48');
  // El competidor de ejemplo va cercado, con su aviso y la marca «ejemplo».
  await expect(page.locator('.cx-ejemplo .ad-demo')).toContainText('no son de ninguna marca real');
  await expect(page.locator('.cx-ejemplo .cx-ad')).toHaveCount(3);
  await expect(page.locator('.cx-ejemplo .cx-ad .ad-ej')).toHaveCount(3);
  // Ningún anuncio fuera del bloque de ejemplo.
  await expect(page.locator('.cx-comp:not(.cx-ejemplo *) .cx-ad')).toHaveCount(0);
  await expect(page.locator('.cx-comp', { hasText: 'Mercedes-Benz' }).first()).toContainText('La primera revisión está pendiente.');
  // Nunca «inversión» como dato de un competidor: solo en la nota que dice que no se puede saber.
  const texto = await page.locator('#cont').innerText();
  expect(texto).not.toMatch(/invirti[óo]\s+\$|cuánto pautaron:/i);
  await expect(page.locator('.cx-nota')).toContainText('Cuánto invierte la competencia en anuncios.');
  await expect(page.locator('.cx-s', { hasText: 'Qué podría responder' })).toContainText('Las propuestas llegan al cerrar la primera revisión');
  await sinDesborde(page);
  await captura(page, '01-studio-competencia-todas');
});

test('Studio · la gerencia de BMW ve sus 4 competidores, su cuenta para comparar y lo que les funciona', async ({ page }) => {
  await studio(page);
  await expect(page.locator('#cont h1')).toHaveText('Qué hace su competencia.');
  await elegirMarca(page, 'BMW');
  await expect(page.locator('.cx-comp.propia')).toContainText('@bmw.ecuador');
  await expect(page.locator('.cx-comp:not(.propia)', { hasText: 'Compite con BMW' })).toHaveCount(5);
  await expect(page.locator('.cx-cifras')).toContainText('17,8');
  await expect(page.locator('.cx-cifras')).toContainText('Su cuenta: 0,62');
  await expect(page.locator('.cx-func')).toContainText('Coche deportivo en la niebla');
  await expect(page.locator('.cx-func a[href^="https://www.instagram.com/"]').first()).toBeVisible();
  await sinDesborde(page);
  await captura(page, '02-studio-competencia-bmw');
});

test('Studio · MINI todavía sin competidores: «Falta decidir a quién mirar» y la propuesta llega a la Oficina', async ({ page }) => {
  const st = await studio(page);
  await expect(page.locator('#cont h1')).toHaveText('Qué hace su competencia.');
  await elegirMarca(page, 'MINI');
  await expect(page.locator('.cx-def h2')).toHaveText('Falta decidir a quién mirar.');
  await page.locator('.cx-def input').fill('Marca uno, marca dos');
  await page.locator('.cx-def button[type=submit]').click();
  await expect.poll(() => st.pedidos.filter((p) => p.accion === 'competencia_sugerir').length).toBe(1);
  expect(st.pedidos.find((p) => p.accion === 'competencia_sugerir')).toMatchObject({ marca: 'MINI', texto: 'Marca uno, marca dos' });
  await sinDesborde(page);
  await captura(page, '03-studio-competencia-mini-por-definir');
  await elegirMarca(page, 'DIOR');
  await expect(page.locator('.cx-def')).toContainText('@alvarezbarbaec ya se mide');
  await captura(page, '04-studio-competencia-dior-por-definir');
});

test('Studio · índice v3: «110 anuncios activos en Meta (aprox.), 1 revisado en detalle» y la cantidad usa ese total', async ({ page }) => {
  // Anuncio REAL de Audi cargado el 10-dic desde la revisión de R1 (Biblioteca de Meta, id 1471208815038029).
  const AD = { id: 40, competidor_id: 2, fuente: 'meta', enlace: 'https://www.facebook.com/ads/library/?id=1471208815038029', formato: 'otro', lugares: [], versiones: null, activo_desde: '2026-07-03', visto_primero: '2026-12-10', visto_ultimo: '2026-12-10', terminado: null, dias: 160, nuevo: true, estado: 'activo', titular: 'Audi Q8', mensaje: 'Invita a cotizar el Q8 y nombra sus 4 showrooms.', oferta: '', llamado: 'Cotizar', ejemplo: false };
  const orig = D.competidores[1];
  D.competidores[1] = { ...orig, revisado: { cuando: '2026-12-10', por: 'Matías', sin_anuncios: false }, total_activos: 110, total_aprox: true, anuncios: [AD], activos: 1, nuevos: 1, mas_antiguo: 160, versiones: 0, versiones_conocidas: 0,
    indice: { valor: 100, nivel: 'alta', version: 3, sin_lugares: true, reescalado: true, partes: { cantidad: { puntos: 40, n: 110, total: true, detalle: 1 }, constancia: { puntos: 35, mediana: 160 }, despliegue: { puntos: null, modo: 'sin_dato', versiones: 0, con_versiones: 0, lugares: 0, con_lugares: 0, detalle: 1 } } } };
  try {
    await studio(page);
    await elegirMarca(page, 'BMW');
    const audi = page.locator('.cx-comp', { hasText: 'Compite con BMW' }).filter({ hasText: '@audi' });
    await expect(audi.locator('.cx-total')).toHaveText('110 anuncios activos en Meta (aprox.), 1 revisados en detalle.');
    await expect(audi.locator('.cx-kv b').nth(3)).toHaveText('~110');
    await expect(page.locator('.cx-partes')).toContainText('110 anuncios activos en la biblioteca');
    // (v3) Sin lugares ni versiones confirmados: «sin dato», no suma ni resta, y el índice se reescala.
    await expect(audi.locator('.pill.osc')).toContainText('sin dato de lugares');
    await expect(page.locator('.cx-partes')).toContainText('Sin dato');
    await expect(audi.locator('.cx-kv span').nth(5)).toHaveText('versiones: sin dato');
  } finally { D.competidores[1] = orig; }
});

test('Studio · competencia local: la cuenta de Ecuador manda y la global queda como referencia', async ({ page }) => {
  // Números REALES de @audi_ecuador no se tienen aquí: se usan los de la global como si fueran locales solo para ver el formato.
  const orig = D.competidores[1];
  D.competidores[1] = { ...orig, organico: { ...orig.organico, usuario: 'audi_ecuador', alcance: 'ecuador', seguidores: 41802 }, organico_global: { usuario: 'audi', alcance: 'global', seguidores: 6333471, publicaciones: 33, por_semana: 8.25, i1000: 1.15 } };
  try {
    await studio(page);
    await elegirMarca(page, 'BMW');
    const audi = page.locator('.cx-comp', { hasText: '@audi_ecuador' });
    await expect(audi.locator('.cx-cta').first()).toContainText('@audi_ecuador · Ecuador');
    await expect(audi.locator('.cx-global')).toContainText('Cuenta global @audi (para referencia)');
  } finally { D.competidores[1] = orig; }
});

test('Studio · una propuesta: «Crear este post» lleva el pedido a Crear y «No me sirve» la quita', async ({ page }) => {
  const st = await studio(page, { propuestas: [PROPUESTA, { ...PROPUESTA, ref: 'comp:2026-12:bmw:2', titulo: 'Otra de prueba' }] });
  page.on('dialog', (d) => d.accept('no aplica'));
  await expect(page.locator('.cx-p')).toHaveCount(2);
  await expect(page.locator('.cx-p').first()).toContainText('No nombra a la competencia');
  await expect(page.locator('.cx-desc')).toContainText('1 propuesta no pasó la revisión');
  await page.locator('[data-cx-descartar="comp:2026-12:bmw:2"]').click();
  await expect(page.locator('.cx-p')).toHaveCount(1);
  expect(st.pedidos.find((p) => p.accion === 'competencia_descartar')).toMatchObject({ ref: 'comp:2026-12:bmw:2', motivo: 'no aplica' });
  await page.locator('[data-cx-usar][data-para="post"]').click();
  await expect(page).toHaveURL(/#\/crear/);
  expect(st.pedidos.find((p) => p.accion === 'competencia_usar')).toMatchObject({ ref: PROPUESTA.ref, para: 'post' });
});

// ---------------- Oficina → Biblioteca → Competencia ----------------
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const jwt = `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub: 'u-prueba', role: 'authenticated', aud: 'authenticated', email: 'admin@ejemplo.invalid', aal: 'aal1', session_id: 's1', exp: Math.floor(Date.now() / 1000) + 3600 })}.c2lnbmF0dXJh`;
const usuario = { id: 'u-prueba', aud: 'authenticated', role: 'authenticated', email: 'admin@ejemplo.invalid', factors: [], app_metadata: {}, user_metadata: { full_name: 'Persona de prueba' }, created_at: '2026-01-01T00:00:00Z' };
const sesion = { access_token: jwt, refresh_token: 'r', token_type: 'bearer', expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600, user: usuario };
const PNG = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';
function adminVer(rev = {}, trabajo = null) {
  const cs = D.competidores.map((c) => (rev[c.id] ? { ...c, revisado: { cuando: '2026-12-11', por: 'Persona de prueba', sin_anuncios: rev[c.id] === 'sin' } } : c));
  const faltan = cs.filter((c) => !c.ejemplo && !c.revisado).map((c) => `${c.nombre}: falta revisarlo o marcar «sin anuncios».`);
  return { ok: true, empresa: { id: 'e-ab', nombre: 'Álvarez Barba', slug: 'alvarez-barba' }, activo: true, mes: D.mes, revision: null, marcas: D.marcas, competidores: cs, propias: D.propias, revisiones: [], cuentas_mercado: 10, tope_cuentas: 24, puede_cerrar: !faltan.length, faltan, trabajo };
}
async function oficina(page) {
  const st = { pedidos: [], rev: {} };
  await page.addInitScript(([k, s]) => { try { localStorage.setItem(k, s); localStorage.setItem('cw-bib-modo', 'industria'); } catch (e) { /* nada */ } }, ['cw-oficina-movil', JSON.stringify(sesion)]);
  await page.route('**/auth/v1/user', (r) => r.fulfill({ json: usuario }));
  await page.route('**/auth/v1/token?grant_type=refresh_token', (r) => r.fulfill({ json: sesion }));
  await page.route('**/rest/v1/rpc/es_admin', (r) => r.fulfill({ json: true }));
  await page.route('**/functions/v1/panel-cliente', async (r) => { const b = r.request().postDataJSON() || {}; st.pedidos.push(b);
    if (b.accion === 'cuentas') return r.fulfill({ json: { cuentas: [{ id: 'e-ab', nombre: 'Álvarez Barba', slug: 'alvarez-barba' }, { id: 'e-bt', nombre: 'Bataká', slug: 'bataka' }] } });
    if (b.accion === 'competencia_admin_ver') return r.fulfill({ json: b.empresa_id === 'e-ab' ? adminVer(st.rev, st.trabajo) : { ok: true, activo: false, mes: D.mes, marcas: [], competidores: [], propias: [], faltan: [], cuentas_mercado: 0, tope_cuentas: 24 } });
    if (b.accion === 'competencia_leer') return r.fulfill({ json: { ok: true, lectura: { anunciante: 'Audi', coincide: true, titular: 'Titular leído', mensaje: 'Mensaje con nuestras palabras.', oferta: 'Ninguna', llamado: 'Más información', producto: '', formato: 'carrusel', lugares: ['instagram'], activo_desde: '2026-11-20', versiones: null, dudas: ['versiones'] } } });
    if (b.accion === 'competencia_anuncio_guardar') return r.fulfill({ json: { ok: true, id: 10 } });
    if (b.accion === 'competencia_marcar') { st.rev[b.competidor_id] = b.estado === 'sin_anuncios' ? 'sin' : 'si'; return r.fulfill({ json: { ok: true } }); }
    // El cierre corre en segundo plano: la respuesta dice «en curso» y el resultado llega en competencia_admin_ver (trabajo).
    if (b.accion === 'competencia_cerrar') { st.trabajo = { tipo: 'prueba', estado: 'lista', inicio: '2026-12-11T15:00:00Z', fin: '2026-12-11T15:01:10Z', resultado: { ok: true, prueba: true, faltan: [], propuestas: [PROPUESTA], no_pasaron: { n: 1, lista: [{ motivo: 'Nombraba a un competidor.' }] } } }; return r.fulfill({ json: { ok: true, en_curso: true, trabajo: { tipo: 'prueba', estado: 'corriendo' } } }); }
    return r.fulfill({ json: {} });
  });
  await page.route('**/functions/v1/!(panel-cliente)', (r) => r.fulfill({ json: {} }));
  await page.route(/\/rest\/v1\/(?!rpc\/)/, (r) => r.fulfill({ json: [] }));
  await page.goto('/oficina/');
  await expect(page.locator('#vApp')).toBeVisible();
  await page.locator('nav button[data-tab="bib"]').click();
  return st;
}

test('Oficina · Biblioteca → Competencia: competidores por marca, leer la captura, guardar sin la imagen, marcar revisado y probar el cierre', async ({ page }) => {
  const st = await oficina(page);
  await expect(page.locator('#bibForm')).toBeVisible();   // Industria sigue igual
  await page.locator('[data-bib-modo="competencia"]').first().click();
  await expect(page.locator('[data-co-raiz] .co-fila')).toHaveCount(5);
  await expect(page.locator('[data-co-raiz] .co-vacio')).toHaveCount(4);   // MINI, Motorrad, DIOR y Marketplace: por definir
  await expect(page.locator('[data-co-raiz]')).toContainText('0 de 4 competidores revisados');
  await sinDesborde(page);
  await captura(page, '06-oficina-carga-mensual');
  // Audi: abrir su ficha. Sin enlaces todavía: lo dice en lugar de un botón.
  await page.locator('[data-co-sel="2"]').click();
  await expect(page.locator('.co-falta').first()).toContainText('falta el enlace');
  await page.locator('#coFormAd [name=captura]').setInputFiles({ name: 'anuncio.png', mimeType: 'image/png', buffer: Buffer.from(PNG, 'base64') });
  await page.locator('[data-co-leer]').click();
  await expect(page.locator('.co-lectura')).toBeVisible();
  await expect(page.locator('.co-lec input[name=titular]')).toHaveValue('Titular leído');
  await expect(page.locator('#coFormAd input[name=versiones]')).toHaveClass(/ojo/);   // lo que no se leyó va en ámbar
  await expect(page.locator('#coFormAd input[name=desde]')).toHaveValue('2026-11-20');
  const leer = st.pedidos.find((p) => p.accion === 'competencia_leer');
  expect(leer.competidor_id).toBe(2); expect(String(leer.captura)).toMatch(/^data:image\/png;base64,/);
  await page.locator('#coFormAd input[name=enlace]').fill('https://www.facebook.com/ads/library/?id=1234567890');
  await page.locator('#coFormAd input[name=versiones]').fill('2');
  await page.locator('[data-co-guardar-ad]').click();
  await expect.poll(() => st.pedidos.filter((p) => p.accion === 'competencia_anuncio_guardar').length).toBe(1);
  const g = st.pedidos.find((p) => p.accion === 'competencia_anuncio_guardar');
  expect(g).toMatchObject({ competidor_id: 2, fuente: 'meta', enlace: 'https://www.facebook.com/ads/library/?id=1234567890', activo_desde: '2026-11-20', versiones: 2, formato: 'carrusel', lugares: ['instagram'] });
  expect(g.lectura.titular).toBe('Titular leído');
  expect(JSON.stringify(g)).not.toContain('base64');   // la captura no viaja al guardar
  await captura(page, '07-oficina-competidor-audi');
  // Marcar los cuatro: Audi revisado, los otros «sin anuncios»; se puede probar el cierre (sin guardar nada).
  // (v2) «Revisado» pide el total de anuncios activos que muestra la biblioteca.
  page.once('dialog', (d) => d.accept());
  await page.locator('[data-co-marcar="revisado"]').click();
  expect(st.pedidos.filter((p) => p.accion === 'competencia_marcar').length).toBe(0);
  await page.locator('#coTotal').fill('110');
  await page.locator('[data-co-marcar="revisado"]').click();
  await expect.poll(() => st.pedidos.filter((p) => p.accion === 'competencia_marcar').length).toBe(1);
  expect(st.pedidos.find((p) => p.accion === 'competencia_marcar')).toMatchObject({ competidor_id: 2, estado: 'revisado', total_activos: 110, total_aprox: true });
  for (const id of [1, 3, 4]) { await page.locator(`[data-co-sel="${id}"]`).click(); await page.locator('[data-co-marcar="sin_anuncios"]').click(); }
  await expect(page.locator('[data-co-raiz]')).toContainText('4 de 4 competidores revisados');
  await expect(page.locator('[data-co-cerrar]')).toBeEnabled();
  await page.locator('[data-co-prueba]').click();
  await expect(page.locator('.co-prueba')).toContainText('1 pasaron la revisión de coherencia y 1 no');
  expect(st.pedidos.find((p) => p.accion === 'competencia_cerrar')).toMatchObject({ prueba: true, empresa_id: 'e-ab' });
});

test('Oficina · la carga en otra cuenta: la pestaña no está encendida y no deja cargar', async ({ page }) => {
  await oficina(page);
  await page.locator('[data-bib-modo="competencia"]').first().click();
  await expect(page.locator('[data-co-raiz] .co-fila')).toHaveCount(5);
  await page.locator('[data-co-cuenta]').selectOption('e-bt');
  await expect(page.locator('[data-co-raiz]')).toContainText('no está encendida en esta cuenta');
  await expect(page.locator('#coFormAd')).toHaveCount(0);
});

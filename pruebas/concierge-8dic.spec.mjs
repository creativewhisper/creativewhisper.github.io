// 8-dic-2026 · Concierge (sirve para cualquier cuenta, no solo para la demo): lo que el asistente pasa a una persona («traspaso») no es una
// queja: no cuenta en «Quejas y casos» ni en sus totales, aparece dentro de su familia como «Para atender · lo pasó <asistente>» y tiene su
// bandeja («Lo atiendo yo», aprobar para que el asistente llame al área por el camino de siempre, y cerrar). Las llamadas al asistente se ven
// como su propio canal, «Llamada». «Entrenar al asistente»: contexto con vigencia, correcciones, la lista de lo aprendido (quién, cuándo,
// editar, quitar) y «Probar»; quien solo lee no cambia nada. En Mi cuenta → Inicio, «para atender» va aparte de los casos abiertos.
// Las respuestas del servidor se simulan: no se llama a nadie ni se guarda nada.
import { test, expect } from '@playwright/test';
import { servidor, datosDemo } from './sentimiento-datos.mjs';

const T = 'b'.repeat(32), H = 3600e3;
const hace = (h) => new Date(Date.now() - h * H).toISOString();
const NUM = '0991112233';   // número inventado para la prueba

function datos() {
  const d = datosDemo();
  const base = { g: 'ninguna', q: null, d: false, u: 0, b: null };
  d.mensajes.push(
    { ...base, i: 901, t: hace(1.5), c: 'voz', sc: 'llamada', w: 'Llamada', x: 'Quiero hablar con una persona para cotizar la caja de 12', k: 'interes', m: 'precio', s: 'neutral', p: 62, z: 'zllam00001', ic: true },
    { ...base, i: 902, t: hace(1.4), c: 'voz', sc: 'llamada', w: 'Llamada', x: 'Sí, por favor, que me escriban hoy', k: 'otro', m: 'saludo u otro', s: 'positivo', p: 70, z: 'zllam00001', ic: false },
    { ...base, i: 903, t: hace(6), c: 'voz', sc: null, w: 'Voz en la web', x: '¿Tienen parqueadero?', k: 'consulta', m: 'horarios y ubicación', s: 'neutral', p: 50, z: 'zvozweb001', ic: false },
  );
  const tr = (id, extra) => ({ id, codigo: `CS-T-00${id}`, canal: 'whatsapp', area: 'atencion', prioridad: 'media', tema: 'hablar con persona', resumen: 'Paso al asesor (hablar con persona)', detalle: 'Quiere que le escriban.', zona: null, hora: null, contacto: true,
    estado: 'abierto', creado: hace(1), en_proceso_en: null, resuelto_en: null, nota: null, avisados: 0, demo: false, tipo: 'traspaso', origen: 'asistente', verificacion: null, verif: null, app: null, z: 'zotro' + id, mi: null, at: null, ...extra });
  d.casos.push(
    tr(41, { canal: 'voz', z: 'zllam00001', creado: hace(1.3), resumen: 'Paso al asesor (cotizar en firme): caja de 12', detalle: `Pidió cotizar la caja de 12 y hablar con una persona.\nContacto: ${NUM}.` }),
    tr(42, { z: 'zconvA00001', creado: hace(1.8), resumen: 'Paso al asesor (sin dato): pedido para el viernes' }),
    tr(43, { estado: 'en_proceso', en_proceso_en: hace(3), creado: hace(5), at: { nombre: 'Ana', como: 'manual' }, resumen: 'Paso al asesor (cita)' }),
    tr(44, { estado: 'resuelto', en_proceso_en: hace(20), resuelto_en: hace(18), creado: hace(22), resumen: 'Paso al asesor (ya atendido)' }),
  );
  return d;
}
const entrenamiento = (puede = true) => ({
  puede_editar: puede, asistente: 'Taka', maximo: 25,
  contexto: [{ id: 1, tipo: 'contexto', titulo: 'Horario del 24 de diciembre', texto: 'Atendemos hasta las 13:00.', vigente_hasta: '2099-12-24', vencida: false, ejemplo: false, por: 'Ana', creado: hace(30), actualizado: hace(30) }],
  correcciones: [{ id: 2, tipo: 'correccion', titulo: 'Siempre', texto: 'No ofrezca precios por el chat.', vigente_hasta: null, vencida: false, ejemplo: true, por: 'Gerencia (ejemplo)', creado: hace(50), actualizado: hace(50) }],
  respuestas: [{ id: 3, tipo: 'respuesta', titulo: 'preguntan por envíos', texto: 'Sí, de lunes a sábado.', vigente_hasta: null, vencida: false, ejemplo: false, por: 'Ana', creado: hace(80), actualizado: hace(80), origen: 'panel' }],
});

async function abrir(page, { puede = true, tab } = {}) {
  page.on('dialog', (d) => { throw new Error('ventana del navegador: ' + d.message()); });
  const ent = entrenamiento(puede); let sig = 10;
  const s = servidor({ datos: datos(), manejar: (a, b) => {
    if (a === 'entrenar_ver') return ent;
    if (a === 'entrenar_guardar') {
      if (!puede) return { status: 403, json: { error: 'Tu acceso es solo de lectura.' } };
      if (/\d{9,}/.test(b.texto || '')) return { status: 400, json: { error: 'No incluyas teléfonos ni correos: el asistente los repetiría a cualquiera.' } };
      const lista = b.tipo === 'contexto' ? ent.contexto : ent.correcciones;
      if (b.id) { const x = lista.find((y) => y.id === b.id); Object.assign(x, { texto: b.texto, titulo: b.titulo || x.titulo, vigente_hasta: b.vigente_hasta ?? null, ejemplo: false, actualizado: new Date().toISOString() }); return { ok: true, id: x.id }; }
      lista.unshift({ id: ++sig, tipo: b.tipo, titulo: b.titulo || 'Siempre', texto: b.texto, vigente_hasta: b.vigente_hasta ?? null, vencida: false, ejemplo: false, por: 'Dueña', creado: new Date().toISOString(), actualizado: new Date().toISOString() });
      return { ok: true, id: sig };
    }
    if (a === 'entrenar_archivar') { for (const k of ['contexto', 'correcciones', 'respuestas']) ent[k] = ent[k].filter((x) => x.id !== b.id); return { ok: true }; }
    if (a === 'entrenar_probar') return { respuesta: 'Por el chat no le puedo dar precios. Un asesor se los confirma.', entrenamiento: { contexto: ent.contexto.length, correcciones: ent.correcciones.length } };
    if (a === 'caso_atender') return { ok: true, atiende: { usuario_id: 1, nombre: 'Dueña', como: 'manual' } };
    return undefined;
  } });
  await page.route('**/functions/v1/**', s.responder);
  await page.goto(`/escucha/#t=${T}`);
  await page.waitForSelector('#vPanel:not(.oculto)');
  await page.waitForSelector('#famBox .fam');
  if (tab) await page.locator(`#tabs button[data-tab="${tab}"]`).click();
  return s;
}
const desborde = (p) => p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

test('Lo que pasa el asistente no cuenta como queja: totales, tablero y resumen', async ({ page }) => {
  await abrir(page);
  await expect(page.locator('#bCasos')).toHaveText('1');      // solo la queja
  await expect(page.locator('#bAtender')).toHaveText('3');    // dos sin tomar y uno en proceso
  const kpi = (t) => page.locator('#kpis .kpi', { hasText: t });
  await expect(kpi('Casos sin resolver').locator('.v')).toHaveText('1');
  await expect(kpi('Para atender').locator('.v')).toHaveText('3');
  await expect(kpi('Para atender')).toContainText('2 sin tomar');
  await expect(kpi('Para atender')).toContainText('no son quejas');
  await page.locator('#tabs button[data-tab="casos"]').click();
  await expect(page.locator('#kanban .tarjeta')).toHaveCount(1);
  await expect(page.locator('#tCasos')).not.toContainText('Paso al asesor');
  await kpi('Para atender').click().catch(() => {});
});

test('Dentro de su familia: «Para atender · lo pasó Taka», con la familia del mensaje que lo originó', async ({ page }) => {
  await abrir(page);
  const compra = page.locator('.fam[data-fam="compra"]');
  await expect(compra.locator('.f-par')).toContainText('2 para atender');
  await expect(page.locator('.fam[data-fam="queja"] .f-par')).toHaveCount(0);
  await compra.click();
  const par = page.locator('#hoja .h-par');
  await expect(par.locator('h4')).toContainText('Para atender · lo pasó Taka');
  await expect(par.locator('.tarjeta.tr')).toHaveCount(2);
  await expect(par).toContainText('caja de 12');
  await expect(par).not.toContainText(NUM);   // el contacto no se muestra entero
});

test('Bandeja «Para atender»: «Lo atiendo yo», aprobar por el camino de siempre y cerrar', async ({ page }) => {
  const s = await abrir(page, { tab: 'atender' });
  const col = (n) => page.locator('#atenderCols .col').nth(n);
  await expect(col(0).locator('.tarjeta.tr')).toHaveCount(2);
  await expect(col(1).locator('.tarjeta.tr')).toHaveCount(1);
  await expect(col(1)).toContainText('Ana');
  await expect(col(2).locator('.tarjeta.tr')).toHaveCount(1);
  await expect(page.locator('#resAtender')).toContainText('Sin tomar');
  const t41 = page.locator('.tarjeta.tr[data-caso="41"]');
  await expect(t41).toContainText('Llamada');            // llegó por una llamada
  await expect(t41).toContainText('Intención de compra');
  await expect(t41).not.toContainText(NUM);
  await t41.locator('[data-at="tomar"]').click();
  await expect(col(1).locator('.tarjeta.tr[data-caso="41"]')).toContainText('Dueña');
  expect(s.pedidos.some((p) => p.funcion === 'panel-cliente' && p.accion === 'caso_atender' && p.caso === 41)).toBeTruthy();
  // Aprobar: el mismo pedido que aprueba una queja (crea la tarea y el asistente llama al área).
  await page.locator('.tarjeta.tr[data-caso="42"] [data-at="aprobar"]').click();
  await expect(col(1).locator('.tarjeta.tr[data-caso="42"]')).toBeVisible();
  expect(s.pedidos.some((p) => p.funcion === 'app-cliente' && p.accion === 'aprobar' && p.caso === 42)).toBeTruthy();
  await page.locator('.tarjeta.tr[data-caso="41"] [data-at="resolver"]').click();
  await expect(col(2).locator('.tarjeta.tr[data-caso="41"]')).toBeVisible();
  expect(s.pedidos.some((p) => p.funcion === 'app-cliente' && p.accion === 'caso' && p.id === 41 && p.estado === 'resuelto')).toBeTruthy();
  await expect(page.locator('#bAtender')).toHaveText('2');
  expect(await desborde(page)).toBeLessThanOrEqual(1);
});

test('Las llamadas al asistente son su propio canal, «Llamada», con tema y sentimiento', async ({ page }) => {
  await abrir(page);
  await expect(page.locator('#canales')).toContainText('Llamada');
  await expect(page.locator('#canales')).toContainText('Voz');
  await page.locator('#tabs button[data-tab="conv"]').click();
  const fila = page.locator('#convLista .msg', { hasText: 'cotizar la caja de 12' });
  await expect(fila).toContainText('Llamada');
  await expect(fila).toContainText('Precio');
  await expect(fila).toContainText('Interés');
  await expect(page.locator('#convLista .msg', { hasText: 'parqueadero' })).toContainText('Voz');
});

test('Entrenar al asistente: contexto con vigencia, correcciones, lo aprendido y «Probar»', async ({ page }) => {
  const s = await abrir(page, { tab: 'aprende' });
  const caja = page.locator('#entrenarBox');
  await expect(caja.locator('h2')).toContainText('Entrenar a Taka');
  await expect(caja.locator('h2')).toContainText('WhatsApp, chat de la web y llamadas');
  await expect(caja.locator('.ent-fila')).toHaveCount(3);
  await expect(caja.locator('.ent-fila', { hasText: 'Horario del 24' })).toContainText('Lo puso Ana');
  await expect(caja.locator('.ent-fila', { hasText: 'Horario del 24' })).toContainText('vale hasta el 24/12/2099');
  // Corrección nueva
  await caja.locator('#entCor textarea').fill('Siempre pida la placa para las citas de taller.');
  await caja.locator('#entCor button[type="submit"]').click();
  await expect(caja.locator('.ent-msg.bien')).toContainText('siguiente conversación');
  await expect(caja.locator('.ent-fila')).toHaveCount(4);
  const g = s.pedidos.find((p) => p.accion === 'entrenar_guardar');
  expect(g.tipo).toBe('correccion'); expect(g.texto).toContain('placa');
  // Un teléfono no se guarda y lo dice en palabras simples
  await caja.locator('#entCor textarea').fill(`Que llamen al ${NUM}`);
  await caja.locator('#entCor button[type="submit"]').click();
  await expect(caja.locator('.ent-msg.mal')).toContainText('No incluyas teléfonos');
  // Contexto con vigencia
  await caja.locator('#entCtx input[name="titulo"]').fill('Feria del sábado');
  await caja.locator('#entCtx textarea').fill('El sábado hay feria de 10:00 a 13:00.');
  await caja.locator('#entCtx input[name="hasta"]').fill('2099-01-31');
  await caja.locator('#entCtx button[type="submit"]').click();
  await expect(caja.locator('.ent-fila', { hasText: 'Feria del sábado' })).toContainText('vale hasta el 31/01/2099');
  expect(s.pedidos.filter((p) => p.accion === 'entrenar_guardar').pop().vigente_hasta).toBe('2099-01-31');
  // Editar
  await caja.locator('.ent-fila', { hasText: 'No ofrezca precios' }).locator('[data-ent="editar"]').click();
  await expect(caja.locator('#entCor textarea')).toHaveValue('No ofrezca precios por el chat.');
  await caja.locator('#entCor textarea').fill('No ofrezca precios por el chat ni por llamada.');
  await caja.locator('#entCor button[type="submit"]').click();
  await expect(caja.locator('.ent-fila', { hasText: 'ni por llamada' })).toHaveCount(1);
  expect(s.pedidos.filter((p) => p.accion === 'entrenar_guardar').pop().id).toBe(2);
  // Quitar pide un segundo toque
  const quitar = caja.locator('.ent-fila', { hasText: 'Feria del sábado' }).locator('[data-ent="quitar"]');
  await quitar.click();
  await expect(quitar).toContainText('Toca otra vez');
  expect(s.pedidos.some((p) => p.accion === 'entrenar_archivar')).toBeFalsy();
  await quitar.click();
  await expect(caja.locator('.ent-fila', { hasText: 'Feria del sábado' })).toHaveCount(0);
  // Probar
  await caja.locator('#entProbar input').fill('¿Cuánto cuesta la caja de 12?');
  await caja.locator('#entProbar button[type="submit"]').click();
  await expect(caja.locator('#entChat .bu.a')).toContainText('no le puedo dar precios');
  const p = s.pedidos.find((x) => x.accion === 'entrenar_probar');
  expect(p.mensajes.at(-1)).toEqual({ role: 'user', content: '¿Cuánto cuesta la caja de 12?' });
  expect(await desborde(page)).toBeLessThanOrEqual(1);
});

test('Quien solo lee ve lo aprendido y puede probar, pero no cambia nada', async ({ page }) => {
  await abrir(page, { puede: false, tab: 'aprende' });
  const caja = page.locator('#entrenarBox');
  await expect(caja).toContainText('solo de lectura');
  await expect(caja.locator('#entCor textarea')).toBeDisabled();
  await expect(caja.locator('#entCtx button[type="submit"]')).toBeDisabled();
  await expect(caja.locator('[data-ent="editar"], [data-ent="quitar"]')).toHaveCount(0);
  await expect(caja.locator('#entProbar input')).toBeEnabled();
});

test('La campana lleva a la bandeja «Para atender»', async ({ page }) => {
  await abrir(page);
  await page.evaluate(() => { irA('casos'); });
  await page.evaluate(() => { const d = { v: 'casos', caso: 41, bandeja: 'atender' }; irA(d.bandeja === 'atender' ? 'atender' : 'casos'); });
  await expect(page.locator('#tAtender')).toBeVisible();
  await expect(page.locator('#tabs button.on')).toContainText('Para atender');
});

test('Mi cuenta → Inicio: «para atender» va aparte de los casos abiertos', async ({ page }) => {
  page.on('dialog', (d) => { throw new Error('ventana del navegador: ' + d.message()); });
  await page.route('**/functions/v1/**', (r) => r.fulfill({ json: {} }));
  await page.addInitScript(() => { sessionStorage.setItem('cw-cuenta-token', 'a'.repeat(32)); });
  await page.route('**/functions/v1/cuenta-cliente', async (r) => { const b = r.request().postDataJSON() || {};
    await r.fulfill({ json: b.accion === 'inicio' ? { cuenta: { nombre: 'Café Prueba', etapa: 'activa', slug: 'cafe', asistente: 'Taka' }, usuario: { nombre: 'Prueba', rol: 'dueno' }, plan: { nombre: 'Pro' }, conexiones: [], panel: { token: T }, consumo: {}, pasos: [],
      resumen: { mensajes_7d: 20, casos_abiertos: 1, graves_7d: 0, para_atender: 3 } } : b.accion === 'panel_token' ? { token: T } : {} }); });
  await page.goto('/cuenta/?lang=es');
  const k = page.locator('.kpis');
  await expect(k).toContainText('para atender');
  await expect(k.locator('div', { hasText: 'casos abiertos' }).locator('b')).toHaveText('1');
  await expect(k.locator('div', { hasText: 'para atender' }).locator('b')).toHaveText('3');
});

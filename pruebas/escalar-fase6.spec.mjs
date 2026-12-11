// Revisión del 4-dic-2026 · Fase 6: a quién se escala cada problema. La pantalla «Quién atiende» de Mi cuenta (desde el 10-dic, MC1, dentro de Conexiones y con diseño nuevo) (por marca y por
// tipo de problema, con el WhatsApp al responsable apagado) y el caso del panel: quién lo atiende, «Yo lo atiendo», «¿Cómo se
// resolvió?» y la lección que se le enseña al asistente. Las respuestas del servidor se simulan: no se envía nada a nadie.
import { test, expect } from '@playwright/test';
import { servidor as servidorEscucha, datosDemo, CUENTA } from './sentimiento-datos.mjs';

const TIPOS = [
  { id: 'queja_grave', nombre: 'Queja grave', ayuda: 'Algo urgente: un riesgo, un cobro mal hecho, alguien muy molesto.' },
  { id: 'queja', nombre: 'Otras quejas', ayuda: 'Un reclamo que se puede atender en el día.' },
  { id: 'pregunta', nombre: 'Pregunta que el chat no resuelve', ayuda: 'El asistente no tiene el dato o la persona pide hablar con alguien.' },
];
const NUM = '0991112233';   // número inventado para la prueba

// ---------- Mi cuenta → Quién atiende ----------
function servidorCuenta({ rol = 'dueno', marcas = ['BMW', 'MINI'], listoWA = false } = {}) {
  const st = { pedidos: [], reglas: [], sec: 0, encendido: false, aprender: 'proponer', horas: 4, listoWA };
  const equipo = [{ id: 1, nombre: 'Dueña', rol: 'dueno' }, { id: 2, nombre: 'Ana', rol: 'admin' }];
  const ver = () => { const conNum = st.reglas.some((r) => r.whatsapp);
    const falta = [...(conNum ? [] : ['Poner el WhatsApp de al menos una persona responsable.']), ...(st.listoWA ? [] : ['Que Meta apruebe los dos mensajes (lo tramita Creative Whisper).'])];
    return { marcas, tipos: TIPOS, reglas: st.reglas.map((r) => ({ ...r, whatsapp: r.whatsapp ? 'termina en ' + r.whatsapp.slice(-2) : null })), equipo,
      whatsapp: { activo: st.encendido && !falta.length, encendido: st.encendido, conectado: true, plantillas: st.listoWA ? 'aprobadas' : 'sin_enviar', falta, puede_encender: !falta.length },
      aprender: st.aprender, seguimiento_horas: st.horas, ultimos_30: { escalados: 5, respondidos: 3, aprendidos: 2 }, puedo: { editar: rol !== 'lector', whatsapp: rol === 'dueno' }, yo: { usuario_id: 1, nombre: 'Dueña' } }; };
  st.manejar = async (r) => {
    const b = r.request().postDataJSON() || {}; st.pedidos.push({ a: 'panel:' + b.accion, b });
    let j = {};
    if (b.accion === 'escalar_ver') j = ver();
    else if (b.accion === 'escalar_guardar') {
      const i = st.reglas.findIndex((x) => x.marca === (b.marca || '') && x.tipo === b.tipo);
      if (b.quitar) { if (i >= 0) st.reglas.splice(i, 1); j = { ok: true, quitada: true }; }
      else if (typeof b.whatsapp === 'string' && b.whatsapp && b.whatsapp.replace(/\D/g, '').length < 8) return r.fulfill({ status: 400, json: { error: 'Ese número de WhatsApp no parece válido. Escríbelo con el código del país, por ejemplo +593…' } });
      else { const nombre = b.usuario_id ? equipo.find((u) => u.id === b.usuario_id).nombre : b.nombre; const base = i >= 0 ? st.reglas[i] : { id: ++st.sec, marca: b.marca || '', tipo: b.tipo, whatsapp: null };
        const nueva = { ...base, usuario_id: b.usuario_id ?? null, nombre, ...(b.whatsapp !== undefined ? { whatsapp: b.whatsapp || null } : {}) }; if (i >= 0) st.reglas[i] = nueva; else st.reglas.push(nueva); j = { ok: true, id: nueva.id, nombre }; }
    } else if (b.accion === 'escalar_ajustes') { if (typeof b.whatsapp === 'boolean') st.encendido = b.whatsapp; if (b.aprender) st.aprender = b.aprender; if (b.seguimiento_horas) st.horas = b.seguimiento_horas; j = { ok: true }; }
    else if (b.accion === 'avisos') j = { avisos: [], no_leidos: 0, yo: {}, push: { disponible: false } };
    await r.fulfill({ json: j });
  };
  st.rol = rol;
  return st;
}
async function cuenta(page, st, { hash = '#escalar' } = {}) {
  page.on('dialog', (d) => { throw new Error('ventana del navegador: ' + d.message()); });
  await page.route('**/functions/v1/agente-*', (r) => r.fulfill({ json: {} }));
  await page.route('**/functions/v1/mercado-cliente', (r) => r.fulfill({ json: {} }));
  await page.addInitScript(() => { sessionStorage.setItem('cw-cuenta-token', 'a'.repeat(32)); });
  await page.route('**/functions/v1/cuenta-cliente', async (r) => { const b = r.request().postDataJSON() || {}; st.pedidos.push({ a: 'cuenta:' + b.accion, b });
    await r.fulfill({ json: b.accion === 'inicio' ? { cuenta: { nombre: 'Autos Prueba', etapa: 'activa', slug: 'autos' }, usuario: { nombre: 'Prueba', rol: st.rol }, plan: { nombre: 'Empresas' }, conexiones: [], panel: { token: 'b'.repeat(32) }, consumo: {}, resumen: {} }
      : b.accion === 'panel_token' ? { token: 'b'.repeat(32) } : b.accion === 'conexiones' ? { conexiones: [] } : {} }); });
  await page.route('**/functions/v1/panel-cliente', st.manejar);
  await page.goto(`/cuenta/?lang=es${hash}`);
  await page.waitForSelector('#qaCab');
}
// (MC1 · 10-dic) «Quién atiende» vive dentro de Conexiones y tiene diseño nuevo: una tarjeta por tipo de caso → la persona → por
// dónde le llega; se toca la tarjeta y se edita en una hoja; el menú «Marca» muestra lo de cada marca. Las reglas son las mismas.
const tarjeta = (page, tipo) => page.locator(`#qaCab [data-qa-tipo="${tipo}"]`);
const hoja = (page) => page.locator('#qaHoja');
async function editar(page, tipo, quien, { nombre, numero, quitarNum } = {}) {
  await tarjeta(page, tipo).click();
  await expect(hoja(page)).toBeVisible();
  await hoja(page).locator('.qa2-op', { hasText: quien }).click();
  if (nombre != null) await hoja(page).locator('#qaNombre').fill(nombre);
  if (quitarNum) await hoja(page).locator('[data-qa-quitar-num]').click();
  if (numero != null) await hoja(page).locator('#qaNumero').fill(numero);
  await hoja(page).locator('#qaGuardar').click();
}

test('Quién atiende · dentro de Conexiones: una tarjeta por tipo de caso, se edita al tocarla y cada marca hereda', async ({ page }) => {
  const st = servidorCuenta(); await cuenta(page, st);
  await expect(page.locator('#tabs button.on')).toHaveText(/^Conexiones/);
  await expect(page.locator('#subCon button.on')).toHaveText('Quién atiende');
  await expect(page.locator('#tabs button[data-v="escalar"]')).toHaveCount(0);   // ya no es una pestaña suelta
  await expect(page.locator('#qaCab [data-qa-tipo]')).toHaveCount(3);
  await expect(tarjeta(page, 'queja_grave').locator('.qa2-caso b')).toHaveText('Queja grave');
  await expect(tarjeta(page, 'queja_grave')).toHaveAttribute('data-qa-estado', 'nadie');
  await expect(tarjeta(page, 'queja_grave')).toContainText('Nadie todavía');
  // La hoja: el equipo, «Otra persona» y nada más (sin regla todavía no hay «Nadie»).
  await tarjeta(page, 'queja_grave').click();
  await expect(hoja(page).locator('.qa2-op')).toHaveCount(3);
  for (const [i, t] of ['Dueña (yo)', 'Ana', 'Otra persona'].entries()) await expect(hoja(page).locator('.qa2-op').nth(i)).toContainText(t);
  await hoja(page).locator('[data-qa-cerrar]').first().click();
  await expect(hoja(page)).toBeHidden();
  expect(st.pedidos.some((x) => x.a === 'panel:escalar_guardar')).toBe(false);   // cerrar no guarda
  await editar(page, 'queja_grave', 'Ana');
  await expect.poll(() => st.pedidos.filter((x) => x.a === 'panel:escalar_guardar').length).toBe(1);
  expect(st.pedidos.find((x) => x.a === 'panel:escalar_guardar').b).toMatchObject({ marca: '', tipo: 'queja_grave', usuario_id: 2 });
  await expect(tarjeta(page, 'queja_grave')).toContainText('Ana');
  await expect(tarjeta(page, 'queja_grave').locator('.qa2-ch')).toContainText('Campana');
  // Por marca: BMW no tiene a nadie propio y muestra lo que hereda de todas las marcas.
  await page.locator('#qaMarca').selectOption('BMW');
  await expect(tarjeta(page, 'queja_grave')).toHaveAttribute('data-qa-estado', 'hereda');
  await expect(tarjeta(page, 'queja_grave')).toContainText('Ana');
  await expect(tarjeta(page, 'queja_grave')).toContainText('Como todas las marcas');
  await editar(page, 'queja_grave', 'Dueña');
  await expect(tarjeta(page, 'queja_grave')).toHaveAttribute('data-qa-estado', 'propio');
  await expect(page.locator('#qaMarca option[value="BMW"]')).toHaveText('BMW •');
  // Quitar: vuelve a heredar.
  await editar(page, 'queja_grave', 'Como todas las marcas');
  expect(st.pedidos.filter((x) => x.a === 'panel:escalar_guardar').at(-1).b).toMatchObject({ marca: 'BMW', quitar: true });
  await expect(tarjeta(page, 'queja_grave')).toHaveAttribute('data-qa-estado', 'hereda');
  if (process.env.CAPTURAS) await page.screenshot({ path: `${process.env.CAPTURAS}/quien-atiende-${page.viewportSize().width}.png`, fullPage: true });
});

test('Quién atiende · alguien de fuera del equipo y su WhatsApp (el número nunca vuelve entero)', async ({ page }) => {
  const st = servidorCuenta(); await cuenta(page, st);
  await editar(page, 'pregunta', 'Otra persona', { nombre: 'Recepción <img src=x onerror=alert(1)>' });
  await expect(tarjeta(page, 'pregunta')).toContainText('Recepción <img src=x onerror=alert(1)>');
  await expect(page.locator('section[data-v="escalar"] img')).toHaveCount(0);   // el nombre es texto, no HTML
  // Un número mal escrito se avisa en la misma hoja, sin ventanas del navegador.
  await editar(page, 'pregunta', 'Otra persona', { numero: '12' });
  await expect(hoja(page).locator('#qaHojaMsg')).toContainText('no parece válido');
  await hoja(page).locator('#qaNumero').fill(NUM);
  await hoja(page).locator('#qaGuardar').click();
  await expect(hoja(page)).toBeHidden();
  await expect(tarjeta(page, 'pregunta').locator('.qa2-ch')).toContainText('WhatsApp ··33');
  await expect(page.locator('section[data-v="escalar"]')).not.toContainText('991112233');
  await editar(page, 'pregunta', 'Otra persona', { quitarNum: true });
  expect(st.pedidos.filter((x) => x.a === 'panel:escalar_guardar').at(-1).b).toMatchObject({ whatsapp: '' });
  await expect(tarjeta(page, 'pregunta').locator('.qa2-ch')).toHaveCount(0);   // de fuera del equipo y sin número: no le llega por ningún lado
});

test('Quién atiende · el WhatsApp al responsable nace apagado, dice qué falta y solo se enciende cuando todo está', async ({ page }) => {
  const st = servidorCuenta(); await cuenta(page, st);
  const sw = page.locator('#qaSw');
  await expect(sw).toHaveAttribute('aria-checked', 'false');
  await expect(sw).toBeDisabled();
  await expect(page.locator('.qa2-estado')).toHaveText('Apagado');
  await expect(page.locator('#qaFalta li.ok')).toHaveCount(1);   // solo «WhatsApp de la cuenta»
  await expect(page.locator('#qaFalta li')).toHaveCount(3);
  expect(st.pedidos.some((x) => x.a === 'panel:escalar_ajustes')).toBe(false);
  // Con todo listo (plantillas aprobadas y un número), la dueña lo enciende con un toque.
  st.listoWA = true; st.reglas.push({ id: 9, marca: '', tipo: 'queja', usuario_id: 2, nombre: 'Ana', whatsapp: '+593991112233' });
  await page.reload(); await page.waitForSelector('#qaCab');
  await expect(page.locator('#qaFalta li.ok')).toHaveCount(3);
  await expect(page.locator('#qaSw')).toBeEnabled();
  await page.locator('#qaSw').click();
  await expect(page.locator('#qaSw')).toHaveAttribute('aria-checked', 'true');
  await expect(page.locator('.qa2-estado')).toHaveText('Encendido');
  expect(st.pedidos.find((x) => x.a === 'panel:escalar_ajustes').b).toMatchObject({ whatsapp: true });
  await page.locator('#qaAprender').selectOption('solo');
  await expect.poll(() => st.aprender).toBe('solo');
});

test('Quién atiende · con acceso de lectura se ve, pero no se cambia', async ({ page }) => {
  const st = servidorCuenta({ rol: 'lector', marcas: ['bataka'] }); await cuenta(page, st);
  await expect(page.locator('#qaCab .qa2-lector')).toContainText('Solo lectura');
  await expect(page.locator('#qaMarca')).toHaveCount(0);   // una sola marca: sin menú de marca
  await expect(page.locator('#qaCab button[data-qa-tipo]')).toHaveCount(0);   // las tarjetas no se tocan
  await expect(page.locator('#qaCab div[data-qa-tipo]')).toHaveCount(3);
  await expect(page.locator('#qaAprender')).toBeDisabled();
  await expect(page.locator('#qaSw')).toBeDisabled();
});

// ---------- El caso, en el panel ----------
const T = 'b'.repeat(32), H = 3600e3;
function datosCasos() {
  const d = datosDemo();
  d.casos = [
    { ...d.casos[0], id: 31, codigo: 'CS-0412-001', marca: 'BMW', prioridad: 'alta', estado: 'en_proceso', en_proceso_en: new Date(Date.now() - H).toISOString(), resumen: 'El repuesto llegó tarde', atiende: { nombre: 'Ana', usuario_id: 2, como: 'regla', desde: new Date(Date.now() - 2 * H).toISOString() } },
    { ...d.casos[0], id: 32, codigo: 'CS-0412-002', marca: null, resumen: 'Pregunta por el seguro', tipo: 'traspaso', estado: 'abierto', atiende: null },
  ];
  d.cuenta = { ...CUENTA, nombre: 'Autos Prueba', marcas: ['BMW', 'MINI'], yo: 'u:1' };
  return d;
}
async function panel(page, esc0 = {}) {
  const st = { esc: { 31: { estado: 'abierto', nombre: 'Ana', tipo: 'queja_grave', marca: 'BMW', respuesta: null, leccion: null, leccion_id: null, whatsapp: [{ tipo: 'aviso', estado: 'apagado', motivo: 'La cuenta no ha encendido los avisos por WhatsApp' }], ...esc0 } } };
  const s = servidorEscucha({ datos: datosCasos(), yo: { rol: 'dueno', nombre: 'Dueña', puede_editar: true, puede_aprobar: true },
    manejar: async (a, b) => {
      if (a === 'conversacion') return { mensajes: [{ t: new Date(Date.now() - 3 * H).toISOString(), dir: 'entrante', c: 'whatsapp', x: 'El repuesto llegó tarde' }], escalamiento: st.esc[b.id] || null };
      if (a === 'caso_atender') { st.esc[b.caso] = { estado: 'abierto', nombre: 'Dueña', tipo: 'pregunta', whatsapp: [] }; return { ok: true, atiende: { nombre: 'Dueña', usuario_id: 1, como: 'manual', desde: new Date().toISOString() } }; }
      if (a === 'escalar_responder') { st.esc[b.caso] = { ...(st.esc[b.caso] || {}), estado: 'respondido', respuesta: b.texto, respuesta_via: 'panel', respuesta_de: 'Dueña', atendido: b.atendido !== false, respondido_en: new Date().toISOString(), leccion: b.atendido === false ? null : { cuando: 'un repuesto llega tarde', respuesta: 'Pide disculpas y ofrece el envío sin costo.' } }; return { ok: true, atendido: b.atendido !== false, leccion: st.esc[b.caso].leccion, aprendida: false }; }
      if (a === 'escalar_leccion') { if (b.descartar) { st.esc[b.caso].leccion = null; return { ok: true, descartada: true }; } if (/\[confirmar/i.test(b.respuesta || '')) return { status: 400, json: { error: 'Todavía hay un dato «[confirmar…]». Complétalo antes de enseñárselo.' } }; st.esc[b.caso].leccion_id = 7; return { ok: true, id: 7 }; }
      return undefined;
    } });
  page.on('dialog', (d) => { throw new Error('ventana del navegador: ' + d.message()); });
  await page.route('**/functions/v1/**', s.responder);
  await page.goto(`/escucha/#t=${T}`);
  await page.waitForSelector('#vPanel:not(.oculto)');
  await page.locator('#tabs [data-tab="casos"]').click();
  if ((page.viewportSize()?.width || 0) < 760) await page.locator('#colsel [data-c="en_proceso"]').click().catch(() => {});
  return { s, st };
}

test('Caso · se ve quién lo atiende, el WhatsApp apagado, y «¿Cómo se resolvió?» termina en una lección que se enseña', async ({ page }) => {
  const { s } = await panel(page);
  await expect(page.locator('[data-caso="31"] .tag.atiende')).toContainText('Ana');
  await page.locator('[data-caso="31"] .r').click();
  await expect(page.locator('#escQuien')).toHaveText('Ana');
  await expect(page.locator('#escBox .esc-q small')).toContainText('Le toca por «Queja grave» de BMW');
  await expect(page.locator('#escBox .esc-wa')).toContainText('Aviso por WhatsApp apagado');
  await page.locator('#escComo').fill('La llamamos y le mandamos el repuesto sin costo de envío.');
  // El panel se vuelve a pintar cada 5 s: lo que se está escribiendo no se pierde.
  await page.waitForTimeout(5600);
  await expect(page.locator('#escComo')).toHaveValue('La llamamos y le mandamos el repuesto sin costo de envío.');
  await page.locator('form[data-esc-como] button[type=submit]').first().click();
  await expect(page.locator('#escBox .esc-r p')).toHaveText('La llamamos y le mandamos el repuesto sin costo de envío.');
  expect(s.pedidos.find((x) => x.accion === 'escalar_responder')).toMatchObject({ caso: 31, atendido: true });
  const lec = page.locator('form[data-esc-lec]');
  await expect(lec.locator('[name=cuando]')).toHaveValue('un repuesto llega tarde');
  await lec.locator('[name=respuesta]').fill('Pide disculpas. [confirmar: si el envío es gratis]');
  await lec.locator('button[type=submit]').click();
  await expect(lec.locator('.esc-msg')).toContainText('[confirmar');
  await lec.locator('[name=respuesta]').fill('Pide disculpas y ofrece el envío sin costo del repuesto.');
  await lec.locator('button[type=submit]').click();
  await expect(page.locator('#escBox .esc-ok')).toContainText('ya lo aprendió');
  await expect(page.locator('#escBox .esc-ok')).toContainText('ofrece el envío sin costo del repuesto');
  expect(s.pedidos.filter((x) => x.accion === 'escalar_leccion').at(-1)).toMatchObject({ caso: 31, cuando: 'un repuesto llega tarde' });
  if (process.env.CAPTURAS) await page.screenshot({ path: `${process.env.CAPTURAS}/caso-leccion-${page.viewportSize().width}.png` });
});

test('Caso · lo que respondió el responsable por WhatsApp se ve escapado, con su lección propuesta', async ({ page }) => {
  await panel(page, { estado: 'respondido', respuesta: 'Ya la llamé <script>alert(1)</script> y quedó conforme', respuesta_via: 'whatsapp', respuesta_de: 'Ana', atendido: true, respondido_en: new Date(Date.now() - 600e3).toISOString(),
    leccion: { cuando: 'se demora un repuesto', respuesta: 'Avisa el plazo real <b>hoy</b>.' }, whatsapp: [{ tipo: 'aviso', estado: 'enviado', enviado_en: new Date(Date.now() - 5 * H).toISOString() }, { tipo: 'seguimiento', estado: 'enviado', enviado_en: new Date(Date.now() - H).toISOString() }] });
  await page.locator('[data-caso="31"] .r').click();
  await expect(page.locator('#escBox .esc-r small')).toContainText('Ana contó por WhatsApp');
  await expect(page.locator('#escBox .esc-r p')).toHaveText('Ya la llamé <script>alert(1)</script> y quedó conforme');
  await expect(page.locator('#escBox script, #escBox .esc-lec b b')).toHaveCount(0);
  await expect(page.locator('#escBox .esc-wa')).toHaveCount(2);
  await expect(page.locator('#escBox .esc-wa').nth(1)).toContainText('«¿Ya la atendiste?» por WhatsApp enviado');
  await expect(page.locator('form[data-esc-lec] [name=respuesta]')).toHaveValue('Avisa el plazo real <b>hoy</b>.');
  await page.locator('[data-esc="no-leccion"]').click();
  await expect(page.locator('form[data-esc-lec]')).toHaveCount(0);
});

test('Caso · si nadie lo atiende, «Yo lo atiendo» lo deja marcado y se puede ir a elegir quién atiende siempre', async ({ page }) => {
  const { s } = await panel(page);
  await page.locator('#tabs button[data-tab="atender"]').click();   // 8-dic: lo que pasa el asistente a una persona vive en «Para atender»
  await expect(page.locator('[data-caso="32"] .tag.atiende')).toHaveCount(0);
  await page.locator('[data-caso="32"] .r').click();
  await expect(page.locator('#escQuien')).toHaveText('Nadie lo atiende todavía');
  await expect(page.locator('#escBox [data-esc="config"]')).toBeVisible();
  // (MC1 · 10-dic) Con el panel solo, «Elegir quién atiende» abre aquí mismo el «Quién atiende» de Mi cuenta (el módulo compartido).
  await page.locator('#escBox [data-esc="config"]').click();
  await expect(page.locator('#qaVentana #qaCab')).toBeVisible();
  await page.locator('#qaVentana [data-qa-vcerrar]').click();
  await expect(page.locator('#qaVentana')).toBeHidden();
  await page.locator('#escBox [data-esc="tomar"]').click();
  await expect(page.locator('#escQuien')).toHaveText('Dueña');
  expect(s.pedidos.find((x) => x.accion === 'caso_atender')).toMatchObject({ caso: 32 });
  await page.locator('#cerrarLat').click();
  await expect(page.locator('[data-caso="32"] .tag.atiende')).toContainText('Dueña');
});

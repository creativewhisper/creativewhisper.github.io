// N6 · 8-dic-2026 · Demo en vivo por QR (Álvarez Barba): la página pública /demo/ab/ (sin instalar nada) y el avance en vivo
// en el panel de escucha. El servidor se simula: no se llama a nadie, no se crea nada.
import { test, expect } from '@playwright/test';
import { servidor as servidorEscucha, datosDemo, CUENTA } from './sentimiento-datos.mjs';

const T = 'c'.repeat(32);
const ROLES = [
  { id: 'ventas_bmw', nombre: 'Asesor de ventas BMW', icono: '🚗' }, { id: 'ventas_mini', nombre: 'Asesor de ventas MINI', icono: '🚙' },
  { id: 'motorrad', nombre: 'Asesor BMW Motorrad', icono: '🏍️' }, { id: 'taller', nombre: 'Taller', icono: '🔧' }, { id: 'posventa', nombre: 'Posventa', icono: '🛠️' },
  { id: 'repuestos', nombre: 'Repuestos y Marketplace', icono: '⚙️' }, { id: 'dior', nombre: 'Boutique DIOR', icono: '💄' }, { id: 'administracion', nombre: 'Administración', icono: '🗂️' },
];
const ahora = () => new Date().toISOString();
const casoMedia = { codigo: 'AB-0812-951', prioridad: 'media', resumen: 'El cliente pregunta si ya está listo el cambio de pastillas de su X3', zona: 'Taller Cumbayá', canal: 'whatsapp', creado: ahora(), tipo: 'queja', marca: 'BMW' };
const casoAlta = { ...casoMedia, codigo: 'AB-0812-901', prioridad: 'alta', resumen: 'El cliente espera en el showroom BMW de Cumbayá', zona: 'Showroom Cumbayá' };

// demo-vivo simulado: la tarea pasa por llamando → aceptada → hecha según lo que toca o escribe la persona.
function demoVivo({ vigente = true, llamado = true, caso = casoMedia } = {}) {
  const st = { pedidos: [], tarea: null, vigente };
  st.nueva = (extra = {}) => { st.tarea = { id: 41, area: 'taller', instruccion: `${caso.resumen}. Lugar: ${caso.zona}`, estado: 'llamando', responsable: null, eta_min: null, nota: null, mia: false, llamado,
    creado: ahora(), actualizado: ahora(), seguimiento: null, pasos: [{ en: ahora(), tipo: 'aprobado', txt: 'Aprobado por la gerencia' }, { en: ahora(), tipo: 'llamada', txt: 'Concierge le escribió a Ana · Taller' }], caso, ...extra }; };
  const mover = (estado, minutos, nota) => {
    const t = st.tarea, en = ahora();
    if (estado === 'aceptada') Object.assign(t, { estado: 'aceptada', mia: true, responsable: 'Ana · Taller', eta_min: minutos ?? null, actualizado: en, pasos: [...t.pasos, { en, tipo: 'aceptada', txt: `Ana · Taller aceptó${minutos ? ` · llega en ~${minutos} min` : ''}` }] });
    if (estado === 'hecha') Object.assign(t, { estado: 'hecha', actualizado: en, pasos: [...t.pasos, { en, tipo: 'hecha', txt: `Resuelto por Ana · Taller · ${nota || 'Resuelto'}` }] });
    if (estado === 'rechazada') Object.assign(t, { estado: 'rechazada', actualizado: en, pasos: [...t.pasos, { en, tipo: 'rechazada', txt: 'Ana · Taller no puede atenderla' }] });
  };
  st.manejar = async (r) => {
    const b = r.request().postDataJSON() || {}; st.pedidos.push(b);
    if (!st.vigente && b.accion !== 'estado') return r.fulfill({ status: 410, json: { error: 'La demostración en vivo ya terminó.', terminada: true } });
    if (b.accion === 'estado') return r.fulfill({ json: { vigente: st.vigente, hasta: '2026-12-11T04:59:00.000Z', asistente: 'Concierge', nombre: 'Álvarez Barba', roles: ROLES } });
    if (b.accion === 'entrar') return r.fulfill({ json: { ok: true, sesion: 'x.y.z.w', id: '11111111-2222-3333-4444-555555555555', rol: { ...ROLES.find((x) => x.id === b.rol), area: 'taller' }, nombre: b.nombre, asistente: 'Concierge', hasta: '2026-12-11T04:59:00.000Z' } });
    if (b.accion === 'latido') return r.fulfill({ json: { ok: true, ahora: Date.now(), asistente: 'Concierge', tareas: st.tarea ? [st.tarea] : [] } });
    if (b.accion === 'tarea') { mover(b.estado, b.minutos, b.nota); return r.fulfill({ json: { ok: true, pasada: false } }); }
    if (b.accion === 'chat') {
      // Como el Concierge: entiende «voy en N minutos» y «ya terminé…» (el de verdad usa el modelo del Concierge con herramientas).
      const m = /voy en (\d+)/i.exec(b.texto || '');
      if (m) { mover('aceptada', Number(m[1])); return r.fulfill({ json: { ok: true, respuesta: `Anotado, llega en ${m[1]} minutos. Avíseme cuando termine.`, acciones: [{ tarea: 41, estado: 'aceptada', minutos: Number(m[1]) }] } }); }
      if (/termin/i.test(b.texto || '')) { mover('hecha', null, b.texto); return r.fulfill({ json: { ok: true, respuesta: '¡Gracias! Quedó resuelto y la gerencia ya lo ve.', acciones: [{ tarea: 41, estado: 'hecha' }] } }); }
      return r.fulfill({ json: { ok: true, respuesta: 'Es en el Taller Cumbayá.', acciones: [] } });
    }
    if (b.accion === 'salir') return r.fulfill({ json: { ok: true } });
    return r.fulfill({ status: 400, json: { error: 'Acción desconocida' } });
  };
  return st;
}
async function abrirDemo(page, st) {
  page.on('dialog', (d) => { throw new Error('ventana del navegador: ' + d.message()); });
  await page.route('**/functions/v1/demo-vivo', st.manejar);
  await page.goto('/demo/ab/');
}
async function entrar(page, rol = 'Taller', nombre = 'Ana') {
  await expect(page.locator('#vEntrada')).toBeVisible();
  await expect(page.locator('#btnEntrar')).toBeDisabled();
  await page.locator('.rol', { hasText: rol }).click();
  await page.locator('#nombre').fill(nombre);
  await page.locator('#btnEntrar').click();
  await expect(page.locator('#vChat')).toBeVisible();
}
const bot = (page) => page.locator('#msgs .m.bot');

test('Demo en vivo · elige su área y su nombre, sin instalar nada, y queda en el chat con el Concierge', async ({ page }) => {
  const st = demoVivo(); await abrirDemo(page, st);
  await expect(page).toHaveTitle(/Concierge en vivo/);
  await expect(page.locator('meta[name=robots]')).toHaveAttribute('content', /noindex/);
  await expect(page.locator('link[rel=manifest]')).toHaveCount(0);                       // no se instala: no hay «Agregar a inicio»
  await expect(page.locator('.rol')).toHaveCount(8);                                     // las 6 áreas, con ventas BMW y MINI y taller y posventa aparte
  await entrar(page);
  expect(st.pedidos.find((p) => p.accion === 'entrar')).toMatchObject({ rol: 'taller', nombre: 'Ana' });
  await expect(page.locator('#cabNom')).toHaveText('Concierge');
  await expect(page.locator('#cabEst')).toHaveText('en línea');
  await expect(bot(page).first()).toContainText('Hola Ana');
  await expect(page.locator('#txt')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBeTruthy();
  // Al volver a abrir, sigue en el chat con sus mensajes (sin volver a elegir).
  await page.reload();
  await expect(page.locator('#vChat')).toBeVisible();
  await expect(bot(page).first()).toContainText('Hola Ana');
});

test('Demo en vivo · un caso normal le llega escrito; responde con sus palabras y cierra con nota', async ({ page }) => {
  const st = demoVivo(); await abrirDemo(page, st); await entrar(page);
  st.nueva();
  await expect(bot(page).last()).toContainText('te escribo por el caso AB-0812-951', { timeout: 6000 });
  await expect(bot(page).last().locator('.caso')).toContainText('Taller Cumbayá');
  await expect(page.locator('#ll')).toBeHidden();                                        // lo normal no llama
  await expect(page.locator('#rapidas button')).toHaveText(['Voy en 5 min', 'Voy en 10 min', 'Voy en 30 min', 'No puedo']);
  await page.locator('#txt').fill('voy en 10 minutos');
  await page.locator('#btnEnviar').click();
  await expect(page.locator('#msgs .m.yo').last()).toHaveText(/voy en 10 minutos/);
  await expect(bot(page).last()).toContainText('llega en 10 minutos');
  expect(st.pedidos.find((p) => p.accion === 'chat')).toMatchObject({ texto: 'voy en 10 minutos' });
  await expect(page.locator('#rapidas button')).toHaveText(['Listo, ya terminé', 'Sigo en eso'], { timeout: 6000 });
  await page.locator('#txt').fill('ya terminé, le cambié las pastillas');
  await page.locator('#txt').press('Enter').catch(() => {});
  if (await page.locator('#txt').inputValue()) await page.locator('#btnEnviar').click();
  await expect(bot(page).last()).toContainText('la gerencia ya lo ve');
  await expect.poll(() => st.tarea.estado).toBe('hecha');
  await expect(page.locator('#rapidas button')).toHaveCount(0, { timeout: 6000 });
});

test('Demo en vivo · un caso urgente le llama y queda escrito en el chat; «Voy en 10 min» llega a la gerencia', async ({ page }) => {
  const st = demoVivo({ caso: casoAlta }); await abrirDemo(page, st); await entrar(page);
  st.nueva();
  await expect(page.locator('#ll')).toBeVisible({ timeout: 6000 });
  await expect(page.locator('#llMotivo')).toContainText('urgente');
  await page.locator('#llNo').click();
  await expect(page.locator('#ll')).toBeHidden();
  await expect(bot(page).last()).toContainText('caso urgente');
  await expect(page.locator('#msgs .sis').last()).toContainText('Llamada rechazada');
  await page.locator('#rapidas [data-r="voy"][data-m="10"]').click();
  await expect.poll(() => st.pedidos.find((p) => p.accion === 'tarea' && p.estado === 'aceptada')).toMatchObject({ id: 41, minutos: 10 });
  await expect(bot(page).last()).toContainText('vas en 10 minutos');
});

test('Demo en vivo · si el Concierge le escribió a otra persona (otra marca), no le llega', async ({ page }) => {
  const st = demoVivo({ llamado: false }); await abrirDemo(page, st); await entrar(page);
  st.nueva();
  await page.waitForTimeout(3500);
  await expect(page.locator('#msgs')).not.toContainText('AB-0812-951');
  await expect(page.locator('#rapidas button')).toHaveCount(0);
});

test('Demo en vivo · después del 10-dic dice que terminó', async ({ page }) => {
  const st = demoVivo({ vigente: false }); await abrirDemo(page, st);
  await expect(page.locator('#vFin')).toBeVisible();
  await expect(page.locator('#vFin')).toContainText('La demostración en vivo terminó');
});

// ---------- QR1 · 11-dic: la demo tutea («no usamos usted», Matías) ----------
// Formas de usted que la página no debe mostrar: ni en los textos fijos, ni en lo que escribe el Concierge desde la página, ni en
// los avisos del servidor que la página conoce (esos se pasan a tú en el navegador mientras el servidor los siga mandando de usted).
const USTED = /\b(usted|ustedes|escoja|converse|toque|escriba|escríbame|respóndame|avíseme|responda|inténtelo|revise|vuelva|elija|use|espere|siga|cuente|escríbanos|necesita|quiere|termine|vaya|escuchó|su (área|nombre|caso|equipo|mensaje|respuesta|internet|negocio|sesión)|le (está|estoy) llamando|le (escribo|llamo|llama|escribe|pide)|lo puede|no tiene casos)\b/i;
// Todo el texto de la página, también lo que está oculto (llamada, avisos), sin el código; más placeholders y aria-label.
const textoTodo = (page) => page.evaluate(() => {
  const c = document.body.cloneNode(true); c.querySelectorAll('script, style').forEach((x) => x.remove());
  const attrs = [...document.querySelectorAll('[placeholder], [aria-label]')].map((e) => `${e.getAttribute('placeholder') || ''} ${e.getAttribute('aria-label') || ''}`);
  return `${c.textContent} ${attrs.join(' ')}`.replace(/\s+/g, ' ');
});
const sinUsted = async (page, donde) => { const t = await textoTodo(page); expect(t.match(USTED)?.[0] ?? null, `${donde}: ${t.slice(0, 160)}`).toBeNull(); };

test('Demo en vivo · tutea: entrada, chat, casos y llamada sin «usted»', async ({ page }) => {
  const st = demoVivo({ caso: casoAlta }); await abrirDemo(page, st);
  await expect(page.locator('#tEntrada')).toHaveText('Escoge tu área y conversa con el Concierge');
  await expect(page.locator('#vEntrada')).toContainText('¿Cuál es tu área?');
  await expect(page.locator('#vEntrada')).toContainText('Tú le respondes con tus palabras');
  await expect(page.locator('#nombre')).toHaveAttribute('placeholder', 'Tu nombre');
  await expect(page.locator('#avSon')).toContainText('Toca para activar el sonido');
  await expect(page.locator('#txt')).toHaveAttribute('placeholder', 'Escribe un mensaje');
  await sinUsted(page, 'entrada');
  await entrar(page);
  await expect(page.locator('#msgs .sis').nth(1)).toContainText('Entraste como Taller');
  await expect(bot(page).nth(1)).toContainText('te escribo por aquí; si es urgente, te llamo. Respóndeme con tus palabras');
  await page.locator('#btnLlamar').click();
  await expect(page.locator('#toast')).toHaveText('No tienes casos abiertos. Concierge te escribe aquí cuando haya uno.');
  await sinUsted(page, 'chat');
  // Caso urgente: le suena la llamada de tú y queda escrito de tú.
  st.nueva();
  await expect(page.locator('#ll')).toBeVisible({ timeout: 6000 });
  await expect(page.locator('#llEst')).toHaveText('te está llamando…');
  await sinUsted(page, 'llamada');
  await page.locator('#llNo').click();
  await expect(bot(page).last()).toContainText('Ana, te estoy llamando por un caso urgente de tu área. Aquí te lo dejo por escrito:');
  await page.locator('#rapidas [data-r="voy"][data-m="5"]').click();
  await expect(bot(page).last()).toContainText('Anotado: vas en 5 minutos al caso AB-0812-901. Cuando termines, escríbeme qué hiciste.');
  await expect(page.locator('#rapidas button')).toHaveText(['Listo, ya terminé', 'Sigo en eso'], { timeout: 6000 });
  await page.locator('#rapidas [data-r="sigo"]').click();
  await expect(bot(page).last()).toContainText('Te vuelvo a preguntar en un rato; cuando termines, avísame por aquí.');
  await sinUsted(page, 'después de responder');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBeTruthy();
});

test('Demo en vivo · tutea: un caso normal y los avisos del servidor (todavía de usted) llegan de tú', async ({ page }) => {
  const st = demoVivo(); const manejar = st.manejar;
  let falla = { entrar: 'Escriba su nombre.', chat: 'Vamos muy rápido. Espere un momento o use los botones.' };
  st.manejar = async (r) => {
    const b = r.request().postDataJSON() || {};
    if (falla[b.accion]) { const error = falla[b.accion]; delete falla[b.accion]; st.pedidos.push(b); return r.fulfill({ status: 400, json: { error } }); }
    return manejar(r);
  };
  await abrirDemo(page, st);
  await page.locator('.rol', { hasText: 'Taller' }).click();
  await page.locator('#nombre').fill('Ana');
  await page.locator('#btnEntrar').click();
  await expect(page.locator('#errEntrar')).toHaveText('Escribe tu nombre.');
  await page.locator('#btnEntrar').click();
  await expect(page.locator('#vChat')).toBeVisible();
  st.nueva();
  await expect(bot(page).last()).toContainText('Hola Ana, te escribo por el caso AB-0812-951', { timeout: 6000 });
  await expect(bot(page).last()).toContainText('¿Lo puedes atender?');
  await page.locator('#txt').fill('dónde es');
  await page.locator('#btnEnviar').click();
  await expect(bot(page).last()).toHaveText(/Vamos muy rápido\. Espera un momento o usa los botones\./);
  await sinUsted(page, 'chat con avisos del servidor');
  // Fin de la demostración, también de tú.
  st.vigente = false; await page.evaluate(() => localStorage.clear()); await page.reload();
  await expect(page.locator('#vFin')).toContainText('Si quieres ver el Concierge en tu negocio, escríbenos.');
  await sinUsted(page, 'fin');
});

// ---------- Panel de escucha: el avance en vivo ----------
test('Panel · el caso aprobado muestra su avance en vivo y avisa cuando aceptan; en cuenta demo, quiénes están en la demo', async ({ page }) => {
  const datos = datosDemo(); datos.cuenta = { ...CUENTA, modo_demo: true };
  const s = servidorEscucha({ datos });
  const t = { id: 7, caso_id: 31, area: 'operaciones', estado: 'llamando', eta_min: null, creado: ahora(), actualizado: ahora(), caso: { codigo: 'CS-0412-001' },
    pasos: [{ en: ahora(), tipo: 'aprobado', txt: 'Aprobado por la gerencia' }, { en: ahora(), tipo: 'llamada', txt: 'Taka llamó a Ana · Operaciones de Operaciones' }] };
  const enVivo = [{ nombre: 'Ana · Operaciones', area: 'operaciones', marca: null }, { nombre: 'Luis · Atención', area: 'atencion', marca: null }];
  page.on('dialog', (d) => { throw new Error('ventana del navegador: ' + d.message()); });
  await page.route('**/functions/v1/**', s.responder);
  await page.route('**/functions/v1/app-cliente', async (r) => {
    const b = r.request().postDataJSON() || {};
    await r.fulfill({ json: b.accion === 'tareas' ? { tareas: [t], en_vivo: enVivo } : { ok: true } });
  });
  await page.goto(`/escucha/#t=${T}`);
  await page.waitForSelector('#vPanel:not(.oculto)');
  await expect(page.locator('#vivoChip button')).toHaveText(/En vivo · 2 personas/);
  await page.locator('#vivoChip button').click();
  await expect(page.locator('#vivoChip .vivo-lista')).toContainText('Ana · Operaciones');
  await page.locator('#vivoChip button').click();
  await page.locator('#tabs [data-tab="casos"]').click();
  if ((page.viewportSize()?.width || 0) < 760) await page.locator('#colsel [data-c="abierto"]').click().catch(() => {});
  await page.locator('[data-caso="31"] .r').click();
  const caja = page.locator('#lateral #vivoAv');
  await expect(caja).toContainText('Avance en vivo');
  await expect(caja.locator('.vivo-est')).toHaveText('Llamando…');
  await expect(caja).toContainText('Taka llamó a Ana · Operaciones');
  // Ana acepta en su celular: el panel lo muestra solo (sin recargar) y avisa.
  Object.assign(t, { estado: 'aceptada', eta_min: 10, actualizado: ahora(), pasos: [...t.pasos, { en: ahora(), tipo: 'aceptada', txt: 'Ana · Operaciones aceptó · llega en ~10 min' }] });
  await expect(caja.locator('.vivo-est')).toHaveText('En camino · 10 min', { timeout: 8000 });
  await expect(page.locator('#toasts')).toContainText('Ana · Operaciones aceptó');
  // El panel se vuelve a pintar cada 5 s: la caja sigue ahí.
  await page.waitForTimeout(5600);
  await expect(caja).toContainText('aceptó · llega en ~10 min');
});

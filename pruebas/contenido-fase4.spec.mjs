// Revisión del 4-dic-2026 · Fase 4: contenido bonito, grande y con porqué. «Aprobar» de Studio y «Contenido» de Mi cuenta:
// tablero con piezas grandes (por día, tipo y estado), de dónde salió cada una (etiqueta y filtro), «Por qué se hizo» con los
// mensajes y la conversación o la publicación del Mercado, cómo se ve en cada red, el calendario para arrastrar con la mejor
// hora, 2 o 3 opciones con el costo antes, «Quedarme con esta» y reels con alcance. Respuestas del servidor simuladas: no se
// llama a la IA, a Instagram ni a ninguna cuenta real. Ninguna ventana del navegador (prompt, alert, confirm).
import { test, expect } from '@playwright/test';

const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
const IMG = 'https://ejemplo.test/';
const foto = async (page, nombre, info) => { if (process.env.CAPTURAS) await page.screenshot({ path: `${process.env.CAPTURAS}/${nombre}-${info.project.name}.png`, fullPage: true }); };
// Fechas desde mañana (hora de Quito), para que el calendario no las tome como pasadas.
const dia = (n) => { const d = new Date(Date.now() - 5 * 3600e3); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const en = (n, h) => new Date(`${dia(n)}T${h}:00-05:00`).toISOString();
const LARGO = 'Sí, hacemos envíos a domicilio en todo Quito de lunes a sábado, y llegan fríos. Escríbenos por WhatsApp con tu dirección y tu sabor favorito, y te lo llevamos hoy mismo. Pide antes de las 5 de la tarde para que llegue el mismo día.';
const posts = () => [
  { id: 801, lote: dia(1), formato: 'Post', red: 'Instagram', titulo: 'Sí hacemos envíos', origen: 'tanda', clase: 'post', estado: 'por_revisar', version: 1, programar_en: en(1, '13:00'), slides: [IMG + 'a.jpg'], texto: LARGO, hashtags: ['#Quito'],
    senal: { id: 'S1', tipo: 'pregunta', tema: 'envío y entrega', n: 2, personas: 2, canales: ['whatsapp'], mensaje_ids: [11, 12] }, por_que: '2 personas preguntaron sobre «envío y entrega».', codigo: 'lun-1' },
  { id: 802, lote: dia(1), formato: 'Post', red: 'Instagram', titulo: 'Festival de motor', origen: 'manual', clase: 'post', estado: 'por_revisar', version: 1, programar_en: en(2, '13:00'), slides: [IMG + 'b.jpg'], texto: 'Rumbo al festival.', hashtags: [],
    senal: { id: 'MERCADO', tipo: 'mercado', tema: 'Festival de motor', enlace: 'https://www.instagram.com/reel/AbC1/' }, mercado: true, por_que: 'Idea tomada de una publicación que funcionó en tu mercado.' },
  { id: 803, lote: dia(1), formato: 'Post', red: 'Instagram', titulo: 'Viernes de piña', origen: 'manual', clase: 'post', estado: 'por_revisar', version: 1, programar_en: en(3, '13:00'), slides: [IMG + 'c.jpg'], texto: 'Viernes de piña.', hashtags: [],
    senal: { id: 'PEDIDO', tipo: 'pedido' }, por_que: 'Lo pediste tú.', opcion: { grupo: 'o90', n: 1, de: 2 } },
  { id: 804, lote: dia(1), formato: 'Post', red: 'Instagram', titulo: 'Viernes de piña', origen: 'manual', clase: 'post', estado: 'por_revisar', version: 1, programar_en: en(3, '13:00'), slides: [IMG + 'd.jpg'], texto: 'Viernes de piña.', hashtags: [],
    senal: { id: 'PEDIDO', tipo: 'pedido' }, por_que: 'Lo pediste tú.', opcion: { grupo: 'o90', n: 2, de: 2 } },
  { id: 805, lote: dia(1), formato: 'Historia', red: 'Instagram', titulo: 'Buenos días', origen: 'tanda', clase: 'historia', estado: 'por_revisar', version: 1, programar_en: en(1, '09:00'), slides: [IMG + 'e.jpg'], texto: '', hashtags: [],
    senal: { id: 'BASE', tipo: 'base', tema: 'información de la empresa' }, por_que: 'Información de tu negocio.', codigo: 'S-lun-1' },
];
const HORAS = { base: 'resultados', medidas: 5, general: '19:00', dias: {}, texto: 'Lo que publicaste a las 19:00 llegó a 1,6× tu promedio (3 publicaciones, de 5 medidas).', aprendido: 'Lo que funcionó: formato Carrusel (1,5× tu promedio). Haz más de eso.' };
const POR_QUE = { 801: { id: 801, mensajes: [{ i: 11, c: 'whatsapp', t: '2026-12-01T15:00:00Z', x: '¿Hacen envíos a Cumbayá?', k: 'consulta', f: 'interes' }, { i: 12, c: 'whatsapp', t: '2026-12-02T15:00:00Z', x: '<b>¿Llega frío?</b>', k: 'consulta', f: 'interes' }], inspiracion: null },
  802: { id: 802, mensajes: [], inspiracion: { de: 'mercado', enlace: 'https://www.instagram.com/reel/AbC1/', cuenta: 'marcagrande', tipo: 'reel', vistas: 1489135, me_gusta: 53635, comentarios: 1109, seguidores: 11480132, portada: null, por_que: 'Mezcla intriga con una fecha concreta.', gancho: 'En medio de la nada' } } };
const HILO = { canal: 'whatsapp', mensajes: [{ t: '2026-12-01T15:00:00Z', dir: 'entrante', x: '¿Hacen envíos a Cumbayá?', i: 11 }, { t: '2026-12-01T15:00:05Z', dir: 'bot', x: 'Sí, de lunes a sábado.' }] };
const REELS = { mercado: true, reels: [{ id: 33, enlace: 'https://www.instagram.com/reel/AbC2/', cuenta: 'marcagrande', vistas: 1489135, seguidores: 11480132, alcance: 0.13, portada: null, tema: 'festival de motor', gancho: 'En medio de la nada' }], ideas: [{ id: 7, titulo: 'TaKá TaKá en la tarde', gancho: 'El bajón de las 3', enlace: null }] };

function panelSim(pedidos, lista) {
  return async (r) => { const b = r.request().postDataJSON() || {}; pedidos.push({ a: 'panel:' + b.accion, b });
    const j = b.accion === 'posts' ? { posts: lista(), horas: HORAS, cierre: null, redes_conectadas: true, producciones: [] } : b.accion === 'por_que' ? POR_QUE[b.id] || { id: b.id, mensajes: [] } : b.accion === 'hilo' ? HILO : b.accion === 'reels' ? REELS
      : b.accion === 'datos' ? { mensajes: [], casos: [], opiniones: [], sorteo: [], interesados: [], generado: new Date().toISOString(), cuenta: { nombre: 'Bataka', asistente: 'Taka', config: {} } } : { ok: true, aprobados: (b.aprobar || []).length };
    await r.fulfill({ json: j }); };
}
async function studio(page, { hash = '#/aprobar', pedidos = [], lista = posts, opciones = {}, consumo = { total: 100, usados: 40, restantes: 60 } } = {}) {
  page.on('dialog', (d) => { throw new Error('ventana del navegador: ' + d.message()); });
  await page.addInitScript(() => { sessionStorage.setItem('cw-cuenta-token', 'a'.repeat(32)); });
  await page.route('https://ejemplo.test/**', (r) => r.fulfill({ body: PNG, contentType: 'image/png' }));
  await page.route('**/functions/v1/cuenta-cliente', async (r) => { const b = r.request().postDataJSON() || {}; pedidos.push({ a: 'cuenta:' + b.accion, b });
    await r.fulfill({ json: b.accion === 'inicio' ? { cuenta: { nombre: 'Bataka', etapa: 'activa' }, usuario: { nombre: 'Prueba', rol: 'admin' }, plan: { nombre: 'Empresas' }, conexiones: [], panel: { token: 'b'.repeat(32) }, consumo }
      : b.accion === 'arranque' ? { terminado: true, paso: 6, pasos: [] } : b.accion === 'panel_token' ? { token: 'b'.repeat(32) } : {} }); });
  await page.route('**/functions/v1/panel-cliente', panelSim(pedidos, lista));
  await page.route('**/functions/v1/mercado-cliente', async (r) => { const b = r.request().postDataJSON() || {}; pedidos.push({ a: b.accion, b });
    await r.fulfill({ json: b.accion === 'crear_opciones' ? { ia: true, permiso_fotos: true, ruta: 'escena', max_refs: 2, max_opciones: 3, productos: [{ id: 373, nombre: 'Lata piña', url: IMG + 'p.png' }], max_fotos: 10, tarifa: { pieza: 3, imagen_ia: 2 }, ...opciones }
      : b.accion === 'crear_post' ? { ok: true, imagen: 91, imagenes: [91, 92, 93] } : b.accion === 'crear_estado' ? { estado: 'armando' } : {} }); });
  await page.route('**/functions/v1/agente-*', (r) => r.fulfill({ json: {} }));
  await page.goto(`/panel/?lang=es${hash}`);
}

test('Aprobar (Studio): tablero con piezas grandes, de dónde salió cada una, filtro y orden', async ({ page }, info) => {
  const pedidos = []; await studio(page, { pedidos });
  await expect(page.locator('.pz-t')).toHaveCount(5);
  await expect(page.locator('.pz-t[data-pz="801"] .pz-or-gente')).toContainText('Tu gente');
  await expect(page.locator('.pz-t[data-pz="802"] .pz-or-mercado')).toContainText('Mercado');
  await expect(page.locator('.pz-t[data-pz="803"] .pz-or-tuyo')).toContainText('Tu pedido');
  await expect(page.locator('.pz-t[data-pz="805"] .pz-or-marca')).toBeVisible();
  await expect(page.locator('.pz-t[data-pz="803"] .pz-t-op')).toHaveText('Opción 1 de 2');
  // La tarjeta es grande (no una miniatura).
  const box = await page.locator('.pz-t[data-pz="801"] .pz-t-img').boundingBox(); expect(box.width).toBeGreaterThan(150);
  await foto(page, 'aprobar-tablero', info);
  // Filtro: solo lo que salió del análisis de mercado.
  await page.locator('select[data-pzfiltro-sel]').selectOption('mercado');
  await expect(page.locator('.pz-t')).toHaveCount(1); await expect(page.locator('.pz-t[data-pz="802"]')).toBeVisible();
  await page.locator('select[data-pzfiltro-sel]').selectOption('todo'); await expect(page.locator('.pz-t')).toHaveCount(5);
  // Por tipo y por estado.
  await page.locator('select[data-pzorden-sel]').selectOption('tipo');
  await expect(page.locator('.pz-g-cab h3')).toContainText(['Publicaciones', 'Historias']);
  await page.locator('select[data-pzorden-sel]').selectOption('estado');
  await expect(page.locator('.pz-g-cab h3')).toHaveText(['Por revisar']);
  // Por día: cada día se aprueba entero.
  await page.locator('select[data-pzorden-sel]').selectOption('dia');
  await page.locator('[data-apdia]').first().click();
  await expect.poll(() => pedidos.find((x) => x.a === 'panel:revisar_posts')?.b.aprobar_dia).toBe(dia(1));
});

test('Aprobar (Studio): al abrir una pieza se ve por qué se hizo, la conversación y cómo se ve en cada red', async ({ page }, info) => {
  const pedidos = []; await studio(page, { pedidos });
  await page.locator('.pz-t[data-pz="801"]').click();
  const m = page.locator('dialog#pzModal');
  await expect(m.locator('.pz-pq')).toContainText('Por qué se hizo');
  await expect(m.locator('.pz-pq-cifras')).toContainText('2 personas');
  await expect(m.locator('.pz-msgs li')).toHaveCount(2);
  await expect(m.locator('.pz-msgs')).toContainText('<b>¿Llega frío?</b>');   // el texto del cliente se escapa
  await m.locator('[data-pzhilo="11"]').click();
  await expect(m.locator('.pz-hilo').first()).toContainText('Sí, de lunes a sábado.');
  expect(pedidos.find((x) => x.a === 'panel:hilo').b.id).toBe(11);
  // Cómo se ve en cada red: Instagram corta el texto largo con «más»; al tocarlo se ve entero.
  const red = m.locator('[data-pzredes]');
  await expect(red.locator('[data-pzredpanel="ig_feed"] .pz-r-mas')).toHaveText('más');
  await red.locator('[data-pzredpanel="ig_feed"] .pz-r-mas').click();
  await expect(red.locator('[data-pzredpanel="ig_feed"] .pz-r-resto')).toBeVisible();
  await red.locator('[data-pzredtab="fb_feed"]').click();
  await expect(red.locator('[data-pzredpanel="fb_feed"]')).toBeVisible();
  await expect(red.locator('[data-pzredpanel="fb_feed"] .pz-r-mas')).toHaveText('Ver más');
  // Las mismas acciones de siempre en la pieza grande.
  for (const a of ['aprobar', 'cambio', 'fecha', 'descartar']) await expect(m.locator(`[data-ac="${a}"]`)).toBeVisible();
  await foto(page, 'aprobar-porque', info);
  await m.locator('[data-pzcerrar]').click();
  // Lo del Mercado: la publicación que la inspiró, con sus números.
  await page.locator('.pz-t[data-pz="802"]').click();
  await expect(m.locator('.pz-insp')).toContainText('@marcagrande');
  await expect(m.locator('.pz-insp')).toContainText('1,5 M');
  await expect(m.locator('.pz-insp')).toContainText('Mezcla intriga');
  await expect(m.locator('.pz-insp a')).toHaveAttribute('href', 'https://www.instagram.com/reel/AbC1/');
  await m.locator('[data-pzcerrar]').click();
  // Una historia muestra lo que tapa la interfaz.
  await page.locator('.pz-t[data-pz="805"]').click();
  await expect(m.locator('.pz-zonas').first()).toBeHidden();
  await m.locator('[data-pzzonas]').check();
  await expect(m.locator('.pz-zonas').first()).toBeVisible();
});

test('Aprobar (Studio): cambiar día y hora sugiere la mejor hora; el calendario mueve una pieza a otro día', async ({ page }, info) => {
  const pedidos = []; await studio(page, { pedidos });
  await page.locator('.pz-t[data-pz="802"]').click();
  await page.locator('[data-ac="fecha"]').click();
  await expect(page.locator('#pzSug')).toContainText('19:00');
  await page.locator('#pzSug').click();
  await expect(page.locator('#pzFecha')).toHaveValue(new RegExp(`T19:00$`));
  await page.locator('dialog#pzModal [data-pzcerrar]').click();
  // Calendario
  await page.locator('[data-pzvista="calendario"]').click();
  await expect(page.locator('.pz-cal-d')).toHaveCount(42);   // (CAL1 · 11-dic) abre en el mes entero: seis semanas
  // En el celular el mes es una cuadrícula de puntos: al tocar un día se abre su lista, con la hora sugerida y sus piezas.
  if (info.project.name === 'cel') await page.locator(`[data-pzcaldia="${dia(2)}"]`).click();
  await expect(page.locator(info.project.name === 'pc' ? `.pz-cal-d[data-pzdia="${dia(2)}"] .pz-cal-c span` : '.pz-cal-lista .pz-cal-c span')).toContainText('19:00');
  await foto(page, 'aprobar-calendario', info);
  // El mes es más alto que las dos semanas de antes: el día de destino se trae a la vista antes de arrastrar.
  if (info.project.name === 'pc') { await page.locator(`[data-pzdia="${dia(4)}"]`).scrollIntoViewIfNeeded(); await page.locator('[data-pzcal="802"]').dragTo(page.locator(`[data-pzdia="${dia(4)}"]`)); }
  else { await page.locator('[data-pzcal="802"]').click(); await page.locator('#stDialogo button', { hasText: new RegExp(`\\b${Number(dia(4).slice(8))}\\b`) }).first().click(); }
  const d = page.locator('dialog#stDialogo');
  await expect(d).toContainText('Hora sugerida');
  await d.locator('button[value="19:00"]').click();
  await expect.poll(() => pedidos.find((x) => x.a === 'panel:revisar_posts')?.b.reprogramar).toEqual({ id: 802, en: en(4, '19:00') });
});

test('Aprobar (Studio): «Quedarme con esta» descarta las otras opciones y aprueba la elegida', async ({ page }) => {
  const pedidos = []; await studio(page, { pedidos });
  await page.locator('.pz-t[data-pz="804"]').click();
  await page.locator('[data-ac="elegir"]').click();
  await expect(page.locator('dialog#stDialogo')).toContainText('Descartamos las otras 1 opciones');
  await page.locator('dialog#stDialogo button[value="si"]').click();
  await expect.poll(() => pedidos.filter((x) => x.a === 'panel:revisar_posts').map((x) => x.b.descartar?.id || x.b.aprobar?.[0])).toEqual([803, 804]);
});

test('Reels con alcance (Studio): salen del Mercado y «Hacer uno así» deja el pedido escrito en «Crear un post»', async ({ page }) => {
  const pedidos = []; await studio(page, { pedidos });
  const z = page.locator('#pzReels .pz-reels');
  await expect(z).toContainText('Reels con alcance'); await expect(z).toContainText('1,5 M vistas');
  await z.locator('[data-pzreel="33"]').click();
  await page.locator('#hdHoja [data-hd-crear]').click();   // (M2 · 23:27) primero la hoja del detalle
  await expect(page).toHaveURL(/#\/crear$/);
  await expect(page.locator('#crDesc')).toHaveValue(/Un reel sobre festival de motor/);
});

test('Crear un post: 2 o 3 opciones con el costo claro antes de pedirlas', async ({ page }, info) => {
  const pedidos = []; await studio(page, { hash: '#/crear', pedidos, consumo: { total: 100, usados: 88, restantes: 12 } });
  await page.locator('input[name="crModo"][value="ia"]').check({ force: true });
  await expect(page.locator('[data-nop="2"]')).toContainText('10 créditos');
  await expect(page.locator('[data-nop="3"]')).toBeDisabled();             // 15 créditos y quedan 12
  await page.locator('[data-nop="2"]').click();
  await expect(page.locator('#crOpCosto')).toContainText('2 opciones × 5 créditos = 10 créditos');
  await expect(page.locator('#crCrear')).toContainText('Crear 2 opciones · 10 créditos');
  await foto(page, 'crear-opciones', info);
  await page.locator('#crDesc').fill('Viernes de piña en la oficina.');
  await page.locator('#crCrear').click();
  await expect.poll(() => pedidos.find((x) => x.a === 'crear_post')?.b.opciones).toBe(2);
});

// ---------- Mi cuenta · Contenido (panel de escucha) ----------
async function contenido(page, { pedidos = [], lista = posts } = {}) {
  page.on('dialog', (d) => { throw new Error('ventana del navegador: ' + d.message()); });
  await page.route('https://ejemplo.test/**', (r) => r.fulfill({ body: PNG, contentType: 'image/png' }));
  await page.route('**/functions/v1/**', (r) => r.fulfill({ json: {} }));
  await page.route('**/functions/v1/panel-cliente', panelSim(pedidos, lista));
  await page.route('**/functions/v1/mercado-cliente', async (r) => { const b = r.request().postDataJSON() || {}; pedidos.push({ a: b.accion, b });
    await r.fulfill({ json: b.accion === 'cambio' ? { ok: true, hecho: true, tipo: 'texto', antes: { texto: 'Rumbo al festival.' }, despues: { texto: 'Rumbo al festival, sin vueltas.' }, confirmar: [], version: 2, puede_volver: true } : {} }); });
  await page.goto(`/escucha/#t=${'b'.repeat(32)}&contenido`);
  await page.evaluate(() => irA('contenido'));
  await page.evaluate(() => cargarPosts(true));
}

test('Contenido (Mi cuenta): tablero grande con origen y filtro; la pieza grande tiene las mismas acciones que Aprobar', async ({ page }, info) => {
  const pedidos = []; await contenido(page, { pedidos });
  await expect(page.locator('.cs-tablero .cs-fila')).toHaveCount(4);   // las historias van en su tira
  await expect(page.locator('.cs-fila[data-post="801"] .pz-or-gente')).toBeVisible();
  await expect(page.locator('.cs-fila[data-post="802"] .pz-or-mercado')).toBeVisible();
  const box = await page.locator('.cs-fila[data-post="801"] .cs-min').boundingBox(); expect(box.width).toBeGreaterThan(150);
  await expect(page.locator('#csCuerpo')).toHaveClass(/ancho/);
  await foto(page, 'contenido-tablero', info);
  await page.locator('#csHerr select[data-pzfiltro-sel]').selectOption('gente');
  await expect(page.locator('.cs-tablero .cs-fila')).toHaveCount(1);
  await page.locator('#csHerr select[data-pzfiltro-sel]').selectOption('todo');
  // Abrir grande: por qué, cada red y las acciones.
  await page.locator('.cs-fila[data-post="801"] .cs-min').click();
  const v = page.locator('dialog#csVisor');
  await expect(v).toBeVisible();
  await expect(v.locator('.pz-msgs li')).toHaveCount(2);
  await expect(v.locator('[data-pzredes]')).toBeVisible();
  for (const a of ['aprobar', 'cambio', 'fecha', 'descartar', 'editar']) await expect(v.locator(`[data-csv="${a}"]`)).toBeVisible();
  await foto(page, 'contenido-visor', info);
  // Aprobar: el nombre se pide en una hoja propia (no en una ventana del navegador).
  await v.locator('[data-csv="aprobar"]').click();
  const q = page.locator('dialog#pzTexto'); await expect(q).toContainText('¿Quién aprueba?');
  await q.locator('input').fill('Ana'); await q.locator('button[value="ok"]').click();
  await expect.poll(() => pedidos.find((x) => x.a === 'panel:revisar_posts' && x.b.aprobar)?.b).toMatchObject({ aprobar: [801], quien: 'Ana' });
});

test('Contenido (Mi cuenta): pedir cambio, cambiar día y hora (con la mejor hora) y descartar desde la pieza grande', async ({ page }) => {
  const pedidos = []; await contenido(page, { pedidos });
  await page.locator('.cs-fila[data-post="802"] [data-cs="abrir"]').first().click();
  const v = page.locator('dialog#csVisor');
  await expect(v.locator('.pz-insp')).toContainText('@marcagrande');
  await v.locator('[data-csv="cambio"]').click();
  await v.locator('#csvTexto').fill('Más corto.');
  await v.locator('[data-csv="enviar"]').click();
  await expect.poll(() => pedidos.find((x) => x.a === 'cambio')?.b).toMatchObject({ post: 802, comentario: 'Más corto.' });
  await v.locator('[data-csv="fecha"]').click();
  await expect(v.locator('[data-csv="sugerida"]')).toContainText('19:00');
  await v.locator('[data-csv="sugerida"]').click();
  await expect(v.locator('#csvFechaV')).toHaveValue(/T19:00$/);
  await v.locator('#csvFecha button[type="submit"]').click();
  await expect.poll(() => pedidos.find((x) => x.a === 'panel:revisar_posts' && x.b.reprogramar)?.b.reprogramar.id).toBe(802);
  await v.locator('[data-csv="cerrar"]').click(); await expect(v).toBeHidden();
  await page.locator('.cs-fila[data-post="803"] [data-cs="abrir"]').first().click();
  await v.locator('[data-csv="descartar"]').click();
  await page.locator('dialog#pzDialogo button[value="si"]').click();
  await expect.poll(() => pedidos.find((x) => x.a === 'panel:revisar_posts' && x.b.descartar)?.b.descartar).toEqual({ id: 803 });
});

test('Contenido (Mi cuenta): calendario para arrastrar y reels con alcance', async ({ page }, info) => {
  const pedidos = []; await contenido(page, { pedidos });
  await expect(page.locator('#csReels .pz-reels')).toContainText('Reels con alcance');
  await page.locator('#csHerr [data-pzvista="calendario"]').click();
  await expect(page.locator('#csLista .pz-cal-d')).toHaveCount(42);   // (CAL1 · 11-dic) el mes entero
  await foto(page, 'contenido-calendario', info);
  if (info.project.name === 'pc') { await page.locator(`[data-pzdia="${dia(5)}"]`).scrollIntoViewIfNeeded(); await page.locator('[data-pzcal="801"]').dragTo(page.locator(`[data-pzdia="${dia(5)}"]`)); }
  else { await page.locator(`[data-pzcaldia="${dia(1)}"]`).click(); await page.locator('[data-pzcal="801"]').click(); await page.locator('#pzDialogo button', { hasText: new RegExp(`\\b${Number(dia(5).slice(8))}\\b`) }).first().click(); }
  await page.locator('#pzDialogo button[value="13:00"]').click();
  // El nombre se pide una vez (hoja propia) solo para aprobar: mover no lo pide.
  await expect.poll(() => pedidos.find((x) => x.a === 'panel:revisar_posts' && x.b.reprogramar)?.b.reprogramar).toEqual({ id: 801, en: en(5, '13:00') });
  // La vista de antes, con el teléfono, sigue a un toque.
  await page.locator('#csHerr [data-pzvista="lista"]').click();
  await expect(page.locator('#csCuerpo')).not.toHaveClass(/ancho/);
  await expect(page.locator('.cs-fila[data-post="801"] button[data-cs="ver"]')).toBeVisible();
});

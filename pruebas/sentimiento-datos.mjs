// Datos simulados del panel de escucha para las pruebas de la Fase 3 (4-dic-2026). Nada sale a ningún servidor.
// Una cuenta ficticia («Café Prueba», asistente «Taka») con mensajes de las cinco familias en cuatro canales.
const H = 3600e3;
let n = 0;
const m = (horasAtras, c, x, k, s, p, extra = {}) => ({ i: ++n, t: new Date(Date.now() - horasAtras * H).toISOString(), c, x, k, m: extra.m ?? 'productos o servicios', s, p, g: extra.g ?? 'ninguna', q: extra.q ?? null,
  d: false, z: extra.z ?? ('z' + String(n).padStart(9, '0')), ic: !!extra.ic, u: 0, b: null, sc: extra.sc ?? null, w: extra.w ?? (c === 'whatsapp' ? '•••• 4412' : c === 'web' ? 'Visitante web' : '@cliente' + n) });

export function mensajesDemo() {
  n = 0;
  return [
    // Interés (preguntas): tres personas preguntan lo mismo
    m(3, 'instagram', '¿Hacen envíos a domicilio en Quito?', 'consulta', 'neutral', 55, { q: '¿hacen envíos a domicilio?', sc: 'comentario', m: 'disponibilidad' }),
    m(20, 'whatsapp', 'Hola, ¿tienen envío a domicilio?', 'consulta', 'neutral', 52, { q: '¿hacen envíos a domicilio?', m: 'disponibilidad', z: 'zconvA00001' }),
    m(49, 'facebook', 'Buenas, ¿entregan a domicilio en el norte?', 'consulta', 'neutral', 50, { q: '¿hacen envíos a domicilio?', sc: 'comentario', m: 'disponibilidad', w: 'María P.' }),
    m(30, 'web', '¿A qué hora abren los domingos?', 'consulta', 'neutral', 50, { q: '¿a qué hora abren?', m: 'horarios y ubicación' }),
    m(75, 'whatsapp', '¿Tienen opciones sin azúcar?', 'interes', 'neutral', 58, { q: '¿tienen opciones sin azúcar?' }),
    // Intención de compra
    m(2, 'whatsapp', 'Quiero pedir dos cajas para el viernes', 'interes', 'positivo', 72, { ic: true, z: 'zconvA00001' }),
    m(26, 'instagram', '¿Precio de la caja de 12? La quiero ya', 'consulta', 'positivo', 70, { ic: true, sc: 'comentario', m: 'precio' }),
    m(52, 'web', 'Quisiera cotizar para un evento de 40 personas', 'interes', 'neutral', 64, { ic: true, m: 'precio' }),
    m(100, 'whatsapp', 'Me interesa comprar al por mayor', 'interes', 'positivo', 70, { ic: true }),
    // Promotor
    m(5, 'instagram', 'El mejor café que he probado, 100 % recomendado', 'felicitacion', 'positivo', 96, { sc: 'comentario', m: 'saludo u otro' }),
    m(28, 'facebook', 'Excelente atención, volveré con mi familia', 'felicitacion', 'positivo', 92, { sc: 'comentario', w: 'Luis A.' }),
    m(1, 'whatsapp', '¡Llegó rapidísimo y estaba delicioso, gracias!', 'felicitacion', 'positivo', 95, { z: 'zconvA00001' }),
    m(120, 'instagram', 'Me encanta la presentación nueva', 'otro', 'positivo', 84, { sc: 'comentario' }),
    // Queja: dos del mismo tema
    m(8, 'whatsapp', 'Mi pedido llegó frío y tarde', 'queja', 'negativo', 18, { m: 'queja de producto o servicio', g: 'media' }),
    m(60, 'instagram', 'Pedí hace una hora y no llega', 'queja', 'negativo', 22, { m: 'queja de producto o servicio', sc: 'comentario' }),
    m(130, 'web', 'Nadie me contestó el teléfono', 'queja', 'negativo', 25, { m: 'queja de atención' }),
    // Neutra
    m(4, 'whatsapp', 'Hola', 'otro', 'neutral', 50, { m: 'saludo u otro' }),
    m(40, 'web', 'Gracias', 'otro', 'neutral', 55, { m: 'saludo u otro' }),
    m(90, 'whatsapp', 'Ok, entendido', 'otro', 'neutral', 50, { m: 'saludo u otro' }),
    m(140, 'facebook', 'Buenas tardes', 'otro', 'neutral', 50, { m: 'saludo u otro', sc: 'comentario', w: 'Ana R.' }),
  ];
}
export const CUENTA = { nombre: 'Café Prueba', plan: 'pro', asistente: 'Taka', modo_demo: false, vertical: 'general', etapa: 'activa', contactos_alerta: 1, web: null, wa_demo: null, marca: null,
  config: { areas: [{ id: 'atencion', nombre: 'atención', nombre_app: 'Atención', icono: '💬' }, { id: 'operaciones', nombre: 'operaciones', nombre_app: 'Operaciones', icono: '⚙️' }], temas: ['productos o servicios', 'precio', 'disponibilidad', 'horarios y ubicación', 'queja de producto o servicio', 'queja de atención', 'saludo u otro'],
    tema_otro: 'saludo u otro', canales: ['whatsapp', 'web', 'instagram', 'facebook'], modulos: { sorteo: false, interesados: false }, negocio: { publico: 'cliente', publico_plural: 'clientes', lugar: 'la cafetería' }, redes: { instagram: '@cafeprueba' }, facturacion: {} } };
export const casosDemo = () => [{ id: 31, codigo: 'CS-0412-001', canal: 'whatsapp', area: 'operaciones', prioridad: 'media', tema: 'queja de producto o servicio', resumen: 'El pedido llegó frío y tarde', detalle: null, zona: null, hora: null, contacto: false,
  estado: 'abierto', creado: new Date(Date.now() - 8 * H).toISOString(), en_proceso_en: null, resuelto_en: null, nota: null, avisados: 0, demo: false, tipo: 'queja', origen: 'clasificador', verificacion: 'sin_verificar', verif: null, app: null, z: 'z000000014' }];
export const datosDemo = () => ({ generado: new Date().toISOString(), mensajes: mensajesDemo(), casos: casosDemo(), opiniones: [], sorteo: [], interesados: [], cuenta: CUENTA });

export const hiloDemo = () => ({ canal: 'instagram', subcanal: 'comentario', mensajes: [
  { t: new Date(Date.now() - 3 * H).toISOString(), dir: 'entrante', x: '¿Hacen envíos a domicilio en Quito?', a: null, i: 1, f: 'interes', k: 'consulta', s: 'neutral' },
  { t: new Date(Date.now() - 2.8 * H).toISOString(), dir: 'manual', x: '¡Hola! Sí, de lunes a sábado. Escríbenos por WhatsApp.', a: '@cafeprueba', i: null, f: null, k: null, s: null },
  { t: new Date(Date.now() - 2.5 * H).toISOString(), dir: 'entrante', x: 'Genial, gracias', a: null, i: 99, f: 'promotor', k: 'felicitacion', s: 'positivo' },
] });
export const aprendizajeDemo = (lecciones = []) => ({ desde: new Date(Date.now() - 60 * 24 * H).toISOString(), conversaciones: 18, mensajes: 20, con_respuestas: 6, asistente_propio: false,
  embudo: { base: 9, a_compra: 3, compra: 5, a_promotor: 2, promotor: 4, quejas: 3, recuperadas: 1 },
  avances: [{ z: 'zconvA00001', tipo: 'promotor', canal: 'whatsapp', demo: false, pasos: [
    { t: new Date(Date.now() - 20 * H).toISOString(), rol: 'cliente', x: 'Hola, ¿tienen envío a domicilio?', f: 'interes', i: 2 },
    { t: new Date(Date.now() - 19.9 * H).toISOString(), rol: 'asistente', x: 'Sí, entregamos en todo Quito de lunes a sábado. ¿Te ayudo con tu pedido?' },
    { t: new Date(Date.now() - 2 * H).toISOString(), rol: 'cliente', x: 'Quiero pedir dos cajas para el viernes', f: 'compra', i: 6 },
    { t: new Date(Date.now() - 1.9 * H).toISOString(), rol: 'asistente', x: 'Listo, dos cajas para el viernes. Te paso con el equipo para coordinar la entrega.' },
    { t: new Date(Date.now() - 1 * H).toISOString(), rol: 'cliente', x: '¡Llegó rapidísimo y estaba delicioso, gracias!', f: 'promotor', i: 12 },
  ] }],
  no_avanzo: [{ pregunta: '¿a qué hora abren?', tema: 'horarios y ubicación', n: 2, personas: 2, ids: [4] }],
  lecciones,
  gustos: { le_gusta: ['Historias cortas con un dato claro'], evita: ['Posts largos con cierre genérico'], nota: 'Las historias cortas se aprueban casi siempre.', basado_en: 24, actualizado: new Date().toISOString(), resultados: null } });
export const redesDemo = (extra = {}) => ({ redes_ok: true, pieza: { creditos: 3, restantes: 120 }, redes: [
  { canal: 'instagram', nombre: '@cafeprueba', conectada: true, estado: 'activa', lee: true, revisado: new Date(Date.now() - 60e3).toISOString(), historial: new Date(Date.now() - 26 * H).toISOString(),
    resultado: { canal: 'instagram', publicaciones: 50, con_comentarios: 6, comentarios: 14, nuevos: 9, ya: 5, propias: 3, clasificados: 9, pendientes: 0, sin_leer: 0, declarados: 19, error: null, dias: 60, cuando: new Date(Date.now() - 26 * H).toISOString() }, motivo: null, detalle: null },
  { canal: 'facebook', nombre: 'Café Prueba', conectada: true, estado: 'activa', lee: false, revisado: null, historial: null, resultado: null, motivo: 'permiso', detalle: null },
], ...extra });
export const pilotoDemo = (extra = {}) => ({ activo: false, desde: null, por: null, decisiones: 7, con_motivo: 5, comparadas: 6, coincide: 5, pct: 83, piloto_hoy: 0,
  ultimas: [{ decision: 'aprobar', motivo: null, rol: 'gerencia', quien: 'Ana', coincide: true, resumen: 'Pedido frío y tarde', area: 'operaciones', creado: new Date(Date.now() - 5 * H).toISOString(), caso_id: 31 },
    { decision: 'descartar', motivo: 'Ya se resolvió', rol: 'gerencia', quien: 'Ana', coincide: false, resumen: 'No contestan el teléfono', area: 'atencion', creado: new Date(Date.now() - 30 * H).toISOString(), caso_id: 30 }], ...extra });

// Responde como el servidor. `pedidos` junta lo que la página pidió, para comprobarlo en la prueba.
export function servidor(opciones = {}) {
  const pedidos = [];
  const estado = { lecciones: [], datos: opciones.datos ?? datosDemo(), ...opciones };
  const responder = async (route) => {
    const url = route.request().url();
    let b = {}; try { b = route.request().postDataJSON() || {}; } catch (e) { /* sin cuerpo */ }
    pedidos.push({ funcion: url.split('/').pop(), ...b });
    if (/app-cliente/.test(url)) return route.fulfill({ json: b.accion === 'piloto' ? (estado.piloto ?? pilotoDemo(b.activo != null ? { activo: !!b.activo } : {})) : { ok: true } });
    if (/alta-cliente/.test(url)) return route.fulfill({ json: { estado: null } });
    if (!/panel-cliente/.test(url)) return route.fulfill({ json: {} });
    const a = b.accion;
    // (Fase 6) Una prueba puede atender acciones a su manera: estado.manejar(accion, cuerpo) devuelve el JSON, { status, json } o nada.
    if (estado.manejar) { const j = await estado.manejar(a, b); if (j !== undefined) return route.fulfill(j && j.status ? j : { json: j }); }
    if (a === 'datos') return route.fulfill({ json: b.cambios_desde ? { generado: new Date().toISOString(), mensajes: estado.nuevos ?? [], casos: [], opiniones: [], sorteo: [], interesados: [] } : estado.datos });
    if (a === 'enlace') return route.fulfill({ json: { enlace: { tipo: 'sesion', vence: null, dias: 1, renovar: false } } });
    if (a === 'hilo') return route.fulfill({ json: hiloDemo() });
    if (a === 'conversacion') return route.fulfill({ json: { mensajes: [{ t: new Date(Date.now() - 8 * H).toISOString(), dir: 'entrante', c: 'whatsapp', x: 'Mi pedido llegó frío y tarde' }, { t: new Date(Date.now() - 7.9 * H).toISOString(), dir: 'bot', c: 'whatsapp', x: 'Lo siento mucho. Ya abrí un caso.' }, { t: new Date(Date.now() - 7 * H).toISOString(), dir: 'manual', c: 'whatsapp', x: 'Hola, soy Ana del equipo. Te lo reponemos hoy.', a: null }] } });
    if (a === 'aprendizaje') return route.fulfill({ json: aprendizajeDemo(estado.lecciones) });
    if (a === 'sentimiento') return route.fulfill({ json: estado.redes ?? redesDemo() });
    if (a === 'actualizar') return route.fulfill({ json: { ok: true, redes: true, nuevos: (estado.nuevos ?? []).length, revisadas: ['instagram'] } });
    if (a === 'traer_comentarios') return route.fulfill({ json: b.red === 'facebook' ? { ok: true, red: 'facebook', apagado: true, motivo: 'permiso' }
      : { ok: true, red: 'instagram', resultado: { canal: 'instagram', publicaciones: 50, con_comentarios: 7, comentarios: 16, nuevos: 2, ya: 14, propias: 1, clasificados: 2, pendientes: 0, error: null, dias: 60, cuando: new Date().toISOString() } } });
    if (a === 'leccion_sugerir') return route.fulfill({ json: { respuesta: 'Abrimos de lunes a sábado de 8:00 a 18:00. Los domingos [confirmar: horario del domingo].' } });
    if (a === 'leccion_guardar') { if (/\[confirmar/i.test(b.respuesta || '')) return route.fulfill({ status: 400, json: { error: 'Todavía hay un dato «[confirmar…]». Complétalo antes de enseñárselo.' } });
      estado.lecciones = [{ id: estado.lecciones.length + 1, cuando: b.cuando, respuesta: b.respuesta, familia: b.familia ?? null, tema: b.tema ?? null, n: (b.ids || []).length, creado: new Date().toISOString(), por: 'Ana' }, ...estado.lecciones];
      return route.fulfill({ json: { ok: true, id: estado.lecciones.length, en_base: true, asistente_propio: false } }); }
    if (a === 'leccion_archivar') { estado.lecciones = estado.lecciones.filter((l) => l.id !== Number(b.id)); return route.fulfill({ json: { ok: true } }); }
    if (a === 'reel_video_info') return route.fulfill({ json: estado.reelVideo ? { encendido: true, permitido: true, permiso_fotos: true, creditos: 60 } : { encendido: false, permitido: false, permiso_fotos: false, creditos: 60 } });
    if (a === 'contenido_desde' && b.formato === 'reel_video') return route.fulfill({ json: { ok: true, id: 77, estado: 'cuadros', costo: 60, reel_video: true } });
    if (a === 'contenido_desde') return route.fulfill(estado.sinCreditos ? { status: 402, json: { error: 'No te alcanzan los créditos de este mes para otra pieza. Puedes mejorar tu plan en tu cuenta.', motivo: 'creditos' } }
      : { json: { ok: true, post: 501, titulo: 'Sí hacemos envíos', formato: 'Post', por_que: '3 personas preguntaron sobre «disponibilidad» (3 mensajes: instagram, whatsapp, facebook) entre el 1 dic y el 4 dic. Por eso este post la responde.', creditos: 3, confirmar: b.tipo === 'elogio' && !b.permiso ? ['permiso para usar el comentario'] : [], para: new Date(Date.now() + 24 * H).toISOString() } });
    if (a === 'posts') return route.fulfill({ json: { posts: estado.posts ?? [], redes_conectadas: true, yo: estado.yo ?? undefined } });
    if (a === 'guia') return route.fulfill({ json: { texto: 'Te explico: el índice es el promedio de las notas de cada mensaje.' } });
    return route.fulfill({ json: {} });
  };
  return { responder, pedidos, estado };
}
const s0 = servidor();
export const responder = s0.responder;

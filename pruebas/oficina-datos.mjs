// Oficina CW · datos simulados para las pruebas y las capturas (celular y computadora).
// Todo es inventado: ninguna cuenta, persona, teléfono ni enlace es real. Como el servidor de verdad, `cuentas` trae «Panel en
// vivo» con una clave en la dirección (aquí, ceros) y «Activar alertas» con un código: sirven para comprobar que la página no
// los escribe. Las acciones que sacarían un enlace nuevo no devuelven ninguno.
// `montar(page)` atiende la sesión, las tablas y las funciones de Supabase sin salir a la red, y anota cada llamada
// que la página hace (para comprobar que una acción pidió confirmación antes de llamar).
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');

// Hora fija: las capturas y las comparaciones del celular salen iguales en cada corrida.
export const AHORA = new Date('2026-12-09T20:30:00Z');   // 15:30 en Quito
const dia = (n) => new Date(AHORA.getTime() + n * 86_400_000).toISOString().slice(0, 10);
const hace = (horas) => new Date(AHORA.getTime() - horas * 3_600_000).toISOString();
const en = (dias) => new Date(AHORA.getTime() + dias * 86_400_000).toISOString();

const exp = Math.floor(AHORA.getTime() / 1000) + 3600;
const jwt = `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub: 'u-prueba', role: 'authenticated', aud: 'authenticated', email: 'admin@ejemplo.invalid', aal: 'aal1', session_id: 's1', exp })}.c2lnbmF0dXJh`;
const usuario = { id: 'u-prueba', aud: 'authenticated', role: 'authenticated', email: 'admin@ejemplo.invalid', factors: [], app_metadata: {}, user_metadata: {}, created_at: '2026-01-01T00:00:00Z' };
export const SESION = { access_token: jwt, refresh_token: 'r', token_type: 'bearer', expires_in: 3600, expires_at: exp, user: usuario };

// ---------- Cuentas (panel-cliente · cuentas) ----------
const cuenta = (id, nombre, x) => ({
  id, slug: id, nombre, estado: 'activa', etapa: 'activa', vertical: 'tienda', plan: 'Digital Whisper', pagado_hasta: dia(20), suspension_automatica: true,
  estado_cambiado_en: hace(24 * 30), estado_motivo: null, modo_demo: false, asistente: null,
  panel: `https://creativewhisper.net/escucha/#t=${'0'.repeat(32)}`, web: null, wa_demo: null, wa_visitante: 'https://wa.me/593990000000', wa_alertas: `https://wa.me/593990000000?text=${encodeURIComponent('ALERTAS ' + id.toUpperCase() + ' 000000')}`,
  mensajes_7d: 0, casos_abiertos: 0, contactos_alerta: 1, historico_demo: 0, ...x,
});
export const CUENTAS = [
  cuenta('e-autos', 'Autos del Valle', { vertical: 'concesionario', asistente: 'Vale', pagado_hasta: dia(19), mensajes_7d: 412, casos_abiertos: 6, contactos_alerta: 4, web: 'https://creativewhisper.net/asistente/' }),
  cuenta('e-cafe', 'Café Uno', { vertical: 'restaurante', asistente: 'Uno', pagado_hasta: dia(25), mensajes_7d: 96, casos_abiertos: 0, contactos_alerta: 2 }),
  cuenta('e-rios', 'Centro Comercial Los Ríos', { vertical: 'centro_comercial', asistente: 'Río', pagado_hasta: null, suspension_automatica: false, modo_demo: true, historico_demo: 1840, mensajes_7d: 0, casos_abiertos: 0, contactos_alerta: 0, wa_demo: 'https://wa.me/593990000001' }),
  cuenta('e-clinica', 'Clínica Santa Elena', { vertical: 'clinica', asistente: 'Elena', pagado_hasta: dia(-4), mensajes_7d: 188, casos_abiertos: 2, contactos_alerta: 3 }),
  cuenta('e-mora', 'Estudio Jurídico Mora', { vertical: 'servicios_profesionales', etapa: 'alta', pagado_hasta: null, suspension_automatica: false, mensajes_7d: 0, contactos_alerta: 0 }),
  cuenta('e-hotel', 'Hotel Casa Arupo', { vertical: 'otro', etapa: 'prueba', asistente: 'Arupo', pagado_hasta: null, suspension_automatica: false, mensajes_7d: 41, casos_abiertos: 1 }),
  cuenta('e-optica', 'Óptica Mirador', { estado: 'pausada', estado_motivo: 'Suspendida sola: la membresía venció y pasaron los 3 días de gracia', estado_cambiado_en: hace(24 * 16), pagado_hasta: dia(-19), mensajes_7d: 0, casos_abiertos: 3, contactos_alerta: 1 }),
  cuenta('e-espiga', 'Panadería La Espiga', { etapa: 'prueba', asistente: 'Espiga', pagado_hasta: null, suspension_automatica: false, mensajes_7d: 23, casos_abiertos: 0 }),
];
const PLAN_DE = { 'e-autos': ['empresas', 'Empresas', null], 'e-cafe': ['esencial', 'Esencial', 59], 'e-rios': ['empresas', 'Empresas', null], 'e-clinica': ['completo', 'Completo', 149],
  'e-mora': ['esencial', 'Esencial', 59], 'e-hotel': ['gratis', 'Gratis', 0], 'e-optica': ['completo', 'Completo', 149], 'e-espiga': ['gratis', 'Gratis', 0] };

// ---------- Salud (operacion-cliente · salud) ----------
const ALERTAS = {
  'e-autos': [{ nivel: 'alerta', titulo: 'Instagram: el acceso vence en 3 días', detalle: 'Hay que volver a conectar la cuenta antes del viernes.' }, { nivel: 'alerta', titulo: '14 mensajes sin respuesta', detalle: 'El más antiguo lleva 5 horas.' }, { nivel: 'aviso', titulo: 'Uso del mes al 86 % del plan', detalle: 'A este ritmo cierra en 1.240 de 1.000.' }],
  'e-clinica': [{ nivel: 'alerta', titulo: 'La membresía venció hace 4 días', detalle: 'Se suspende sola mañana (3 días de gracia).' }],
  'e-optica': [{ nivel: 'aviso', titulo: 'Cuenta en pausa', detalle: 'El asistente no responde desde hace 16 días.' }],
  'e-espiga': [{ nivel: 'aviso', titulo: 'La prueba gratuita termina en 3 días', detalle: 'Todavía no eligió un plan.' }],
  'e-mora': [{ nivel: 'aviso', titulo: 'Alta sin terminar', detalle: 'Falta conectar WhatsApp. El enlace de alta vence en 5 días.' }],
};
const nivelDe = (al) => (al.some((a) => a.nivel === 'alerta') ? 'alerta' : al.length ? 'aviso' : 'ok');
const saludDe = (c) => {
  const al = ALERTAS[c.id] || [];
  return { empresa_id: c.id, slug: c.slug, nombre: c.nombre, generado: AHORA.toISOString(), nivel: nivelDe(al), alertas: al,
    cuenta: { interruptor: c.estado, etapa: c.etapa, reciben_alertas: c.contactos_alerta },
    canales: c.mensajes_7d ? [{ canal: 'whatsapp', identificador: '+593 99 000 0000', estado: 'conectado', ultimo_mensaje: hace(1.5) }, { canal: 'instagram', identificador: '@' + c.slug.replace('e-', ''), estado: 'conectado', ultimo_mensaje: hace(9) }] : [],
    tokens: c.id === 'e-autos' ? [{ canal: 'instagram', vence: true, dias: 3 }, { canal: 'whatsapp', vence: false }] : [],
    mensajes: { sin_respuesta: c.id === 'e-autos' ? 14 : 0, sin_clasificar: 0 },
    publicaciones: { con_error: 0, trabadas: 0, envio_sin_confirmar: 0, por_revisar: c.id === 'e-autos' ? 5 : 0 } };
};
const SALUD_TODAS = () => ({ generado: AHORA.toISOString(),
  plataforma: { nivel: 'ok', alertas: [], trabajos: [{ trabajo: 'cli-tanda', para: 'Arma la tanda semanal de cada cuenta', estado: 'bien', ultima_corrida: hace(20), fallas_24h: 0 }, { trabajo: 'cli-publicador', para: 'Publica lo aprobado', estado: 'bien', ultima_corrida: hace(0.2), fallas_24h: 0 }] },
  cuentas: CUENTAS.map(saludDe), marcas_propias: { mes: dia(0).slice(0, 7), usd: 6.42, llamadas: 318 } });

// ---------- Enlaces del panel y de la cuenta (operacion-cliente · enlaces). La lista NUNCA trae la clave del enlace. ----------
const enlace = (id, persona, creado, vence, ultimo, usos, x = {}) => ({ id, tipo: 'personal', persona, creado: hace(24 * creado), creado_por: 'oficina · admin', vence: en(vence), ultimo_uso: ultimo === null ? null : hace(ultimo), usos, revocado: null, vigente: true, reemplazado: false, ...x });
export const ENLACES = {
  'e-autos': [enlace(41, 'Gerencia', 62, 28, 2, 214), enlace(47, 'Jefa de ventas', 35, 55, 26, 63), enlace(52, 'Posventa', 9, 81, null, 0), enlace(12, 'Enlace compartido de antes', 190, 12, 24 * 40, 9, { tipo: 'legado' })],
  'e-cafe': [enlace(44, 'Dueño', 50, 40, 20, 88)],
  'e-rios': [enlace(55, 'Gerencia de marketing', 6, 84, 3, 12)],
  'e-clinica': [enlace(39, 'Dirección médica', 80, 10, 24 * 6, 31), enlace(49, 'Recepción', 30, 60, 24 * 2, 44)],
  'e-mora': [],
  'e-hotel': [enlace(57, 'Gerencia', 4, 86, 24, 5)],
  'e-optica': [enlace(33, 'Dueña', 120, 6, 24 * 21, 17)],
  'e-espiga': [enlace(58, 'Dueño', 3, 87, 5, 7), enlace(60, 'Contadora', 40, 50, 24 * 3, 21, { vigente: false, revocado: hace(24), reactivable: true })],   // (F2) uno revocado que todavía se puede reactivar
};

// ---------- Uso, plan y pagos de una cuenta ----------
const usoDe = (c) => ({ uso: { usadas: c.mensajes_7d * 3, incluidas: 1000, pct: Math.round(c.mensajes_7d * 0.3 * 10) / 10, unidad: 'respuestas', extra: 0, proyeccion: Math.round(c.mensajes_7d * 4.2) },
  costo: { usd: Math.round(c.mensajes_7d * 0.031 * 100) / 100, tope_usd: 30, tope_origen: '25 % del precio', pct_del_tope: Math.round(c.mensajes_7d * 0.1), proyeccion_usd: Math.round(c.mensajes_7d * 0.044 * 100) / 100, pct_del_precio: 9.4, por_funcion: { 'agente-cliente': { usd: Math.round(c.mensajes_7d * 0.02 * 100) / 100 }, 'contenido-cliente': { usd: Math.round(c.mensajes_7d * 0.011 * 100) / 100 } } },
  facturacion: { precio_mes_usd: PLAN_DE[c.id][2], tope_ia_usd: null }, cierres: [{ mes: '2026-11', usadas: 870, extra: 0 }, { mes: '2026-10', usadas: 640, extra: 0 }], reporte: { mensual: true, mensual_envio: false } });
const cuentaDe = (c) => {
  const [clave, nombre, precio] = PLAN_DE[c.id], gratis = clave === 'gratis';
  return { plan: { plan: clave, nombre, estado: 'activa', gratis, precio_mes_usd: precio, periodo_hasta: gratis ? null : c.pagado_hasta, prueba_hasta: gratis ? en(c.id === 'e-espiga' ? 3 : 10) : null, prueba_dias: c.id === 'e-espiga' ? 3 : 10, prueba_vencida: false, plan_pedido: c.id === 'e-espiga' ? 'esencial' : null },
    consumo: { usados: c.mensajes_7d * 2, total: gratis ? 100 : 1000 }, almacenamiento: { bytes: 412 * 1048576, limite_mb: gratis ? 500 : 5000 },
    usuarios: c.etapa === 'alta' ? [] : [{ id: 1, correo: `gerencia@${c.slug.replace('e-', '')}.ejemplo.invalid`, rol: 'dueno', estado: 'activo' }, { id: 2, correo: `equipo@${c.slug.replace('e-', '')}.ejemplo.invalid`, rol: 'lector', estado: 'activo' }],
    pagos: gratis || !precio ? [] : [{ id: 7, periodo_desde: dia(-41), periodo_hasta: dia(-11), total_usd: precio * 1.15, estado: 'aprobado', factura: { numero: '001-001-000000118' } }, { id: 8, periodo_desde: dia(-11), periodo_hasta: c.pagado_hasta, total_usd: precio * 1.15, estado: 'aprobado', factura: null }],
    conexiones: [{ canal: 'whatsapp', estado: c.etapa === 'alta' ? 'pendiente' : 'conectado', detalle: c.etapa === 'alta' ? 'falta elegir el número' : '' }],
    contenido: { piezas: { posts_semana: 4, historias_dia: 1, reels_semana: 1, max: { posts_semana: 8, historias_dia: 2, reels_semana: 2 } }, prevision: { creditos_semana: 120, restantes: 380, alcanza: true }, voz: null } };
};
const PLANES = { ajustes: { prueba_dias: '14', pagos_modo: 'apagado', pagos_transferencia_activo: 'no', pagos_transferencia: '', paddle_activo: 'no', paddle_precios: '{}', planes_precios_visibles: 'no', prueba_tanda: 'si', reel_voces: '[]' },
  pasarela: 'sin configurar', paddle: { claves: false, aviso_firmado: false, entorno: 'sandbox', encendido: false }, botones: { whatsapp: false, telnyx: true, instagram: true, drive: false },
  planes: [{ clave: 'gratis', nombre: 'Gratis', gratis: true, precio_mes_usd: 0, visible: true, activo: true, orden: 1, descripcion: '', limites: { creditos_mes: 100, canales: 1, almacenamiento_mb: 500, tope_ia_usd: 4 } },
    { clave: 'esencial', nombre: 'Esencial', gratis: false, precio_mes_usd: 59, visible: true, activo: true, orden: 2, descripcion: '', limites: { creditos_mes: 1000, canales: 2, almacenamiento_mb: 5000 } },
    { clave: 'completo', nombre: 'Completo', gratis: false, precio_mes_usd: 149, visible: true, activo: true, orden: 3, descripcion: '', limites: { creditos_mes: 5000, canales: 4, almacenamiento_mb: 25000 } },
    { clave: 'empresas', nombre: 'Empresas', gratis: false, precio_mes_usd: null, visible: true, activo: true, orden: 4, descripcion: '', limites: { precio_desde_usd: 600 } }],
  contenido: [{ plan: 'esencial', posts_semana_max: 4, historias_dia_max: 1, reels_semana_max: 0 }, { plan: 'completo', posts_semana_max: 8, historias_dia_max: 2, reels_semana_max: 2 }],
  tarifa: [{ tipo: 'pieza', creditos: 30 }, { tipo: 'historia', creditos: 10 }, { tipo: 'reel_voz', creditos: 80 }] };
const CONSUMO = () => ({ mes: dia(0).slice(0, 7), supuestos: { costo_telnyx_msg_usd: 0.004 },
  cuentas: CUENTAS.map((c) => { const [clave, nombre, precio] = PLAN_DE[c.id], ia = Math.round(c.mensajes_7d * 0.031 * 100) / 100, canal = Math.round(c.mensajes_7d * 0.008 * 100) / 100;
    return { empresa_id: c.id, slug: c.slug, nombre: c.nombre, etapa: c.etapa, estado: c.estado, plan: nombre, plan_clave: clave, gratis: clave === 'gratis', suscripcion: 'activa', precio_mes_usd: precio,
      creditos: { usados: c.mensajes_7d * 2, total: clave === 'gratis' ? 100 : 1000, nivel: c.id === 'e-autos' ? 'cerca' : 'bien' }, costo_ia_usd: ia, costo_canal_usd: canal, margen_usd: precio ? Math.round((precio - ia - canal) * 100) / 100 : null, margen_pct: precio ? 91 : null }; }) });
const ESTADOS = () => ({ cuentas: CUENTAS.map((c) => ({ empresa_id: c.id,
  items: [{ clave: 'whatsapp', nombre: 'WhatsApp', ok: c.etapa === 'alta' ? false : true, falta: 'elegir el número' }, { clave: 'instagram', nombre: 'Instagram', ok: c.etapa === 'alta' ? null : true }, { clave: 'facebook', nombre: 'Facebook', ok: c.id === 'e-cafe' ? null : c.etapa !== 'alta' }, { clave: 'messenger', nombre: 'Messenger', ok: null }],
  alta: c.etapa === 'alta' ? { estado: 'abierta', vence: en(5) } : { estado: 'completada', segundos: 540 } })) });
const POSTS = { ajustes: { tanda_activa: true, tanda_dia: 6, tanda_hora: 9, publicar: true, envio_reporte: false, tanda_avisar: true },
  tandas: [{ semana: dia(-2), estado: 'lista', piezas: 6 }, { semana: dia(-9), estado: 'lista', piezas: 6 }],
  posts: [{ id: 901, titulo: 'SUV familiar: 5 razones', estado: 'por_revisar' }, { id: 902, titulo: 'Plan de mantenimiento de diciembre', estado: 'aprobado', aprobado_por: 'Gerencia', aprobado_desde: 'Studio' }, { id: 903, titulo: 'Test drive de fin de semana', estado: 'programado' }, { id: 904, titulo: 'Entrega del mes', estado: 'publicado' }] };
const IA_OFICINA = () => ({ api_encendida: true, limite_por_minuto: 60, aplicaciones_registradas: 2, mcp: 'https://creativewhisper.net/api/', conexiones: [
  { id: 1, cuenta: 'Autos del Valle', nombre: 'Claude de gerencia', tipo: 'conector', prefijo: '', estado: 'activa', creada_por: 'gerencia', permisos: ['leer', 'contenido'], ultimo_uso: hace(3) },
  { id: 2, cuenta: 'Café Uno', nombre: 'Claude del dueño', tipo: 'conector', prefijo: '', estado: 'revocada', creada_por: 'dueño', permisos: ['leer'], ultimo_uso: hace(24 * 12) }],
  registro: [{ creado: hace(3), cuenta: 'Autos del Valle', conexion: 'Claude de gerencia', via: 'conector', ok: true, resumen: 'Leyó el resumen de la semana' }] });
const CALIDAD = { informe: { en_muestra: 300, etiquetados: 184, personas: ['Persona A'], valido_para_la_meta: false, por_que_no: ['faltan 116 por etiquetar'], metas: {
  sentimiento_acierto: { valor: 0.86, meta: 0.85, cumple: true }, sentimiento_kappa: { valor: 0.71, meta: 0.7, cumple: true }, categoria_acierto: { valor: 0.79, meta: 0.8, cumple: false }, graves_deteccion: { valor: null, meta: 0.95, cumple: null } } } };
const SALUD_DW = () => ({ generado: AHORA.toISOString(), dias: 14, registros_hasta: dia(0),
  avisos: [{ clave: 'tope_higgsfield', nivel: 'aviso', titulo: 'Higgsfield: 82 % del tope', detalle: 'Van US$ 8,20 de US$ 10,00.' }],
  errores: [{ funcion: 'imagen-producto', fuente: 'imágenes con error', h24: 1, d7: 2 }, { funcion: 'cron:cli-tanda', fuente: 'trabajo programado fallido', h24: 0, d7: 1 }],
  rechazo: [{ ruta: 'escena', total: 8, rechazadas: 3, pct: 37.5, pruebas: 0 }, { ruta: 'componer', total: 45, rechazadas: 9, pct: 20, pruebas: 6 }],
  gasto: Array.from({ length: 14 }, (_, i) => ({ dia: dia(i - 13), higgsfield_usd: [0.1, 0.4, 0, 0.9, 1.2, 0.3, 0, 0.2, 0.7, 1.1, 0.5, 0.2, 0.9, 1.7][i], imagenes: [2, 8, 0, 18, 25, 6, 0, 4, 14, 22, 10, 4, 18, 34][i], claude_usd: [0.6, 0.9, 0.4, 1.1, 1.3, 0.8, 0.3, 0.7, 1.0, 1.4, 0.9, 0.6, 1.2, 1.5][i], llamadas: 90 })),
  higgsfield: { acumulado_usd: 8.2, tope_usd: 10, pct: 82, mes_usd: 3.9 }, claude: { mes_usd: 9.6, proyeccion_usd: 31.4, tope_usd: 60, pct: 16 },
  prueba: { ok: true, creado: hace(8), enlace: null, detalle: { resumen: '212 pruebas en verde.', corrio: hace(8) } }, sondeo: { ok: true, creado: hace(8), detalle: { resumen: 'Todas responden.' } } });
const MARGEN = (mes) => ({ mes, cerrado: false, nota: 'Costo = Claude + imágenes.',
  planes: [{ plan: 'esencial', plan_nombre: 'Esencial', cuentas: 2, cuentas_pago: 1, ingreso_usd: 59, costo_usd: 4.1, margen_usd: 54.9, margen_pct: 93, rentable: true }, { plan: 'completo', plan_nombre: 'Completo', cuentas: 2, cuentas_pago: 1, ingreso_usd: 149, costo_usd: 7.3, margen_usd: 141.7, margen_pct: 95, rentable: true }, { plan: 'empresas', plan_nombre: 'Empresas', cuentas: 2, cuentas_pago: 1, ingreso_usd: null, costo_usd: 14.2, margen_usd: null, margen_pct: null, rentable: null }],
  cuentas: CUENTAS.map((c) => { const [, nombre, precio] = PLAN_DE[c.id], cl = Math.round(c.mensajes_7d * 0.03 * 100) / 100; return { empresa_id: c.id, nombre: c.nombre, plan_nombre: nombre, es_prueba: c.etapa === 'prueba', precio_usd: precio || null, claude_usd: cl, imagenes_usd: 1.2, costo_usd: cl + 1.2, margen_usd: precio ? Math.round((precio - cl - 1.2) * 100) / 100 : null, margen_pct: precio ? 92 : null }; }) });

// ---------- Para ti (tablero_agentes) ----------
const tarjeta = (id, de, asunto, k, horas, contenido = '') => ({ id, de_agente: de, para_agente: 'matias', asunto, contenido: contenido || `${k.por_que || asunto}. Lo dejó listo el equipo para que decidas.`, historial: null, estado: 'requiere_aprobacion', tipo: 'solicitud', tarjeta: { tipo: 'decision', ...k }, creado_en: hace(horas) });
export const PENDIENTES = [
  tarjeta(2301, 'community', 'Responder un comentario en Instagram de BaTaKá', { ig: true, urgencia: 'hoy', resumen: 'Preguntan en Instagram dónde comprar BaTaKá en Cuenca', por_que: 'Comentario de hace 2 horas en el reel del lunes', propuesta: '¡Hola! En Cuenca nos encuentras en las tiendas del centro y te lo enviamos a domicilio. Escríbenos por mensaje y te pasamos los puntos de venta.' }, 2),
  tarjeta(2298, 'produccion', 'Pedido TOROTE #1042: falta la guía de Servientrega', { envio: true, urgencia: 'hoy', resumen: 'Pedido TOROTE #1042: escribe la guía para avisarle al cliente', por_que: 'El paquete salió esta mañana', paso: 'Copia el número de guía del comprobante de Servientrega.' }, 5),
  tarjeta(2305, 'comercial', 'Solicitud de prueba gratuita: Cevichería El Muelle', { solicitud: { id: 31, nombre: 'Persona de ejemplo', vertical: 'restaurante', idioma: 'es', whatsapp: '+593 99 000 0002', correo: 'contacto@elmuelle.ejemplo.invalid', nota: '' }, urgencia: 'esta_semana', resumen: 'Cevichería El Muelle pide una prueba gratuita', por_que: 'Llegó desde la página de Digital Whisper' }, 9),
  tarjeta(2290, 'marketing', 'Aprobar el calendario de ÜINKY de la próxima semana', { urgencia: 'esta_semana', resumen: 'Calendario de ÜINKY para la próxima semana: 4 publicaciones y 1 reel', por_que: 'Sigue la línea de jabones de temporada', costo: 'Sin costo extra', enlace: 'https://docs.google.com/document/d/ejemplo/edit' }, 26,
    'Propuesta de calendario para ÜINKY.\n\nLunes: carrusel «3 formas de regalar jabón».\nMiércoles: foto de producto, arroz y luna.\nViernes: reel del taller.\nDomingo: reseña de una clienta.'),
  tarjeta(2284, 'comercial', 'Te necesito: confirmar el precio del plan Empresas para Autos del Valle', { urgencia: 'puede_esperar', resumen: 'Confirma el precio mensual del plan Empresas para Autos del Valle', por_que: 'Lo pidió gerencia para cerrar el contrato de 2027', recomendacion: 'hacer' }, 50),
];
const hecho = (id, de, para, asunto, hechoTxt, dias) => ({ id, de_agente: de, para_agente: para, asunto, contenido: asunto, historial: `Avance de ${para} (${dia(-dias)}): hecho`, tarjeta: { tipo: 'resultado', hecho: hechoTxt }, creado_en: hace(24 * (dias + 2)) });
export const HECHOS = [
  hecho(2270, 'ceo', 'marketing', 'Plan de contenido de diciembre de TOROTE', 'Plan de contenido de diciembre de TOROTE entregado', 1),
  hecho(2266, 'ceo', 'analista', 'Ventas de noviembre por marca', 'Reporte de ventas de noviembre por marca', 2),
  hecho(2259, 'ceo', 'finanzas', 'Flujo de caja de la semana', 'Flujo de caja de la semana al día', 4),
];

// ---------- WhatsApp de las marcas (chats, avisos, mensajes) ----------
const TEL = (n) => `+5939900001${String(n).padStart(2, '0')}`;
export const CHATS = [
  { telefono: TEL(1), marca: 'torote', estado: 'activo', pausado_hasta: null, ultima_actividad: hace(0.4) },
  { telefono: TEL(2), marca: 'bataka', estado: 'pausado', pausado_hasta: en(0.4), ultima_actividad: hace(1.1) },
  { telefono: TEL(3), marca: 'jabones', estado: 'activo', pausado_hasta: null, ultima_actividad: hace(3) },
  { telefono: TEL(4), marca: 'creative_whisper', estado: 'activo', pausado_hasta: null, ultima_actividad: hace(7) },
  { telefono: TEL(5), marca: 'bataka', estado: 'activo', pausado_hasta: null, ultima_actividad: hace(26) },
  { telefono: TEL(6), marca: 'general', estado: 'activo', pausado_hasta: null, ultima_actividad: hace(49) },
];
const msg = (tel, direccion, texto, horas) => ({ telefono: tel, direccion, texto, tipo: 'texto', creado_en: hace(horas) });
export const MENSAJES = [
  msg(TEL(1), 'entrante', '¿Tienen la licra negra en talla M? La quiero para el sábado.', 0.4),
  msg(TEL(1), 'saliente', 'Sí, la licra negra está disponible en M. ¿A qué ciudad te la enviamos?', 0.45),
  msg(TEL(1), 'entrante', 'Hola, vi el conjunto en Instagram', 0.5),
  msg(TEL(2), 'manual', 'Listo, te confirmo el pedido de 2 cajas para mañana.', 1.1),
  msg(TEL(2), 'entrante', 'Quiero 2 cajas para un evento, ¿hacen factura?', 1.3),
  msg(TEL(3), 'saliente', 'El jabón de arroz es el más suave para piel sensible.', 3),
  msg(TEL(3), 'entrante', '¿Cuál me recomiendan para piel sensible?', 3.1),
  msg(TEL(4), 'saliente', 'Con gusto. ¿Para qué fecha necesitas el video?', 7),
  msg(TEL(4), 'entrante', 'Necesito cotizar un video para mi restaurante', 7.1),
  msg(TEL(5), 'saliente', 'Gracias a ti. ¡Que la disfrutes!', 26),
  msg(TEL(5), 'entrante', 'Ya me llegó, gracias', 26.1),
  msg(TEL(6), 'saliente', '¿Sobre cuál de nuestras marcas quieres saber?', 49),
  msg(TEL(6), 'entrante', 'Hola', 49.1),
];
export const AVISOS = [{ id: 71, telefono: TEL(1), motivo: 'Pide un cambio de talla de un pedido ya enviado', creado_en: hace(0.4), resuelto: false }];
export const CONVERSACION_CEO = [
  { rol: 'matias', contenido: '¿Qué necesitas de mí hoy?', creado_en: hace(6) },
  { rol: 'ceo', contenido: '**Dos cosas para hoy**\n\n1. La guía del pedido TOROTE #1042.\n2. Responder el comentario de BaTaKá en Instagram.\n\nLo demás puede esperar a mañana.', creado_en: hace(5.98) },
  { rol: 'matias', contenido: '¿Cómo van las ventas de la semana?', creado_en: hace(2) },
  { rol: 'ceo', contenido: 'Van 14 pedidos entre las tres marcas, 3 más que la semana pasada. TOROTE lleva la mitad.', creado_en: hace(1.98) },
];

// ---------- Montaje ----------
// (F2, 11-dic) inicio: en qué pantalla abre la Oficina. Por defecto «para» (Para ti), como antes de que existiera «Hoy», para que
// las pruebas de siempre entren donde entraban; las de «Hoy» pasan inicio: "hoy". pagos: los «pagos por revisar». modelo(b): lo
// que responde operacion-cliente · asistente (sin él responde «Acción desconocida», como la función de antes de F2).
export async function montar(page, { reloj = true, sesion = true, inicio = "para", pagos = [], modelo = null } = {}) {
  const llamadas = [], enlaces = structuredClone(ENLACES);   // cada página empieza con sus enlaces sin tocar
  let registro = 0;
  if (reloj) await page.clock.setFixedTime(AHORA);
  await page.addInitScript((v) => { try { localStorage.setItem("cw-ofi-inicio", v); } catch (e) { /* nada */ } }, inicio);
  if (sesion) await page.addInitScript(([k, s]) => { try { localStorage.setItem(k, s); } catch (e) { /* nada */ } }, ['cw-oficina-movil', JSON.stringify(SESION)]);
  // Nada sale a Supabase: lo que no tenga una respuesta más abajo recibe un objeto vacío.
  await page.route(/supabase\.co\//, (r) => r.fulfill({ json: {} }));
  await page.route('**/auth/v1/user', (r) => r.fulfill({ json: usuario }));
  await page.route('**/auth/v1/token?grant_type=refresh_token', (r) => r.fulfill({ json: SESION }));
  await page.route('**/rest/v1/rpc/es_admin', (r) => r.fulfill({ json: true }));
  // (F2) El registro del asistente y «Reactivar» (N1): como la base, devuelven el número de la fila o { ok }.
  await page.route(/\/rest\/v1\/rpc\/(oficina_asistente_\w+|cli_enlace_reactivar)/, (r) => {
    const rpc = new URL(r.request().url()).pathname.split('/').pop(); let b = {}; try { b = JSON.parse(r.request().postData() || '{}'); } catch (e) { /* nada */ }
    llamadas.push({ rpc, ...b });
    if (rpc === 'oficina_asistente_anotar') return r.fulfill({ json: ++registro });
    if (rpc === 'oficina_asistente_historial') return r.fulfill({ json: llamadas.filter((x) => x.rpc === 'oficina_asistente_anotar').map((x, i) => ({ id: i + 1, creado: AHORA.toISOString(), accion: x.p_accion, destino: x.p_destino, estado: x.p_estado || 'hecha' })).reverse() });
    if (rpc === 'cli_enlace_reactivar') { const l = Object.values(enlaces).flat().find((x) => x.id === b.p_id && x.reactivable); if (l) { l.vigente = true; l.revocado = null; l.reactivable = false; } return r.fulfill({ json: l ? { ok: true, id: l.id } : { ok: false, error: 'Ese enlace no está revocado.' } }); }
    return r.fulfill({ json: true });
  });
  await page.route(/\/rest\/v1\/(?!rpc\/)/, (r) => {
    const q = r.request(), u = new URL(q.url()), tabla = u.pathname.split('/').pop(), p = u.searchParams;
    if (q.method() !== 'GET') { llamadas.push({ tabla, metodo: q.method(), filtro: u.search, cuerpo: q.postData() }); return r.fulfill({ status: 204, body: '' }); }
    const tel = (p.get('telefono') || '').replace(/^eq\./, '');
    if (tabla === 'tablero_agentes') return r.fulfill({ json: p.get('estado') === 'eq.hecho' ? HECHOS : PENDIENTES });
    if (tabla === 'chats') return r.fulfill({ json: tel ? CHATS.filter((c) => c.telefono === tel) : CHATS });
    if (tabla === 'avisos') return r.fulfill({ json: tel ? AVISOS.filter((a) => a.telefono === tel) : AVISOS });
    if (tabla === 'mensajes') return r.fulfill({ json: tel ? MENSAJES.filter((m) => m.telefono === tel) : MENSAJES });
    if (tabla === 'conversaciones_agentes') return r.fulfill({ json: p.get('agente') === 'eq.ceo' ? [...CONVERSACION_CEO].reverse() : [] });
    return r.fulfill({ json: [] });
  });
  await page.route('**/functions/v1/*', (r) => {
    const fn = new URL(r.request().url()).pathname.split('/').pop();
    let b = {}; try { b = JSON.parse(r.request().postData() || '{}'); } catch (e) { /* nada */ }
    llamadas.push({ fn, ...b });
    const c = CUENTAS.find((x) => x.id === b.empresa_id), a = b.accion;
    const ok = (json) => r.fulfill({ json });
    if (fn === 'panel-cliente') { if (a === 'cuentas') return ok({ cuentas: CUENTAS }); if (a === 'posts_cuenta') return ok(POSTS); return ok({ ok: true, mensajes: 1840 }); }
    if (fn === 'alta-cliente') { if (a === 'estados') return ok(ESTADOS()); return ok({ ok: true }); }
    if (fn === 'operacion-cliente') {
      if (a === 'salud') return ok(c ? { generado: AHORA.toISOString(), plataforma: SALUD_TODAS().plataforma, cuentas: [saludDe(c)] } : SALUD_TODAS());
      if (a === 'uso') return ok(usoDe(c || CUENTAS[0]));
      if (a === 'enlaces') return ok({ enlaces: enlaces[b.empresa_id] || [], ajustes: { dias: 90 } });
      // Como la base: revoca solo la fila que coincide con la cuenta Y con el identificador, y dice si revocó algo.
      if (a === 'enlace_revocar') { const l = (enlaces[b.empresa_id] || []).find((x) => x.id === b.id && x.vigente); if (l) { l.vigente = false; l.revocado = AHORA.toISOString(); } return ok({ ok: !!l }); }
      if (a === 'conservacion_plazos') return ok({ plazos: { mensajes_meses: 24, medios_dias: 90, voz_dias: 30, casos_meses: 24 }, tecnicos_dias: 90 });
      if (a === 'conservacion_modo') return ok({ ok: true, modo: 'simular', ultima: null });
      if (a === 'salud_dw') return ok(SALUD_DW());
      if (a === 'margen') return ok(MARGEN(b.mes || dia(0).slice(0, 7)));
      if (a === 'priv_politicas') return ok({ modos: [], cuentas: [] });
      if (a === 'priv_solicitudes') return ok({ solicitudes: [] });
      if (a === 'esclusa_estado') return ok({ esclusa: { encendida: false }, candidatos: {} });
      if (a === 'agente') return ok({ texto: 'Revisa primero el acceso de Instagram: vence en 3 días.' });
      if (a === 'asistente') return modelo ? ok(modelo(b)) : r.fulfill({ status: 400, json: { error: 'Acción desconocida' } });
      return ok({ ok: true });
    }
    if (fn === 'cuenta-cliente') {
      if (a === 'cuenta') return ok(cuentaDe(c || CUENTAS[0]));
      if (a === 'planes') return ok(PLANES);
      if (a === 'consumo_oficina') return ok(CONSUMO());
      if (a === 'solicitudes') return ok({ prueba_dias: 14, solicitudes: [{ id: 31, estado: 'pendiente', negocio: 'Cevichería El Muelle', nombre: 'Persona de ejemplo', vertical: 'restaurante', idioma: 'es', whatsapp: '+593 99 000 0002', correo: 'contacto@elmuelle.ejemplo.invalid', creado: hace(9) }] });
      if (a === 'pagos_por_revisar') return ok({ pagos });
      if (a === 'pago_revisar' || a === 'pago_registrar') return ok({ ok: true, hasta: b.hasta || dia(30) });
      if (a === 'creditos_extra') return ok({ ok: true, mes: dia(0).slice(0, 7), creditos_extra: b.cantidad });
      if (a === 'telnyx_numeros') return ok({ numeros: [] });
      return ok({ ok: true });
    }
    if (fn === 'api-cliente') return ok(a === 'ia_oficina' ? IA_OFICINA() : { ok: true });
    if (fn === 'calidad-cliente') return ok(a === 'informe' ? CALIDAD : { ok: true });
    return ok({ ok: true });
  });
  return llamadas;
}

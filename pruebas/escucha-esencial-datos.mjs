// F · 11-dic-2026 · Datos simulados del panel de escucha «en lo esencial» (escucha-esencial.spec.mjs y las capturas de F).
// Una cuenta FICTICIA con la forma de una empresa grande: cinco marcas, plan Empresas, de tú, el histórico de ejemplo, quejas,
// casos que el asistente pasó a una persona, interesados y opiniones. Todo se inventa aquí con una semilla fija (las capturas
// salen iguales cada vez). Nada sale a ningún servidor y no hay ningún dato de una persona real.
import { servidor, redesDemo, pilotoDemo, CUENTA } from './sentimiento-datos.mjs';
import { tema, MARCAS } from './tema-marca-datos.mjs';

const H = 3600e3, D = 24 * H;
function azar(semilla) { let a = semilla >>> 0; return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// tipo, sentimiento, nota (centro), tema, pregunta, intención de compra, texto
const FRASES = {
  BMW: [
    ['consulta', 'neutral', 55, 'precio', '¿Cuánto cuesta el iX3?', true, '¿Cuánto cuesta el iX3? Quiero cotizarlo'],
    ['consulta', 'neutral', 52, 'disponibilidad', '¿Hay iX3 disponible?', false, '¿Tienen el iX3 en stock para verlo este sábado?'],
    ['interes', 'positivo', 72, 'prueba de manejo', '¿Puedo agendar una prueba de manejo?', true, 'Me gustaría agendar una prueba de manejo del X1'],
    ['felicitacion', 'positivo', 94, 'atención del asesor', null, false, 'Excelente atención del asesor, me explicó todo con paciencia'],
    ['felicitacion', 'positivo', 90, 'taller', null, false, 'Me entregaron el auto antes de lo ofrecido, impecable'],
    ['queja', 'negativo', 20, 'queja de taller', null, false, 'Llevo tres días esperando el repuesto y nadie me llama'],
    ['queja', 'negativo', 15, 'queja de taller', null, false, 'Me dijeron que el auto estaba listo y no lo estaba'],
    ['consulta', 'neutral', 50, 'financiamiento', '¿Tienen financiamiento directo?', true, '¿Tienen financiamiento directo o solo con banco?'],
    ['otro', 'neutral', 50, 'saludo u otro', null, false, 'Buenas tardes'],
  ],
  MINI: [
    ['consulta', 'neutral', 56, 'precio', '¿Cuánto cuesta el MINI Cooper eléctrico?', true, '¿Cuánto cuesta el MINI Cooper eléctrico?'],
    ['felicitacion', 'positivo', 92, 'diseño', null, false, 'El Countryman nuevo está hermoso, lo quiero en verde'],
    ['consulta', 'neutral', 52, 'disponibilidad', '¿Qué colores tienen?', false, '¿Qué colores tienen disponibles del Cooper?'],
    ['queja', 'negativo', 24, 'queja de atención', null, false, 'Escribí hace dos días por una cotización y nadie responde'],
  ],
  'BMW Motorrad': [
    ['consulta', 'neutral', 55, 'precio', '¿Cuánto cuesta la R 1300 GS?', true, '¿Precio de la R 1300 GS con maletas?'],
    ['felicitacion', 'positivo', 95, 'evento', null, false, 'La rodada del domingo estuvo increíble, gracias por organizarla'],
    ['interes', 'positivo', 70, 'prueba de manejo', '¿Puedo agendar una prueba de manejo?', true, 'Quiero probar la F 900 GS antes de decidir'],
  ],
  DIOR: [
    ['consulta', 'neutral', 54, 'disponibilidad', '¿Hacen envoltura para regalo?', false, '¿Hacen envoltura para regalo?'],
    ['felicitacion', 'positivo', 96, 'atención del asesor', null, false, 'La asesora me ayudó a elegir el perfume perfecto, gracias'],
    ['consulta', 'neutral', 55, 'precio', '¿Cuánto cuesta Miss Dior?', true, '¿Cuánto cuesta Miss Dior de 100 ml?'],
    ['queja', 'negativo', 28, 'queja de atención', null, false, 'Fui a la tienda y no había nadie que atienda en el mostrador'],
  ],
  Marketplace: [
    ['consulta', 'neutral', 52, 'usados', '¿Reciben mi auto en parte de pago?', true, '¿Reciben mi auto en parte de pago?'],
    ['otro', 'neutral', 50, 'saludo u otro', null, false, 'Gracias por la información'],
  ],
};
const PESO = { BMW: 46, MINI: 18, 'BMW Motorrad': 12, DIOR: 16, Marketplace: 8 };
const CANALES = [['whatsapp', 40], ['instagram', 24], ['web', 16], ['facebook', 12], ['tiktok', 5], ['voz', 3]];
const POSTS = { BMW: 'El iX3, en persona', MINI: 'Countryman: listo para la ruta', 'BMW Motorrad': 'Rodada del domingo', DIOR: 'Miss Dior · edición de fin de año', Marketplace: 'Usados certificados' };
const elegir = (r, pares) => { const tot = pares.reduce((s, p) => s + p[1], 0); let x = r() * tot; for (const [k, w] of pares) { if ((x -= w) < 0) return k; } return pares[0][0]; };

// dias: cuántos días de historia. Lo de las últimas 30 horas es «en vivo»; lo anterior, «ejemplo» (como el histórico de una demo).
export function mensajesGrandes({ dias = 30, porDia = 26, semilla = 11 } = {}) {
  const r = azar(semilla), out = []; let n = 0;
  for (let d = 0; d < dias; d++) {
    const cuantos = Math.round(porDia * (0.7 + r() * 0.6));
    for (let j = 0; j < cuantos; j++) {
      const marca = elegir(r, Object.entries(PESO)), f = FRASES[marca][Math.floor(r() * FRASES[marca].length)];
      const canal = elegir(r, CANALES), social = ['instagram', 'facebook', 'tiktok'].includes(canal);
      const horas = d * 24 + 1 + r() * 22, demo = horas > 30;
      // La última semana va un poco mejor que la anterior: la tendencia del índice sube.
      const ajuste = d < 7 ? 5 : d < 14 ? -3 : 0;
      const p = Math.max(3, Math.min(99, Math.round(f[2] + ajuste + (r() - 0.5) * 12)));
      out.push({ i: ++n, t: new Date(Date.now() - horas * H).toISOString(), c: canal, x: f[6], k: f[0], m: f[3], s: f[1], p, g: f[0] === 'queja' && f[2] < 18 ? 'alta' : f[0] === 'queja' ? 'media' : 'ninguna', q: f[4],
        d: demo, z: 'zg' + String(n).padStart(8, '0'), ic: !!f[5], u: 0, b: marca, sc: canal === 'voz' ? 'llamada' : social ? 'comentario' : null,
        w: canal === 'whatsapp' ? '•••• ' + String(1000 + Math.floor(r() * 8999)) : canal === 'web' ? 'Visitante web' : canal === 'voz' ? 'Llamada' : '@persona' + n, ...(social && demo ? { po: POSTS[marca] } : {}) });
    }
  }
  return out;
}
const caso = (id, horas, o) => ({ id, codigo: 'AB-' + String(1200 + id), canal: 'whatsapp', area: 'taller', prioridad: 'media', tema: 'queja de taller', resumen: '', detalle: null, zona: null, hora: null, contacto: false, estado: 'abierto',
  creado: new Date(Date.now() - horas * H).toISOString(), en_proceso_en: null, resuelto_en: null, nota: null, avisados: 0, demo: horas > 30, tipo: 'queja', origen: 'clasificador', verificacion: 'sin_verificar', verif: null, app: null, z: 'zc' + id, marca: 'BMW', ...o });
export const casosGrandes = () => [
  caso(1, 5, { prioridad: 'alta', resumen: 'Tres días esperando un repuesto y nadie lo llama', avisados: 1 }),
  caso(2, 20, { prioridad: 'alta', resumen: 'Le dijeron que el auto estaba listo y no lo estaba', marca: 'BMW' }),
  caso(3, 28, { area: 'ventas', tema: 'queja de atención', resumen: 'Pidió una cotización hace dos días y nadie responde', marca: 'MINI' }),
  caso(4, 50, { area: 'atencion', tema: 'queja de atención', resumen: 'No había nadie en el mostrador', marca: 'DIOR', estado: 'en_proceso', en_proceso_en: new Date(Date.now() - 40 * H).toISOString() }),
  caso(5, 70, { resumen: 'El lavado dejó marcas en la pintura', estado: 'resuelto', resuelto_en: new Date(Date.now() - 60 * H).toISOString() }),
  caso(6, 100, { area: 'ventas', tema: 'queja de atención', resumen: 'El asesor no llegó a la cita', estado: 'resuelto', resuelto_en: new Date(Date.now() - 96 * H).toISOString(), marca: 'BMW Motorrad' }),
  caso(7, 130, { resumen: 'Demora en la entrega del vehículo', estado: 'resuelto', resuelto_en: new Date(Date.now() - 120 * H).toISOString() }),
  // Lo que el asistente pasó a una persona (no son quejas).
  caso(21, 2, { tipo: 'traspaso', area: 'ventas', tema: 'cotización', resumen: 'Quiere una cotización en firme del iX3', marca: 'BMW' }),
  caso(22, 6, { tipo: 'traspaso', area: 'ventas', tema: 'prueba de manejo', resumen: 'Pide una prueba de manejo el sábado', marca: 'MINI' }),
  caso(23, 26, { tipo: 'traspaso', area: 'ventas', tema: 'asesor', resumen: 'Quiere hablar con un asesor de Motorrad', marca: 'BMW Motorrad', estado: 'en_proceso', en_proceso_en: new Date(Date.now() - 20 * H).toISOString() }),
];
export const interesadosGrandes = () => [['iX3', 'cotizacion', 'Instagram', 'nuevo', true], ['X1', 'informacion', 'WhatsApp', 'con_asesor', false], ['MINI Cooper', 'cotizacion', 'Web', 'con_asesor', true], ['R 1300 GS', 'cotizacion', 'Instagram', 'nuevo', false],
  ['iX3', 'reunion', 'WhatsApp', 'contactado', true], ['X3', 'parte_de_pago', 'Facebook', 'nuevo', false], ['Countryman', 'informacion', 'TikTok', 'nuevo', false], ['iX3', 'cotizacion', 'Web', 'cerrado', true]]
  .map(([modelo, interes, origen, estado, prueba], i) => ({ i: i + 1, t: new Date(Date.now() - (3 + i * 17) * H).toISOString(), z: 'zi' + i, modelo, version: null, interes, origen, estado, prueba, d: i > 1 }));
export const opinionesGrandes = () => [5, 5, 4, 5, 3, 5, 4, 5, 2, 5, 4, 5].map((v, i) => ({ i: i + 1, t: new Date(Date.now() - (4 + i * 13) * H).toISOString(), c: 'encuesta', v }));

export const AREAS = [{ id: 'ventas', nombre: 'ventas', nombre_app: 'Ventas', icono: '🚗' }, { id: 'taller', nombre: 'taller', nombre_app: 'Taller', icono: '🔧' }, { id: 'atencion', nombre: 'atención', nombre_app: 'Atención', icono: '💬' }];
// o: lo que cambia de la cuenta; o.config se mezcla con la config (p. ej. { modulos: { interesados: false } }).
export function cuentaGrande(o = {}) {
  const { config: cfg = {}, ...resto } = o;
  return { ...CUENTA, nombre: 'Álvarez Barba', slug: 'alvarez-barba', asistente: 'Concierge', plan: 'empresas', plan_codigo: 'empresas', trato: 'tu', modo_demo: true, vertical: 'concesionario', marcas: MARCAS, yo: 'u:7', ...resto,
    config: { ...CUENTA.config, areas: AREAS, temas: ['precio', 'disponibilidad', 'prueba de manejo', 'financiamiento', 'taller', 'atención del asesor', 'queja de taller', 'queja de atención', 'saludo u otro'], canales: ['whatsapp', 'web', 'instagram', 'facebook', 'tiktok', 'voz'],
      modulos: { sorteo: false, interesados: true }, negocio: { publico: 'cliente', publico_plural: 'clientes', lugar: 'el concesionario' }, redes: { instagram: '@concesionario.prueba' }, ...cfg } };
}

// Las propuestas que llegan evaluadas del servidor (cuentas con la revisión de coherencia).
export const PROPUESTAS = [
  { tipo: 'pregunta', marca: 'BMW', pregunta: '¿Cuánto cuesta el iX3?', tema: null, n: 24, personas: 24, ids: [1], clave: 'pregunta|BMW|ix3', ya: false, graves: 0, apta: true, motivo: null, prioridad: 'alta', puntaje: 24, por_que: '24 personas preguntaron «¿Cuánto cuesta el iX3?» por WhatsApp, Instagram y la web.' },
  { tipo: 'elogio', marca: 'BMW', pregunta: null, tema: null, n: 12, personas: 12, ids: [2], clave: 'elogio|BMW|', ya: false, graves: 0, apta: true, motivo: null, prioridad: 'media', puntaje: 12, por_que: '12 personas felicitaron la atención del asesor.' },
  { tipo: 'queja', marca: 'BMW', pregunta: null, tema: 'queja de taller', n: 9, personas: 9, ids: [3], clave: 'queja|BMW|taller', ya: false, graves: 0, apta: true, motivo: null, prioridad: 'media', puntaje: 9, por_que: '9 personas se quejaron de «taller».' },
];

// Lo que responde el servidor. opciones: { cuenta, mensajes, casos, interesados, opiniones, tema (false = sin el tema por marca), propuestas (false = sin la revisión), piloto, manejar }.
export function servidorGrande(o = {}) {
  const cuenta = cuentaGrande(o.cuenta || {});
  const datos = { generado: new Date().toISOString(), mensajes: o.mensajes ?? mensajesGrandes(), casos: o.casos ?? casosGrandes(), opiniones: o.opiniones ?? opinionesGrandes(), sorteo: [], interesados: o.interesados ?? interesadosGrandes(), cuenta };
  const redes = redesDemo({ pieza: { creditos: 5, restantes: null }, ...(o.propuestas === false ? {} : { propuestas: o.propuestas ?? PROPUESTAS, propuestas_fuera: [] }), auto: { activo: false, max_dia: 3, hoy: 0 } });
  return servidor({ datos, redes, piloto: o.piloto ?? pilotoDemo({ comparadas: 14, coincide: 12, pct: 86 }),
    manejar: async (a, b) => { if (o.manejar) { const j = await o.manejar(a, b); if (j !== undefined) return j; } if (a === 'marcas') return { marcas: MARCAS, uso: [], yo: 'u:7', tema: tema({ activo: o.tema !== false }) }; return undefined; } });
}

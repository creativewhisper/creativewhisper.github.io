// MC1 (10-dic-2026) · Dos cuentas simuladas para Mi cuenta → Conexiones (Canales, Quién atiende, Conexiones de IA) y Plan y consumo:
//   · «ab»: como la demo de Álvarez Barba (plan Empresas, de usted, 5 marcas, créditos sin tope, plan a medida y sin autoservicio de pago).
//   · «tu»: una cuenta de suscripción de tú (plan Esencial, una marca, créditos con tope, pagos y facturas).
// Usa el servidor simulado de recorrido-datos.mjs: nada sale a ningún servidor real y no se usa ninguna clave. Los números son inventados.
import { montar, inicio as inicioBase, consumo as consumoBase } from './recorrido-datos.mjs';

const H = 3600e3;
const dia = (n) => { const d = new Date(Date.now() - 5 * H); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const finMes = () => { const d = new Date(Date.now() - 5 * H); return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1)).toISOString().slice(0, 10); };

export const PLANES = [
  { clave: 'gratis', nombre: 'Gratis', gratis: true, precio_mes_usd: 0, contratable: true, limites: { voz: false, tanda: false, canales: 1, publicar: false, usuarios: 2, creditos_mes: 100, almacenamiento_mb: 500 } },
  { clave: 'esencial', nombre: 'Esencial', gratis: false, precio_mes_usd: 59, contratable: true, limites: { voz: false, tanda: true, canales: 2, publicar: true, usuarios: 5, creditos_mes: 1000, almacenamiento_mb: 5000 } },
  { clave: 'completo', nombre: 'Completo', gratis: false, precio_mes_usd: 199, contratable: true, limites: { voz: true, tanda: true, canales: 4, publicar: true, usuarios: 15, creditos_mes: 5000, reels_video_mes: 2, almacenamiento_mb: 25000 } },
  { clave: 'empresas', nombre: 'Empresas', gratis: false, precio_mes_usd: null, contratable: false, precio_desde_usd: 600, limites: { voz: true, tanda: true, publicar: true, reels_video_mes: 6 } },
];
const TARIFA = [{ tipo: 'respuesta', creditos: 1 }, { tipo: 'respuesta_voz', creditos: 6 }, { tipo: 'pieza', creditos: 3 }, { tipo: 'historia', creditos: 1 }, { tipo: 'reel_voz', creditos: 25 }, { tipo: 'ideas', creditos: 5 }];
const porDia = (n, base) => Array.from({ length: n }, (_, i) => ({ dia: dia(i - n + 1), creditos: base[i % base.length] }));

export const TIPOS = [
  { id: 'queja_grave', nombre: 'Queja grave', ayuda: 'Algo urgente: un riesgo, un cobro mal hecho, alguien muy molesto.' },
  { id: 'queja', nombre: 'Otras quejas', ayuda: 'Un reclamo que se puede atender en el día.' },
  { id: 'pregunta', nombre: 'Pregunta que el chat no resuelve', ayuda: 'El asistente no tiene el dato o la persona pide hablar con alguien.' },
];

// ---------- «Quién atiende»: un servidor con estado (se guarda y se vuelve a leer, como panel-cliente) ----------
export function quienAtiende({ marcas = [''], equipo, reglas = [], rol = 'dueno', listoWA = false, conectado = true } = {}) {
  const st = { reglas: reglas.map((r, i) => ({ id: i + 1, whatsapp: null, usuario_id: null, ...r })), sec: reglas.length, encendido: false, aprender: 'proponer', horas: 4, pedidos: [] };
  const ver = () => { const conNum = st.reglas.some((r) => r.whatsapp);
    const falta = [...(conectado ? [] : ['Conectar el WhatsApp de tu cuenta (Conexiones).']), ...(conNum ? [] : ['Poner el WhatsApp de al menos una persona responsable.']), ...(listoWA ? [] : ['Que Meta apruebe los dos mensajes (lo tramita Creative Whisper).'])];
    return { marcas, tipos: TIPOS, equipo, reglas: st.reglas.map((r) => ({ ...r, whatsapp: r.whatsapp ? 'termina en ' + String(r.whatsapp).slice(-2) : null })),
      whatsapp: { activo: st.encendido && !falta.length, encendido: st.encendido, conectado, plantillas: listoWA ? 'aprobadas' : 'sin_enviar', falta, puede_encender: !falta.length },
      aprender: st.aprender, seguimiento_horas: st.horas, ultimos_30: { escalados: 12, respondidos: 9, aprendidos: 4 }, puedo: { editar: rol !== 'lector', whatsapp: rol === 'dueno' }, yo: { usuario_id: equipo[0].id, nombre: equipo[0].nombre } }; };
  const manejar = {
    escalar_ver: () => ver(),
    escalar_guardar: (b) => {
      st.pedidos.push({ a: 'escalar_guardar', b });
      const i = st.reglas.findIndex((x) => x.marca === (b.marca || '') && x.tipo === b.tipo);
      if (b.quitar) { if (i >= 0) st.reglas.splice(i, 1); return { ok: true, quitada: true }; }
      if (typeof b.whatsapp === 'string' && b.whatsapp && b.whatsapp.replace(/\D/g, '').length < 8) return { __status: 400, json: { error: 'Ese número de WhatsApp no parece válido. Escríbelo con el código del país, por ejemplo +593…' } };
      const nombre = b.usuario_id ? equipo.find((u) => u.id === b.usuario_id).nombre : b.nombre;
      const base = i >= 0 ? st.reglas[i] : { id: ++st.sec, marca: b.marca || '', tipo: b.tipo, whatsapp: null };
      const nueva = { ...base, usuario_id: b.usuario_id ?? null, nombre, ...(b.whatsapp !== undefined ? { whatsapp: b.whatsapp || null } : {}) };
      if (i >= 0) st.reglas[i] = nueva; else st.reglas.push(nueva);
      return { ok: true, id: nueva.id, nombre };
    },
    escalar_ajustes: (b) => { st.pedidos.push({ a: 'escalar_ajustes', b }); if (typeof b.whatsapp === 'boolean') st.encendido = b.whatsapp; if (b.aprender) st.aprender = b.aprender; if (b.seguimiento_horas) st.horas = b.seguimiento_horas; return { ok: true }; },
  };
  return { st, manejar };
}

// ---------- Cuenta «ab»: Empresas, de usted, 5 marcas ----------
export const MARCAS_AB = ['BMW', 'MINI', 'Motorrad', 'Jeep', 'RAM'];
const EQUIPO_AB = [{ id: 21, nombre: 'Carolina Ruiz', rol: 'dueno' }, { id: 22, nombre: 'Diego León', rol: 'admin' }, { id: 23, nombre: 'Marta Soto', rol: 'admin' }];
const consumoAB = () => ({ mes: dia(0).slice(0, 7), usados: 657, total: null, restantes: null, pct: null, nivel: 'sin_tope', reinicia: finMes(), proyeccion: 2265, plan: 'empresas', plan_nombre: 'Empresas', extra: 0,
  por_tipo: [{ tipo: 'respuesta', cantidad: 30, creditos: 30 }, { tipo: 'respuesta_voz', cantidad: 16, creditos: 96 }, { tipo: 'pieza', cantidad: 28, creditos: 84 }, { tipo: 'historia', cantidad: 2, creditos: 2 }, { tipo: 'imagen_ia', cantidad: 82, creditos: 367 }, { tipo: 'reel_video', cantidad: 2, creditos: 0 }, { tipo: 'investigacion', cantidad: 7, creditos: 70 }],
  por_canal: { web: 3, whatsapp: 27 }, por_dia: porDia(9, [40, 96, 62, 88, 120, 70, 55, 81, 45]) });
const planAB = () => ({ plan: 'empresas', nombre: 'Empresas', estado: 'activa', gratis: false, metodo: null, limites: { voz: true, tanda: true, publicar: true, reels_video_mes: 6, reels_video_sin_tope: true }, plan_pedido: null, gracia_hasta: null,
  periodo_desde: dia(-2), periodo_hasta: dia(52), proximo_cobro: null, precio_mes_usd: null, cancelar_al_final: false, creditos_extra: {} });
const almAB = () => ({ bytes: 89235032, limite_bytes: null, pct: null, nivel: 'sin_tope', archivos: 103, externos: 0 });

export async function cuentaAB(page, { rol = 'dueno', listoWA = false, cambios = {}, pedidos = [], sesion = true } = {}) {
  const qa = quienAtiende({ marcas: MARCAS_AB, equipo: EQUIPO_AB, rol, listoWA, reglas: [
    { marca: '', tipo: 'queja_grave', usuario_id: 21, nombre: 'Carolina Ruiz', whatsapp: '+593990000021' },
    { marca: '', tipo: 'queja', usuario_id: 22, nombre: 'Diego León' },
    { marca: '', tipo: 'pregunta', usuario_id: 23, nombre: 'Marta Soto' },
    { marca: 'BMW', tipo: 'queja_grave', usuario_id: null, nombre: 'Taller BMW' },
    { marca: 'Jeep', tipo: 'pregunta', usuario_id: 22, nombre: 'Diego León' },
  ] });
  const ini = inicioBase({ rol, extra: {
    cuenta: { id: 'ab', nombre: 'Autos Prueba', etapa: 'activa', estado: 'activa', slug: 'autos-prueba', asistente: 'Bosco', idioma: 'es', trato: 'usted', modo_demo: true, marca: { colores: { principal: '#0A0908', acento: '#F5A300' } } },
    usuario: { id: 21, nombre: 'Carolina Ruiz', correo: 'carolina@autosprueba.test', rol, via: 'sesion', clave: true },
    plan: planAB(), plan_etiqueta: 'Digital Whisper (demo)', plan_tope: true, consumo: consumoAB(), almacenamiento: almAB(),
    conexiones: [{ canal: 'whatsapp', nombre: 'WhatsApp', estado: 'demo', accion: null }, { canal: 'instagram', nombre: 'Instagram', estado: 'demo', accion: null }, { canal: 'facebook', nombre: 'Facebook', estado: 'demo', accion: null }, { canal: 'web', nombre: 'Chat de tu web', estado: 'demo', accion: null }] } });
  const plan = () => ({ plan: planAB(), plan_etiqueta: 'Digital Whisper (demo)', plan_tope: true, consumo: consumoAB(), almacenamiento: almAB(), planes: PLANES.filter((p) => !p.gratis), pagos: [], tarifa: TARIFA, pagos_modo: 'pruebas', avisos: [], transferencia: null, paddle: false, proveedor: 'manual' });
  const r = await montar(page, { rol, sesion, pedidos, cambios: {
    cuenta: { inicio: ini, plan, conexiones: { conexiones: ini.conexiones, lectura_web: null, ventana_segura: null }, ...(cambios.cuenta || {}) },
    panel: { ...qa.manejar, marcas: { marcas: MARCAS_AB.map((m) => ({ marca: m })), uso: [], yo: 'u:21' }, ...(cambios.panel || {}) },
    api: cambios.api || {} } });
  return { ...r, qa };
}

// ---------- Cuenta «tu»: Esencial, de tú, una marca ----------
const EQUIPO_TU = [{ id: 7, nombre: 'Ana Pérez', rol: 'dueno' }, { id: 8, nombre: 'Luis Mora', rol: 'admin' }];
const consumoTu = (extra = {}) => ({ ...consumoBase(), usados: 820, total: 1000, restantes: 180, pct: 82, nivel: 'cerca', reinicia: finMes(), proyeccion: 1150,
  por_tipo: [{ tipo: 'respuesta', cantidad: 512, creditos: 512 }, { tipo: 'pieza', cantidad: 60, creditos: 180 }, { tipo: 'historia', cantidad: 28, creditos: 28 }, { tipo: 'imagen_ia', cantidad: 20, creditos: 100 }],
  por_canal: { whatsapp: 401, instagram: 111 }, por_dia: porDia(9, [70, 96, 82, 110, 120, 90, 85, 101, 66]), ...extra });
const planTu = () => ({ plan: 'esencial', nombre: 'Esencial', estado: 'activa', gratis: false, limites: { voz: false, tanda: true, canales: 2, publicar: true, usuarios: 5, creditos_mes: 1000, almacenamiento_mb: 5000 },
  periodo_desde: dia(-9), periodo_hasta: dia(21), proximo_cobro: dia(21), precio_mes_usd: 59, cancelar_al_final: false, metodo: { marca: 'Visa', ultimos4: '4242' }, plan_pedido: null,
  facturacion: { razon_social: 'Café Prueba S.A.', ruc: '', correo: 'ana@cafeprueba.test', direccion: '' } });
const almTu = () => ({ bytes: 1300 * 1048576, limite_bytes: 5000 * 1048576, pct: 26, nivel: 'ok', archivos: 40, externos: 0 });

export async function cuentaTu(page, { rol = 'dueno', cambios = {}, pedidos = [], sesion = true, consumo = {} } = {}) {
  const qa = quienAtiende({ marcas: [''], equipo: EQUIPO_TU, rol, reglas: [{ marca: '', tipo: 'queja_grave', usuario_id: 7, nombre: 'Ana Pérez' }] });
  // Los textos de los canales son los que manda cuenta-cliente (en inglés los traduce cuenta/en.js).
  const cx = [
    { canal: 'whatsapp', nombre: 'WhatsApp', estado: 'conectado', detalle: '+593 99 000 4412 · sigues usando tu app de WhatsApp Business', accion: null },
    { canal: 'instagram', nombre: 'Instagram', estado: 'conectado', detalle: '@cafeprueba · comentarios cada 2 minutos', accion: null },
    { canal: 'facebook', nombre: 'Página de Facebook', estado: 'sin_conectar', detalle: null, accion: 'conectar', modo: 'boton', nota: 'Conecta tu página y su Instagram para investigar tu mercado. Meta te muestra los permisos y tú eliges la página.' },
    { canal: 'web', nombre: 'Chat en tu web', estado: 'sin_conectar', detalle: null, accion: 'codigo', modo: 'codigo' },
  ];
  const ini = inicioBase({ rol, extra: { plan: planTu(), plan_etiqueta: 'Plan Esencial', plan_tope: false, consumo: consumoTu(consumo), almacenamiento: almTu(), conexiones: cx } });
  const plan = () => ({ plan: planTu(), plan_etiqueta: 'Plan Esencial', plan_tope: false, consumo: consumoTu(consumo), almacenamiento: almTu(), planes: PLANES, tarifa: TARIFA, pagos_modo: 'pruebas', avisos: [], paddle: false, proveedor: 'paddle', transferencia: { activa: true, deuna: true },
    pagos: [{ id: 2, confirmado: dia(-9), creado: dia(-9), periodo_desde: dia(-9), periodo_hasta: dia(21), estado: 'aprobado', total_usd: 67.85, proveedor: 'transferencia', factura: { numero: '001-001-000000123', url: null } },
      { id: 1, confirmado: dia(-39), creado: dia(-39), periodo_desde: dia(-39), periodo_hasta: dia(-9), estado: 'aprobado', total_usd: 67.85, proveedor: 'transferencia', factura: { numero: '001-001-000000098', url: null } }] });
  const r = await montar(page, { rol, sesion, pedidos, cambios: {
    cuenta: { inicio: ini, plan, conexiones: { conexiones: cx, lectura_web: null, ventana_segura: null }, ...(cambios.cuenta || {}) },
    panel: { ...qa.manejar, ...(cambios.panel || {}) },
    api: cambios.api || {} } });
  return { ...r, qa };
}

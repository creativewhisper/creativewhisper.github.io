// Datos y servidores simulados para el recorrido de cliente nuevo (recorrido.mjs, Fase 9 · 5-dic-2026).
// Una cuenta ficticia completa («Café Prueba»): nada sale a ningún servidor real y no se usa ninguna clave.
// El panel de escucha usa los mismos datos de las pruebas de la Fase 3 (sentimiento-datos.mjs).
import { servidor as servidorEscucha, datosDemo } from './sentimiento-datos.mjs';

export const IMG = 'https://ejemplo.test/';
const H = 3600e3;
const dia = (n) => { const d = new Date(Date.now() - 5 * H); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const en = (n, h) => new Date(`${dia(n)}T${h}:00-05:00`).toISOString();
const hace = (min) => new Date(Date.now() - min * 60000).toISOString();
const TOK = 'b'.repeat(32);

// Una imagen de relleno por nombre (un color y su nombre): así las capturas se leen.
export function imagen(url) {
  const n = decodeURIComponent(url.split('/').pop().split('?')[0]).replace(/\.[a-z]+$/, '');
  const tono = [...n].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 360, 7), alto = /hist|reel|vert/.test(n) ? 1600 : 1125;
  return { contentType: 'image/svg+xml', body: `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="${alto}" viewBox="0 0 900 ${alto}"><rect width="900" height="${alto}" fill="hsl(${tono} 45% 62%)"/><circle cx="450" cy="${alto / 2}" r="190" fill="hsl(${tono} 55% 42%)"/><text x="450" y="${alto / 2 + 16}" font-family="Arial" font-size="46" font-weight="700" fill="#fff" text-anchor="middle">${n.slice(0, 18)}</text></svg>` };
}

export const consumo = (extra = {}) => ({ usados: 180, total: 600, restantes: 420, pct: 30, nivel: 'ok', reinicia: dia(26), proyeccion: 540, ...extra });
const conexiones = () => [
  { canal: 'whatsapp', nombre: 'WhatsApp', estado: 'conectado', detalle: 'Responde en el •••• 4412.', accion: null },
  { canal: 'instagram', nombre: 'Instagram', estado: 'conectado', detalle: '@cafeprueba', accion: null },
  { canal: 'facebook', nombre: 'Facebook', estado: 'sin_conectar', nota: 'Para publicar también en tu página.', accion: 'conectar' },
  { canal: 'web', nombre: 'Chat de tu web', estado: 'sin_conectar', accion: 'conectar' },
  { canal: 'drive', nombre: 'Google Drive', estado: 'sin_conectar', accion: 'conectar', modo: 'boton' },
];
export const inicio = ({ rol = 'dueno', via = 'sesion', extra = {} } = {}) => ({
  cuenta: { id: 'c1', nombre: 'Café Prueba', etapa: 'activa', slug: 'cafe-prueba', asistente: 'Taka', idioma: 'es', marca: { colores: { principal: '#0A0908', acento: '#F5A300' } } },
  usuario: { id: 7, nombre: 'Ana Pérez', correo: 'ana@cafeprueba.test', rol, via, clave: true },
  plan: { plan: 'pro', nombre: 'Pro', limites: { creditos_mes: 600, canales: 3, almacenamiento_mb: 2048, usuarios: 3 } }, plan_etiqueta: 'Plan Pro',
  conexiones: conexiones(), panel: { token: TOK }, consumo: consumo(), almacenamiento: { bytes: 310 * 1048576, limite_bytes: 2048 * 1048576, pct: 15, nivel: 'ok', externos: 0 },
  resumen: { mensajes_7d: 64, casos_abiertos: 2, graves_7d: 1 }, avisos: [], cuentas: [],
  pasos: [{ clave: 'alta', texto: 'Cuéntanos de tu negocio', hecho: true, pestana: 'alta' }, { clave: 'canal', texto: 'Conecta tu WhatsApp o tu Instagram', hecho: true, pestana: 'conexiones' }, { clave: 'foto', texto: 'Ponle nombre y foto a tu asistente', hecho: false, pestana: 'ajustes' }, { clave: 'archivos', texto: 'Sube o conecta tus fotos y videos', hecho: true, pestana: 'archivos' }],   // los mismos textos del servidor
  ...extra,
});
const arranque = () => ({ terminado: true, paso: 6, canal_conectado: true, objetivo: 'todo', adn: null, marca: { nombre: 'Café Prueba', colores: { principal: '#0A0908', acento: '#F5A300' }, logo: null }, muestras: [], ia: { mcp: 'https://ejemplo.test/mcp' },
  pasos: [{ clave: 'marca', hecho: true, a: 'marca' }, { clave: 'fotos', hecho: true, a: 'marca' }, { clave: 'instagram', hecho: true, a: 'canales' }, { clave: 'semana', hecho: true, a: 'semana' }, { clave: 'whatsapp', hecho: false, a: 'canales' }] });
const arranqueNuevo = () => ({ ...arranque(), terminado: false, paso: 1, objetivo: null, canal_conectado: false, pasos: arranque().pasos.map((p) => ({ ...p, hecho: false })) });
const semana = () => ({ puede_cambiar: true, max: { posts_semana: 7, historias_dia: 2, historias_finde: 3, reels_semana: 1 }, prevision: { tarifa: { pieza: 3, historia: 1, reel_voz: 25 }, restantes: 420 }, tanda: { dia: 6, hora: 9 },
  cantidades: { posts_semana: 5, historias_dia: 1, historias_finde: 2, reels_semana: 0 }, horas: { posts: ['13:00', '19:00'], historias: ['08:30'], historias_finde: ['08:30', '18:00'] }, mezcla: { producto: 3, promo: 1, comunidad: 1 },
  tono: 'De tú, cercano, con humor.', nunca_decir: ['No prometer efectos sobre la salud.'], redes: { facebook: false, tiktok: false }, cierre: { activo: true, reservas: true, guardadas: 2 }, referencia: null });
const archivos = () => [
  { id: 1, tipo: 'recorte', titulo: 'lata-pina-frente', nombre: 'Lata piña · frente', en_uso: 2, url: IMG + 'lata-pina.png', origen: 'cw' },
  { id: 2, tipo: 'recorte', titulo: 'IMG_2231', nombre: 'Producto 2', en_uso: 0, url: IMG + 'producto-2.png', origen: 'cw' },
  { id: 3, tipo: 'fondo', titulo: 'fondo-madera', nombre: 'Fondo madera', en_uso: 0, url: IMG + 'fondo-madera.png', origen: 'cw' },
  { id: 4, tipo: 'foto', titulo: 'terraza', nombre: 'Terraza', en_uso: 0, url: IMG + 'terraza.jpg', origen: 'cw' },
  { id: 5, tipo: 'foto', titulo: 'barra', nombre: 'Barra', en_uso: 1, url: IMG + 'barra.jpg', origen: 'drive' },
  { id: 6, tipo: 'video', titulo: 'apertura', nombre: 'Apertura', en_uso: 0, url: null, origen: 'cw' },
  { id: 7, tipo: 'foto', titulo: 'equipo', nombre: 'Equipo', en_uso: 0, url: IMG + 'equipo.jpg', origen: 'cw' },
  { id: 8, tipo: 'foto', titulo: 'latte', nombre: 'Latte', en_uso: 0, url: IMG + 'latte.jpg', origen: 'cw' },
];
const marca = () => ({ puede_cambiar: true, marca: { estilo: { plantilla: 'ritmo', fuentes: { titulo: 'anton', texto: 'space_grotesk', dato: 'space_mono' }, paleta: { a: '#0a0908', b: '#f5a300', tinta: '#0e0e0e', papel: '#f3eee4' }, etiqueta: 'CAFÉ PRUEBA', web: 'cafeprueba.test', sello: '', usuario: '@cafeprueba' }, colores: { principal: '#0a0908', acento: '#f5a300' }, logo: IMG + 'logo.png', logo_claro: null },
  fuentes: { anton: { nombre: 'Anton', uso: ['titulo'] }, poppins: { nombre: 'Poppins', uso: ['titulo', 'texto'] }, space_grotesk: { nombre: 'Space Grotesk', uso: ['texto'] }, space_mono: { nombre: 'Space Mono', uso: ['dato'] } },
  recortes: archivos().filter((a) => a.tipo === 'recorte').map((a) => ({ id: a.id, titulo: a.titulo, url: a.url, transparente: true })), fondos: [{ id: 3, titulo: 'fondo-madera', url: IMG + 'fondo-madera.png' }], fotos: 4 });
const estado = () => ({ publica: true, reservas: 2, por_que_no: null, proximas: [{ codigo: 'lun-1', titulo: 'Sí hacemos envíos', cuando: en(1, '13:00') }, { codigo: null, titulo: 'Viernes de piña', cuando: en(3, '19:00') }],
  no_salieron: [{ codigo: 'mar-2', titulo: 'Promo de la semana', por_que: 'Instagram no aceptó la imagen. La volvimos a preparar: apruébala otra vez.' }],
  canales: [{ canal: 'instagram', nombre: 'Instagram', detalle: '@cafeprueba', estado: 'conectado' }, { canal: 'whatsapp', nombre: 'WhatsApp', detalle: '•••• 4412', estado: 'conectado' }, { canal: 'facebook', nombre: 'Facebook', detalle: 'Sin conectar', estado: 'sin_conectar' }] });
const plan = () => ({ consumo: { ...consumo(), por_dia: Array.from({ length: 5 }, (_, i) => ({ dia: dia(i - 4), creditos: [22, 41, 35, 50, 32][i] })), por_tipo: [{ tipo: 'respuesta', cantidad: 96, creditos: 96 }, { tipo: 'pieza', cantidad: 18, creditos: 54 }, { tipo: 'imagen_ia', cantidad: 6, creditos: 30 }], por_canal: { whatsapp: 71, instagram: 25 } },
  plan: { plan: 'pro', nombre: 'Pro', estado: 'activo', periodo_hasta: dia(26), limites: { creditos_mes: 600, canales: 3, almacenamiento_mb: 2048, usuarios: 3 }, facturacion: { razon_social: 'Café Prueba S.A.', ruc: '', correo: 'ana@cafeprueba.test', direccion: '' } },
  almacenamiento: { bytes: 310 * 1048576, limite_bytes: 2048 * 1048576, pct: 15, nivel: 'ok' }, tarifa: [{ tipo: 'respuesta', creditos: 1 }, { tipo: 'respuesta_voz', creditos: 3 }, { tipo: 'pieza', creditos: 3 }, { tipo: 'historia', creditos: 1 }, { tipo: 'reel_voz', creditos: 25 }, { tipo: 'ideas', creditos: 5 }],
  planes: [{ clave: 'esencial', nombre: 'Esencial', precio_mes_usd: 49, limites: { creditos_mes: 300, canales: 2, almacenamiento_mb: 1024, usuarios: 2, tanda: false } }, { clave: 'pro', nombre: 'Pro', precio_mes_usd: 99, limites: { creditos_mes: 600, canales: 3, almacenamiento_mb: 2048, usuarios: 3 } }, { clave: 'empresas', nombre: 'Empresas', precio_mes_usd: null, contratable: false, precio_desde_usd: 600, limites: {} }],
  pagos: [{ confirmado: dia(-4), periodo_desde: dia(-4), periodo_hasta: dia(26), estado: 'aprobado', total_usd: 113.85, proveedor: 'transferencia', factura: { numero: '001-001-000000123', url: null } }], transferencia: { activa: true, deuna: true }, paddle: false, pagos_modo: 'pruebas' });
const ajustes = () => ({ asistente: { nombre: 'Taka', saludo: '¡Hola! ¿En qué te ayudo?', foto: null }, marca: { logo: null, colores: { principal: '#0A0908', acento: '#F5A300' } }, puede_equipo: true,
  equipo: [{ id: 7, nombre: 'Ana Pérez', correo: 'ana@cafeprueba.test', rol: 'dueno' }, { id: 8, nombre: 'Luis Mora', correo: 'luis@cafeprueba.test', rol: 'admin' }, { id: 9, nombre: 'Sofía Vera', correo: 'sofia@cafeprueba.test', rol: 'lector' }] });
const contenido = () => ({ piezas: { posts_semana: 5, historias_dia: 1, reels_semana: 0, max: { posts_semana: 7, historias_dia: 2, reels_semana: 1 } }, prevision: { tarifa: { pieza: 3, historia: 1, reel_voz: 25 }, restantes: 420, proxima_tanda: en(2, '09:00') }, voz: '', voces: [{ id: 'v1', nombre: 'Camila' }], muestra: [] });

// Las piezas de la semana: de las cuatro procedencias, con una historia, un carrusel, una aprobada y una en ajuste.
export const posts = () => [
  { id: 801, lote: dia(1), formato: 'Post', red: 'Instagram', titulo: 'Sí hacemos envíos', origen: 'tanda', clase: 'post', estado: 'por_revisar', version: 1, programar_en: en(1, '13:00'), slides: [IMG + 'envios.jpg'], texto: 'Sí, hacemos envíos a domicilio en todo Quito de lunes a sábado. Escríbenos por WhatsApp con tu dirección y te lo llevamos hoy mismo.', hashtags: ['#Quito'],
    senal: { id: 'S1', tipo: 'pregunta', tema: 'envío y entrega', n: 3, personas: 3, canales: ['whatsapp', 'instagram'], mensaje_ids: [1, 2] }, por_que: '3 personas preguntaron sobre «envío y entrega».', codigo: 'lun-1', comentarios: 1 },
  { id: 802, lote: dia(1), formato: 'Carrusel', red: 'Instagram', titulo: 'Tres formas de pedir tu café', origen: 'manual', clase: 'post', estado: 'por_revisar', version: 1, programar_en: en(2, '13:00'), slides: [IMG + 'carrusel-1.jpg', IMG + 'carrusel-2.jpg', IMG + 'carrusel-3.jpg'], texto: 'Tres formas de pedir. [confirmar: precio de la caja de 12]', confirmar: ['precio de la caja de 12'], hashtags: [],
    senal: { id: 'MERCADO', tipo: 'mercado', tema: 'formas de pedir', enlace: 'https://www.instagram.com/p/AbC1/' }, mercado: true, por_que: 'Idea tomada de una publicación que funcionó en tu mercado.' },
  { id: 803, lote: dia(1), formato: 'Post', red: 'Instagram', titulo: 'Viernes de piña', origen: 'manual', clase: 'post', estado: 'por_revisar', version: 1, programar_en: en(3, '19:00'), slides: [IMG + 'pina-a.jpg'], texto: 'Viernes de piña.', hashtags: [], senal: { id: 'PEDIDO', tipo: 'pedido' }, por_que: 'Lo pediste tú.', opcion: { grupo: 'o90', n: 1, de: 2 } },
  { id: 804, lote: dia(1), formato: 'Post', red: 'Instagram', titulo: 'Viernes de piña', origen: 'manual', clase: 'post', estado: 'por_revisar', version: 1, programar_en: en(3, '19:00'), slides: [IMG + 'pina-b.jpg'], texto: 'Viernes de piña.', hashtags: [], senal: { id: 'PEDIDO', tipo: 'pedido' }, por_que: 'Lo pediste tú.', opcion: { grupo: 'o90', n: 2, de: 2 } },
  { id: 805, lote: dia(1), formato: 'Historia', red: 'Instagram', titulo: 'Buenos días', origen: 'tanda', clase: 'historia', estado: 'por_revisar', version: 1, programar_en: en(1, '08:30'), slides: [IMG + 'hist-dias.jpg'], texto: '', hashtags: [], senal: { id: 'BASE', tipo: 'base', tema: 'información de la empresa' }, por_que: 'Información de tu negocio.', codigo: 'S-lun-1' },
  { id: 806, lote: dia(1), formato: 'Post', red: 'Instagram', titulo: 'Horario de diciembre', origen: 'tanda', clase: 'post', estado: 'aprobado', version: 1, programar_en: en(4, '13:00'), slides: [IMG + 'horario.jpg'], texto: 'En diciembre abrimos de 8:00 a 20:00.', hashtags: [], senal: { id: 'BASE', tipo: 'base' }, por_que: 'Información de tu negocio.', codigo: 'jue-1' },
  { id: 807, lote: dia(1), formato: 'Post', red: 'Instagram', titulo: 'Sin azúcar también', origen: 'tanda', clase: 'post', estado: 'ajuste', version: 2, programar_en: en(5, '13:00'), slides: [IMG + 'sin-azucar.jpg'], texto: 'Opciones sin azúcar.', comentario: 'Que la foto sea más clara.', hashtags: [], senal: { id: 'S2', tipo: 'pregunta', tema: 'opciones sin azúcar', n: 2, personas: 2, canales: ['whatsapp'], mensaje_ids: [5] }, por_que: '2 personas preguntaron por opciones sin azúcar.', codigo: 'vie-1' },
];
const HORAS = { base: 'resultados', medidas: 5, general: '19:00', dias: {}, texto: 'Lo que publicaste a las 19:00 llegó a 1,6× tu promedio (3 publicaciones, de 5 medidas).', aprendido: 'Lo que funcionó: formato Carrusel (1,5× tu promedio).' };
const avisos = () => [
  { id: 1, tipo: 'por_aprobar', nivel: 'atencion', titulo: '6 posts por aprobar', texto: 'De tu gente, tu mercado y tu pedido. Nada sale sin que lo apruebes.', cantidad: 6, destino: { v: 'aprobar', post: 801 }, url: '/panel/#/aprobar?pz=801', actualizado: hace(3), leido: false },
  { id: 2, tipo: 'caso', nivel: 'urgente', titulo: 'Queja nueva: el pedido llegó frío', texto: 'Por WhatsApp, hace media hora.', cantidad: 1, destino: { v: 'casos', caso: 31 }, url: '/cuenta/#panel?caso=31', actualizado: hace(30), leido: false },
  { id: 3, tipo: 'creditos', nivel: 'info', titulo: 'Vas en el 30 % de tus créditos', texto: 'A este ritmo te alcanzan para todo el mes.', cantidad: 1, destino: { v: 'plan' }, url: '/cuenta/#plan', actualizado: hace(2000), leido: true },
];
const POR_QUE = { 801: { id: 801, mensajes: [{ i: 1, c: 'instagram', t: hace(180), x: '¿Hacen envíos a domicilio en Quito?', k: 'consulta', f: 'interes' }, { i: 2, c: 'whatsapp', t: hace(1200), x: 'Hola, ¿tienen envío a domicilio?', k: 'consulta', f: 'interes' }], inspiracion: null },
  802: { id: 802, mensajes: [], inspiracion: { de: 'mercado', enlace: 'https://www.instagram.com/p/AbC1/', cuenta: 'cafegrande', tipo: 'carrusel', vistas: null, me_gusta: 5363, comentarios: 110, seguidores: 114801, portada: null, por_que: 'Enseña algo útil en tres pasos.', gancho: 'Tres formas de…' } } };
const REELS = { mercado: true, reels: [{ id: 33, enlace: 'https://www.instagram.com/reel/AbC2/', cuenta: 'cafegrande', vistas: 1489135, seguidores: 114801, alcance: 12.9, portada: null, tema: 'el café de la mañana', gancho: 'Así empieza tu día' }], ideas: [{ id: 7, titulo: 'El bajón de las 3', gancho: 'Lo que tomas a las 3 de la tarde', enlace: null }] };
const escalar = () => ({ puedo: { editar: true, whatsapp: true }, yo: { usuario_id: 7 }, marcas: [''], aprender: 'proponer', seguimiento_horas: 4, ultimos_30: { escalados: 5, respondidos: 3, aprendidos: 2 },
  equipo: [{ id: 7, nombre: 'Ana Pérez' }, { id: 8, nombre: 'Luis Mora' }], reglas: [{ marca: '', tipo: 'queja', usuario_id: 8, nombre: 'Luis Mora', whatsapp: null }],
  tipos: [{ id: 'queja_grave', nombre: 'Queja grave', ayuda: 'Algo urgente: un riesgo, un cobro mal hecho, alguien muy molesto.' }, { id: 'queja', nombre: 'Otras quejas', ayuda: 'Un reclamo que se puede atender en el día.' }, { id: 'pregunta', nombre: 'Pregunta que el chat no resuelve', ayuda: 'El asistente no tiene el dato o la persona pide hablar con alguien.' }],
  whatsapp: { conectado: true, plantillas: 'sin_enviar', encendido: false, activo: false, puede_encender: false } });

const pubMercado = (id, extra = {}) => ({ id, cuenta: 'cafegrande', hashtag: null, enlace: `https://www.instagram.com/p/AbC${id}/`, tipo: 'IMAGE', publicado: hace(4000), me_gusta: 5363, comentarios: 110, vistas: null, seguidores: 114801, puntaje: 48.6, dia: 'viernes', hora: 13, portada: `https://scontent.cdninstagram.com/v/p${id}.jpg`,
  analisis: { formato: 'foto', tema: 'café de especialidad', gancho: 'Así empieza tu día', por_que: 'Una sola idea, bien iluminada y con el producto al centro.', escena: 'Una taza sobre una mesa de madera, luz de la mañana.' }, ...extra });
const mercado = {
  estado: () => ({ activo: true, imagenes: true, permiso_fotos: true, ideas: true, referencias: true, cuentas: ['cafegrande', 'tostadores'], hashtags: ['cafedeespecialidad'], sugeridas: ['otrocafe'], productos: [{ id: 1, nombre: 'Lata piña · frente', url: IMG + 'lata-pina.png' }, { id: 2, nombre: 'Producto 2', url: IMG + 'producto-2.png' }],
    tarifa: { imagen_ia: 4, pieza: 3, investigacion: 10, ideas: 2 }, limite: { cuentas: 8 }, creditos: consumo(), ultima: { estado: 'lista', creado: hace(900), cuentas: 2, posts: 38, avisos: [], cruce: { sin_escucha: false, cruces: [{ mercado: 'Gustan las recetas en tres pasos.', clientes: 'Te preguntan cómo pedir y si hay envío.', oportunidad: 'Un carrusel «Tres formas de pedir» con tu envío a domicilio.' }] } } }),
  ranking: () => ({ dias: 7, total: 3, cuentas: [pubMercado(11), pubMercado(12, { tipo: 'CAROUSEL_ALBUM', laminas: 4, puntaje: 31.2 }), pubMercado(13, { tipo: 'VIDEO', vistas: 1489135, analisis: null, cuenta: 'tostadores' })], hashtags: [pubMercado(14, { cuenta: null, hashtag: 'cafedeespecialidad', analisis: null })] }),
  recreadas: () => ({ referencias: [], hay_mas: false, recreadas: [
    { id: 92, creado: hace(500), estado: 'en_cola', post: 802, titulo: 'Tres formas de pedir tu café', texto: 'Tres formas de pedir.', url: IMG + 'carrusel-1.jpg', fuente: 'mercado', laminas: 3 },
    { id: 93, creado: hace(300), estado: 'descartada', post: null, motivo: 'El control de calidad la descartó.', titulo: 'Taza en la terraza', texto: null, url: IMG + 'descartada.jpg', fuente: 'mercado', laminas: 1, revision: { motivo: 'La taza se ve pegada: casi no tiene sombra.', notas: { forma: 7, logo: 5, integracion: 4 }, intrusos: false, entera: true, consejos: ['Sube fotos de tu producto desde varios ángulos, con buena luz y fondo liso.'] } }] }),
  // Cuatro ideas del día: la fila se desliza y así el recorrido ve si algo ensancha la página.
  ideas: () => ({ activo: true, dia: dia(0), motivo: null, ideas: [1, 2, 3, 4].map((o) => ({ id: 60 + o, orden: o, estado: 'nueva', imagen_id: null, titulo: ['Tres formas de pedir', 'El café de la tarde', 'Detrás de la barra', 'Sin azúcar también'][o - 1], formato: o === 1 ? 'carrusel' : 'foto', gancho: 'pregunta directa', tema: 'café', por_que: 'Tu publicación del latte tuvo 120 me gusta.', propuesta: 'Muestra el pedido paso a paso, con tu envío a domicilio.',
    fuente: { enlace: 'https://www.instagram.com/p/Propia' + o + '/', publicado: hace(60 * 24 * 12), tipo: 'foto', me_gusta: 120, comentarios: 8 } })) }),
  gustos: () => ({ gustos: { le_gusta: ['Historias cortas con un dato claro', 'Promos con el precio a la vista'], evita: ['Posts largos con cierre genérico'], basado_en: 24, actualizado: hace(600),
    resultados: { medidos: 5, posts: [{ id: 700, titulo: 'El latte de la casa', veredicto: 'funciono', alcance: 4200, rel_alcance: 1.6, guardados: 61, compartidos: 22, comentarios: 14, portada: IMG + 'latte.jpg', tema: 'producto', formato: 'Carrusel' }], haz_mas: [{ tipo: 'formato', valor: 'Carrusel', rel: 1.5 }], evita: [{ tipo: 'tema', valor: 'frases del día', rel: 0.6 }] } } }),
  crear_opciones: () => ({ ia: true, permiso_fotos: true, ruta: 'escena', max_refs: 2, max_opciones: 3, max_fotos: 10, tarifa: { pieza: 3, imagen_ia: 4 }, creditos: consumo(), productos: [{ id: 1, nombre: 'Lata piña · frente', url: IMG + 'lata-pina.png' }, { id: 2, nombre: 'Producto 2', url: IMG + 'producto-2.png' }],
    por_revisar: [{ id: 160, titulo: 'Taza en la terraza', descripcion: 'Una taza al atardecer', revision: { url: IMG + 'descartada.jpg', motivo: 'Se ve pegada, con poca sombra.', notas: { integracion: 5 }, intrusos: false, entera: true, consejos: ['Describe mejor la escena.'] } }] }),
};

// Lo que una prueba quiere cambiar: { cuenta: { accion: json | (cuerpo) => json }, panel: {…}, mercado: {…} }. Un valor
// { __status, json } responde con ese código.
const resolver = (mapa, accion, cuerpo, base) => { const x = mapa && (typeof mapa[accion] === 'function' ? mapa[accion](cuerpo, base) : mapa[accion]); return x !== undefined ? x : base; };
const responder = (r, j) => (j && j.__status ? r.fulfill({ status: j.__status, json: j.json ?? {} }) : r.fulfill({ json: j ?? {} }));

// Monta la cuenta simulada en una página. `pedidos` junta lo que la página pidió, en orden.
export async function montar(page, { rol = 'dueno', via = 'sesion', nuevo = false, sesion = false, cambios = {}, pedidos = [], demora = 0 } = {}) {
  const espera = () => (demora ? new Promise((ok) => setTimeout(ok, demora)) : null);
  await page.addInitScript(([conSesion]) => {
    try { sessionStorage.setItem('cw-cuenta-token', 'a'.repeat(32)); } catch (e) { /* sin almacenamiento */ }
    if (conSesion) { try { const b = (o) => btoa(JSON.stringify(o)).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_'), exp = Math.floor(Date.now() / 1000) + 3600;
      localStorage.setItem('cw-cuenta', JSON.stringify({ access_token: `${b({ alg: 'none' })}.${b({ sub: 'u1', exp, amr: [{ method: 'password' }] })}.x`, refresh_token: 'r', token_type: 'bearer', expires_in: 3600, expires_at: exp, user: { id: 'u1', email: 'ana@cafeprueba.test', aud: 'authenticated', app_metadata: {}, user_metadata: {} } })); } catch (e) { /* sin almacenamiento */ } }
  }, [sesion]);
  await page.route('https://ejemplo.test/**', (r) => r.fulfill(imagen(r.request().url())));
  await page.route('https://scontent.cdninstagram.com/**', (r) => r.fulfill(imagen(r.request().url())));
  await page.route('https://www.instagram.com/**', (r) => r.fulfill({ body: '<html><body style="font:16px sans-serif;padding:20px">Publicación de Instagram (simulada)</body></html>', contentType: 'text/html' }));
  await page.route('**/auth/v1/**', (r) => r.fulfill({ json: {} }));
  await page.route('**/rest/v1/**', (r) => r.fulfill({ json: [] }));
  await page.route('**/functions/v1/agente-*', (r) => r.fulfill({ json: {} }));
  await page.route('**/functions/v1/alta-cliente', (r) => r.fulfill({ json: { estado: null } }));
  await page.route('**/functions/v1/cuenta-cliente', async (r) => {
    const b = r.request().postDataJSON() || {}, a = b.accion; pedidos.push('cuenta:' + a); await espera();
    const base = a === 'inicio' ? inicio({ rol, via }) : a === 'arranque' || a === 'arranque_guardar' ? (nuevo ? arranqueNuevo() : arranque()) : a === 'panel_token' ? { token: TOK } : a === 'consumo' ? { consumo: consumo() }
      : a === 'semana' ? semana() : a === 'marca' ? marca() : a === 'archivos' ? { archivos: archivos(), almacenamiento: inicio().almacenamiento } : a === 'conexiones' ? { conexiones: conexiones(), lectura_web: null, ventana_segura: null }
      : a === 'fotos_permiso' ? { disponible: true, permiso: true, por: 'Ana Pérez', en: hace(5000) } : a === 'estado' ? estado() : a === 'marca_vista' ? { imagen: IMG + 'vista-marca.jpg' } : a === 'plan' ? plan() : a === 'ajustes' ? ajustes()
      : a === 'privacidad' ? { ok: true, gestionada: true } : a === 'contenido' ? contenido() : a === 'datos_descargar' ? { ok: true, url: IMG + 'datos.json', nombre: 'datos-cafe-prueba.json', filas: 120, incompleto: false }
      : a === 'datos_borrar' ? (b.paso === 'confirmar' ? { ok: true, paso: 'hecho', registro: 7 } : { ok: true, paso: 'pedir', ficha: 'f'.repeat(12), escribe: 'Café Prueba', vale_minutos: 15 }) : a === 'agente' || a === 'agente_publico' ? { texto: 'Claro: te explico.' } : {};
    return responder(r, resolver(cambios.cuenta, a, b, base));
  });
  await page.route('**/functions/v1/api-cliente', async (r) => { const b = r.request().postDataJSON() || {}; pedidos.push('api:' + b.accion);
    return responder(r, resolver(cambios.api, b.accion, b, b.accion === 'ia_inicio' ? { puede_cambiar: true, admite: { ok: true }, mcp: 'https://ejemplo.test/mcp', limite_por_minuto: 60, permisos: ['panel:leer', 'contenido:leer', 'contenido:aprobar', 'contenido:pedir_cambios', 'casos:gestionar', 'creditos:leer', 'canales:leer', 'canales:conectar'],
      conexiones: [{ id: 3, nombre: 'Claude', estado: 'activa', tipo: 'oauth', prefijo: null, creada_por: 'Ana Pérez', creado: hace(9000), vence: null, ultimo_uso: hace(200), permisos: ['panel:leer', 'contenido:leer'] }], registro: [{ creado: hace(200), conexion: 'Claude', ok: true, resumen: 'Pidió un cambio en «Viernes de piña».' }] } : {})); });
  await page.route('**/functions/v1/mercado-cliente', async (r) => { const b = r.request().postDataJSON() || {}; pedidos.push('mercado:' + b.accion); await espera(); return responder(r, resolver(cambios.mercado, b.accion, b, mercado[b.accion] ? mercado[b.accion](b) : {})); });
  // panel-cliente: el servidor de la Fase 3 (datos, familias, aprende…) más lo de Studio, la campana, las marcas y «Quién atiende».
  const esc = servidorEscucha({ datos: datosDemo(), posts: posts(), yo: { rol, nombre: 'Ana Pérez', puede_editar: rol !== 'lector', puede_aprobar: rol === 'dueno' },
    manejar: (a, b) => { pedidos.push('panel:' + a);
      const base = a === 'posts' ? { posts: posts(), horas: HORAS, cierre: { activo: true, plazo: en(2, '22:00'), con_reservas: true, reservas: 2, hora_reserva: '19:00' }, redes_conectadas: true, producciones: [], yo: { rol, nombre: 'Ana Pérez', puede_editar: rol !== 'lector', puede_aprobar: rol === 'dueno' } }
        : a === 'avisos' || a === 'avisos_leer' ? { avisos: avisos(), no_leidos: 2, yo: { rol, nombre: 'Ana Pérez' }, push: { disponible: false } } : a === 'marcas' ? { marcas: [], uso: [], yo: 'u:7' } : a === 'reels' ? REELS : a === 'por_que' ? (POR_QUE[b.id] || { id: b.id, mensajes: [] })
        : a === 'comentarios' ? { comentarios: b.post === 801 ? [{ id: 1, tipo: 'comentario', autor: 'Luis Mora', rol: 'admin', texto: 'Me gusta. ¿Ponemos el horario?', creado: hace(90), mio: false }] : [], propuesta: null, yo: { rol, nombre: 'Ana Pérez', puede_editar: true, puede_aprobar: rol === 'dueno' }, version: 1 }
        : a === 'escalar_ver' ? escalar() : a === 'revisar_posts' ? { ok: true, aprobados: (b.aprobar || []).length } : a === 'contenidos' ? { contenidos: [] } : a === 'medios' ? { medios: [] } : undefined;
      const x = resolver(cambios.panel, a, b, base); return x && x.__status ? { status: x.__status, json: x.json ?? {} } : x; } });
  await page.route('**/functions/v1/app-cliente', esc.responder);
  await page.route('**/functions/v1/panel-cliente', async (r) => { await espera(); return esc.responder(r); });
  return { pedidos, TOK };
}

// Lo que se mide dentro de la página (y de su marco, si lo tiene): corre igual en la página y en el panel de adentro.
export const medir = (celular) => {
  const visible = (e) => { if (!e.isConnected || (e.checkVisibility && !e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }))) return false; const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none' && Number(s.opacity) > 0.05 && !e.closest('[hidden], [aria-hidden="true"], [inert]'); };
  const enModal = document.querySelector('dialog[open]');   // con una ventana abierta, solo cuenta lo de la ventana
  const raiz = enModal || document.body;
  const nombre = (e) => (e.getAttribute('aria-label') || e.getAttribute('title') || e.innerText || e.value || e.getAttribute('alt') || e.getAttribute('placeholder') || '').replace(/\s+/g, ' ').trim();
  const de = (e) => `${e.tagName.toLowerCase()}${e.id ? '#' + e.id : ''}${e.className && typeof e.className === 'string' ? '.' + e.className.trim().split(/\s+/).slice(0, 2).join('.') : ''}`;
  const h1 = [...document.querySelectorAll('h1')].filter(visible).map((e) => e.innerText.replace(/\s+/g, ' ').trim().slice(0, 60));
  // Tamaño de toque: lo que se toca debe medir al menos 44 px en el celular (32 en la computadora). Un enlace dentro de una frase no cuenta.
  const min = celular ? 44 : 32, chicos = [];
  for (const e of raiz.querySelectorAll('a[href], button, input:not([type=hidden]), select, textarea, [role=button], [role=switch], summary, label.sel-ch, label.chk')) {
    if (!visible(e) || e.disabled || e.matches('.pz-r-mas')) continue;
    if (e.matches('a') && getComputedStyle(e).display === 'inline' && e.parentElement && e.parentElement.innerText.trim().length > e.innerText.trim().length + 12) continue;
    let r = e.getBoundingClientRect();
    if (e.matches('input[type=checkbox], input[type=radio], input[type=search]')) { const l = e.closest('label'); if (l) r = l.getBoundingClientRect(); }   // la casilla (o el buscador) se toca por su etiqueta
    if (r.height < min - 0.5 || r.width < min - 0.5) chicos.push(`${de(e)} «${nombre(e).slice(0, 28)}» ${Math.round(r.width)}×${Math.round(r.height)}`);
  }
  const sinNombre = [...raiz.querySelectorAll('button, a[href], [role=button], select, input:not([type=hidden]):not([type=file])')].filter((e) => visible(e) && !nombre(e) && !(e.id && document.querySelector(`label[for="${e.id}"]`)) && !e.closest('label')).map(de);
  const sinAlt = [...document.querySelectorAll('img')].filter((e) => visible(e) && !e.hasAttribute('alt')).map((e) => (e.getAttribute('src') || '').slice(-40));
  const sinDiferir = [...document.querySelectorAll('img')].filter((e) => visible(e) && e.getAttribute('loading') !== 'lazy' && !/^data:/.test(e.getAttribute('src') || '')).length;
  // Emojis fuera del contenido: en la navegación, los títulos, los botones y los íconos.
  const RE = /(?:\p{Extended_Pictographic}(?:️|‍\p{Extended_Pictographic})*)/gu, emojis = new Set();
  for (const e of raiz.querySelectorAll('nav, h1, h2, h3, button, a.btn, .btn, .ic, .pill, .pastilla, summary, label, .mono, .et, th, li, .aviso, .ayuda, a[target=_blank]')) { if (!visible(e)) continue; for (const m of (e.innerText || '').match(RE) || []) if (!/[©®™✓✕←→↑↓▦−＋]/.test(m)) emojis.add(m); }   // (↗ ▶ ◼ ♥ ya cuentan: en varios teléfonos salen como emoji)
  const texto = raiz.innerText || '';
  const tecnico = (texto.match(/(Cannot read|undefined|is not a function|is not defined|Unexpected token|Failed to fetch|NetworkError|TypeError|\[object Object\]|\bNaN\b|\bnull\b)[^\n]{0,60}/g) || []).slice(0, 5);
  const usted = (texto.match(/\b(usted(es)?|su cuenta|sus clientes|aquí verá(?![a-záéíóúñ])|puede ver|le ayudo|escríbanos|ingrese|revise su|haga clic)(?![a-záéíóúñ])[^\n]{0,40}/gi) || []).slice(0, 5);
  return { h1, chicos, sinNombre, sinAlt, sinDiferir, emojis: [...emojis], tecnico, usted, desborde: Math.max(0, document.documentElement.scrollWidth - window.innerWidth), alto: document.documentElement.scrollHeight, titulo: document.title };
};

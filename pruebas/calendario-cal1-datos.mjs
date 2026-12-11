// CAL1 · 11-dic-2026 · Datos de prueba del calendario del mes entero (calendario-cal1.spec.mjs y sus capturas).
// Una cuenta con tres marcas y piezas en el mes pasado (publicadas, con resultados), en este mes (por aprobar, aprobadas,
// una en ajuste, una publicada y una a la que se le pasó la fecha), en el mes que viene (programadas) y hace un año.
// Respuestas simuladas: no se llama a ningún servidor, a la IA ni a ninguna red. Nada se aprueba ni se publica.
export const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
export const IMG = 'https://ejemplo.test/';
const Q = 5 * 3600e3;
// El día de hoy en Quito, corrido n días.
export const dia = (n = 0) => { const d = new Date(Date.now() - Q); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
// El día d del mes corrido k meses desde este (k = -1: el mes pasado).
export const delMes = (k, d) => { const h = new Date(Date.now() - Q); const x = new Date(Date.UTC(h.getUTCFullYear(), h.getUTCMonth() + k, d, 12)); return x.toISOString().slice(0, 10); };
export const en = (d, h) => new Date(`${d}T${h}:00-05:00`).toISOString();
export const mesDe = (k, idioma = 'es-EC') => { const h = new Date(Date.now() - Q); return new Date(Date.UTC(h.getUTCFullYear(), h.getUTCMonth() + k, 1, 12)).toLocaleDateString(idioma, { month: 'long', year: 'numeric', timeZone: 'UTC' }); };

export const MARCAS = ['BMW', 'MINI', 'DIOR'];
const COLORES = {
  BMW: { inicial: 'B', colores: { paleta: ['#0B0D10', '#3A3F47', '#8A9099', '#C9CDD2', '#1C69D4'], acento: '#1C69D4', sobre_acento: '#FFFFFF', fondo: '#E9EEF5', avatar: '#0B0D10', sobre_avatar: '#FFFFFF' } },
  MINI: { inicial: 'M', colores: { paleta: ['#D7263D', '#7FD1B9', '#F2C230', '#2E6FDB', '#111111'], acento: '#D7263D', sobre_acento: '#FFFFFF', fondo: '#E8F7F1', avatar: '#D7263D', sobre_avatar: '#FFFFFF' } },
  DIOR: { inicial: 'D', colores: { paleta: ['#C8892B', '#B8975A', '#E8C4C0', '#F3E9DC', '#1A1414'], acento: '#B8975A', sobre_acento: '#1A1414', fondo: '#F8EDE6', avatar: '#1A1414', sobre_avatar: '#F3E9DC' } },
};
export const TEMA = { activo: true, marcas: MARCAS.map((m) => ({ marca: m, ...COLORES[m], logo: null })), todas: { logo: null } };

const base = (id, titulo, marca, estado, cuando, extra = {}) => ({ id, lote: dia(1), formato: 'Post', red: 'Instagram', titulo, origen: 'manual', clase: 'post', estado, version: 1, programar_en: cuando, slides: [`${IMG}${id}.jpg`], texto: `${titulo}.`, hashtags: [],
  senal: { id: 'PEDIDO', tipo: 'pedido' }, por_que: 'Lo pediste tú.', marca, ...extra });
const res = (alcance, interacciones) => ({ horas: 72, alcance, vistas: alcance * 2, interacciones, me_gusta: interacciones, comentarios: 3, guardados: 2, compartidos: 1, redes: [] });

export const posts = () => [
  // Hace un año
  base(901, 'Saludo de fin de año', 'BMW', 'publicado', en(delMes(-12, 10), '12:00'), { publicado_en: en(delMes(-12, 10), '12:00'), resultados: res(2100, 80) }),
  // El mes pasado: publicadas, con sus resultados
  base(911, 'Prueba de manejo del X5', 'BMW', 'publicado', en(delMes(-1, 5), '19:00'), { publicado_en: en(delMes(-1, 5), '19:00'), resultados: res(12400, 530) }),
  base(912, 'MINI en la ciudad', 'MINI', 'publicado', en(delMes(-1, 12), '13:00'), { publicado_en: en(delMes(-1, 12), '13:00'), resultados: res(8300, 310) }),
  base(913, 'Vitrina de temporada', 'DIOR', 'publicado', en(delMes(-1, 12), '18:00'), { publicado_en: en(delMes(-1, 12), '18:00'), resultados: res(4100, 150) }),
  base(914, 'Taller abierto', 'BMW', 'publicado', en(delMes(-1, 20), '10:00'), { publicado_en: en(delMes(-1, 20), '10:00'), resultados: null }),
  // Cerca de hoy
  base(921, 'Se quedó sin aprobar', 'MINI', 'por_revisar', en(dia(-1), '13:00')),
  base(922, 'Llegó el nuevo Serie 3', 'BMW', 'por_revisar', en(dia(1), '13:00'), { origen: 'tanda' }),
  base(923, 'Colores de MINI', 'MINI', 'aprobado', en(dia(2), '13:00'), { origen: 'tanda', aprobacion: { quien: 'Ana', cuando: en(dia(0), '09:00'), desde: 'panel', vigente: true } }),
  base(924, 'Regalos de diciembre', 'DIOR', 'ajuste', en(dia(2), '18:00'), { origen: 'tanda' }),
  base(925, 'Servicio en 60 minutos', 'BMW', 'por_revisar', en(dia(3), '09:00'), { origen: 'tanda' }),
  base(926, 'Historia del taller', 'BMW', 'por_revisar', en(dia(3), '11:00'), { origen: 'tanda' }),
  base(927, 'Ruta del fin de semana', 'MINI', 'por_revisar', en(dia(3), '13:00'), { origen: 'tanda' }),
  base(928, 'Accesorios originales', 'BMW', 'por_revisar', en(dia(3), '17:00'), { origen: 'tanda' }),
  base(929, 'Preguntas frecuentes', null, 'por_revisar', en(dia(3), '19:00'), { origen: 'tanda' }),
  // El mes que viene: programadas
  base(931, 'Arranca el año', 'BMW', 'aprobado', en(delMes(1, 8), '19:00'), { aprobacion: { quien: 'Ana', cuando: en(dia(0), '09:00'), desde: 'panel', vigente: true } }),
  base(932, 'Agenda de enero', 'DIOR', 'por_revisar', en(delMes(1, 15), '13:00')),
];
export const HORAS = { base: 'resultados', medidas: 5, general: '19:00', dias: {}, texto: 'Lo que publicaste a las 19:00 llegó a 1,6× tu promedio (3 publicaciones, de 5 medidas).', aprendido: '' };

function panelSim(pedidos, o) {
  return async (r) => { const b = r.request().postDataJSON() || {}; pedidos.push({ a: 'panel:' + b.accion, b });
    const lista = (o.lista || posts)();
    const j = b.accion === 'posts' ? { posts: lista, horas: HORAS, cierre: null, redes_conectadas: true, producciones: [], marcas: o.marcas === false ? [] : MARCAS }
      : b.accion === 'marcas' ? (o.marcas === false ? { marcas: [], uso: [], yo: 'u:7', tema: { activo: false } } : { marcas: MARCAS, uso: [], yo: 'u:7', tema: TEMA })
      : b.accion === 'por_que' ? { id: b.id, mensajes: [] } : b.accion === 'reels' ? { mercado: false, reels: [], ideas: [] }
      : b.accion === 'datos' ? { mensajes: [], casos: [], opiniones: [], sorteo: [], interesados: [], generado: new Date().toISOString(), cuenta: { nombre: 'Álvarez Barba', asistente: 'Asistente', config: {}, marcas: o.marcas === false ? [] : MARCAS, yo: 'u:7' } }
      : { ok: true, aprobados: (b.aprobar || []).length };
    await r.fulfill({ json: j }); };
}
const comun = async (page) => {
  page.on('dialog', (d) => { throw new Error('ventana del navegador: ' + d.message()); });
  await page.route('https://ejemplo.test/**', (r) => r.fulfill({ body: PNG, contentType: 'image/png' }));
};
// Studio → Aprobar
export async function studio(page, o = {}) {
  const pedidos = o.pedidos || [];
  await comun(page);
  await page.addInitScript(() => { sessionStorage.setItem('cw-cuenta-token', 'a'.repeat(32)); });
  await page.route('**/functions/v1/**', (r) => r.fulfill({ json: {} }));
  await page.route('**/functions/v1/cuenta-cliente', async (r) => { const b = r.request().postDataJSON() || {}; pedidos.push({ a: 'cuenta:' + b.accion, b });
    await r.fulfill({ json: b.accion === 'inicio' ? { cuenta: { nombre: 'Álvarez Barba', etapa: 'activa' }, usuario: { nombre: 'Prueba', rol: 'admin' }, plan: { nombre: 'Empresas' }, conexiones: [], panel: { token: 'b'.repeat(32) }, consumo: { total: 100, usados: 40, restantes: 60 } }
      : b.accion === 'arranque' ? { terminado: true, paso: 6, pasos: [] } : b.accion === 'panel_token' ? { token: 'b'.repeat(32) } : {} }); });
  await page.route('**/functions/v1/panel-cliente', panelSim(pedidos, o));
  await page.goto(`/panel/?lang=${o.idioma || 'es'}#/aprobar`);
  await page.locator('.pz-t').first().waitFor();
}
// Mi cuenta → Contenido (panel de escucha)
export async function contenido(page, o = {}) {
  const pedidos = o.pedidos || [];
  await comun(page);
  await page.route('**/functions/v1/**', (r) => r.fulfill({ json: {} }));
  await page.route('**/functions/v1/panel-cliente', panelSim(pedidos, o));
  await page.goto(`/escucha/${o.idioma === 'en' ? '?lang=en' : ''}#t=${'b'.repeat(32)}&contenido`);
  await page.evaluate(() => irA('contenido'));
  await page.locator('#csHerr [data-pzvista="calendario"]').waitFor();
}

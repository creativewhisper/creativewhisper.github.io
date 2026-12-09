// N4 (8-dic-2026) · El chat que hace tareas: el asistente de Studio y de Mi cuenta prepara un post o un ad. Pregunta lo que falta,
// propone con una foto de Archivos y su costo, espera el «sí» y responde con una tarjeta (miniatura y botón «Abrir en Aprobar»).
// Las respuestas del servidor se simulan con el mismo formato que devuelve cuenta-cliente (texto, tarea, tarjetas).
import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import { servidor as servidorEscucha } from './sentimiento-datos.mjs';

const T = 'b'.repeat(32), DIR = process.env.CHAT_N4_DATOS ? process.env.CHAT_N4_DATOS.replace(/\/?$/, '/') : '';   // carpeta con miniaturas reales (no se guardan en el repo)
const IMG = (n) => `https://img.prueba/${n}`;
const TAREA_POST = { tipo: 'post', marca: 'BMW', descripcion: 'evento en el showroom BMW de Cumbayá. 9 de diciembre, 19h00', formato: 'post', medio_id: 433, medio_nombre: 'iX3 · Ocean Wave Blue, frente 3/4 (estudio)', medio_tipo: 'foto', imagen_ia: false, costo: 0 };
const POST = [
  { texto: 'Con gusto. Para prepararlo necesito:\n1. ¿Qué evento es?\n2. ¿A qué hora empieza?\nMañana es miércoles 9 de diciembre, en el showroom BMW de Cumbayá.' },
  { texto: 'Le preparo un post de BMW: «Presentación del nuevo BMW iX3», miércoles 9 de diciembre a las 19h00, showroom BMW de Cumbayá.\nUso la foto «iX3 · Ocean Wave Blue, frente 3/4 (estudio)» de sus Archivos, con el texto de la marca encima.\nCosto: 0 créditos. Queda por revisar; nada se publica sin su aprobación.\n¿Lo preparo?',
    tarea: TAREA_POST, tarjetas: [{ tipo: 'foto', titulo: 'iX3 · Ocean Wave Blue, frente 3/4 (estudio)', detalle: 'BMW · Foto de Archivos', miniatura: IMG('foto-bmw.jpg') }] },
  { texto: 'Listo. La pieza quedó por revisar en Aprobar. Nada se publica hasta que usted la apruebe.', tarea: null,
    tarjetas: [{ tipo: 'pieza', titulo: 'Presentación nuevo BMW iX3 · Cumbayá', detalle: 'BMW · Post', etiqueta: 'Por revisar', miniatura: IMG('pieza-bmw.jpg'), botones: [{ texto: 'Abrir en Aprobar', ir: '#/aprobar?pz=177' }] }] },
];
const TAREA_AD = { tipo: 'ad', marca: 'MINI', pedido: 'open house de MINI del sábado 12 de diciembre', respuestas: [], borrador: { titulo: 'Open house MINI', texto: 'Este sábado…', publico: {}, objetivo: 'mensajes', destino: 'whatsapp', inicio: '2026-12-09', dias: 4, presupuesto_usd: 120 }, medio_id: 470, post_id: null, pieza_nombre: 'MINI Cooper negro · frente y rin (showroom)', listo: true };
const AD = [
  { texto: 'Le propongo este ad de MINI para el open house del sábado 12 de diciembre:\nUS$ 120 en total, US$ 30 al día × 4 días (del 9 al 12 de diciembre). A MINI le quedan US$ 200 del mes.\nPieza: la foto «MINI Cooper negro · frente y rin (showroom)» con el texto de la marca encima. Costo: 0 créditos.\n¿Lo creo? Queda por aprobar; no se lanza ni se gasta nada.',
    tarea: TAREA_AD, tarjetas: [{ tipo: 'foto', titulo: 'MINI Cooper negro · frente y rin (showroom)', detalle: 'MINI · Foto de Archivos', miniatura: IMG('foto-mini.jpg') }] },
  { texto: 'Listo. El ad quedó por aprobar en Ads, con su pieza por revisar. No se lanzó ni se gastó nada.', tarea: null,
    tarjetas: [{ tipo: 'ad', titulo: 'Open house MINI Cumbayá - sáb 12 dic', detalle: 'MINI · US$ 120 (US$ 30 al día × 4 días) · del 9 al 12 de dic', etiqueta: 'Por aprobar', miniatura: IMG('pieza-mini.jpg'),
      botones: [{ texto: 'Abrir en Ads', ir: '#/ads' }, { texto: 'Abrir la pieza en Aprobar', ir: '#/aprobar?pz=178' }, { texto: 'Fuera', ir: 'https://malo.test/' }] }] },
];

async function montar(page, respuestas, pedidos = []) {
  page.on('dialog', (d) => { throw new Error('ventana del navegador: ' + d.message()); });
  await page.addInitScript(() => { sessionStorage.setItem('cw-cuenta-token', 'a'.repeat(32)); });
  // Las miniaturas: fotos y piezas reales de la prueba en vivo si se da CHAT_N4_DATOS; si no, un cuadro de color.
  await page.route('https://img.prueba/**', (r) => { const f = DIR + r.request().url().split('/').pop();
    return DIR && fs.existsSync(f) ? r.fulfill({ contentType: 'image/jpeg', body: fs.readFileSync(f) }) : r.fulfill({ contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="500"><rect width="400" height="500" fill="#3EA398"/></svg>' }); });
  const escucha = servidorEscucha(); let n = 0;
  await page.route('**/functions/v1/**', async (r) => {
    const url = r.request().url(); let b = {}; try { b = r.request().postDataJSON() || {}; } catch (e) { /* sin cuerpo */ }
    pedidos.push({ f: url.split('/').pop(), ...b });
    if (/cuenta-cliente/.test(url)) return r.fulfill({ json: b.accion === 'inicio' ? { cuenta: { nombre: 'Álvarez Barba', etapa: 'activa', slug: 'autos' }, usuario: { nombre: 'Prueba', rol: 'dueno' }, plan: { nombre: 'Empresas' }, resumen: {}, lista: [], estado: { listo: true, pasos: [] } }
      : b.accion === 'arranque' ? { terminado: true, paso: 6, pasos: [] } : b.accion === 'panel_token' ? { token: T } : b.accion === 'conexiones' ? { conexiones: [] } : b.accion === 'agente' ? (respuestas[n++] ?? { texto: 'fin' }) : {} });
    if (/panel-cliente/.test(url) && b.accion === 'avisos') return r.fulfill({ json: { avisos: [], no_leidos: 0, yo: {}, push: { disponible: false } } });
    if (/panel-cliente/.test(url) && b.accion === 'marcas') return r.fulfill({ json: { marcas: [], uso: [], yo: 'u:1' } });
    return escucha.responder(r);
  });
  return pedidos;
}
async function decir(page, texto) {
  await page.waitForSelector('#aeAbrir', { state: 'attached' });
  if (!(await page.locator('#aeTexto').isVisible())) await page.locator('#aeAbrir:visible, #ayudaTab:visible, #navAyuda:visible').first().click();
  const antes = await page.locator('#aeMensajes .el').count();
  await page.locator('#aeTexto').fill(texto);
  await page.locator('#aeTexto').press('Enter');
  await expect(page.locator('#aeMensajes .el')).toHaveCount(antes + 1);
  await expect(page.locator('#aeMensajes .el').last()).not.toHaveText('…');
}
const foto = async (page, nombre) => { if (process.env.CAPTURAS) { await page.waitForTimeout(400); await page.screenshot({ path: `${process.env.CAPTURAS}/${nombre}-${page.viewportSize().width}.png` }); } };
const sinDesborde = async (page) => expect(await page.evaluate(() => { const m = document.querySelector('#aeMensajes'); return m.scrollWidth <= m.clientWidth + 1 && [...m.querySelectorAll('.ae-tj')].every((t) => t.getBoundingClientRect().right <= m.getBoundingClientRect().right + 1); })).toBe(true);

test('Studio · «necesito un post»: pregunta, propone con la foto y el costo, y con el sí muestra la pieza con «Abrir en Aprobar»', async ({ page }) => {
  const pedidos = await montar(page, POST);
  await page.goto('/panel/?lang=es#/inicio');
  await decir(page, 'necesito un post para mañana de un evento en el showroom BMW de Cumbayá');
  await expect(page.locator('#aeMensajes .ae-tj')).toHaveCount(0);   // todavía pregunta: no hay tarjeta
  await foto(page, 'chat-post-1-preguntas');
  await decir(page, 'Es la presentación del nuevo BMW iX3, a las 19h00');
  const propuesta = page.locator('.ae-tj[data-tarjeta="foto"]');
  await expect(propuesta).toHaveCount(1); await expect(propuesta.locator('b')).toHaveText('iX3 · Ocean Wave Blue, frente 3/4 (estudio)'); await expect(propuesta.locator('img')).toBeVisible();
  await expect(propuesta.locator('button')).toHaveCount(0);   // una propuesta no lleva botón: todavía no hay nada creado
  await expect(page.locator('#aeMensajes .el').last()).toContainText('0 créditos');
  await sinDesborde(page); await foto(page, 'chat-post-2-propuesta');
  await decir(page, 'sí, por favor');
  const ags = pedidos.filter((x) => x.accion === 'agente');
  expect(ags[0].tarea).toBeUndefined(); expect(ags[1].tarea).toBeUndefined();
  expect(ags[2].tarea).toEqual(TAREA_POST);   // el «sí» viaja con la propuesta que se hizo antes
  const pieza = page.locator('.ae-tj[data-tarjeta="pieza"]');
  await expect(pieza).toHaveCount(1); await expect(pieza.locator('em')).toHaveText('Por revisar'); await expect(pieza.locator('img')).toBeVisible();
  await expect(pieza.locator('button')).toHaveText(['Abrir en Aprobar']);
  await sinDesborde(page); await foto(page, 'chat-post-3-pieza');
  await pieza.locator('button').click();
  await expect(page).toHaveURL(/\/panel\/.*#\/aprobar$/);   // abre Aprobar con esa pieza (la dirección queda limpia)
  await decir(page, 'gracias');
  expect(pedidos.filter((x) => x.accion === 'agente')[3].tarea).toBeUndefined();   // la propuesta ya se cerró
});

test('Studio · «necesito un ad»: propone dentro del presupuesto y, con el sí, muestra el ad por aprobar con sus botones', async ({ page }) => {
  const pedidos = await montar(page, AD);
  await page.goto('/panel/?lang=es#/inicio');
  await decir(page, 'necesito un ad para el open house de MINI del sábado, US$ 120');
  await expect(page.locator('.ae-tj[data-tarjeta="foto"]')).toHaveCount(1);
  await foto(page, 'chat-ad-1-propuesta');
  await decir(page, 'sí, créelo');
  expect(pedidos.filter((x) => x.accion === 'agente')[1].tarea).toEqual(TAREA_AD);
  const ad = page.locator('.ae-tj[data-tarjeta="ad"]');
  await expect(ad.locator('em')).toHaveText('Por aprobar');
  await expect(ad.locator('button')).toHaveText(['Abrir en Ads', 'Abrir la pieza en Aprobar']);   // un botón hacia fuera de Studio no se pinta
  await expect(ad.locator('small')).toContainText('US$ 120');
  await sinDesborde(page); await foto(page, 'chat-ad-2-por-aprobar');
  await ad.locator('button').first().click();
  await expect(page).toHaveURL(/\/panel\/.*#\/ads$/);
});

test('Mi cuenta · el mismo chat prepara el post y el botón lleva a Aprobar en Studio', async ({ page }) => {
  await montar(page, POST.slice(1));
  await page.goto('/cuenta/?lang=es#inicio');
  await page.waitForSelector('#tabs:not([hidden])');
  await decir(page, 'necesito un post para mañana de la presentación del iX3 en el showroom BMW de Cumbayá, 19h00');
  await expect(page.locator('.ae-tj[data-tarjeta="foto"]')).toHaveCount(1);
  await decir(page, 'sí');
  const pieza = page.locator('.ae-tj[data-tarjeta="pieza"]');
  await expect(pieza.locator('button')).toHaveText(['Abrir en Aprobar']);
  await sinDesborde(page); await foto(page, 'chat-cuenta-pieza');
  await pieza.locator('button').click();
  await expect(page).toHaveURL(/\/panel\/.*#\/aprobar/);
});

test('Una respuesta sin tarjetas se ve como siempre; una miniatura que no es https no se pinta', async ({ page }) => {
  await montar(page, [{ texto: 'Eso lo pide quien administra la cuenta.' }, { texto: 'x', tarjetas: [{ tipo: 'pieza', titulo: '<b>Hola</b>', miniatura: 'javascript:alert(1)', botones: [{ texto: 'Abrir', ir: 'javascript:alert(1)' }] }] }]);
  await page.goto('/panel/?lang=es#/inicio');
  await decir(page, 'necesito un post');
  await expect(page.locator('.ae-tj')).toHaveCount(0);
  await decir(page, 'otra');
  await expect(page.locator('.ae-tj b')).toHaveText('<b>Hola</b>');   // texto, nunca HTML
  await expect(page.locator('.ae-tj img')).toHaveCount(0); await expect(page.locator('.ae-tj button')).toHaveCount(0);
});

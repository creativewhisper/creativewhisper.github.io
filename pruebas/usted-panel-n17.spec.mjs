// 9-dic · N17 (demo Álvarez Barba; vale para toda cuenta): el panel de escucha habla de usted cuando la cuenta lo pide
// (cuenta.trato = 'usted'), sin tocar nunca lo que llegó como dato: los mensajes de los clientes, los resúmenes de los casos, el
// texto de las piezas, lo que se le enseñó al asistente y sus respuestas. La campana y Mi cuenta → Conexiones («¿Le ayuda su IA a
// conectar?») también. Una cuenta de tú sigue igual. En Studio, una cuenta de demostración con logo lo muestra en la columna.
// Respuestas simuladas (sentimiento-datos.mjs y recorrido-datos.mjs): nada sale a ningún servidor.
import { test, expect } from '@playwright/test';
import { servidor, datosDemo, mensajesDemo, casosDemo, CUENTA } from './sentimiento-datos.mjs';
import { montar } from './recorrido-datos.mjs';
// Como en pulido-n15: la cuenta de Álvarez Barba de usted y en modo demo (solo lo que esta prueba necesita).
const cambiosAB = () => ({ cuenta: {
  inicio: (_b, base) => ({ ...base, cuenta: { ...base.cuenta, nombre: 'Álvarez Barba', slug: 'alvarez-barba', trato: 'usted', modo_demo: true }, plan_tope: true }),
} });

const T = 'b'.repeat(32);
const H = 3600e3;
// Lo que escriben los clientes y las personas (de tú a propósito): nunca cambia.
const MSG_TU = '¿Tienes el X3 en blanco? Te escribo mañana, tu asesor no me contestó';
const CASO_TU = 'Me dijiste que tu taller me llamaba y nadie me llamó';
const PIEZA_TU = 'Tu próximo viaje empieza aquí. Agenda tu prueba de manejo.';
const LECCION_TU = 'Si te preguntan por el open house, di que es en Cumbayá';
const GUIA_RESP = 'Le explico: el índice es el promedio de las notas de cada mensaje.';
const TUTEO = /(^|[^A-Za-zÁÉÍÓÚÜÑáéíóúüñ])(tu|tus|te|Tu|Tus|Te|Toca|toca|puedes|quieres|tienes|Escríbeme|Pregúntale|Escanea|Tómalo|revisas|apruebas)(?![A-Za-zÁÉÍÓÚÜÑáéíóúüñ])/;

function datosUsted(trato) {
  const d = datosDemo();
  d.cuenta = { ...CUENTA, trato, modo_demo: true };
  d.mensajes = [...mensajesDemo(), { ...mensajesDemo()[0], i: 900, t: new Date(Date.now() - 0.5 * H).toISOString(), c: 'whatsapp', x: MSG_TU, k: 'consulta', s: 'neutral', p: 50, q: null, z: 'zusted0001', w: '•••• 1111' }];
  d.casos = [...casosDemo(), { ...casosDemo()[0], id: 41, codigo: 'CS-0912-002', resumen: CASO_TU, creado: new Date(Date.now() - 1 * H).toISOString(), z: 'zusted0001' }];
  return d;
}
const posts = () => [{ id: 701, titulo: 'Tu iX3 te espera', texto: PIEZA_TU, hashtags: ['#TuBMW'], formato: 'Post', red: 'Instagram', estado: 'por_revisar', version: 1, slides: ['https://ejemplo.test/a.jpg'], lote: '2026-12-07', origen: 'tanda', clase: 'post', programar_en: new Date(Date.now() + 24 * H).toISOString() }];
const entrenar = () => ({ puede_editar: true, asistente: 'Taka', maximo: 25, contexto: [{ id: 5, tipo: 'contexto', titulo: 'Open house', texto: LECCION_TU, vigente_hasta: null, vencida: false, ejemplo: false, por: 'Ana', creado: new Date().toISOString(), actualizado: null }], correcciones: [], respuestas: [] });
const avisos = (ud) => ({ avisos: [{ id: 1, tipo: 'posts', nivel: 'info', titulo: '1 post por aprobar', texto: ud ? 'Revíselo y apruébelo: nada sale sin que usted lo apruebe.' : 'Revísalo y apruébalo: nada sale sin que lo apruebes.', cantidad: 1, destino: { v: 'aprobar' }, url: '/panel/#/aprobar', actualizado: new Date().toISOString(), leido: false },
  { id: 2, tipo: 'caso', nivel: 'alto', titulo: 'Nueva queja', texto: CASO_TU, cantidad: 1, destino: { v: 'casos', caso: 41 }, url: '/cuenta/#panel', actualizado: new Date().toISOString(), leido: false }], no_leidos: 2, yo: { rol: 'dueno', nombre: 'Ana', puede_editar: true, puede_aprobar: true }, push: null });

async function abrir(page, trato) {
  const s = servidor({ datos: datosUsted(trato), posts: posts() });
  s.estado.manejar = (a) => a === 'entrenar_ver' ? entrenar() : a === 'avisos' || a === 'avisos_leer' ? avisos(trato === 'usted') : a === 'guia' ? { texto: GUIA_RESP } : undefined;
  await page.route('**/functions/v1/**', s.responder);
  await page.goto(`/escucha/#t=${T}`);
  await page.waitForSelector('#vPanel:not(.oculto)');
  return s;
}
const textoPanel = (page) => page.evaluate(() => {
  // Lo que es interfaz: todo el texto visible menos lo que es dato (mensajes, citas, casos, piezas, conversación, chats).
  const c = document.querySelector('#vPanel').cloneNode(true);
  c.querySelectorAll('.msg .t,.cita,#preguntas span,#conv,.tarjeta .r,.tarjeta .det,.kanban .r,.txt,#csLista,#tel,.ent-cuerpo p,.g-b,#esencial [data-nt]').forEach((x) => x.remove());   // (F) lo esencial cita el caso más urgente y el mejor comentario: son datos
  return c.innerText + ' ' + [...document.querySelectorAll('#vPanel [placeholder]')].map((e) => e.placeholder).join(' ');
});

test('Panel de escucha de usted: la interfaz habla de usted y los datos no cambian', async ({ page }) => {
  await abrir(page, 'usted');
  await expect(page.locator('#fbGuia')).toHaveAttribute('aria-label', '¿Le ayudo con el panel?');
  await expect(page.locator('#tResumen')).toContainText('Toque una barra para filtrar ese día');
  // Los mensajes de los clientes y los resúmenes de casos, tal cual.
  await expect(page.locator('#ahora')).toContainText(MSG_TU);
  for (const tab of ['resumen', 'casos', 'atender', 'conv']) {
    await page.evaluate((t) => irA(t), tab);
    await page.waitForTimeout(200);
    const t = await textoPanel(page);
    expect(t.match(TUTEO), `pestaña ${tab}: ${t.match(TUTEO)?.[0]}`).toBeNull();
  }
  await page.evaluate(() => irA('conv'));
  await expect(page.locator('#convLista')).toContainText(MSG_TU);
  await page.evaluate(() => irA('casos'));
  await expect(page.locator('#kanban')).toContainText(CASO_TU);
  // Contenido: la pieza sigue con su voz (de tú) y la página explica de usted.
  await page.evaluate(() => irA('contenido'));
  await expect(page.locator('#tContenido .cs-cab p')).toContainText('Usted los revisa aquí');
  await expect(page.locator('#tContenido .cs-cab p')).toContainText('en sus redes');
  await expect(page.locator('#cajaRepo .cs-ayuda')).toContainText('Tome fotos de su negocio');
  // Aprende → Entrenar: de usted; lo enseñado, tal cual.
  await page.evaluate(() => irA('aprende'));
  await page.locator('#entrenarBox .ent-form').first().waitFor();
  const ent = page.locator('#entrenarBox');
  await expect(ent).toContainText(LECCION_TU);
  await expect(ent).toContainText('Escríbale algo, por ejemplo lo que preguntaría un cliente, y mire cómo responde con lo que le enseñó.');
  await expect(ent.locator('#entProbar input')).toHaveAttribute('placeholder', 'Escriba como si fuera un cliente…');
  // El asistente del panel: saludo y campo de usted; su respuesta (dato), tal cual.
  await page.evaluate(() => abrirGuia());
  await expect(page.locator('#guia')).toContainText('le acompaño aquí: le explico cómo funciona el panel');
  await expect(page.locator('#guia')).toContainText('Escríbame o hábleme');
  await expect(page.locator('#guiaTxt')).toHaveAttribute('placeholder', /^Pregúntele a /);
  await page.locator('#guiaTxt').fill('¿Qué es el índice?');
  await page.locator('#guiaForm button[aria-label="Enviar"]').click();
  await expect(page.locator('#guiaMsgs')).toContainText(GUIA_RESP);
  await expect(page.locator('#guiaMsgs .g-b.yo').last()).toHaveText('¿Qué es el índice?');
});

test('La campana del panel de usted: textos fijos de usted; el resumen del caso, tal cual', async ({ page, isMobile }) => {
  test.skip(isMobile, 'la campana es la misma en el celular');
  await abrir(page, 'usted');
  await page.locator('#campanaHost button').first().click();
  const c = page.locator('#campanaHost');
  await expect(c).toContainText('Revíselo y apruébelo: nada sale sin que usted lo apruebe.');
  await expect(c).toContainText(CASO_TU);
  await expect(c).not.toContainText('Revísalo');
});

test('Una cuenta de tú: el panel de escucha sigue igual', async ({ page }) => {
  await abrir(page, 'tu');
  await expect(page.locator('#fbGuia')).toHaveAttribute('aria-label', '¿Te ayudo con el panel?');
  await expect(page.locator('#tResumen')).toContainText('Toca una barra para filtrar ese día');
  await page.evaluate(() => irA('contenido'));
  await expect(page.locator('#tContenido .cs-cab p')).toContainText('Tú los revisas aquí');
  await page.evaluate(() => abrirGuia());
  await expect(page.locator('#guia')).toContainText('te acompaño aquí');
  await expect(page.locator('#guiaTxt')).toHaveAttribute('placeholder', /^Pregúntale a /);
});

test('Mi cuenta → Conexiones de usted: «¿Le ayuda su IA a conectar?»; una cuenta de tú sigue igual', async ({ page }) => {
  await montar(page, { cambios: cambiosAB(), sesion: true });
  await page.goto('/cuenta/?lang=es');
  await page.locator('section[data-v="inicio"] .rejilla').waitFor();
  await page.locator('#tabs [data-v="conexiones"], #tabs a[href="#conexiones"]').first().click();
  const ia = page.locator('#iaAyuda');
  await ia.waitFor();
  await expect(ia.locator('h2')).toContainText('¿Le ayuda su IA a conectar?');
  await expect(ia).toContainText('Si usa Claude, ChatGPT u otro asistente, conéctelo a su cuenta y dele permiso');
  await expect(ia).toContainText('La clave la pega usted');
  const p2 = await page.context().newPage();
  await montar(p2, { sesion: true });
  await p2.goto('/cuenta/?lang=es');
  await p2.locator('section[data-v="inicio"] .rejilla').waitFor();
  await p2.locator('#tabs [data-v="conexiones"], #tabs a[href="#conexiones"]').first().click();
  await p2.locator('#iaAyuda').waitFor();
  await expect(p2.locator('#iaAyuda h2')).toContainText('¿Te ayuda tu IA a conectar?');
  await p2.close();
});

test('Studio · cuenta de demostración con logo: la columna muestra el logo, no la inicial; una cuenta sin modo demo, la inicial', async ({ page, isMobile }) => {
  test.skip(isMobile, 'en el celular la columna no se muestra');
  const c = cambiosAB();
  const ini = c.cuenta.inicio;
  const LOGO = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';
  c.cuenta.inicio = (b, base) => { const r = ini(b, base); return { ...r, cuenta: { ...r.cuenta, marca: { ...(r.cuenta.marca || {}), logo: LOGO, logo_ratio: 5.98 } } }; };
  await montar(page, { cambios: c });
  await page.goto('/panel/?lang=es#/inicio');
  await page.locator('.lado .marca').first().waitFor();
  await expect(page.locator('.lado .marca.con-logo .logo-m')).toHaveCount(1);
  await expect(page.locator('.lado .marca i')).toHaveCount(0);
  await expect(page.locator('.lado .marca.con-logo .logo-m')).toHaveAttribute('aria-label', 'Álvarez Barba');
  const p2 = await page.context().newPage();
  await montar(p2);
  await p2.goto('/panel/?lang=es#/inicio');
  await p2.locator('.lado .marca').first().waitFor();
  await expect(p2.locator('.lado .marca i')).toHaveCount(1);
  await p2.close();
});

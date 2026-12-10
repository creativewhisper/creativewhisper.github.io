// Revisión del 4-dic-2026 · Fase 6: el asistente «¿Te ayudo?» lleva al lugar exacto. Cuando responde, ofrece un botón que abre la
// pantalla correcta y resalta el control. En Studio, en Mi cuenta y en el panel de escucha, y de una pantalla a otra.
// Un solo asistente por pantalla. Las respuestas del servidor se simulan: el botón viene como [[llevar:CLAVE|Texto]].
import { test, expect } from '@playwright/test';
import { servidor as servidorEscucha } from './sentimiento-datos.mjs';

const T = 'b'.repeat(32);
const TIPOS = [{ id: 'queja_grave', nombre: 'Queja grave', ayuda: '' }, { id: 'queja', nombre: 'Otras quejas', ayuda: '' }, { id: 'pregunta', nombre: 'Pregunta que el chat no resuelve', ayuda: '' }];
const VER = { marcas: [], tipos: TIPOS, reglas: [], equipo: [{ id: 1, nombre: 'Dueña', rol: 'dueno' }], whatsapp: { activo: false, encendido: false, conectado: true, plantillas: 'sin_enviar', falta: ['x'], puede_encender: false }, aprender: 'proponer', seguimiento_horas: 4, ultimos_30: { escalados: 0, respondidos: 0, aprendidos: 0 }, puedo: { editar: true, whatsapp: true }, yo: { usuario_id: 1, nombre: 'Dueña' } };

// El asistente de la cuenta (cuenta-cliente · agente) responde lo que la prueba le pone.
async function montar(page, { respuesta, pedidos = [], escucha = servidorEscucha() } = {}) {
  page.on('dialog', (d) => { throw new Error('ventana del navegador: ' + d.message()); });
  await page.addInitScript(() => { sessionStorage.setItem('cw-cuenta-token', 'a'.repeat(32)); });
  await page.route('**/functions/v1/**', async (r) => {
    const url = r.request().url(); let b = {}; try { b = r.request().postDataJSON() || {}; } catch (e) { /* sin cuerpo */ }
    pedidos.push({ f: url.split('/').pop(), ...b });
    if (/cuenta-cliente/.test(url)) return r.fulfill({ json: b.accion === 'inicio' ? { cuenta: { nombre: 'Café Prueba', etapa: 'activa', slug: 'cafe' }, usuario: { nombre: 'Prueba', rol: 'dueno' }, plan: { nombre: 'Empresas' }, conexiones: [], panel: { token: T }, consumo: { total: 100, usados: 40, restantes: 60 }, resumen: {} }
      : b.accion === 'arranque' ? { terminado: true, paso: 6, pasos: [] } : b.accion === 'panel_token' ? { token: T } : b.accion === 'conexiones' ? { conexiones: [] } : b.accion === 'agente' ? { texto: respuesta } : {} });
    if (/panel-cliente/.test(url) && b.accion === 'escalar_ver') return r.fulfill({ json: VER });
    if (/panel-cliente/.test(url) && b.accion === 'avisos') return r.fulfill({ json: { avisos: [], no_leidos: 0, yo: {}, push: { disponible: false } } });
    if (/panel-cliente/.test(url) && b.accion === 'marcas') return r.fulfill({ json: { marcas: [], uso: [], yo: 'u:1' } });
    return escucha.responder(r);
  });
  return pedidos;
}
async function preguntar(page, texto) {
  // El asistente se monta cuando la pantalla termina de entrar: se espera, y se abre si está plegado.
  await page.waitForSelector('#aeAbrir', { state: 'attached' });
  // (Fase 9) En el celular la ayuda se abre desde la barra: la de pestañas en Mi cuenta y la de abajo en Studio.
  if (!(await page.locator('#aeTexto').isVisible())) await page.locator('#aeAbrir:visible, #ayudaTab:visible, #navAyuda:visible').first().click();
  await page.locator('#aeTexto').fill(texto);
  await page.locator('#aeTexto').press('Enter');
}

test('Studio · el asistente responde con un botón que abre «Crear un post» y resalta dónde escribir', async ({ page }) => {
  const pedidos = await montar(page, { respuesta: 'Lo pides tú mismo, en dos pasos.\n[[llevar:st_crear|Abrir «Crear un post»]]\n[[llevar:inventada|No existe]]' });
  await page.goto('/panel/?lang=es#/inicio');
  await expect(page.locator('.ae-b, .ae-p:not([hidden])')).toHaveCount(1);   // un solo asistente en la pantalla
  await preguntar(page, '¿Cómo hago un post nuevo?');
  const boton = page.locator('.ae-ir button');
  await expect(boton).toHaveCount(1);   // la clave inventada no llega a ser botón
  await expect(boton).toHaveText('Abrir «Crear un post»');
  await expect(page.locator('#aeMensajes .el').last()).toHaveText('Lo pides tú mismo, en dos pasos.');   // el texto queda limpio
  expect(pedidos.find((x) => x.accion === 'agente').llevar).toBe(1);
  await boton.click();
  await expect(page).toHaveURL(/#\/crear/);
  await expect(page.locator('#crDesc')).toHaveClass(/dw-aqui/);
  await expect(page.locator('#crDesc')).toBeInViewport();
  await expect(page.locator('.dw-aqui-voz')).toContainText('Aquí está: Abrir «Crear un post»');
  if (process.env.CAPTURAS) await page.screenshot({ path: `${process.env.CAPTURAS}/llevar-studio-${page.viewportSize().width}.png` });
});

test('Studio → Mi cuenta · el botón cruza de pantalla y resalta «Quién atiende» al llegar', async ({ page }) => {
  await montar(page, { respuesta: 'Eso se elige en tu cuenta.\n[[llevar:cu_escalar|Elegir quién atiende]]' });
  await page.goto('/panel/?lang=es#/inicio');
  await preguntar(page, '¿A quién le llegan las quejas?');
  await page.locator('.ae-ir button').click();
  await expect(page).toHaveURL(/\/cuenta\/.*#escalar/);
  await expect(page.locator('#tabs button.on')).toHaveText(/^Conexiones/); await expect(page.locator('#subCon button.on')).toHaveText('Quién atiende');
  await expect(page.locator('#qaCab .qa2-flujo')).toHaveClass(/dw-aqui/);
  await expect(page.locator('.ae-b:visible, .ae-p:not([hidden]), #ayudaTab:visible')).toHaveCount(1);   // y allá también hay un solo asistente (en el celular, en la barra de pestañas)
});

test('Mi cuenta · lleva a una pestaña de la cuenta y, si el lugar está en el panel, lo abre adentro y lo resalta', async ({ page }) => {
  await montar(page, { respuesta: 'Lo ves en tus casos.\n[[llevar:es_casos|Ver quejas y casos]]\n[[llevar:cu_escalar_wa|Avisos por WhatsApp]]' });
  await page.goto('/cuenta/?lang=es#inicio');
  await page.waitForSelector('#tabs:not([hidden])');
  await preguntar(page, '¿Dónde veo las quejas?');
  await expect(page.locator('.ae-ir button')).toHaveText(['Ver quejas y casos', 'Avisos por WhatsApp']);
  // 1) Un lugar de la misma cuenta.
  await page.locator('.ae-ir button').nth(1).click();
  await expect(page.locator('#tabs button.on')).toHaveText(/^Conexiones/); await expect(page.locator('#subCon button.on')).toHaveText('Quién atiende');
  await expect(page.locator('.qa2-wa .qa-int')).toHaveClass(/dw-aqui/);
  // 2) Un lugar del panel de escucha, que vive dentro de «Conversaciones».
  if (!(await page.locator('.ae-ir button').first().isVisible().catch(() => false))) await page.locator('#aeAbrir:visible, #ayudaTab:visible, #navAyuda:visible').first().click();
  await page.locator('.ae-ir button').first().click();
  await expect(page.locator('#tabs button.on')).toHaveText('Conversaciones');
  const marco = page.frameLocator('section[data-v="panel"] iframe');
  await expect(marco.locator('#tabs button.on')).toContainText('Quejas y casos');
  await expect(marco.locator('[data-llevar="es_casos"]')).toHaveClass(/dw-aqui/, { timeout: 15000 });
  // Un solo asistente: dentro de Mi cuenta, el panel no pone el suyo.
  await expect(marco.locator('#guiaBtn')).toBeHidden();
});

test('Panel de escucha · su guía también lleva: a una pestaña del panel y a Mi cuenta', async ({ page }) => {
  const pedidos = [];
  const escucha = servidorEscucha({ manejar: async (a) => (a === 'guia' ? { texto: 'Ahí ves lo que ya sabe.\n[[llevar:es_aprende|Ver lo que aprendió]]\n[[llevar:cu_plan|Abrir Plan y consumo]]' } : undefined) });
  await montar(page, { pedidos, escucha });
  await page.goto(`/escucha/#t=${T}`);
  await page.waitForSelector('#famBox .fam');
  // (8-dic) En el celular la guía se abre desde «Ayuda» en la fila de filtros (no flota sobre los botones).
  const abrirGuia = page.locator('#guiaBtn:visible, #fbGuia:visible').first();
  await expect(abrirGuia).toBeVisible();
  await expect(page.locator('.ae-b')).toHaveCount(0);   // un solo asistente: aquí, la guía del panel
  await abrirGuia.click();
  await page.locator('#guiaTxt').fill('¿Qué aprendió?');
  await page.locator('#guiaTxt').press('Enter');
  const botones = page.locator('#guiaMsgs [data-g="llevar"]');
  await expect(botones).toHaveText(['Ver lo que aprendió', 'Abrir Plan y consumo']);
  expect(pedidos.find((x) => x.accion === 'guia').llevar).toBe(1);
  await botones.first().click();
  await expect(page.locator('#tabs button.on')).toContainText('Aprende');
  await expect(page.locator('[data-llevar="es_aprende"]')).toHaveClass(/dw-aqui/);
  // Y a otra pantalla: Mi cuenta → Plan y consumo.
  if (await page.locator('#guia').isHidden()) await page.locator('#guiaBtn:visible, #fbGuia:visible').first().click();
  await page.locator('#guiaMsgs [data-g="llevar"]').nth(1).click();
  await expect(page).toHaveURL(/\/cuenta\/.*#plan/);
  await expect(page.locator('#tabs button.on')).toHaveAttribute('data-v', 'plan');   // (sin ?lang, el navegador de la prueba la abre en inglés)
  await expect(page.locator('section[data-v="plan"] .dw-aqui, #tabs .dw-aqui').first()).toBeVisible();
});

test('El asistente sin botón sigue igual, y un botón de texto raro no es HTML', async ({ page }) => {
  await montar(page, { respuesta: 'Listo.\n[[llevar:cu_plan|<img src=x onerror=alert(1)>]]' });
  await page.goto('/cuenta/?lang=es#inicio');
  await page.waitForSelector('#tabs:not([hidden])');
  await preguntar(page, 'Hola');
  await expect(page.locator('.ae-ir button')).toHaveText('<img src=x onerror=alert(1)>');
  await expect(page.locator('.ae-ir img')).toHaveCount(0);
});

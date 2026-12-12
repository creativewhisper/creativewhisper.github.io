// Oficina CW · versión de computadora. En pantallas de 1100 px o más: barra lateral, tabla de cuentas con filtros desplegables,
// el detalle al lado con sus cinco pestañas y «Enlaces» (los activos con su último uso; revocar con confirmación, también el
// compartido de antes). Las acciones que cambian dinero o accesos siguen pidiendo confirmación, ningún enlace con clave se
// escribe ni se genera solo, y el celular no descarga nada de esto. Además, en las dos: volver a la ventana no cambia
// Biblioteca ni Salud por el chat ni borra lo que se estaba escribiendo, y «Panel en vivo» y «Activar alertas» ya no llevan la
// clave en un href. Respuestas simuladas (oficina-datos.mjs): no se entra a ninguna cuenta real.
import { test, expect } from '@playwright/test';
import { montar } from './oficina-datos.mjs';
import { AXE } from './util.mjs';

async function abrir(page) {
  await page.addInitScript(() => { window.__abiertos = []; window.open = (u) => { window.__abiertos.push(String(u)); return null; }; });   // nada abre otra pestaña de verdad
  const llamadas = await montar(page);
  await page.goto('/oficina/');
  await expect(page.locator('#vApp')).toBeVisible();
  return llamadas;
}
const clientes = async (page) => { await page.locator('nav button[data-tab="cli"]').click(); await expect(page.locator('#escLista tbody tr[data-esc-cuenta]')).toHaveCount(8); };
const volver = (page) => page.evaluate(() => document.dispatchEvent(new Event('visibilitychange', { bubbles: true })));
const sinClaves = (page) => page.evaluate(() => !/#t=|[?&]t=|token=|ALERTAS/.test(document.documentElement.outerHTML));
const sinDesborde = (page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1 && [...document.querySelectorAll('#escLista, #cuerpo')].every((z) => z.scrollWidth <= z.clientWidth + 1));

test.describe('computadora', () => {
  test.skip(({ isMobile }) => !!isMobile, 'solo en pantallas anchas');

  test('barra lateral con las ocho secciones y el buscador; Para ti y WhatsApp van en lista y detalle', async ({ page }) => {
    await abrir(page);
    await expect(page.locator('html')).toHaveClass(/esc/);
    const nav = await page.locator('#vApp nav').boundingBox();
    expect(nav.x).toBe(0); expect(nav.width).toBeLessThan(260); expect(nav.height).toBeGreaterThan(600);
    await expect(page.locator('nav button[data-tab]')).toHaveText([/Para ti\s*5/, /WhatsApp\s*1/, 'Chat', 'Clientes', 'Novedades', 'Comentarios', 'Biblioteca', 'Salud']);   // (N1) + Novedades y Comentarios
    await expect(page.locator('#escBuscar')).toBeVisible();
    await expect(page.locator('#escLista [data-esc-para]')).toHaveCount(5);
    await expect(page.locator('#cuerpo > .card:visible')).toHaveCount(1);                         // a la derecha, solo la tarjeta elegida
    await page.locator('#escLista [data-esc-para="2298"]').click();
    await expect(page.locator('#cuerpo > .card:visible')).toContainText('Pedido TOROTE #1042');
    await expect(page.locator('#cuerpo > .card:visible button[data-dec="aprobado"]')).toHaveText('Enviar guía al cliente');   // los botones de siempre
    await page.locator('#escBuscar').fill('uinky');
    await expect(page.locator('#escLista [data-esc-para]:visible')).toHaveCount(1);
    await page.locator('nav button[data-tab="wa"]').click();
    await expect(page.locator('#escLista [data-esc-tel]')).toHaveCount(6);
    await expect(page.locator('#cuerpo .cab .info b')).toHaveText('099 000 0101');                 // el que «te necesita» sale primero y ya abierto
    await expect(page.locator('#pieChat')).toBeVisible();
    await page.locator('#escLista [data-esc-tel]').nth(2).click();
    await expect(page.locator('#cuerpo .cab .info b')).toHaveText('099 000 0103');
    await expect(page.locator('#escLista [data-esc-tel]').nth(2)).toBeFocused();                   // el teclado no pierde su lugar
    expect(await sinDesborde(page)).toBe(true);
  });

  test('Chat, Biblioteca y Salud usan el ancho', async ({ page }) => {
    await abrir(page);
    await page.locator('nav button[data-tab="chat"]').click();
    await expect(page.locator('#filaAgentes button')).toHaveCount(9);
    await expect(page.locator('#escLista')).toBeHidden();
    await page.locator('nav button[data-tab="bib"]').click();
    const campos = await page.locator('#bibForm label').evaluateAll((xs) => xs.map((x) => Math.round(x.getBoundingClientRect().left)));
    expect(new Set(campos).size).toBe(2);                                                          // el formulario va en dos columnas
    await page.locator('nav button[data-tab="salud"]').click();
    const hoy = await page.locator('#dwHoy').boundingBox(), gasto = await page.locator('#dwGasto').boundingBox();
    expect(gasto.x).toBeGreaterThan(hoy.x + hoy.width - 1);                                         // el gasto va al lado, no debajo
    expect(await sinDesborde(page)).toBe(true);
  });

  test('Clientes: tabla con sus ocho columnas, lo más urgente primero, y filtros desplegables', async ({ page }) => {
    await abrir(page); await clientes(page);
    await expect(page.locator('#escLista thead th')).toHaveText([/Cuenta/, /Plan/, /Etapa/, /Pagado/, /Msj\. 7 d/, /Casos/, /Alertas/, /Enlace/]);
    const nombres = () => page.locator('#escLista tbody tr .esc-nom > span:first-of-type').allTextContents();
    expect((await nombres()).slice(0, 3)).toEqual(['Autos del Valle', 'Clínica Santa Elena', 'Óptica Mirador']);   // alertas; luego vencida o suspendida
    await expect(page.locator('#escLista tr[data-esc-cuenta="e-autos"] [data-esc-uso]')).toContainText('hace 2 h');
    for (const id of ['escFiltroEtapa', 'escFiltroPlan', 'escFiltroAlertas']) expect(await page.locator('#' + id).evaluate((x) => x.tagName)).toBe('SELECT');
    await page.locator('#escFiltroEtapa').selectOption('prueba');
    expect(await nombres()).toEqual(['Panadería La Espiga', 'Hotel Casa Arupo']);
    await page.locator('#escFiltroEtapa').selectOption('');
    await page.locator('#escFiltroPlan').selectOption('Empresas');
    await expect(page.locator('#escLista tbody tr[data-esc-cuenta]')).toHaveCount(2);
    await page.locator('[data-esc-limpiar]').click();
    await page.locator('#escFiltroAlertas').selectOption('vencida');
    expect(await nombres()).toEqual(['Clínica Santa Elena', 'Óptica Mirador']);
    await page.locator('#escFiltroAlertas').selectOption('');
    await page.locator('[data-esc-orden="mensajes"]').click();                                      // cada encabezado ordena por su columna
    expect((await nombres())[0]).toBe('Autos del Valle');
    await page.locator('[data-esc-orden="mensajes"]').click();
    expect((await nombres()).at(-1)).toBe('Autos del Valle');
    await page.locator('[data-esc-orden="urgencia"]').click();
    expect((await nombres()).slice(0, 2)).toEqual(['Autos del Valle', 'Clínica Santa Elena']);
    await page.locator('#escBuscar').fill('clin');
    expect(await nombres()).toEqual(['Clínica Santa Elena']);
  });

  test('el detalle se abre al lado con las acciones de hoy; suspender pide confirmación', async ({ page }) => {
    const llamadas = await abrir(page); await clientes(page);
    await expect(page.locator('#cuerpo')).toBeHidden();
    await page.locator('#escLista tr[data-esc-cuenta="e-autos"]').click();
    const det = page.locator('#cuerpo .esc-det');
    await expect(det.locator('h2')).toHaveText('Autos del Valle');
    await expect(det.locator('[data-esc-tab]')).toHaveText(['Resumen', 'Plan y pagos', 'Contenido', 'Salud y uso', 'Enlaces']);
    for (const s of ['[data-sw]', 'select[data-etapa]', 'input[data-fecha]', '[data-mes]', 'input[data-auto]', '[data-enlace]', '[data-abrir="panel"]', '[data-abrir="wa_alertas"]']) await expect(det.locator(s)).toHaveCount(1);
    const tabla = await page.locator('#escLista').boundingBox(), caja = await page.locator('#cuerpo').boundingBox();
    expect(caja.x).toBeGreaterThanOrEqual(tabla.x + tabla.width - 1);                                 // el detalle va a la derecha de la tabla
    expect(await sinDesborde(page)).toBe(true);                                                       // a 1366 la tabla cabe con el detalle abierto
    let pregunta = '';
    page.once('dialog', (d) => { pregunta = d.message(); d.dismiss(); });
    await det.locator('[data-sw]').click();
    expect(pregunta).toContain('¿Suspender Autos del Valle?');
    expect(llamadas.filter((x) => x.accion === 'estado')).toHaveLength(0);                             // cancelado: no se llamó
    await det.locator('[data-esc-tab="plan"]').click();
    for (const a of ['pago', 'gratis', 'acceso', 'telnyx', 'usuario', 'extra', 'piezas']) await expect(det.locator(`[data-pc-accion="${a}"]`)).toHaveCount(1);
    await det.locator('[data-esc-tab="contenido"]').click();
    await expect(det.locator('[data-cont="tanda"]')).toBeVisible();
    await det.locator('[data-esc-tab="salud"]').click();
    await expect(det.locator('[data-salud-accion="plan"]')).toBeVisible();
    await expect(det.locator('[data-salud-de] .salud-sec h4')).toHaveText([/^Cuenta/, /^Canales/, /^Mensajes/, /^Uso del mes/, /^Gasto de IA/, /^Su plan/, /^Reporte mensual/, /^Privacidad/]);   // todas menos enlaces, que tiene su pestaña
    for (const s of ['[data-salud-accion="reporte"]', '[data-salud-accion="exportar"]', '[data-salud-accion="borrar"]', '[data-p6="bloque-borrar"]', 'input[data-rep]']) expect(await det.locator(s).count()).toBeGreaterThan(0);
    await det.locator('[data-esc-tab="resumen"]').click();
    await det.locator('select[data-etapa]').selectOption('prueba');                                    // se guarda como hoy y la tabla se pone al día
    await expect(page.locator('#escLista tr[data-esc-cuenta="e-autos"] .esc-pill.prueba')).toBeVisible();
    expect(llamadas.filter((x) => x.accion === 'etapa')).toEqual([expect.objectContaining({ empresa_id: 'e-autos', etapa: 'prueba' })]);
    await page.locator('#escLista tr[data-esc-cuenta="e-rios"]').click();                             // cuenta en modo demo: preparar la demo
    await expect(page.locator('#cuerpo [data-limpiar]')).toBeVisible(); await expect(page.locator('#cuerpo [data-demo]')).toBeVisible();
    await page.locator('#escLista tr[data-esc-cuenta="e-mora"]').click();                             // cuenta en alta: sin pestaña Contenido
    await expect(page.locator('#cuerpo [data-esc-tab]')).toHaveText(['Resumen', 'Plan y pagos', 'Salud y uso', 'Enlaces']);
  });

  test('Enlaces: los activos con su último uso; revocar pide confirmación con el nombre y revoca solo ese', async ({ page }) => {
    const llamadas = await abrir(page); await clientes(page);
    await page.locator('#escLista tr[data-esc-cuenta="e-autos"]').click();
    await page.locator('#cuerpo [data-esc-tab="enlaces"]').click();
    const filas = page.locator('#cuerpo .esc-enl tbody tr');
    await expect(filas).toHaveCount(4);
    await expect(filas.nth(0)).toContainText('Gerencia'); await expect(filas.nth(0)).toContainText('hace 2 h'); await expect(filas.nth(0)).toContainText('214 usos');
    await expect(filas.nth(2)).toContainText('nunca');
    let pregunta = '';
    page.once('dialog', (d) => { pregunta = d.message(); d.dismiss(); });
    await filas.nth(1).locator('[data-esc-revocar]').click();
    expect(pregunta).toContain('¿Revocar el enlace de «Jefa de ventas» en Autos del Valle?');
    expect(llamadas.filter((x) => x.accion === 'enlace_revocar')).toHaveLength(0);                     // cancelado: no se llamó
    page.once('dialog', (d) => d.accept());
    await filas.nth(1).locator('[data-esc-revocar]').click();
    await expect(filas).toHaveCount(3);
    await expect(page.locator('#cuerpo [data-esc-enlaces] details')).toContainText('Jefa de ventas');  // pasa a «Revocados o vencidos»
    expect(llamadas.filter((x) => x.accion === 'enlace_revocar')).toEqual([expect.objectContaining({ fn: 'operacion-cliente', empresa_id: 'e-autos', id: 47 })]);
    await expect(page.locator('#escLista tr[data-esc-cuenta="e-autos"] [data-esc-uso]')).toContainText('3 activos');
  });

  test('Enlaces: el compartido de antes también se revoca, con su aviso; y solo el de esa cuenta', async ({ page }) => {
    const llamadas = await abrir(page); await clientes(page);
    await page.locator('#escLista tr[data-esc-cuenta="e-autos"]').click();
    await page.locator('#cuerpo [data-esc-tab="enlaces"]').click();
    const legado = page.locator('#cuerpo .esc-enl tbody tr', { hasText: 'Enlace compartido de antes' });
    await expect(legado.locator('[data-salud-accion="gracia"]')).toHaveText('+30 días');               // lo de hoy sigue
    let pregunta = '';
    page.once('dialog', (d) => { pregunta = d.message(); d.dismiss(); });
    await legado.locator('[data-esc-revocar]').click();
    expect(pregunta).toContain('¿Revocar el enlace compartido de antes en Autos del Valle?');
    expect(pregunta).toContain('todas las personas que lo tengan');
    expect(pregunta).toContain('«Panel en vivo» de esta cuenta también deja de abrir');
    expect(llamadas.filter((x) => x.accion === 'enlace_revocar')).toHaveLength(0);
    page.once('dialog', (d) => d.accept());
    await legado.locator('[data-esc-revocar]').click();
    await expect(page.locator('#cuerpo .esc-enl tbody tr')).toHaveCount(3);
    const hechas = llamadas.filter((x) => x.accion === 'enlace_revocar');
    expect(hechas).toHaveLength(1);                                                                  // una sola llamada…
    expect(hechas[0]).toEqual({ fn: 'operacion-cliente', accion: 'enlace_revocar', empresa_id: 'e-autos', id: 12 });   // …con esa cuenta y ese enlace, y nada más
    await page.locator('#escLista tr[data-esc-cuenta="e-clinica"]').click();                           // los de otra cuenta siguen intactos
    await expect(page.locator('#cuerpo .esc-enl tbody tr')).toHaveCount(2);
    expect(await sinClaves(page)).toBe(true);
  });

  test('si el servidor dice que no revocó nada, la página lo dice y no lo da por hecho', async ({ page }) => {
    await abrir(page); await clientes(page);
    await page.route('**/functions/v1/operacion-cliente', async (r) => { const b = JSON.parse(r.request().postData() || '{}'); if (b.accion === 'enlace_revocar') return r.fulfill({ json: { ok: false } }); return r.fallback(); });
    await page.locator('#escLista tr[data-esc-cuenta="e-cafe"]').click();
    await page.locator('#cuerpo [data-esc-tab="enlaces"]').click();
    page.once('dialog', (d) => d.accept());
    await page.locator('#cuerpo [data-esc-revocar]').click();
    await expect(page.locator('.toast')).toContainText('No se pudo revocar');
    await expect(page.locator('#cuerpo .esc-enl tbody tr')).toHaveCount(1);
  });

  test('ningún enlace con clave se escribe ni se genera solo; «Panel en vivo» se abre al tocarlo', async ({ page }) => {
    const llamadas = await abrir(page); await clientes(page);
    for (const id of ['e-autos', 'e-clinica', 'e-rios']) {
      await page.locator(`#escLista tr[data-esc-cuenta="${id}"]`).click();
      for (const t of ['plan', 'salud', 'enlaces', 'resumen']) { await page.locator(`#cuerpo [data-esc-tab="${t}"]`).click(); await page.waitForTimeout(150); }
    }
    expect(llamadas.filter((x) => ['acceso', 'enlace_crear', 'enlace', 'nuevo', 'enlace_gracia'].includes(x.accion))).toHaveLength(0);
    expect(await sinClaves(page)).toBe(true);                                                         // ni en el texto ni en un href
    expect(await page.evaluate(() => window.__abiertos)).toEqual([]);
    await page.locator('#cuerpo [data-abrir="panel"]').click();
    expect(await page.evaluate(() => window.__abiertos)).toEqual([`https://creativewhisper.net/escucha/#t=${'0'.repeat(32)}`]);
    expect(await sinClaves(page)).toBe(true);
  });

  test('Clientes → El producto, Conexiones de IA, Salud del servicio y Nuevo cliente siguen ahí', async ({ page }) => {
    await abrir(page); await clientes(page);
    await page.locator('[data-esc-sub="producto"]').click();
    await expect(page.locator('#prodCuerpo')).toContainText('Pedidos de demo pendientes');
    await expect(page.locator('#prodCuerpo [data-plan-guardar]')).toHaveCount(4);
    await page.locator('[data-esc-sub="ia"]').click();
    await expect(page.locator('#iaCuerpo')).toContainText('conexiones activas');
    await expect(page.locator('#iaCuerpo [data-ia-revocar]')).toHaveCount(1);
    await page.locator('[data-esc-sub="salud"]').click();
    await expect(page.locator('#saludCard summary')).toHaveText(['Trabajos programados', /Privacidad/, /Validación del sentimiento/, /Segundo factor/]);
    await expect(page.locator('#saludResumen')).toContainText('3 alertas abiertas');
    await page.locator('[data-esc-nuevo]').click();
    await expect(page.locator('#cuerpo #ncNombre')).toBeFocused();
    await expect(page.locator('#escLista tbody tr[data-esc-cuenta]')).toHaveCount(8);                   // la tabla sigue al lado
  });

  test('teclado: la tabla, el detalle y sus pestañas se manejan sin ratón', async ({ page }) => {
    await abrir(page); await clientes(page);
    const fila = (id) => page.locator(`#escLista tr[data-esc-cuenta="${id}"] .esc-nom`);
    await fila('e-autos').focus();
    await page.keyboard.press('ArrowDown');
    await expect(fila('e-clinica')).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.locator('#cuerpo .esc-det h2')).toHaveText('Clínica Santa Elena');
    await expect(fila('e-clinica')).toHaveAttribute('aria-expanded', 'true');
    await page.locator('#cuerpo [data-esc-tab="resumen"]').focus();
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('#cuerpo [data-esc-tab="plan"]')).toBeFocused();
    await expect(page.locator('#cuerpo [data-esc-tab="plan"]')).toHaveAttribute('aria-selected', 'true');
    await expect(page.locator('#escPanel-plan')).toBeVisible();
    await page.keyboard.press('End');
    await expect(page.locator('#escPanel-enlaces')).toBeVisible();
    await page.keyboard.press('Escape');                                                               // Esc cierra el detalle y vuelve a su fila
    await expect(page.locator('#cuerpo')).toBeHidden();
    await expect(fila('e-clinica')).toBeFocused();
    await page.keyboard.press('/');                                                                    // «/» lleva al buscador
    await expect(page.locator('#escBuscar')).toBeFocused();
  });

  test('accesibilidad: sin fallos graves en lo nuevo (barra, tabla, filtros, cabecera del detalle y Enlaces)', async ({ page }) => {
    await abrir(page); await clientes(page);
    await page.locator('#escLista tr[data-esc-cuenta="e-autos"]').click();
    await page.locator('#cuerpo [data-esc-tab="enlaces"]').click();
    await expect(page.locator('#cuerpo .esc-enl tbody tr')).toHaveCount(4);
    await page.addScriptTag({ content: AXE });
    const v = await page.evaluate(async () => (await window.axe.run({ include: [['#vApp nav'], ['#escBarra'], ['#escLista'], ['.esc-det-fijo'], ['#escPanel-enlaces']] }, { runOnly: ['wcag2a', 'wcag2aa'] }))
      .violations.filter((x) => ['critical', 'serious'].includes(x.impact)).map((x) => `${x.id} (${x.nodes.length}): ${x.nodes[0].html.slice(0, 140)}`));
    expect(v, v.join('\n')).toEqual([]);
    // Lo que se toca mide 32 px o más de alto (la regla de la computadora en el resto del producto).
    const chicos = await page.evaluate(() => [...document.querySelectorAll('#vApp nav button, #escBarra button, #escLista button, #escLista select, .esc-det-fijo button, #escPanel-enlaces button')]
      .filter((x) => x.offsetParent !== null && x.getBoundingClientRect().height < 31.5).map((x) => (x.textContent || x.getAttribute('aria-label') || '').trim().slice(0, 30) + ' ' + Math.round(x.getBoundingClientRect().height)));
    expect(chicos, chicos.join(' | ')).toEqual([]);
  });

  test.describe('a 1920', () => {
    test.use({ viewport: { width: 1920, height: 1080 } });
    test('la tabla y el detalle aprovechan el ancho y nada se corta', async ({ page }) => {
      await abrir(page); await clientes(page);
      await page.locator('#escLista tr[data-esc-cuenta="e-autos"]').click();
      const tabla = await page.locator('#escLista').boundingBox(), caja = await page.locator('#cuerpo').boundingBox();
      expect(caja.width).toBeGreaterThan(600); expect(tabla.width).toBeGreaterThan(900);
      expect(Math.round(caja.x + caja.width)).toBe(1920);
      await expect(page.locator('#escLista thead th').last()).toContainText('Enlace: último uso');
      for (const t of ['plan', 'salud', 'enlaces']) { await page.locator(`#cuerpo [data-esc-tab="${t}"]`).click(); await page.waitForTimeout(200); expect(await sinDesborde(page)).toBe(true); }
    });
  });

  test('al achicar la ventana vuelve la vista del celular, y al agrandarla, la de computadora', async ({ page }) => {
    await abrir(page);
    await page.setViewportSize({ width: 900, height: 800 });
    await expect(page.locator('html')).not.toHaveClass(/esc/);
    await expect(page.locator('#escLista')).toHaveCount(0);
    await expect(page.locator('#cuerpo > .card:visible')).toHaveCount(5);
    await page.setViewportSize({ width: 1366, height: 800 });
    await expect(page.locator('html')).toHaveClass(/esc/);
    await expect(page.locator('#escLista [data-esc-para]')).toHaveCount(5);
  });

  test('volver a la ventana: Clientes pone al día la tabla sin tocar el detalle abierto', async ({ page }) => {
    const llamadas = await abrir(page); await clientes(page);
    await page.locator('#escLista tr[data-esc-cuenta="e-autos"]').click();
    await page.locator('#cuerpo [data-esc-tab="plan"]').click();
    await expect(page.locator('#cuerpo [data-pc-accion="pago"]')).toBeVisible();
    const antes = llamadas.filter((x) => x.accion === 'cuentas').length;
    await volver(page);
    await expect.poll(() => llamadas.filter((x) => x.accion === 'cuentas').length).toBe(antes + 1);
    await expect(page.locator('#escPanel-plan')).toBeVisible();                                         // sigue en su pestaña
    await page.locator('#cuerpo [data-pc="total"]').fill('59');                                         // un pago a medio registrar…
    await volver(page); await page.waitForTimeout(300);
    await expect(page.locator('#cuerpo [data-pc="total"]')).toHaveValue('59');                          // …no se borra
    expect(llamadas.filter((x) => x.accion === 'cuentas').length).toBe(antes + 1);
  });
});

// ---------- En el celular y en la computadora ----------
test('volver a la ventana no cambia Biblioteca ni Salud por el chat', async ({ page }) => {
  await abrir(page);
  await page.locator('nav button[data-tab="bib"]').click();
  await page.locator('#bibTxt').fill('Texto de la pieza');
  await volver(page); await page.waitForTimeout(400);
  await expect(page.locator('#bibForm')).toBeVisible();
  await expect(page.locator('#bibTxt')).toHaveValue('Texto de la pieza');
  await page.locator('nav button[data-tab="salud"]').click();
  await expect(page.locator('#dwHoy')).toBeVisible();
  await volver(page); await page.waitForTimeout(400);
  await expect(page.locator('#dwHoy')).toBeVisible();
  await expect(page.locator('#cuerpo .msgs')).toHaveCount(0);
  await page.locator('nav button[data-tab="chat"]').click();                                           // el chat sí se sigue poniendo al día
  const leidas = []; page.on('request', (q) => { if (/conversaciones_agentes/.test(q.url())) leidas.push(1); });
  await volver(page);
  await expect.poll(() => leidas.length).toBeGreaterThan(0);
});

test('volver a la ventana no borra lo que se estaba escribiendo en Para ti; sin nada escrito, se pone al día', async ({ page }) => {
  await abrir(page);
  const pedidos = []; page.on('request', (q) => { if (/tablero_agentes.*requiere_aprobacion/.test(q.url())) pedidos.push(1); });
  const nota = page.locator('#cuerpo > .card:visible textarea.com').first();
  await volver(page);
  await expect.poll(() => pedidos.length).toBeGreaterThan(0);                                          // sin borrador: se repinta, como siempre
  await page.waitForTimeout(400);
  await nota.fill('Respuesta a medio escribir');
  await volver(page); await page.waitForTimeout(500);
  await expect(nota).toHaveValue('Respuesta a medio escribir');
  await expect(page.locator('#numDec')).toHaveText('5');                                               // el número de la barra sigue al día
});

test.describe('celular', () => {
  test.skip(({ isMobile }) => !isMobile, 'solo en el celular');

  test('no se descarga nada de la versión de computadora y las pestañas son las de siempre', async ({ page }) => {
    const pedidos = [];
    page.on('request', (q) => { if (/escritorio\.(js|css)/.test(q.url())) pedidos.push(q.url()); });
    await abrir(page);
    await page.locator('nav button[data-tab="cli"]').click();
    await expect(page.locator('#cuerpo .card.cli')).toHaveCount(8);
    await expect(page.locator('html')).not.toHaveClass(/esc/);
    expect(pedidos).toEqual([]);
    expect(await page.evaluate(() => typeof window.cwEsc)).toBe('undefined');
    const nav = await page.locator('#vApp nav').boundingBox();
    expect(nav.y).toBeGreaterThan(700);                                                                // la barra sigue abajo
  });

  test('«Panel en vivo» y «Activar alertas» son botones: la clave no queda en la página y se abren al tocarlos', async ({ page }) => {
    await abrir(page);
    await page.locator('nav button[data-tab="cli"]').click();
    const cuenta = page.locator('#cuerpo .card.cli').first();
    await expect(cuenta.locator('.enlaces button[data-abrir="panel"]')).toHaveText('Panel en vivo');
    await expect(cuenta.locator('.enlaces button[data-abrir="wa_alertas"]')).toHaveText('Activar alertas');
    expect(await sinClaves(page)).toBe(true);
    await cuenta.locator('[data-abrir="panel"]').click();
    await cuenta.locator('[data-abrir="wa_alertas"]').click();
    const abiertos = await page.evaluate(() => window.__abiertos);
    expect(abiertos).toHaveLength(2);
    expect(abiertos[0]).toMatch(/\/escucha\/#t=0{32}$/); expect(abiertos[1]).toMatch(/^https:\/\/wa\.me\/.*ALERTAS/);
    // Los otros accesos no llevan clave y siguen siendo enlaces normales.
    await expect(cuenta.locator('.enlaces a', { hasText: 'Probar WhatsApp' })).toHaveAttribute('href', /^https:\/\/wa\.me\//);
  });

  test('un enlace recién sacado no desaparece al volver a la ventana (se muestra una sola vez)', async ({ page }) => {
    const llamadas = await abrir(page);
    await page.locator('nav button[data-tab="cli"]').click();
    await expect(page.locator('#cuerpo .card.cli')).toHaveCount(8);
    const antes = llamadas.filter((x) => x.accion === 'cuentas').length;
    await volver(page);
    await expect.poll(() => llamadas.filter((x) => x.accion === 'cuentas').length).toBe(antes + 1);     // sin nada a medias: se pone al día
    await expect(page.locator('#cuerpo .card.cli')).toHaveCount(8);
    await page.evaluate(() => document.querySelector('#ncEnlace').insertAdjacentHTML('beforeend', '<div class="enlace-alta">Enlace de alta</div>'));   // como queda después de «Crear y sacar el enlace»
    await volver(page); await page.waitForTimeout(400);
    await expect(page.locator('#ncEnlace .enlace-alta')).toBeVisible();
    expect(llamadas.filter((x) => x.accion === 'cuentas').length).toBe(antes + 1);
  });
});

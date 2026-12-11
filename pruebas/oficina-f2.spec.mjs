// Oficina CW · F2 (11-dic-2026): el inicio «Hoy», «Ir a…» (Ctrl/Cmd + K) y el asistente que lleva al lugar o lo hace él.
// Lo que se comprueba aquí es lo que no se puede romper:
//   · «Hoy» junta lo que pide decisión y cada fila lleva a su lugar; no hace ni cambia nada por su cuenta;
//   · el asistente guía (resalta el botón) y NUNCA crea un enlace ni lo muestra en el chat;
//   · lo que cambia algo espera un toque; lo que cobra repite el monto y a quién y espera un «sí» escrito (la voz no vale);
//   · cada acción se anota ANTES de hacerse; si no se puede anotar, no se hace;
//   · lo que parece una clave no se usa ni sale del navegador; lo que diga el modelo se valida aquí.
// Respuestas simuladas (oficina-datos.mjs): no se entra a ninguna cuenta real.
import { test, expect } from '@playwright/test';
import { montar } from './oficina-datos.mjs';
import { AXE } from './util.mjs';

const PAGOS = [{ id: 5, cuenta: 'Café Uno', plan: 'Esencial', total: 67.85, subtotal: 59, iva: 8.85, referencia: 'DW-0005', creado: '2026-12-09T15:00:00Z', comprobante: 'https://creativewhisper.net/assets/favicon-cw.png', subido: '2026-12-09T16:00:00Z' }];
async function abrir(page, op = {}) {
  await page.addInitScript(() => { window.__abiertos = []; window.open = (u) => { window.__abiertos.push(String(u)); return null; }; });
  const llamadas = await montar(page, { inicio: 'hoy', pagos: PAGOS, ...op });
  await page.goto('/oficina/');
  await expect(page.locator('#vApp')).toBeVisible();
  return llamadas;
}
const asistente = async (page) => { if (await page.locator('#f2AsisP').isHidden()) await page.locator('#f2Asis').click(); await expect(page.locator('#f2AsisP')).toBeVisible(); };
async function pedir(page, texto) { await asistente(page); await page.locator('#f2AsisTxt').fill(texto); await page.locator('#f2AsisTxt').press('Enter'); }
const ultimo = (page) => page.locator('#f2AsisP .f2-m > .el').last();
const tarjeta = (page) => page.locator('#f2AsisP .f2-conf').last();
const de = (llamadas, accion) => llamadas.filter((x) => x.accion === accion);
const rpc = (llamadas, nombre) => llamadas.filter((x) => x.rpc === nombre);
const sinDesborde = (page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
const CAMBIAN = ['enlace_revocar', 'enlace_crear', 'enlace_gracia', 'acceso', 'estado', 'etapa', 'membresia', 'pago_registrar', 'pago_revisar', 'creditos_extra', 'enviar_manual', 'reanudar_bot', 'ejecutar_aprobado', 'competencia_cerrar', 'nuevo', 'enlace', 'solicitud_decidir'];
const nadaCambio = (llamadas) => llamadas.filter((x) => CAMBIAN.includes(x.accion) || (x.metodo && !['GET', 'HEAD'].includes(x.metodo)) || x.rpc === 'cli_enlace_reactivar');

test('«Hoy» es el inicio: junta lo que pide decisión, cada fila lleva a su lugar y nada cambia solo', async ({ page, isMobile }) => {
  const llamadas = await abrir(page);
  await expect(page.locator('#titulo')).toHaveText('Hoy');
  await expect(page.locator('nav [data-f2-tab="hoy"]')).toHaveClass(/activo/);
  await expect(page.locator('nav button[data-tab]')).toHaveText([/Para ti\s*5/, /WhatsApp\s*1/, 'Chat', 'Clientes', 'Novedades', 'Comentarios', 'Biblioteca', 'Salud']);   // las secciones de siempre, sin tocar
  const hoy = page.locator('#f2Hoy');
  await expect(hoy.locator('[data-f2-blq="para"] .f2-fila')).toHaveCount(4);
  await expect(hoy.locator('[data-f2-blq="para"] .f2-fila').first()).toContainText('Preguntan en Instagram');       // lo de hoy va primero
  await expect(hoy.locator('[data-f2-blq="wa"]')).toContainText('Pide un cambio de talla');
  await expect(hoy.locator('[data-f2-blq="cli"] .f2-fila')).toHaveText([/Café Uno: US\$ 67,85 por revisar/, /Autos del Valle: Instagram: el acceso vence/, /Clínica Santa Elena: La membresía venció/]);   // dinero primero
  await expect(hoy.locator('[data-f2-blq="cli"]')).toContainText('1 cuenta suspendida: Óptica Mirador');
  await expect(hoy.locator('[data-f2-blq="dw"]')).toContainText('Higgsfield: 82 % del tope');
  expect(await sinDesborde(page)).toBe(true);
  expect(nadaCambio(llamadas)).toEqual([]);                                                                             // solo leyó
  // Una fila lleva al lugar exacto y lo resalta.
  await hoy.locator('[data-f2-blq="cli"] .f2-fila').first().getByRole('button', { name: 'Revisar', exact: true }).click();
  await expect(page.locator('#titulo')).toHaveText('Clientes');
  await expect(page.locator('#prodCuerpo')).toBeVisible();
  await expect(page.locator('.ofi-aqui')).toHaveCount(1);
  await page.locator('nav [data-f2-tab="hoy"]').click();
  await expect(hoy.locator('[data-f2-blq="para"] .f2-fila .btn')).toHaveText(['Abrir', 'Abrir', 'Abrir', 'Aprobar']);   // solo la decisión simple se aprueba desde aquí
  await hoy.locator('[data-f2-blq="para"] .f2-fila').nth(3).locator('[data-f2-ver]').click();                    // el texto abre la tarjeta
  await expect(page.locator('#titulo')).toHaveText('Para ti');
  await expect(page.locator('#cuerpo > .card[data-id="2290"]')).toBeVisible();
  await expect(page.locator('#cuerpo > .card[data-id="2290"]')).toHaveClass(/ofi-aqui/);
  await page.locator('nav [data-f2-tab="hoy"]').click();
  await hoy.locator('[data-f2-blq="wa"] .f2-fila').first().getByRole('button', { name: 'Abrir chat', exact: true }).click();
  await expect(page.locator('#cuerpo .cab .info b')).toHaveText('099 000 0101');
  if (!isMobile) await expect(page.locator('#escLista [data-esc-tel]')).toHaveCount(6);
  expect(nadaCambio(llamadas)).toEqual([]);
  // «Aprobar» en la fila hace lo mismo que el botón de la tarjeta (las dos llamadas de siempre) y la fila se va.
  await page.locator('nav [data-f2-tab="hoy"]').click();
  await hoy.locator('[data-f2-blq="para"] .f2-fila').nth(3).getByRole('button', { name: 'Aprobar', exact: true }).click();
  await expect(page.locator('.toast')).toContainText('Listo');
  expect(llamadas.filter((x) => x.tabla === 'tablero_agentes' && x.metodo === 'PATCH' && /id=eq\.2290/.test(x.filtro) && /"aprobado"/.test(x.cuerpo))).toHaveLength(1);
  expect(de(llamadas, 'ejecutar_aprobado')).toEqual([expect.objectContaining({ id: 2290 })]);
});

test('«Hoy» sin nada pendiente lo dice en una línea; con «para» guardado, la Oficina abre en Para ti', async ({ page }) => {
  await page.route('**/nada', (r) => r.abort());
  const llamadas = await montar(page, { inicio: 'hoy' });
  await page.route('**/functions/v1/*', (r) => r.fulfill({ json: {} }));                          // funciones que no responden nada útil
  await page.route(/\/rest\/v1\/(?!rpc\/)/, (r) => r.fulfill({ json: [] }));
  await page.goto('/oficina/');
  await expect(page.locator('#f2Hoy')).toContainText('Todo al día');
  await page.evaluate(() => localStorage.setItem('cw-ofi-inicio', 'para'));
  await page.addInitScript(() => { try { localStorage.setItem('cw-ofi-inicio', 'para'); } catch (e) { /* nada */ } });
  await page.reload();
  await expect(page.locator('#titulo')).toHaveText('Para ti');
  expect(llamadas).toBeTruthy();
});

test('«Ir a…»: Ctrl + K (o la lupa) lleva a cualquier lugar, con flechas y Enter; si falta la cuenta, la pregunta', async ({ page, isMobile }) => {
  const llamadas = await abrir(page);
  if (isMobile) await page.locator('#f2Ir').click(); else await page.keyboard.press('Control+k');
  const caja = page.locator('#f2Paleta input');
  await expect(caja).toBeFocused();
  await caja.fill('enlaces autos');
  await expect(page.locator('#f2Paleta li[data-i]').first()).toContainText('Enlaces: quién tiene acceso');
  await expect(page.locator('#f2Paleta li[data-i]').first()).toContainText('Autos del Valle');
  await caja.press('Enter');
  await expect(page.locator('#f2Paleta')).toBeHidden();
  await expect(page.locator('#titulo')).toHaveText('Clientes');
  await expect(page.locator('[data-enlace-persona="e-autos"]')).toBeVisible();
  await expect(page.locator('.ofi-aqui')).toHaveCount(1);
  // Un lugar de una cuenta, sin decir cuál: pregunta de qué cuenta.
  if (isMobile) await page.locator('#f2Ir').click(); else await page.keyboard.press('Control+k');
  await caja.fill('registrar pago');
  await expect(page.locator('#f2Paleta li[data-i]').first()).toContainText('Registrar un pago');
  await caja.press('Enter');
  await expect(page.locator('.f2-pal-pista')).toContainText('¿de qué cuenta?');
  await caja.fill('clin'); await caja.press('ArrowDown'); await caja.press('ArrowUp'); await caja.press('Enter');
  await expect(page.locator('[data-pc-accion="pago"][data-id="e-clinica"]')).toBeVisible();
  await expect(page.locator('[data-pc-accion="pago"][data-id="e-clinica"]')).toHaveClass(/ofi-aqui/);
  // Por las iniciales, y Escape cierra.
  if (isMobile) await page.locator('#f2Ir').click(); else await page.keyboard.press('Control+k');
  await caja.fill('av');
  await expect(page.locator('#f2Paleta li[data-i]').first()).toContainText('Autos del Valle');
  await caja.press('Escape');
  await expect(page.locator('#f2Paleta')).toBeHidden();
  expect(nadaCambio(llamadas)).toEqual([]);                                                         // navegar no saca enlaces ni cambia nada
  expect(await page.evaluate(() => !/#t=|[?&]t=|token=/.test(document.documentElement.outerHTML))).toBe(true);
});

test('el asistente guía: «¿dónde creo el enlace…?» lleva y resalta el botón; pedirle un enlace NO lo crea', async ({ page }) => {
  const llamadas = await abrir(page);
  await expect(page.locator('#f2Asis')).toBeVisible();
  await pedir(page, '¿Dónde creo el enlace de Autos del Valle para la jefa de ventas?');
  const boton = page.locator('[data-salud-accion="enlace"][data-id="e-autos"]');
  await expect(boton).toBeVisible();
  await expect(boton).toHaveClass(/ofi-aqui/);
  await expect(page.locator('[data-enlace-persona="e-autos"]')).toHaveValue('Jefa de ventas');     // deja escrito para quién; el botón lo toca Matías
  expect(de(llamadas, 'enlace_crear')).toHaveLength(0);
  await pedir(page, 'Créame un enlace del panel para gerencia de Café Uno');
  await expect(page.locator('#f2AsisP .f2-m')).toContainText('No creo enlaces desde el chat');
  await expect(page.locator('[data-salud-accion="enlace"][data-id="e-cafe"]')).toHaveClass(/ofi-aqui/);
  await pedir(page, 'dame el enlace para abrir su cuenta de Hotel Casa Arupo');
  await expect(page.locator('[data-f2-acceso="e-hotel"], [data-pc-accion="acceso"][data-id="e-hotel"]').first()).toBeVisible();
  for (const a of ['enlace_crear', 'acceso', 'enlace', 'nuevo']) expect(de(llamadas, a)).toHaveLength(0);
  expect(await page.locator('#f2AsisP').innerText()).not.toMatch(/https?:\/\/|#t=/);                // ningún enlace en el chat
  // Otros lugares, por su nombre de todos los días.
  await pedir(page, 'llévame a pagos por revisar');
  await expect(page.locator('#prodCuerpo')).toBeVisible();
  await pedir(page, '¿dónde suspendo a Óptica Mirador?');
  await expect(page.locator('[data-sw="e-optica"]')).toHaveClass(/ofi-aqui/);
  expect(nadaCambio(llamadas)).toEqual([]);
});

test('lo que cambia algo espera un toque: revocar un enlace se anota antes, y cancelar no hace nada', async ({ page }) => {
  const llamadas = await abrir(page);
  await pedir(page, 'Revoca el enlace de la jefa de ventas de Autos del Valle');
  await expect(tarjeta(page)).toContainText('Revocar el enlace de «Jefa de ventas» en Autos del Valle');
  expect(de(llamadas, 'enlace_revocar')).toHaveLength(0);                                           // todavía nada
  await tarjeta(page).getByRole('button', { name: 'Cancelar' }).click();
  await expect(ultimo(page)).toContainText('Cancelado: no hice nada');
  expect(de(llamadas, 'enlace_revocar')).toHaveLength(0);
  await pedir(page, 'revócale el acceso a posventa en autos del valle');
  await expect(tarjeta(page)).toContainText('«Posventa»');
  await tarjeta(page).getByRole('button', { name: 'Confirmar' }).click();
  await expect(ultimo(page)).toContainText('Enlace revocado');
  expect(de(llamadas, 'enlace_revocar')).toEqual([expect.objectContaining({ empresa_id: 'e-autos', id: 52 })]);   // solo ese
  const iAnota = llamadas.findIndex((x) => x.rpc === 'oficina_asistente_anotar' && x.p_accion === 'enlace_revocar' && !x.p_estado), iHace = llamadas.findIndex((x) => x.accion === 'enlace_revocar');
  expect(iAnota).toBeGreaterThan(-1); expect(iAnota).toBeLessThan(iHace);                           // primero el registro, después la acción
  expect(llamadas[iAnota]).toMatchObject({ p_nivel: 1, p_destino: 'Posventa · Autos del Valle' });
  await expect.poll(() => rpc(llamadas, 'oficina_asistente_cerrar').map((x) => x.p_estado)).toEqual(['hecha']);
  expect(rpc(llamadas, 'oficina_asistente_anotar').filter((x) => x.p_estado === 'cancelada')).toHaveLength(1);
  // Sin decir de quién, pregunta cuál; reactivar uno revocado (el mismo enlace) también pide el toque.
  await pedir(page, 'revoca un enlace de Clínica Santa Elena');
  await expect(page.locator('#f2AsisP .f2-ir').last().locator('button')).toHaveText([/Dirección médica/, /Recepción/]);
  await pedir(page, 'reactiva el enlace de la contadora de Panadería La Espiga');
  await expect(tarjeta(page)).toContainText('Reactivar el enlace de «Contadora» en Panadería La Espiga');
  expect(rpc(llamadas, 'cli_enlace_reactivar')).toHaveLength(0);
  await tarjeta(page).getByRole('button', { name: 'Confirmar' }).click();
  await expect(ultimo(page)).toContainText('Enlace reactivado');
  expect(rpc(llamadas, 'cli_enlace_reactivar')).toEqual([expect.objectContaining({ p_id: 60 })]);
  await page.locator('[data-f2a="hecho"]').click();
  await expect(ultimo(page)).toContainText('Contadora · Panadería La Espiga');
});

test('lo que cobra repite el monto y a quién, y espera un «sí» escrito: ni un toque ni la voz alcanzan', async ({ page }) => {
  const llamadas = await abrir(page);
  await pedir(page, 'Registra un pago de 171,35 de Clínica Santa Elena con IVA 22,35');
  const t = tarjeta(page);
  await expect(t).toHaveClass(/n2/);
  await expect(t).toContainText('Registrar un pago de US$ 171,35 de Clínica Santa Elena');
  await expect(t).toContainText('Plan Completo'); await expect(t).toContainText('IVA: US$ 22,35');
  await expect(t.getByRole('button', { name: 'Confirmar' })).toHaveCount(0);                        // no hay botón de un toque
  await page.evaluate(() => window.OfiAsistente.pedir('sí', { voz: true }));                        // dicho por voz: no vale
  await expect(ultimo(page)).toContainText('escribe «sí»');
  expect(de(llamadas, 'pago_registrar')).toHaveLength(0);
  await pedir(page, 'sí');
  await expect(ultimo(page)).toContainText('Pago de US$ 171,35 registrado');
  expect(de(llamadas, 'pago_registrar')).toEqual([expect.objectContaining({ empresa_id: 'e-clinica', plan: 'completo', total_usd: 171.35, iva_usd: 22.35 })]);
  expect(rpc(llamadas, 'oficina_asistente_anotar').find((x) => x.p_accion === 'pago_registrar')).toMatchObject({ p_nivel: 2, p_datos: expect.objectContaining({ monto_usd: 171.35 }) });
  // Un pago por revisar: repite cuánto y de quién; otra frase en vez de «sí» lo deja sin hacer.
  await pedir(page, 'aprueba el pago de Café Uno');
  await expect(tarjeta(page)).toContainText('Aprobar el pago de US$ 67,85 de Café Uno');
  await pedir(page, '¿qué tengo hoy?');
  expect(de(llamadas, 'pago_revisar')).toHaveLength(0);
  await expect(page.locator('#f2AsisP .f2-m')).toContainText('Dejé sin hacer lo anterior');
  // Sin el monto no propone nada: lleva al formulario.
  await pedir(page, 'registra un pago de Autos del Valle');
  await expect(ultimo(page)).toContainText('¿De cuánto es el pago');
  expect(de(llamadas, 'pago_registrar')).toHaveLength(1);
});

test('si no se puede dejar registro, no se hace: lleva al lugar para hacerlo a mano', async ({ page }) => {
  const llamadas = await abrir(page);
  await page.route('**/rest/v1/rpc/oficina_asistente_anotar', (r) => r.fulfill({ status: 404, json: { code: 'PGRST202', message: 'Could not find the function' } }));
  await pedir(page, 'suspende a Café Uno');
  await expect(tarjeta(page)).toContainText('Suspender Café Uno');
  await tarjeta(page).getByRole('button', { name: 'Confirmar' }).click();
  await expect(page.locator('#f2AsisP .f2-m')).toContainText('No pude dejar registro de esta acción, así que no la hice');
  expect(de(llamadas, 'estado')).toHaveLength(0);
  await page.locator('#f2AsisP .f2-ir').last().getByRole('button', { name: 'Llévame' }).click();
  await expect(page.locator('[data-sw="e-cafe"]')).toHaveClass(/ofi-aqui/);
});

test('aprobar una tarjeta y mandar un WhatsApp piden el toque; lo que necesita su pantalla, lleva a ella', async ({ page }) => {
  const llamadas = await abrir(page);
  await pedir(page, 'aprueba #2290');
  await expect(tarjeta(page)).toContainText('Aprobar: Calendario de ÜINKY');
  await tarjeta(page).getByRole('button', { name: 'Confirmar' }).click();
  await expect(ultimo(page)).toContainText('Hecho');
  expect(llamadas.filter((x) => x.tabla === 'tablero_agentes' && x.metodo === 'PATCH' && /id=eq\.2290/.test(x.filtro) && /"aprobado"/.test(x.cuerpo))).toHaveLength(1);
  expect(de(llamadas, 'ejecutar_aprobado')).toEqual([expect.objectContaining({ id: 2290 })]);
  await pedir(page, 'aprueba #2298');                                                               // pide el número de guía: no se aprueba desde aquí
  await expect(ultimo(page)).toContainText('número de guía');
  await pedir(page, 'aprueba la prueba de la cevichería');                                          // crea una cuenta y puede mostrar un enlace: en su tarjeta
  await expect(ultimo(page)).toContainText('se hace en su tarjeta');
  expect(de(llamadas, 'solicitud_decidir')).toHaveLength(0);
  expect(de(llamadas, 'ejecutar_aprobado')).toHaveLength(1);
  await pedir(page, 'mándale al 0101 por WhatsApp: «Hola, ya salió tu pedido»');
  await expect(tarjeta(page)).toContainText('099 000 0101'); await expect(tarjeta(page)).toContainText('«Hola, ya salió tu pedido»');
  expect(de(llamadas, 'enviar_manual')).toHaveLength(0);
  await tarjeta(page).getByRole('button', { name: 'Confirmar' }).click();
  await expect(ultimo(page)).toContainText('Mensaje enviado');
  expect(de(llamadas, 'enviar_manual')).toEqual([expect.objectContaining({ telefono: '+593990000101', texto: 'Hola, ya salió tu pedido' })]);
  const anotado = rpc(llamadas, 'oficina_asistente_anotar').find((x) => x.p_accion === 'wa_enviar');
  expect(anotado.p_destino).toBe('WhatsApp …0101');                                              // el registro no guarda el teléfono completo ni el texto del mensaje
  expect(JSON.stringify(anotado)).not.toMatch(/ya salió|593990000101/);
  // Un borrador se deja escrito en el chat, sin enviarlo.
  await pedir(page, 'arma un borrador para el chat 0103: «El de arroz es el más suave»');
  await expect(page.locator('#txt')).toHaveValue('El de arroz es el más suave');
  expect(de(llamadas, 'enviar_manual')).toHaveLength(1);
});

test('consultas directas: qué hay hoy, cómo va una cuenta y quién tiene enlace (sin mostrar ninguno)', async ({ page }) => {
  const llamadas = await abrir(page);
  await pedir(page, '¿Qué tengo hoy?');
  await expect(ultimo(page)).toContainText('Te necesitan (5 · 2 para hoy)');
  await expect(ultimo(page)).toContainText('Café Uno: US$ 67,85 por revisar');
  await pedir(page, '¿cómo va Clínica Santa Elena?');
  await expect(ultimo(page)).toContainText('(vencida)'); await expect(ultimo(page)).toContainText('1 alerta: La membresía venció hace 4 días');
  await pedir(page, '¿quién tiene enlace en autos del valle?');
  await expect(ultimo(page)).toContainText('Gerencia: último uso hace 2 h'); await expect(ultimo(page)).toContainText('compartido de antes');
  await pedir(page, '¿qué hago con la alerta de Autos del Valle?');
  await expect(ultimo(page)).toContainText('Revisa primero el acceso de Instagram');
  expect(de(llamadas, 'agente')).toEqual([expect.objectContaining({ empresa_id: 'e-autos' })]);
  expect(await page.locator('#f2AsisP').innerText()).not.toMatch(/https?:\/\/|#t=/);
  expect(nadaCambio(llamadas)).toEqual([]);
});

test('claves: lo que parece una clave no se usa, no se guarda y no sale del navegador', async ({ page }) => {
  const llamadas = await abrir(page);
  await expect(page.locator('#f2Hoy')).toBeVisible(); await page.waitForTimeout(600);       // «Hoy» ya terminó de leer
  const antes = llamadas.length;
  for (const t of ['mi contraseña es Quito2026!', 'usa este token eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxIn0.abc', 'https://creativewhisper.net/escucha/#t=0123456789abcdef0123456789abcdef', 'sk-ant-api03-AbCdEf123456789012']) {
    await pedir(page, t);
    await expect(ultimo(page)).toContainText('No lo uso ni lo guardo');
  }
  await expect(page.locator('#f2AsisP .f2-m > .yo')).toHaveText(['•••', '•••', '•••', '•••']);
  expect(llamadas.length).toBe(antes);                                                               // ni una llamada
  expect(await page.evaluate(() => JSON.stringify(window.OfiAsistente.chat))).not.toMatch(/Quito2026|eyJhbGci|#t=|sk-ant/);
  expect(await page.evaluate(() => window.OfiAsistente.pareceClave('la clave es revisar el plan de Café Uno'))).toBe(false);   // una frase normal no se confunde
  expect(await page.evaluate(() => window.OfiAsistente.tapar('abre https://x.test/escucha/#t=0123456789abcdef0123456789abcdef ya'))).not.toMatch(/0123456789abcdef/);
});

test('el modelo solo interpreta: lo que devuelve se valida aquí y lo que cambia algo sigue pidiendo el toque', async ({ page }) => {
  const visto = [];
  const modelo = (b) => {
    visto.push(b);
    if (/prolongue/.test(b.mensaje)) return { texto: 'Te llevo a su fecha de pago.', intencion: { tipo: 'ir', clave: 'cta_pagado', cuenta: 'Hotel Casa Arupo' } };
    if (/despidieron/.test(b.mensaje)) return { texto: 'Puedo revocarle el enlace.', intencion: { tipo: 'hacer', clave: 'enlace_revocar', cuenta: 'Autos del Valle', persona: 'Gerencia' } };
    if (/inventa/.test(b.mensaje)) return { texto: 'Listo: https://x.test/escucha/#t=0123456789abcdef0123456789abcdef', intencion: { tipo: 'hacer', clave: 'borrar_todo', cuenta: 'Café Uno' } };
    return { texto: 'No estoy seguro de qué necesitas.', intencion: { tipo: 'ninguna' } };
  };
  const llamadas = await abrir(page, { modelo });
  await pedir(page, 'necesito que al hotel se le prolongue lo que ya abonó');
  await expect(page.locator('[data-mes="e-hotel"]')).toHaveClass(/ofi-aqui/);
  expect(visto[0].contexto.lugares.some((l) => l.k === 'cta_pagado')).toBe(true);
  expect(visto[0].contexto.acciones.map((a) => a.k)).toContain('enlace_revocar');
  await pedir(page, 'a la gerente de autos del valle la despidieron ayer');
  await expect(tarjeta(page)).toContainText('Revocar el enlace de «Gerencia» en Autos del Valle');  // propone, no hace
  expect(de(llamadas, 'enlace_revocar')).toHaveLength(0);
  await tarjeta(page).getByRole('button', { name: 'Cancelar' }).click();
  await pedir(page, 'inventa algo raro por favor');
  await expect(ultimo(page)).toContainText('[enlace oculto]');                                      // una acción que no existe se ignora, y un enlace con llave se tapa
  await expect(ultimo(page)).not.toContainText('0123456789abcdef');
  expect(nadaCambio(llamadas).filter((x) => !x.rpc)).toEqual([]);
});

test('Clientes en el celular: salto a una cuenta y «Nuevo cliente» plegado; en la computadora, todos los enlaces en «Enlaces»', async ({ page, isMobile }) => {
  const llamadas = await abrir(page);
  await page.locator('nav button[data-tab="cli"]').click();
  if (isMobile) {
    await expect(page.locator('#f2Salto select option')).toHaveCount(9);
    await expect(page.locator('#ncNombre')).toBeHidden();
    await page.locator('#cuerpo > .card.nuevo > .marca').click();
    await expect(page.locator('#ncNombre')).toBeVisible();
    await page.locator('#f2Salto select').selectOption('e-hotel');
    await expect(page.locator('.card.cli:has([data-sw="e-hotel"]) .cab2')).toHaveClass(/ofi-aqui/);
    await expect(page.locator('.card.cli:has([data-sw="e-hotel"]) .cab2')).toBeInViewport();
  } else {
    await page.locator('#escLista tr[data-esc-cuenta="e-mora"]').click();
    await page.locator('#cuerpo [data-esc-tab="enlaces"]').click();
    const otros = page.locator('#cuerpo .f2-otros');
    await expect(otros.locator('button')).toHaveText(['Enlace para abrir su cuenta', /Nuevo enlace de alta/]);
    expect(de(llamadas, 'acceso')).toHaveLength(0);                                                 // abrir la pestaña no saca ningún enlace
    await otros.locator('[data-f2-alta]').click();
    await expect(page.locator('#cuerpo [data-enlace="e-mora"]')).toHaveClass(/ofi-aqui/);            // lleva al botón de siempre, en Resumen
    expect(de(llamadas, 'enlace')).toHaveLength(0);
  }
  expect(await sinDesborde(page)).toBe(true);
});

test('accesibilidad: sin fallos graves en «Hoy», «Ir a…» y el asistente; lo que se toca mide 32 px o más', async ({ page, isMobile }) => {
  await abrir(page);
  await expect(page.locator('#f2Hoy .f2-fila').first()).toBeVisible();
  await pedir(page, 'Revoca el enlace de la jefa de ventas de Autos del Valle');
  await expect(tarjeta(page)).toBeVisible();
  if (isMobile) await page.locator('[data-f2a="cerrar"]').click();
  if (isMobile) await page.locator('#f2Ir').click(); else await page.keyboard.press('Control+k');
  await page.locator('#f2Paleta input').fill('enlaces');
  await page.addScriptTag({ content: AXE });
  const v = await page.evaluate(async (zonas) => (await window.axe.run({ include: zonas.filter((z) => document.querySelector(z[0])?.getClientRects().length) }, { runOnly: ['wcag2a', 'wcag2aa'] }))
    .violations.filter((x) => ['critical', 'serious'].includes(x.impact)).map((x) => `${x.id} (${x.nodes.length}): ${x.nodes[0].html.slice(0, 140)}`), [['#f2Hoy'], ['#f2Paleta'], ['#f2AsisP'], ['#f2Ir'], ['#vApp nav']]);
  expect(v, v.join('\n')).toEqual([]);
  const chicos = await page.evaluate(() => [...document.querySelectorAll('#f2Hoy button, #f2AsisP button, #f2AsisP input, #f2Paleta li[data-i], #f2Ir, #f2Asis')]
    .filter((x) => x.getClientRects().length && x.getBoundingClientRect().height < 31.5).map((x) => (x.textContent || x.getAttribute('aria-label') || '').trim().slice(0, 30) + ' ' + Math.round(x.getBoundingClientRect().height)));
  expect(chicos, chicos.join(' | ')).toEqual([]);
});

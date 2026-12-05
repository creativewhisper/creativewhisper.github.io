// Fase 8 (4-dic-2026) · Mejora 13: «Tus datos» en Mi cuenta (Ajustes): descargar y pedir el borrado con doble confirmación.
// Las respuestas del servidor se simulan: no se descarga ni se borra nada real.
import { test, expect } from '@playwright/test';

async function ajustes(page, { pedidos, rol = 'dueno', via = 'sesion', borrar } = {}) {
  await page.addInitScript(() => { sessionStorage.setItem('cw-cuenta-token', 'a'.repeat(32)); });
  await page.route('**/functions/v1/cuenta-cliente', async (r) => { const b = r.request().postDataJSON() || {}; pedidos.push({ a: b.accion, b });
    const j = b.accion === 'inicio' ? { cuenta: { nombre: 'Bataka', etapa: 'activa', slug: 'bataka' }, usuario: { nombre: 'Prueba', rol, via }, plan: { nombre: 'Empresas' }, conexiones: [], panel: { token: 'b'.repeat(32) }, consumo: {}, resumen: {} }
      : b.accion === 'datos_descargar' ? { ok: true, url: 'https://ejemplo.test/datos.json', nombre: 'datos-bataka.json', filas: 120, incompleto: false }
      : b.accion === 'datos_borrar' ? (borrar ? borrar(b) : b.paso === 'confirmar' ? { ok: true, paso: 'hecho', registro: 7 } : { ok: true, paso: 'pedir', ficha: 'f'.repeat(12), escribe: 'Bataka', vale_minutos: 15 })
      : b.accion === 'ajustes' ? { web: {}, asistente: {}, ahora: {} } : b.accion === 'privacidad' ? { ok: true, gestionada: true } : {};
    if (j && j.__status) return r.fulfill({ status: j.__status, json: j.json });
    await r.fulfill({ json: j }); });
  await page.route('https://ejemplo.test/**', (r) => r.fulfill({ body: '{}', contentType: 'application/json', headers: { 'content-disposition': 'attachment; filename="datos.json"' } }));
  await page.route('**/functions/v1/panel-cliente', (r) => r.fulfill({ json: {} }));
  await page.route('**/functions/v1/agente-*', (r) => r.fulfill({ json: {} }));
  await page.goto('/cuenta/?lang=es#ajustes');
}

test('Tus datos: descargar pide el archivo y avisa cuántos registros trae', async ({ page }) => {
  const pedidos = []; await ajustes(page, { pedidos });
  await expect(page.locator('#datosTarjeta')).toContainText('Tus datos');
  await page.locator('#datosBajar').click();
  await expect.poll(() => pedidos.filter((p) => p.a === 'datos_descargar').length).toBe(1);
  await expect(page.locator('#datosAviso')).toContainText('120 registros');
});

test('Tus datos: borrar necesita escribir el nombre de la cuenta y no borra nada de inmediato', async ({ page }) => {
  const pedidos = []; await ajustes(page, { pedidos });
  await page.locator('#datosBorrar').click();
  const d = page.locator('#dlg');
  await expect(d).toContainText('No se puede deshacer');
  await expect(d).toContainText('el equipo lo revisa contigo');   // (Fase 9) al cliente se le habla del equipo, no de una persona
  await expect(page.locator('#datosConfirmar')).toBeDisabled();
  expect(pedidos.filter((p) => p.b?.paso === 'confirmar')).toHaveLength(0);                    // todavía no se pidió nada
  await page.locator('#datosEscrito').fill('Bataka');
  await page.locator('#datosConfirmar').click();
  await expect.poll(() => pedidos.find((p) => p.b?.paso === 'confirmar')?.b).toMatchObject({ accion: 'datos_borrar', escrito: 'Bataka', ficha: 'f'.repeat(12) });
  await expect(page.locator('#datosAviso')).toContainText('No se borró nada todavía');
});

test('Tus datos: si el nombre no coincide, el servidor lo rechaza y el diálogo sigue abierto', async ({ page }) => {
  const pedidos = []; await ajustes(page, { pedidos, borrar: (b) => (b.paso === 'confirmar' ? { __status: 400, json: { error: 'El nombre no coincide o pasó el tiempo. Vuelve a empezar.' } } : { ok: true, paso: 'pedir', ficha: 'f'.repeat(12), escribe: 'Bataka' }) });
  await page.locator('#datosBorrar').click();
  await page.locator('#datosEscrito').fill('Otra');
  await page.locator('#datosConfirmar').click();
  await expect(page.locator('#datosAvisoDlg')).toContainText('El nombre no coincide');
  await expect(page.locator('#dlg')).toBeVisible();
});

test('Tus datos: quien no es dueño no ve la tarjeta', async ({ page }) => {
  const pedidos = []; await ajustes(page, { pedidos, rol: 'admin' });
  await expect(page.locator('section[data-v="ajustes"]')).toBeVisible();
  await expect(page.locator('#datosTarjeta')).toHaveCount(0);
});

// Revisión 4-dic · Fase 2 (mejoras 2 y 3): pestaña «Salud» de la oficina. Errores por función, imágenes que rechaza el
// control por ruta, gasto diario en Higgsfield y Claude, avisos al 80 % y costo y margen por cliente. Todo simulado.
import { test, expect } from '@playwright/test';

const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const jwt = `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub: 'u-prueba', role: 'authenticated', aud: 'authenticated', email: 'admin@ejemplo.invalid', aal: 'aal1', session_id: 's1', exp: Math.floor(Date.now() / 1000) + 3600 })}.c2lnbmF0dXJh`;
const usuario = { id: 'u-prueba', aud: 'authenticated', role: 'authenticated', email: 'admin@ejemplo.invalid', factors: [], app_metadata: {}, user_metadata: {}, created_at: '2026-01-01T00:00:00Z' };
const sesion = { access_token: jwt, refresh_token: 'r', token_type: 'bearer', expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600, user: usuario };

const SALUD = {
  generado: '2026-12-04T19:51:53Z', dias: 14, registros_hasta: '2026-12-04',
  avisos: [{ clave: 'tope_higgsfield', nivel: 'aviso', titulo: 'Higgsfield: 82 % del tope', detalle: 'Van US$ 8,20 de US$ 10,00.' }, { clave: 'prueba_diaria', nivel: 'alerta', titulo: 'La prueba diaria del sitio falló', detalle: 'Terminó en «failure».' }],
  errores: [{ funcion: 'imagen-producto', fuente: 'imágenes con error', h24: 1, d7: 2 }, { funcion: 'cron:cli-tanda', fuente: 'trabajo programado fallido', h24: 0, d7: 1 }],
  rechazo: [{ ruta: 'escena', total: 8, rechazadas: 3, pct: 37.5, pruebas: 0 }, { ruta: 'componer', total: 45, rechazadas: 24, pct: 53.3, pruebas: 27 }],
  gasto: [{ dia: '2026-12-03', higgsfield_usd: 0.03, imagenes: 1, claude_usd: 0.122, llamadas: 10 }, { dia: '2026-12-04', higgsfield_usd: 1.2, imagenes: 25, claude_usd: 1.1, llamadas: 128 }],
  higgsfield: { acumulado_usd: 8.2, tope_usd: 10, pct: 82, mes_usd: 1.26 }, claude: { mes_usd: 1.38, proyeccion_usd: 11.85, tope_usd: null, pct: null },
  prueba: { ok: false, creado: '2026-12-04T12:51:00Z', enlace: 'https://github.com/creativewhisper/creativewhisper.github.io/actions/runs/1', detalle: { resumen: 'Terminó en «failure».', corrio: '2026-12-04T12:23:00Z' } },
  sondeo: { ok: true, creado: '2026-12-04T12:51:00Z', detalle: { resumen: 'Todas responden.' } },
};
const MARGEN = {
  mes: '2026-12', cerrado: false, nota: 'Costo = Claude + imágenes.',
  planes: [{ plan: 'esencial', plan_nombre: 'Esencial', cuentas: 2, cuentas_pago: 2, ingreso_usd: 118, costo_usd: 9.4, margen_usd: 108.6, margen_pct: 92, rentable: true },
    { plan: 'empresas', plan_nombre: 'Empresas', cuentas: 1, cuentas_pago: 1, ingreso_usd: null, costo_usd: 2.37, margen_usd: null, margen_pct: null, rentable: null }],
  cuentas: [{ empresa_id: 'e1', nombre: 'Bataka', plan_nombre: 'Empresas', es_prueba: false, precio_usd: null, claude_usd: 1.12, imagenes_usd: 1.26, costo_usd: 2.37, margen_usd: null, margen_pct: null },
    { empresa_id: 'e2', nombre: 'Café Uno', plan_nombre: 'Esencial', es_prueba: false, precio_usd: 59, claude_usd: 60.5, imagenes_usd: 1, costo_usd: 61.5, margen_usd: -2.5, margen_pct: -4.2 }],
};

async function preparar(page, { salud = SALUD, margen = MARGEN } = {}) {
  const llamadas = [];
  await page.addInitScript(([k, s]) => { try { localStorage.setItem(k, s); } catch (e) { /* nada */ } }, ['cw-oficina-movil', JSON.stringify(sesion)]);
  await page.route('**/auth/v1/user', (r) => r.fulfill({ json: usuario }));
  await page.route('**/auth/v1/token?grant_type=refresh_token', (r) => r.fulfill({ json: sesion }));
  await page.route('**/rest/v1/rpc/es_admin', (r) => r.fulfill({ json: true }));
  await page.route('**/functions/v1/operacion-cliente', (r) => {
    const b = JSON.parse(r.request().postData() || '{}'); llamadas.push(b);
    if (b.accion === 'salud_dw') return typeof salud === 'function' ? salud(r) : r.fulfill({ json: salud });
    if (b.accion === 'margen') return r.fulfill({ json: { ...margen, mes: b.mes || margen.mes } });
    return r.fulfill({ json: {} });
  });
  await page.route('**/functions/v1/!(operacion-cliente)', (r) => r.fulfill({ json: {} }));
  await page.route(/\/rest\/v1\/(?!rpc\/)/, (r) => r.fulfill({ json: [] }));
  await page.goto('/oficina/');
  await expect(page.locator('#vApp')).toBeVisible();
  await page.locator('nav button[data-tab="salud"]').click();
  return llamadas;
}

test('oficina · Salud: avisos al 80 %, prueba diaria, gasto por día, errores por función y rechazo por ruta', async ({ page }) => {
  const llamadas = await preparar(page);
  await expect(page.locator('#titulo')).toHaveText('Salud');
  const hoy = page.locator('#dwHoy');
  await expect(hoy).toContainText('Higgsfield: 82 % del tope');
  await expect(hoy).toContainText('La prueba diaria del sitio falló');
  await expect(hoy.locator('.salud-n')).toContainText('1 alerta');
  await expect(page.locator('#dwPrueba')).toContainText('falla');
  await expect(page.locator('#dwPrueba a')).toHaveAttribute('href', /actions\/runs\/1/);
  await expect(page.locator('#dwGasto')).toContainText('US$ 8,20');
  await expect(page.locator('#dwGasto')).toContainText('sin tope');
  await expect(page.locator('#dwGasto .dw-tabla tr')).toHaveCount(3);                  // encabezado + 2 días
  await expect(page.locator('#dwErrores')).toContainText('imagen-producto');
  await expect(page.locator('#dwErrores')).toContainText('cron:cli-tanda');
  await expect(page.locator('#dwRechazo')).toContainText('escena');
  await expect(page.locator('#dwRechazo')).toContainText('37,5 %');
  await expect(page.locator('#dwRechazo')).toContainText('27 de prueba');
  expect(llamadas.find((x) => x.accion === 'salud_dw')).toMatchObject({ dias: 14 });
  await expect(page.locator('#dwCuentas')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);   // sin scroll de lado en el celular
  if (process.env.CAPTURAS) await page.screenshot({ path: `${process.env.CAPTURAS}/oficina-salud-${test.info().project.name}.png`, fullPage: true });
});

test('oficina · Salud: costo y margen por cliente y qué planes son rentables; el mes se puede cambiar', async ({ page }) => {
  const llamadas = await preparar(page);
  const pl = page.locator('#dwPlanes');
  await expect(pl).toContainText('Esencial');
  await expect(pl.locator('tr', { hasText: 'Esencial' })).toContainText('sí');
  await expect(pl.locator('tr', { hasText: 'Empresas' })).toContainText('falta el precio');
  const cu = page.locator('#dwCuentas');
  await expect(cu.locator('tr', { hasText: 'Café Uno' }).locator('.dw-mal')).toContainText('US$ -2,50');
  await expect(cu.locator('tr', { hasText: 'Bataka' })).toContainText('sin precio');
  await page.locator('#dwMes').fill('2026-11');
  await page.locator('#dwMes').dispatchEvent('change');
  await expect.poll(() => llamadas.filter((x) => x.accion === 'margen').map((x) => x.mes)).toContain('2026-11');
});

test('oficina · Salud: sin avisos dice «Todo en orden»; si la función falla, lo dice', async ({ page }) => {
  await preparar(page, { salud: { ...SALUD, avisos: [], errores: [], rechazo: [], prueba: null } });
  await expect(page.locator('#dwHoy')).toContainText('Todo en orden');
  await expect(page.locator('#dwErrores')).toContainText('Sin errores en los últimos 7 días');
  await page.locator('nav button[data-tab="para"]').click();
  await page.unroute('**/functions/v1/operacion-cliente');
  await page.route('**/functions/v1/operacion-cliente', (r) => r.fulfill({ status: 500, json: { error: 'falló la base' } }));
  await page.locator('nav button[data-tab="salud"]').click();
  await expect(page.locator('#cuerpo')).toContainText('No se pudo cargar la salud');
});

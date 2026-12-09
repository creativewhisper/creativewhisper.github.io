// 9-dic-2026 · Ads con Meta: la cuenta de anuncios se conecta en Mi cuenta → Conexiones (otra ventana de Meta, con permisos de
// ads) y en Studio → Ads «Lanzar en pausa» crea el ad en Meta APAGADO (la persona lo enciende en Ads Manager). Lo gastado y los
// resultados vienen de Meta y se actualizan con «Actualizar desde Meta». Respuestas simuladas: no se crea ni se gasta nada.
import { test, expect } from '@playwright/test';
import { montar } from './recorrido-datos.mjs';

const CX_ANUNCIOS = { canal: 'anuncios', nombre: 'Cuenta de anuncios de Meta', estado: 'sin_conectar', detalle: null, accion: 'conectar', modo: 'boton', nota: 'Para crear en Meta, apagados, los ads que apruebes en Studio → Ads. Tú los enciendes en Ads Manager.' };
const ENLACE = 'https://adsmanager.facebook.com/adsmanager/manage/campaigns?act=123456789&selected_campaign_ids=7001';
const ad = (id, x) => ({ id, marca: '', post_id: 801, origen: 'sentimiento', estado: 'listo', titulo: 'Café de temporada ' + id, por_que: '3 personas preguntaron por el café de temporada.', publico: { texto: 'Personas en Quito', edad: '18 a 54' },
  texto: 'Nuestro café de temporada ya llegó. Ven a probarlo.', confirmar: [], avisos: [], presupuesto_usd: 5, dias: 2, diario_usd: 2.5, mes: '2026-12-01', objetivo: 'reconocimiento', destino: 'instagram', inicio: null, fin: null,
  imagen: 'https://ejemplo.test/ad.jpg', aprobado_por: 'Ana Pérez', gastado_usd: null, resultados: null, demo: false, ejemplo: null, meta: null, ...x });
function ads({ conectado = true, lista = [ad(701, {}), ad(702, { estado: 'lanzado', gastado_usd: 3.25, resultados: { impresiones: 1500, alcance: 900, clics_enlace: 0, interacciones: 55 }, meta: { estado: 'ACTIVE', estado_txt: 'Encendido en Meta', enlace: ENLACE, leido: new Date().toISOString(), error: null, completo: true } })] } = {}) {
  return { listo_db: true, mes: '2026-12-01', hoy: '2026-12-09', marcas: [], trato: 'tu', modo_demo: false,
    por_marca: [{ marca: '', tope: 50, comprometido: 10, restante: 40, uso_pct: 20, por_aprobar: 0, listos: 1, activos: 1, pausados: 0, terminados: 0, descartados: 0, gastado_usd: conectado ? 3.25 : null,
      resultados: conectado ? { impresiones: 1500, alcance: 900, clics_enlace: 0, interacciones: 55 } : null, usado_usd: null, usado_pct: null, ejemplo: null, nota: null }],
    ads: lista, descartados: [], ejemplo: false,
    conexion: conectado ? { conectado: true, cuenta: 'Cuenta Café', moneda: 'USD', pagina: 'Café Prueba', vence: null, motivo: null } : { conectado: false, motivo: 'Conecta tu cuenta de anuncios en Mi cuenta → Conexiones: así se crean tus ads en Meta (apagados) y se ve lo gastado.' },
    lanzar: { encendido: true, meta: 'sin_pedir', cuenta_anuncios: conectado, falta: conectado ? [] : ['Conectar tu cuenta de anuncios de Meta (Mi cuenta → Conexiones).'], objetivos: ['trafico', 'reconocimiento', 'interaccion'] },
    puedo: { editar: true, aprobar: true, presupuesto: true } };
}

test('Conexiones · «Cuenta de anuncios de Meta»: abre la ventana de Meta con su configuración y vuelve conectada', async ({ page }) => {
  const pedidos = [];
  await page.route('https://www.facebook.com/**', (r) => r.fulfill({ body: '<html><body>Meta (simulado)</body></html>', contentType: 'text/html' }));
  await montar(page, { pedidos, cambios: { cuenta: {
    conexiones: (_b, base) => ({ ...base, conexiones: [...base.conexiones, CX_ANUNCIOS] }),
    anuncios_iniciar: { ok: true, modo: 'boton', url: 'https://www.facebook.com/v23.0/dialog/oauth?config_id=1161290253152144&state=fa.prueba' },
    anuncios_conectar: (b) => (b.codigo === 'cod123' && b.estado === 'fa.prueba' ? { ok: true, cuenta: 'Cuenta Café', moneda: 'USD', pagina: 'Café Prueba', vence: null, falta: null } : { __status: 400, json: { error: 'El permiso venció' } }),
  } } });
  await page.goto('/cuenta/?lang=es#conexiones');
  const tarjeta = page.locator('[data-canal="anuncios"]');
  await expect(tarjeta).toContainText('Cuenta de anuncios de Meta');
  await expect(tarjeta).toContainText('apagados');
  await Promise.all([page.waitForURL(/facebook\.com.*config_id=1161290253152144/), tarjeta.getByRole('button', { name: 'Conectar mi cuenta de anuncios' }).click()]);
  expect(pedidos).toContain('cuenta:anuncios_iniciar');
  // La vuelta de Meta: el código y el estado con «fa.».
  await page.goto('/cuenta/?code=cod123&state=fa.prueba');
  await expect(page.locator('dialog, .dialogo').filter({ hasText: 'Cuenta de anuncios conectada' }).first()).toBeVisible();
  await expect(page.getByText('Cuenta Café')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Ir a Ads' }).first()).toHaveAttribute('href', '/panel/#/ads');
  expect(pedidos).toContain('cuenta:anuncios_conectar');
});

test('Ads · conectada: «Lanzar en pausa» crea el ad en Meta apagado, con el enlace a Ads Manager', async ({ page }) => {
  const pedidos = [], lanzados = [];
  await montar(page, { pedidos, cambios: { panel: {
    ads_ver: () => ads(),
    ads_leer: (b) => ({ ok: true, leidos: b.forzar ? 1 : 0 }),
    ad_lanzar: (b) => { lanzados.push(b); return Number(b.confirmo) === 5 ? { ok: true, estado: 'pausado', enlace: ENLACE, mensaje: 'Listo: tu ad está creado en Meta y APAGADO. Revísalo y enciéndelo en Ads Manager cuando quieras. No gasta nada mientras esté apagado.' }
      : { __status: 409, json: { apagado: true, error: 'Todavía no se puede lanzar.', falta: ['Confirmar en ese momento escribiendo el monto (US$ 5.00).'] } }; },
  } } });
  await page.goto('/panel/?lang=es#/ads');
  await expect(page.locator('.ad-con')).toContainText('Cuenta Café');
  await expect(page.locator('.ad-con')).toContainText('apagados');
  await expect(page.locator('.ad-falta')).toHaveCount(0);
  // El ad encendido: estado de Meta, lo gastado real y el enlace a Ads Manager.
  const vivo = page.locator('#ad-702');
  await expect(vivo).toContainText('Encendido en Meta');
  await expect(vivo).toContainText(/US\$ 3[.,]25/);
  await expect(vivo.getByRole('link', { name: 'Abrir en Ads Manager' })).toHaveAttribute('href', ENLACE);
  // Lanzar en pausa: el monto mal escrito no pasa y dice qué falta.
  const listo = page.locator('#ad-701');
  await listo.getByRole('button', { name: 'Lanzar en pausa' }).click();
  await expect(page.locator('#stDialogo')).toContainText('apagado');
  await page.locator('#adConfirmo').fill('4');
  await page.locator('#stDialogo').getByRole('button', { name: 'Crear en Meta, apagado' }).click();
  await expect(page.locator('#stDialogo')).toContainText('escribiendo el monto');
  await page.locator('#stDialogo').getByRole('button', { name: 'Entendido' }).click();
  // Con el monto exacto se crea apagado y aparece el enlace.
  await listo.getByRole('button', { name: 'Lanzar en pausa' }).click();
  await page.locator('#adConfirmo').fill('5');
  await page.locator('#stDialogo').getByRole('button', { name: 'Crear en Meta, apagado' }).click();
  await expect(page.locator('#stDialogo')).toContainText('APAGADO');
  await expect(page.locator('#stDialogo').getByRole('link', { name: 'Abrir en Ads Manager' })).toHaveAttribute('href', ENLACE);
  expect(lanzados.map((x) => String(x.confirmo))).toEqual(['4', '5']);
  await page.locator('#stDialogo').getByRole('button', { name: 'Listo' }).click();
  // Actualizar desde Meta: pide leer ya.
  await page.getByRole('button', { name: 'Actualizar desde Meta' }).click();
  await expect(page.locator('.toast')).toContainText('datos de Meta al día');
  expect(pedidos.filter((p) => p === 'panel:ads_leer').length).toBeGreaterThanOrEqual(1);
});

test('Ads · sin la cuenta de anuncios: dice qué falta, lleva a Conexiones y no inventa números', async ({ page }) => {
  const pedidos = [];
  await montar(page, { pedidos, cambios: { panel: { ads_ver: () => ads({ conectado: false, lista: [ad(701, {})] }) } } });
  await page.goto('/panel/?lang=es#/ads');
  await expect(page.locator('.ad-falta')).toContainText('Para crear tus ads en Meta (apagados) falta');
  await expect(page.locator('.ad-falta')).toContainText('Conectar tu cuenta de anuncios');
  await expect(page.locator('.ad-con a')).toHaveAttribute('href', '/cuenta/#conexiones');
  await expect(page.locator('.ad-kpi .sin').first()).toHaveText('Sin conectar');
  await expect(page.getByRole('button', { name: 'Lanzar en pausa' })).toBeDisabled();
  expect(pedidos).not.toContain('panel:ads_leer');
  expect(pedidos).not.toContain('panel:ad_lanzar');
});

test('Ads · en inglés: «Launch paused» y «Refresh from Meta»', async ({ page }) => {
  await montar(page, { cambios: { panel: { ads_ver: () => ads(), ads_leer: { ok: true, leidos: 0 } } } });
  await page.goto('/panel/?lang=en#/ads');
  await expect(page.getByRole('button', { name: 'Launch paused' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Refresh from Meta' })).toBeVisible();
  await expect(page.locator('.ad-con')).toContainText('turned off');
});

test('Conexiones · «Cambiar cuenta o página» elige entre las que se dieron en Meta', async ({ page }) => {
  const pedidos = [], elegidos = [];
  const conectada = { ...CX_ANUNCIOS, estado: 'conectado', accion: 'quitar', detalle: 'Matías Toro · USD · firma Torote Gym Wear',
    opciones: { cuentas: [{ id: '2601572120340089', nombre: 'Matías Toro', moneda: 'USD' }, { id: '1607932954681290', nombre: '1607932954681290', moneda: 'USD' }], cuenta: '2601572120340089',
      paginas: [{ id: '1485372274649693', nombre: 'Torote Gym Wear' }, { id: '1342793165594690', nombre: 'Üinky Jabones Artesanales' }], pagina: '1485372274649693' } };
  await montar(page, { pedidos, cambios: { cuenta: {
    conexiones: (_b, base) => ({ ...base, conexiones: [...base.conexiones, conectada] }),
    anuncios_elegir: (b) => { elegidos.push(b); return { ok: true, cuenta: '1607932954681290', pagina: 'Üinky Jabones Artesanales', falta: null }; },
  } } });
  await page.goto('/cuenta/?lang=es#conexiones');
  const tarjeta = page.locator('[data-canal="anuncios"]');
  await tarjeta.getByRole('button', { name: 'Cambiar cuenta o página' }).click();
  await expect(page.locator('#faCuenta option')).toHaveCount(2);
  await page.locator('#faCuenta').selectOption('1607932954681290');
  await page.locator('#faPagina').selectOption('1342793165594690');
  await page.getByRole('button', { name: 'Usar estas' }).click();
  await expect(page.locator('#conDetalle')).toContainText('firma Üinky Jabones Artesanales');
  expect(elegidos).toEqual([{ cuenta: '1607932954681290', pagina: '1342793165594690' }].map((x) => expect.objectContaining(x)));
});

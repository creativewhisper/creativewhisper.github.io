// 10-dic-2026 · T1: acuerdo de confidencialidad para entrar a una demo (assets/acuerdo-demo.js y /acuerdo-demo/).
// La base se simula (demo_acuerdo_estado, demo_acuerdo_aceptar y demo_acuerdo_texto): no se usa ninguna clave real ni se
// registra nada. Se prueba en computadora y celular, en español y en inglés:
//  · la pantalla sale antes de todo y no deja pasar sin aceptar (ninguna llamada a las funciones de la cuenta);
//  · el correo se valida (formato y dominio de la empresa);
//  · al aceptar entra y no vuelve a salir en ese navegador; sale de nuevo con una versión nueva o a los 90 días;
//  · con el servidor caído no deja pasar;
//  · en cuentas que no son demo (o con el acuerdo apagado) no sale;
//  · la página del acuerdo: «Aceptar» acepta y vuelve, «Volver» regresa sin aceptar.
// Con T1_CAPTURAS=<carpeta> guarda capturas.
import { test, expect } from '@playwright/test';
import { montar } from './recorrido-datos.mjs';

const T = 'a'.repeat(32);   // la clave que deja montar() en la pestaña
const CAP = process.env.T1_CAPTURAS;
const tam = (info) => (info.project.name === 'cel' ? '390' : '1366');

// La base simulada. requiere: si el enlace pide el acuerdo. caida: «aceptar» no responde. estadoCaido: «estado» no responde.
async function base(page, o = {}) {
  const s = { requiere: true, version: 1, dominios: ['empresa.ec'], caida: false, estadoCaido: false, revision: false, estado: 0, aceptar: [], ...o };
  await page.route('**/rest/v1/rpc/demo_acuerdo_estado', (r) => {
    s.estado++;
    if (s.estadoCaido) return r.abort('failed');
    return r.fulfill({ json: s.requiere ? { requiere: true, version: s.version, enlace: 65 } : { requiere: false } });
  });
  await page.route('**/rest/v1/rpc/demo_acuerdo_aceptar', (r) => {
    const b = r.request().postDataJSON() || {}; s.aceptar.push(b);
    if (s.caida) return r.fulfill({ status: 503, json: { message: 'caída' } });
    if (!s.requiere) return r.fulfill({ json: { ok: false, error: 'enlace' } });
    if (b.p_version !== s.version) return r.fulfill({ json: { ok: false, error: 'version', version: s.version } });
    const c = String(b.p_correo || '').trim().toLowerCase();
    if (!/^[a-z0-9._%+-]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/.test(c)) return r.fulfill({ json: { ok: false, error: 'correo' } });
    if (!s.dominios.includes(c.split('@')[1])) return r.fulfill({ json: { ok: false, error: 'dominio' } });
    return r.fulfill({ json: { ok: true, version: s.version } });
  });
  await page.route('**/rest/v1/rpc/demo_acuerdo_texto', (r) => r.fulfill({ json: { version: 1, aprobado: true, revision_legal: s.revision, vigente: s.version } }));
  return s;
}
// Las llamadas de la página a las funciones de la cuenta (lo que el acuerdo retiene).
function funciones(page) {
  const v = [];
  page.on('request', (q) => { if (/\.supabase\.co\/functions\/v1\//.test(q.url())) v.push(q.url().split('/').pop()); });
  return v;
}
async function soloElAcuerdo(page, llamadas, idioma = 'es') {
  const a = page.locator('#cwAcuerdo');
  await expect(a).toBeVisible();
  await expect(a.getByRole('heading', { level: 1 })).toHaveText(idioma === 'en' ? 'By accepting, you promise to keep this demo secret. We trust you.' : 'Al aceptar, prometes mantener esta demo en secreto. Confiamos en ti.');
  await expect(a.getByRole('button')).toHaveText(idioma === 'en' ? 'Accept and enter' : 'Aceptar e ingresar');
  await expect(a.getByLabel(idioma === 'en' ? 'Your company email' : 'Correo de tu empresa')).toBeVisible();
  await expect(a.getByRole('link', { name: idioma === 'en' ? 'Read the full agreement' : 'Leer el acuerdo completo' })).toBeVisible();
  await expect(a.locator('img')).toHaveAttribute('src', /assets\/pwa\/icono-192\.png$/);
  await page.waitForTimeout(800);
  expect(llamadas, 'ninguna llamada a las funciones de la cuenta antes de aceptar').toEqual([]);
  const visible = await page.evaluate(() => [...document.body.children].filter((e) => e.id !== 'cwAcuerdo' && e.getClientRects().length && getComputedStyle(e).display !== 'none').map((e) => e.id || e.tagName));
  expect(visible, 'nada de la cuenta a la vista').toEqual([]);
  const ancho = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]);
  expect(ancho[0]).toBeLessThanOrEqual(ancho[1]);
  const caja = await a.getByRole('button').boundingBox();
  expect(caja.x).toBeGreaterThanOrEqual(0);
  expect(caja.x + caja.width).toBeLessThanOrEqual(ancho[1]);
}
const entrar = async (page, correo) => { await page.locator('#cwAcCorreo').fill(correo); await page.locator('#cwAcBoton').click(); };

test('Mi cuenta (demo con acuerdo): la pantalla sale antes de todo, valida el correo y al aceptar entra', async ({ page }, info) => {
  await montar(page); const s = await base(page); const f = funciones(page);
  await page.goto(`/cuenta/?lang=es#t=${T}`);
  await soloElAcuerdo(page, f);
  if (CAP) await page.screenshot({ path: `${CAP}/acuerdo-es-${tam(info)}.png` });
  await entrar(page, 'no-es-correo');
  await expect(page.locator('#cwAcError')).toHaveText('Escribe un correo válido.');
  await entrar(page, 'persona@gmail.com');
  await expect(page.locator('#cwAcError')).toHaveText('Usa el correo de tu empresa.');
  expect(f).toEqual([]);
  await entrar(page, 'Gerente@Empresa.ec');
  await expect(page.locator('#cwAcuerdo')).toHaveCount(0);
  await expect(page.locator('#tabs')).toBeVisible();
  await expect.poll(() => f.length).toBeGreaterThan(0);
  const ultima = s.aceptar.at(-1);
  expect(ultima).toMatchObject({ p_token: T, p_version: 1, p_correo: 'Gerente@Empresa.ec' });
  expect(ultima.p_agente).toBeTruthy();
  // En el navegador queda solo la huella corta de la clave, la versión y la fecha (nunca la clave ni el correo).
  const guardado = await page.evaluate(() => localStorage.getItem('cw-acuerdo-demo'));
  expect(guardado).not.toContain(T); expect(guardado.toLowerCase()).not.toContain('empresa.ec');
  // El mismo navegador no lo vuelve a ver (otra página de la cuenta, y al recargar).
  await page.goto('/panel/?lang=es#/inicio');
  await page.waitForTimeout(600);
  await expect(page.locator('#cwAcuerdo')).toHaveCount(0);
  await page.goto(`/escucha/#t=${T}`);
  await expect(page.locator('#famBox .fam').first()).toBeVisible();
  await expect(page.locator('#cwAcuerdo')).toHaveCount(0);
  expect(s.aceptar.length).toBe(2);   // el formato se revisa antes de llamar
});

test('Studio y el panel de escucha (en inglés): la pantalla en inglés y nada carga sin aceptar', async ({ page }, info) => {
  await montar(page); await base(page); const f = funciones(page);
  await page.goto('/panel/?lang=en#/inicio');
  await soloElAcuerdo(page, f, 'en');
  if (CAP) await page.screenshot({ path: `${CAP}/acuerdo-en-${tam(info)}.png` });
  await entrar(page, 'someone@other.com');
  await expect(page.locator('#cwAcError')).toHaveText('Use your company email.');
  await page.goto(`/escucha/?lang=en#t=${T}`);
  await soloElAcuerdo(page, f, 'en');
  await entrar(page, 'ceo@empresa.ec');
  await expect(page.locator('#famBox .fam').first()).toBeVisible();
  await expect(page.locator('#cwAcuerdo')).toHaveCount(0);
});

test('Sale de nuevo con una versión nueva del acuerdo y a los 90 días', async ({ page }) => {
  await montar(page); const s = await base(page); const f = funciones(page);
  await page.goto(`/cuenta/?lang=es#t=${T}`);
  await entrar(page, 'a@empresa.ec');
  await expect(page.locator('#tabs')).toBeVisible();
  s.version = 2; f.length = 0;
  await page.goto('about:blank');   // carga nueva (ir a la misma dirección con otro # no recarga)
  await page.goto(`/cuenta/?lang=es#t=${T}`);
  await soloElAcuerdo(page, f);
  await entrar(page, 'a@empresa.ec');
  await expect(page.locator('#tabs')).toBeVisible();
  expect(s.aceptar.at(-1).p_version).toBe(2);
  // 91 días después (se envejece la fecha guardada): se vuelve a pedir.
  await page.evaluate(() => { const t = JSON.parse(localStorage.getItem('cw-acuerdo-demo')); for (const k in t) t[k].en -= 91 * 86400000; localStorage.setItem('cw-acuerdo-demo', JSON.stringify(t)); });
  f.length = 0;
  await page.goto('about:blank');   // que sea una carga nueva (no solo un cambio de #)
  await page.goto(`/cuenta/?lang=es#t=${T}`);
  await soloElAcuerdo(page, f);
});

test('Si se publicó otra versión mientras escribía, acepta la vigente sin salir de la pantalla', async ({ page }) => {
  await montar(page); const s = await base(page);
  await page.goto(`/cuenta/?lang=es#t=${T}`);
  await expect(page.locator('#cwAcuerdo')).toBeVisible();
  s.version = 3;   // se publicó otra versión mientras la persona escribía: se acepta la vigente
  await entrar(page, 'a@empresa.ec');
  await expect(page.locator('#tabs')).toBeVisible();
  expect(s.aceptar.map((x) => x.p_version)).toEqual([1, 3]);
});

test('Con el servidor caído no deja pasar', async ({ page }) => {
  await montar(page); const s = await base(page, { caida: true }); const f = funciones(page);
  await page.goto(`/cuenta/?lang=es#t=${T}`);
  await soloElAcuerdo(page, f);
  await entrar(page, 'a@empresa.ec');
  await expect(page.locator('#cwAcError')).toHaveText('No pudimos registrar tu aceptación, intenta de nuevo.');
  await expect(page.locator('#cwAcBoton')).toBeEnabled();
  await page.waitForTimeout(600);
  expect(f).toEqual([]);
  await expect(page.locator('#cwAcuerdo')).toBeVisible();
  // Tampoco al recargar si «estado» no responde: este navegador ya sabe que el enlace pide el acuerdo y no lo aceptó.
  s.estadoCaido = true;
  await page.goto(`/cuenta/?lang=es#t=${T}`);
  await soloElAcuerdo(page, f);
  await entrar(page, 'a@empresa.ec');
  await expect(page.locator('#cwAcError')).toHaveText('No pudimos registrar tu aceptación, intenta de nuevo.');
  expect(f).toEqual([]);
  // Cuando vuelve, entra.
  s.caida = false;
  await entrar(page, 'a@empresa.ec');
  await expect(page.locator('#tabs')).toBeVisible();
});

test('En cuentas que no son demo (o con el acuerdo apagado) no sale', async ({ page }) => {
  await montar(page); const s = await base(page, { requiere: false });
  await page.goto(`/cuenta/?lang=es#t=${T}`);
  await expect(page.locator('#tabs')).toBeVisible();
  await expect(page.locator('#cwAcuerdo')).toHaveCount(0);
  await page.goto('/panel/?lang=es#/inicio');
  await page.waitForTimeout(600);
  await expect(page.locator('#cwAcuerdo')).toHaveCount(0);
  await page.goto(`/escucha/#t=${'b'.repeat(32)}`);
  await expect(page.locator('#famBox .fam').first()).toBeVisible();
  await expect(page.locator('#cwAcuerdo')).toHaveCount(0);
  expect(s.estado).toBeGreaterThanOrEqual(3);
  expect(s.aceptar).toEqual([]);
});

test('Si la función no existe (404) o responde vacío, la página sigue como siempre', async ({ page }) => {
  await montar(page);
  await page.route('**/rest/v1/rpc/demo_acuerdo_estado', (r) => r.fulfill({ status: 404, json: { message: 'no existe' } }));
  await page.goto(`/cuenta/?lang=es#t=${T}`);
  await expect(page.locator('#tabs')).toBeVisible();
  await expect(page.locator('#cwAcuerdo')).toHaveCount(0);
});

test('Quien entra con su correo (sin enlace) no pregunta nada', async ({ page }) => {
  await page.addInitScript(() => { try { sessionStorage.clear(); } catch (e) { /* sin almacenamiento */ } });
  const s = await base(page);
  await page.goto('/cuenta/?lang=es');
  await expect(page.locator('#vEntrar')).toBeVisible();
  await expect(page.locator('#cwAcuerdo')).toHaveCount(0);
  expect(s.estado).toBe(0);
});

test('Desde la pantalla, «Leer el acuerdo completo» abre el texto: «Volver» regresa sin aceptar y «Aceptar» entra', async ({ page }, info) => {
  await montar(page); const s = await base(page); const f = funciones(page);
  await page.goto(`/escucha/?lang=es#t=${T}&contenido`);
  await expect(page.locator('#cwAcuerdo')).toBeVisible();
  await page.locator('#cwAcCorreo').fill('gerencia@empresa.ec');
  await page.locator('#cwAcuerdo').getByRole('link', { name: 'Leer el acuerdo completo' }).click();
  await expect(page).toHaveURL(/\/acuerdo-demo\/$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Acuerdo de confidencialidad');
  await expect(page.locator('#tdBorrador')).toBeVisible();
  await expect(page.locator('#tdAceptar')).toBeVisible();
  await expect(page.locator('#tdCorreo')).toHaveValue('gerencia@empresa.ec');
  if (CAP) { await page.screenshot({ path: `${CAP}/pagina-es-${tam(info)}.png`, fullPage: info.project.name === 'cel' ? false : true }); await page.locator('#tdAceptar').screenshot({ path: `${CAP}/pagina-aceptar-es-${tam(info)}.png` }); }
  await page.getByRole('button', { name: 'Volver' }).click();
  await expect(page).toHaveURL(/\/escucha\/\?lang=es#contenido$/);
  await expect(page.locator('#cwAcuerdo')).toBeVisible();
  expect(s.aceptar).toEqual([]);
  expect(f).toEqual([]);
  // Otra vez al texto, y esta vez «Aceptar» (con un correo de otro dominio primero).
  await page.locator('#cwAcuerdo').getByRole('link', { name: 'Leer el acuerdo completo' }).click();
  await page.locator('#tdCorreo').fill('yo@gmail.com');
  await page.getByRole('button', { name: 'Aceptar' }).click();
  await expect(page.locator('#tdError')).toHaveText('Usa el correo de tu empresa.');
  await page.locator('#tdCorreo').fill('gerencia@empresa.ec');
  await page.getByRole('button', { name: 'Aceptar' }).click();
  await expect(page).toHaveURL(/\/escucha\/\?lang=es#contenido$/);
  await expect(page.locator('#cwAcuerdo')).toHaveCount(0);
  await expect.poll(() => f.length).toBeGreaterThan(0);
  expect(s.aceptar.at(-1)).toMatchObject({ p_token: T, p_version: 1, p_correo: 'gerencia@empresa.ec' });
});

test('La página del acuerdo, abierta sola, no tiene botones; dice «borrador» hasta que lo revisa el abogado; en inglés también', async ({ page }, info) => {
  await page.addInitScript(() => { try { sessionStorage.clear(); } catch (e) { /* sin almacenamiento */ } });
  const s = await base(page);
  await page.goto('/acuerdo-demo/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Acuerdo de confidencialidad');
  await expect(page.locator('#tdAceptar')).toBeHidden();
  await expect(page.locator('#tdBorrador')).toContainText('Borrador para revisión de abogado');
  await expect(page.locator('#acuerdo')).toHaveAttribute('data-version', '1');
  await expect(page.locator('#acuerdo')).toContainText('LOPDP');
  await expect(page.locator('#acuerdo a[href="../privacidad.html"]')).toHaveCount(1);
  const ancho = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]);
  expect(ancho[0]).toBeLessThanOrEqual(ancho[1]);
  await page.getByRole('link', { name: 'English' }).click();
  await expect(page).toHaveURL(/\/acuerdo-demo\/en\/$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Confidentiality agreement');
  await expect(page.locator('#tdBorrador')).toContainText('Draft for review by a lawyer');
  await expect(page.locator('#acuerdo')).toHaveAttribute('data-version', '1');
  await expect(page.locator('#acuerdo a[href="../../privacy.html"]')).toHaveCount(1);
  if (CAP) await page.screenshot({ path: `${CAP}/pagina-en-${tam(info)}.png` });
  s.revision = true;
  await page.reload();
  await expect(page.locator('#tdBorrador')).toBeHidden();
});

// 10-dic-2026 · T1: Oficina → Clientes → cuenta en modo demo → «Acuerdo de la demo» (oficina/acuerdo-demo.js), y la tarjeta
// «Entró a la demo…» de Para ti con un solo botón «Visto». La base se simula (demo_acuerdo_*); no se toca ninguna cuenta real.
import { test, expect } from '@playwright/test';
import { montar } from './oficina-datos.mjs';

async function base(page) {
  const s = { textos: [], acuerdo: false, dominios: ['empresa.ec'], llamadas: [] };
  await page.route('**/rest/v1/rpc/demo_acuerdo_*', (r) => {
    const fn = new URL(r.request().url()).pathname.split('/').pop(), b = r.request().postDataJSON() || {};
    s.llamadas.push({ fn, ...b });
    if (fn === 'demo_acuerdo_oficina') return r.fulfill({ json: { modo_demo: true, acuerdo: s.acuerdo, dominios: s.dominios, textos: s.textos, total: 1,
      aceptaciones: [{ id: 1, correo: 'gerencia@empresa.ec', enlace_id: 65, persona: 'Gerencia (demo)', version: 1, creado: '2026-12-09T20:00:00Z', agente: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Version/17.0 Mobile/15E148 Safari/604.1' }] } });
    if (fn === 'demo_acuerdo_texto_aprobar') { s.textos = [{ version: b.p_version, huella_es: b.p_huella_es, huella_en: b.p_huella_en, aprobado_por: 'admin@ejemplo.invalid', aprobado_en: '2026-12-10T05:00:00Z', revision_legal: false }]; return r.fulfill({ json: { ok: true, version: b.p_version } }); }
    if (fn === 'demo_acuerdo_texto_revision_legal') { s.textos[0].revision_legal = true; s.textos[0].revision_legal_en = '2026-12-10T05:10:00Z'; return r.fulfill({ json: { ok: true } }); }
    if (fn === 'demo_acuerdo_ajustes') { if (b.p_dominios) s.dominios = b.p_dominios; if (typeof b.p_acuerdo === 'boolean') s.acuerdo = b.p_acuerdo; return r.fulfill({ json: { ok: true, acuerdo: s.acuerdo, dominios: s.dominios } }); }
    return r.fulfill({ json: {} });
  });
  return s;
}

test('Acuerdo de la demo en la Oficina: aprobar el texto, abogado, dominios, interruptor y quién entró', async ({ page, isMobile }) => {
  await montar(page); const s = await base(page);
  page.on('dialog', (d) => d.accept());
  await page.goto('/oficina/');
  await expect(page.locator('#vApp')).toBeVisible();
  await page.locator('nav button[data-tab="cli"]').click();
  if (!isMobile) await page.locator('#escLista tr[data-esc-cuenta="e-rios"]').click();
  const bloque = page.locator('details[data-acuerdo-demo="e-rios"]');
  await expect(bloque).toHaveCount(1);
  await expect(page.locator('details[data-acuerdo-demo]')).toHaveCount(1);   // solo en la cuenta en modo demo
  await bloque.locator('summary').click();
  const de = page.locator('[data-ad-de="e-rios"]');
  await expect(de).toContainText('Texto publicado: v1 · sin aprobar');
  await expect(de.locator('input[data-ad="interruptor"]')).toBeDisabled();
  await expect(de).toContainText('gerencia@empresa.ec');
  await expect(de).toContainText('#65 · Gerencia (demo)');
  await expect(de).toContainText('Safari · iPhone/iPad');
  await de.getByRole('button', { name: 'Aprobar el texto v1' }).click();
  await expect(de).toContainText('borrador para revisión de abogado');
  const ap = s.llamadas.find((x) => x.fn === 'demo_acuerdo_texto_aprobar');
  expect(ap.p_version).toBe(1); expect(ap.p_huella_es).toMatch(/^[a-f0-9]{64}$/); expect(ap.p_huella_en).toMatch(/^[a-f0-9]{64}$/); expect(ap.p_huella_es).not.toBe(ap.p_huella_en);
  await de.getByRole('button', { name: 'Ya lo revisó el abogado' }).click();
  await expect(de).toContainText('revisado por abogado');
  await de.locator('input[data-ad-dominios]').fill('empresa.ec, otra.com.ec');
  await de.getByRole('button', { name: 'Guardar dominios' }).click();
  await expect.poll(() => s.dominios).toEqual(['empresa.ec', 'otra.com.ec']);
  const sw = de.locator('input[data-ad="interruptor"]');
  await expect(sw).toBeEnabled(); await expect(sw).not.toBeChecked();
  await sw.check();
  await expect.poll(() => s.acuerdo).toBe(true);
  await expect(de).toContainText('Encendido');
});

test('Para ti: la tarjeta de quien entró a la demo lleva solo «Visto» y no pide trabajo a ningún agente', async ({ page }) => {
  const llamadas = await montar(page);
  const tarjeta = { id: 991, de_agente: 'acuerdo_demo', asunto: 'Demo de Centro Comercial Los Ríos: entró gerencia@empresa.ec', contenido: 'Aceptó el acuerdo.', historial: null, estado: 'requiere_aprobacion', tipo: 'alerta', creado_en: '2026-12-09T20:00:00Z',
    tarjeta: { tipo: 'decision', aviso: 'acuerdo_demo', resumen: 'Entró a la demo de Centro Comercial Los Ríos: gerencia@empresa.ec', por_que: 'Aceptó el acuerdo v1 con el enlace #65.', urgencia: 'puede_esperar' } };
  await page.route(/\/rest\/v1\/tablero_agentes/, (r) => {
    if (r.request().method() !== 'GET') { llamadas.push({ tabla: 'tablero_agentes', metodo: r.request().method(), filtro: new URL(r.request().url()).search, cuerpo: r.request().postData() }); return r.fulfill({ status: 204, body: '' }); }
    return r.fulfill({ json: new URL(r.request().url()).searchParams.get('estado') === 'eq.hecho' ? [] : [tarjeta] });
  });
  await page.goto('/oficina/');
  const card = page.locator('#cuerpo .card[data-id="991"]');
  await expect(card).toContainText('Entró a la demo de Centro Comercial Los Ríos');
  await expect(card.locator('.acciones button')).toHaveCount(1);
  await expect(card.locator('.acciones button')).toHaveText('Visto');
  await card.getByRole('button', { name: 'Visto' }).click();
  await expect.poll(() => llamadas.some((x) => x.tabla === 'tablero_agentes' && x.metodo === 'PATCH' && /id=eq\.991/.test(x.filtro) && /"hecho"/.test(x.cuerpo))).toBe(true);
  expect(llamadas.some((x) => x.fn === 'oficina' && x.accion === 'ejecutar_aprobado')).toBe(false);
});

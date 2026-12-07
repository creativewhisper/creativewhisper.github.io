// 7-dic-2026 · El plan Empresas se muestra «Desde US$ 600 al mes + implementación» (en inglés, «From US$600/month + setup»)
// con el botón de siempre para hablar con el equipo: no se contrata solo ni pasa por Paddle. Las respuestas del servidor se simulan.
import { test, expect } from '@playwright/test';
import { montar } from './recorrido-datos.mjs';

const EMPRESAS = { clave: 'empresas', nombre: 'Empresas', precio_mes_usd: null, contratable: false, precio_desde_usd: 600, limites: { voz: true, tanda: true, publicar: true } };
const con = (empresas) => ({ cuenta: { plan: (b, base) => ({ ...base, planes: [...base.planes.filter((x) => x.clave !== 'empresas'), empresas] }) } });

test('Mi cuenta · Plan y consumo: Empresas dice «Desde US$ 600 al mes + implementación» y el botón es «Hablemos»', async ({ page }) => {
  await montar(page, { cambios: con(EMPRESAS) });
  await page.goto('/cuenta/?lang=es#plan');
  const t = page.locator('[data-plan-tarjeta="empresas"]');
  await expect(t.locator('.precio')).toHaveText('Desde US$ 600 al mes + implementación');
  const h = t.locator('a.btn', { hasText: 'Hablemos' });
  await expect(h).toHaveAttribute('href', /wa\.me\/593969235680/);
  await expect(t.locator('button[data-plan]'), 'no hay botón de pago ni de mejorar a este plan').toHaveCount(0);
  await expect(page.locator('[data-plan-tarjeta="esencial"] .precio')).toHaveText('US$ 49 al mes + IVA');   // los demás planes no cambian
});

test('Mi cuenta · Plan y consumo en inglés: «From US$600/month + setup»', async ({ page }) => {
  await montar(page, { cambios: con(EMPRESAS) });
  await page.goto('/cuenta/?lang=en#plan');
  await expect(page.locator('[data-plan-tarjeta="empresas"] .precio')).toHaveText('From US$600/month + setup');
  await expect(page.locator('[data-plan-tarjeta="empresas"] a.btn')).toHaveText(/Let.s talk/);
});

test('Mi cuenta · sin el campo, Empresas sigue como antes («Consulta con el equipo»)', async ({ page }) => {
  await montar(page, { cambios: con({ ...EMPRESAS, precio_desde_usd: null }) });
  await page.goto('/cuenta/?lang=es#plan');
  await expect(page.locator('[data-plan-tarjeta="empresas"] .precio')).toHaveText('Consulta con el equipo');
});

test('precios.html y pricing.html: Empresas desde US$ 600 al mes + implementación', async ({ page }) => {
  await page.goto('/precios.html');
  const e = page.locator('section.lg', { has: page.getByRole('heading', { name: 'Empresas' }) });
  await expect(e.locator('.precio')).toHaveText('Desde US$ 600 al mes + implementación');
  await expect(e.locator('a[href*="wa.me"]')).toBeVisible();
  expect(await page.locator('meta[name="description"]').getAttribute('content')).toContain('desde US$ 600 al mes + implementación');
  await page.goto('/pricing.html');
  const en = page.locator('section.lg', { has: page.getByRole('heading', { name: /Empresas/ }) });
  await expect(en.locator('.precio')).toHaveText('From US$600/month + setup');
  expect(await page.locator('meta[name="description"]').getAttribute('content')).toContain('from US$600 per month + setup');
});

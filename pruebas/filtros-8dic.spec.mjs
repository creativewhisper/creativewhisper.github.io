// 8-dic-2026 · Filtros resumidos en menús desplegables (N7, pedido de Matías: «que los filtros estén resumidos tipo Marcas, en un
// menú desplegable… que se vea completamente profesional y funcional»). Cada filtro es una pastilla que dice lo elegido
// («Periodo: 7 días ▾», «Canal: WhatsApp ▾», «Alcance: Ecuador ▾»), recalcula la pantalla igual que antes y se recuerda en este
// navegador. En el celular el panel muestra el periodo, «Filtros» (abre el resto) y el buscador. Respuestas simuladas.
import { test, expect } from '@playwright/test';
import { montar } from './recorrido-datos.mjs';

const T = 'b'.repeat(32);

test('Panel de escucha · el periodo es un menú, dice lo elegido, recalcula y se recuerda', async ({ page }) => {
  const { pedidos } = await montar(page);
  await page.goto('/escucha/#t=' + T);
  await page.waitForSelector('#famBox .fam');
  const per = page.locator('#periodo select[data-periodo]');
  await expect(per.locator('option')).toHaveText(['Hoy', '7 días', '28 días']);
  await expect(page.locator('#periodo .fsel')).toContainText('Periodo:7 días');
  const antes = pedidos.length;
  await per.selectOption('28');
  await expect(page.locator('#periodo .fsel')).toContainText('Periodo:28 días');
  await expect.poll(() => pedidos.slice(antes).includes('panel:datos')).toBe(true);   // vuelve a leer el periodo nuevo
  await page.reload();
  await page.waitForSelector('#famBox .fam');
  await expect(page.locator('#periodo select[data-periodo]')).toHaveValue('28');
});

test('Panel de escucha · cada filtro dice lo elegido («Canal: WhatsApp») y se recuerda', async ({ page }, info) => {
  await montar(page);
  await page.goto('/escucha/#t=' + T);
  await page.waitForSelector('#famBox .fam');
  if (info.project.name === 'cel') {
    await expect(page.locator('.fb[data-dim="canal"]')).toBeHidden();   // en el celular, el resto vive en «Filtros»
    await page.locator('#fbMasB').click();
    await expect(page.locator('#fbMasB')).toHaveAttribute('aria-expanded', 'true');
  }
  const canal = page.locator('.fb[data-dim="canal"]');
  await expect(canal).toBeVisible();
  await canal.click();
  await page.locator('#pop label', { hasText: 'WhatsApp' }).locator('input').check();
  await page.locator('#pop [data-cerrar]').click();
  await expect(canal).toContainText('Canal: WhatsApp');
  await expect(page.locator('#activos')).toContainText('WhatsApp');
  if (info.project.name === 'cel') await expect(page.locator('#fbMasB')).toContainText('Filtros: 1');
  await page.reload();
  await page.waitForSelector('#famBox .fam');
  await expect(page.locator('#activos')).toContainText('WhatsApp');   // se recuerda en este navegador
  await page.locator('#limpiar').click();
  await expect(page.locator('#activos')).toBeEmpty();
  await page.reload();
  await page.waitForSelector('#famBox .fam');
  await expect(page.locator('#activos')).toBeEmpty();
});

test('Studio · Mercado: alcance y periodo son menús que dicen lo elegido y se recuerdan', async ({ page }) => {
  const { pedidos } = await montar(page);
  await page.goto('/panel/?lang=es#/mercado');
  await page.waitForSelector('.mk-gi');
  const alc = page.locator('select[data-alcance-sel]'), dias = page.locator('select[data-dias-sel]');
  await expect(alc.locator('option')).toHaveText(['Todo', 'Ecuador', 'Global']);
  await expect(dias.locator('option')).toHaveText(['7 días', '14 días', '30 días']);
  await dias.selectOption('30');
  await expect(page.locator('.fsel', { has: page.locator('select[data-dias-sel]') })).toContainText('Periodo:30 días');
  await alc.selectOption('ecuador');
  await expect(page.locator('.fsel', { has: page.locator('select[data-alcance-sel]') })).toContainText('Alcance:Ecuador');
  await expect(page.locator('.fsel', { has: page.locator('select[data-alcance-sel]') })).toHaveClass(/act/);
  expect(pedidos.filter((x) => x === 'mercado:ranking').length).toBeGreaterThan(1);
  await page.reload();
  await page.waitForSelector('.mk-gi');
  await expect(page.locator('select[data-alcance-sel]')).toHaveValue('ecuador');
  await expect(page.locator('select[data-dias-sel]')).toHaveValue('30');
});

test('Studio · Aprobar: «Ordenar por» y «Origen» son menús en la misma fila que la vista', async ({ page }) => {
  await montar(page);
  await page.goto('/panel/?lang=es#/aprobar');
  await page.waitForSelector('.pz-t');
  const fila = page.locator('.pz-barra');
  await expect(fila.locator('select[data-pzorden-sel]')).toHaveValue('dia');
  await expect(fila.locator('.fsel', { has: page.locator('select[data-pzfiltro-sel]') })).toContainText('Origen:Todas');
  const n = await page.locator('.pz-t').count();
  await fila.locator('select[data-pzfiltro-sel]').selectOption('mercado');
  await expect.poll(() => page.locator('.pz-t').count()).toBeLessThan(n);
  await fila.locator('select[data-pzfiltro-sel]').selectOption('todo');
  await expect(page.locator('.pz-t')).toHaveCount(n);
});

// (8-dic, pedido de Matías) Studio → «Crear un post» de usted si la cuenta lo pide (config.trato = 'usted', como Álvarez Barba).
// El trato llega en ads_ver, como en Ads. Las cuentas de tú siguen igual.
for (const trato of ['usted', 'tu']) {
  test(`Studio · Crear un post de ${trato === 'usted' ? 'usted' : 'tú'} según la cuenta`, async ({ page }) => {
    await montar(page, { cambios: { panel: { ads_ver: { listo_db: false, trato, puedo: { editar: true, aprobar: true } } } } });
    await page.goto('/panel/?lang=es#/crear');
    await page.waitForSelector('#crDesc');
    const app = page.locator('#cont');   // la pantalla de Crear (el menú de Studio es aparte)
    if (trato === 'usted') {
      await expect(app).toContainText('¿Qué quiere publicar?');
      await expect(app).toContainText('Sus fotos o su video');
      await expect(app).toContainText('nada se publica sin que lo apruebe');
      await expect(app).not.toContainText('¿Qué quieres publicar?');
      const texto = await app.innerText();
      expect(texto).not.toMatch(/\b(tu|tus|puedes|quieres|tienes)\b/i);
    } else {
      await expect(app).toContainText('¿Qué quieres publicar?');
      await expect(app).toContainText('Tus fotos o tu video');
    }
  });
}

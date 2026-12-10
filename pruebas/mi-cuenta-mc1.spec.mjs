// MC1 (10-dic-2026, pedidos de Matías del 9-dic): Mi cuenta → Conexiones agrupa Canales, Quién atiende y Conexiones de IA;
// «Quién atiende» y «Plan y consumo» con diseño nuevo. Con la cuenta «ab» (Empresas, de usted, 5 marcas) y la cuenta «tu»
// (Esencial, de tú), en español y en inglés, a 1366 y 390 (proyectos pc y cel). Respuestas simuladas: nada sale a ningún servidor.
import { test, expect } from '@playwright/test';
import { cuentaAB, cuentaTu } from './mi-cuenta-mc1-datos.mjs';

const listo = (page) => page.waitForFunction(() => !document.querySelector('main section:not([hidden]) .cargando, #vCargando:not([hidden])'), null, { timeout: 15000 });
const sinDesborde = async (page) => expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1);
// Un solo desplazamiento: nada dentro de la sección tiene scroll propio.
const sinScrollPropio = (page, sel) => page.evaluate((s) => [...document.querySelectorAll(`${s} *`)].filter((e) => { const c = getComputedStyle(e); return /(auto|scroll)/.test(c.overflowY) && e.scrollHeight > e.clientHeight + 2; }).map((e) => e.className || e.tagName), sel);

for (const [cual, montar, lang] of [['usted', cuentaAB, 'es'], ['tú', cuentaTu, 'es'], ['usted', cuentaAB, 'en'], ['tú', cuentaTu, 'en']]) {
  const EN = lang === 'en';
  test.describe(`Mi cuenta (${cual}, ${lang})`, () => {
    test('Conexiones tiene sus tres partes y las pestañas sueltas ya no están', async ({ page }) => {
      await montar(page, {});
      await page.goto(`/cuenta/?lang=${lang}#conexiones`);
      await listo(page);
      await expect(page.locator('#tabs button[data-v="escalar"], #tabs button[data-v="ia"]')).toHaveCount(0);
      await expect(page.locator('#tabs button.on')).toHaveText(EN ? /^Connections/ : /^Conexiones/);
      await expect(page.locator('#subCon button')).toHaveCount(3);
      await expect(page.locator('#subCon button.on')).toHaveText(EN ? 'Channels' : 'Canales');
      await expect(page.locator('section[data-v="conexiones"] .canal').first()).toBeVisible();
      await page.locator('#subCon [data-sub="escalar"]').click();
      await expect(page.locator('#qaCab [data-qa-tipo]')).toHaveCount(3);
      await expect(page.locator('#tabs button.on')).toHaveText(EN ? /^Connections/ : /^Conexiones/);
      await page.locator('#subCon [data-sub="ia"]').click();
      await expect(page.locator('section[data-v="ia"] h2').first()).toBeVisible();
      await expect(page.locator('#subCon button.on')).toContainText(EN ? 'AI' : 'IA');
      await page.locator('#subCon [data-sub="conexiones"]').click();
      await expect(page.locator('section[data-v="conexiones"]')).toBeVisible();
      await expect(page.locator('section[data-v="escalar"], section[data-v="ia"]')).toHaveCount(2);
      await expect(page.locator('section[data-v="escalar"]:visible, section[data-v="ia"]:visible')).toHaveCount(0);
      await sinDesborde(page);
    });

    for (const [viejo, sub] of [['escalar', 'escalar'], ['ia', 'ia']]) {
      test(`el enlace viejo …/cuenta/#${viejo} abre Conexiones → su parte`, async ({ page }) => {
        await montar(page, {});
        await page.goto(`/cuenta/?lang=${lang}#${viejo}`);
        await listo(page);
        await expect(page.locator('#tabs button.on')).toHaveText(EN ? /^Connections/ : /^Conexiones/);
        await expect(page.locator(`#subCon [data-sub="${sub}"]`)).toHaveClass(/on/);
        await expect(page.locator(`section[data-v="${sub}"]`)).toBeVisible();
      });
    }

    test('Quién atiende se ve de un vistazo y se edita', async ({ page }) => {
      const { qa } = await montar(page, {});
      await page.goto(`/cuenta/?lang=${lang}#escalar`);
      await listo(page);
      const t = (tipo) => page.locator(`#qaCab [data-qa-tipo="${tipo}"]`);
      await expect(t('queja_grave')).toContainText(cual === 'usted' ? 'Carolina Ruiz' : 'Ana Pérez');
      expect(await sinScrollPropio(page, 'section[data-v="escalar"]')).toEqual([]);
      if (cual === 'usted') {
        // Cinco marcas: el menú «Marca ▾» y las marcas con alguien propio, a la vista.
        await expect(page.locator('#qaMarca option')).toHaveCount(6);
        await expect(page.locator('.qa2-propias .qa2-mchip')).toHaveText(['BMW', 'Jeep']);
        await page.locator('.qa2-propias .qa2-mchip', { hasText: 'BMW' }).click();
        await expect(page.locator('#qaMarca')).toHaveValue('BMW');
        await expect(t('queja_grave')).toHaveAttribute('data-qa-estado', 'propio');
        await expect(t('queja_grave')).toContainText('Taller BMW');
        await expect(t('queja')).toHaveAttribute('data-qa-estado', 'hereda');
        await expect(t('queja')).toContainText('Diego León');
      }
      await t('queja').click();
      const hoja = page.locator('#qaHoja');
      await expect(hoja).toBeVisible();
      await hoja.locator('.qa2-op', { hasText: cual === 'usted' ? 'Marta Soto' : 'Luis Mora' }).click();
      await hoja.locator('#qaGuardar').click();
      await expect(hoja).toBeHidden();
      await expect(t('queja')).toContainText(cual === 'usted' ? 'Marta Soto' : 'Luis Mora');
      expect(qa.st.pedidos.filter((x) => x.a === 'escalar_guardar').at(-1).b).toMatchObject({ tipo: 'queja', marca: cual === 'usted' ? 'BMW' : '' });
      if (EN) await expect(page.locator('section[data-v="escalar"]')).not.toContainText(/Quién|Nadie|Campana|Marca/);
      else if (cual === 'usted') await expect(page.locator('section[data-v="escalar"]')).toContainText('Pregunta «¿ya la atendió?» después de');
      await sinDesborde(page);
    });

    test('Plan y consumo se lee en 5 segundos', async ({ page }) => {
      await montar(page, {});
      await page.goto(`/cuenta/?lang=${lang}#plan`);
      await listo(page);
      const hero = page.locator('#planHero');
      await expect(hero.locator('h1')).toHaveText(cual === 'usted' ? 'Empresas' : 'Esencial');
      const med = page.locator('#planMedidores [data-medidor]');
      if (cual === 'usted') {
        // Empresas: a medida, sin autoservicio de pago, créditos y espacio sin tope.
        await expect(hero).toContainText(EN ? 'Agreed with the team' : 'Acordado con el equipo');
        await expect(hero).toContainText(EN ? 'Valid until' : 'Vigente hasta');
        await expect(page.locator('[data-medidor="creditos"]')).toContainText(EN ? 'no cap' : 'sin tope');
        await expect(page.locator('[data-medidor="reels"]')).toBeVisible();
        await expect(hero.locator('[data-planes]')).toHaveCount(0);   // sin «Mejorar plan»
        await expect(page.locator('#mejorar')).toBeHidden();
        await expect(hero.locator('a.btn', { hasText: EN ? 'Talk to the team' : 'Hablar con el equipo' })).toBeVisible();
        await expect(page.locator('#planes')).not.toHaveAttribute('open', '');
        await expect(page.locator('#planes button[data-metodo]')).toHaveCount(0);   // ningún botón de pago
      } else {
        await expect(hero).toContainText(EN ? 'US$59/month + VAT' : 'US$ 59 al mes + IVA');
        await expect(hero).toContainText(EN ? 'Renews' : 'Se renueva');
        await expect(page.locator('[data-medidor="creditos"] .pl2-mg')).toHaveText('180');
        await expect(page.locator('[data-medidor="creditos"]')).toContainText('1,000'.replace(',', EN ? ',' : '.'));
        await expect(page.locator('[data-medidor="creditos"] .pl2-bar')).toHaveAttribute('aria-valuenow', '82');
        await expect(page.locator('[data-medidor="piezas"] .pl2-mg')).toHaveText('60');
        await expect(page.locator('[data-medidor="voz"]')).toHaveClass(/apagado/);
        await expect(hero.locator('[data-planes]')).toHaveCount(1);
        await expect(hero.locator('a.btn', { hasText: EN ? 'Ask for extra credits' : 'Pedir créditos extra' })).toBeVisible();
      }
      expect(await med.count()).toBeGreaterThanOrEqual(4);
      // El historial y las facturas, plegados; «Facturas» y «Ver mi plan» los abren.
      await expect(page.locator('#planHistorial')).not.toHaveAttribute('open', '');
      await expect(page.locator('#planHistorial .dias')).toBeHidden();
      await hero.locator('[data-pl-abrir="planFacturas"]').click();
      await expect(page.locator('#planFacturas')).toHaveAttribute('open', '');
      if (cual === 'tú') await expect(page.locator('#planFacturas table.t')).toContainText('001-001-000000123');
      await hero.locator('[data-pl-abrir="planes"]').click();
      await expect(page.locator('#planes')).toHaveAttribute('open', '');
      await expect(page.locator('#planes [data-plan-tarjeta]').first()).toBeVisible();
      expect(await sinScrollPropio(page, 'section[data-v="plan"]')).toEqual([]);
      await sinDesborde(page);
    });
  });
}

test('Mi cuenta · «Mejorar plan» de la cabecera abre los planes', async ({ page }) => {
  await cuentaTu(page, {});
  await page.goto('/cuenta/?lang=es#inicio');
  await listo(page);
  await page.locator('#mejorar').click();
  await listo(page);
  await expect(page.locator('#planes')).toHaveAttribute('open', '');
});

// (MC1 · 10-dic, pedido de Matías) «Salir» ya no está en la cabecera, junto a Studio: «Cerrar sesión» está al final de Ajustes, con confirmación.
for (const [cual, montar, lang] of [['tú', cuentaTu, 'es'], ['usted', cuentaAB, 'es'], ['tú', cuentaTu, 'en']]) {
  test(`Mi cuenta (${cual}, ${lang}) · sin «Salir» en la cabecera; «Cerrar sesión» al final de Ajustes, con confirmación`, async ({ page }) => {
    page.on('dialog', (d) => { throw new Error('ventana del navegador: ' + d.message()); });
    await montar(page, {});
    await page.goto(`/cuenta/?lang=${lang}#ajustes`);
    await listo(page);
    await expect(page.locator('header #salir, header .salir')).toHaveCount(0);
    await expect(page.locator('header')).not.toContainText(/Salir|Sign out/);
    const b = page.locator('#cerrarSesion');
    await expect(page.locator('section[data-v="ajustes"] .rejilla > .tarjeta').last()).toHaveAttribute('id', 'salirTarjeta');   // al final
    await expect(b).toHaveText(lang === 'en' ? 'Sign out' : 'Cerrar sesión');
    if (cual === 'usted') await expect(page.locator('#salirTarjeta')).toContainText('Sale de su cuenta');
    await b.click();
    const dlg = page.locator('#dlg');
    await expect(dlg).toContainText(lang === 'en' ? 'Sign out?' : '¿Cerrar sesión?');
    await dlg.locator('[data-conf="no"]').click();
    await expect(page.locator('#vEntrar')).toBeHidden();
    await b.click();
    await dlg.locator('[data-conf="si"]').click();
    await expect(page.locator('#vEntrar')).toBeVisible();
    expect(await page.evaluate(() => sessionStorage.getItem('cw-cuenta-token'))).toBeNull();
    await sinDesborde(page);
  });
}


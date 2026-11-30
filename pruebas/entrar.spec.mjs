// «Entrar» / «Log in» en la barra superior: cada página pública principal tiene el enlace a la cuenta de Digital Whisper,
// se ve (en computadora y en celular, sin abrir el menú), queda dentro de la pantalla y lleva a /cuenta/, que sin sesión
// muestra la vista para entrar (correo y código) en el idioma de la página.
import { test, expect } from '@playwright/test';
import { sinCookies } from './util.mjs';

const PAGINAS = [
  { ruta: '/', idioma: 'en' }, { ruta: '/es/', idioma: 'es' },
  { ruta: '/susurro-digital/', idioma: 'es' }, { ruta: '/digital-whisper/', idioma: 'en' },
  { ruta: '/escucha-digital/', idioma: 'es' },          // redirige a /susurro-digital/
  { ruta: '/servicios.html', idioma: 'es' }, { ruta: '/services.html', idioma: 'en' },
  { ruta: '/portafolio.html', idioma: 'es' }, { ruta: '/portfolio.html', idioma: 'en' },
  { ruta: '/datos.html', idioma: 'es' }, { ruta: '/data.html', idioma: 'en' },
  { ruta: '/privacidad.html', idioma: 'es' }, { ruta: '/privacy.html', idioma: 'en' },
];

for (const { ruta, idioma } of PAGINAS) {
  test(`${ruta}: «${idioma === 'es' ? 'Entrar' : 'Log in'}» en la barra lleva a /cuenta/`, async ({ page }) => {
    // El visitante ya eligió este idioma: las páginas en inglés no lo mandan a la versión en español.
    await page.addInitScript((l) => { try { localStorage.setItem('cw-lang', l); } catch (e) {} }, idioma);
    await page.goto(ruta, { waitUntil: 'load' });
    await sinCookies(page);
    const enlace = page.locator('header [data-entrar]');
    await expect(enlace).toHaveCount(1);
    await expect(enlace).toBeVisible();
    await expect(enlace).toHaveText(idioma === 'es' ? 'Entrar' : 'Log in');
    const href = new URL(await enlace.getAttribute('href'), page.url());
    expect(href.pathname).toBe('/cuenta/');
    expect(href.searchParams.get('lang')).toBe(idioma);
    // Dentro de la pantalla (no tapado por el borde en celular).
    const caja = await enlace.boundingBox(), ancho = page.viewportSize().width;
    expect(caja.x).toBeGreaterThanOrEqual(0);
    expect(caja.x + caja.width).toBeLessThanOrEqual(ancho);
    await enlace.click();
    await expect(page).toHaveURL(/\/cuenta\/(\?lang=(es|en))?$/);
    await expect(page.locator('#vEntrar')).toBeVisible();
    await expect(page.locator('#fCorreo input[type=email]')).toBeVisible();
    await expect(page).toHaveTitle(idioma === 'es' ? /Mi cuenta/ : /My account/);
  });
}

test('/cuenta/ abierta directo, sin sesión, muestra la vista para entrar', async ({ page }) => {
  await page.goto('/cuenta/', { waitUntil: 'load' });
  await expect(page.locator('#vEntrar')).toBeVisible();
  await expect(page.locator('#fCorreo input[type=email]')).toBeVisible();
  await expect(page.locator('#fCorreo button[type=submit]')).toBeVisible();
});

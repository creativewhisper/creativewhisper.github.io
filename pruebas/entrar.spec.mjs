// «Ingresar» / «Log in» en la barra superior: cada página pública principal tiene el enlace a la cuenta de Digital Whisper,
// se ve (en computadora y en celular, sin abrir el menú), queda dentro de la pantalla y lleva a /cuenta/, que sin sesión
// muestra la vista para ingresar (correo y contraseña; código como alternativa) en el idioma de la página.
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
  test(`${ruta}: «${idioma === 'es' ? 'Ingresar' : 'Log in'}» en la barra lleva a /cuenta/`, async ({ page }) => {
    // El visitante ya eligió este idioma: las páginas en inglés no lo mandan a la versión en español.
    await page.addInitScript((l) => { try { localStorage.setItem('cw-lang', l); } catch (e) {} }, idioma);
    await page.goto(ruta, { waitUntil: 'load' });
    await sinCookies(page);
    const enlace = page.locator('header [data-entrar]');
    await expect(enlace).toHaveCount(1);
    await expect(enlace).toBeVisible();
    await expect(enlace).toHaveText(idioma === 'es' ? 'Ingresar' : 'Log in');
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
    await expect(page.locator('#fClave input[type=email]')).toBeVisible();
    await expect(page.locator('#fClave input[type=password]')).toBeVisible();
    await expect(page).toHaveTitle(idioma === 'es' ? /Mi cuenta/ : /My account/);
  });
}

test('/cuenta/ abierta directo, sin sesión, muestra la vista para entrar', async ({ page }) => {
  await page.goto('/cuenta/', { waitUntil: 'load' });
  await expect(page.locator('#vEntrar')).toBeVisible();
  await expect(page.locator('#fClave input[type=email]')).toBeVisible();
  await expect(page.locator('#fClave button[type=submit]')).toHaveText(/^(Ingresar|Sign in)$/);
});

test('/cuenta/: correo y contraseña primero; el código como alternativa, ida y vuelta', async ({ page }) => {
  await page.goto('/cuenta/?lang=es', { waitUntil: 'load' });
  await expect(page.locator('#fClave')).toBeVisible();
  await expect(page.locator('#fCorreo')).toBeHidden();
  await page.locator('#claveCorreo').fill('alguien@example.com');
  // Mostrar / ocultar la contraseña
  await page.locator('#clave').fill('Prueba-123x');
  await page.locator('[data-ver="clave"]').click();
  await expect(page.locator('#clave')).toHaveAttribute('type', 'text');
  await page.locator('[data-ver="clave"]').click();
  await expect(page.locator('#clave')).toHaveAttribute('type', 'password');
  // Al código, con el correo ya puesto
  await page.locator('#conCodigo').click();
  await expect(page.locator('#fCorreo')).toBeVisible();
  await expect(page.locator('#fClave')).toBeHidden();
  await expect(page.locator('#correo')).toHaveValue('alguien@example.com');
  // Y de vuelta a la contraseña
  await page.locator('#conClave').click();
  await expect(page.locator('#fClave')).toBeVisible();
  await expect(page.locator('#bClave')).toHaveText('Ingresar');
  await expect(page.locator('#bCodigo')).toHaveText('Ingresar');
});

test('/cuenta/: una contraseña equivocada dice qué hacer y no rompe la página', async ({ page }) => {
  await page.goto('/cuenta/?lang=es', { waitUntil: 'load' });
  await page.locator('#claveCorreo').fill('nadie-' + Date.now() + '@example.com');
  await page.locator('#clave').fill('NoExiste-123!x');
  await page.locator('#bClave').click();
  await expect(page.locator('#eClave')).toBeVisible({ timeout: 15000 });
  await expect(page.locator('#eClave')).toContainText(/contraseña no son correctos|muchos intentos/);
  await expect(page.locator('#vEntrar')).toBeVisible();
});

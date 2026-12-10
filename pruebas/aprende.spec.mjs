// Revisión del 4-dic · Fase 3: el panel de sentimiento actúa. «De lo que dicen a contenido» (pregunta frecuente → post que
// responde; elogio → prueba social con permiso; queja repetida → aclaración), cada pieza con su porqué y su costo antes, y
// va a «Aprobar»; «Enseñarle esto al bot»; la pestaña «Aprende» (interés o neutra → intención de compra → promotor, qué
// funcionó y lo que ya aprendió) y el modo automático completo. Las respuestas del servidor se simulan.
import { test, expect } from '@playwright/test';
import { servidor } from './sentimiento-datos.mjs';

const T = 'b'.repeat(32);
async function abrir(page, opciones) {
  const s = servidor(opciones);
  await page.route('**/functions/v1/**', s.responder);
  await page.goto(`/escucha/#t=${T}`);
  await page.waitForSelector('#vPanel:not(.oculto)');
  await page.waitForSelector('#ideasBox .caja');
  await page.waitForSelector('.red');   // ya llegó el costo de una pieza
  return s;
}

test('De lo que dicen a contenido: cada pieza dice por qué y cuánto cuesta, y va a «Aprobar»', async ({ page }) => {
  const s = await abrir(page);
  const ideas = page.locator('#ideasBox .idea');
  await expect(ideas).toHaveCount(3);
  await expect(page.locator('#ideasBox')).toContainText('nada se publica sin tu aprobación');
  await expect(ideas.nth(0)).toContainText('Responder «¿hacen envíos a domicilio?»');
  await expect(ideas.nth(0)).toContainText('3 personas preguntaron');
  await expect(ideas.nth(1)).toContainText('Prueba social');
  await expect(ideas.nth(2)).toContainText('Aclarar «Queja de producto o servicio»');
  await expect(ideas.nth(2)).toContainText('2 personas se quejaron');
  await ideas.nth(0).locator('button').click();
  const hoja = page.locator('#hoja');
  await expect(hoja.locator('h3')).toHaveText('Preparar una pieza con esto');
  await expect(hoja).toContainText('Por qué esta pieza');
  await expect(hoja).toContainText('Cuesta 3 créditos');
  await expect(hoja).toContainText('Nada se publica sin tu aprobación');
  await expect(hoja).toContainText('revisión de texto');
  expect(s.pedidos.some((p) => p.accion === 'contenido_desde')).toBe(false);   // todavía no se gastó nada
  await hoja.locator('#pzOk').click(); await page.locator('#hdHoja [data-hd-crear]').click();   // (M2) la hoja del detalle
  await expect(hoja.locator('h3')).toHaveText('Tu pieza está por aprobar');
  await expect(hoja).toContainText('3 personas preguntaron sobre «disponibilidad»');
  const p = s.pedidos.find((x) => x.accion === 'contenido_desde');
  expect(p.tipo).toBe('pregunta');
  expect(p.ids.sort()).toEqual([1, 2, 3]);
  expect(p.pregunta).toBe('¿hacen envíos a domicilio?');
  expect(p.formato).toBeUndefined();   // sin elegir, decide el modelo
  await hoja.locator('[data-ir-contenido]').click();
  await expect(page.locator('#tContenido')).toBeVisible();
});

test('Elogio → prueba social: pide el permiso; sin marcarlo, la pieza queda por confirmar', async ({ page }) => {
  const s = await abrir(page);
  await page.locator('#ideasBox .idea[data-tipo="elogio"] button').click();
  const hoja = page.locator('#hoja');
  await expect(hoja).toContainText('No se nombra a nadie');
  await expect(hoja.locator('#pzPermiso')).not.toBeChecked();
  await hoja.locator('#pzOk').click(); await page.locator('#hdHoja [data-hd-crear]').click();   // (M2) la hoja del detalle
  await expect(hoja).toContainText('Falta confirmar: permiso para usar el comentario');
  expect(s.pedidos.find((x) => x.accion === 'contenido_desde').permiso).toBe(false);
  // Con el permiso marcado viaja el permiso.
  await hoja.locator('[data-cerrar-hoja]').last().click();
  await page.locator('#ideasBox .idea[data-tipo="elogio"] button').click();
  await hoja.locator('#pzPermiso').check();
  // El formato se puede elegir (Sugerido · Post · Carrusel · Historia) y viaja en el pedido.
  await expect(hoja.locator('[data-pzfmt=""]')).toHaveAttribute('aria-pressed', 'true');
  await hoja.locator('[data-pzfmt="historia"]').click();
  await expect(hoja.locator('[data-pzfmt="historia"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(hoja).toContainText('Vertical (9:16)');
  await hoja.locator('#pzOk').click(); await page.locator('#hdHoja [data-hd-crear]').click();   // (M2) la hoja del detalle
  await expect(hoja.locator('h3')).toHaveText('Tu pieza está por aprobar');
  expect(s.pedidos.filter((x) => x.accion === 'contenido_desde').pop().permiso).toBe(true);
  expect(s.pedidos.filter((x) => x.accion === 'contenido_desde').pop().formato).toBe('historia');
});

test('Sin créditos no se prepara nada y se explica', async ({ page }) => {
  await abrir(page, { sinCreditos: true });
  await page.locator('#ideasBox .idea').first().locator('button').click();
  await page.locator('#pzOk').click(); await page.locator('#hdHoja [data-hd-crear]').click();   // (M2) la hoja del detalle
  await expect(page.locator('#pzErr')).toContainText('No te alcanzan los créditos');
  await expect(page.locator('#pzOk')).toBeEnabled();
});

test('Reel en video: la opción no aparece si la cuenta no lo tiene', async ({ page }) => {
  // Sin reels en video en la cuenta: la opción no se ve.
  await abrir(page);
  await page.locator('#ideasBox .idea').first().locator('button').click();
  await expect(page.locator('#hoja [data-pzfmt="historia"]')).toBeVisible();
  await expect(page.locator('#hoja [data-pzfmt="reel_video"]')).toBeHidden();
});

test('Reel en video: con la cuenta habilitada dice el costo antes y avisa que se está armando', async ({ page }) => {
  const s = await abrir(page, { reelVideo: true });
  await page.locator('#ideasBox .idea').first().locator('button').click();
  const hoja = page.locator('#hoja');
  await hoja.locator('[data-pzfmt="reel_video"]').click();
  await expect(hoja.locator('#pzCosto')).toHaveText('60 créditos');
  await expect(hoja).toContainText('Solo se cobra si pasa el control de calidad');
  await hoja.locator('[data-pzfmt="post"]').click();
  await expect(hoja.locator('#pzCosto')).toHaveText('3 créditos');
  await hoja.locator('[data-pzfmt="reel_video"]').click();
  await hoja.locator('#pzOk').click(); await page.locator('#hdHoja [data-hd-crear]').click();   // (M2) la hoja del detalle
  await expect(hoja.locator('h3')).toHaveText('El reel se está armando');
  expect(s.pedidos.filter((x) => x.accion === 'contenido_desde').pop().formato).toBe('reel_video');
});

test('Cada familia termina en «Hacer contenido con esto» o «Enseñarle esto»', async ({ page }) => {
  await abrir(page);
  const acc = page.locator('#hojaAcc');
  for (const [k, pieza, ensenar] of [['interes', 1, 1], ['compra', 0, 1], ['promotor', 1, 0], ['queja', 1, 1], ['neutra', 0, 1]]) {
    await page.evaluate((f) => abrirFamilia(f), k);
    await expect(page.locator('#hoja h3')).toBeVisible();
    await expect(acc.locator('[data-pieza]'), k).toHaveCount(pieza);
    await expect(acc.locator('[data-ensenar]'), k).toHaveCount(ensenar);
  }
});

test('Enseñarle esto al bot: sugiere con la base, no deja guardar un «[confirmar», y la lección se ve y se quita en Aprende', async ({ page }) => {
  const s = await abrir(page);
  await page.locator('.fam[data-fam="interes"]').click();
  await page.locator('#hojaAcc [data-ensenar]').click();
  const hoja = page.locator('#hoja');
  await expect(hoja.locator('h3')).toContainText('Enseñarle esto a Taka');
  await expect(hoja.locator('#lecCuando')).toHaveValue('pregunten «¿hacen envíos a domicilio?»');
  await hoja.locator('#lecSugerir').click();
  await expect(hoja.locator('#lecResp')).toHaveValue(/\[confirmar: horario del domingo\]/);
  await expect(hoja.locator('#lecNota')).toContainText('reemplaza cada');
  await hoja.locator('#lecOk').click();
  await expect(hoja.locator('#lecErr')).toContainText('[confirmar');
  expect(s.pedidos.some((p) => p.accion === 'leccion_guardar')).toBe(false);
  await hoja.locator('#lecResp').fill('Sí, entregamos en todo Quito de lunes a sábado.');
  await hoja.locator('#lecOk').click();
  await expect(hoja.locator('h3')).toHaveText('Taka ya lo sabe');
  const p = s.pedidos.find((x) => x.accion === 'leccion_guardar');
  expect(p.respuesta).toBe('Sí, entregamos en todo Quito de lunes a sábado.');
  expect(p.familia).toBe('interes');
  expect(p.ids.sort()).toEqual([1, 2, 3]);
  await hoja.locator('[data-ir-aprende]').click();
  const lec = page.locator('#tAprende .lec-f');
  await expect(lec).toHaveCount(1);
  await expect(lec).toContainText('Sí, entregamos en todo Quito de lunes a sábado.');
  await lec.locator('[data-lec-quitar]').click();
  await expect(lec.locator('[data-lec-quitar]')).toContainText('¿Quitarla?');
  await lec.locator('[data-lec-quitar]').click();
  await expect(page.locator('#tAprende .lec-f')).toHaveCount(0);
  expect(s.pedidos.filter((x) => x.accion === 'leccion_archivar')).toHaveLength(1);
});

test('Aprende: interés o neutra → intención de compra → promotor, qué funcionó y dónde se queda la gente', async ({ page }) => {
  await abrir(page);
  await page.locator('#tabs [data-tab="aprende"]').click();
  const a = page.locator('#tAprende');
  await expect(a.locator('.emb-p')).toHaveCount(3);
  await expect(a.locator('.emb-p').nth(0)).toContainText('9');
  await expect(a.locator('.emb-f').nth(0)).toContainText('3 de 9');
  await expect(a.locator('.emb-f').nth(0)).toContainText('33 %');
  await expect(a.locator('.emb-p').nth(1)).toContainText('5');
  await expect(a.locator('.emb-f').nth(1)).toContainText('2 de 5');
  await expect(a.locator('.emb-p').nth(2)).toContainText('4');
  await expect(a).toContainText('Quejas que terminaron bien: 1 de 3');
  const av = a.locator('.avance').first();
  await expect(av).toContainText('Pasó de querer comprar a promotor');
  await expect(av.locator('.av-p')).toHaveCount(5);
  await expect(av.locator('.av-ok')).toContainText('Esto funcionó');
  await expect(av.locator('.av-p.bot').first()).toContainText('Taka');
  // Lo que funcionó se puede volver una lección, con la respuesta ya escrita.
  await av.locator('[data-ensenar]').click();
  await expect(page.locator('#lecResp')).toHaveValue(/Listo, dos cajas para el viernes/);
  await page.keyboard.press('Escape');
  const no = a.locator('.noav').first();
  await expect(no).toContainText('«¿a qué hora abren?»');
  await expect(no.locator('[data-ensenar]')).toHaveCount(1);
  await expect(no.locator('[data-pieza]')).toHaveCount(1);
  await expect(a).toContainText('Historias cortas con un dato claro');
  await expect(a).toContainText('Coincide contigo en 5 de 6 decisiones');
});

test('Modo automático: qué falta para activarlo, cuánto coincide y qué hace solo', async ({ page }) => {
  const s = await abrir(page);
  // Desde Resumen, la tarjeta del piloto lleva al detalle.
  await page.locator('#piloto [data-ir-aprende]').click();
  const m = page.locator('#modoAuto');
  await expect(m).toContainText('Qué falta para activarlo');
  await expect(m.locator('.auto-pasos li')).toHaveCount(3);
  await expect(m.locator('.auto-pasos li.falta')).toContainText('Llevas 6');
  await expect(m.locator('.auto-pasos li.ok').first()).toContainText('Va en 83 %');
  await expect(m).toContainText('Cuánto coincide contigo');
  await expect(m.locator('.auto-pct')).toContainText('83 %');
  await expect(m.locator('.auto-dec')).toHaveCount(2);
  await expect(m.locator('.auto-dec').nth(1)).toContainText('No coincidió');
  await expect(m).toContainText('Qué hace solo cuando está a cargo');
  await expect(m).toContainText('Qué no hace solo');
  await expect(m).toContainText('No descarta una queja');
  // Encenderlo pide confirmar con un segundo toque.
  await m.locator('#btnPiloto2').click();
  await expect(m.locator('#btnPiloto2')).toContainText('¿Seguro?');
  expect(s.pedidos.some((p) => p.funcion === 'app-cliente' && p.activo === true)).toBe(false);
  await m.locator('#btnPiloto2').click();
  await expect(m.locator('.auto-est')).toContainText('Taka está a cargo');
  expect(s.pedidos.some((p) => p.funcion === 'app-cliente' && p.accion === 'piloto' && p.activo === true)).toBe(true);
});

test('Aprende no se sale de la pantalla', async ({ page }) => {
  await abrir(page);
  await page.evaluate(() => irA('aprende'));
  await page.waitForSelector('#tAprende .embudo');
  const d = await page.evaluate(() => ({ doc: document.documentElement.scrollWidth, vista: window.innerWidth }));
  expect(d.doc).toBeLessThanOrEqual(d.vista + 1);
});

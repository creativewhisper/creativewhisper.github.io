// CAL1 · 11-dic-2026 · El calendario del mes entero (pedido de Matías: «todo el mes actual» y «meses pasados o años»).
// Studio → Aprobar → Calendario y Mi cuenta → Contenido → Calendario usan el mismo calendario (assets/piezas.js):
//   · abre en el mes de hoy (seis semanas), con el día de hoy marcado y cada pieza con su miniatura, su marca y su estado;
//   · flechas de mes anterior y siguiente, «Hoy» y un selector de mes y año; los meses pasados muestran lo publicado con su
//     alcance, y los siguientes lo programado;
//   · semana y día siguen a un toque y se recuerda la última vista en el navegador;
//   · en el celular el mes es una cuadrícula con un punto por pieza: tocar un día abre su lista y deslizar cambia de mes;
//   · respeta la marca elegida y sus colores; lo que no se aprobó y ya pasó su fecha se ve como «Se pasó su fecha».
// Servidor simulado: no se aprueba, no se publica y no se mueve nada.
import { test, expect } from '@playwright/test';
import { studio, contenido, posts, dia, delMes, mesDe } from './calendario-cal1-datos.mjs';

const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const pc = (info) => info.project.name === 'pc';
const abrirCal = async (page) => { await page.locator('[data-pzvista="calendario"]').first().click(); await page.locator('[data-pzcalx]').waitFor(); };
const sinDesborde = async (page) => expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), 'no se desborda a lo ancho').toBeLessThanOrEqual(1);
// En el celular las piezas de un día se ven al tocarlo.
const verDia = async (page, info, d) => { if (!pc(info)) await page.locator(`.pz-cal-mes [data-pzcaldia="${d}"]`).click(); };
const nadaCambio = (pedidos) => expect(pedidos.filter((x) => x.a === 'panel:revisar_posts'), 'no se aprueba, mueve ni publica nada').toHaveLength(0);

test('Studio: el calendario abre en el mes de hoy, con cada pieza, su marca y su estado', async ({ page }, info) => {
  const pedidos = []; await studio(page, { pedidos }); await abrirCal(page);
  const cal = page.locator('[data-pzcalx]');
  await expect(cal).toHaveAttribute('data-vista', 'mes');
  await expect(cal.locator('.pz-cal-tit')).toHaveText(cap(mesDe(0)));
  await expect(cal.locator('.pz-cal-mes .pz-cal-d')).toHaveCount(42);
  await expect(cal.locator('.pz-cal-d.hoy')).toHaveCount(1);
  await expect(cal.locator('.pz-cal-d.hoy')).toHaveAttribute('data-pzdia', dia(0));
  await expect(cal.locator('[data-pzcalmes]')).toHaveValue(dia(0).slice(5, 7));
  await expect(cal.locator('[data-pzcalanio]')).toHaveValue(dia(0).slice(0, 4));
  // Una pieza aprobada, de MINI: con su color de marca y su estado.
  await verDia(page, info, dia(2));
  const p = cal.locator('[data-pzcal="923"]');
  await expect(p).toHaveClass(/\bok\b/);
  await expect(p).toHaveAttribute('aria-label', /Colores de MINI · MINI · Aprobada/);
  expect(await p.getAttribute('style')).toMatch(/--mk:#[0-9A-F]{6}/i);
  if (pc(info)) { await expect(p.locator('img')).toBeVisible(); await expect(cal.locator(`[data-pzdia="${dia(3)}"] .pz-cal-mas`)).toHaveText('+3 más'); }
  else { await expect(cal.locator(`.pz-cal-mes [data-pzdia="${dia(2)}"] .pz-cal-pt`)).toHaveCount(2); await expect(cal.locator('.pz-cal-lista')).toContainText('Regalos de diciembre'); }
  // Lo que explica cada color.
  await expect(cal.locator('.pz-cal-ley')).toContainText('Por aprobar');
  await expect(cal.locator('.pz-cal-ley')).toContainText('BMW');
  await sinDesborde(page);
  // El círculo del asistente sigue a la vista, abajo a la derecha.
  await expect(page.locator('#aeAbrir')).toBeVisible();
  nadaCambio(pedidos);
});

test('Studio: lo que no se aprobó y ya pasó su fecha se ve como «Se pasó su fecha»', async ({ page }, info) => {
  await studio(page); await abrirCal(page);
  const cal = page.locator('[data-pzcalx]');
  await cal.locator('[data-pzcalvista="dia"]').click();
  await cal.locator('[data-pzcalir="-1"]').click();   // ayer
  const p = cal.locator('[data-pzcal="921"]');
  await expect(p).toHaveClass(/\bven\b/);
  await expect(p.locator('.pz-cal-et')).toHaveText('Se pasó su fecha');
  await expect(cal.locator('.pz-cal-resumen')).toContainText('1 con la fecha pasada');
});

test('Studio: mes anterior (lo publicado, con su alcance), mes siguiente (lo programado), «Hoy» y el salto de año', async ({ page }, info) => {
  const pedidos = []; await studio(page, { pedidos }); await abrirCal(page);
  const cal = page.locator('[data-pzcalx]'), tit = cal.locator('.pz-cal-tit');
  await cal.locator('[data-pzcalir="-1"]').click();
  await expect(tit).toHaveText(cap(mesDe(-1)));
  await expect(cal.locator('.pz-cal-resumen')).toContainText('4 publicadas');
  await expect(cal.locator('.pz-cal-resumen')).toContainText('Alcance de lo publicado: 25 mil');
  await expect(cal.locator('.pz-cal-d.hoy')).toHaveCount(0);
  await verDia(page, info, delMes(-1, 5));
  await expect(cal.locator('[data-pzcal="911"]')).toHaveAttribute('aria-label', /Publicada · alcance 12 mil/);
  // Una publicada se abre grande (no se mueve).
  await cal.locator('[data-pzcal="911"]').click();
  const m = page.locator('dialog#pzModal'); await expect(m).toBeVisible(); await expect(m).toContainText('Prueba de manejo del X5');
  await expect(m.locator('[data-ac="aprobar"]')).toHaveCount(0);
  await m.locator('[data-pzcerrar]').click(); await expect(m).toBeHidden();
  await expect(tit).toHaveText(cap(mesDe(-1)));   // al cerrar sigue en el mes que se miraba
  // El mes que viene.
  await cal.locator('[data-pzcalir="1"]').click(); await cal.locator('[data-pzcalir="1"]').click();
  await expect(tit).toHaveText(cap(mesDe(1)));
  await verDia(page, info, delMes(1, 8));
  await expect(cal.locator('[data-pzcal="931"]')).toHaveAttribute('aria-label', /Arranca el año · BMW · Aprobada/);
  // «Hoy» vuelve.
  await cal.locator('[data-pzcalhoy]').click();
  await expect(tit).toHaveText(cap(mesDe(0)));
  await expect(cal.locator('.pz-cal-d.hoy')).toHaveCount(1);
  // El selector salta al mismo mes del año pasado.
  await cal.locator('[data-pzcalanio]').selectOption(String(Number(dia(0).slice(0, 4)) - 1));
  await expect(tit).toHaveText(cap(mesDe(-12)));
  await verDia(page, info, delMes(-12, 10));
  await expect(cal.locator('[data-pzcal="901"]')).toBeVisible();
  // Y con el de mes, a otro mes de ese año.
  const otro = dia(0).slice(5, 7) === '03' ? '04' : '03';
  await cal.locator('[data-pzcalmes]').selectOption(otro);
  await expect(cal.locator('.pz-cal-mes .pz-cal-d:not(.fuera)').first()).toHaveAttribute('data-pzdia', `${Number(dia(0).slice(0, 4)) - 1}-${otro}-01`);
  await expect(cal.locator('.pz-cal-resumen')).toContainText('No hay piezas en este mes.');
  await sinDesborde(page);
  nadaCambio(pedidos);
});

test('Studio: semana y día siguen disponibles y se recuerda la última vista', async ({ page }, info) => {
  await studio(page); await abrirCal(page);
  const cal = page.locator('[data-pzcalx]');
  await cal.locator('[data-pzcalvista="semana"]').click();
  await expect(cal).toHaveAttribute('data-vista', 'semana');
  await expect(cal.locator('.pz-cal-d')).toHaveCount(7);
  await expect(cal.locator(`.pz-cal-d[data-pzdia="${dia(0)}"]`)).toHaveClass(/hoy/);
  await expect(cal.locator('[data-pzcalir="1"]')).toHaveAttribute('aria-label', 'Semana siguiente');
  await sinDesborde(page);
  await cal.locator('[data-pzcalvista="dia"]').click();
  await expect(cal.locator('.pz-cal-d')).toHaveCount(1);
  await expect(cal.locator('.pz-cal-d')).toHaveAttribute('data-pzdia', dia(0));
  await cal.locator('[data-pzcalir="1"]').click();
  await expect(cal.locator('.pz-cal-d')).toHaveAttribute('data-pzdia', dia(1));
  await expect(cal.locator('[data-pzcal="922"] .pz-cal-et')).toHaveText('Por aprobar');
  // Se recuerda en el navegador.
  expect(await page.evaluate(() => localStorage.getItem('cw-cal-vista'))).toBe('dia');
  await page.reload(); await page.locator('.pz-t, [data-pzcalx]').first().waitFor();
  if (!(await page.locator('[data-pzcalx]').count())) await abrirCal(page);
  await expect(page.locator('[data-pzcalx]')).toHaveAttribute('data-vista', 'dia');
  await page.locator('[data-pzcalvista="mes"]').click();
  await expect(page.locator('.pz-cal-mes .pz-cal-d')).toHaveCount(42);
  // En la computadora, tocar el número de un día lo abre (y no cambia la vista recordada).
  if (pc(info)) { await page.locator(`.pz-cal-mes [data-pzcaldia="${dia(3)}"]`).first().click(); await expect(page.locator('[data-pzcalx]')).toHaveAttribute('data-vista', 'dia'); await expect(page.locator('.pz-cal-dia [data-pzcal]')).toHaveCount(5);
    expect(await page.evaluate(() => localStorage.getItem('cw-cal-vista'))).toBe('mes'); }
});

test('Celular: el mes es una cuadrícula con puntos; tocar un día abre su lista y deslizar cambia de mes', async ({ page }, info) => {
  test.skip(pc(info), 'solo en el celular');
  await studio(page); await abrirCal(page);
  const cal = page.locator('[data-pzcalx]');
  await expect(cal).toHaveClass(/cmp/);
  await expect(cal.locator('.pz-cal-mes .pz-cal-p')).toHaveCount(0);   // en la cuadrícula no hay tarjetas, solo puntos
  await expect(cal.locator(`.pz-cal-mes [data-pzdia="${dia(3)}"] .pz-cal-pt`)).toHaveCount(4);
  const ancho = await cal.locator('.pz-cal-mes').evaluate((e) => e.getBoundingClientRect().width); expect(ancho).toBeLessThanOrEqual(390);
  await cal.locator(`.pz-cal-mes [data-pzcaldia="${dia(3)}"]`).click();
  await expect(cal.locator(`.pz-cal-mes [data-pzdia="${dia(3)}"]`)).toHaveClass(/sel/);
  await expect(cal.locator('.pz-cal-lista [data-pzcal]')).toHaveCount(5);
  await expect(cal.locator('.pz-cal-lista')).toContainText('Servicio en 60 minutos');
  // Deslizar hacia la izquierda: el mes siguiente; hacia la derecha, de vuelta.
  const deslizar = (dx) => page.locator('.pz-cal-mes').evaluate((el, dx) => { const r = el.getBoundingClientRect(), y = r.top + 40, x0 = r.left + r.width / 2;
    const toque = (x) => new Touch({ identifier: 1, target: el, clientX: x, clientY: y });
    el.dispatchEvent(new TouchEvent('touchstart', { touches: [toque(x0)], changedTouches: [toque(x0)], bubbles: true }));
    el.dispatchEvent(new TouchEvent('touchend', { touches: [], changedTouches: [toque(x0 + dx)], bubbles: true })); }, dx);
  await deslizar(-120);
  await expect(page.locator('.pz-cal-tit')).toHaveText(cap(mesDe(1)));
  await deslizar(120);
  await expect(page.locator('.pz-cal-tit')).toHaveText(cap(mesDe(0)));
  await sinDesborde(page);
});

test('Studio: el calendario respeta la marca elegida', async ({ page }, info) => {
  await studio(page); await abrirCal(page);
  const mes = dia(0).slice(0, 7), delMesHoy = posts().filter((p) => new Date(new Date(p.programar_en).getTime() - 5 * 3600e3).toISOString().startsWith(mes));
  const n = (k) => (k === 1 ? '1 pieza' : `${k} piezas`);
  await expect(page.locator('.pz-cal-resumen b').first()).toHaveText(n(delMesHoy.length));
  await page.evaluate(() => Marcas.elegir('MINI'));
  await expect(page.locator('.pz-cal-resumen b').first()).toHaveText(n(delMesHoy.filter((p) => p.marca === 'MINI').length));
  await expect(page.locator('.pz-cal-ley')).not.toContainText('BMW');
  await page.evaluate(() => Marcas.elegir(''));
  await expect(page.locator('.pz-cal-resumen b').first()).toHaveText(n(delMesHoy.length));
});

test('Studio en inglés y con una sola marca: mismos controles, sin colores de marca', async ({ page }, info) => {
  await studio(page, { idioma: 'en', marcas: false }); await abrirCal(page);
  const cal = page.locator('[data-pzcalx]');
  await expect(cal.locator('.pz-cal-tit')).toHaveText(cap(mesDe(0, 'en-US')));
  await expect(cal.locator('[data-pzcalhoy]')).toHaveText('Today');
  await expect(cal.locator('.pz-cal-vistas button')).toHaveText(['Month', 'Week', 'Day']);
  await expect(cal.locator('[data-pzcalir="-1"]')).toHaveAttribute('aria-label', 'Previous month');
  await expect(cal.locator('.pz-cal-ley')).toContainText('To approve');
  await expect(cal.locator('.pz-cal-mkc')).toHaveCount(0);
  await cal.locator('[data-pzcalir="-1"]').click();
  await expect(cal.locator('.pz-cal-resumen')).toContainText('4 published');
  await expect(cal.locator('.pz-cal-resumen')).toContainText('Reach of what was published');
  await sinDesborde(page);
});

test('Mi cuenta → Contenido: el mismo calendario, con meses pasados y sus resultados', async ({ page }, info) => {
  const pedidos = []; await contenido(page, { pedidos }); await abrirCal(page);
  const cal = page.locator('#csLista [data-pzcalx]');
  await expect(cal.locator('.pz-cal-tit')).toHaveText(cap(mesDe(0)));
  await expect(cal.locator('.pz-cal-mes .pz-cal-d')).toHaveCount(42);
  await expect(cal.locator('.pz-cal-d.hoy')).toHaveAttribute('data-pzdia', dia(0));
  await cal.locator('[data-pzcalir="-1"]').click();
  await expect(cal.locator('.pz-cal-tit')).toHaveText(cap(mesDe(-1)));
  await expect(cal.locator('.pz-cal-resumen')).toContainText('4 publicadas');
  await verDia(page, info, delMes(-1, 12));
  await expect(cal.locator('[data-pzcal="912"]')).toHaveAttribute('aria-label', /MINI en la ciudad · MINI · Publicada · alcance 8[.,]300/);
  // Se abre grande, en la misma hoja de siempre.
  await cal.locator('[data-pzcal="912"]').click();
  const v = page.locator('dialog#csVisor'); await expect(v).toBeVisible(); await expect(v).toContainText('MINI en la ciudad');
  await v.locator('[data-csv="cerrar"]').click();
  await cal.locator('[data-pzcalvista="semana"]').click();
  await expect(cal.locator('.pz-cal-d')).toHaveCount(7);
  await cal.locator('[data-pzcalvista="mes"]').click();
  await sinDesborde(page);
  nadaCambio(pedidos);
});

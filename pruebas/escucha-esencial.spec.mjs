// F · 11-dic-2026 · El panel de escucha «en lo esencial» (pedido de Matías: «el panel de Conversaciones es agobiante, es demasiada
// información»). Al entrar, «Resumen» muestra tres tarjetas (cómo se siente la gente, lo que pide atención y lo que funcionó) y
// todo lo demás queda plegado en filas que se abren con un toque, sin perder ninguna función. Aquí se prueba la ENTRADA, sin nada
// guardado en el navegador (las demás pruebas del panel corren con los bloques abiertos: ver playwright.config.mjs).
// Cuenta simulada con la forma de una empresa grande (escucha-esencial-datos.mjs). Nada sale a ningún servidor.
import { test, expect } from '@playwright/test';
import { servidorGrande, casosGrandes, mensajesGrandes } from './escucha-esencial-datos.mjs';
import { medir } from './recorrido-datos.mjs';
import { PLEGADOS } from './playwright.config.mjs';

test.use({ storageState: { cookies: [], origins: [] } });   // como alguien que entra por primera vez: todo plegado

const T = 'b'.repeat(32);
async function abrir(page, opciones) {
  const s = servidorGrande(opciones);
  await page.route('**/functions/v1/**', s.responder);
  await page.goto(`/escucha/#t=${T}`);
  await page.waitForSelector('#vPanel:not(.oculto)');
  await page.waitForSelector('#esencial .es-sentir');
  return s;
}
// Los números que se ven: grupos de dígitos en el texto visible de una zona (lo plegado no cuenta).
const numerosVisibles = (page, sel) => page.evaluate((sel) => {
  let n = 0; const w = document.createTreeWalker(document.querySelector(sel), NodeFilter.SHOW_TEXT);
  for (let x; (x = w.nextNode());) { const el = x.parentElement; if (!el || !x.nodeValue.trim() || !el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) continue; n += (x.nodeValue.match(/\d+(?:[.,]\d+)*/g) || []).length; }
  return n;
}, sel);

test('Al entrar: tres tarjetas y nada más; el detalle queda plegado y los números se cuentan con los dedos', async ({ page }) => {
  await abrir(page);
  await expect(page.locator('#esencial > section')).toHaveCount(3);
  await expect(page.locator('#esencial .es-sentir h2')).toHaveText('Cómo se siente tu gente');
  await expect(page.locator('#esencial .es-atencion h2')).toHaveText('Pide tu atención');
  await expect(page.locator('#esencial .es-funciono h2')).toHaveText('Lo que funcionó');
  // Lo de siempre sigue en la página (se pinta igual), pero no a la vista.
  for (const id of ['#kpis', '#famBox', '#marcasBox', '#ideasBox', '#serie', '#temas', '#calor', '#intBox', '#piloto', '#reporte']) {
    await expect(page.locator(id), id).toHaveCount(1);
    await expect(page.locator(id), id).toBeHidden();
  }
  await expect(page.locator('#kpis .kpi').first()).toBeAttached();
  await expect(page.locator('#esMas details.es-pl[open]')).toHaveCount(0);
  // Antes, la pestaña mostraba más de 200 números. Ahora, el índice, «de 100», lo que hay que atender y poco más.
  expect(await numerosVisibles(page, '#tResumen')).toBeLessThanOrEqual(9);
  // La pestaña «Conversaciones» ya no lleva su número; las que piden acción, sí.
  await expect(page.locator('#bConv')).toBeHidden();
  await expect(page.locator('#bCasos')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  // El asistente es solo el círculo flotante: en los filtros no hay «Ayuda» (tampoco en el celular).
  await expect(page.locator('#barra').getByText('Ayuda', { exact: true })).toBeHidden();
});

test('Cómo se siente tu gente: el índice en palabras, su tendencia y de qué se compone; la leyenda abre la familia', async ({ page }) => {
  await abrir(page);
  const c = page.locator('#esencial .es-sentir');
  const ind = Number(await c.locator('.es-aro b').innerText());
  expect(ind).toBeGreaterThan(45); expect(ind).toBeLessThan(75);
  await expect(c.locator('.es-banda')).toHaveText(ind >= 62 ? 'Bien' : 'Regular');
  await expect(c.locator('.es-tend')).toHaveText(/(Mejor|Peor|Igual) que la semana anterior/);
  await expect(c.locator('.es-linea')).toBeVisible();
  await expect(c.locator('.es-fams i')).toHaveCount(5);
  await expect(c.locator('.es-ley button')).toHaveCount(5);
  await c.locator('.es-ley button[data-fam="queja"]').click();
  await expect(page.locator('#hoja h3')).toHaveText('Queja');
  await page.keyboard.press('Escape');
  await c.locator('[data-calculo]').click();
  await expect(page.locator('#hoja h3')).toHaveText('¿Cómo se calcula?');
  await page.keyboard.press('Escape');
  // Con otro periodo, la comparación dice contra qué.
  await page.evaluate(() => { S.dias = 28; pintar(); });
  await expect(c.locator('.es-tend')).toHaveText(/que el periodo anterior/);
});

test('Pide tu atención: cada fila lleva a su lugar y lo más urgente abre el caso', async ({ page }) => {
  await abrir(page);
  const c = page.locator('#esencial .es-atencion');
  await expect(c).toHaveClass(/grave/);
  await expect(c.locator('.es-fila')).toHaveCount(3);
  await expect(c.locator('.es-fila.grave')).toContainText('2 quejas graves sin resolver');
  await expect(c.locator('.es-fila.espera')).toContainText('2 personas esperan a tu equipo');
  await expect(c.locator('.es-fila.abierta')).toContainText('y 2 quejas más');
  await expect(c.locator('.es-caso')).toContainText('Lo más urgente · BMW');
  await expect(c.locator('.es-caso')).toContainText('Tres días esperando un repuesto');
  // Lo más urgente abre la hoja del caso.
  await c.locator('.es-caso').click();
  await expect(page.locator('#velo')).toHaveClass(/on/);
  await expect(page.locator('#lateral')).toContainText('Tres días esperando un repuesto');
  await page.keyboard.press('Escape');
  // Quejas graves: «Quejas y casos» con solo las graves sin resolver.
  await c.locator('.es-fila.grave').click();
  await expect(page.locator('#tabs [data-tab="casos"]')).toHaveClass(/on/);
  await expect(page.locator('#activos')).toContainText('Prioridad: Alta');
  await expect(page.locator('#kanban .tarjeta')).toHaveCount(2);
  await page.locator('#limpiar').click();
  // Personas que esperan: «Para atender».
  await page.locator('#tabs [data-tab="resumen"]').click();
  await c.locator('.es-fila.espera').click();
  await expect(page.locator('#tabs [data-tab="atender"]')).toHaveClass(/on/);
});

const resueltos = () => casosGrandes().map((x) => ({ ...x, estado: 'resuelto', resuelto_en: new Date().toISOString() }));
test('Pide tu atención sin nada pendiente: «Todo al día»', async ({ page }) => {
  await abrir(page, { casos: resueltos(), interesados: [] });
  const c = page.locator('#esencial .es-atencion');
  await expect(c).toHaveClass(/ok/);
  await expect(c.locator('.es-ok')).toContainText('Todo al día');
  await expect(c.locator('.es-fila')).toHaveCount(0);
});

test('Pide tu atención con interesados nuevos y nada más: eso es lo que se ve, y lleva a su bloque', async ({ page }) => {
  await abrir(page, { casos: resueltos() });
  const c = page.locator('#esencial .es-atencion');
  await expect(c.locator('.es-fila.nuevo')).toContainText('interesados nuevos sin asesor');
  await c.locator('.es-fila.nuevo').click();
  await expect(page.locator('details.es-pl[data-pl="ventas"]')).toHaveAttribute('open', '');
  await expect(page.locator('#intBox')).toBeVisible();
});

test('Lo que funcionó: el mejor comentario abre su conversación y «Hacer contenido con esto» abre la hoja de la pieza', async ({ page }) => {
  await abrir(page);
  const c = page.locator('#esencial .es-funciono');
  await expect(c.locator('.es-cita span')).toHaveText(/^“.+”$/);
  await expect(c.locator('.es-chips')).toContainText('Lo que más gusta:');
  await expect(c.locator('.es-chips')).toContainText(/\d+ personas quieren comprar/);
  await c.locator('.es-cita').click();
  await expect(page.locator('#hoja h3')).toHaveText('Conversación');
  await page.keyboard.press('Escape');
  await c.locator('button.es-chip[data-fam="compra"]').click();
  await expect(page.locator('#hoja h3')).toHaveText('Intención de compra');
  await page.keyboard.press('Escape');
  // La misma hoja de «De lo que dicen a contenido»: dice por qué y cuánto cuesta antes de gastar. No se pide nada al tocar.
  const boton = c.locator('[data-es-idea]');
  await expect(boton).toHaveText(/Hacer contenido con esto/);
  await boton.click();
  await expect(page.locator('#hoja')).toContainText('Prueba social');
  await expect(page.locator('#hoja #pzOk')).toBeVisible();
});

test('Lo que funcionó sin la idea del elogio: lleva a las ideas de contenido', async ({ page }) => {
  const s = await abrir(page, { propuestas: [{ tipo: 'pregunta', marca: 'BMW', pregunta: '¿Cuánto cuesta el iX3?', n: 24, personas: 24, ids: [1], ya: false, prioridad: 'alta', por_que: '24 personas preguntaron.' }] });
  const c = page.locator('#esencial .es-funciono');
  await expect(c.locator('[data-es-idea]')).toHaveCount(0);
  await c.locator('[data-es-abrir="contenido"]').click();
  await expect(page.locator('#ideasBox .idea')).toHaveCount(1);
  await expect(page.locator('#ideasBox')).toBeVisible();
  expect(s.pedidos.some((p) => p.accion === 'contenido_desde')).toBe(false);
});

test('Lo que funcionó sin nada bueno en el periodo: lo dice', async ({ page }) => {
  const c = page.locator('#esencial .es-funciono');
  await abrir(page, { mensajes: mensajesGrandes().filter((m) => m.s !== 'positivo' && !m.ic), propuestas: [] });
  await expect(c).toContainText('Todavía no hay comentarios positivos en este periodo.');
});

test('Más detalle: cada fila abre su bloque de siempre, se recuerda al volver y «Abrir todo» los abre todos', async ({ page }) => {
  await abrir(page);
  const fila = (k) => page.locator(`details.es-pl[data-pl="${k}"]`);
  await expect(page.locator('#esMas details.es-pl:visible')).toHaveCount(PLEGADOS.length);
  const dentro = { sentir: '#famBox .fam', marcas: '#marcasBox .fila-m', dicen: '#temas .fila-b', ventas: '#intBox .caja', contenido: '#ideasBox .idea', cifras: '#kpis .kpi', piloto: '#piloto #btnPiloto', lectura: '#btnReporte' };
  for (const k of PLEGADOS) {
    await expect(page.locator(dentro[k]).first(), k).toBeHidden();
    await fila(k).locator('summary').click();
    await expect(page.locator(dentro[k]).first(), k).toBeVisible();
    await fila(k).locator('summary').click();
    await expect(page.locator(dentro[k]).first(), k).toBeHidden();
  }
  // Lo que se deja abierto se recuerda en este navegador.
  await fila('marcas').locator('summary').click();
  await fila('cifras').locator('summary').click();
  await page.reload();
  await page.waitForSelector('#esencial .es-sentir');
  await expect(page.locator('#marcasBox .fila-m').first()).toBeVisible();
  await expect(page.locator('#kpis .kpi').first()).toBeVisible();
  await expect(page.locator('#famBox .fam').first()).toBeHidden();
  // Dentro, todo funciona como siempre: tocar una marca filtra el panel (y las tarjetas de arriba).
  await page.locator('#marcasBox .fila-m[data-v="DIOR"]').click();
  await expect(page.locator('#esencial .es-atencion')).not.toContainText('quejas graves');
  await page.evaluate(() => limpiarFiltros());
  // «Abrir todo» y «Plegar todo».
  const todo = page.locator('#esTodo');
  await expect(todo).toHaveText('Abrir todo');
  await todo.click();
  await expect(page.locator('#esMas details.es-pl[open]')).toHaveCount(PLEGADOS.length);
  await expect(todo).toHaveText('Plegar todo');
  await todo.click();
  await expect(page.locator('#esMas details.es-pl[open]')).toHaveCount(0);
});

test('Una cuenta sin esos módulos no ve sus filas: sin marcas, sin interesados y sin piloto', async ({ page }) => {
  await abrir(page, { cuenta: { marcas: [], config: { modulos: { sorteo: false, interesados: false } } }, mensajes: mensajesGrandes().map((m) => ({ ...m, b: null })), casos: casosGrandes().map((x) => ({ ...x, marca: null })), piloto: {} , tema: false,
    manejar: (a) => (a === 'marcas' ? { marcas: [], uso: [], yo: 'u:7', tema: { activo: false } } : undefined) });
  await page.route('**/functions/v1/app-cliente', (r) => r.fulfill({ status: 404, json: { error: 'sin piloto' } }));
  await page.reload(); await page.waitForSelector('#esencial .es-sentir');
  await expect(page.locator('details.es-pl[data-pl="marcas"]')).toBeHidden();
  await expect(page.locator('details.es-pl[data-pl="ventas"]')).toBeHidden();
  await expect(page.locator('details.es-pl[data-pl="piloto"]')).toBeHidden();
  await expect(page.locator('details.es-pl[data-pl="sentir"]')).toBeVisible();
  await expect(page.locator('#esencial > section')).toHaveCount(3);
  await expect(page.locator('#esencial .es-caso')).not.toContainText('BMW');
  // «Abrir todo» abre solo lo que se ve.
  await page.locator('#esTodo').click();
  await expect(page.locator('#esTodo')).toHaveText('Plegar todo');
});

test('Sin mensajes todavía: las tres tarjetas lo dicen sin números inventados', async ({ page }) => {
  await abrir(page, { mensajes: [], casos: [], interesados: [], opiniones: [], propuestas: [] });
  await expect(page.locator('#esencial .es-aro b')).toHaveText('—');
  await expect(page.locator('#esencial .es-banda')).toHaveText('Sin datos todavía');
  await expect(page.locator('#esencial .es-sentir')).toContainText('Cuando lleguen mensajes');
  await expect(page.locator('#esencial .es-ok')).toContainText('Todo al día');
  await expect(page.locator('#esencial .es-funciono')).toContainText('Todavía no hay comentarios positivos');
  await expect(page.locator('#esencial .es-tend')).toHaveCount(0);
});

test('De usted: una cuenta que lo pide ve las tarjetas de usted', async ({ page }) => {
  await abrir(page, { cuenta: { trato: 'usted' } });
  await expect(page.locator('#esencial .es-sentir h2')).toHaveText('Cómo se siente su gente');
  await expect(page.locator('#esencial .es-atencion h2')).toHaveText('Pide su atención');
  await expect(page.locator('#esencial .es-fila.espera')).toContainText('personas esperan a su equipo');
  // Lo que escribió un cliente no cambia.
  await expect(page.locator('#esencial .es-caso span')).toHaveText('Tres días esperando un repuesto y nadie lo llama');
});

test('Un solo desplazamiento, nada se sale de la pantalla y lo que se toca tiene buen tamaño (plegado y con todo abierto)', async ({ page, isMobile }) => {
  await abrir(page);
  for (const paso of ['plegado', 'abierto']) {
    if (paso === 'abierto') { await page.locator('#esTodo').click(); await page.waitForTimeout(300); }
    const r = await page.evaluate(() => {
      const propio = [...document.querySelectorAll('#tResumen *')].filter((e) => { const s = getComputedStyle(e); return /(auto|scroll)/.test(s.overflowY) && e.scrollHeight > e.clientHeight + 2 && e.getClientRects().length; }).map((e) => e.id || e.className);
      return { propio, desborde: document.documentElement.scrollWidth - innerWidth };
    });
    expect(r.propio, `cajas con barra propia (${paso})`).toEqual([]);
    expect(r.desborde, `desborde horizontal (${paso})`).toBeLessThanOrEqual(0);
    const m = await page.evaluate(medir, !!isMobile);
    expect(m.chicos.filter((x) => !/^input#n-|^a\.logo/.test(x)), `botones chicos (${paso})`).toEqual([]);
    expect(m.sinNombre, `botones sin nombre (${paso})`).toEqual([]);
  }
  // La esquina de abajo a la derecha es del círculo del asistente (Matías, 11-dic 14:58): los botones sueltos de este bloque van a la
  // izquierda, así nunca quedan debajo del círculo al desplazar. (Las filas ocupan todo el ancho y se tocan en cualquier parte.)
  await page.locator('#esTodo').click();
  const sueltos = await page.evaluate(() => ['#esTodo', '#esencial [data-es-idea]', '#esencial .es-calc'].map((s) => { const e = document.querySelector(s); return e ? [s, Math.round(innerWidth - e.getBoundingClientRect().right)] : [s, null]; }));
  for (const [s, libre] of sueltos) expect(libre, `${s} deja libre la derecha`).toBeGreaterThanOrEqual(88);
});

test('«Llévame» a las familias abre su bloque; pedir la lectura de la semana también', async ({ page }) => {
  await abrir(page);
  await expect(page.locator('#famBox .fam').first()).toBeHidden();
  await page.evaluate(() => Llevar.ir('es_familias'));
  await expect(page.locator('#famBox .fam').first()).toBeVisible();
  await expect(page.locator('#famBox')).toHaveClass(/dw-aqui/, { timeout: 8000 });
  await page.evaluate(() => accionGuia('accion', 'reporte'));
  await expect(page.locator('details.es-pl[data-pl="lectura"]')).toHaveAttribute('open', '');
});

test('En inglés (cuando el panel carga el idioma): las tarjetas y las filas cambian enteras', async ({ page }) => {
  await abrir(page);
  test.skip(!(await page.evaluate(() => !!(window.CWIdioma && CWIdioma.poner))), 'el panel todavía no carga assets/idioma.js');
  await page.evaluate(() => CWIdioma.poner('en'));
  await expect(page.locator('#esencial .es-sentir h2')).toHaveText('How your people feel');
  await expect(page.locator('#esencial .es-atencion h2')).toHaveText('Needs your attention');
  await expect(page.locator('#esencial .es-funciono h2')).toHaveText('What worked');
  await expect(page.locator('#esencial .es-fila.grave')).toContainText('serious complaints unresolved');
  await expect(page.locator('#esencial .es-tend')).toHaveText(/(Better|Worse|Same) (than|as) the previous week/);
  await expect(page.locator('#esencial [data-es-idea]')).toContainText('Make content from this');
  await expect(page.locator('#esMas .es-mas-cab h2')).toHaveText('More detail');
  await expect(page.locator('details.es-pl[data-pl="sentir"] summary b')).toHaveText('Sentiment in detail');
  await expect(page.locator('#esTodo')).toHaveText('Open all');
  // Lo que escribió un cliente no se traduce.
  await expect(page.locator('#esencial .es-caso span')).toHaveText('Tres días esperando un repuesto y nadie lo llama');
  // Y vuelve entera al español.
  await page.evaluate(() => CWIdioma.poner('es'));
  await expect(page.locator('#esencial .es-sentir h2')).toHaveText('Cómo se siente tu gente');
  await expect(page.locator('#esTodo')).toHaveText('Abrir todo');
});

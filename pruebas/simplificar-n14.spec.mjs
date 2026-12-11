// N14 · 8-dic-2026 · Simplificar («una carga menos, no una más»). Respuestas simuladas: no se envía ni se publica nada.
//   · Studio: el menú tiene 6 entradas a la vista y «Más» con lo que se configura una vez; «Trae tu flujo» ya no es una
//     entrada (se llega desde «Tu semana»); «Estado» ya no repite la lista de canales (una línea con «Ver canales») y pone
//     primero lo que no salió; «Mejorar plan» no aparece en el plan Empresas (Studio y Mi cuenta).
//   · Studio → Producción: lo agendado con su estado, el filtro de marca, pedir (fecha, hora, sede, marca y qué se graba),
//     cancelar, quien solo lee, y el servidor de antes (sin «producciones»): pide y lista igual.
//   · Panel de escucha → Resumen: lo que pide acción primero (cifras, familias y bloques).
import { test, expect } from '@playwright/test';
import { montar } from './recorrido-datos.mjs';

const MARCAS = ['BMW', 'MINI', 'DIOR'];
const manana = (n = 1) => new Date(Date.now() - 5 * 3600e3 + n * 864e5).toISOString().slice(0, 10);
const PRODS = () => [
  { id: 2, fecha: manana(4), hora: '10:00', franja: 'mañana', sede: 'Showroom MINI · Cumbayá', marca: 'MINI', que: 'Open house de colores: un reel y fotos.', estado: 'confirmada', pasada: false },
  { id: 3, fecha: manana(8), hora: '15:00', franja: 'tarde', sede: 'Showroom BMW · Cumbayá', marca: 'BMW', que: 'Video del iX3 <b>por dentro</b>.', estado: 'solicitada', pasada: false },
  { id: 1, fecha: manana(-20), hora: null, franja: 'tarde', sede: null, marca: null, que: 'Fotos del equipo.', estado: 'hecha', pasada: true },
  { id: 4, fecha: manana(9), hora: '09:00', franja: 'mañana', sede: 'Boutique', marca: 'DIOR', que: 'Cancelada antes.', estado: 'cancelada', pasada: false },
];
// Studio con la cuenta simulada, varias marcas y el servidor de Producción (nuevo o el de antes).
async function studio(page, { hash = '#/produccion', rol = 'dueno', viejo = false, plan = 'pro', lang = 'es', marcas = MARCAS } = {}) {
  const st = { pedidos: [], lista: PRODS() };
  page.on('dialog', (d) => { throw new Error('ventana del navegador: ' + d.message()); });
  await montar(page, { rol, cambios: {
    cuenta: { inicio: (b, base) => ({ ...base, plan: { ...base.plan, plan, nombre: plan === 'empresas' ? 'Empresas' : 'Pro' } }) },
    panel: { marcas: { marcas, uso: [], yo: 'u:7' },
      producciones: () => (viejo ? { __status: 400, json: { error: 'Acción no válida' } } : { producciones: st.lista, marcas, sedes: ['Showroom MINI · Cumbayá'], hoy: manana(0), puedo: { pedir: rol !== 'lector' }, trato: 'tu' }),
      posts: (b, base) => ({ ...base, producciones: st.lista.slice(0, 2).map((x) => ({ id: x.id, fecha: x.fecha, franja: x.franja, idea: x.que, estado: x.estado, creado: '2026-12-08T12:00:00Z' })) }),
      agendar_produccion: (b) => { st.pedidos.push(b); st.lista.push({ id: 9, fecha: b.fecha, hora: b.hora || null, franja: b.franja, sede: b.sede || null, marca: b.marca || null, que: b.que || b.idea, estado: 'solicitada', pasada: false }); return { ok: true, id: 9 }; },
      produccion_cancelar: (b) => { st.pedidos.push(b); st.lista = st.lista.map((x) => (x.id === b.id ? { ...x, estado: 'cancelada' } : x)); return { ok: true, id: b.id }; } } } });
  await page.goto(`/panel/?lang=${lang}${hash}`);
  return st;
}
const sinDesborde = async (page) => expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1);
const sinCajasConBarra = async (page, raiz) => expect(await page.evaluate((r) => [...document.querySelectorAll(r + ' *')].filter((e) => { const s = getComputedStyle(e); return /(auto|scroll)/.test(s.overflowY) && e.scrollHeight > e.clientHeight + 2 && e.tagName !== 'TEXTAREA'; }).length, raiz)).toBe(0);

test('Studio: el menú tiene 6 entradas a la vista y «Más»; «Trae tu flujo» se abre desde «Tu semana»', async ({ page }, info) => {
  test.skip(info.project.name !== 'pc', 'el menú lateral es de computadora (el celular tiene su barra: movil-fase9)');
  await studio(page, { hash: '#/inicio' });
  const lado = page.locator('aside.lado');
  await expect(lado.locator('> a')).toHaveText(['Inicio', /^Aprobar/, 'Crear un post', 'Mercado', 'Ads', 'Producción']);
  const mas = lado.locator('details#ladoMas');
  await expect(mas).not.toHaveAttribute('open', '');
  await expect(mas.locator('a')).toHaveText(['Tu semana', 'Tu marca', 'Canales', 'Estado']);
  await expect(lado.getByText('Trae tu flujo')).toHaveCount(0);
  await mas.locator('summary').click();
  await mas.getByRole('link', { name: 'Tu semana' }).click();
  await expect(page.locator('#app[data-v="semana"] h1')).toHaveText('Tu semana');
  await expect(page.locator('details#ladoMas')).toHaveAttribute('open', '');                 // «Más» queda abierto donde la persona está
  await expect(page.locator('details#ladoMas a.on')).toHaveText('Tu semana');
  await page.getByRole('link', { name: 'Traer mi rutina actual' }).click();
  await expect(page.locator('#flTexto')).toBeVisible();                                      // la pantalla sigue existiendo
  await expect(page.locator('details#ladoMas a.on')).toHaveText('Tu semana');
  await page.locator('aside.lado > a', { hasText: 'Producción' }).click();
  await expect(page.locator('#app[data-v="produccion"] h1')).toHaveText('Producción');
});

test('Studio → Estado: lo que no salió primero y los canales en una línea que lleva a «Canales»', async ({ page }) => {
  await studio(page, { hash: '#/estado' });
  const app = page.locator('#app[data-v="estado"]');
  await expect(app.locator('.estado-canales')).toContainText('2 de 3 canales conectados');
  await expect(app.locator('.fila-c')).toHaveCount(0);                                        // la lista completa vive en «Canales»
  await expect(app.locator('.rej2 h2')).toHaveText(['Lo que no salió', 'Lo próximo que sale']);
  await sinDesborde(page);
  await app.locator('.estado-canales').click();
  await expect(page.locator('#app[data-v="canales"] h1')).toHaveText('Canales');
});

test('«Mejorar plan» no aparece en el plan Empresas (Studio y Mi cuenta); en los demás sigue', async ({ page }, info) => {
  await studio(page, { hash: '#/inicio', plan: 'empresas' });
  await page.locator('#app[data-v="inicio"] .cifras').waitFor();
  if (info.project.name === 'pc') { await expect(page.locator('#credLado .credito')).toBeVisible(); await expect(page.locator('#credLado').getByText('Mejorar plan')).toHaveCount(0); }
  await page.goto('/cuenta/?lang=es#inicio');
  await page.locator('section[data-v="inicio"] h1').waitFor();
  await expect(page.locator('#mejorar')).toBeHidden();
  await expect(page.locator('[data-llamado="mejora"]')).toHaveCount(0);
});
test('«Mejorar plan» sigue en un plan que sí puede mejorar', async ({ page }, info) => {
  await studio(page, { hash: '#/inicio', plan: 'pro' });
  await page.locator('#app[data-v="inicio"] .cifras').waitFor();
  if (info.project.name === 'pc') await expect(page.locator('#credLado').getByText('Mejorar plan')).toBeVisible();
  await page.goto('/cuenta/?lang=es#inicio');
  await expect(page.locator('#mejorar')).toBeVisible();
});

test('Producción: lo agendado con su estado, por marca, en una sola página', async ({ page }) => {
  await studio(page);
  const app = page.locator('#app[data-v="produccion"]');
  await expect(app.locator('#prProx .pr-f')).toHaveCount(2);                                   // la cancelada no se lista; la que ya pasó va aparte
  await expect(app.locator('#prProx .pr-f').nth(0)).toContainText('Showroom MINI · Cumbayá');
  await expect(app.locator('#prProx .pr-f').nth(0).locator('.pr-e')).toHaveText('Confirmada');
  await expect(app.locator('#prProx .pr-f').nth(1).locator('.pr-e')).toHaveText('Por confirmar');
  await expect(app.locator('#prProx .pr-f').nth(1)).toContainText('Video del iX3 <b>por dentro</b>.');   // lo que escribió la persona, escapado
  await expect(app.locator('.pr-cab .mono')).toHaveText(/1 por confirmar/i);
  await expect(app.locator('.pr-antes .pr-f')).toHaveCount(1);
  await expect(app.locator('.pr-antes .pr-e')).toHaveText('Hecha');
  await sinDesborde(page); await sinCajasConBarra(page, '#app');
  // El filtro de marca de arriba vale aquí también.
  await page.locator('#marcaHost [data-mk="BMW"], #marcaHost select').first().evaluate((e) => { if (e.tagName === 'SELECT') { e.value = 'BMW'; e.dispatchEvent(new Event('change', { bubbles: true })); } else e.click(); });
  await expect(app.locator('#prProx .pr-f')).toHaveCount(1);
  await expect(app.locator('#prProx')).toContainText('Showroom BMW');
  await expect(app.locator('#prMarca')).toHaveValue('BMW');
});

test('Producción: pedir un día manda fecha, hora, sede, marca y qué se graba, y queda «Por confirmar»', async ({ page }) => {
  const st = await studio(page);
  const app = page.locator('#app[data-v="produccion"]');
  await app.locator('#prForm').waitFor();
  await expect(app.locator('#prFecha')).toHaveAttribute('min', manana(1));
  await app.locator('#prFecha').fill(manana(6)); await app.locator('#prHora').fill('16:30'); await app.locator('#prMarca').selectOption('DIOR');
  await app.locator('#prSede').fill('Boutique DIOR'); await app.locator('#prQue').fill('Fotos de los regalos de Navidad');
  await app.locator('#prEnviar').click();
  await expect(page.locator('.toast')).toContainText('Pedido enviado');
  expect(st.pedidos[0]).toMatchObject({ accion: 'agendar_produccion', v2: true, fecha: manana(6), hora: '16:30', franja: 'tarde', sede: 'Boutique DIOR', marca: 'DIOR', que: 'Fotos de los regalos de Navidad' });
  await expect(app.locator('#prProx .pr-f')).toHaveCount(3);
  await expect(app.locator('#prProx .pr-f', { hasText: 'Boutique DIOR' }).locator('.pr-e')).toHaveText('Por confirmar');
  await expect(app.locator('#prQue')).toHaveValue('');                                         // el formulario queda limpio
});

test('Producción: cancelar pregunta antes, sin ventanas del navegador', async ({ page }) => {
  const st = await studio(page);
  const app = page.locator('#app[data-v="produccion"]');
  await app.locator('[data-prod-cancelar="3"]').click();
  const d = page.locator('dialog#stDialogo');
  await expect(d).toContainText('¿Cancelar esta producción?');
  await d.getByRole('button', { name: 'No', exact: true }).click();
  expect(st.pedidos).toHaveLength(0);
  await app.locator('[data-prod-cancelar="3"]').click();
  await d.getByRole('button', { name: 'Sí, cancelar' }).click();
  await expect(page.locator('.toast')).toContainText('Producción cancelada');
  expect(st.pedidos[0]).toMatchObject({ accion: 'produccion_cancelar', id: 3 });
  await expect(app.locator('#prProx .pr-f')).toHaveCount(1);
});

test('Producción: quien solo lee ve lo agendado y no puede pedir ni cancelar', async ({ page }) => {
  await studio(page, { rol: 'lector' });
  const app = page.locator('#app[data-v="produccion"]');
  await expect(app.locator('#prProx .pr-f')).toHaveCount(2);
  await expect(app.locator('#prForm')).toHaveCount(0);
  await expect(app.locator('[data-prod-cancelar]')).toHaveCount(0);
  await expect(app).toContainText('solo de lectura');
});

test('Producción con el servidor de antes: lista lo que hay y el pedido lleva hora, sede y marca en el texto', async ({ page }) => {
  const st = await studio(page, { viejo: true });
  const app = page.locator('#app[data-v="produccion"]');
  await expect(app.locator('#prProx .pr-f')).toHaveCount(2);
  await expect(app.locator('[data-prod-cancelar]')).toHaveCount(0);
  await app.locator('#prFecha').fill(manana(3)); await app.locator('#prHora').fill('09:00'); await app.locator('#prMarca').selectOption('MINI');
  await app.locator('#prSede').fill('Quito'); await app.locator('#prQue').fill('Reel del taller');
  await app.locator('#prEnviar').click();
  await expect(page.locator('.toast')).toContainText('Pedido enviado');
  expect(st.pedidos[0]).toMatchObject({ accion: 'agendar_produccion', fecha: manana(3), franja: 'mañana', idea: 'MINI · Quito · 09:00 — Reel del taller' });
});

test('Producción en inglés y con una sola marca (sin selector de marca)', async ({ page }) => {
  await studio(page, { lang: 'en', marcas: [] });
  const app = page.locator('#app[data-v="produccion"]');
  await expect(app.locator('h1')).toHaveText('Production');
  await expect(app.locator('#prProx .pr-e').first()).toHaveText('Confirmed');
  await expect(app.locator('#prMarca')).toHaveCount(0);
  await expect(app.locator('#prEnviar')).toContainText('Request production');
  await sinDesborde(page);
});

test('Panel de escucha → Resumen: lo que pide acción va primero', async ({ page }) => {
  await montar(page);
  await page.goto(`/escucha/#t=${'b'.repeat(32)}`);
  await page.locator('#famBox .fam').first().waitFor();
  const cifras = await page.locator('#kpis .kpi .et').allInnerTexts(), pos = (t) => cifras.findIndex((x) => x.includes(t));
  expect(pos('Casos sin resolver')).toBeGreaterThanOrEqual(0);
  expect(pos('Casos sin resolver')).toBeLessThan(pos('Quejas recibidas')); expect(pos('Quejas recibidas')).toBeLessThan(pos('Índice de sentimiento')); expect(pos('Índice de sentimiento')).toBeLessThan(pos('Conversaciones'));
  if (pos('Para atender') >= 0) expect(pos('Para atender')).toBe(0);                          // lo que el asistente pasó a una persona, antes que todo
  expect(await page.locator('#famBox .fam').evaluateAll((fs) => fs.map((f) => f.dataset.fam))).toEqual(['queja', 'compra', 'interes', 'promotor', 'neutra']);
  // (F · 11-dic) Orden de los bloques: lo esencial (sentimiento, lo que pide atención, lo que funcionó) → el detalle plegado, del
  // sentimiento a las cifras: familias y gráficos → quejas por área, temas y lo que dicen ahora → contenido → cifras.
  const y = async (sel) => (await page.locator(sel).first().boundingBox()).y;
  expect(await page.locator('#esencial > section').evaluateAll((s) => s.map((x) => x.className.match(/es-(sentir|atencion|funciono)/)[1]))).toEqual(['sentir', 'atencion', 'funciono']);
  expect(await page.locator('#esMas details.es-pl').evaluateAll((d) => d.map((x) => x.dataset.pl))).toEqual(['sentir', 'marcas', 'dicen', 'ventas', 'contenido', 'cifras', 'piloto', 'lectura']);
  const [es, fam, serie, areas, ahora, calor, ideas, yCifras] = [await y('#esencial'), await y('#famBox'), await y('#serie'), await y('#areas'), await y('#ahora'), await y('#modoCalor'), await y('#ideasBox'), await y('#kpis')];
  expect(es).toBeLessThan(fam); expect(fam).toBeLessThan(serie); expect(serie).toBeLessThan(areas); expect(ahora).toBeLessThan(calor); expect(calor).toBeLessThan(ideas); expect(ideas).toBeLessThan(yCifras);
  await sinDesborde(page);
});

// V1 · 11-dic-2026 · Piezas que se pasaron de su fecha sin aprobar (pedido de Matías: «¿Qué pasa con los posts que pasan del día de
// publicación sin ser aprobados?»). Studio (Aprobar e Inicio), Mi cuenta (Contenido), la campana (el aviso del día antes) y la Oficina
// («Hoy»). En computadora (1366) y en celular (390). Respuestas del servidor simuladas: no se aprueba, publica ni descarta nada real.
import { test, expect } from '@playwright/test';
import { montar, CUENTAS } from './oficina-datos.mjs';

const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
const IMG = 'https://ejemplo.test/';
const foto = async (page, nombre, info) => { if (process.env.CAPTURAS) await page.screenshot({ path: `${process.env.CAPTURAS}/${nombre}-${info.project.name}.png`, fullPage: true }); };
const dia = (n) => { const d = new Date(Date.now() - 5 * 3600e3); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const en = (n, h) => new Date(`${dia(n)}T${h}:00-05:00`).toISOString();
const hace = (min) => new Date(Date.now() - min * 60000).toISOString();
const SUG = en(1, '19:00');
const posts = () => [
  { id: 801, lote: dia(1), formato: 'Post', red: 'Instagram', titulo: 'Sí hacemos envíos', origen: 'tanda', clase: 'post', estado: 'por_revisar', version: 1, programar_en: en(1, '13:00'), slides: [IMG + 'a.jpg'], texto: 'Hacemos envíos a todo Quito.', hashtags: [], senal: { tipo: 'pregunta', tema: 'envíos' }, marca: 'Norte', vencida: null },
  { id: 802, lote: dia(1), formato: 'Post', red: 'Instagram', titulo: 'Viernes de piña', origen: 'manual', clase: 'post', estado: 'por_revisar', version: 1, programar_en: en(2, '13:00'), slides: [IMG + 'b.jpg'], texto: 'Viernes de piña.', hashtags: [], senal: { tipo: 'pedido' }, marca: 'Norte', vencida: null },
  // Vencidas (de la semana pasada: igual salen en el grupo).
  { id: 901, lote: dia(-7), formato: 'Post', red: 'Instagram', titulo: 'Lata piña · sin azúcar', origen: 'tanda', clase: 'post', estado: 'por_revisar', version: 1, programar_en: en(-2, '13:00'), slides: [IMG + 'c.jpg'], texto: 'Piña y sin azúcar.', hashtags: [], senal: { tipo: 'base' }, marca: 'Norte',
    vencida: { desde: en(-2, '13:00'), sugerencia: SUG, texto: null, nota: null } },
  { id: 902, lote: dia(-7), formato: 'Post', red: 'Instagram', titulo: 'Open house <b>Sur</b>', origen: 'tanda', clase: 'post', estado: 'por_revisar', version: 1, programar_en: en(-1, '13:00'), slides: [IMG + 'd.jpg'], texto: 'Te esperamos este sábado.', hashtags: [], senal: { tipo: 'base' }, marca: 'Sur',
    vencida: { desde: en(-1, '13:00'), sugerencia: en(2, '19:00'), texto: { frase: 'este sábado', motivo: 'relativa' }, nota: null } },
  { id: 903, lote: dia(-7), formato: 'Post', red: 'Instagram', titulo: 'Aroma · para regalar', origen: 'tanda', clase: 'post', estado: 'por_revisar', version: 2, programar_en: hace(200), slides: [IMG + 'e.jpg'], texto: 'Un regalo que se reconoce.', hashtags: [], senal: { tipo: 'base' }, marca: 'Aroma',
    vencida: { desde: hace(200), sugerencia: en(1, '13:00'), texto: null, nota: 'Se pasó su hora (era para…) y no se publicó.' } },
];
const VENC = [901, 902, 903];

// panel-cliente simulado: aprueba como el servidor de V1 (una vencida sin fecha nueva ni «Publicar ya» vuelve en necesitan_fecha).
function servidor({ pedidos = [], lista = posts, puedeAprobar = true, diaConVencida = null, avisos = [] } = {}) {
  const yo = { rol: 'dueno', nombre: 'Prueba', puede_editar: true, puede_aprobar: puedeAprobar };
  return async (r) => {
    const b = r.request().postDataJSON() || {}; pedidos.push({ a: 'panel:' + b.accion, b });
    let j = {};
    if (b.accion === 'posts') j = { posts: lista(), yo, horas: null, cierre: null, redes_conectadas: true, producciones: [] };
    else if (b.accion === 'avisos' || b.accion === 'avisos_leer') j = { avisos, no_leidos: avisos.filter((a) => !a.leido).length, yo, push: { disponible: false } };
    else if (b.accion === 'revisar_posts') {
      const ids = b.aprobar_dia ? (b.aprobar_dia === diaConVencida ? [801, 901] : [801]) : (b.aprobar || []);
      const nf = ids.filter((id) => VENC.includes(id) && !(b.fechas && b.fechas[id]) && !(b.publicar_ya || []).includes(id));
      const ok = ids.filter((id) => !nf.includes(id));
      j = { ok: true, aprobados: ok.length, ...(nf.length ? { rechazados: nf.map((id) => ({ id, motivo: 'Se pasó su fecha: elija una fecha nueva o «Publicar ya».' })),
        necesitan_fecha: nf.map((id) => { const p = lista().find((x) => x.id === id); return { id, titulo: p.titulo, marca: p.marca, programar_en: p.programar_en, sugerencia: p.vencida.sugerencia, texto_vencido: p.vencida.texto }; }) } : {}) };
    } else if (b.accion === 'por_que') j = { id: b.id, mensajes: [] };
    else if (b.accion === 'datos') j = { mensajes: [], casos: [], opiniones: [], sorteo: [], interesados: [], generado: new Date().toISOString(), cuenta: { nombre: 'Bataka', asistente: 'Taka', config: {} } };
    await r.fulfill({ json: j });
  };
}
async function comunes(page) {
  page.on('dialog', (d) => { throw new Error('ventana del navegador: ' + d.message()); });
  await page.route('https://ejemplo.test/**', (r) => r.fulfill({ body: PNG, contentType: 'image/png' }));
  await page.route('**/functions/v1/agente-*', (r) => r.fulfill({ json: {} }));
  await page.route('**/functions/v1/mercado-cliente', (r) => r.fulfill({ json: {} }));
}
async function studio(page, o = {}) {
  await comunes(page);
  await page.addInitScript(() => { sessionStorage.setItem('cw-cuenta-token', 'a'.repeat(32)); });
  await page.route('**/functions/v1/cuenta-cliente', async (r) => { const b = r.request().postDataJSON() || {};
    await r.fulfill({ json: b.accion === 'inicio' ? { cuenta: { nombre: 'Bataka', etapa: 'activa' }, usuario: { nombre: 'Prueba', rol: 'dueno' }, plan: { nombre: 'Empresas' }, conexiones: [], panel: { token: 'b'.repeat(32) }, consumo: { total: 100, usados: 40, restantes: 60 } }
      : b.accion === 'arranque' ? { terminado: true, paso: 6, pasos: [] } : b.accion === 'panel_token' ? { token: 'b'.repeat(32) } : {} }); });
  await page.route('**/functions/v1/panel-cliente', servidor(o));
  await page.goto(`/panel/?lang=${o.lang || 'es'}${o.hash || '#/aprobar'}`);
}
const sinDesborde = async (page) => expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1);
const ultimo = (pedidos, f) => [...pedidos].reverse().find((x) => x.a === 'panel:revisar_posts' && f(x.b))?.b;

test('Studio · Aprobar: las vencidas salen de la semana y quedan plegadas en «Se pasó su fecha (3)»', async ({ page }, info) => {
  const pedidos = []; await studio(page, { pedidos });
  const g = page.locator('details[data-vc-grupo]');
  await expect(g).toBeVisible();
  await expect(g.locator('summary')).toContainText('Se pasó su fecha (3)');
  await expect(g).not.toHaveAttribute('open', '');
  await expect(g.locator('.vc-p').first()).toBeHidden();               // plegado
  await expect(page.locator('.pz-t')).toHaveCount(2);                  // en la semana solo quedan las dos de mañana y pasado
  await expect(page.locator('[data-aptodo]').first()).toContainText('(2)');   // «Aprobar todo» no cuenta las vencidas
  await foto(page, 'vencidas-plegado', info);
  await g.locator('summary').click();
  await expect(g.locator('.vc-p')).toHaveCount(3);
  // La del texto con fecha vencida: Recrear o Descartar (no Reprogramar como acción principal) y el título escapado.
  const t2 = g.locator('.vc-p[data-vc="902"]');
  await expect(t2.locator('[data-vc-txt]')).toContainText('Fecha vencida en el texto');
  await expect(t2.locator('[data-vc-txt]')).toContainText('este sábado');
  await expect(t2.locator('.vc-tit')).toHaveText('Open house <b>Sur</b>');
  await expect(t2.locator('[data-vc-acc="recrear"]')).toHaveClass(/pri/);
  await expect(t2.locator('[data-vc-acc="descartar"]')).toBeVisible();
  await expect(t2.locator('[data-vc-acc="ya"]')).toHaveCount(0);
  // Las demás: Reprogramar (con la sugerida), Publicar ya y Descartar.
  const t1 = g.locator('.vc-p[data-vc="901"]');
  for (const a of ['reprogramar', 'ya', 'descartar']) await expect(t1.locator(`[data-vc-acc="${a}"]`)).toBeVisible();
  await expect(t1.locator('[data-vc-acc="reprogramar"]')).toContainText('19:00');
  // La que el publicador devolvió dice por qué.
  await expect(g.locator('.vc-p[data-vc="903"] .vc-devuelta')).toContainText('no salió a tiempo');
  await sinDesborde(page);
  await foto(page, 'vencidas-abierto', info);
});

test('Studio · Reprogramar: pide la fecha con la sugerida puesta y aprueba para esa fecha (nunca con la vieja)', async ({ page }) => {
  const pedidos = []; await studio(page, { pedidos });
  await page.locator('details[data-vc-grupo] summary').click();
  await page.locator('.vc-p[data-vc="901"] [data-vc-acc="reprogramar"]').click();
  const d = page.locator('dialog#vcDialogo'); await expect(d).toBeVisible();
  await expect(d).toContainText('Sugerida');
  await expect(d).toContainText('Norte');
  const v = await d.locator('input[type="datetime-local"]').inputValue();
  expect(Date.parse(v)).toBe(Date.parse(SUG));                         // la sugerida, en la hora de este dispositivo
  await d.locator('button[value="aprobar"]').click();
  await expect.poll(() => ultimo(pedidos, (b) => b.fechas)).toMatchObject({ aprobar: [901], fechas: { 901: new Date(Date.parse(SUG)).toISOString() } });
  // «Solo cambiar la fecha» usa reprogramar y no aprueba.
  await page.locator('.vc-p[data-vc="901"] [data-vc-acc="reprogramar"]').click();
  await d.locator('button[value="fecha"]').click();
  await expect.poll(() => ultimo(pedidos, (b) => b.reprogramar)?.reprogramar.id).toBe(901);
  expect(pedidos.filter((x) => x.a === 'panel:revisar_posts' && (x.b.aprobar || []).includes(901) && !x.b.fechas && !x.b.publicar_ya)).toHaveLength(0);
});

test('Studio · Publicar ya: se confirma antes; cancelar no manda nada', async ({ page }) => {
  const pedidos = []; await studio(page, { pedidos });
  await page.locator('details[data-vc-grupo] summary').click();
  await page.locator('.vc-p[data-vc="901"] [data-vc-acc="ya"]').click();
  const d = page.locator('dialog#vcDialogo'); await expect(d).toContainText('¿Publicarla ya?');
  await d.locator('button[value="cancelar"]').click();
  await expect(d).toBeHidden();
  expect(pedidos.filter((x) => x.a === 'panel:revisar_posts')).toHaveLength(0);
  await page.locator('.vc-p[data-vc="901"] [data-vc-acc="ya"]').click();
  await d.locator('button[value="ya"]').click();
  await expect.poll(() => ultimo(pedidos, (b) => b.publicar_ya)).toMatchObject({ aprobar: [901], publicar_ya: [901] });
});

test('Studio · aprobar una vencida desde la pieza grande pide la fecha nueva', async ({ page }) => {
  const pedidos = []; await studio(page, { pedidos });
  await page.locator('details[data-vc-grupo] summary').click();
  await page.locator('.vc-p[data-vc="901"] [data-vc-acc="abrir"]').click();
  const m = page.locator('dialog#pzModal'); await expect(m).toBeVisible();
  await m.locator('[data-ac="aprobar"]').click();
  const d = page.locator('dialog#vcDialogo'); await expect(d).toContainText('ya pasó su fecha');
  await d.locator('button[value="fechas"]').click();
  await expect.poll(() => ultimo(pedidos, (b) => b.fechas)?.aprobar).toEqual([901]);
  expect(pedidos.filter((x) => x.a === 'panel:revisar_posts' && !x.b.fechas)).toHaveLength(0);
});

test('Studio · la pieza vencida se abre grande igual: cambiar día y hora (reprogramar) y descartar desde el detalle', async ({ page }) => {
  const pedidos = []; await studio(page, { pedidos });
  await page.locator('details[data-vc-grupo] summary').click();
  await page.locator('.vc-p[data-vc="901"] [data-vc-acc="abrir"]').click();
  const m = page.locator('dialog#pzModal'); await expect(m).toBeVisible();
  await expect(m).toContainText('Lata piña · sin azúcar');
  for (const a of ['aprobar', 'cambio', 'fecha', 'descartar']) await expect(m.locator(`[data-ac="${a}"]`)).toBeVisible();
  await m.locator('[data-ac="fecha"]').click();
  await m.locator('#pzFecha').fill(new Date(Date.parse(SUG) - new Date(Date.parse(SUG)).getTimezoneOffset() * 60000).toISOString().slice(0, 16));
  await m.locator('#fFecha button[type="submit"]').click();
  await expect.poll(() => ultimo(pedidos, (b) => b.reprogramar)?.reprogramar.id).toBe(901);
  await page.locator('dialog#pzModal [data-ac="descartar"]').click();
  await page.locator('dialog#stDialogo button[value="si"]').click();
  await expect.poll(() => ultimo(pedidos, (b) => b.descartar)?.descartar.id).toBe(901);
});

test('Studio · «Aprobar con fecha nueva» de todas, y «Aprobar el día» cuando el servidor encuentra una vencida', async ({ page }) => {
  const pedidos = []; await studio(page, { pedidos, diaConVencida: dia(1) });
  await page.locator('details[data-vc-grupo] summary').click();
  await page.locator('[data-vc-acc="todas"]').click();
  const d = page.locator('dialog#vcDialogo');
  await expect(d.locator('.vc-fila')).toHaveCount(2);                 // la del texto vencido no entra en «todas»
  await d.locator('button[value="fechas"]').click();
  await expect.poll(() => Object.keys(ultimo(pedidos, (b) => b.fechas)?.fechas || {}).sort()).toEqual(['901', '903']);
  // «Aprobar este día»: el servidor devuelve una que ya pasó su hora → se pregunta y se reenvía solo esa.
  await page.locator('[data-apdia]').first().click();
  await expect(d).toContainText('ya pasó su fecha');
  await d.locator('button[value="fechas"]').click();
  await expect.poll(() => ultimo(pedidos, (b) => b.fechas && b.aprobar?.length === 1 && b.aprobar[0] === 901)?.fechas?.[901]).toBeTruthy();
  await expect(page.locator('.toast')).not.toContainText('no se pudo');
});

test('Studio · en el celular, Inicio avisa y lleva al grupo abierto; en inglés también', async ({ page }, info) => {
  const pedidos = []; await studio(page, { pedidos, hash: '#/inicio' });
  const c = page.locator('[data-vc-inicio]');
  await expect(c).toContainText('3 piezas se pasaron de su fecha sin aprobar');
  await c.locator('[data-vc-abrir-grupo]').click();
  await expect(page).toHaveURL(/#\/aprobar$/);
  await expect(page.locator('details[data-vc-grupo]')).toHaveAttribute('open', '');
  await sinDesborde(page);
  await foto(page, 'vencidas-inicio', info);
});

test('Studio · en inglés', async ({ page }) => {
  await studio(page, { lang: 'en' });
  await expect(page.locator('details[data-vc-grupo] summary')).toContainText('Past their date (3)');
  await page.locator('details[data-vc-grupo] summary').click();
  await expect(page.locator('.vc-p[data-vc="902"] [data-vc-txt]')).toContainText('Expired date in the text');
  await page.locator('.vc-p[data-vc="901"] [data-vc-acc="ya"]').click();
  await expect(page.locator('dialog#vcDialogo')).toContainText('Publish it now?');
});

test('Campana · el aviso del día antes dice cuántas faltan y abre Aprobar', async ({ page }) => {
  const avisos = [{ id: 7, tipo: 'por_aprobar', nivel: 'atencion', titulo: '3 piezas de mañana esperan tu aprobación', texto: 'Si no las apruebas, no salen. Apruébalas o cámbiales la fecha.', cantidad: 3, destino: { v: 'aprobar', dia: dia(1) }, url: '/panel/#/aprobar', actualizado: hace(5), leido: false }];
  await studio(page, { hash: '#/inicio', avisos });
  await page.locator('#campanaHost .cp-b').click();
  const a = page.locator('#campanaHost .cp-a', { hasText: '3 piezas de mañana esperan tu aprobación' });
  await expect(a).toContainText('Si no las apruebas, no salen');
  await a.click();
  await expect(page).toHaveURL(/#\/aprobar$/);
});

// ---------- Mi cuenta · Contenido (panel de escucha) ----------
async function contenido(page, o = {}) {
  await comunes(page);
  await page.route('**/functions/v1/**', (r) => r.fulfill({ json: {} }));
  await page.route('**/functions/v1/panel-cliente', servidor(o));
  await page.goto(`/escucha/#t=${'b'.repeat(32)}&contenido`);
  await page.evaluate(() => irA('contenido'));
  await page.evaluate(() => cargarPosts(true));
}

test('Mi cuenta · Contenido: «Se pasó su fecha» plegado, fuera del tablero y de «Aprobar un día entero»', async ({ page }, info) => {
  const pedidos = []; await contenido(page, { pedidos });
  const g = page.locator('#csLista details[data-vc-grupo]');
  await expect(g.locator('summary')).toContainText('Se pasó su fecha (3)');
  await expect(page.locator('.cs-tablero .cs-fila')).toHaveCount(2);
  await expect(page.locator('#csSemana [data-cs="aprobar-dia"]')).toHaveCount(2);   // mañana y pasado; ningún día pasado
  await g.locator('summary').click();
  await expect(g.locator('.vc-p')).toHaveCount(3);
  await sinDesborde(page);
  await foto(page, 'vencidas-contenido', info);
  // Reprogramar y aprobar para esa fecha.
  await g.locator('.vc-p[data-vc="901"] [data-vc-acc="reprogramar"]').click();
  const d = page.locator('dialog#vcDialogo');
  await d.locator('button[value="aprobar"]').click();
  await expect.poll(() => ultimo(pedidos, (b) => b.fechas)).toMatchObject({ aprobar: [901] });
});

test('Mi cuenta · Contenido: aprobar una vencida desde la pieza grande pide la fecha; «Publicar ya» se confirma', async ({ page }) => {
  const pedidos = []; await contenido(page, { pedidos });
  await page.locator('#csLista details[data-vc-grupo] summary').click();
  await page.locator('.vc-p[data-vc="903"] [data-vc-acc="abrir"]').click();
  const v = page.locator('dialog#csVisor'); await expect(v).toBeVisible();
  await v.locator('[data-csv="aprobar"]').click();
  const d = page.locator('dialog#vcDialogo'); await expect(d).toContainText('ya pasó su fecha');
  await d.locator('button[value="ya"]').click();
  await expect(d).toContainText('¿Publicarla ya?');
  await d.locator('button[value="ya"]').click();
  await expect.poll(() => ultimo(pedidos, (b) => b.publicar_ya)).toMatchObject({ aprobar: [903], publicar_ya: [903] });
  expect(pedidos.filter((x) => x.a === 'panel:revisar_posts' && (x.b.aprobar || []).includes(903) && !x.b.fechas && !x.b.publicar_ya)).toHaveLength(0);
});

// ---------- Oficina · «Hoy» ----------
test('Oficina · «Hoy»: cuántas piezas vencidas tiene cada cuenta (y las de mañana sin aprobar); no cambia nada', async ({ page }, info) => {
  const a = CUENTAS.find((c) => c.id === 'e-autos'), b = CUENTAS.find((c) => c.id === 'e-cafe');
  Object.assign(a, { vencidas: 41, sin_aprobar_manana: 12 }); Object.assign(b, { vencidas: 0, sin_aprobar_manana: 2 });
  try {
    const llamadas = await montar(page, { inicio: 'hoy' });
    await page.goto('/oficina/');
    const blq = page.locator('#f2Hoy [data-f2-blq="extra"]', { hasText: 'Piezas que se pasaron de su fecha' });
    await expect(blq).toBeVisible();
    await expect(blq.locator('.f2-fila')).toHaveText([/Autos del Valle: 41 piezas se pasaron de su fecha sin aprobar/, /Café Uno: 2 piezas de mañana sin aprobar/]);
    await expect(blq.locator('.f2-fila').first()).toContainText('12 piezas de mañana sin aprobar');
    await sinDesborde(page);
    await foto(page, 'vencidas-oficina', info);
    expect(llamadas.filter((x) => ['revisar_posts', 'publicar', 'reintentar'].includes(x.accion))).toHaveLength(0);
  } finally { for (const c of [a, b]) { delete c.vencidas; delete c.sin_aprobar_manana; } }
});

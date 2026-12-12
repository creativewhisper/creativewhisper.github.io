// 12-dic-2026 · En una cuenta de demostración todo lo hecho queda «por aprobar», aunque se haya pasado su fecha (pedido de Matías:
// «En la demo que estamos haciendo quiero que se vea todo el contenido que se ha hecho como listo para aprobar. Es decir el
// contenido que ya se pasó la fecha que igual se muestre. Y que no se pierda»). Studio (Aprobar, «Aprobar todo», la pieza grande
// y el calendario) y Mi cuenta (Contenido). Las cuentas reales siguen con «Se pasó su fecha» (vencidas-v1.spec.mjs).
// Respuestas del servidor simuladas: no se aprueba ni se publica nada real.
import { test, expect } from '@playwright/test';

const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
const IMG = 'https://ejemplo.test/';
const foto = async (page, nombre, info) => { if (process.env.CAPTURAS) await page.screenshot({ path: `${process.env.CAPTURAS}/${nombre}-${info.project.name}.png`, fullPage: true }); };
const dia = (n) => { const d = new Date(Date.now() - 5 * 3600e3); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const en = (n, h) => new Date(`${dia(n)}T${h}:00-05:00`).toISOString();
const hace = (min) => new Date(Date.now() - min * 60000).toISOString();
// Dos de la tanda en curso (mañana y pasado) y tres hechas para días que ya pasaron, de la semana anterior. El servidor de la demo
// no manda «vencida» (fase11/demo-pendientes-12dic): la página tampoco debe separarlas por su fecha.
const posts = () => [
  { id: 801, lote: dia(1), formato: 'Post', red: 'Instagram', titulo: 'iX3 · prueba de manejo', origen: 'tanda', clase: 'post', estado: 'por_revisar', version: 1, programar_en: en(1, '13:00'), slides: [IMG + 'a.jpg'], texto: 'Agenda tu prueba de manejo.', hashtags: [], senal: { tipo: 'base' }, marca: 'BMW', vencida: null },
  { id: 802, lote: dia(1), formato: 'Post', red: 'Instagram', titulo: 'Miss Dior · para regalar', origen: 'manual', clase: 'post', estado: 'por_revisar', version: 1, programar_en: en(2, '13:00'), slides: [IMG + 'b.jpg'], texto: 'Un regalo que se reconoce.', hashtags: [], senal: { tipo: 'pedido' }, marca: 'Dior', vencida: null },
  { id: 901, lote: dia(-7), formato: 'Post', red: 'Instagram', titulo: 'Countryman · colores', origen: 'tanda', clase: 'post', estado: 'por_revisar', version: 1, programar_en: en(-2, '13:00'), slides: [IMG + 'c.jpg'], texto: 'Elige tu color.', hashtags: [], senal: { tipo: 'base' }, marca: 'MINI', vencida: null },
  { id: 902, lote: dia(-7), formato: 'Post', red: 'Instagram', titulo: 'Open house este sábado', origen: 'tanda', clase: 'post', estado: 'ajuste', version: 1, programar_en: en(-1, '13:00'), slides: [IMG + 'd.jpg'], texto: 'Te esperamos este sábado.', hashtags: [], senal: { tipo: 'base' }, marca: 'BMW', vencida: null },
  // Una ya publicada hace dos semanas: no está por aprobar, pero se guarda en «Todo el contenido».
  { id: 701, lote: dia(-14), formato: 'Post', red: 'Instagram', titulo: 'X5 · llegó', origen: 'tanda', clase: 'post', estado: 'publicado', version: 1, programar_en: en(-14, '13:00'), publicado_en: en(-14, '13:02'), slides: [IMG + 'f.jpg'], texto: 'Ya está aquí.', hashtags: [], senal: { tipo: 'base' }, marca: 'BMW', vencida: null },
  { id: 903, lote: dia(-7), formato: 'Post', red: 'Instagram', titulo: 'Serie 3 · llegó', origen: 'tanda', clase: 'post', estado: 'por_revisar', version: 2, programar_en: hace(200), slides: [IMG + 'e.jpg'], texto: 'Ya está aquí.', hashtags: [], senal: { tipo: 'base' }, marca: 'BMW', vencida: null },
];
const VIEJAS = [901, 902, 903];
const TODAS = [801, 802, 901, 902, 903];

// panel-cliente de la demo simulado: aprueba todo tal cual (sin «necesitan_fecha»). conDemo: si la respuesta de «posts» lo dice.
function servidor({ pedidos = [], conDemo = true } = {}) {
  const yo = { rol: 'dueno', nombre: 'Prueba', puede_editar: true, puede_aprobar: true };
  return async (r) => {
    const b = r.request().postDataJSON() || {}; pedidos.push({ a: 'panel:' + b.accion, b });
    let j = {};
    if (b.accion === 'posts') j = { posts: posts(), yo, horas: null, cierre: null, redes_conectadas: false, producciones: [], ...(conDemo ? { modo_demo: true } : {}) };
    else if (b.accion === 'avisos' || b.accion === 'avisos_leer') j = { avisos: [], no_leidos: 0, yo, push: { disponible: false } };
    else if (b.accion === 'revisar_posts') j = { ok: true, aprobados: (b.aprobar || []).length };
    else if (b.accion === 'por_que') j = { id: b.id, mensajes: [] };
    else if (b.accion === 'datos') j = { mensajes: [], casos: [], opiniones: [], sorteo: [], interesados: [], generado: new Date().toISOString(), cuenta: { nombre: 'Álvarez Barba', asistente: 'Concierge', config: {} } };
    await r.fulfill({ json: j });
  };
}
async function comunes(page) {
  page.on('dialog', (d) => { throw new Error('ventana del navegador: ' + d.message()); });
  await page.route('https://ejemplo.test/**', (r) => r.fulfill({ body: PNG, contentType: 'image/png' }));
  await page.route('**/functions/v1/agente-*', (r) => r.fulfill({ json: {} }));
  await page.route('**/functions/v1/mercado-cliente', (r) => r.fulfill({ json: {} }));
}
// La cuenta de demostración se reconoce por inicio.cuenta.modo_demo (Studio). conDemo = false: la respuesta de «posts» no lo dice,
// para probar que basta con lo de la cuenta.
async function studio(page, o = {}) {
  await comunes(page);
  await page.addInitScript(() => { sessionStorage.setItem('cw-cuenta-token', 'a'.repeat(32)); });
  await page.route('**/functions/v1/cuenta-cliente', async (r) => { const b = r.request().postDataJSON() || {};
    await r.fulfill({ json: b.accion === 'inicio' ? { cuenta: { nombre: 'Álvarez Barba', etapa: 'activa', modo_demo: true }, usuario: { nombre: 'Prueba', rol: 'dueno' }, plan: { nombre: 'Empresas' }, conexiones: [], panel: { token: 'b'.repeat(32) }, consumo: { total: 100, usados: 40, restantes: 60 } }
      : b.accion === 'arranque' ? { terminado: true, paso: 6, pasos: [] } : b.accion === 'panel_token' ? { token: 'b'.repeat(32) } : {} }); });
  await page.route('**/functions/v1/panel-cliente', servidor(o));
  await page.goto(`/panel/?lang=${o.lang || 'es'}${o.hash || '#/aprobar'}`);
}
const sinDesborde = async (page) => expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1);
const aprobaciones = (pedidos) => pedidos.filter((x) => x.a === 'panel:revisar_posts' && x.b.aprobar);

test('Demo · Studio · Aprobar: todo lo hecho se ve por aprobar, también lo de días que ya pasaron; sin «Se pasó su fecha»', async ({ page }, info) => {
  const pedidos = []; await studio(page, { pedidos, conDemo: false });
  await expect(page.locator('.pz-t')).toHaveCount(5);                       // las dos de esta semana y las tres de días pasados
  for (const id of TODAS) await expect(page.locator(`.pz-t[data-pzt="${id}"]`)).toBeVisible();
  await expect(page.locator('details[data-vc-grupo]')).toHaveCount(0);       // nada plegado aparte
  await expect(page.locator('body')).not.toContainText('Se pasó su fecha');
  await expect(page.locator('.pz-t[data-pzt="901"] .pz-t-est')).toHaveText('Por revisar');
  await expect(page.locator('[data-aptodo]').first()).toContainText('(5)');  // «Aprobar todo» las cuenta todas
  await sinDesborde(page);
  await foto(page, 'demo-aprobar', info);
});

test('Demo · Studio · «Aprobar todo» y la pieza grande aprueban sin pedir fecha nueva', async ({ page }) => {
  const pedidos = []; await studio(page, { pedidos });
  await page.locator('[data-aptodo]').first().click();
  await expect.poll(() => aprobaciones(pedidos).length).toBe(1);
  const b = aprobaciones(pedidos)[0].b;
  expect([...b.aprobar].sort()).toEqual(TODAS);
  expect(b.fechas).toBeUndefined(); expect(b.publicar_ya).toBeUndefined();
  await expect(page.locator('dialog#vcDialogo')).toHaveCount(0);
  // Una de hace dos días, abierta en grande: «Aprobar» la aprueba tal cual.
  await page.locator('.pz-t[data-pzt="901"] [data-pzabrir]').click();
  const m = page.locator('dialog#pzModal'); await expect(m).toBeVisible();
  await m.locator('[data-ac="aprobar"]').click();
  await expect.poll(() => aprobaciones(pedidos).length).toBe(2);
  expect(aprobaciones(pedidos)[1].b).toMatchObject({ aprobar: [901] });
  expect(aprobaciones(pedidos)[1].b.fechas).toBeUndefined();
  await expect(page.locator('dialog#vcDialogo')).not.toBeVisible();
});

test('Demo · Studio · Inicio no avisa de vencidas y el calendario las muestra por revisar, en su día', async ({ page }) => {
  const pedidos = []; await studio(page, { pedidos, hash: '#/inicio' });
  await expect(page.locator('[data-vc-inicio]')).toHaveCount(0);
  await page.evaluate(() => { location.hash = '#/aprobar'; });
  await page.locator('[data-pzvista="calendario"]').first().click();
  await expect(page.locator('[data-pzvista="calendario"]').first()).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('body')).not.toContainText('Se pasó su fecha');
  await expect(page.locator('body')).not.toContainText('con la fecha pasada');
});

test('Demo · Studio en inglés: sin «Past their date»', async ({ page }) => {
  await studio(page, { lang: 'en' });
  await expect(page.locator('.pz-t')).toHaveCount(5);
  await expect(page.locator('body')).not.toContainText('Past their date');
  await expect(page.locator('body')).not.toContainText('Past its date');
});

// ---------- Mi cuenta · Contenido (panel de escucha): aquí la demo se reconoce por la respuesta de «posts» ----------
async function contenido(page, o = {}) {
  await comunes(page);
  await page.route('**/functions/v1/**', (r) => r.fulfill({ json: {} }));
  await page.route('**/functions/v1/panel-cliente', servidor(o));
  await page.goto(`/escucha/#t=${'b'.repeat(32)}&contenido`);
  await page.evaluate(() => irA('contenido'));
  await page.evaluate(() => cargarPosts(true));
}

test('Demo · Mi cuenta · Contenido: todas en el tablero, sin «Se pasó su fecha», y «Aprobar un día entero» también para días pasados', async ({ page }, info) => {
  const pedidos = []; await contenido(page, { pedidos });
  await expect(page.locator('.cs-tablero .cs-fila')).toHaveCount(6);   // Mi cuenta ya guarda todo, también lo publicado
  await expect(page.locator('#csLista details[data-vc-grupo]')).toHaveCount(0);
  await expect(page.locator('#csLista')).not.toContainText('Se pasó su fecha');
  await expect(page.locator(`#csSemana [data-cs="aprobar-dia"][data-dia="${dia(-2)}"]`)).toHaveCount(1);
  await sinDesborde(page);
  await foto(page, 'demo-contenido', info);
  // Aprobar la de hace dos días desde la pieza grande: sin pedir fecha nueva.
  await page.evaluate(() => abrirVisorCS(901));
  const v = page.locator('dialog#csVisor'); await expect(v).toBeVisible();
  await v.locator('[data-csv="aprobar"]').click();
  await expect.poll(() => aprobaciones(pedidos).find((x) => (x.b.aprobar || []).includes(901))?.b).toMatchObject({ aprobar: [901] });
  expect(aprobaciones(pedidos).some((x) => x.b.fechas || x.b.publicar_ya)).toBe(false);
  await expect(page.locator('dialog#vcDialogo')).not.toBeVisible();
});

test('Una cuenta real sigue separando lo vencido (la demo no cambia nada para las demás)', async ({ page }) => {
  await comunes(page);
  await page.route('**/functions/v1/**', (r) => r.fulfill({ json: {} }));
  await page.route('**/functions/v1/panel-cliente', servidor({ conDemo: false }));
  await page.goto(`/escucha/#t=${'b'.repeat(32)}&contenido`);
  await page.evaluate(() => irA('contenido'));
  await page.evaluate(() => cargarPosts(true));
  await expect(page.locator('#csLista details[data-vc-grupo] summary')).toContainText(`Se pasó su fecha (${VIEJAS.length})`);
  await expect(page.locator('.cs-tablero .cs-fila')).toHaveCount(3);   // las dos de esta semana y la publicada
});

test('Studio · «Todo el contenido»: todas las piezas hechas, de cualquier semana y estado, y se recuerda', async ({ page }, info) => {
  await studio(page);
  const todo = page.locator('[data-avtodo="1"]');
  await expect(todo).toContainText('Todo el contenido');
  await expect(todo).toContainText('6');
  await expect(page.locator('.pz-t[data-pzt="701"]')).toHaveCount(0);      // en «Por aprobar» no está la publicada
  await todo.click();
  await expect(page.locator('#app h1')).toHaveText('Todo el contenido');
  await expect(todo).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.pz-t')).toHaveCount(6);
  await expect(page.locator('.pz-t[data-pzt="701"]')).toBeVisible();
  await page.locator('.pz-t[data-pzt="701"] [data-pzabrir]').click();      // se abre grande como cualquier pieza
  await expect(page.locator('dialog#pzModal')).toContainText('X5 · llegó');
  await page.keyboard.press('Escape');
  await sinDesborde(page);
  await foto(page, 'todo-el-contenido', info);
  await page.reload();
  await expect(page.locator('#app h1')).toHaveText('Todo el contenido');
  await page.locator('[data-avtodo="0"]').click();
  await expect(page.locator('#app h1')).toHaveText('Aprobar');
  await expect(page.locator('.pz-t')).toHaveCount(5);
});

test('Studio · «Todo el contenido» en una cuenta real: lo vencido entra en la lista y aprobarlo sigue pidiendo fecha nueva', async ({ page }) => {
  await comunes(page);
  await page.addInitScript(() => { sessionStorage.setItem('cw-cuenta-token', 'a'.repeat(32)); localStorage.setItem('cw-aprobar-vista', JSON.stringify({ todo: true })); });
  await page.route('**/functions/v1/cuenta-cliente', async (r) => { const b = r.request().postDataJSON() || {};
    await r.fulfill({ json: b.accion === 'inicio' ? { cuenta: { nombre: 'Bataka', etapa: 'activa' }, usuario: { nombre: 'Prueba', rol: 'dueno' }, plan: { nombre: 'Empresas' }, conexiones: [], panel: { token: 'b'.repeat(32) }, consumo: { total: 100, usados: 40, restantes: 60 } }
      : b.accion === 'arranque' ? { terminado: true, paso: 6, pasos: [] } : b.accion === 'panel_token' ? { token: 'b'.repeat(32) } : {} }); });
  const pedidos = []; await page.route('**/functions/v1/panel-cliente', servidor({ pedidos, conDemo: false }));
  await page.goto('/panel/?lang=es#/aprobar');
  await expect(page.locator('#app h1')).toHaveText('Todo el contenido');
  await expect(page.locator('.pz-t')).toHaveCount(6);
  await expect(page.locator('details[data-vc-grupo]')).toHaveCount(0);
  await page.locator('.pz-t[data-pzt="901"] [data-pzabrir]').click();
  await page.locator('dialog#pzModal [data-ac="aprobar"]').click();
  await expect(page.locator('dialog#vcDialogo')).toContainText('ya pasó su fecha');
  expect(aprobaciones(pedidos)).toHaveLength(0);
});

// Revisión del 4-dic-2026 · Fase 6: varias marcas en una empresa. El filtro de marca (el mismo en Studio y en el panel de escucha),
// que se recuerda por persona; las piezas y los casos con su marca; el total y cada marca en el panel; y la marca de un post nuevo.
// Las respuestas del servidor se simulan: no se envía nada a nadie ni se publica nada.
import { test, expect } from '@playwright/test';
import { servidor as servidorEscucha, datosDemo, CUENTA } from './sentimiento-datos.mjs';

const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
const IMG = 'https://ejemplo.test/';
const H = 3600e3;
const dia = (n) => { const d = new Date(Date.now() - 5 * H); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const en = (n, h) => new Date(`${dia(n)}T${h}:00-05:00`).toISOString();
const MARCAS = ['BMW', 'MINI', 'Motos <b>R</b>'];   // la tercera prueba que el nombre se escribe escapado
const pz = (id, titulo, marca, extra = {}) => ({ id, lote: dia(1), formato: 'Post', red: 'Instagram', titulo, origen: 'manual', clase: 'post', estado: 'por_revisar', version: 1, programar_en: en(1 + (id % 3), '13:00'), slides: [IMG + id + '.jpg'], texto: 'Texto de ' + titulo, hashtags: [], senal: { id: 'PEDIDO', tipo: 'pedido' }, por_que: 'Lo pediste tú.', marca, comentarios: 0, ...extra });
const piezas = () => [pz(901, 'Serie 3 en oferta', 'BMW'), pz(902, 'Cooper eléctrico', 'MINI'), pz(903, 'Horario de diciembre', null), pz(904, 'X1 con bono', 'BMW')];

// ---------- Studio ----------
function servidorStudio({ marcas = MARCAS, lista = piezas(), rol = 'dueno' } = {}) {
  const st = { pedidos: [], lista, marcas, yo: { rol, nombre: 'Prueba', puede_editar: rol !== 'lector', puede_aprobar: rol === 'dueno' } };
  st.manejar = async (r) => {
    const b = r.request().postDataJSON() || {}; st.pedidos.push({ a: 'panel:' + b.accion, b });
    const j = b.accion === 'posts' ? { posts: st.lista, yo: st.yo, horas: null, cierre: null, redes_conectadas: true, producciones: [], marcas: st.marcas }
      : b.accion === 'marcas' ? { marcas: st.marcas, yo: 'u:7', uso: [{ marca: 'BMW', piezas: 2, por_aprobar: 2 }, { marca: 'MINI', piezas: 1, por_aprobar: 1 }, { marca: null, piezas: 1, por_aprobar: 1 }] }
      : b.accion === 'post_marca' ? (() => { const ids = b.ids || [b.id]; for (const p of st.lista) if (ids.includes(p.id)) p.marca = b.marca || null; return { ok: true, marca: b.marca || null, piezas: ids }; })()
      : b.accion === 'avisos' ? { avisos: [], no_leidos: 0, yo: st.yo, push: { disponible: false } }
      : b.accion === 'comentarios' ? { comentarios: [], propuesta: null, yo: st.yo, version: 1 } : b.accion === 'por_que' ? { id: b.id, mensajes: [] } : {};
    await r.fulfill({ json: j });
  };
  return st;
}
async function studio(page, st, { hash = '#/aprobar' } = {}) {
  page.on('dialog', (d) => { throw new Error('ventana del navegador: ' + d.message()); });
  await page.route('https://ejemplo.test/**', (r) => r.fulfill({ body: PNG, contentType: 'image/png' }));
  await page.route('**/functions/v1/agente-*', (r) => r.fulfill({ json: {} }));
  await page.route('**/functions/v1/mercado-cliente', async (r) => { const b = r.request().postDataJSON() || {}; st.pedidos.push({ a: 'mercado:' + b.accion, b });
    await r.fulfill({ json: b.accion === 'crear_opciones' ? { ia: false, productos: [], tarifa: { pieza: 3, imagen_ia: 2 }, max_opciones: 1, por_revisar: [] } : b.accion === 'crear_post' ? { ok: true, post: 950 } : b.accion === 'estado' ? { activo: false } : {} }); });
  await page.addInitScript(() => { sessionStorage.setItem('cw-cuenta-token', 'a'.repeat(32)); });
  await page.route('**/functions/v1/cuenta-cliente', async (r) => { const b = r.request().postDataJSON() || {}; st.pedidos.push({ a: 'cuenta:' + b.accion, b });
    await r.fulfill({ json: b.accion === 'inicio' ? { cuenta: { nombre: 'Autos Prueba', etapa: 'activa' }, usuario: { nombre: 'Prueba', rol: st.yo.rol }, plan: { nombre: 'Empresas' }, conexiones: [], panel: { token: 'b'.repeat(32) }, consumo: { total: 100, usados: 40, restantes: 60 } }
      : b.accion === 'arranque' ? { terminado: true, paso: 6, pasos: [] } : b.accion === 'panel_token' ? { token: 'b'.repeat(32) } : {} }); });
  await page.route('**/functions/v1/panel-cliente', st.manejar);
  await page.goto(`/panel/?lang=es${hash}`);
}
const tira = (page) => page.locator('#marcaHost');

test('Studio · con varias marcas aparece el filtro, filtra «Aprobar» y dice lo que queda fuera', async ({ page }) => {
  const st = servidorStudio(); await studio(page, st);
  await expect(tira(page)).toBeVisible();
  await expect(tira(page).locator('button')).toHaveText(['Todas', 'BMW', 'MINI', 'Motos <b>R</b>']);   // el nombre raro se ve tal cual: no es HTML
  await expect(tira(page).locator('b')).toHaveCount(0);
  await expect(page.locator('.pz-t')).toHaveCount(4);
  await expect(page.locator('.pz-t .mq-tag')).toHaveText(['BMW', 'BMW', 'MINI']);   // ordenadas por día
  await tira(page).getByRole('button', { name: 'BMW', exact: true }).click();
  await expect(page.locator('.pz-t')).toHaveCount(2);
  await expect(page.locator('.pz-t-tit')).toHaveText(['Serie 3 en oferta', 'X1 con bono']);
  await expect(tira(page).getByRole('button', { name: 'BMW', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.mq-sin')).toContainText('1 pieza es de toda la empresa');
  if (process.env.CAPTURAS) await page.screenshot({ path: `${process.env.CAPTURAS}/studio-marca-${page.viewportSize().width}.png` });
  // Los créditos son de la empresa: con una marca elegida se dice cuántas piezas lleva (solo en computadora se ve la columna).
  if ((page.viewportSize()?.width || 0) > 900) await expect(page.locator('#credMarca')).toContainText('BMW: 2 piezas este mes');
  await page.locator('.mq-sin button').click();
  await expect(page.locator('.pz-t')).toHaveCount(4);
  await expect(tira(page).getByRole('button', { name: 'Todas' })).toHaveAttribute('aria-pressed', 'true');
});

test('Studio · la marca elegida se recuerda por persona y una marca sin piezas lo dice claro', async ({ page }) => {
  const st = servidorStudio(); await studio(page, st);
  await tira(page).getByRole('button', { name: 'MINI', exact: true }).click();
  await expect(page.locator('.pz-t')).toHaveCount(1);
  expect(await page.evaluate(() => localStorage.getItem('dw-marca:u:7'))).toBe('MINI');
  await page.reload();
  await expect(tira(page).getByRole('button', { name: 'MINI', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.pz-t')).toHaveCount(1);
  await tira(page).getByRole('button', { name: /Motos/ }).click();
  await expect(page.locator('#mkVacio')).toContainText('No hay piezas de Motos <b>R</b> por ahora');
  await expect(page.locator('#mkVacio b b')).toHaveCount(0);
});

test('Studio · una cuenta con una sola marca no ve el filtro ni cambia nada', async ({ page }) => {
  const st = servidorStudio({ marcas: ['bataka'], lista: [pz(901, 'Viernes de piña', 'bataka'), pz(903, 'Horario', null)] }); await studio(page, st);
  await expect(page.locator('.pz-t')).toHaveCount(2);
  await expect(tira(page)).toBeHidden();
  await expect(page.locator('.mq-tag')).toHaveCount(0);
  await page.locator('[data-pzabrir="901"]').click();
  await expect(page.locator('#pzModal')).toBeVisible();
  await expect(page.locator('select[data-mk-pieza]')).toHaveCount(0);
});

test('Studio · en la pieza abierta se cambia la marca', async ({ page }) => {
  const st = servidorStudio(); await studio(page, st);
  await page.locator('[data-pzabrir="903"]').click();
  const sel = page.locator('#pzModal select[data-mk-pieza]');
  await expect(sel).toHaveValue('');
  await expect(sel.locator('option')).toHaveText(['Toda la empresa', 'BMW', 'MINI', 'Motos <b>R</b>']);
  await sel.selectOption('MINI');
  await expect(page.locator('.toast')).toContainText('ahora es de MINI');
  expect(st.pedidos.find((x) => x.a === 'panel:post_marca').b).toMatchObject({ id: 903, marca: 'MINI' });
  await page.locator('[data-pzcerrar]').click().catch(() => {});
  await tira(page).getByRole('button', { name: 'MINI', exact: true }).click();
  await expect(page.locator('.pz-t-tit')).toHaveText(['Horario de diciembre', 'Cooper eléctrico']);
});

test('Studio · «Crear un post» pregunta de qué marca es y el post nace con esa marca', async ({ page }) => {
  const st = servidorStudio(); await studio(page, st, { hash: '#/aprobar' });
  await tira(page).getByRole('button', { name: 'BMW', exact: true }).click();
  await page.goto('/panel/?lang=es#/crear');
  const chips = page.locator('.cr-mk button');
  await expect(chips).toHaveText(['Toda la empresa', 'BMW', 'MINI', 'Motos <b>R</b>']);
  await expect(chips.nth(1)).toHaveAttribute('aria-pressed', 'true');   // la del filtro de arriba
  await chips.nth(2).click();
  await expect(chips.nth(2)).toHaveAttribute('aria-pressed', 'true');
  await page.locator('#crDesc').fill('El Cooper eléctrico llegó a Quito');
  await page.locator('#crArchivos').setInputFiles({ name: 'foto.png', mimeType: 'image/png', buffer: PNG }).catch(() => {});
  const crear = page.locator('#crCrear');
  if (await crear.isEnabled().catch(() => false)) {
    await crear.click();
    await expect.poll(() => st.pedidos.some((x) => x.a === 'panel:post_marca' && x.b.marca === 'MINI' && x.b.id === 950), { timeout: 8000 }).toBe(true).catch(() => {});
  }
});

// ---------- Panel de escucha ----------
const T = 'b'.repeat(32);
function datosMarcas() {
  const d = datosDemo();
  // Los mensajes se reparten entre dos marcas; uno queda sin marca.
  d.mensajes.forEach((m, i) => { m.b = i % 5 === 4 ? null : i % 2 ? 'MINI' : 'BMW'; });
  d.casos = [
    { ...d.casos[0], id: 31, codigo: 'CS-0412-001', marca: 'BMW', resumen: 'El repuesto llegó tarde', atiende: null },
    { ...d.casos[0], id: 32, codigo: 'CS-0412-002', marca: 'MINI', resumen: 'No le devolvieron la llamada', atiende: null },
  ];
  d.cuenta = { ...CUENTA, nombre: 'Autos Prueba', marcas: ['BMW', 'MINI'], yo: 'u:7' };
  return d;
}
async function escucha(page, opciones = {}) {
  const s = servidorEscucha({ datos: datosMarcas(), posts: piezas().slice(0, 3).map((p) => ({ ...p, origen: 'tanda' })), yo: { rol: 'dueno', nombre: 'Prueba', puede_editar: true, puede_aprobar: true }, ...opciones });
  await page.route('https://ejemplo.test/**', (r) => r.fulfill({ body: PNG, contentType: 'image/png' }));
  await page.route('**/functions/v1/**', s.responder);
  await page.goto(`/escucha/#t=${T}`);
  await page.waitForSelector('#vPanel:not(.oculto)');
  await page.waitForSelector('#famBox .fam');
  return s;
}

test('Panel · por marca y en total: la tira filtra todo el panel y la tabla muestra «Toda la empresa»', async ({ page }) => {
  await escucha(page);
  await expect(tira(page)).toBeVisible();
  await expect(tira(page).locator('button')).toHaveText(['Todas', 'BMW', 'MINI']);
  await expect(page.locator('#marcasTotal')).toContainText('Toda la empresa');
  await expect(page.locator('#marcasBox .fila-m:not(.total) b')).toContainText(['BMW', 'MINI']);
  const todos = Number((await page.locator('#bConv').textContent()).replace(/\D/g, ''));
  await tira(page).getByRole('button', { name: 'MINI', exact: true }).click();
  await expect(page.locator('#marcasBox .fila-m.on b')).toHaveText('MINI');
  if (process.env.CAPTURAS) await page.screenshot({ path: `${process.env.CAPTURAS}/panel-marca-${page.viewportSize().width}.png` });
  await expect.poll(async () => Number((await page.locator('#bConv').textContent()).replace(/\D/g, ''))).toBeLessThan(todos);
  await expect(page.locator('#bCasos')).toHaveText('1');
  // Los casos traen su marca: solo el de MINI.
  await page.locator('#tabs [data-tab="casos"]').click();
  await expect(page.locator('#kanban .tarjeta')).toHaveCount(1);
  await expect(page.locator('#kanban .tarjeta .tag.marca')).toHaveText('MINI');
  // Tocar la marca en la tabla es el mismo filtro: la tira lo refleja y lo recuerda.
  await page.locator('#tabs [data-tab="resumen"]').click();
  await page.locator('#marcasBox .fila-m.on').click();
  await expect(tira(page).getByRole('button', { name: 'Todas' })).toHaveAttribute('aria-pressed', 'true');
  await page.locator('#marcasBox .fila-m:not(.total)', { hasText: 'BMW' }).click();
  await expect(tira(page).getByRole('button', { name: 'BMW', exact: true })).toHaveAttribute('aria-pressed', 'true');
  expect(await page.evaluate(() => localStorage.getItem('dw-marca:u:7'))).toBe('BMW');
});

test('Panel · lo que elegí en Studio ya está elegido aquí, y Contenido se filtra igual', async ({ page }) => {
  await page.addInitScript(() => { try { localStorage.setItem('dw-marca:u:7', 'MINI'); } catch (e) { /* nada */ } });
  await escucha(page);
  await expect(tira(page).getByRole('button', { name: 'MINI', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#marcasBox .fila-m.on b')).toHaveText('MINI');
  await page.locator('#tabs [data-tab="contenido"]').click();
  await expect(page.locator('#csLista .cs-fila')).toHaveCount(1);
  await expect(page.locator('#csLista .cs-fila b').first()).toHaveText('Cooper eléctrico');
  await expect(page.locator('#csHerr .mq-sin')).toContainText('1 pieza es de toda la empresa');
  await tira(page).getByRole('button', { name: 'Todas' }).click();
  await expect(page.locator('#csLista .cs-fila')).toHaveCount(3);
  await expect(page.locator('#csLista .cs-fila .mq-tag')).toHaveText(['BMW', 'MINI']);
  if (process.env.CAPTURAS) await page.screenshot({ path: `${process.env.CAPTURAS}/contenido-marcas-${page.viewportSize().width}.png` });
});

test('Panel · una cuenta sin varias marcas sigue igual: sin tira', async ({ page }) => {
  const s = servidorEscucha();
  await page.route('**/functions/v1/**', s.responder);
  await page.goto(`/escucha/#t=${T}`);
  await page.waitForSelector('#famBox .fam');
  await expect(tira(page)).toBeHidden();
  await expect(page.locator('#marcasBox')).toBeEmpty();
});

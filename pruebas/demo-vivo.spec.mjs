// N6 · 8-dic-2026 · Demo en vivo por QR (Álvarez Barba): la página pública /demo/ab/ (sin instalar nada) y el avance en vivo
// en el panel de escucha. El servidor se simula: no se llama a nadie, no se crea nada.
import { test, expect } from '@playwright/test';
import { servidor as servidorEscucha, datosDemo, CUENTA } from './sentimiento-datos.mjs';

const T = 'c'.repeat(32);
const ROLES = [
  { id: 'ventas_bmw', nombre: 'Asesor de ventas BMW', icono: '🚗' }, { id: 'ventas_mini', nombre: 'Asesor de ventas MINI', icono: '🚙' },
  { id: 'motorrad', nombre: 'Asesor BMW Motorrad', icono: '🏍️' }, { id: 'taller', nombre: 'Taller', icono: '🔧' }, { id: 'posventa', nombre: 'Posventa', icono: '🛠️' },
  { id: 'repuestos', nombre: 'Repuestos y Marketplace', icono: '⚙️' }, { id: 'dior', nombre: 'Boutique DIOR', icono: '💄' }, { id: 'administracion', nombre: 'Administración', icono: '🗂️' },
];
const ahora = () => new Date().toISOString();
const caso = { codigo: 'AB-0812-901', prioridad: 'alta', resumen: 'El cliente espera en el showroom BMW de Cumbayá', zona: 'Showroom Cumbayá', canal: 'whatsapp', creado: ahora(), tipo: 'queja', marca: 'BMW' };

// demo-vivo simulado: la tarea pasa por llamando → aceptada → hecha según lo que toca la persona.
function demoVivo({ vigente = true, llamado = true } = {}) {
  const st = { pedidos: [], tarea: null, vigente };
  st.nueva = (extra = {}) => { st.tarea = { id: 41, area: 'ventas', instruccion: 'El cliente espera en el showroom BMW de Cumbayá. Lugar: Showroom Cumbayá', estado: 'llamando', responsable: null, eta_min: null, nota: null, mia: false, llamado,
    creado: ahora(), actualizado: ahora(), pasos: [{ en: ahora(), tipo: 'aprobado', txt: 'Aprobado por la gerencia' }, { en: ahora(), tipo: 'llamada', txt: 'Concierge llamó a Ana · Ventas BMW de ventas de autos BMW y MINI' }], caso, ...extra }; };
  st.manejar = async (r) => {
    const b = r.request().postDataJSON() || {}; st.pedidos.push(b);
    if (!st.vigente && b.accion !== 'estado') return r.fulfill({ status: 410, json: { error: 'La demostración en vivo ya terminó.', terminada: true } });
    if (b.accion === 'estado') return r.fulfill({ json: { vigente: st.vigente, hasta: '2026-12-11T04:59:00.000Z', asistente: 'Concierge', nombre: 'Álvarez Barba', roles: ROLES } });
    if (b.accion === 'entrar') return r.fulfill({ json: { ok: true, sesion: 'x.y.z.w', id: '11111111-2222-3333-4444-555555555555', rol: { ...ROLES.find((x) => x.id === b.rol), area: 'ventas' }, nombre: b.nombre, asistente: 'Concierge', hasta: '2026-12-11T04:59:00.000Z' } });
    if (b.accion === 'latido') return r.fulfill({ json: { ok: true, ahora: Date.now(), asistente: 'Concierge', tareas: st.tarea ? [st.tarea] : [] } });
    if (b.accion === 'tarea') {
      const t = st.tarea, en = ahora();
      if (b.estado === 'aceptada') Object.assign(t, { estado: 'aceptada', mia: true, responsable: 'Ana · Ventas BMW', eta_min: b.minutos, actualizado: en, pasos: [...t.pasos, { en, tipo: 'aceptada', txt: `Ana · Ventas BMW aceptó · llega en ~${b.minutos} min` }] });
      if (b.estado === 'hecha') Object.assign(t, { estado: 'hecha', actualizado: en, pasos: [...t.pasos, { en, tipo: 'hecha', txt: 'Resuelto por Ana · Ventas BMW · Resuelto' }] });
      if (b.estado === 'rechazada') Object.assign(t, { estado: 'rechazada', actualizado: en, pasos: [...t.pasos, { en, tipo: 'rechazada', txt: 'Ana · Ventas BMW no puede atenderla' }] });
      return r.fulfill({ json: { ok: true } });
    }
    if (b.accion === 'salir') return r.fulfill({ json: { ok: true } });
    return r.fulfill({ status: 400, json: { error: 'Acción desconocida' } });
  };
  return st;
}
async function abrirDemo(page, st) {
  page.on('dialog', (d) => { throw new Error('ventana del navegador: ' + d.message()); });
  await page.route('**/functions/v1/demo-vivo', st.manejar);
  await page.goto('/demo/ab/');
}
async function entrar(page, rol = 'Asesor de ventas BMW', nombre = 'Ana') {
  await expect(page.locator('#vEntrada')).toBeVisible();
  await expect(page.locator('#btnEntrar')).toBeDisabled();
  await page.locator('.rol', { hasText: rol }).click();
  await page.locator('#nombre').fill(nombre);
  await page.locator('#btnEntrar').click();
  await expect(page.locator('#vVivo')).toBeVisible();
}

test('Demo en vivo · elige su área y su nombre, sin instalar nada, y queda «En vivo» esperando', async ({ page }) => {
  const st = demoVivo(); await abrirDemo(page, st);
  await expect(page).toHaveTitle(/Concierge en vivo/);
  await expect(page.locator('meta[name=robots]')).toHaveAttribute('content', /noindex/);
  await expect(page.locator('link[rel=manifest]')).toHaveCount(0);                       // no se instala: no hay «Agregar a inicio»
  await expect(page.locator('.rol')).toHaveCount(8);                                     // las 6 áreas, con ventas BMW y MINI y taller y posventa aparte
  await entrar(page);
  expect(st.pedidos.find((p) => p.accion === 'entrar')).toMatchObject({ rol: 'ventas_bmw', nombre: 'Ana' });
  await expect(page.locator('#pill')).toHaveText('En vivo');
  await expect(page.locator('#yoNom')).toContainText('Asesor de ventas BMW');
  await expect(page.locator('#espera')).toContainText('Esperando un caso de su área');
  // La página no se sale del ancho del celular.
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBeTruthy();
  // Al volver a abrir, sigue en vivo con su sesión (sin volver a elegir).
  await page.reload();
  await expect(page.locator('#vVivo')).toBeVisible();
});

test('Demo en vivo · al aprobar el caso le llama el Concierge; «Voy en 10 min» y «Listo» llegan a la gerencia', async ({ page }) => {
  const st = demoVivo(); await abrirDemo(page, st); await entrar(page);
  st.nueva();
  await expect(page.locator('#ll')).toBeVisible({ timeout: 6000 });
  await expect(page.locator('#llNom')).toHaveText('Concierge');
  await expect(page.locator('#llEst')).toContainText('le está llamando');
  await expect(page.locator('#llMotivo')).toContainText('showroom BMW de Cumbayá');
  await page.locator('#llNo').click();                                                    // «Ahora no»: el caso queda en su lista
  await expect(page.locator('#ll')).toBeHidden();
  const card = page.locator('#lista .tarea[data-id="41"]');
  await expect(card).toContainText('AB-0812-901');
  await expect(card).toContainText('BMW');
  await card.locator('[data-voy="10"]').click();
  await expect.poll(() => st.pedidos.find((p) => p.accion === 'tarea' && p.estado === 'aceptada')).toMatchObject({ id: 41, minutos: 10 });
  await expect(card.locator('.est')).toHaveText('En camino · 10 min');
  await card.locator('[data-listo]').click();
  await expect.poll(() => st.pedidos.find((p) => p.accion === 'tarea' && p.estado === 'hecha')).toMatchObject({ id: 41 });
  await expect(card.locator('.est')).toHaveText('Listo');
  await expect(card.locator('.pasos li').last()).toContainText('Resuelto por Ana');
});

test('Demo en vivo · si el Concierge le llamó a otra persona (otra marca), no le suena', async ({ page }) => {
  const st = demoVivo({ llamado: false }); await abrirDemo(page, st); await entrar(page);
  st.nueva();
  await expect(page.locator('#lista .tarea[data-id="41"]')).toBeVisible({ timeout: 6000 });
  await page.waitForTimeout(3000);
  await expect(page.locator('#ll')).toBeHidden();
});

test('Demo en vivo · después del 10-dic dice que terminó', async ({ page }) => {
  const st = demoVivo({ vigente: false }); await abrirDemo(page, st);
  await expect(page.locator('#vFin')).toBeVisible();
  await expect(page.locator('#vFin')).toContainText('La demostración en vivo terminó');
});

// ---------- Panel de escucha: el avance en vivo ----------
test('Panel · el caso aprobado muestra su avance en vivo y avisa cuando aceptan; en cuenta demo, quiénes están en la demo', async ({ page }) => {
  const datos = datosDemo(); datos.cuenta = { ...CUENTA, modo_demo: true };
  const s = servidorEscucha({ datos });
  const t = { id: 7, caso_id: 31, area: 'operaciones', estado: 'llamando', eta_min: null, creado: ahora(), actualizado: ahora(), caso: { codigo: 'CS-0412-001' },
    pasos: [{ en: ahora(), tipo: 'aprobado', txt: 'Aprobado por la gerencia' }, { en: ahora(), tipo: 'llamada', txt: 'Taka llamó a Ana · Operaciones de Operaciones' }] };
  const enVivo = [{ nombre: 'Ana · Operaciones', area: 'operaciones', marca: null }, { nombre: 'Luis · Atención', area: 'atencion', marca: null }];
  page.on('dialog', (d) => { throw new Error('ventana del navegador: ' + d.message()); });
  await page.route('**/functions/v1/**', s.responder);
  await page.route('**/functions/v1/app-cliente', async (r) => {
    const b = r.request().postDataJSON() || {};
    await r.fulfill({ json: b.accion === 'tareas' ? { tareas: [t], en_vivo: enVivo } : { ok: true } });
  });
  await page.goto(`/escucha/#t=${T}`);
  await page.waitForSelector('#vPanel:not(.oculto)');
  await expect(page.locator('#vivoChip button')).toHaveText(/En vivo · 2 personas/);
  await page.locator('#vivoChip button').click();
  await expect(page.locator('#vivoChip .vivo-lista')).toContainText('Ana · Operaciones');
  await page.locator('#vivoChip button').click();
  await page.locator('#tabs [data-tab="casos"]').click();
  if ((page.viewportSize()?.width || 0) < 760) await page.locator('#colsel [data-c="abierto"]').click().catch(() => {});
  await page.locator('[data-caso="31"] .r').click();
  const caja = page.locator('#lateral #vivoAv');
  await expect(caja).toContainText('Avance en vivo');
  await expect(caja.locator('.vivo-est')).toHaveText('Llamando…');
  await expect(caja).toContainText('Taka llamó a Ana · Operaciones');
  // Ana acepta en su celular: el panel lo muestra solo (sin recargar) y avisa.
  Object.assign(t, { estado: 'aceptada', eta_min: 10, actualizado: ahora(), pasos: [...t.pasos, { en: ahora(), tipo: 'aceptada', txt: 'Ana · Operaciones aceptó · llega en ~10 min' }] });
  await expect(caja.locator('.vivo-est')).toHaveText('En camino · 10 min', { timeout: 8000 });
  await expect(page.locator('#toasts')).toContainText('Ana · Operaciones aceptó');
  // El panel se vuelve a pintar cada 5 s: la caja sigue ahí.
  await page.waitForTimeout(5600);
  await expect(caja).toContainText('aceptó · llega en ~10 min');
});

// 8-dic-2026 · En el celular (390 px) ningún botón flotante tapa un botón (pedido de N5/Matías: el botón del asistente tapaba una
// esquina de «Aprobar» en «Para atender» del panel de escucha). Se baja cada pantalla de a poco y, en cada paso, se mira si algo
// fijo y chico (un botón flotante, no una barra de lado a lado) queda encima de un botón, un enlace o una casilla.
// Respuestas del servidor simuladas (recorrido-datos.mjs y sentimiento-datos.mjs).
import { test, expect } from '@playwright/test';
import { montar } from './recorrido-datos.mjs';
import { datosDemo } from './sentimiento-datos.mjs';

const T = 'b'.repeat(32);
const hace = (h) => new Date(Date.now() - h * 36e5).toISOString();
// Con dos casos «Para atender» (traspasos del asistente) para que su bandeja tenga botones «Aprobar».
const conTraspasos = () => { const d = datosDemo(); const tr = (id) => ({ id, codigo: `CS-T-00${id}`, canal: 'whatsapp', area: 'atencion', prioridad: 'media', tema: 'hablar con persona', resumen: 'Paso al asesor: quiere que le escriban', detalle: 'Quiere que le escriban.', zona: null, hora: null, contacto: true,
  estado: 'abierto', creado: hace(1), en_proceso_en: null, resuelto_en: null, nota: null, avisados: 0, demo: false, tipo: 'traspaso', origen: 'asistente', verificacion: null, verif: null, app: null, z: 'zotro' + id, mi: null, at: null });
  d.casos.push(tr(41), tr(42)); return d; };

const PANTALLAS = [
  { n: 'Panel de escucha · Resumen', u: `/escucha/#t=${T}` },
  { n: 'Panel de escucha · Para atender', u: `/escucha/#t=${T}`, tab: 'atender' },
  { n: 'Panel de escucha · Quejas y casos', u: `/escucha/#t=${T}`, tab: 'casos' },
  { n: 'Panel de escucha · Contenido', u: `/escucha/#t=${T}`, tab: 'contenido' },
  { n: 'Studio · Aprobar', u: '/panel/?lang=es#/aprobar' },
  { n: 'Studio · Inicio', u: '/panel/?lang=es#/inicio' },
  { n: 'Mi cuenta · Contenido', u: '/cuenta/?lang=es#contenido' },
  { n: 'Mi cuenta · Inicio', u: '/cuenta/?lang=es#inicio' },
];

// Lo que flota y tapa: fijo, chico (no una barra de lado a lado) y en la mitad de abajo de la pantalla.
// (B2 · 11-dic, Matías 21:33: «el asistente se mueve raro mientras navego») El círculo del asistente (.cw-arr) ya no se corre para
// esquivar lo que pasa por debajo al bajar: se queda quieto en su esquina, como todo botón flotante, y puede quedar un momento encima
// de algo mientras se baja. Para él se revisa que no se mueva y que al final de cada pantalla no tape nada (cada pantalla deja ese
// espacio libre): así todo lo que pasa por debajo queda a la vista al seguir bajando. Lo demás que flota se revisa como siempre.
const tapados = (circulo) => {
  const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && (!e.checkVisibility || e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })); };
  const fijo = (e) => { for (let n = e; n && n !== document.body; n = n.parentElement) if (getComputedStyle(n).position === 'fixed') return n; return null; };
  const flotan = [...document.querySelectorAll('body *')].filter((e) => getComputedStyle(e).position === 'fixed' && vis(e) && !e.closest('dialog[open], .velo.on, .modal-velo:not(.oculto)') && (circulo ? e.matches('.cw-arr') : !e.closest('.cw-arr'))).filter((e) => { const r = e.getBoundingClientRect(); return r.width < innerWidth * 0.6 && r.height < 160 && r.bottom > innerHeight * 0.5 && (e.matches('button, a') || e.querySelector('button, a')); });
  const out = [];
  for (const f of flotan) {
    const a = f.getBoundingClientRect();
    for (const b of document.querySelectorAll('button, a[href], input:not([type=hidden]), select, label.cs-todos')) {
      if (!vis(b) || f.contains(b) || fijo(b)) continue;
      const r = b.getBoundingClientRect();
      const x = Math.min(a.right, r.right) - Math.max(a.left, r.left), y = Math.min(a.bottom, r.bottom) - Math.max(a.top, r.top);
      if (x > 2 && y > 2 && document.elementFromPoint(Math.max(a.left, r.left) + x / 2, Math.max(a.top, r.top) + y / 2) !== b && !b.contains(document.elementFromPoint(Math.max(a.left, r.left) + x / 2, Math.max(a.top, r.top) + y / 2)))
        out.push(`${f.className || f.tagName} tapa «${(b.innerText || b.getAttribute('aria-label') || b.value || '').trim().slice(0, 30)}»`);
    }
  }
  return out;
};

for (const P of PANTALLAS) {
  test(`Celular · ningún botón flotante tapa un botón · ${P.n}`, async ({ page }, info) => {
    test.skip(info.project.name !== 'cel', 'solo en el celular');
    await montar(page, { cambios: { panel: { datos: (b) => (b.cambios_desde ? undefined : conTraspasos()) } } });
    await page.goto(P.u);
    if (P.u.startsWith('/escucha/')) { await page.waitForSelector('#famBox .fam'); if (P.tab) await page.locator(`#tabs [data-tab="${P.tab}"]`).click(); }
    await page.waitForTimeout(1500);
    const vistos = new Set(), lugares = [];
    const alto = await page.evaluate(() => document.documentElement.scrollHeight);
    for (let y = 0; y <= alto; y += 180) {
      await page.evaluate((y) => window.scrollTo(0, y), y);
      await page.waitForTimeout(60);
      for (const x of await page.evaluate(tapados, false)) vistos.add(x);
      const c = await page.evaluate(() => { const b = document.querySelector('.cw-arr'); if (!b || b.hidden || !b.offsetWidth) return null; const r = b.getBoundingClientRect(); return [r.left, r.top]; });
      if (c) lugares.push(c);
    }
    expect([...vistos], 'botones tapados por algo que flota').toEqual([]);
    const mueve = (i) => (lugares.length ? Math.max(...lugares.map((c) => c[i])) - Math.min(...lugares.map((c) => c[i])) : 0);
    expect(Math.max(mueve(0), mueve(1)), 'el círculo del asistente no se mueve al bajar').toBeLessThanOrEqual(2);
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight)); await page.waitForTimeout(150);
    expect(await page.evaluate(tapados, true), 'al final de la pantalla, el círculo no tapa nada').toEqual([]);
  });
}

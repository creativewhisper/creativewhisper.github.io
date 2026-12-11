// 10-dic-2026 (MC1, error que reportó Matías: «en My account, en las diferentes pestañas, a veces cambiar el idioma a inglés no
// funciona y se queda en español»). Recorre CADA pestaña de Mi cuenta (Inicio, Conversaciones, Contenido, Conexiones con sus
// tres partes —Canales, Quién atiende y Conexiones de IA—, Archivos, Plan y consumo y Ajustes), con una cuenta de tú y una de
// usted (la de Álvarez Barba), a 1366 y a 390: abre la pestaña en español, cambia a inglés con el botón de la cabecera (sin
// recargar) y falla si queda texto visible en español. Después pasa por todas las demás pestañas y tampoco debe quedar español.
// Lo que es dato de la cuenta (nombres de personas, marcas, la cuenta y sus archivos) no se cuenta, ni el registro de lo que hizo
// cada IA conectada (lo escribe api-cliente en español y se muestra tal cual, marcado lang="es"). Respuestas simuladas.
import { test, expect } from '@playwright/test';
import { cuentaAB, cuentaTu } from './mi-cuenta-mc1-datos.mjs';

// Palabras comunes del español que no existen en inglés (o casi nunca aparecen sueltas).
const ES = new Set(['el', 'la', 'los', 'las', 'del', 'de', 'que', 'para', 'con', 'una', 'tu', 'tus', 'su', 'sus', 'aquí', 'está', 'están', 'todavía', 'también', 'cuando', 'cómo', 'qué',
  'quién', 'nadie', 'esta', 'este', 'sin', 'más', 'por', 'en', 'se', 'le', 'lo', 'al', 'y', 'o', 'pero', 'cada', 'hoy', 'mes', 'días', 'semana', 'créditos', 'cuenta', 'mensajes', 'marca',
  'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo', 'ene', 'abr', 'dic', 'láminas', 'carrusel', 'tanda', 'próxima', 'historias', 'historia', 'marcas', 'conectar', 'conexiones', 'guardar', 'cambiar', 'piezas', 'archivos', 'ajustes', 'conversaciones', 'contenido', 'pagos', 'facturas', 'planes', 'tienes', 'tiene', 'puedes', 'puede',
  'quedan', 'usados', 'atiende', 'ver', 'abrir', 'elige', 'elegir', 'sube', 'subir', 'fotos', 'videos', 'asistente', 'respuestas', 'nuevo', 'nueva', 'todas', 'todos', 'mejorar', 'pedir']);
// Datos de las cuentas simuladas (no son la interfaz): se quitan antes de buscar.
const DATOS = ['Tres formas de pedir tu café', 'Sin azúcar también', 'El café de la mañana', 'El bajón de las 3', 'Lo que tomas a las 3 de la tarde', 'Así empieza tu día', 'Viernes de piña', 'Horario de diciembre', 'Sí hacemos envíos', 'precio de la caja de 12', 'Café Prueba S.A.', 'Café Prueba', 'Autos Prueba', 'Ana Pérez', 'Luis Mora', 'Sofía Vera', 'Carolina Ruiz', 'Diego León', 'Marta Soto', 'Taller BMW', 'Taka', 'Bosco',
  'Digital Whisper (demo)', 'Digital Whisper', 'Creative Whisper', 'cafeprueba', 'autosprueba'];

// El panel de escucha (el marco de Conversaciones y Contenido) también: tiene su inglés en escucha/en.js.
const MARCO = true;
// El texto visible de la página y de su marco (el panel de Conversaciones y Contenido), sin los mensajes del chat ni lo que escribe la gente.
async function textoVisible(page) {
  const fuera = '[data-idioma], [data-registro], [data-nt], .msg .t, .cita, #preguntas span, #conv, .g-b, #entChat .bu, .ent-cuerpo p, .tarjeta .r, .tarjeta .det, .kanban .r, #lateral .res, #reporte, #csReporte, #csVisor, #csLista .txt, .gancho, .txt, .cs-pq, .cs-nota, .cs-aj, .p-pq, .h-que, #historial, #lectura, .ae-m, .ae-ir, textarea, [data-contenido], [data-pz], .pz-t-tit, .pz-t-m, .pz-r-cap, .pz-msgs, .mu .cap, .msg .txt, .burbuja, code';
  const leer = (sel) => {
    const out = [], w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    let n; while ((n = w.nextNode())) {
      const el = n.parentElement, t = n.nodeValue.replace(/\s+/g, ' ').trim(); if (!t || !el) continue;
      if (el.closest(sel) || el.closest('script,style,[hidden],[aria-hidden="true"],select:not(:focus) option:not(:checked)')) continue;
      if (el.checkVisibility && !el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) continue;
      const r = el.getBoundingClientRect(); if (!r.width || !r.height) continue;
      out.push(t);
    }
    for (const i of document.querySelectorAll('input[placeholder]:not([type=hidden]), [aria-label]')) { if (i.closest(sel) || (i.checkVisibility && !i.checkVisibility())) continue; const v = i.getAttribute('placeholder') || i.getAttribute('aria-label'); if (v) out.push(v.trim()); }
    return out;
  };
  const textos = [];
  for (const f of MARCO ? page.frames() : [page.mainFrame()]) { try { textos.push(...await f.evaluate(leer, fuera)); } catch (e) { /* marco cargando */ } }
  return textos;
}
function espanol(textos) {
  const malos = new Set();
  for (const t0 of textos) {
    let t = t0; for (const d of DATOS) t = t.split(d).join(' ');
    const palabras = t.toLowerCase().split(/[^a-záéíóúüñ]+/).filter(Boolean);
    const hits = palabras.filter((p) => ES.has(p));
    // Una palabra suelta puede ser casualidad («la», «con»): dos, o una con tilde o ñ, ya es español.
    if (hits.length >= 2 || hits.some((p) => /[áéíóúñ]/.test(p)) || (hits.length === 1 && palabras.length <= 2)) malos.add(t0.slice(0, 140));
  }
  return [...malos];
}
async function listo(page) {
  await page.waitForFunction(() => !document.querySelector('main section:not([hidden]) .cargando, #vCargando:not([hidden])'), null, { timeout: 15000 }).catch(() => {});
  await page.waitForTimeout(900);
}
const TABS = [['inicio'], ['panel'], ['contenido'], ['conexiones'], ['escalar', 'conexiones'], ['ia', 'conexiones'], ['archivos'], ['plan'], ['ajustes']];
async function irA(page, v, grupo) {
  if (grupo) { await page.locator(`#tabs button[data-v="${grupo}"]`).click(); await listo(page); await page.locator(`#subCon [data-sub="${v}"]`).click(); }
  else await page.locator(`#tabs button[data-v="${v}"]`).click();
  await listo(page);
}

for (const [cual, montar] of [['tú', cuentaTu], ['usted', cuentaAB]]) {
  for (const [v, grupo] of TABS) {
    test(`Mi cuenta (${cual}) · ${v}: al cambiar a inglés no queda texto en español`, async ({ page }) => {
      await montar(page, {});
      await page.goto(`/cuenta/?lang=es#${v}`);
      await listo(page);
      await page.locator('#idioma').click();
      await listo(page);
      await expect(page.locator('html')).toHaveAttribute('lang', 'en');
      expect(espanol(await textoVisible(page)), `quedó en español en «${v}»`).toEqual([]);
    });
  }
  test(`Mi cuenta (${cual}) · después de cambiar a inglés, todas las pestañas siguen en inglés`, async ({ page }) => {
    test.setTimeout(120_000);
    await montar(page, {});
    await page.goto('/cuenta/?lang=es#inicio');
    await listo(page);
    await page.locator('#idioma').click();
    await listo(page);
    const malos = {};
    for (const [v, grupo] of TABS) { await irA(page, v, grupo); const m = espanol(await textoVisible(page)); if (m.length) malos[v] = m; }
    expect(malos).toEqual({});
  });
}

// K1 · 10-dic-2026 · Oficina → Biblioteca → Voz de captions (solo admin): aprender la voz por marca, el interruptor
// config.contenido.voz_captions y rehacer los pies «por revisar». Las respuestas del servidor se simulan: no se envía, no se
// guarda y no se gasta nada. La guía de BMW es de ejemplo (escrita para la prueba). CAPTURAS=<carpeta> guarda capturas.
import { test, expect } from '@playwright/test';

const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const jwt = `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub: 'u-prueba', role: 'authenticated', aud: 'authenticated', email: 'admin@ejemplo.invalid', aal: 'aal1', session_id: 's1', exp: Math.floor(Date.now() / 1000) + 3600 })}.c2lnbmF0dXJh`;
const usuario = { id: 'u-prueba', aud: 'authenticated', role: 'authenticated', email: 'admin@ejemplo.invalid', factors: [], app_metadata: {}, user_metadata: { full_name: 'Persona de prueba' }, created_at: '2026-01-01T00:00:00Z' };
const sesion = { access_token: jwt, refresh_token: 'r', token_type: 'bearer', expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600, user: usuario };

const VOZ_BMW = { version: 1, analizado: '2026-12-10T15:20:00Z', resumen: 'Frases cortas y seguras sobre el modelo, de tú, con un solo emoji y una línea práctica al final.', trato: 'tu', trato_nota: '',
  estructura: { gancho: 'Una frase corta de actitud.', cuerpo: 'El modelo y una idea, sin ficha técnica.', llamado: 'Una línea práctica: «Prueba de manejo · link en bio».' }, largo: { min: 90, max: 220, lineas: '2 o 3 líneas' },
  emojis: { max: 1, cuales: ['⚡'], nota: 'al final de la primera frase' }, preguntas: 'A veces, una pregunta corta al inicio.', llamado_tipo: 'practico', hashtags: ['#BMW', '#BMWEcuador'], patron_hashtag: '#THE + modelo',
  usa: ['placer de conducir', 'eléctrico'], evita: ['estimado cliente', 'no te lo pierdas'], ejemplos: ['La ciudad cambia de ritmo. ⚡\nEl nuevo BMW iX3 ya se deja ver.\nPrueba de manejo · link en bio', 'Ejemplo dos.', 'Ejemplo tres.'],
  numeros: { publicaciones: { local: 48, global: 40, categoria: 160 } },
  prueba: { en: '2026-12-10T15:21:00Z', meta_pct: 62, aciertos: 4, total: 8, pct: 50, pasa: true, razon: 'No encontró diferencias claras.', generados: [{ texto: 'Pie generado de prueba.\n\n#BMW', nota: { nota: 9.6, detalle: ['largo 60'] } }] } };
function ver(st) {
  const lista = [
    { id: 201, titulo: 'BMW X3 · versiones', marca: 'BMW', formato: 'Post', texto: st.rehecho ? 'Líneas firmes y la ruta por delante. ⚡\nEl BMW X3, de cerca en Cumbayá.\nPrueba de manejo · link en bio' : 'Las versiones disponibles las confirma un asesor en la matriz o en Cumbayá.', hashtags: ['#BMW'], rehecha: !!st.rehecho,
      antes: st.rehecho ? { texto: 'Las versiones disponibles las confirma un asesor en la matriz o en Cumbayá.', hashtags: ['#BMW', '#THEX3'] } : null, nota_antes: st.rehecho ? 5.8 : null, nota_despues: st.rehecho ? 9.6 : null, avisos: [] },
    { id: 202, titulo: 'Miss Dior · regalo', marca: 'DIOR', formato: 'Post', texto: 'Texto de DIOR.', hashtags: [], rehecha: false, antes: null, nota_antes: null, nota_despues: null, avisos: [] },
  ];
  return { ok: true, empresa: { id: 'e-ab', nombre: 'Álvarez Barba', slug: 'alvarez-barba' }, activa: !!st.activa, interruptor: st.activa ? { antes: false, ahora: true, por: 'Persona de prueba', en: '2026-12-10T15:30:00Z' } : null,
    marcas: { BMW: { voz: VOZ_BMW, corrida: { inicio: null, fin: '2026-12-10T15:21:00Z', resultado: { ok: true } } }, MINI: { voz: null, corrida: st.mini ? { inicio: '2026-12-10T15:40:00Z', por: 'Persona de prueba' } : null },
      'BMW Motorrad': { voz: null, corrida: { inicio: null, fin: '2026-12-10T15:10:00Z', resultado: { ok: false, error: 'No hay una conexión de Instagram para leer.' } } }, DIOR: { voz: null, corrida: null }, Marketplace: { voz: null, corrida: null } },
    usuarios: { BMW: '@bmw.ecuador', MINI: '@mini.ecuador', 'BMW Motorrad': '@bmwmotorradec', DIOR: '@alvarezbarbaec', Marketplace: null },
    piezas: { por_revisar: 2, rehechas: st.rehecho ? 1 : 0, por_rehacer: st.rehecho ? 0 : 1, lista } };
}
async function oficina(page) {
  const st = { pedidos: [] };
  await page.addInitScript(([k, s]) => { try { localStorage.setItem(k, s); localStorage.setItem('cw-bib-modo', 'industria'); } catch (e) { /* nada */ } }, ['cw-oficina-movil', JSON.stringify(sesion)]);
  await page.route('**/auth/v1/user', (r) => r.fulfill({ json: usuario }));
  await page.route('**/auth/v1/token?grant_type=refresh_token', (r) => r.fulfill({ json: sesion }));
  await page.route('**/rest/v1/rpc/es_admin', (r) => r.fulfill({ json: true }));
  await page.route('**/functions/v1/panel-cliente', async (r) => { const b = r.request().postDataJSON() || {}; st.pedidos.push(b);
    if (b.accion === 'cuentas') return r.fulfill({ json: { cuentas: [{ id: 'e-ab', nombre: 'Álvarez Barba', slug: 'alvarez-barba' }, { id: 'e-bt', nombre: 'Bataká', slug: 'bataka' }] } });
    if (b.accion === 'voz_admin_ver') return b.empresa_id === 'e-ab' ? r.fulfill({ json: ver(st) }) : r.fulfill({ status: 409, json: { error: 'La voz de los captions es para cuentas con estilo global de marca.' } });
    if (b.accion === 'voz_admin_investigar') { st.mini = true; return r.fulfill({ status: 202, json: { ok: true, en_curso: true, marca: b.marca } }); }
    if (b.accion === 'voz_admin_interruptor') { st.activa = b.encender; return r.fulfill({ json: { ok: true, activa: b.encender } }); }
    if (b.accion === 'voz_admin_rehacer') { st.rehecho = true; return r.fulfill({ status: 202, json: { ok: true, en_curso: true } }); }
    if (b.accion === 'voz_admin_volver') { st.rehecho = false; return r.fulfill({ json: { ok: true, piezas: [{ post: 201, ok: true }] } }); }
    return r.fulfill({ json: {} });
  });
  await page.route('**/functions/v1/!(panel-cliente)', (r) => r.fulfill({ json: {} }));
  await page.route(/\/rest\/v1\/(?!rpc\/)/, (r) => r.fulfill({ json: [] }));
  await page.goto('/oficina/');
  await expect(page.locator('#vApp')).toBeVisible({ timeout: 20_000 });
  await page.locator('nav button[data-tab="bib"]').click();
  return st;
}
const captura = async (page, nombre) => { if (process.env.CAPTURAS) await page.screenshot({ path: `${process.env.CAPTURAS}/${nombre}-${page.viewportSize().width}.png`, fullPage: true }); };
async function sinDesborde(page) {
  const a = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]);
  expect(a[0], 'nada se sale de la pantalla').toBeLessThanOrEqual(a[1] + 1);
}

test('Oficina · Voz de captions: la guía por marca, aprender una marca, encender y rehacer los pies por revisar', async ({ page }) => {
  page.on('dialog', (d) => d.accept());
  const st = await oficina(page);
  await page.locator('[data-bib-modo="voz"]').first().click();
  const raiz = page.locator('[data-vz-raiz]');
  await expect(raiz.locator('.vz-marca')).toHaveCount(5);
  await expect(raiz.locator('.vz-int .etq')).toHaveText('Apagada');
  await expect(raiz.locator('.vz-marca').first()).toContainText('de tú');
  await expect(raiz.locator('.vz-marca').first()).toContainText('el juez acertó 4 de 8 (50 %');
  await expect(raiz).toContainText('No hay una conexión de Instagram para leer.');            // el error de la última corrida de Motorrad
  await expect(raiz).toContainText('Sin cuenta local de Instagram');                            // Marketplace: sin botón
  await expect(page.locator('[data-vz-aprender]')).toHaveCount(4);
  await expect(page.locator('[data-vz-rehacer]')).toBeDisabled();                               // apagada: no se rehace
  await sinDesborde(page);
  await captura(page, 'k1-oficina-voz');
  // Aprender la voz de MINI: pide la marca y queda «Aprendiendo…».
  await page.locator('[data-vz-aprender="MINI"]').click();
  await expect.poll(() => st.pedidos.filter((p) => p.accion === 'voz_admin_investigar').length).toBe(1);
  expect(st.pedidos.find((p) => p.accion === 'voz_admin_investigar')).toMatchObject({ empresa_id: 'e-ab', marca: 'MINI', quien: 'Persona de prueba' });
  await expect(raiz).toContainText('Aprendiendo desde las');
  await expect(page.locator('[data-vz-aprender="MINI"]')).toBeDisabled();
  // Encender y rehacer.
  await page.locator('[data-vz-interruptor="encender"]').click();
  await expect(raiz.locator('.vz-int .etq')).toHaveText('Encendida');
  await expect.poll(() => st.pedidos.filter((p) => p.accion === 'voz_admin_interruptor').length).toBe(1);
  expect(st.pedidos.find((p) => p.accion === 'voz_admin_interruptor')).toMatchObject({ empresa_id: 'e-ab', encender: true });
  await expect(page.locator('[data-vz-rehacer]')).toBeEnabled();
  await page.locator('[data-vz-rehacer]').click();
  await expect.poll(() => st.pedidos.filter((p) => p.accion === 'voz_admin_rehacer').length).toBe(1);
  await expect(raiz).toContainText('Rehaciendo en el servidor');
  // El antes y después aparece cuando el servidor lo cuenta (se vuelve a preguntar cada 6 s).
  await expect(raiz.locator('details[data-vz-det="__piezas"]')).toBeVisible({ timeout: 15_000 });
  await raiz.locator('details[data-vz-det="__piezas"] summary').click();
  await expect(raiz.locator('.vz-ad')).toContainText('5.8');
  await expect(raiz.locator('.vz-ad')).toContainText('Líneas firmes y la ruta por delante.');
  await sinDesborde(page);
  await captura(page, 'k1-oficina-voz-rehecha');
  // Volver al pie anterior.
  await page.locator('[data-vz-volver]').click();
  await expect.poll(() => st.pedidos.filter((p) => p.accion === 'voz_admin_volver').length).toBe(1);
});

test('Oficina · Voz de captions en una cuenta sin estilo global: lo dice y no muestra botones', async ({ page }) => {
  await oficina(page);
  await page.locator('[data-bib-modo="voz"]').first().click();
  await page.locator('[data-vz-cuenta]').selectOption('e-bt');
  await expect(page.locator('[data-vz-raiz]')).toContainText('es para cuentas con estilo global');
  await expect(page.locator('[data-vz-aprender]')).toHaveCount(0);
  await sinDesborde(page);
});

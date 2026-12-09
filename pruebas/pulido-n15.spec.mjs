// 8-dic · N15 (demo Álvarez Barba; vale para toda cuenta): la cuenta como Empresas, de usted y en modo demo.
// · Tu marca muestra las fuentes que la cuenta tiene de verdad (Hanken Grotesk / IBM Plex Mono) y «Guardar» sin tocar nada las deja igual.
// · Modo demo: WhatsApp, Instagram, Facebook y el chat de la web dicen «Demostración» con lo que se usa, sin «Conectar», sin el «!»
//   rojo de Conexiones ni la tarjeta «Conecta Instagram»; Estado dice «Demostración: no se publica»; nunca «localhost».
// · Plan más alto: sin «Mejorar plan» (arriba, en Inicio, en el costado de Studio) y los planes menores dicen «Cambiar a este plan».
// · Trato de usted (cuenta.trato = 'usted') en Studio y Mi cuenta, también el asistente; una cuenta de tú sigue igual.
// Respuestas simuladas (recorrido-datos.mjs): no se guarda ni se envía nada.
import { test, expect } from '@playwright/test';
import { montar } from './recorrido-datos.mjs';

const DEMO = {
  whatsapp: 'WhatsApp de demostración: los mensajes de prueba llegan al asistente y se clasifican en el panel. No se escribe a clientes reales.',
  instagram: 'Datos públicos (Mercado): se leen publicaciones públicas para investigar el mercado. No se publica nada.',
  facebook: 'Demostración: la página se conecta junto con Instagram cuando la cuenta pase a real.',
  web: 'Chat de demostración en creativewhisper.net: se prueba con «Probar mi asistente». En la web propia va con una línea de código.',
};
const CX = [
  { canal: 'whatsapp', nombre: 'WhatsApp', estado: 'demo', detalle: DEMO.whatsapp, accion: null, modo: 'asistida' },
  { canal: 'instagram', nombre: 'Instagram', estado: 'demo', detalle: DEMO.instagram, accion: null, modo: 'asistida' },
  { canal: 'facebook', nombre: 'Página de Facebook', estado: 'demo', detalle: DEMO.facebook, accion: null, modo: 'boton', nota: null },
  { canal: 'web', nombre: 'Chat en tu web', estado: 'demo', detalle: DEMO.web, accion: 'codigo', modo: 'codigo' },
  { canal: 'drive', nombre: 'Google Drive (tus fotos y videos)', estado: 'sin_conectar', detalle: null, accion: 'conectar', modo: 'no_disponible', nota: 'Todavía no está encendido: mientras tanto sube tus fotos en Archivos.' },
];
// La cola real de AB (8-dic noche, 27 por revisar: títulos, marca, tipo y fecha de cli_posts); las imágenes son de relleno.
const COLA_AB = [{"id": 142, "marca": "BMW", "clase": "post", "formato": "Post", "titulo": "BMW iX3 · El primero de una nueva era", "programar_en": "2026-12-09T00:00:00Z"}, {"id": 155, "marca": "BMW", "clase": "post", "formato": "Carrusel", "titulo": "Cómo agendar su prueba de manejo", "programar_en": "2026-12-09T18:00:00Z"}, {"id": 167, "marca": "BMW", "clase": "post", "formato": "Carrusel", "titulo": "Eléctricos e IVA", "programar_en": "2026-12-09T18:00:00Z"}, {"id": 174, "marca": "MINI", "clase": "post", "formato": "Post", "titulo": "MINI Countryman rojo entre flores", "programar_en": "2026-12-09T18:00:00Z"}, {"id": 170, "marca": "MINI", "clase": "post", "formato": "Post", "titulo": "Countryman rojo en la ciudad · Cumbayá", "programar_en": "2026-12-09T18:00:00Z"}, {"id": 171, "marca": "BMW", "clase": "post", "formato": "Reel", "titulo": "Reel · BMW iX3 · El primero de una nueva era", "programar_en": "2026-12-09T18:00:00Z"}, {"id": 162, "marca": "BMW Motorrad", "clase": "post", "formato": "Post", "titulo": "Próxima rodada Motorrad", "programar_en": "2026-12-09T18:00:00Z"}, {"id": 172, "marca": "DIOR", "clase": "post", "formato": "Reel", "titulo": "Reel · Miss Dior · Un perfume que huele a amor", "programar_en": "2026-12-09T18:00:00Z"}, {"id": 158, "marca": "BMW", "clase": "post", "formato": "Post", "titulo": "Teaser iX3 trasera de noche", "programar_en": "2026-12-09T18:00:00Z"}, {"id": 163, "marca": "MINI", "clase": "post", "formato": "Post", "titulo": "Gracias por cada kilómetro", "programar_en": "2026-12-09T18:00:00Z"}, {"id": 175, "marca": "BMW", "clase": "post", "formato": "Reel", "titulo": "Reel X5 techo panorámico", "programar_en": "2026-12-09T18:00:00Z"}, {"id": 164, "marca": "DIOR", "clase": "post", "formato": "Post", "titulo": "Sauvage EDP · Regalo de Navidad", "programar_en": "2026-12-09T18:00:00Z"}, {"id": 160, "marca": "DIOR", "clase": "post", "formato": "Post", "titulo": "Perfume para regalo de Navidad", "programar_en": "2026-12-09T18:00:00Z"}, {"id": 165, "marca": "BMW Motorrad", "clase": "historia", "formato": "Historia", "titulo": "Historia: R 1300 GS en Quito", "programar_en": "2026-12-09T18:00:00Z"}, {"id": 159, "marca": "MINI", "clase": "post", "formato": "Post", "titulo": "Colores del Countryman", "programar_en": "2026-12-09T18:00:00Z"}, {"id": 166, "marca": "DIOR", "clase": "post", "formato": "Post", "titulo": "Sauvage: dónde consultar disponibilidad", "programar_en": "2026-12-09T18:00:00Z"}, {"id": 177, "marca": "BMW", "clase": "post", "formato": "Post", "titulo": "Presentación nuevo BMW iX3 · Cumbayá", "programar_en": "2026-12-09T18:00:00Z"}, {"id": 179, "marca": "DIOR", "clase": "post", "formato": "Post", "titulo": "Miss Dior, regalo de Navidad", "programar_en": "2026-12-09T18:00:00Z"}, {"id": 156, "marca": "BMW", "clase": "post", "formato": "Post", "titulo": "Prueba social iX3", "programar_en": "2026-12-09T18:00:00Z"}, {"id": 161, "marca": "Marketplace", "clase": "post", "formato": "Post", "titulo": "Llantas run flat: cómo cotizar", "programar_en": "2026-12-09T18:00:00Z"}, {"id": 178, "marca": "MINI", "clase": "post", "formato": "Post", "titulo": "Open house MINI Cumbayá · 12 dic", "programar_en": "2026-12-09T18:00:00Z"}, {"id": 168, "marca": "MINI", "clase": "post", "formato": "Post", "titulo": "Open house colores MINI Countryman 12 dic", "programar_en": "2026-12-09T18:00:00Z"}, {"id": 169, "marca": "DIOR", "clase": "historia", "formato": "Historia", "titulo": "Sauvage, regalo de Navidad en la Boutique", "programar_en": "2026-12-09T18:00:00Z"}, {"id": 143, "marca": "DIOR", "clase": "post", "formato": "Post", "titulo": "Miss Dior · Un perfume que huele a amor", "programar_en": "2026-12-10T18:00:00Z"}, {"id": 147, "marca": "BMW", "clase": "post", "formato": "Post", "titulo": "¿Hay iX3 disponible? Así lo confirma", "programar_en": "2026-12-10T18:00:00Z"}, {"id": 149, "marca": "BMW", "clase": "post", "formato": "Post", "titulo": "Precio del iX3: cómo conocerlo", "programar_en": "2026-12-11T18:00:00Z"}, {"id": 150, "marca": "BMW", "clase": "post", "formato": "Post", "titulo": "¿Dónde se carga el iX3?", "programar_en": "2026-12-12T18:00:00Z"}];
const postsAB = () => COLA_AB.map((p) => ({ ...p, lote: '2026-12-07', red: 'Instagram', origen: 'tanda', estado: 'por_revisar', version: 1, slides: [`https://ejemplo.test/${p.marca.replace(/ /g, '-')}-${p.id}.jpg`], texto: p.titulo, hashtags: [], senal: { id: 'BASE', tipo: 'base' }, por_que: 'Información de su negocio.' }));
const FUENTES_AB = { titulo: 'hanken_grotesk', texto: 'hanken_grotesk', dato: 'ibm_plex_mono' };
const SIN_TOPE = { usados: 299, total: null, restantes: null, pct: null, nivel: 'sin_tope', reinicia: '2027-01-01', proyeccion: null };
const PLANES = [{ clave: 'esencial', nombre: 'Esencial', precio_mes_usd: 49, limites: { creditos_mes: 300 } }, { clave: 'completo', nombre: 'Completo', precio_mes_usd: 149, limites: { creditos_mes: 1500 } },
  { clave: 'empresas', nombre: 'Empresas', precio_mes_usd: null, contratable: false, precio_desde_usd: 600, limites: { voz: true } }];

// Álvarez Barba: Empresas sin tope, de usted, en modo demo. `nuevoServidor: false` simula la función de antes (sin las fuentes nuevas).
export function cambiosAB({ guardado = [], nuevoServidor = true } = {}) {
  const fuentes = (base) => (nuevoServidor ? { ...base.fuentes, hanken_grotesk: { nombre: 'Hanken Grotesk', uso: ['titulo', 'texto'] }, ibm_plex_mono: { nombre: 'IBM Plex Mono', uso: ['dato', 'texto'] } } : base.fuentes);
  let ultima = null;
  const marca = (base) => ({ ...base, fuentes: fuentes(base), marca: { ...base.marca, logo_claro: base.marca.logo, estilo: { ...base.marca.estilo, fuentes: { ...FUENTES_AB }, etiqueta: 'ÁLVAREZ BARBA' } } });
  return {
    cuenta: {
      inicio: (_b, base) => ({ ...base, cuenta: { ...base.cuenta, nombre: 'Álvarez Barba', slug: 'alvarez-barba', etapa: 'prueba', trato: 'usted', modo_demo: true },
        plan: { plan: 'empresas', nombre: 'Empresas', limites: { voz: true } }, plan_etiqueta: 'Digital Whisper (demo)', plan_tope: true, consumo: SIN_TOPE, conexiones: CX,
        almacenamiento: { bytes: 310 * 1048576, limite_bytes: null, nivel: 'ok', externos: 0 }, pasos: base.pasos.map((p) => ({ ...p, hecho: true })) }),
      arranque: (_b, base) => ({ ...base, canal_conectado: true, pasos: base.pasos.map((p) => ({ ...p, hecho: true })) }),
      conexiones: { conexiones: CX, lectura_web: null, ventana_segura: null },
      estado: { publica: false, demo: true, por_que_no: 'Cuenta de demostración: el contenido se prepara y se puede aprobar, pero no se publica en redes.', reservas: 0, proximas: [], no_salieron: [],
        canales: CX.filter((c) => c.canal !== 'drive').map((c) => ({ canal: c.canal, nombre: c.nombre, estado: c.estado, detalle: c.detalle })) },
      marca: (_b, base) => (ultima = marca(base)),
      marca_estilo: (b) => { guardado.push(b); return ultima; },
      plan: (_b, base) => ({ ...base, plan: { ...base.plan, plan: 'empresas', nombre: 'Empresas', periodo_hasta: '2027-01-31' }, plan_tope: true, consumo: { ...base.consumo, ...SIN_TOPE }, almacenamiento: { bytes: 1, limite_bytes: null }, planes: PLANES, pagos: [] }),
      consumo: { consumo: SIN_TOPE },
    },
    // Como en la base de AB: 27 piezas por revisar, nada publicado medido y sin gustos aprendidos todavía.
    panel: { posts: (_b, base) => (base ? { ...base, posts: postsAB(), cierre: null } : base) },
    mercado: { gustos: { gustos: null } },
  };
}
const captura = async (page, nombre) => { if (process.env.CAPTURAS) await page.screenshot({ path: `${process.env.CAPTURAS}/${nombre}-${page.viewportSize().width}.png`, fullPage: true }); };
async function sinDesborde(page) { const [w, v] = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]); expect(w, 'nada se sale de la pantalla').toBeLessThanOrEqual(v + 1); }
const TUTEO = /(^|[^A-Za-zÁÉÍÓÚÜÑáéíóúüñ])(tu|tus|te|Tu|Tus|Te|puedes|quieres|tienes|Toca|Elige|Sube|Conecta|Mejora)(?![A-Za-zÁÉÍÓÚÜÑáéíóúüñ])/;

test('Studio · Álvarez Barba: de usted, «Demostración» en los canales, sin «Mejorar plan» ni la tarjeta de conectar', async ({ page, isMobile }) => {
  await montar(page, { cambios: cambiosAB() });
  await page.goto('/panel/?lang=es#/inicio');
  await page.locator('.cifras').waitFor();
  // Inicio: sin «Conecta Instagram para publicar»; el costado de créditos lleva a ver el plan.
  await expect(page.locator('#app')).not.toContainText('Conecta Instagram para publicar');
  await expect(page.locator('#app')).not.toContainText('Conecte Instagram para publicar');
  const cred = page.locator(isMobile ? '.credito-inicio .credito a.btn' : '.lado .credito a.btn');
  await expect(cred).toHaveText(/Ver mi plan/); await expect(cred).not.toHaveClass(/pri/);
  await expect(page.getByText('Mejorar plan', { exact: false })).toHaveCount(0);
  // De usted: el menú, los títulos y el asistente.
  // El menú (también lo que va dentro de «Más») y el título: de usted.
  if (!isMobile) { const lado = await page.locator('.lado').first().evaluate((e) => e.textContent); expect(lado).toContain('Su semana'); expect(lado).toContain('Su marca'); expect(lado, 'el menú no tutea').not.toMatch(TUTEO); }
  await expect(page.locator('#app .cab h1')).toHaveText(/Su semana está lista|Todo va en orden/);
  // Una cuenta Empresas en demostración no ve la lista del arranque ni la tarjeta vacía de gustos.
  await expect(page.locator('#app')).not.toContainText('Su arranque');
  await expect(page.locator('#app')).not.toContainText('Aprendiendo sus gustos');
  await expect(page.locator('#app .cifra').first().locator('b')).toHaveText('27');
  await expect(page.locator('#app')).not.toContainText('Lo que funcionó');
  // Los días del calendario y del grid se leen («Mar 8»): la lista de días no pasa por el convertidor como texto.
  for (const d of await page.locator('#app .cal div b').allTextContents()) expect(d).toMatch(/^(Lun|Mar|Mié|Jue|Vie|Sáb|Dom) \d{1,2}$/);
  await expect(page.locator('#aeAbrir')).toHaveText('¿Le ayudo?');
  await captura(page, 'studio-inicio');
  await sinDesborde(page);
  // Canales: cuatro «Demostración», ningún «Conectar», nunca localhost.
  await page.goto('/panel/?lang=es#/canales');
  const filas = page.locator('#app[data-v="canales"] .fila-c'); await filas.first().waitFor();
  await expect(page.locator('#app .fila-c .pill.demo')).toHaveCount(4);
  await expect(page.locator('#app .fila-c .pill.demo').first()).toHaveText('Demostración');
  await expect(page.locator('#app .fila-c a.btn', { hasText: 'Conect' })).toHaveCount(0);
  await expect(page.locator('#app')).toContainText(DEMO.whatsapp);
  await expect(page.locator('#app')).not.toContainText('localhost');
  await expect(page.locator('#app .cab h1')).toHaveText('Canales');
  await captura(page, 'studio-canales');
  // Estado: «Demostración: no se publica», sin el «!» rojo.
  await page.goto('/panel/?lang=es#/estado');
  await page.locator('#app[data-v="estado"] .cifras').waitFor();
  await expect(page.locator('#app .cifra').first()).toContainText('Demostración: no se publica');
  await expect(page.locator('#app .cifra').first().locator('b')).toHaveText('—');
  await expect(page.locator('#app')).toContainText('Cuenta de demostración');
  await expect(page.locator('#app')).not.toContainText('en prueba');
  await expect(page.locator('#app .estado-canales')).toContainText('4 canales de demostración');
  await captura(page, 'studio-estado');
  await sinDesborde(page);
});

for (const nuevoServidor of [true, false]) test(`Studio · Tu marca muestra Hanken Grotesk e IBM Plex Mono y «Guardar» sin tocar nada no cambia las fuentes (${nuevoServidor ? 'función nueva' : 'función de antes'})`, async ({ page }) => {
  {
    const guardado = [];
    await montar(page, { cambios: cambiosAB({ guardado, nuevoServidor }) });
    await page.goto('/panel/?lang=es#/marca');
    await page.locator('select[data-fuente="titulo"]').waitFor();
    for (const [campo, nombre] of [['titulo', 'Hanken Grotesk'], ['texto', 'Hanken Grotesk'], ['dato', 'IBM Plex Mono']]) {
      const s = page.locator(`select[data-fuente="${campo}"]`);
      await expect(s, `${campo} (${nuevoServidor ? 'función nueva' : 'función de antes'})`).toHaveValue(FUENTES_AB[campo]);
      expect(await s.evaluate((e) => e.options[e.selectedIndex].text)).toBe(nombre);
    }
    // El botón del logo para fondo oscuro se lee: su letra no es del color de su fondo.
    const b = page.locator('button[data-logo="logo_claro"]');
    const [color, fondo] = await b.evaluate((e) => [getComputedStyle(e).color, getComputedStyle(e).backgroundColor]);
    expect(color, 'el botón del logo oscuro no queda blanco sobre blanco').not.toBe(fondo);
    if (nuevoServidor) await captura(page, 'studio-marca');
    await page.locator('#mkGuardar').click();
    await expect.poll(() => guardado.length).toBe(1);
    expect(guardado[0].estilo.fuentes, 'se guardan las mismas fuentes').toEqual(FUENTES_AB);
    expect(guardado[0].estilo.plantilla).toBe('ritmo');
  }
});

test('Mi cuenta · Álvarez Barba: de usted, sin «Mejorar plan», Conexiones de demostración y planes menores como «Cambiar a este plan»', async ({ page }) => {
  await montar(page, { cambios: cambiosAB() });
  await page.goto('/cuenta/?lang=es');
  await page.locator('section[data-v="inicio"] .rejilla').waitFor();
  await expect(page.locator('#mejorar')).toBeHidden();
  await expect(page.locator('[data-llamado="mejora"]')).toHaveCount(0);
  await expect(page.locator('#nCon')).toBeHidden();
  const ini = page.locator('section[data-v="inicio"]');
  await expect(ini).toContainText('Su consumo');
  await expect(ini).toContainText('Conecte su WhatsApp o su Instagram');
  await expect(ini).toContainText('Probar mi asistente');
  await expect(page.locator('#tabs')).not.toContainText(/Tu |Tus /);
  await captura(page, 'cuenta-inicio');
  await sinDesborde(page);
  // El asistente de la cuenta: de usted, sin ofrecer mejorar el plan y con la sugerencia de pedir un post.
  if (!(await page.locator('#aeTexto').isVisible())) await page.locator('#aeAbrir:visible, #ayudaTab:visible').first().click();
  await expect(page.locator('.ae-m')).toContainText('Hola. Le ayudo a usar su cuenta: conectar canales, sus créditos, sus archivos, o preparar un post o un ad.');
  await expect(page.locator('.ae-s')).toContainText('Necesito un post para mañana');
  await expect(page.locator('.ae-f input')).toHaveAttribute('placeholder', 'Escriba su pregunta');
  await page.locator('.ae-p .ae-h button').first().click();
  // Conexiones: «Demostración» y sin «Conectar» en WhatsApp ni Instagram.
  await page.locator('#tabs [data-v="conexiones"], #tabs a[href="#conexiones"]').first().click();
  await page.locator('section[data-v="conexiones"] .canal').first().waitFor();
  const con = page.locator('section[data-v="conexiones"]');
  await expect(con.locator('h2').first()).toHaveText('Sus canales');
  await expect(con.locator('.pastilla.demo')).toHaveCount(4);
  await expect(con.locator('.pastilla.demo').first()).toHaveText('Demostración');
  await expect(con.locator('[data-canal="whatsapp"] button, [data-canal="instagram"] button')).toHaveCount(0);
  await expect(con).not.toContainText('Sin conectar · ');
  await expect(con).not.toContainText('localhost');
  await expect(con.locator('[data-canal="dropagent"]')).toContainText('Su asistente también vende por WhatsApp');
  await expect(con.locator('[data-canal="dropagent"]')).not.toContainText('Primero conecte');
  await captura(page, 'cuenta-conexiones');
  // Plan y consumo: Empresas es «Su plan»; Esencial y Completo no dicen «Mejorar».
  await page.locator('#tabs [data-v="plan"], #tabs a[href="#plan"]').first().click();
  await page.locator('#planes').waitFor();
  await expect(page.locator('#planes')).not.toContainText('Mejorar a este plan');
  await expect(page.locator('#planes button[data-plan="esencial"]')).toHaveText('Cambiar a este plan');
  await expect(page.locator('#planes button[data-plan="completo"]')).toHaveText('Cambiar a este plan');
  await expect(page.locator('#planes button[data-plan="completo"]')).not.toHaveClass(/pri/);
  await expect(page.locator('section[data-v="plan"]')).not.toContainText('Mejorar plan');
  await captura(page, 'cuenta-plan');
  await sinDesborde(page);
});

test('El usted es solo de la interfaz: el título y el texto de las piezas no cambian (Aprobar)', async ({ page }) => {
  const c = cambiosAB();
  c.panel.posts = (_b, base) => (base ? { ...base, cierre: null, posts: postsAB().map((p, i) => (i ? p : { ...p, titulo: 'Tu iX3 te espera', texto: 'Tu próximo viaje empieza aquí. Agenda tu prueba de manejo.' })) } : base);
  await montar(page, { cambios: c });
  await page.goto('/panel/?lang=es#/aprobar');
  await expect(page.locator('#app')).toContainText('Tu iX3 te espera');
  await expect(page.locator('#app')).not.toContainText('Su iX3 le espera');
  await expect(page.locator('#app .cab h1')).toHaveText('Aprobar');
});

test('Una cuenta de tú y sin modo demo sigue igual (Studio y Mi cuenta)', async ({ page, isMobile }) => {
  await montar(page);
  await page.goto('/panel/?lang=es#/inicio');
  await page.locator('.cifras').waitFor();
  const cred = page.locator(isMobile ? '.credito-inicio .credito a.btn' : '.lado .credito a.btn');
  await expect(cred).toHaveText(/Mejorar plan/);
  if (!isMobile) expect(await page.locator('.lado').first().evaluate((e) => e.textContent)).toContain('Tu semana');
  await expect(page.locator('#app')).toContainText('Tu arranque');
  await expect(page.locator('#aeAbrir')).toHaveText('¿Te ayudo?');
  await page.goto('/panel/?lang=es#/canales');
  await page.locator('#app[data-v="canales"] .fila-c').first().waitFor();
  await expect(page.locator('#app .pill.demo')).toHaveCount(0);
  await page.goto('/cuenta/?lang=es');
  await page.locator('section[data-v="inicio"] .rejilla').waitFor();
  await expect(page.locator('#mejorar')).toBeVisible();
  await expect(page.locator('section[data-v="inicio"]')).toContainText('Tu consumo');
});

test('Álvarez Barba en inglés: el usted no toca el inglés', async ({ page, isMobile }) => {
  test.skip(!!isMobile, 'basta en la computadora');
  await montar(page, { cambios: cambiosAB() });
  await page.goto('/panel/?lang=en#/canales');
  await page.locator('#app[data-v="canales"] .fila-c').first().waitFor();
  await expect(page.locator('#app .pill.demo').first()).toHaveText('Demo');
  expect(await page.locator('.lado').first().evaluate((e) => e.textContent)).toContain('Your week');
  await page.goto('/cuenta/?lang=en');
  await page.locator('section[data-v="inicio"] .rejilla').waitFor();
  await expect(page.locator('section[data-v="inicio"]')).toContainText('Your usage');
});

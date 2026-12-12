// La página pública de Digital Whisper (F3 · 11-dic-2026) y su sección en la portada de Creative Whisper.
// La página es un AVANCE: dice qué consigue el cliente (su negocio responde, publica y escucha) y cómo se entra (por referencia,
// con clientes exclusivos; si no te refirieron, pides una demo y el equipo la acepta o la rechaza en la Oficina), y no cuenta cómo funciona por dentro. Lleva el movimiento de la portada de CW (escenas atadas al scroll,
// en los dos sentidos), respeta «reducir movimiento», no salta al cargar y el formulario sigue dejando el mismo pedido de siempre
// (aquí no se envía nada de verdad: el servidor está simulado).
// En la portada, la sección de Digital Whisper pasa la página a blanco al llegar y la devuelve a negro al terminar.
import { test, expect } from '@playwright/test';
import { loc } from './paginas.mjs';
import { sinCookies, AXE } from './util.mjs';

// Lo que un avance NO dice: pantallas y procesos internos, tecnología, proveedores, la prueba, los planes ni las mascotas del panel.
const POR_DENTRO = /\b(panel|tablero|dashboard|sentimiento|sentiment|inteligencia artificial|artificial intelligence|IA|AI|modelos?|models?|algoritmo|algorithm|Studio|Mercado|Competencia|bandeja|inbox|prueba grat\w+|free trial|planes|plans|créditos|credits|Tiko|Ruby|Pía|Teo|Ari|Meta Ads|API|chatbot|bot)\b/i;
const PROVEEDORES = /Claude|Anthropic|Supabase|Telnyx|ElevenLabs|Higgsfield|OpenAI|ChatGPT|Gemini|prompt/i;
const NEGRO = 'rgb(10, 9, 8)', BLANCO = 'rgb(255, 255, 255)';

// Lleva la página a una altura (con el scroll suave de la computadora o el normal del celular) y espera a que la escena la alcance.
const irA = async (page, y, espera = 1500) => {
  await page.evaluate((y) => { if (window.cwLenis) window.cwLenis.scrollTo(y, { immediate: true, force: true }); else window.scrollTo(0, y); }, Math.round(y));
  await page.waitForTimeout(espera);
};
// La caja que ocupa una escena fijada (con su espacio de scroll) o, sin animación, la sección misma.
const cajaDe = (page, sel) => page.evaluate((sel) => { const s = document.querySelector(sel), c = s.parentElement.classList.contains('pin-spacer') ? s.parentElement : s, r = c.getBoundingClientRect(); return { top: r.top + scrollY, alto: r.height, fijada: c !== s }; }, sel);

// (Matías, 11-dic 14:58) El círculo del asistente va abajo a la derecha: esa esquina queda libre. Devuelve lo que la pisa (un cuadro de
// 88 × 88): el ícono grande de Digital Whisper, o un botón, enlace o campo de la página. No cuenta el asistente ni los botones flotantes.
const enLaEsquina = (page) => page.evaluate(() => {
  const z = { l: innerWidth - 88, t: innerHeight - 88, r: innerWidth, b: innerHeight }, flota = (e) => e.closest('.ae-b, .ae-p, #cw-asistente, .fab, .cw-ck, .cw-arr-volver, .sx-chip');
  return [...document.querySelectorAll('.disc, .dw-disc, main a, main button, main input, main select, .cue')].filter((e) => !flota(e) && getComputedStyle(e).visibility !== 'hidden' && +getComputedStyle(e).opacity > 0.05).filter((e) => {
    const r = e.getBoundingClientRect(); if (!r.width) return false;
    if (e.matches('.disc, .dw-disc')) { const cx = r.left + r.width / 2, cy = r.top + r.height / 2, rad = e.offsetWidth / 2 * 1.19 * (window.gsap ? +window.gsap.getProperty(e, 'scale') || 1 : 1); return Math.hypot(Math.max(z.l - cx, 0, cx - z.r), Math.max(z.t - cy, 0, cy - z.b)) < rad; }
    return r.right > z.l && r.bottom > z.t && r.left < z.r && r.top < z.b;
  }).map((e) => e.className || e.tagName);
});

for (const [ruta, idioma] of [['/susurro-digital/', 'es'], ['/digital-whisper/', 'en']]) {
  test.describe(`Digital Whisper · ${ruta}`, () => {
    test.use({ locale: loc(idioma) });

    test('es un avance: qué consigue el cliente y cómo se entra, sin contar cómo funciona', async ({ page }) => {
      await page.goto(ruta, { waitUntil: 'load' });
      const t = await page.evaluate(() => { for (const d of document.querySelectorAll('details')) d.open = true; return document.querySelector('main').textContent.replace(/\s+/g, ' ') + ' ' + document.querySelector('footer').textContent.replace(/\s+/g, ' '); });
      expect(t).not.toMatch(/(US)?\$\s?\d|\d+\s?(USD|dólares|dollars)/i);
      expect(t).not.toMatch(/Susurro digital|Escucha digital/i);
      expect(t).not.toMatch(PROVEEDORES);
      expect(t.match(POR_DENTRO), 'la página no cuenta cómo funciona por dentro').toBeNull();
      // las dos ideas de la página: por referencia y con clientes exclusivos
      expect(t).toMatch(idioma === 'es' ? /por referencia/i : /by referral/i);
      expect(t).toMatch(idioma === 'es' ? /clientes exclusivos/i : /exclusive clients/i);
      // qué consigue: responde, publica y escucha
      await expect(page.locator('h1')).toHaveText(idioma === 'es' ? /responde.*publica.*escucha/i : /answers.*posts.*listens/i);
      // lo que leen los buscadores y las IAs tampoco lo cuenta (el bloque de la organización es el de todo el sitio y no se mira aquí)
      const cabeza = await page.evaluate(() => { const g = JSON.parse(document.querySelector('script[type="application/ld+json"]').textContent)['@graph'].filter((x) => !String(x['@id']).endsWith('#organization')); return document.querySelector('meta[name=description]').content + ' ' + document.querySelector('meta[property="og:description"]').content + ' ' + JSON.stringify(g); });
      expect(cabeza.match(POR_DENTRO), 'la descripción para buscadores no cuenta cómo funciona').toBeNull();
      expect(cabeza).not.toMatch(PROVEEDORES);
      expect(cabeza).toMatch(idioma === 'es' ? /referencia/ : /referral/);
      // sin capturas del producto: las únicas imágenes son el ícono de Digital Whisper
      const imgs = await page.evaluate(() => [...document.querySelectorAll('img')].map((i) => i.getAttribute('src')));
      for (const s of imgs) expect(s, 'solo el ícono').toMatch(/assets\/pwa\//);
      // se entra por recomendación o pidiendo una demo (Matías, 11-dic 19:00): nada de «pide una conversación» ni de precios en el pie
      expect(t).toMatch(idioma === 'es' ? /Si no te refirieron, pide una demo/i : /If nobody referred you, request a demo/i);
      expect(t).not.toMatch(/conversaci[oó]n|conversation/i);
      expect(await page.locator('a[href*="precios"], a[href*="pricing"]').count(), 'la página no enlaza a Precios').toBe(0);
      // el llamado es pedir una demo (no un registro abierto), y la privacidad está a la vista en el formulario
      await expect(page.locator('main a[href="#demo"]').first()).toHaveText(idioma === 'es' ? 'Pedir una demo' : 'Request a demo');
      await expect(page.locator('#rEnviar')).toHaveText(idioma === 'es' ? 'Pedir una demo' : 'Request a demo');
      await expect(page.locator('#solicitud a[href*="privacidad"], #solicitud a[href*="privacy"]')).toHaveCount(1);
      expect(await page.title()).toContain('Digital Whisper');
    });

    test('la escena va atada al scroll: avanza al bajar y retrocede al subir', async ({ page }) => {
      await page.goto(ruta, { waitUntil: 'load' }); await sinCookies(page); await page.waitForTimeout(2600);
      await expect(page.locator('html')).not.toHaveClass(/static/);
      const c = await cajaDe(page, '.hero'), vh = page.viewportSize().height;
      expect(c.fijada, 'la portada queda fijada mientras dura la escena').toBe(true);
      const estado = () => page.evaluate(() => ({
        copia: getComputedStyle(document.querySelector('.hero-copy')).visibility,
        franjas: [...document.querySelectorAll('.stage .strp')].map((s) => Math.round(parseFloat(getComputedStyle(s).getPropertyValue('--a')))),
        palabras: [...document.querySelectorAll('.st-text .w')].map((w) => +getComputedStyle(w).opacity),
        giro: Math.round(window.gsap.getProperty('.disc', 'rotation')),
        arriba: document.querySelector('.stage').getBoundingClientRect().top,
      }));
      let e = await estado();
      expect(e.copia).toBe('visible'); expect(e.franjas.every((a) => a > 100), 'al inicio ninguna franja ha entrado').toBe(true); expect(e.giro).toBe(0);
      expect(await enLaEsquina(page), 'la esquina de abajo a la derecha queda libre para el asistente').toEqual([]);
      await expect(page.locator('h1')).toBeInViewport();
      // a media escena: la primera franja («Responde») ya cubre la pantalla, la portada se fue y la página sigue fijada
      await irA(page, c.top + (c.alto - vh) * 0.24);
      e = await estado();
      expect(e.copia).toBe('hidden'); expect(e.franjas[0]).toBeLessThan(0); expect(e.franjas[3]).toBeGreaterThan(100); expect(e.giro).not.toBe(0);
      expect(Math.abs(e.arriba), 'fijada').toBeLessThan(2);
      await expect(page.locator('.strp .p-title').first()).toBeInViewport();
      expect(await enLaEsquina(page), 'esquina libre a media escena').toEqual([]);
      // al final: las cuatro franjas entraron y «cómo se entra» está pintado
      await irA(page, c.top + (c.alto - vh) * 0.99);
      e = await estado();
      expect(e.franjas.every((a) => a < 0)).toBe(true); expect(Math.min(...e.palabras)).toBeGreaterThan(0.95);
      await expect(page.locator('#entrada a[href="#demo"]')).toBeInViewport();
      expect(await enLaEsquina(page), 'esquina libre al final de la escena').toEqual([]);
      // y de vuelta arriba: todo como al principio
      await irA(page, 0, 1900);
      e = await estado();
      expect(e.copia).toBe('visible'); expect(e.franjas.every((a) => a > 100), 'al subir, las franjas se retiran').toBe(true); expect(e.giro).toBe(0);
      expect(Math.max(...e.palabras)).toBeLessThan(0.3);
      // nada se sale por los lados
      expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(1);
    });

    test('«Cómo se entra» y «Pedir una demo» llevan a su lugar', async ({ page }) => {
      await page.goto(ruta, { waitUntil: 'load' }); await sinCookies(page); await page.waitForTimeout(2600);
      await page.locator('.hero-copy a[href="#entrada"]').click(); await page.waitForTimeout(2600);
      await expect(page.locator('.st-text')).toBeInViewport();
      expect(await page.evaluate(() => Math.min(...[...document.querySelectorAll('.st-text .w')].map((w) => +getComputedStyle(w).opacity)))).toBeGreaterThan(0.95);
      await page.locator('#entrada a[href="#demo"]').click(); await page.waitForTimeout(2600);
      await expect(page.locator('#demo h2')).toBeInViewport();
      await expect(page.locator('#solicitud')).toBeVisible();
    });

    test('con «reducir movimiento» todo queda a la vista y en orden, sin escenas fijadas', async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto(ruta, { waitUntil: 'load' }); await sinCookies(page); await page.waitForTimeout(1200);
      await expect(page.locator('html')).toHaveClass(/static/);
      expect(await page.locator('.pin-spacer').count()).toBe(0);
      await expect(page.locator('.intro')).toHaveCount(0);
      for (const sel of ['h1', '.strp:nth-of-type(2) .p-title', '.strp:nth-of-type(3) .p-title', '.strp:nth-of-type(4) .p-title', '.st-text', '#demo h2', '#rEnviar']) {
        const el = page.locator(sel).first(); await el.scrollIntoViewIfNeeded(); await expect(el, sel).toBeVisible();
        expect(await el.evaluate((x) => { let o = 1; for (let n = x; n && n !== document.documentElement; n = n.parentElement) o *= +getComputedStyle(n).opacity; return o; }), sel + ' sin transparencia').toBeGreaterThan(0.99);
      }
      // los títulos van uno debajo del otro, en orden
      const ys = await page.evaluate(() => ['h1', ...[...document.querySelectorAll('.strp')].map((_, i) => `.strp:nth-of-type(${i + 2}) .p-copy`), '#demo h2'].map((s) => document.querySelector(s).getBoundingClientRect().top + scrollY));
      expect([...ys].sort((a, b) => a - b)).toEqual(ys);
      expect(await page.evaluate(() => Math.min(...[...document.querySelectorAll('.st-text .w')].map((w) => +getComputedStyle(w).opacity)))).toBe(1);
      expect(await page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running').length), 'nada se mueve').toBe(0);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(1);
    });

    test('no salta al cargar: cuando se abre el telón, cada cosa ya está en su lugar', async ({ page }) => {
      await page.goto(ruta, { waitUntil: 'load' });
      await expect(page.locator('.intro')).toHaveCount(0, { timeout: 8000 });   // las franjas de entrada ya subieron
      // el lugar de cada elemento en la página (sin contar el movimiento de entrada, que no mueve a los vecinos)
      const lugares = () => page.evaluate(() => ['.brand', 'header .pill-l.entrar', 'h1', '.hero .ctas', '.hero .ctas a', '.disc'].map((s) => { const e = document.querySelector(s); let x = 0, y = 0; for (let n = e; n; n = n.offsetParent) { x += n.offsetLeft; y += n.offsetTop; } return [s, Math.round(x), Math.round(y), e.offsetWidth, e.offsetHeight].join(' '); }));
      const antes = await lugares();
      await page.waitForTimeout(2500);
      expect(await lugares(), 'nada cambia de lugar ni de tamaño después de abrir').toEqual(antes);
      // y el título se ve completo dentro de la pantalla
      await expect(page.locator('h1')).toBeInViewport({ ratio: 1 });
    });

    test('el formulario avisa lo que falta y no envía nada incompleto', async ({ page }) => {
      const envios = []; page.on('request', (q) => { if (q.method() === 'POST' && /cuenta-cliente/.test(q.url()) && /"registro"/.test(q.postData() || '')) envios.push(q.url()); });
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto(ruta, { waitUntil: 'load' }); await sinCookies(page);
      const err = page.locator('#rError'), enviar = page.locator('#rEnviar');
      await enviar.click(); await expect(err).toBeVisible();
      await page.fill('#rNombre', 'Prueba'); await page.fill('#rNegocio', 'Prueba'); await enviar.click(); await expect(err).toContainText('WhatsApp');
      await page.fill('#rWhatsapp', '+12025550142'); await page.fill('#rCorreo', 'no-es-correo'); await enviar.click(); await expect(err).toContainText(idioma === 'es' ? 'correo' : 'email');
      await page.fill('#rCorreo', 'prueba@example.com'); await enviar.click(); await expect(err).toContainText(idioma === 'es' ? 'privacidad' : 'privacy');
      expect(envios, 'no se envía un pedido incompleto').toEqual([]);
      for (const id of ['rNombre', 'rNegocio', 'rWhatsapp', 'rCorreo', 'rVertical']) expect(await page.locator('#' + id).evaluate((e) => !!(e.labels && e.labels.length)), id + ' con rótulo').toBe(true);
    });

    test('el pedido completo sale como siempre (servidor simulado) y la página lo confirma', async ({ page }) => {
      const cuerpos = [];
      await page.route('**/functions/v1/cuenta-cliente', async (r) => { const b = r.request().postDataJSON(); cuerpos.push(b); await r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(b.accion === 'registro' ? { ok: true, modo: 'solicitud' } : { texto: 'ok' }) }); });
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto(ruta, { waitUntil: 'load' }); await sinCookies(page);
      await page.fill('#rNombre', 'Persona de ejemplo'); await page.fill('#rNegocio', 'Negocio de ejemplo'); await page.fill('#rWhatsapp', '+12025550142'); await page.fill('#rCorreo', 'prueba@example.com');
      await page.locator('#rAcepta').check(); await page.locator('#rEnviar').click();
      await expect(page.locator('#rListo')).toBeVisible();
      await expect(page.locator('#rListo')).toContainText(idioma === 'es' ? 'te escribe por WhatsApp o por correo' : 'write to you on WhatsApp or by email');
      const p = cuerpos.find((b) => b.accion === 'registro');
      expect(p, 'se envió el pedido').toBeTruthy();
      expect(p).toMatchObject({ accion: 'registro', solicitud: true, nombre: 'Persona de ejemplo', negocio: 'Negocio de ejemplo', correo: 'prueba@example.com', vertical: 'otro', idioma, acepta: true });
      await expect(page.locator('#rEnviar')).toBeHidden();
    });
  });
}

// ---------- La sección de Digital Whisper en la portada de Creative Whisper ----------
for (const [ruta, idioma, destino] of [['/es/', 'es', '/susurro-digital/'], ['/', 'en', '/digital-whisper/']]) {
  test.describe(`Portada ${ruta} · sección de Digital Whisper`, () => {
    test.use({ locale: loc(idioma) });
    const fondo = (page) => page.evaluate(() => ({ pagina: getComputedStyle(document.body).backgroundColor, claro: document.documentElement.classList.contains('dw-claro'),
      // el círculo blanco (y el negro que lo tapa al final) cubren la pantalla entera cuando llegan hasta sus cuatro esquinas
      ...Object.fromEntries([['blanco', '.dw-wash'], ['negro', '.dw-night']].map(([k, s]) => { const r = document.querySelector(s).getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2; return [k, r.width / 2 >= Math.max(...[[0, 0], [innerWidth, 0], [0, innerHeight], [innerWidth, innerHeight]].map(([x, y]) => Math.hypot(x - cx, y - cy)))]; })) }));

    test('la página pasa a blanco al llegar y vuelve a negro al terminar, al bajar y al subir', async ({ page }) => {
      await page.addInitScript((l) => { try { localStorage.setItem('cw-lang', l); } catch (e) {} }, idioma);
      await page.goto(ruta + '?noauto', { waitUntil: 'load' }); await sinCookies(page); await page.waitForTimeout(2600);
      const c = await cajaDe(page, '.case'), vh = page.viewportSize().height, en = (k) => c.top + (c.alto - vh) * k;
      expect(c.fijada).toBe(true);
      // antes de llegar: negro
      await irA(page, c.top - vh * 0.6);
      let f = await fondo(page); expect(f.pagina).toBe(NEGRO); expect(f.claro).toBe(false);
      // dentro de la escena: blanco, con el texto y el botón a la vista
      await irA(page, en(0.6));
      f = await fondo(page); expect(f.pagina).toBe(BLANCO); expect(f.blanco, 'el blanco cubre toda la pantalla').toBe(true); expect(f.negro).toBe(false); expect(f.claro).toBe(true);
      const boton = page.locator('.case-copy a.btn');
      await expect(boton).toBeVisible(); await expect(boton).toBeInViewport();
      expect(await enLaEsquina(page), 'la esquina de abajo a la derecha queda libre para el asistente').toEqual([]);
      expect(new URL(await boton.getAttribute('href'), page.url()).pathname).toBe(destino);
      await expect(page.locator('.case-copy h2')).toHaveText(/Digital\s*Whisper/i);
      // el texto, la barra de arriba y los botones se leen sobre blanco
      await page.addScriptTag({ content: AXE });
      const v = await page.evaluate(async () => (await window.axe.run({ include: [['.case-copy'], ['header.top']] }, { runOnly: ['color-contrast'] })).violations.flatMap((x) => x.nodes.map((n) => n.html.slice(0, 120))));
      expect(v, 'contraste sobre blanco\n' + v.join('\n')).toEqual([]);
      // al terminar la escena: negro otra vez, y sigue la portada
      await irA(page, en(0.995));
      f = await fondo(page); expect(f.pagina).toBe(NEGRO); expect(f.negro, 'el negro vuelve a cubrir toda la pantalla antes de soltar la escena').toBe(true); expect(f.claro).toBe(false);
      await irA(page, c.top + c.alto + 4);
      f = await fondo(page); expect(f.pagina).toBe(NEGRO); expect(f.claro).toBe(false);
      // y hacia arriba: blanco de nuevo al volver a entrar, negro al salir por arriba
      await irA(page, en(0.5));
      f = await fondo(page); expect(f.pagina).toBe(BLANCO); expect(f.blanco).toBe(true); expect(f.negro).toBe(false); expect(f.claro).toBe(true);
      await irA(page, c.top - vh * 0.6);
      f = await fondo(page); expect(f.pagina).toBe(NEGRO); expect(f.claro).toBe(false);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(1);
    });

    test('es un avance con un botón hacia su página: no muestra cómo funciona por dentro', async ({ page }) => {
      await page.addInitScript((l) => { try { localStorage.setItem('cw-lang', l); } catch (e) {} }, idioma);
      await page.goto(ruta + '?noauto', { waitUntil: 'load' });
      const t = await page.locator('.case').evaluate((s) => s.textContent.replace(/\s+/g, ' '));
      expect(t.match(POR_DENTRO), 'la sección no cuenta cómo funciona').toBeNull();
      expect(t).not.toMatch(/WhatsApp|Instagram/i);
      expect(t).toMatch(idioma === 'es' ? /por referencia y con clientes exclusivos/i : /by referral, with exclusive clients/i);
      expect(await page.locator('.case img').count(), 'sin capturas del producto').toBe(0);
      expect(await page.locator('.case a[href*="precios"], .case a[href*="pricing"]').count(), 'la escena no enlaza a Precios').toBe(0);
    });

    test('con «reducir movimiento» el cambio a blanco es directo, sin animación', async ({ page }) => {
      await page.addInitScript((l) => { try { localStorage.setItem('cw-lang', l); } catch (e) {} }, idioma);
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto(ruta, { waitUntil: 'load' }); await sinCookies(page); await page.waitForTimeout(1200);
      await expect(page.locator('html')).toHaveClass(/static/);
      const c = await cajaDe(page, '.case'); expect(c.fijada).toBe(false);
      expect(await page.locator('.case-stage').evaluate((e) => getComputedStyle(e).backgroundColor)).toBe(BLANCO);
      await expect(page.locator('html')).not.toHaveClass(/dw-claro/);
      await irA(page, c.top + 40, 500);
      await expect(page.locator('html')).toHaveClass(/dw-claro/);   // la barra de arriba cambia de una vez
      expect(await page.locator('header.top').evaluate((e) => getComputedStyle(e).transitionDuration.split(',').every((d) => parseFloat(d) === 0)), 'sin transición').toBe(true);
      for (const sel of ['.case-copy h2', '.dw-line', '.dw-note', '.case-copy a.btn']) { await expect(page.locator(sel)).toBeVisible(); expect(await page.locator(sel).evaluate((x) => +getComputedStyle(x).opacity)).toBe(1); }
      await page.addScriptTag({ content: AXE });
      const v = await page.evaluate(async () => (await window.axe.run({ include: [['.case-copy'], ['header.top']] }, { runOnly: ['color-contrast'] })).violations.flatMap((x) => x.nodes.map((n) => n.html.slice(0, 120))));
      expect(v, 'contraste sobre blanco\n' + v.join('\n')).toEqual([]);
      await irA(page, c.top + c.alto + 200, 500);
      await expect(page.locator('html')).not.toHaveClass(/dw-claro/);
    });
  });
}

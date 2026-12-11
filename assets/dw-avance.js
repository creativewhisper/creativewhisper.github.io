/* Página pública de Digital Whisper (F3 · 11-dic-2026): el movimiento.
   Mismo lenguaje que la portada de Creative Whisper: GSAP + ScrollTrigger (+ Lenis con mouse), escenas fijadas y atadas al
   scroll (avanzan al bajar y retroceden al subir) y la paleta en franjas inclinadas 11°.
   Con «reducir movimiento», o si las librerías no cargan, la página queda en modo estático (clase .static): todo visible y en orden.
   Aquí no hay textos ni datos: el formulario y el asistente van en la propia página. */
(() => {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = matchMedia('(pointer: fine)').matches;
  const hasGsap = !!(window.gsap && window.ScrollTrigger);
  const cssVar = name => getComputedStyle(root).getPropertyValue(name).trim();
  const top = $('.top'), stage = $('.stage');
  if (!stage) return;

  // «Cómo se entra»: las palabras sueltas, y las palabras clave con su color (el HTML trae el texto limpio)
  const st = $('.js-words');
  if (st) {
    const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
    let html = '';
    st.childNodes.forEach(n => {
      if (n.nodeType === 3) n.textContent.split(/(\s+)/).forEach(p => { if (p) html += /^\s+$/.test(p) ? ' ' : `<span class="w">${esc(p)}</span>`; });
      else if (n.dataset && n.dataset.c) html += `<span class="w key" style="--c:var(--${n.dataset.c});--t:var(--${n.dataset.fg})" data-fg="--${n.dataset.fg}">${esc(n.textContent)}</span>`;
    });
    st.innerHTML = html.trim();
  }

  /* ---------- modo estático ---------- */
  if (reduce || !hasGsap) {
    root.classList.add('static');
    const intro = $('.intro'); if (intro) intro.remove();
    return;
  }

  /* =====================================================
     Animación
     ===================================================== */
  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ ignoreMobileResize: true });
  let lenis = null;
  if (window.Lenis && finePointer) {
    lenis = new Lenis({ lerp: .09, smoothWheel: true });
    window.cwLenis = lenis;
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(t => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }
  const ir = (y, suave = true) => { if (lenis) lenis.scrollTo(y, suave ? { duration: 1.4 } : { immediate: true, force: true }); else window.scrollTo({ top: y, behavior: suave ? 'smooth' : 'instant' }); };

  const vw = () => innerWidth, vh = () => innerHeight;
  const SLANT = 11 * Math.PI / 180;
  let s = 12;
  const geometry = () => { s = Math.tan(SLANT) * vh() / vw() * 100; root.style.setProperty('--s', s.toFixed(3)); };
  geometry();

  /* ---------- intro: las franjas suben y abren la página; las tres palabras se descubren ---------- */
  const disc = $('.disc'), sl = $$('.dw-sl', disc), claves = $$('.hero h1 .k');
  gsap.timeline({ delay: .15 })
    .to('.intro i', { yPercent: -112, duration: 1, ease: 'power3.inOut', stagger: .07 })
    .add(() => { const i = $('.intro'); if (i) i.remove(); })
    .from('.hero-copy .in > *', { y: 46, opacity: 0, duration: .9, ease: 'power3.out', stagger: .08 }, .55)
    .fromTo(claves, { '--p': 0 }, { '--p': 1, duration: .55, ease: 'power3.out', stagger: .16 }, .95)
    .from(disc, { scale: .5, opacity: 0, duration: 1.1, ease: 'power3.out' }, .6)
    .from($('svg', disc), { rotation: -150, duration: 1.4, ease: 'power3.out' }, .6)
    .from('.cue', { opacity: 0, duration: .6 }, 1.6);

  /* ---------- ESCENA 1: portada → responde → publica → escucha → cómo se entra ---------- */
  const strips = $$('.stage .strp'), nS = strips.length;
  const full = { '--a': () => -s - 1, '--w': () => 100 + s + 2 };
  const fuera = { '--a': 104, '--w': 0 };
  const dentro = strips.map(el => $$('.p-copy > *', el));
  const pin = strips.map(el => $('.p-in', el));
  // cada porción del ícono mira hacia su bisectriz; el disco gira para que la del color de cada resultado apunte al texto (arriba a la izquierda)
  const PORCION = [0, 1, 3];                         // naranja, rojo, verde azulado
  const BIS = [[.5878, -.809], [1, 0], [.5878, .809], [-.809, .5878], [-.809, -.5878]];
  const GIRO = [-81, -135, -279, -360];              // rotación del disco en cada franja
  const T0 = i => 0.3 + i * 1.6;                     // cuándo empieza a entrar cada franja
  const tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: { id: 'dw-escena', trigger: '.hero', start: 'top top', end: () => '+=' + vh() * 6.6, pin: true, scrub: .9, invalidateOnRefresh: true }
  });
  tl.fromTo('.hero-copy', { y: 0, autoAlpha: 1 }, { y: -90, autoAlpha: 0, duration: .5 }, 0)
    .fromTo('.cue', { autoAlpha: 1 }, { autoAlpha: 0, duration: .2 }, 0)
    .fromTo(disc, { '--ring': 1 }, { '--ring': 0, duration: .3 }, T0(0) + .3);
  strips.forEach((el, i) => {
    const t0 = T0(i);
    tl.fromTo(el, fuera, { ...full, duration: 1, ease: 'power2.inOut', immediateRender: false }, t0)
      .fromTo(disc, { rotation: i ? GIRO[i - 1] : 0 }, { rotation: GIRO[i], duration: 1.15, ease: 'power2.inOut', immediateRender: false }, t0 - .1)
      .fromTo(dentro[i], { y: 70, opacity: 0 }, { y: 0, opacity: 1, duration: .45, stagger: .06, ease: 'power2.out' }, t0 + .55)
      .fromTo(pin[i], { '--num': 0 }, { '--num': .2, duration: .6 }, t0 + .5);
    if (i > 0) tl.fromTo(dentro[i - 1], { x: 0, opacity: 1 }, { x: -80, opacity: .4, duration: .9, stagger: .02, immediateRender: false }, t0);
    if (i < PORCION.length) {
      const p = sl[PORCION[i]], v = BIS[PORCION[i]];
      tl.fromTo(p, { x: 0, y: 0 }, { x: v[0] * 44, y: v[1] * 44, duration: .35, ease: 'back.out(2)' }, t0 + .75)                                         // la porción de ese color se asoma
        .fromTo(p, { x: v[0] * 44, y: v[1] * 44 }, { x: 0, y: 0, duration: .35, ease: 'power2.inOut', immediateRender: false }, t0 + 1.55);   // y vuelve cuando llega la siguiente
    }
  });
  // la última franja es blanca: vuelve el aro del ícono y se pinta el texto de «cómo se entra»
  const tF = T0(nS - 1);
  tl.fromTo(disc, { '--ring': 0 }, { '--ring': 1, duration: .3, immediateRender: false }, tF + .8);
  $$('.st-text .w').forEach((w, i) => {
    const t = tF + .75 + i * .1;
    tl.to(w, { opacity: 1, duration: .12 }, t);
    if (w.classList.contains('key')) tl.to(w, { '--p': 1, duration: .3, ease: 'power3.out' }, t + .04).to(w, { color: cssVar(w.dataset.fg), duration: .08 }, t + .1);
  });
  tl.to({}, { duration: .6 });
  tl.addLabel('entrada', tF + 1);

  // «Cómo se entra» lleva al final de la escena fijada (allí está ese texto); «#conversar» y el resto, a su sección
  const escena = () => ScrollTrigger.getById('dw-escena');
  $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
    const id = a.getAttribute('href'); if (id.length < 2) return;
    const t = document.querySelector(id); if (!t) return;
    e.preventDefault();
    if (t.closest('.stage')) { const st = escena(); ir(st.start + (st.end - st.start) * .985); }
    else ir(Math.round(t.getBoundingClientRect().top + scrollY - (top ? top.offsetHeight : 0) + 1));
    try { history.replaceState(null, '', id); } catch (x) { /* sin historial */ }
  }));

  /* ---------- ESCENA 2: de blanco a negro, las barras suben como niveles ---------- */
  gsap.fromTo('.bars i', { scaleY: .05 }, { scaleY: 1, ease: 'power2.out', stagger: { each: .09, from: 'random' },
    scrollTrigger: { trigger: '.bars', start: 'top bottom', end: 'bottom 62%', scrub: .6 } });
  gsap.fromTo('.talk .grid > :first-child > *', { y: 40, opacity: 0 }, { y: 0, opacity: 1, stagger: .08, ease: 'none',
    scrollTrigger: { trigger: '.talk', start: 'top 88%', end: 'top 38%', scrub: .5 } });
  gsap.fromTo('.talk .card', { y: 70, opacity: 0 }, { y: 0, opacity: 1, ease: 'none',
    scrollTrigger: { trigger: '.talk', start: 'top 80%', end: 'top 30%', scrub: .5 } });

  /* ---------- barra de avance ---------- */
  const bar = $('.progress');
  gsap.ticker.add(() => { const H = root.scrollHeight - vh(); bar.style.transform = `scaleX(${H > 0 ? Math.min(1, scrollY / H) : 0})`; });

  /* ---------- botones magnéticos (solo con mouse) ---------- */
  if (finePointer) $$('.mag').forEach(el => {
    const mx = gsap.quickTo(el, 'x', { duration: .4, ease: 'power3' }), my = gsap.quickTo(el, 'y', { duration: .4, ease: 'power3' });
    el.addEventListener('pointermove', e => { const r = el.getBoundingClientRect(); mx((e.clientX - r.left - r.width / 2) * .3); my((e.clientY - r.top - r.height / 2) * .4); });
    el.addEventListener('pointerleave', () => { mx(0); my(0); });
  });

  /* ---------- medidas ---------- */
  ScrollTrigger.addEventListener('refreshInit', geometry);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => ScrollTrigger.refresh());
  addEventListener('load', () => ScrollTrigger.refresh());
  // si la dirección ya trae un ancla (un enlace de otra página), se respeta al terminar de medir
  if (location.hash.length > 1) addEventListener('load', () => setTimeout(() => {
    const t = document.getElementById(decodeURIComponent(location.hash.slice(1))); if (!t) return;
    if (t.closest('.stage')) { const e = escena(); ir(e.start + (e.end - e.start) * .985, false); } else ir(Math.round(t.getBoundingClientRect().top + scrollY - top.offsetHeight + 1), false);
  }, 60));
})();

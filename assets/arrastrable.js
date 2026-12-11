/* CWArrastrable · el botón del asistente se puede mover (B1 · 10-dic-2026, pedido de Matías 00:11).
   - Un toque abre el chat, como siempre. Con presión larga (400 ms) el botón se levanta y se arrastra; al soltarlo se pega al
     borde más cercano (izquierda o derecha), nunca queda fuera de la pantalla ni encima de la barra de abajo.
   - La posición se recuerda en este dispositivo (localStorage, por página y por tamaño: celular o compu).
   - Si nadie lo movió, va abajo a la DERECHA (11-dic, Matías 14:58), encima de la barra de abajo (si la hay).
   - Mientras se baja la página no tapa botones: si al quedar quieto cae encima de un botón, un enlace o un campo, se corre
     un poco hacia arriba o hacia abajo por su borde (sin guardar ese corrimiento).
   - «Volver a su lugar»: aparece unos segundos al soltarlo en otro lugar, y también se ofrece dentro del chat (devolver()).
   - Con «reducir movimiento», sin animaciones.
   Uso:  CWArrastrable.hacer(boton, { clave: "studio", barra: () => elemento | null, ladoCompu: "der" | "izq" })  */
"use strict";
window.CWArrastrable = (() => {
  const MARGEN = 12, LARGO = 400, TOLERA = 10;
  const css = document.createElement("style");
  css.textContent = ".cw-arr{touch-action:none;-webkit-touch-callout:none;-webkit-user-select:none;user-select:none}"
    + ".cw-arr.cw-arr-puesto{right:auto!important;bottom:auto!important}"
    + ".cw-arr.cw-arr-anima{transition:left .22s cubic-bezier(.2,.7,.2,1),top .22s cubic-bezier(.2,.7,.2,1),transform .2s}"
    + ".cw-arr.cw-arr-alzado{transform:scale(1.12)!important;box-shadow:0 0 0 1.5px #0A0908,0 22px 40px -12px rgba(10,9,8,.7)!important;cursor:grabbing;transition:transform .15s}"
    + ".cw-arr-volver{position:fixed;z-index:72;min-height:44px;padding:0 14px;border-radius:999px;border:1.5px solid #0A0908;background:#fff;color:#0A0908;font:600 14px/1 'Hanken Grotesk',system-ui,sans-serif;cursor:pointer;box-shadow:0 10px 24px -12px rgba(10,9,8,.5)}"
    + ".cw-arr-volver:focus-visible{outline:3px solid #F5A300;outline-offset:2px}"
    + "@media (prefers-reduced-motion:reduce){.cw-arr.cw-arr-anima,.cw-arr.cw-arr-alzado{transition:none}.cw-arr.cw-arr-alzado{transform:none!important}}";
  document.head.appendChild(css);
  const movil = () => matchMedia("(max-width:719px)").matches;
  const reducir = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const EN = () => !!(window.CWIdioma && CWIdioma.idioma === "en");
  const lista = [];

  function hacer(b, o = {}) {
    if (!b || b.dataset.cwArr) return null;
    b.dataset.cwArr = "1"; b.classList.add("cw-arr");
    // (11-dic) «cw-boton2»: la posición por defecto pasó a la derecha; lo que se guardó antes (con la izquierda) ya no se lee.
    const clave = () => `cw-boton2:${o.clave || "pagina"}:${movil() ? "cel" : "pc"}`;
    const leer = () => { try { const v = JSON.parse(localStorage.getItem(clave()) || "null"); return v && (v.lado === "izq" || v.lado === "der") && v.y >= 0 && v.y <= 1 ? v : null; } catch (e) { return null; } };
    const guardar = (v) => { try { if (v) localStorage.setItem(clave(), JSON.stringify(v)); else localStorage.removeItem(clave()); } catch (e) { /* sin almacenamiento: vale esta visita */ } };
    let fijo = null;   // la posición elegida { lado, y } (y = 0 arriba … 1 abajo, del espacio libre)
    const abajo = () => { const n = o.barra && o.barra(); if (!n) return 0; const r = n.getBoundingClientRect(); return r.height && getComputedStyle(n).display !== "none" ? Math.max(0, innerHeight - r.top) : 0; };
    const arriba = () => { const n = o.techo && o.techo(); if (!n) return MARGEN; const r = n.getBoundingClientRect(); return Math.max(MARGEN, r.bottom + 8); };
    const limites = () => { const w = b.offsetWidth || 56, h = b.offsetHeight || 56; const top0 = arriba(), top1 = innerHeight - abajo() - h - MARGEN; return { w, h, top0, top1: Math.max(top0, top1) }; };
    const defecto = () => (movil() ? { lado: "der", y: 1 } : null);   // en la compu, donde lo pone su CSS (abajo a la derecha)
    function poner(v, animar, corrido = 0) {
      if (!v) { b.classList.remove("cw-arr-puesto"); b.style.left = b.style.top = ""; return; }
      const L = limites(), left = v.lado === "izq" ? MARGEN : innerWidth - L.w - MARGEN;
      const top = Math.min(L.top1, Math.max(L.top0, L.top0 + v.y * (L.top1 - L.top0) + corrido));
      b.classList.toggle("cw-arr-anima", !!animar && !reducir());
      b.classList.add("cw-arr-puesto"); b.style.left = `${Math.round(left)}px`; b.style.top = `${Math.round(top)}px`;
    }
    const aplicar = (animar) => { fijo = leer(); poner(fijo || defecto(), animar); esquivar(); };

    // ---------- no tapar botones: si al quedar quieto cae encima de algo que se toca, se corre por su borde ----------
    const tocable = "h1, h2, h3, button, a[href], input:not([type=hidden]), select, textarea, label, summary, [role=button], [role=tab], [tabindex]:not([tabindex='-1'])";
    const fijoArriba = (e) => { for (let f = e; f && f !== document.body; f = f.parentElement) if (getComputedStyle(f).position === "fixed") return f; return null; };
    // Lo que no se debe tapar, en la franja vertical donde está el botón (una sola lectura por vez).
    function obstaculos(left, w) {
      const out = [];
      for (const e of document.querySelectorAll(tocable)) {
        if (e === b || b.contains(e) || e.classList.contains("cw-arr-volver")) continue;
        const r = e.getBoundingClientRect(); if (!r.width || !r.height || r.bottom < 0 || r.top > innerHeight) continue;
        if (Math.min(left + w, r.right) - Math.max(left, r.left) <= 2) continue;
        const f = fijoArriba(e); if (f && f !== true) { const q = f.getBoundingClientRect(); if (q.width >= innerWidth * 0.9 && q.height < 140) continue; }   // una barra fija (de lado a lado y baja) no cuenta; una tarjeta o capa fija, sí
        out.push([r.top, r.bottom]);
      }
      return out;
    }
    const tapa = () => { const a = b.getBoundingClientRect(); return a.width > 0 && obstaculos(a.left, a.width).some(([t, bt]) => Math.min(a.bottom, bt) - Math.max(a.top, t) > 2); };
    let esqT = 0, ultimo = 0;
    function esquivar() {
      if (b.hidden || b.classList.contains("cw-arr-alzado") || !b.offsetWidth) return;
      const v = fijo || defecto();
      const L = limites(), cur = b.getBoundingClientRect();
      const base = v || { lado: cur.left < innerWidth / 2 ? "izq" : "der", y: 1 };
      const left = base.lado === "izq" ? MARGEN : innerWidth - L.w - MARGEN;
      const deseado = Math.min(L.top1, Math.max(L.top0, L.top0 + base.y * (L.top1 - L.top0)));
      // El lugar libre más cercano por un borde (o null): primero el propio; si toda la columna está llena, el otro borde.
      const buscar = (x) => {
        const obs = obstaculos(x, L.w), libre = (t) => t >= L.top0 - 0.5 && t <= L.top1 + 0.5 && !obs.some(([a, z]) => Math.min(t + L.h, z) - Math.max(t, a) > 2);
        if (libre(deseado)) return deseado;
        const cand = [L.top0, L.top1]; for (const [a, z] of obs) cand.push(a - L.h - 6, z + 6);
        cand.sort((p, q) => Math.abs(p - deseado) - Math.abs(q - deseado));
        return cand.find(libre) ?? null;
      };
      const x0 = v ? left : cur.left;
      if (!v) { const o0 = obstaculos(x0, L.w); if (!o0.some(([a, z]) => Math.min(cur.bottom, z) - Math.max(cur.top, a) > 2)) return; }   // en la compu sin mover y sin tapar
      let t = buscar(x0), lado = base.lado;
      if (t == null) { const otro = base.lado === "izq" ? "der" : "izq", xo = otro === "izq" ? MARGEN : innerWidth - L.w - MARGEN, to = buscar(xo); if (to != null) { t = to; lado = otro; } }
      poner({ ...base, lado }, false, (t ?? deseado) - deseado);
    }
    const alMover = () => { cancelAnimationFrame(esqT); esqT = requestAnimationFrame(esquivar); };
    const alCambiar = () => { const n = Date.now(); if (n - ultimo < 150) return alMover(); ultimo = n; alMover(); };
    addEventListener("scroll", alMover, { passive: true }); addEventListener("resize", () => aplicar(false));
    new MutationObserver(alCambiar).observe(document.body, { childList: true, subtree: true });

    // ---------- presión larga y arrastre ----------
    // El dedo va con eventos táctiles (así el arrastre nunca se vuelve un desplazamiento de la página); el ratón y el lápiz, con
    // eventos de puntero. Las dos vías llaman a empezar(), mover() y soltar().
    let t = 0, x0 = 0, y0 = 0, dx = 0, dy = 0, arrastrando = false, recienSoltado = false;
    function empezar(x, y) {
      x0 = x; y0 = y; arrastrando = false;
      const r = b.getBoundingClientRect(); dx = x - r.left; dy = y - r.top;
      clearTimeout(t); t = setTimeout(() => { arrastrando = true; try { navigator.vibrate?.(12); } catch (e) { /* sin vibración */ }
        const q = b.getBoundingClientRect(); b.classList.remove("cw-arr-anima"); b.classList.add("cw-arr-alzado", "cw-arr-puesto"); b.style.left = `${q.left}px`; b.style.top = `${q.top}px`; }, LARGO);
    }
    function mover(x, y) {
      if (!arrastrando) { if (Math.abs(x - x0) + Math.abs(y - y0) > TOLERA) clearTimeout(t); return false; }
      const L = limites();
      b.style.left = `${Math.min(innerWidth - L.w - 4, Math.max(4, x - dx))}px`;
      b.style.top = `${Math.min(L.top1, Math.max(L.top0, y - dy))}px`;
      return true;
    }
    function soltar() {
      clearTimeout(t); if (!arrastrando) return; arrastrando = false; recienSoltado = true; setTimeout(() => (recienSoltado = false), 400);
      b.classList.remove("cw-arr-alzado");
      const L = limites(), r = b.getBoundingClientRect(), lado = r.left + r.width / 2 < innerWidth / 2 ? "izq" : "der";
      fijo = { lado, y: L.top1 > L.top0 ? Math.min(1, Math.max(0, (r.top - L.top0) / (L.top1 - L.top0))) : 1 };
      guardar(fijo); poner(fijo, true); setTimeout(esquivar, reducir() ? 0 : 260);
      ofrecerVolver();
    }
    b.addEventListener("touchstart", (e) => { if (e.touches.length === 1) empezar(e.touches[0].clientX, e.touches[0].clientY); }, { passive: true });
    b.addEventListener("touchmove", (e) => { if (mover(e.touches[0].clientX, e.touches[0].clientY)) e.preventDefault(); }, { passive: false });
    b.addEventListener("touchend", (e) => { if (arrastrando) e.preventDefault(); soltar(); });
    b.addEventListener("touchcancel", soltar);
    let pid = null;
    b.addEventListener("pointerdown", (e) => { if (e.pointerType === "touch" || e.button > 0) return; pid = e.pointerId; empezar(e.clientX, e.clientY); });
    addEventListener("pointermove", (e) => { if (e.pointerType === "touch" || e.pointerId !== pid) return; if (mover(e.clientX, e.clientY)) e.preventDefault(); });
    addEventListener("pointerup", (e) => { if (e.pointerType === "touch" || e.pointerId !== pid) return; pid = null; soltar(); });
    b.addEventListener("click", (e) => { if (recienSoltado) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
    b.addEventListener("contextmenu", (e) => e.preventDefault());

    // ---------- volver a su lugar ----------
    let pill = null, pillT = 0;
    function ofrecerVolver() {
      if (!pill) { pill = document.createElement("button"); pill.type = "button"; pill.className = "cw-arr-volver"; pill.onclick = () => { devolver(); b.focus(); }; document.body.appendChild(pill); }
      pill.textContent = EN() ? "Put it back" : "Volver a su lugar"; pill.hidden = false;
      const r = b.getBoundingClientRect(), w = 170;
      pill.style.top = `${Math.max(MARGEN, r.top - 54)}px`; pill.style.left = `${Math.min(innerWidth - w - MARGEN, Math.max(MARGEN, r.left + r.width / 2 - w / 2))}px`;
      clearTimeout(pillT); pillT = setTimeout(() => { if (pill && document.activeElement !== pill) pill.hidden = true; }, 6000);
    }
    function devolver() { guardar(null); fijo = null; poner(defecto(), true); if (pill) pill.hidden = true; setTimeout(esquivar, reducir() ? 0 : 260); }
    const yo = { devolver, movido: () => !!leer(), aplicar };
    lista.push(yo);
    aplicar(false);
    return yo;
  }
  return { hacer, devolver: () => lista.forEach((x) => x.devolver()), movido: () => lista.some((x) => x.movido()) };
})();

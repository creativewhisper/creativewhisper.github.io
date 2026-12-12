/* CWArrastrable · el botón del asistente se puede mover (B1 · 10-dic-2026, pedido de Matías 00:11).
   - Un toque abre el chat, como siempre. Con presión larga (400 ms) el botón se levanta y se arrastra; al soltarlo se pega al
     borde más cercano (izquierda o derecha), nunca queda fuera de la pantalla ni encima de la barra de abajo.
   - La posición se recuerda en este dispositivo (localStorage, por página y por tamaño: celular o compu).
   - Si nadie lo movió, va abajo a la DERECHA (11-dic, Matías 14:58), donde lo pone el CSS de la página (encima de la barra de
     abajo, si la hay).
   - (B2 · 11-dic, Matías 21:33: «el asistente se mueve raro mientras navego») QUIETO: el botón queda anclado con CSS a la esquina
     de abajo (right/bottom), y lo que eligió la persona es solo un lado (izquierda o derecha) y una distancia hacia arriba
     (margin-bottom, en px). Nada lo recalcula al bajar la página, al cambiar de pestaña o de sección, al cargar contenido ni
     cuando la barra del navegador del celular aparece o se esconde. Solo cambia de lugar cuando la persona lo arrastra.
     Antes (B1) se corría solo para no tapar botones, títulos o campos cada vez que algo pasaba debajo (en cada scroll y en cada
     cambio de la página): eso era lo que «se movía raro».
   - Si una capa lo tapa (una hoja o ventana abierta, la tarjeta de la novedad, la pantalla del acuerdo) se oculta sin moverse,
     y al cerrarse esa capa vuelve a aparecer en su lugar exacto.
   - «Volver a su lugar»: aparece unos segundos al soltarlo en otro lugar, y también se ofrece dentro del chat (devolver()).
   - Con «reducir movimiento», sin animaciones.
   Uso:  CWArrastrable.hacer(boton, { clave: "studio", barra: () => elemento | null, techo: () => elemento | null, capas: "selector" })
         barra y techo solo limitan hasta dónde se puede arrastrar; capas agrega selectores de capas que lo tapan.  */
"use strict";
window.CWArrastrable = (() => {
  const MARGEN = 12, LARGO = 400, TOLERA = 10;
  const CAPAS = "dialog[open], .nv, #cwAcuerdo";
  const css = document.createElement("style");
  css.textContent = ".cw-arr{touch-action:none;-webkit-touch-callout:none;-webkit-user-select:none;user-select:none}"
    + ".cw-arr.cw-arr-izq:not(.cw-arr-puesto){left:max(12px,env(safe-area-inset-left,0px))!important;right:auto!important}"
    + "@media (max-width:719px){.cw-arr:not(.cw-arr-izq):not(.cw-arr-puesto){right:max(12px,env(safe-area-inset-right,0px))!important}}"
    + ".cw-arr.cw-arr-puesto{right:auto!important;bottom:auto!important;margin:0!important}"
    + ".cw-arr.cw-arr-alzado{transform:scale(1.12)!important;box-shadow:0 0 0 1.5px #0A0908,0 22px 40px -12px rgba(10,9,8,.7)!important;cursor:grabbing;transition:transform .15s}"
    + ".cw-arr.cw-arr-tapado{opacity:0!important;visibility:hidden!important;pointer-events:none!important;transition:opacity .15s,visibility 0s linear .15s}"
    + ".cw-arr-volver{position:fixed;z-index:72;min-height:44px;padding:0 14px;border-radius:999px;border:1.5px solid #0A0908;background:#fff;color:#0A0908;font:600 14px/1 'Hanken Grotesk',system-ui,sans-serif;cursor:pointer;box-shadow:0 10px 24px -12px rgba(10,9,8,.5)}"
    + ".cw-arr-volver:focus-visible{outline:3px solid #F5A300;outline-offset:2px}"
    + "@media (prefers-reduced-motion:reduce){.cw-arr.cw-arr-alzado,.cw-arr.cw-arr-tapado{transition:none}.cw-arr.cw-arr-alzado{transform:none!important}}";
  document.head.appendChild(css);
  const movil = () => matchMedia("(max-width:719px)").matches;
  const reducir = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const EN = () => !!(window.CWIdioma && CWIdioma.idioma === "en");
  const lista = [];

  function hacer(b, o = {}) {
    if (!b || b.dataset.cwArr) return null;
    b.dataset.cwArr = "1"; b.classList.add("cw-arr");
    // (11-dic) «cw-boton2»: la posición por defecto pasó a la derecha; lo que se guardó antes (con la izquierda) ya no se lee.
    // (B2) Se guarda { lado, dy }: dy = px por encima de su lugar de siempre. Lo guardado con B1 ({ lado, y } de 0 a 1) se convierte una vez.
    const clave = () => `cw-boton2:${o.clave || "pagina"}:${movil() ? "cel" : "pc"}`;
    const leer = () => { try { const v = JSON.parse(localStorage.getItem(clave()) || "null"); if (!v || (v.lado !== "izq" && v.lado !== "der")) return null;
      if (typeof v.dy === "number" && isFinite(v.dy) && Math.abs(v.dy) < 4000) return { lado: v.lado, dy: v.dy };
      return typeof v.y === "number" && v.y >= 0 && v.y <= 1 ? { lado: v.lado, y: v.y } : null; } catch (e) { return null; } };
    const guardar = (v) => { try { if (v) localStorage.setItem(clave(), JSON.stringify({ lado: v.lado, dy: v.dy })); else localStorage.removeItem(clave()); } catch (e) { /* sin almacenamiento: vale esta visita */ } };
    let fijo = null;   // lo que eligió la persona { lado, dy } o null (su lugar de siempre)
    const abajo = () => { const n = o.barra && o.barra(); if (!n) return 0; const r = n.getBoundingClientRect(); return r.height && getComputedStyle(n).display !== "none" ? Math.max(0, innerHeight - r.top) : 0; };
    const arriba = () => { const n = o.techo && o.techo(); if (!n) return MARGEN; const r = n.getBoundingClientRect(); return Math.max(MARGEN, r.bottom + 8); };
    const limites = () => { const w = b.offsetWidth || 56, h = b.offsetHeight || 56; const top0 = arriba(), top1 = innerHeight - abajo() - h - MARGEN; return { w, h, top0, top1: Math.max(top0, top1) }; };
    // Lo pone en su lugar: un lado (clase) y una distancia hacia arriba (margin-bottom). Con topNuevo (al soltarlo) calcula esa
    // distancia desde donde quedó. Devuelve la distancia aplicada. No mira nada de la página salvo los límites (barra y techo).
    function poner(v, animar, topNuevo) {
      const antes = animar && !reducir() && b.offsetWidth ? b.getBoundingClientRect() : null;
      b.classList.remove("cw-arr-puesto"); b.style.left = b.style.top = "";
      b.classList.toggle("cw-arr-izq", !!v && v.lado === "izq");
      b.style.marginBottom = "";
      let dy = v && typeof v.dy === "number" ? v.dy : 0;
      if (b.offsetWidth && (dy || topNuevo != null || (v && v.y != null))) {
        const r = b.getBoundingClientRect(), L = limites();
        const quiere = topNuevo != null ? topNuevo : v && v.y != null ? L.top0 + v.y * (L.top1 - L.top0) : r.top - dy;
        dy = Math.round(r.top - Math.min(L.top1, Math.max(L.top0, quiere)));
      }
      if (dy) b.style.marginBottom = `${dy}px`;
      if (antes) {   // se desliza desde donde lo soltaron hasta su lugar (FLIP); con «reducir movimiento», salta sin animación
        const d = b.getBoundingClientRect(), x = antes.left - d.left, y = antes.top - d.top;
        if (Math.abs(x) + Math.abs(y) > 1 && b.animate) try { b.animate([{ translate: `${x}px ${y}px` }, { translate: "0px 0px" }], { duration: 220, easing: "cubic-bezier(.2,.7,.2,1)" }); } catch (e) { /* sin animación */ }
      }
      return dy;
    }
    function aplicar() {
      if (arrastrando) return;
      fijo = leer(); const dy = poner(fijo, false);
      if (fijo && fijo.y != null) { fijo = { lado: fijo.lado, dy }; guardar(fijo); }   // lo guardado con B1 pasa al formato nuevo
    }

    // ---------- una capa encima: se oculta (sin moverse) y vuelve a aparecer en el mismo lugar ----------
    const capas = CAPAS + (o.capas ? `, ${o.capas}` : "");
    function revisar() {
      let tapado = false;
      if (!b.hidden && b.offsetWidth && !b.classList.contains("cw-arr-puesto")) {
        const a = b.getBoundingClientRect();
        for (const c of document.querySelectorAll(capas)) {
          if (c === b || c.contains(b) || c === pill) continue;
          const r = c.getBoundingClientRect(); if (!r.width || !r.height) continue;
          if (Math.min(a.right, r.right) - Math.max(a.left, r.left) > 2 && Math.min(a.bottom, r.bottom) - Math.max(a.top, r.top) > 2) { tapado = true; break; }
        }
      }
      if (b.classList.contains("cw-arr-tapado") !== tapado) b.classList.toggle("cw-arr-tapado", tapado);
    }
    let revT = 0;
    const revisarPronto = () => { cancelAnimationFrame(revT); revT = requestAnimationFrame(revisar); };
    new MutationObserver(revisarPronto).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["open", "hidden", "class"] });
    // Solo un cambio de tamaño de la ventana vuelve a medir (para que no se salga de la pantalla); la distancia elegida no cambia.
    addEventListener("resize", () => { aplicar(); revisarPronto(); });

    // ---------- presión larga y arrastre ----------
    // El dedo va con eventos táctiles (así el arrastre nunca se vuelve un desplazamiento de la página); el ratón y el lápiz, con
    // eventos de puntero. Las dos vías llaman a empezar(), mover() y soltar().
    let t = 0, x0 = 0, y0 = 0, dx = 0, dy = 0, arrastrando = false, recienSoltado = false;
    function empezar(x, y) {
      x0 = x; y0 = y; arrastrando = false;
      const r = b.getBoundingClientRect(); dx = x - r.left; dy = y - r.top;
      clearTimeout(t); t = setTimeout(() => { arrastrando = true; try { navigator.vibrate?.(12); } catch (e) { /* sin vibración */ }
        const q = b.getBoundingClientRect(); b.classList.remove("cw-arr-tapado"); b.classList.add("cw-arr-alzado", "cw-arr-puesto"); b.style.left = `${q.left}px`; b.style.top = `${q.top}px`; }, LARGO);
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
      const r = b.getBoundingClientRect(), lado = r.left + r.width / 2 < innerWidth / 2 ? "izq" : "der";
      fijo = { lado, dy: 0 }; fijo.dy = poner(fijo, true, r.top);
      if (lado === "der" && Math.abs(fijo.dy) <= 4) { devolver(); return; }   // lo dejó donde estaba: sigue en su lugar de siempre
      guardar(fijo); ofrecerVolver();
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
    function devolver() { guardar(null); fijo = null; poner(null, true); if (pill) pill.hidden = true; }
    const yo = { devolver, movido: () => !!leer(), aplicar };
    lista.push(yo);
    aplicar(); revisar();
    return yo;
  }
  return { hacer, devolver: () => lista.forEach((x) => x.devolver()), movido: () => lista.some((x) => x.movido()) };
})();

/* TemaMarca · el color y el logo de cada marca (B1 · 9-dic-2026, pedido de Matías para la reunión de Álvarez Barba).
   Va con Marcas (assets/marcas.js) en Studio y en el panel de escucha. Solo se enciende si el servidor lo manda
   (panel-cliente → «marcas» → tema.activo, que sale de empresas.config.ui.tema_marca) y la cuenta tiene dos marcas o más.
   Sin eso no hace nada: las demás cuentas se ven igual que antes.
   - Al elegir una marca, la franja, el fondo de la cabecera y los acentos pasan a sus colores con un degradado de 700 ms
     (propiedades CSS registradas, tema-marca.css). Con «reducir movimiento», cambian sin animación. «Todas» = colores de CW.
   - El color va de acento y de fondo claro. El texto sobre el acento es el de la paleta (sobre_acento), pero se comprueba
     aquí: si no llega a 4,5 a 1 se usa el negro o el blanco que más contraste. --marca-ac-o es el acento oscurecido hasta
     4,5 a 1 sobre blanco, para texto e íconos.
   - Cambiar de marca: el chip de la cabecera (un toque), los avatares del menú lateral, Ctrl/⌘ + K («Cambiar de marca»,
     con buscador) y Alt + 0…9 (Ctrl + número lo usa el navegador para las pestañas). En el celular, además, el avatar de la
     barra de abajo: un toque abre «Tu marca» y un toque largo (450 ms) abre el selector.
   - El logo de cada marca (si lo hay) reemplaza la letra en el selector, los avatares, el chip y la cabecera. Lo manda el
     servidor ya firmado; si la imagen no carga, vuelve la letra.
   Variables para otros módulos (siempre con respaldo, p. ej. var(--marca-ac, var(--naranja))): --marca-ac, --marca-actx,
   --marca-ac-o y --marca-fondo. Los nombres de las marcas son datos de la cuenta: todo pasa por esc(). */
"use strict";
window.TemaMarca = (() => {
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const EN = () => !!(window.CWIdioma && window.CWIdioma.idioma === "en");
  const t = (es, en) => (EN() ? en : es);   // los textos son neutros (ni tú ni usted)
  const MAC = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent || "");
  // Los colores de Creative Whisper para «Todas» (y para una marca sin colores guardados).
  const CW = { paleta: ["#F5A300", "#E32636", "#FFD7BD", "#3EA398", "#CDBFA6"], acento: "#F5A300", sobre_acento: "#0A0908", fondo: "#FBF3E4", avatar: "#0A0908", sobre_avatar: "#FFFFFF" };
  let T = null, O = {}, sel = null, toastT = 0;
  const raiz = document.documentElement;
  const activo = () => !!(T && T.activo && window.Marcas && Marcas.varias());
  const lista = () => (window.Marcas ? Marcas.lista() : []);
  const actual = () => (window.Marcas ? Marcas.valor() : "");

  // ---------- color ----------
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const lum = (h) => { const c = rgb(h).map((v) => v / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const hex = (c) => "#" + c.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("").toUpperCase();
  const mezcla = (a, b, p) => { const x = rgb(a), y = rgb(b); return hex(x.map((v, i) => v + (y[i] - v) * p)); };
  const sobre = (fondo, pedido) => (pedido && ratio(fondo, pedido) >= 4.5 ? pedido : ratio(fondo, "#FFFFFF") >= ratio(fondo, "#0A0908") ? "#FFFFFF" : "#0A0908");
  // El acento oscurecido hasta 4,5 a 1 sobre blanco (y sobre el papel), para texto, enlaces e íconos.
  const legible = (c) => { let x = c; for (let i = 0; i < 20 && Math.min(ratio(x, "#FFFFFF"), ratio(x, "#FAF8F4")) < 4.5; i++) x = mezcla(x, "#000000", 0.08); return x; };

  const datos = (m) => {
    if (!m) return { marca: "", nombre: t("Todas", "All"), inicial: O.inicialTodas || "·", colores: CW, logo: null, todas: true };
    const d = (T?.marcas || []).find((x) => x.marca === m) || {};
    return { marca: m, nombre: m, inicial: d.inicial || m.slice(0, 1).toUpperCase(), colores: d.colores || CW, logo: d.logo || null };
  };
  // (9-dic, 23:00, Matías) «Todas» es un círculo con el color principal de cada marca de la cuenta (degradado cónico, como el
  // ícono del asistente). El principal es el acento de la marca; si se parece demasiado a uno ya usado, va su color de avatar.
  const distancia = (a, b) => { const x = rgb(a), y = rgb(b); return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]); };
  function coloresTodas() {
    const usados = [];
    for (const m of lista()) { const c = datos(m).colores, op = [c.principal, c.acento, c.avatar, ...(c.paleta || [])].filter((x) => /^#[0-9a-f]{6}$/i.test(x || ""));
      usados.push(op.find((x) => usados.every((u) => distancia(u, x) >= 40)) || op[0] || CW.acento); }
    return usados;
  }
  const conicaTodas = () => { const cs = coloresTodas(), n = cs.length || 1; return `conic-gradient(from 0deg,${cs.map((c, i) => `${c} ${((i * 100) / n).toFixed(2)}% ${(((i + 1) * 100) / n).toFixed(2)}%`).join(",")})`; };
  // El avatar: el logo (si hay) o la letra, con el color de la marca; «Todas», el círculo de las marcas.
  function avatar(m, clase = "") {
    const d = datos(m), c = d.colores, tx = sobre(c.avatar, c.sobre_avatar);
    if (d.todas && lista().length >= 2) return `<span class="tm-av tm-todas ${clase}" style="--todas:${conicaTodas()}" aria-hidden="true" data-letra="${esc(d.inicial)}"></span>`;
    const img = d.logo?.url ? `<img src="${esc(d.logo.url)}" alt="" decoding="async" class="${d.logo.ajuste === "cubrir" ? "cubrir" : "contener"}">` : "";
    return `<span class="tm-av ${clase}${img ? " con-logo" : ""}" style="--av:${c.avatar};--avtx:${tx}" aria-hidden="true" data-letra="${esc(d.inicial)}">${img || esc(d.inicial)}</span>`;
  }
  // Si un logo no carga (p. ej. un enlace firmado vencido), vuelve la letra.
  document.addEventListener("error", (e) => { const i = e.target; if (i && i.tagName === "IMG" && i.parentElement?.classList.contains("tm-av")) { const a = i.parentElement; a.classList.remove("con-logo"); a.textContent = a.dataset.letra || "·"; } }, true);

  const atajo = (i) => (i <= 9 ? `Alt ${i}` : "");
  const atajoK = () => (MAC ? "⌘ K" : "Ctrl K");

  // ---------- piezas de la página ----------
  const chipHtml = () => { if (!activo()) return ""; const d = datos(actual());
    return `<button type="button" class="tm-chip" data-tm-abrir aria-haspopup="dialog" title="${esc(t(`Cambiar de marca · ${atajoK()}`, `Switch brand · ${atajoK()}`))}"><span class="tm-chip-l">${esc(t("Marca", "Brand"))}</span>${avatar(d.marca, "chico")}<b>${esc(d.nombre)}</b><svg class="tm-flecha" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button>`; };
  const ladoInner = () => { const v = actual(), ms = ["", ...lista()];
    return `<div class="tm-lado-t"><span>${esc(t("Marca", "Brand"))}</span><button type="button" class="tm-kbd" data-tm-abrir title="${esc(t("Cambiar de marca", "Switch brand"))}">${atajoK()}</button></div>
      <div class="tm-avs" role="group" aria-label="${esc(t("Elegir la marca", "Choose the brand"))}">${ms.map((m, i) => `<button type="button" class="tm-avb${m === v ? " on" : ""}" data-tm-elegir="${esc(m)}" aria-pressed="${m === v}" aria-label="${esc(datos(m).nombre)}" title="${esc(datos(m).nombre)}${atajo(i) ? " · " + atajo(i) : ""}">${avatar(m)}</button>`).join("")}</div>`; };
  const ladoHtml = () => (activo() ? `<div class="tm-lado" data-tm-lado>${ladoInner()}</div>` : "");
  const navInner = () => { const d = datos(actual()); return `<em>${avatar(d.marca, "nav")}</em><span class="tm-nav-n">${esc(d.nombre)}</span>`; };
  const navHtml = (href) => (activo() ? `<a href="${esc(href || "#")}" class="tm-nav" data-tm-nav data-tm-largo aria-label="${esc(t(`Marca: ${datos(actual()).nombre}. Toque largo: cambiar de marca`, `Brand: ${datos(actual()).nombre}. Long press: switch brand`))}">${navInner()}</a>` : "");

  // ---------- pintar ----------
  function pintar() {
    if (!activo()) { raiz.classList.remove("tm-on"); document.querySelectorAll("[data-tm-chip]").forEach((h) => { h.hidden = true; h.innerHTML = ""; }); return; }
    // La primera vez los colores se ponen sin animación (al abrir la página no tiene que «pasar» de CW a la marca recordada).
    if (!raiz.classList.contains("tm-on")) { raiz.classList.add("tm-quieto"); requestAnimationFrame(() => requestAnimationFrame(() => raiz.classList.remove("tm-quieto"))); }
    raiz.classList.add("tm-on");
    const m = actual(), c = datos(m).colores, s = raiz.style;
    c.paleta.forEach((x, i) => s.setProperty(`--tm-c${i + 1}`, x));
    for (let i = c.paleta.length; i < 5; i++) s.setProperty(`--tm-c${i + 1}`, c.paleta[c.paleta.length - 1]);
    s.setProperty("--tm-ac", c.acento); s.setProperty("--tm-actx", sobre(c.acento, c.sobre_acento)); s.setProperty("--tm-ac-o", legible(c.acento));
    s.setProperty("--tm-fondo", c.fondo); s.setProperty("--tm-av", c.avatar); s.setProperty("--tm-avtx", sobre(c.avatar, c.sobre_avatar));
    // La cabecera oscura del panel de escucha: en «Todas», la de la cuenta (como antes); con una marca, su color oscurecido.
    // Se oscurece hasta que el blanco llegue a 7 a 1 y los acentos de la cuenta (p. ej. «En vivo») a 4,5 a 1.
    const top = (x) => { for (let i = 0; i < 30 && (ratio(x, "#FFFFFF") < 7 || (O.contraTop || []).some((k) => /^#[0-9a-f]{6}$/i.test(k) && ratio(x, k) < 4.5)); i++) x = mezcla(x, "#000000", 0.06); return x; };
    s.setProperty("--tm-top", m ? top(c.avatar) : (O.topTodas || CW.avatar));
    raiz.dataset.tmMarca = m || "todas";
    const meta = document.querySelector('meta[name="theme-color"]'); if (meta) { if (!meta.dataset.tmAntes) meta.dataset.tmAntes = meta.content; meta.content = m ? c.avatar : meta.dataset.tmAntes; }
    document.querySelectorAll("[data-tm-chip]").forEach((h) => { h.hidden = false; const x = chipHtml(); if (h.innerHTML !== x) h.innerHTML = x; });
    document.querySelectorAll("[data-tm-lado]").forEach((h) => { const x = ladoInner(); if (h.innerHTML !== x) h.innerHTML = x; });
    document.querySelectorAll("[data-tm-nav]").forEach((h) => { const x = navInner(); if (h.innerHTML !== x) h.innerHTML = x; h.setAttribute("aria-label", t(`Marca: ${datos(m).nombre}. Toque largo: cambiar de marca`, `Brand: ${datos(m).nombre}. Long press: switch brand`)); });
    (O.tiras || []).forEach((h) => h && h.classList.add("tm-sin-tira"));
    if (sel?.open) pintarLista();
  }

  // ---------- el selector («Cambiar de marca») ----------
  function pintarLista() {
    const v = actual(), q = (sel.querySelector(".tm-q").value || "").trim().toLowerCase();
    const ms = ["", ...lista()];
    sel.querySelector(".tm-l").innerHTML = ms.map((m, i) => { const d = datos(m), info = O.info ? O.info(m) : m ? "" : t("Todas las marcas juntas", "All brands together");
      return `<button type="button" role="option" aria-selected="${m === v}" class="tm-op${m === v ? " on" : ""}" data-tm-elegir="${esc(m)}" ${q && !d.nombre.toLowerCase().includes(q) ? "hidden" : ""}>${avatar(m)}<span class="tm-op-t"><b>${esc(d.nombre)}</b>${info ? `<small>${esc(info)}</small>` : ""}</span><span class="tm-sw" aria-hidden="true">${d.colores.paleta.map((x) => `<i style="background:${x}"></i>`).join("")}</span>${atajo(i) ? `<kbd>${atajo(i)}</kbd>` : ""}</button>`; }).join("");
  }
  function abrir(modo) {
    if (!activo()) return;
    if (!sel) {
      sel = document.createElement("dialog"); sel.className = "tm-sel"; sel.setAttribute("aria-label", t("Cambiar de marca", "Switch brand"));
      sel.innerHTML = `<div class="tm-sel-c"><div class="tm-sel-cab"><b>${esc(t("Cambiar de marca", "Switch brand"))}</b><span class="tm-sel-k">${atajoK()} · Alt 0–${Math.min(9, lista().length)}</span><button type="button" class="tm-x" data-tm-cerrar aria-label="${esc(t("Cerrar", "Close"))}">✕</button></div>
        <input class="tm-q" type="search" placeholder="${esc(t("Buscar una marca…", "Search a brand…"))}" aria-label="${esc(t("Buscar una marca", "Search a brand"))}" autocomplete="off">
        <div class="tm-l" role="listbox" aria-label="${esc(t("Marcas", "Brands"))}"></div>
        ${O.logos ? `<div class="tm-sel-pie"><a href="${esc(O.logos)}">${esc(t("Subir o cambiar el logo de una marca", "Upload or change a brand logo"))}</a></div>` : ""}</div>`;
      document.body.appendChild(sel);
      sel.addEventListener("click", (e) => { if (e.target === sel || e.target.closest("[data-tm-cerrar]")) sel.close(); });
      sel.querySelector(".tm-q").addEventListener("input", pintarLista);
      sel.addEventListener("keydown", (e) => {
        const bs = [...sel.querySelectorAll(".tm-op:not([hidden])")], i = bs.indexOf(document.activeElement);
        if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); const n = e.key === "ArrowDown" ? (i + 1) % bs.length : i <= 0 ? bs.length - 1 : i - 1; bs[n]?.focus(); }
        else if (e.key === "Enter" && e.target.classList.contains("tm-q")) { e.preventDefault(); bs[0]?.click(); }
      });
    }
    sel.querySelector(".tm-q").value = ""; pintarLista();
    sel.dataset.modo = modo || "";
    if (!sel.open) sel.showModal();
    if (modo === "k") sel.querySelector(".tm-q").focus(); else (sel.querySelector(".tm-op.on") || sel.querySelector(".tm-op"))?.focus();
  }
  const cerrar = () => { if (sel?.open) sel.close(); };
  function aviso(m) {
    let d = document.querySelector(".tm-toast"); if (!d) { d = document.createElement("div"); d.className = "tm-toast"; d.setAttribute("role", "status"); document.body.appendChild(d); }
    d.innerHTML = `${avatar(m, "chico")}<span>${esc(m ? m : t("Todas las marcas", "All brands"))}</span>`; d.classList.add("ve"); clearTimeout(toastT); toastT = setTimeout(() => d.classList.remove("ve"), 1400);
  }
  function elegir(m) { if (!activo()) return; const v = lista().includes(m) ? m : ""; cerrar(); if (v !== actual()) { Marcas.elegir(v); aviso(v); } }

  // ---------- eventos (una sola vez) ----------
  document.addEventListener("click", (e) => {
    if (!activo()) return;
    const b = e.target.closest("[data-tm-elegir]"); if (b) { e.preventDefault(); return elegir(b.dataset.tmElegir); }
    if (e.target.closest("[data-tm-abrir]")) { e.preventDefault(); return abrir(); }
  });
  const editable = (x) => !!x && (x.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(x.tagName));
  addEventListener("keydown", (e) => {
    if (!activo()) return;
    if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && (e.code === "KeyK" || e.key?.toLowerCase() === "k")) { e.preventDefault(); return sel?.open ? cerrar() : abrir("k"); }
    const n = /^Digit([0-9])$/.exec(e.code || "")?.[1];
    if (e.altKey && !e.ctrlKey && !e.metaKey && n != null && !editable(document.activeElement)) { const i = Number(n), ms = ["", ...lista()]; if (i < ms.length) { e.preventDefault(); elegir(ms[i]); } }
  });
  // Toque largo (450 ms) en el avatar de la barra de abajo: abre el selector (como el perfil de Instagram). El toque normal sigue su enlace.
  let largoT = 0, largo = false, x0 = 0, y0 = 0;
  document.addEventListener("pointerdown", (e) => { const a = e.target.closest("[data-tm-largo]"); if (!a || !activo()) return; largo = false; x0 = e.clientX; y0 = e.clientY;
    clearTimeout(largoT); largoT = setTimeout(() => { largo = true; try { navigator.vibrate?.(12); } catch (x) { /* sin vibración */ } abrir(); }, 450); });
  const soltar = () => clearTimeout(largoT);
  document.addEventListener("pointerup", soltar); document.addEventListener("pointercancel", soltar);
  document.addEventListener("pointermove", (e) => { if (Math.abs(e.clientX - x0) + Math.abs(e.clientY - y0) > 12) soltar(); });
  document.addEventListener("click", (e) => { if (largo && e.target.closest("[data-tm-largo]")) { e.preventDefault(); e.stopPropagation(); largo = false; } }, true);
  document.addEventListener("contextmenu", (e) => { if (e.target.closest("[data-tm-largo]") && activo()) e.preventDefault(); });

  // ---------- arranque ----------
  // tema: lo que manda el servidor; o: { inicialTodas, topTodas, info(marca), logos (enlace), tiras: [elementos a esconder] }
  function poner(tema, o = {}) {
    T = tema && tema.activo ? { activo: true, marcas: Array.isArray(tema.marcas) ? tema.marcas : [], todas: tema.todas || {} } : null;
    O = o || {};
    if (window.Marcas) Marcas.repintar(); else pintar();   // repinta también el filtro de Marcas (chip o menú)
    return activo();
  }
  // (CAL1 · 11-dic) El color con el que se reconoce una marca en el calendario: el mismo de su porción en el círculo «Todas».
  const colorDe = (m) => { const i = lista().indexOf(m); return i < 0 ? "" : coloresTodas()[i] || ""; };
  return { poner, pintar, activo, abrir, cerrar, elegir, chipHtml, ladoHtml, navHtml, avatar, colorDe, _ratio: ratio, _legible: legible };
})();

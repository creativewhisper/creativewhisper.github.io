/* Filtros desplegables (8-dic-2026 · N7, pedido de Matías: «que los filtros estén resumidos tipo Marcas, en un menú
   desplegable»). Cada filtro es una pastilla compacta que dice lo elegido («Marca: BMW ▾»). Por dentro es un <select> de verdad,
   que cubre toda la pastilla: se abre con un toque o con el teclado, el lector de pantalla lo lee y en el teléfono sale su
   selector. La pantalla sigue escuchando el «change» del <select> como antes. Lo usan Studio, Mi cuenta y el panel de escucha.
   Uso:  Filtro.html({ etiqueta: "Alcance", opciones: [["", "Todo"], ["ecuador", "Ecuador"]], valor: "", attrs: 'data-alcance' })
         Filtro.recordar(clave, valor?)   → lee (sin valor) o guarda (con valor) lo elegido en este navegador.
   Las etiquetas y opciones pueden traer datos de la cuenta (nombres de marcas): todo pasa por esc(). */
"use strict";
window.Filtro = (() => {
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const css = document.createElement("style");
  css.textContent = ".fsel{position:relative;display:inline-flex;align-items:center;gap:5px;flex:none;min-height:36px;max-width:100%;padding:0 28px 0 13px;border:1.5px solid var(--fs-borde,rgba(128,128,128,.38));border-radius:999px;background:var(--fs-fondo,transparent);color:var(--fs-texto,inherit);font:600 13px/1.1 'Hanken Grotesk',system-ui,sans-serif;white-space:nowrap;cursor:pointer;transition:border-color .15s,background .15s}"
    + ".fsel:hover{border-color:var(--fs-acento,currentColor)}.fsel.act{border-color:var(--fs-acento,currentColor);background:var(--fs-fondo-act,rgba(128,128,128,.1))}"
    + ".fsel-e{opacity:.72;font-weight:600}.fsel-v{font-weight:800;overflow:hidden;text-overflow:ellipsis;max-width:22ch}"
    + ".fsel::after{content:'';position:absolute;right:13px;top:50%;width:0;height:0;border-left:4px solid transparent;border-right:4px solid transparent;border-top:5px solid currentColor;transform:translateY(-35%);opacity:.7;pointer-events:none}"
    + ".fsel select{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer;font-size:16px;border:0;margin:0;appearance:none;-webkit-appearance:none}"
    + ".fsel select:disabled{cursor:default}.fsel:has(select:disabled){opacity:.55}"
    + ".fsel:focus-within{outline:2px solid var(--fs-foco,#F5A300);outline-offset:2px}"
    + ".fsel select option{color:#14120F;background:#fff}"
    + ".fsel-fila{display:flex;flex-wrap:wrap;align-items:center;gap:8px}"
    + "@media (max-width:760px){.fsel{min-height:44px}.fsel-v{max-width:14ch}}";
  document.head.appendChild(css);

  // La pastilla: «Etiqueta: valor ▾». La primera opción es la de «todo»: con otra elegida, la pastilla queda marcada.
  function html(o = {}) {
    const ops = (o.opciones || []).map((x) => (Array.isArray(x) ? x : [x, x]));
    if (!ops.length) return "";
    const sel = ops.find(([v]) => String(v) === String(o.valor ?? "")) || ops[0];
    const act = o.act != null ? !!o.act : String(sel[0]) !== String(ops[0][0]);
    return `<label class="fsel${act ? " act" : ""}${o.clase ? " " + esc(o.clase) : ""}"${o.titulo ? ` title="${esc(o.titulo)}"` : ""}><span class="fsel-e" aria-hidden="true">${esc(o.etiqueta)}:</span><span class="fsel-v" aria-hidden="true">${esc(sel[1])}</span>`
      + `<select ${o.attrs || ""} aria-label="${esc(o.etiqueta)}"${o.deshabilitado ? " disabled" : ""}>${ops.map(([v, t]) => `<option value="${esc(v)}"${String(v) === String(sel[0]) ? " selected" : ""}>${esc(t)}</option>`).join("")}</select></label>`;
  }
  // Al cambiar, la pastilla dice lo nuevo enseguida (antes de que la pantalla se vuelva a pintar).
  document.addEventListener("change", (e) => {
    const s = e.target; if (!s || !s.matches || !s.matches(".fsel select")) return;
    const l = s.closest(".fsel"), v = l && l.querySelector(".fsel-v");
    if (v) v.textContent = (s.selectedOptions[0] && s.selectedOptions[0].textContent) || "";
    if (l && !l.classList.contains("fsel-fijo")) l.classList.toggle("act", s.selectedIndex > 0);
  }, true);
  // Lo elegido se recuerda en este navegador (si se puede guardar; si no, se elige de nuevo).
  function recordar(clave, valor) {
    const k = "dw-filtro:" + clave;
    try { if (valor === undefined) return localStorage.getItem(k); if (valor === null || valor === "") localStorage.removeItem(k); else localStorage.setItem(k, String(valor)); } catch (e) { /* sin almacenamiento */ }
    return null;
  }
  return { html, recordar, esc };
})();

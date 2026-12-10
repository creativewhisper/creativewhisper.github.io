/* Marcas · el filtro de marca de Digital Whisper (Fase 6 · 4-dic-2026). El mismo en Studio y en el panel de escucha.
   Solo aparece en cuentas con dos marcas o más. La marca elegida se recuerda por persona (en este navegador) y vale en
   todas las pantallas: lo que eliges en Studio ya está elegido al abrir el panel.
   Uso:  Marcas.iniciar({ marcas: ["BMW", "MINI"], quien: "u:12" })   → devuelve la marca recordada ("" = todas)
         Marcas.montar(elemento)                                      → pinta «Marca: Todas · BMW · MINI»
         Marcas.alCambiar((marca) => …)                               → avisa cuando la persona elige otra
         Marcas.filtrar(lista)                                        → deja lo de la marca elegida (x.marca)
   Los nombres de las marcas son datos de la cuenta: todo pasa por esc(). */
"use strict";
window.Marcas = (() => {
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const EN = () => !!(window.CWIdioma && window.CWIdioma.idioma === "en");
  const t = (es, en) => (EN() ? en : window.Usted && Usted.activo ? Usted.de(es) : es);   // (8-dic · N15) de usted si la cuenta lo pide (assets/usted.js)
  let lista = [], quien = "", actual = "";
  const hosts = [], oyentes = [];
  const clave = () => "dw-marca:" + (quien || "yo");
  const leer = () => { try { return localStorage.getItem(clave()) || ""; } catch (e) { return ""; } };
  const guardar = () => { try { if (actual) localStorage.setItem(clave(), actual); else localStorage.removeItem(clave()); } catch (e) { /* sin almacenamiento: se elige de nuevo */ } };
  const varias = () => lista.length > 1;

  const css = document.createElement("style");
  css.textContent = ".mq-tira{display:flex;align-items:center;gap:8px;padding:8px 16px;overflow-x:auto;scrollbar-width:thin;font:600 13px/1 'Hanken Grotesk',system-ui,sans-serif;background:var(--mk-fondo,#14120F);color:var(--mk-texto,#ECE6DB);border-bottom:1px solid var(--mk-linea,rgba(236,230,219,.14))}"
    + ".mq-tira[hidden]{display:none}.mq-l{flex:none;font:600 11px/1 'IBM Plex Mono',ui-monospace,monospace;letter-spacing:.08em;text-transform:uppercase;opacity:.7}"
    + ".mq-f{display:flex;gap:6px;flex:none}.mq-f button{flex:none;min-height:34px;padding:0 14px;border-radius:999px;border:1px solid var(--mk-borde,rgba(236,230,219,.3));background:none;color:inherit;font:inherit;cursor:pointer;white-space:nowrap}"
    + ".mq-f button:hover{border-color:var(--mk-acento,#F5A300)}.mq-f button[aria-pressed=true]{background:var(--mk-acento,#F5A300);border-color:var(--mk-acento,#F5A300);color:var(--mk-sobre,#0A0908)}"
    + ".mq-f button:focus-visible,.mq-tira select:focus-visible{outline:2px solid var(--mk-acento,#F5A300);outline-offset:2px}"
    + ".mq-tira select,.mq-pieza select{min-height:34px;border-radius:10px;border:1px solid var(--mk-borde,rgba(128,128,128,.5));background:var(--mk-campo,transparent);color:inherit;font:inherit;padding:0 10px;max-width:60vw}"
    + ".mq-nota{flex:none;font-weight:500;opacity:.75;white-space:nowrap}"
    + ".mq-tag{display:inline-flex;align-items:center;height:20px;padding:0 8px;border-radius:6px;background:#1C1A17;color:#fff;font:600 11px/1 'Hanken Grotesk',system-ui,sans-serif;letter-spacing:.02em;white-space:nowrap;vertical-align:middle}"
    + ".mq-pieza{display:inline-flex;align-items:center;gap:8px;font:600 13px/1.2 'Hanken Grotesk',system-ui,sans-serif}.mq-pieza select{min-height:32px}"
    + ".mq-sin{margin:0 0 12px;padding:10px 14px;border-radius:12px;border:1px dashed rgba(128,128,128,.5);font-size:14px}.mq-sin button{border:0;background:none;color:inherit;font:inherit;font-weight:700;text-decoration:underline;cursor:pointer;padding:0 0 0 6px}";
  document.head.appendChild(css);

  function html(o = {}) {
    if (!varias()) return "";
    // (B1 · 9-dic) Con el color por marca encendido (assets/tema-marca.js), el filtro es el chip con el logo de la marca.
    if (window.TemaMarca && TemaMarca.activo()) return TemaMarca.chipHtml() + (o.nota ? `<span class="mq-nota">${esc(o.nota)}</span>` : "");
    // (8-dic · N7, pedido de Matías) Un menú desplegable compacto, «Marca: Todas ▾», igual que los demás filtros (filtros.js).
    if (window.Filtro) return Filtro.html({ etiqueta: t("Marca", "Brand"), opciones: [["", t("Todas", "All")], ...lista.map((m) => [m, m])], valor: actual, attrs: "data-mk-sel", clase: "mq-sel" }) + (o.nota ? `<span class="mq-nota">${esc(o.nota)}</span>` : "");
    const et = `<span class="mq-l" id="mkEt">${t("Marca", "Brand")}</span>`;
    // Con muchas marcas, una lista; con pocas, botones que se ven de un vistazo.
    if (lista.length > 6) return `${et}<select data-mk-sel aria-labelledby="mkEt"><option value="">${t("Todas las marcas", "All brands")}</option>${lista.map((m) => `<option value="${esc(m)}" ${m === actual ? "selected" : ""}>${esc(m)}</option>`).join("")}</select>${o.nota ? `<span class="mq-nota">${esc(o.nota)}</span>` : ""}`;
    return `${et}<div class="mq-f" role="group" aria-labelledby="mkEt"><button type="button" data-mk="" aria-pressed="${!actual}">${t("Todas", "All")}</button>${lista.map((m) => `<button type="button" data-mk="${esc(m)}" aria-pressed="${m === actual}">${esc(m)}</button>`).join("")}</div>${o.nota ? `<span class="mq-nota">${esc(o.nota)}</span>` : ""}`;
  }
  function pintar(h) { h.host.hidden = !varias(); h.host.classList.toggle("oculto", !varias()); const x = html(h.o); if (h.host.innerHTML !== x) h.host.innerHTML = x; }
  const pintarTodos = () => { hosts.forEach(pintar); if (window.TemaMarca) TemaMarca.pintar(); };

  function elegir(v, silencio) {
    const nueva = lista.includes(v) ? v : "";
    const cambio = nueva !== actual;
    actual = nueva; guardar(); pintarTodos();
    if (cambio && !silencio) oyentes.forEach((f) => { try { f(actual); } catch (e) { console.error(e); } });
    return actual;
  }
  function iniciar(o = {}) {
    lista = [...new Set((o.marcas || []).map((m) => String(m || "").trim()).filter(Boolean))];
    quien = String(o.quien || "");
    const g = leer(); actual = lista.includes(g) ? g : "";
    pintarTodos();
    return actual;
  }
  function montar(host, o = {}) {
    if (!host || hosts.some((h) => h.host === host)) return;
    const h = { host, o }; hosts.push(h); host.classList.add("mq-tira");
    host.addEventListener("click", (e) => { const b = e.target.closest("button[data-mk]"); if (b) elegir(b.dataset.mk); });
    host.addEventListener("change", (e) => { if (e.target.matches("select[data-mk-sel]")) elegir(e.target.value); });
    pintar(h);
  }
  const pasa = (m) => !actual || (m || "") === actual;
  const filtrar = (xs, de = (x) => x.marca) => (actual ? (xs || []).filter((x) => de(x) === actual) : xs || []);
  // La etiqueta de la marca en una pieza o un caso (solo en cuentas con varias marcas).
  const etiqueta = (m) => (varias() && m ? `<span class="mq-tag">${esc(m)}</span>` : "");
  // En la pieza abierta: de qué marca es. La pantalla escucha el «change» de [data-mk-pieza].
  const selectorPieza = (p, puede = true) => (!varias() ? "" : `<label class="mq-pieza">${t("Marca", "Brand")} <select data-mk-pieza="${Number(p.id)}" ${puede ? "" : "disabled"}><option value="">${t("Toda la empresa", "Whole company")}</option>${lista.map((m) => `<option value="${esc(m)}" ${m === (p.marca || "") ? "selected" : ""}>${esc(m)}</option>`).join("")}</select></label>`);
  // Con una marca elegida, lo que no tiene marca no se ve: se dice, y se ofrece verlo todo.
  const sinMarcaHtml = (xs, de = (x) => x.marca) => { const n = actual ? (xs || []).filter((x) => !de(x)).length : 0; return n ? `<p class="mq-sin">${n === 1 ? t("1 pieza es de toda la empresa y no se ve con esta marca.", "1 piece belongs to the whole company and is hidden with this brand.") : t(`${n} piezas son de toda la empresa y no se ven con esta marca.`, `${n} pieces belong to the whole company and are hidden with this brand.`)}<button type="button" data-mk-todas>${t("Ver todas", "Show all")}</button></p>` : ""; };
  document.addEventListener("click", (e) => { if (e.target.closest("[data-mk-todas]")) elegir(""); });

  return { iniciar, montar, elegir, alCambiar: (f) => oyentes.push(f), varias, valor: () => actual, lista: () => lista.slice(), pasa, filtrar, etiqueta, selectorPieza, sinMarcaHtml, repintar: pintarTodos };
})();

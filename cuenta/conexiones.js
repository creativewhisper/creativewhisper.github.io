/* Mi cuenta → Conexiones (MC1 · 10-dic-2026, pedido de Matías del 9-dic: «Quién atiende y Conexiones de IA, dentro de Conexiones»).
   Conexiones agrupa tres partes con subpestañas: Canales (WhatsApp, Instagram, Facebook, web: lo de siempre, vConexiones en
   cuenta.js), Quién atiende (el módulo assets/quien-atiende.js) y Conexiones de IA (vIA en cuenta.js).
   Cada parte sigue en su <section>: «conexiones», «escalar» e «ia». Por eso los enlaces viejos (…/cuenta/#escalar, …/cuenta/#ia,
   los botones «llévame» del asistente y los avisos) siguen abriendo su parte: ahora dentro de Conexiones.
   Se carga antes de cuenta.js y usa sus funciones (ir, llamarPanel, D) solo cuando la persona ya entró. */
"use strict";
const CuentaConexiones = (() => {
  const PARTES = ["conexiones", "escalar", "ia"];
  const TX = { es: { canales: "Canales", escalar: "Quién atiende", ia: "Conexiones de IA", iaCorto: "IA", nav: "Partes de Conexiones" },
    en: { canales: "Channels", escalar: "Who handles it", ia: "AI connections", iaCorto: "AI", nav: "Parts of Connections" } };
  const L = () => (window.CWIdioma?.idioma === "en" ? TX.en : TX.es);
  const esDe = (v) => PARTES.includes(v);
  // La barra de las tres partes (arriba de la sección). Se pinta en el idioma elegido; no pasa por el diccionario (data-nt).
  function marcar(v) {
    const nav = document.getElementById("subCon"); if (!nav) return;
    nav.hidden = !esDe(v);
    if (nav.hidden) return;
    const l = L();
    nav.setAttribute("aria-label", l.nav);
    nav.innerHTML = [["conexiones", l.canales], ["escalar", l.escalar], ["ia", `<span class="largo">${l.ia}</span><span class="corto" aria-hidden="true">${l.iaCorto}</span>`]]
      .map(([k, t]) => `<button type="button" data-sub="${k}" ${k === v ? 'class="on" aria-current="page"' : ""}>${t}</button>`).join("");
  }
  document.addEventListener("click", (e) => { const b = e.target.closest("#subCon [data-sub]"); if (b && typeof ir === "function") ir(b.dataset.sub); });

  // Quién atiende: el módulo compartido, con el mismo enlace de sesión del panel (panel-cliente).
  let qa = null;
  function vEscalar() {
    const s = document.querySelector('section[data-v="escalar"]');
    if (!D.panel?.token) { s.innerHTML = `<div class="tarjeta"><h2>Todavía no disponible</h2><p class="ayuda">Termina de configurar tu cuenta para abrir esta parte.</p></div>`; return; }
    if (!qa) qa = QuienAtiende.montar(s, { llamar: (c) => llamarPanel(c), idioma: () => CWIdioma.idioma });
    return qa.recargar();
  }
  // Al cambiar de idioma se vuelve a pintar (ir() ya lo hace con la vista abierta; aquí, la barra).
  if (window.CWIdioma) CWIdioma.alCambiar(() => { const nav = document.getElementById("subCon"); if (nav && !nav.hidden) marcar(nav.querySelector(".on")?.dataset.sub || "conexiones"); });
  return { esDe, marcar, vEscalar };
})();

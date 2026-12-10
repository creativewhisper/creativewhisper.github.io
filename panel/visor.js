/* El visor de Digital Whisper (E5c lo hizo para Competencia; M2 · 9-dic-2026 lo sacó aquí para que Mercado use el MISMO).
   A la izquierda, el visor oficial de Instagram (/embed/captioned/: la imagen, el video si es reel y el pie); a la derecha, el tema,
   el formato, la respuesta, los números, «Por qué funcionó» y los botones que pasa cada pantalla. En el celular ocupa toda la
   pantalla y tiene una × para cerrarlo. Los estilos son los de competencia.css (.cx-visor, .cx-v-…).
   Uso: Visor.abrir({ cabeza, titulo, linea, ico, resp: { valor, texto } | null, nums: [[icono, número ya escrito, etiqueta]],
                      por_que, enlace, portada, botones (HTML), etiqueta, enlazar(dialogo) });
   Lo que viene de otras cuentas llega ya escapado por quien llama, salvo el enlace y la portada, que se validan aquí. */
"use strict";
window.Visor = (() => {
  const es = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  // t() de app.js (idioma y usted) vive en el ámbito global del panel, no en window: se busca al usarse.
  const tx = (a, b) => (typeof t === "function" ? t(a, b) : window.CWIdioma?.idioma === "en" ? b : a);
  const portadaOk = (u) => /^https:\/\/[a-z0-9.-]+\.(cdninstagram\.com|fbcdn\.net)\//i.test(String(u || ""));
  const enlaceIGok = (u) => (/^https:\/\/www\.instagram\.com\//.test(String(u || "")) ? String(u) : null);
  const codigoIG = (u) => { const x = String(u || "").match(/^https:\/\/www\.instagram\.com\/(?:[A-Za-z0-9_.]+\/)?(?:p|reel|reels|tv)\/([A-Za-z0-9_-]{5,40})/); return x ? x[1] : null; };
  const ico = (k) => (window.Piezas ? Piezas.ico(k) : "");
  function abrir(o = {}) {
    let d = document.getElementById("cxVisor");
    if (!d) { d = document.createElement("dialog"); d.id = "cxVisor"; d.className = "cx-visor"; document.body.appendChild(d);
      d.addEventListener("click", (e) => { if (e.target === d || e.target.closest("[data-cx-cerrar]")) d.close(); }); d.addEventListener("close", () => { d.innerHTML = ""; }); }
    const cod = codigoIG(o.enlace), ig = enlaceIGok(o.enlace), por = portadaOk(o.portada) ? o.portada : "";
    if (o.etiqueta) d.setAttribute("aria-label", o.etiqueta);
    d.innerHTML = `<div class="cx-v-m" ${por ? `style="background-image:url(&quot;${es(por)}&quot;)"` : ""}>${cod ? `<iframe src="https://www.instagram.com/p/${encodeURIComponent(cod)}/embed/captioned/" title="${tx("Publicación de Instagram", "Instagram post")}" loading="lazy" referrerpolicy="strict-origin-when-cross-origin"></iframe>` : por ? `<img src="${es(por)}" alt="" referrerpolicy="no-referrer">` : ""}<button type="button" class="cx-v-x" data-cx-cerrar aria-label="${tx("Cerrar", "Close")}">×</button></div>
      <div class="cx-v-d"><div class="cx-v-c"><span class="mono">${o.cabeza || ""}</span><button type="button" class="btn chico fantasma" data-cx-cerrar aria-label="${tx("Cerrar", "Close")}">${tx("Cerrar", "Close")}</button></div>
        <h3>${o.titulo || ""}</h3>
        <p class="cx-v-l">${o.ico ? ico(o.ico) : ""} ${o.linea || ""}</p>
        ${o.resp ? `<div class="cx-v-r"><b>${o.resp.valor}</b><span>${o.resp.texto}</span></div>` : ""}
        ${(o.nums || []).length ? `<p class="cx-v-n">${o.nums.map((x) => `<span>${x[0]}${x[1]} ${x[2]}</span>`).join("")}</p>` : ""}
        ${o.por_que ? `<p class="cx-v-q"><span class="mono">${tx("Por qué funcionó", "Why it worked")}</span>${o.por_que}</p>` : ""}
        <div class="cx-v-b">${o.botones || ""}
          ${ig ? `<a class="btn fantasma" href="${es(ig)}" target="_blank" rel="noopener noreferrer">${tx("Ver en Instagram", "View on Instagram")} ${ico("abrir")}</a>` : ""}</div>
        <p class="ayuda cx-v-p">${tx("La imagen, el video y el pie los muestra Instagram con su visor oficial. Digital Whisper no los guarda.", "Instagram shows the image, video and caption with its official viewer. Digital Whisper does not store them.")}</p></div>`;
    if (typeof o.enlazar === "function") o.enlazar(d);
    d.showModal();
    return d;
  }
  const cerrar = () => { const d = document.getElementById("cxVisor"); if (d?.open) d.close(); };
  return { abrir, cerrar, portadaOk, codigoIG };
})();

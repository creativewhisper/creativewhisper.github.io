/* Novedades de Digital Whisper (N1 · 9-dic-2026, pedido de Matías).
   Una novedad GRANDE sale como tarjeta al entrar (Studio, panel de escucha y Mi cuenta), una sola vez por persona y por novedad:
   título, de 2 a 3 puntos (los demás detrás de «Ver N más»), «Ver la novedad» (lleva a la pantalla) y «Después» (queda en la campana).
   Las MENORES van en la campana (assets/campana.js). Abajo, un pie fijo con el ícono del asistente para dejar una idea.
   No tapa el ícono del asistente: no es modal y deja libre la esquina de abajo. Usa los colores del tema de la marca (B1) con respaldo
   en los de CW. Todo lo que llega del servidor se escribe escapado; nada se guarda en el navegador.

   Novedades.montar({ llamar, ir, puede, idea, idioma })
     idioma() → "es" | "en"     (10-dic, regla de Matías) la tarjeta cambia de idioma con la página: repintar() la vuelve a pintar
     llamar(cuerpo) → Promise   panel-cliente con el enlace de la persona (acciones «novedades» y «novedad_marcar»)
     puede(destino) → boolean   ¿esta superficie puede llevar a ese destino? (inicio, aprobar, crear, mercado, ads, competencia,
                                produccion, semana, marca, canales, estado, asistente, marcas)
     ir(destino)                lleva al destino
     idea(saludo)               abre el chat del asistente listo para dejar una idea (se anota como «consejo»)
   Novedades.html(n, { puede })  la tarjeta como HTML (la usa la vista previa de la Oficina)
   Novedades.pie(trato, clase)   el pie fijo (también en la campana cuando trae una novedad menor)
   Novedades.textos(trato)        los textos fijos, de tú («tu»), de usted («ud») o en inglés («en») */
const Novedades = (() => {
  "use strict";
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const TX = {
    tu: { eti: "Novedad", ver: "Ver la novedad", despues: "Después", entendido: "Entendido", mas: (n) => `Ver ${n} más`, menos: "Ver menos", cerrar: "Cerrar",
      pie1: "Mejoramos continuamente para adaptarnos a tus necesidades y mejorar tu experiencia.", pie2: "¿Tienes una idea para mejorar el servicio o cambiar algo?", pieBtn: "Escríbenos en el chat.",
      burbuja: "Escribir una idea en el chat", saludoIdea: "¿Qué idea tienes? Escríbela aquí y la anoto para el equipo." },
    ud: { eti: "Novedad", ver: "Ver la novedad", despues: "Después", entendido: "Entendido", mas: (n) => `Ver ${n} más`, menos: "Ver menos", cerrar: "Cerrar",
      pie1: "Mejoramos continuamente para adaptarnos a sus necesidades y mejorar su experiencia.", pie2: "¿Tiene una idea para mejorar el servicio o cambiar algo?", pieBtn: "Escríbanos en el chat.",
      burbuja: "Escribir una idea en el chat", saludoIdea: "¿Qué idea tiene? Escríbala aquí y la anoto para el equipo." },
    en: { eti: "What's new", ver: "See what's new", despues: "Later", entendido: "Got it", mas: (n) => `See ${n} more`, menos: "See less", cerrar: "Close",
      pie1: "We're constantly improving to adapt to your needs and improve your experience.", pie2: "Have an idea to improve the service or change something?", pieBtn: "Write to us in the chat.",
      burbuja: "Write an idea in the chat", saludoIdea: "What's your idea? Write it here and I'll pass it on to the team." },
  };
  const textos = (trato) => TX[trato] || TX.tu;
  const IMG = /^\/assets\/novedades\/[a-z0-9._-]{1,80}\.(webp|png|jpg|svg)$/;
  const VISIBLES = 3;

  // A dónde lleva el botón: el destino de la novedad si esta superficie lo tiene; si no, el primer punto que sí; si no, ninguno.
  function destinoDe(n, puede) {
    const ok = (d) => !!d && (typeof puede !== "function" || puede(d));
    if (ok(n.destino)) return n.destino;
    const p = (n.puntos || []).find((x) => ok(x.ir));
    return p ? p.ir : null;
  }

  function html(n, o = {}) {
    const L = textos(n.trato), dest = destinoDe(n, o.puede), pts = (n.puntos || []).filter((p) => p && p.texto), id = Number(n.id) || 0;
    const li = (p, i) => `<li${i >= VISIBLES ? ' class="nv-oculto" hidden' : ""}><span class="nv-pt" aria-hidden="true"></span><span>${esc(p.texto)}</span></li>`;
    const img = typeof n.imagen === "string" && IMG.test(n.imagen) ? `<img class="nv-img" src="${esc(n.imagen)}" alt="" loading="lazy" decoding="async">` : "";
    return `<section class="nv" data-nt role="dialog" aria-modal="false" aria-labelledby="nvT${id}" data-novedad="${id}" lang="${n.trato === "en" ? "en" : "es"}">
      <div class="nv-franja" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div>
      <button type="button" class="nv-x" data-nv="despues" aria-label="${esc(L.cerrar)}">✕</button>
      <div class="nv-cuerpo">
        <p class="nv-eti">${esc(L.eti)}</p>
        <h2 class="nv-t" id="nvT${id}" tabindex="-1">${esc(n.titulo)}</h2>
        ${img}
        <ul class="nv-l">${pts.map(li).join("")}</ul>
        ${pts.length > VISIBLES ? `<button type="button" class="nv-mas" data-nv="mas" aria-expanded="false">${esc(L.mas(pts.length - VISIBLES))}</button>` : ""}
        <div class="nv-bot">${dest ? `<button type="button" class="nv-btn pri" data-nv="ver" data-destino="${esc(dest)}">${esc(n.boton || L.ver)}</button><button type="button" class="nv-btn" data-nv="despues">${esc(L.despues)}</button>` : `<button type="button" class="nv-btn pri" data-nv="despues">${esc(L.entendido)}</button>`}</div>
      </div>
      ${pie(n.trato)}
    </section>`;
  }
  // El pie fijo (también lo usa la campana cuando trae una novedad menor).
  function pie(trato, clase = "nv-pie") {
    const L = textos(trato);
    return `<footer class="${clase}" data-nt><p class="nv-p1">${esc(L.pie1)}</p><div class="nv-idea"><button type="button" class="nv-burbuja" data-nv="idea" aria-label="${esc(L.burbuja)}" title="${esc(L.burbuja)}"></button><p>${esc(L.pie2)} <button type="button" class="nv-lnk" data-nv="idea">${esc(L.pieBtn)}</button></p></div></footer>`;
  }

  // La novedad en el idioma de la página: el servidor manda la versión de la cuenta (tú o usted) y la inglesa al lado.
  const enIdioma = (n, idi) => (idi !== "en" || n.trato === "en" ? n : { ...n, trato: "en", titulo: n.titulo_en || n.titulo, boton: n.boton_en || null, puntos: (n.puntos || []).map((p) => ({ ...p, texto: p.texto_en || p.texto })) });
  function montar(o) {
    if (window.__novedadDW) return window.__novedadDW;
    const S = { n: null, el: null, previo: null };
    const idi = () => (typeof o.idioma === "function" && o.idioma() === "en" ? "en" : "es");
    const marcar = (que) => { if (S.n) o.llamar({ accion: "novedad_marcar", id: S.n.id, que }).catch(() => {}); };
    const tecla = (e) => { if (e.key === "Escape" && S.el && !document.querySelector(".cp-p:not([hidden])")) { marcar("despues"); quitar(); } };
    const quitar = () => { if (!S.el) return; S.el.remove(); S.el = null; document.removeEventListener("keydown", tecla); try { S.previo?.focus?.(); } catch (e) { /* sin foco */ } };
    async function mostrar() {
      // Se pide en español (tú o usted, según la cuenta) y con el inglés al lado: así cambia de idioma sin volver a pedirla.
      let r; try { r = await o.llamar({ accion: "novedades", idioma: "es" }); } catch (e) { return; }
      const n = r && r.novedad; if (!n || !n.id || !(n.puntos || []).length) return;
      S.n = n; S.previo = document.activeElement;
      pintarTarjeta();
      document.addEventListener("keydown", tecla);
      marcar("visto");
      setTimeout(() => { try { S.el?.querySelector(".nv-t")?.focus({ preventScroll: true }); } catch (e) { /* sin foco */ } }, 60);
    }
    function pintarTarjeta() {
      const abierta = S.el?.querySelector(".nv-mas")?.getAttribute("aria-expanded") === "true";
      const caja = document.createElement("div"); caja.innerHTML = html(enIdioma(S.n, idi()), { puede: o.puede });
      const nuevo = caja.firstElementChild;
      if (S.el) S.el.replaceWith(nuevo); else document.body.appendChild(nuevo);
      S.el = nuevo;
      if (abierta) nuevo.querySelector(".nv-mas")?.click();
      S.el.addEventListener("click", (e) => {
        const b = e.target.closest("[data-nv]"); if (!b) return; const k = b.dataset.nv, L = textos(enIdioma(S.n, idi()).trato);
        if (k === "mas") { const abre = b.getAttribute("aria-expanded") !== "true"; S.el.querySelectorAll(".nv-oculto").forEach((x) => (x.hidden = !abre)); b.setAttribute("aria-expanded", String(abre)); b.textContent = abre ? L.menos : L.mas(S.el.querySelectorAll(".nv-oculto").length); return; }
        if (k === "despues") { marcar("despues"); quitar(); return; }
        if (k === "ver") { marcar("ver"); const d = b.dataset.destino; quitar(); try { o.ir(d); } catch (x) { /* la pantalla decide */ } return; }
        if (k === "idea") { try { o.idea?.(L.saludoIdea); } catch (x) { /* sin asistente */ } }
      });
    }
    window.__novedadDW = { mostrar, quitar, repintar: () => { if (S.el && S.n) pintarTarjeta(); }, estado: () => S };
    mostrar();
    return window.__novedadDW;
  }
  return { montar, html, pie, textos, destinoDe, esc };
})();
window.Novedades = Novedades;

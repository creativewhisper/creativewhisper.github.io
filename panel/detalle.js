/* «¿Desea agregar algún detalle?» (R2 · 9-dic-2026, pedido de Matías a las 21:38: «Cuando se aplaste "recrear para mi marca", ya sea
   en Ads o en Mercado, quiero que se abra algo para que el cliente igualmente pueda dejar una descripción»).
   Una hoja corta que se abre antes de crear nada, en todos los «Recrear»: el ranking de Mercado («Recrear con mi marca»), «Recrear algo
   que me gustó» y Competencia («Hacer una así con mi marca»). Lleva la miniatura de la referencia, un campo opcional para el detalle,
   lo que consume y «Crear» / «Cancelar». En el celular ocupa toda la pantalla; en la computadora es una ventana chica.
   Si se deja vacío, todo funciona igual que antes. El detalle viaja como `detalle` a mercado-cliente, que lo trata como un dato
   (lo limpia, lo corta a 300 caracteres y nunca cambia las reglas: anti-copia, filtro, marca y topes siguen iguales).
   Studio todavía no tiene nota de voz en Aprobar, así que la hoja no lleva botón de voz.
   (M2 · 9-dic, 23:27, regla de Matías) TODO botón de recrear o parecido abre esta hoja, y en las cuentas Empresas ofrece «Agendar una
   producción» para CUALQUIER referencia (foto, carrusel o reel); en las de suscripción no aparece.
   (9-dic, 21:42, R2) Antes solo si la referencia era un video o un reel y la cuenta Empresas: «Agendar una producción»
   (`produccion: true`): devuelve { accion: "produccion", detalle } y quien llama abre Producción ya llena.
   Uso: const r = await HojaDetalle.abrir({ titulo, img, sub, cuerpo, costo, crear, produccion }); r === null → canceló;
   si no, r.detalle y r.accion ("crear" o "produccion"). */
"use strict";
window.HojaDetalle = (() => {
  const MAX = 300;
  const es = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const EN = () => window.CWIdioma?.idioma === "en";
  const UD = () => !EN() && !!window.Usted?.activo;
  // De usted (Empresas) y de tú: los textos de esta hoja van escritos en las dos formas (no dependen del convertidor).
  const tx = (tu, ud, en) => (EN() ? en : UD() ? ud : tu);
  const portadaOk = (u) => /^(https:\/\/|blob:|data:image\/)/.test(String(u || ""));
  function abrir(o = {}) {
    return new Promise((ok) => {
      let d = document.getElementById("hdHoja");
      if (!d) { d = document.createElement("dialog"); d.id = "hdHoja"; d.className = "hd-hoja"; document.body.appendChild(d); }
      const img = portadaOk(o.img) ? `<img src="${es(o.img)}" alt="" referrerpolicy="no-referrer" decoding="async">` : "";
      d.setAttribute("aria-labelledby", "hdTit");
      d.innerHTML = `<form method="dialog" class="hd-f">
        <header class="hd-cab"><h3 id="hdTit">${es(o.titulo || tx("Recrear con tu marca", "Recrear con su marca", "Recreate with your brand"))}</h3>
          <button type="button" class="hd-x" data-hd-cancelar aria-label="${es(tx("Cerrar", "Cerrar", "Close"))}">✕</button></header>
        <div class="hd-cuerpo">
          <div class="hd-ref"><div class="hd-mini ${img ? "" : "sin"}" aria-hidden="true">${img || "◇"}</div>
            <div class="hd-ref-t"><span class="mono">${es(tx("Referencia", "Referencia", "Reference"))}</span><b>${es(o.sub || "")}</b></div></div>
          ${o.cuerpo || ""}
          <label class="hd-l" for="hdDetalle">${es(tx("¿Quieres agregar algún detalle?", "¿Desea agregar algún detalle?", "Want to add any detail?"))} <span class="hd-opc">${es(tx("Opcional", "Opcional", "Optional"))}</span></label>
          <textarea id="hdDetalle" class="hd-tx" rows="3" maxlength="${MAX}" autocomplete="off" placeholder="${es(tx("Por ejemplo: el modelo X5 en blanco · para el evento del sábado · sin personas", "Por ejemplo: el modelo X5 en blanco · para el evento del sábado · sin personas", "For example: the white X5 model · for Saturday's event · no people"))}"></textarea>
          <div class="hd-pie-tx"><span class="ayuda">${es(tx("Si lo dejas vacío, se hace igual.", "Si lo deja vacío, se hace igual.", "Leave it empty and it is made the same way."))}</span><span class="mono hd-cuenta" aria-live="polite">0/${MAX}</span></div>
          ${o.costo ? `<div class="hd-costo">${o.costo}</div>` : ""}
        </div>
        ${o.produccion ? `<div class="hd-prod"><span class="ayuda">${es(tx("También puedes producir algo así con el equipo de Creative Whisper: lo grabamos o fotografiamos con tu producto.", "También puede producir algo así con el equipo de Creative Whisper: lo grabamos o fotografiamos con su producto.", "You can also produce something like it with the Creative Whisper crew: we shoot it with your product."))}</span>
          <button type="button" class="btn chico osc" data-hd-prod>${es(tx("Agendar una producción", "Agendar una producción", "Schedule a production"))}</button></div>` : ""}
        <div class="hd-bot"><button type="button" class="btn chico" data-hd-cancelar>${es(tx("Cancelar", "Cancelar", "Cancel"))}</button>
          <button type="submit" class="btn chico pri" value="crear" data-hd-crear>${es(o.crear || tx("Crear", "Crear", "Create"))}</button></div></form>`;
      const ta = d.querySelector("#hdDetalle"), cu = d.querySelector(".hd-cuenta");
      ta.oninput = () => { cu.textContent = `${ta.value.length}/${MAX}`; };
      let res = null;
      const bp = d.querySelector("[data-hd-prod]"); if (bp) bp.onclick = () => { res = { accion: "produccion", detalle: ta.value.replace(/\s+/g, " ").trim().slice(0, MAX) }; d.close("crear"); };
      d.querySelectorAll("[data-hd-cancelar]").forEach((b) => (b.onclick = () => d.close("cancelar")));
      d.querySelector("form").onsubmit = (e) => { e.preventDefault(); res = { accion: "crear", detalle: ta.value.replace(/\s+/g, " ").trim().slice(0, MAX) }; d.close("crear"); };
      const fin = () => { d.removeEventListener("close", fin); ok(d.returnValue === "crear" ? res : null); };
      d.returnValue = ""; d.addEventListener("close", fin);
      d.addEventListener("click", (e) => { if (e.target === d) d.close("cancelar"); }, { once: true });
      d.showModal();
      // En la computadora el cursor va al campo; en el celular no, para que el teclado no tape la hoja al abrirla.
      if (matchMedia("(min-width: 761px)").matches) setTimeout(() => ta.focus(), 0);
    });
  }
  // «Agendar una producción» solo en cuentas Empresas (las de suscripción pequeña no tienen producción), con permiso de editar.
  const ofreceProduccion = () => typeof Produccion !== "undefined" && typeof D !== "undefined" && D.inicio?.plan?.plan === "empresas" && (typeof puede !== "function" || puede());
  // Lleva la referencia y el detalle al formulario de Producción, ya lleno.
  function aProduccion(ref) { if (typeof Produccion === "undefined") return; Produccion.prellenar(ref); location.hash = "#/produccion"; }
  return { abrir, MAX, ofreceProduccion, aProduccion };
})();

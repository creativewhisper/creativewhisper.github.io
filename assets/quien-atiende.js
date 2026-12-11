/* «Quién atiende» (MC1 · 10-dic-2026, pedido de Matías del 9-dic: «necesita un diseño nuevo»). Un módulo para Mi cuenta
   (Conexiones → Quién atiende) y para el panel de escucha cuando va solo (escucha/escalar.js lo abre en una ventana).
   De un vistazo: una tarjeta por tipo de caso → la persona que lo recibe → por dónde le llega (campana, WhatsApp). Al tocar
   una tarjeta se edita en una hoja. El filtro «Marca ▾» muestra lo de cada marca (lo propio o lo que hereda de todas).
   Las reglas son las mismas de la Fase 6 (panel-cliente: escalar_ver, escalar_guardar, escalar_ajustes): roles, número
   tapado («termina en 21»), el WhatsApp al responsable apagado hasta que todo esté y las plantillas de Meta. Solo cambia
   cómo se ven y se editan.
   Uso: QuienAtiende.montar(elemento, { llamar: (cuerpo) => Promise<json>, idioma: () => "es" | "en" })  → { recargar() }
        QuienAtiende.ventana({ llamar, idioma })   abre el mismo módulo en una ventana a pantalla completa.
   Lo que escribe la cuenta (nombres) es dato: todo pasa por esc(). Los textos van en español y en inglés aquí mismo (data-nt)
   y de usted si la cuenta lo pide (assets/usted.js). */
"use strict";
window.QuienAtiende = (() => {
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const OTRA = "__otra__";
  const TX = {
    es: { titulo: "Quién atiende", marca: "Marca", todas: "Todas las marcas", nadie: "Nadie todavía", comoTodas: "Como todas las marcas", comoQueja: "Como otras quejas",
      campana: "Campana", apagado: "apagado", propias: "Con alguien propio", lector: "Solo lectura: lo cambia quien administra la cuenta.", editar: "Cambiar",
      quien: "¿Quién lo recibe?", otra: "Otra persona", nombrePh: "Nombre de la persona", ninguno: "Nadie", yo: "yo", numero: "Su WhatsApp", opcional: "opcional", hoy: "Hoy", quitarNum: "Quitar el número", numQuitado: "Se quita al guardar.",
      consiente: "Al poner el número de alguien confirmas que esa persona aceptó recibir estos avisos.", guardar: "Guardar", cancelar: "Cancelar", cerrar: "Cerrar", faltaNombre: "Escribe el nombre de la persona.", guardando: "Guardando…",
      waT: "Avisos por WhatsApp", on: "Encendido", off: "Apagado", pCon: "WhatsApp de la cuenta", pNum: "Un responsable con WhatsApp", pMeta: "Mensajes aprobados por Meta", pMetaRev: "Meta revisa los mensajes",
      dueno: "Lo enciende la persona dueña de la cuenta.", leccion: "La lección", proponer: "Me la propone y yo la confirmo", solo: "La aprende sin preguntarme", horas: "Pregunta «¿ya la atendiste?» después de",
      h: (n) => (n === 1 ? "1 hora" : `${n} horas`), casos: "casos con responsable (30 días)", resp: "con respuesta", lecs: "lecciones", cargando: "Abriendo…", noCargo: "No pudimos cargar esta parte. Tus datos están a salvo.", reintentar: "Reintentar",
      tipo: {}, ayuda: {} },
    en: { titulo: "Who handles it", marca: "Brand", todas: "All brands", nadie: "Nobody yet", comoTodas: "Same as all brands", comoQueja: "Same as other complaints",
      campana: "Bell", apagado: "off", propias: "With their own person", lector: "Read-only: an account admin changes it.", editar: "Change",
      quien: "Who receives it?", otra: "Someone else", nombrePh: "Person's name", ninguno: "Nobody", yo: "me", numero: "Their WhatsApp", opcional: "optional", hoy: "Now", quitarNum: "Remove the number", numQuitado: "It is removed when you save.",
      consiente: "By entering someone's number you confirm that person agreed to receive these notices.", guardar: "Save", cancelar: "Cancel", cerrar: "Close", faltaNombre: "Write the person's name.", guardando: "Saving…",
      waT: "WhatsApp notices", on: "On", off: "Off", pCon: "Account WhatsApp", pNum: "One owner with WhatsApp", pMeta: "Messages approved by Meta", pMetaRev: "Meta is reviewing the messages",
      dueno: "The account owner switches it on.", leccion: "The lesson", proponer: "It proposes it and I confirm", solo: "It learns it without asking me", horas: "Asks “have you handled it?” after",
      h: (n) => (n === 1 ? "1 hour" : `${n} hours`), casos: "cases with an owner (30 days)", resp: "with a reply", lecs: "lessons", cargando: "Opening…", noCargo: "We could not load this part. Your data is safe.", reintentar: "Try again",
      tipo: { queja_grave: "Serious complaint", queja: "Other complaints", pregunta: "Question the chat cannot solve" },
      ayuda: { queja_grave: "Something urgent: a risk, a wrong charge, someone very upset.", queja: "A complaint that can be handled within the day.", pregunta: "The assistant lacks the information or the person asks to talk to someone." } },
  };
  // De usted: lo que el convertidor general no cubre va escrito aquí; el resto pasa por Usted.de.
  const UD = { horas: "Pregunta «¿ya la atendió?» después de", faltaNombre: "Escriba el nombre de la persona.", consiente: "Al poner el número de alguien confirma que esa persona aceptó recibir estos avisos.", noCargo: "No pudimos cargar esta parte. Sus datos están a salvo." };
  const ICONO = { queja_grave: "aviso", queja: "alerta", pregunta: "pregunta" };
  const i = (n) => (typeof window.ico === "function" ? window.ico(n) : "");

  function montar(raiz, o) {
    const st = { Q: null, marca: "", hoja: null };
    const en = () => (o.idioma ? o.idioma() : (window.CWIdioma?.idioma || "es")) === "en";
    const L = () => { if (en()) return TX.en; const u = window.Usted?.activo; if (!u) return TX.es;
      const r = {}; for (const [k, v] of Object.entries(TX.es)) r[k] = typeof v === "string" ? (UD[k] || window.Usted.de(v)) : v; return r; };
    const tipoNombre = (t) => (en() ? TX.en.tipo[t.id] : null) || t.nombre;
    const tipoAyuda = (t) => (en() ? TX.en.ayuda[t.id] : null) || t.ayuda;
    const regla = (marca, tipo) => (st.Q.reglas || []).find((r) => r.marca === marca && r.tipo === tipo) || null;
    // Lo que aplica si la marca no tiene a alguien propio (igual que el servidor): lo de todas las marcas y, para una queja grave, lo de otras quejas.
    const hereda = (marca, tipo) => (marca ? regla("", tipo) : null) || (tipo === "queja_grave" ? regla(marca, "queja") || (marca ? regla("", "queja") : null) : null);
    const puede = () => !!st.Q?.puedo?.editar;
    const fin2 = (w) => (String(w || "").match(/(\d{2})\s*$/) || [])[1] || "";
    const marcas = () => (st.Q.marcas || []).filter(Boolean);

    function tarjeta(t) {
      const l = L(), r = regla(st.marca, t.id), h = r ? null : hereda(st.marca, t.id), x = r || h;
      const comoQ = h && h.tipo === "queja" && t.id === "queja_grave", heredaTx = !h ? "" : comoQ ? l.comoQueja : l.comoTodas;
      const nombre = x ? x.nombre : l.nadie, ini = x ? String(x.nombre).trim().slice(0, 1).toUpperCase() : "?";
      const yo = x && x.usuario_id != null && x.usuario_id === st.Q.yo?.usuario_id;
      const canales = !x ? "" : [x.usuario_id != null ? `<span class="qa2-ch on">${i("campana")}${esc(l.campana)}</span>` : "",
        x.whatsapp ? `<span class="qa2-ch ${st.Q.whatsapp?.activo ? "on" : "off"}" title="${esc(st.Q.whatsapp?.activo ? "" : l.apagado)}">${i("chat")}WhatsApp ··${esc(fin2(x.whatsapp))}${st.Q.whatsapp?.activo ? "" : ` <small>${esc(l.apagado)}</small>`}</span>` : ""].join("");
      const ro = !puede();
      return `<${ro ? "div" : "button type=\"button\""} class="qa2-t" data-qa-tipo="${esc(t.id)}" data-qa-estado="${r ? "propio" : h ? "hereda" : "nadie"}"${ro ? "" : ` aria-label="${esc(`${tipoNombre(t)}: ${nombre}. ${l.editar}`)}"`}>
        <span class="qa2-caso"><span class="qa2-ic">${i(ICONO[t.id] || "pregunta")}</span><b>${esc(tipoNombre(t))}</b>${ro ? "" : `<span class="qa2-ed" aria-hidden="true">${i("editar")}</span>`}</span>
        <span class="qa2-quien ${x ? "" : "vacio"}"><span class="qa2-av" aria-hidden="true">${esc(ini)}</span><span class="qa2-nom"><b>${esc(nombre)}${yo ? ` <small>(${esc(l.yo)})</small>` : ""}</b>${heredaTx ? `<small>${esc(heredaTx)}</small>` : ""}</span></span>
        ${canales ? `<span class="qa2-por">${canales}</span>` : ""}</${ro ? "div" : "button"}>`;
    }
    function pintar() {
      const l = L(), Q = st.Q, ms = marcas();
      if (st.marca && !ms.includes(st.marca)) st.marca = "";
      const propias = ms.filter((m) => (Q.reglas || []).some((r) => r.marca === m));
      const w = Q.whatsapp || {}, pasos = [[w.conectado, l.pCon], [(Q.reglas || []).some((r) => r.whatsapp), l.pNum], [w.plantillas === "aprobadas", w.plantillas === "en_revision" ? l.pMetaRev : l.pMeta]];
      const ed = puede() ? "" : "disabled";
      raiz.innerHTML = `<div class="qa2" data-nt>
        <div class="tarjeta qa2-cab" id="qaCab">
          <div class="qa2-top"><h2>${esc(l.titulo)}</h2>${ms.length > 1 ? `<label class="qa2-filtro"><span>${esc(l.marca)}</span><select id="qaMarca" aria-label="${esc(l.marca)}"><option value="">${esc(l.todas)}</option>${ms.map((m) => `<option value="${esc(m)}" ${m === st.marca ? "selected" : ""}>${esc(m)}${propias.includes(m) ? " •" : ""}</option>`).join("")}</select></label>` : ""}</div>
          ${puede() ? "" : `<p class="qa2-lector">${esc(l.lector)}</p>`}
          <div class="qa2-flujo" data-marca="${esc(st.marca)}">${(Q.tipos || []).map(tarjeta).join("")}</div>
          ${!st.marca && propias.length ? `<div class="qa2-propias"><span>${esc(l.propias)}:</span>${propias.map((m) => `<button type="button" class="qa2-mchip" data-qa-ir-marca="${esc(m)}">${esc(m)}</button>`).join("")}</div>` : ""}
        </div>
        <div class="tarjeta qa2-wa">
          <div class="qa-int"><button class="qa-sw" id="qaSw" type="button" role="switch" aria-checked="${!!(w.encendido && w.activo)}" aria-label="${esc(l.waT)}" ${Q.puedo?.whatsapp && (w.puede_encender || w.encendido) ? "" : "disabled"}></button>
            <div><b>${esc(l.waT)}</b><span class="qa2-estado ${w.activo ? "on" : ""}">${esc(w.activo ? l.on : l.off)}</span></div></div>
          <ul class="qa2-pasos" id="qaFalta">${pasos.map(([ok, tx]) => `<li class="${ok ? "ok" : ""}">${i(ok ? "check" : "reloj")}${esc(tx)}</li>`).join("")}</ul>
          ${Q.puedo?.whatsapp ? "" : `<p class="qa2-nota">${esc(l.dueno)}</p>`}
          <div class="aviso mal" id="qaSwMsg" hidden role="alert"></div>
        </div>
        <div class="tarjeta qa2-aprende">
          <div class="qa2-sel"><label for="qaAprender">${esc(l.leccion)}</label><select id="qaAprender" ${ed}><option value="proponer" ${Q.aprender === "proponer" ? "selected" : ""}>${esc(l.proponer)}</option><option value="solo" ${Q.aprender === "solo" ? "selected" : ""}>${esc(l.solo)}</option></select></div>
          <div class="qa2-sel"><label for="qaHoras">${esc(l.horas)}</label><select id="qaHoras" ${ed}>${[1, 2, 4, 8, 24, 48].map((n) => `<option value="${n}" ${Number(Q.seguimiento_horas) === n ? "selected" : ""}>${esc(l.h(n))}</option>`).join("")}</select></div>
          <div class="qa2-num"><div><b>${Number(Q.ultimos_30?.escalados || 0)}</b><span>${esc(l.casos)}</span></div><div><b>${Number(Q.ultimos_30?.respondidos || 0)}</b><span>${esc(l.resp)}</span></div><div><b>${Number(Q.ultimos_30?.aprendidos || 0)}</b><span>${esc(l.lecs)}</span></div></div>
        </div></div>`;
    }
    // ---------- La hoja para editar un tipo de caso ----------
    function abrirHoja(tipoId) {
      const l = L(), t = (st.Q.tipos || []).find((x) => x.id === tipoId); if (!t || !puede()) return;
      const r = regla(st.marca, t.id), h = r ? null : hereda(st.marca, t.id);
      const actual = r ? (r.usuario_id != null ? String(r.usuario_id) : OTRA) : "";
      const vacio = st.marca ? `${l.comoTodas}${h ? ` · ${h.nombre}` : ""}` : l.ninguno;
      const op = (v, nombre, ini, extra = "") => `<label class="qa2-op"><input type="radio" name="qaQuien" value="${esc(v)}" ${v === actual ? "checked" : ""}><span class="qa2-av" aria-hidden="true">${esc(ini)}</span><span>${esc(nombre)}${extra}</span></label>`;
      let d = document.getElementById("qaHoja");
      if (!d) { d = document.createElement("dialog"); d.id = "qaHoja"; d.className = "qa2-hoja"; d.setAttribute("data-nt", ""); document.body.appendChild(d);
        d.addEventListener("click", (e) => { if (e.target === d) d.close(); }); }
      d.setAttribute("aria-labelledby", "qaHojaT");
      d.innerHTML = `<form method="dialog" class="qa2-hin" novalidate>
        <div class="qa2-hcab"><span class="qa2-ic">${i(ICONO[t.id] || "pregunta")}</span><div><h3 id="qaHojaT">${esc(tipoNombre(t))}</h3><small>${st.marca ? `<span class="qa-marca">${esc(st.marca)}</span>` : esc(l.todas)}</small></div><button type="button" class="qa2-x" data-qa-cerrar aria-label="${esc(l.cerrar)}">${i("cerrar") || "×"}</button></div>
        <p class="qa2-ayuda">${esc(tipoAyuda(t))}</p>
        <fieldset class="qa2-ops"><legend>${esc(l.quien)}</legend>
          ${(st.Q.equipo || []).map((u) => op(String(u.id), u.nombre, String(u.nombre).trim().slice(0, 1).toUpperCase(), u.id === st.Q.yo?.usuario_id ? ` <small>(${esc(l.yo)})</small>` : "")).join("")}
          ${op(OTRA, l.otra, "+")}
          <div class="qa2-otra" data-qa-otra ${actual === OTRA ? "" : "hidden"}><input type="text" id="qaNombre" maxlength="80" autocomplete="off" placeholder="${esc(l.nombrePh)}" aria-label="${esc(l.nombrePh)}" value="${actual === OTRA ? esc(r.nombre) : ""}"></div>
          ${r || st.marca ? op("", vacio, "–") : ""}
        </fieldset>
        <div class="qa2-wa-campo" data-qa-wa ${actual === "" && !r ? "hidden" : ""}>
          <label for="qaNumero">${esc(l.numero)} <small>${esc(l.opcional)}</small></label>
          ${r?.whatsapp ? `<div class="qa2-hoy">${i("chat")}${esc(l.hoy)}: ··${esc(fin2(r.whatsapp))} <button type="button" class="qa2-lnk" data-qa-quitar-num>${esc(l.quitarNum)}</button></div>` : ""}
          <input type="tel" id="qaNumero" maxlength="20" inputmode="tel" autocomplete="off" placeholder="+593 9…">
          <small class="qa2-nota">${esc(l.consiente)}</small>
        </div>
        <div class="aviso mal" id="qaHojaMsg" hidden role="alert"></div>
        <div class="qa2-hacc"><button type="button" class="btn" data-qa-cerrar>${esc(l.cancelar)}</button><button type="submit" class="btn pri" id="qaGuardar">${esc(l.guardar)}</button></div>
      </form>`;
      st.hoja = { tipo: t.id, marca: st.marca, regla: r, quitarNum: false };
      if (!d.open) d.showModal();
      (d.querySelector('input[name="qaQuien"]:checked') || d.querySelector('input[name="qaQuien"]'))?.focus();
    }
    async function guardarHoja(d) {
      const l = L(), h = st.hoja, msg = d.querySelector("#qaHojaMsg"), b = d.querySelector("#qaGuardar"); msg.hidden = true;
      const v = d.querySelector('input[name="qaQuien"]:checked')?.value ?? "";
      const num = d.querySelector("#qaNumero")?.value.trim() || "";
      let cuerpo;
      if (v === "") { if (!h.regla) { d.close(); return; } cuerpo = { quitar: true }; }
      else if (v === OTRA) { const n = d.querySelector("#qaNombre").value.trim(); if (!n) { msg.textContent = l.faltaNombre; msg.hidden = false; d.querySelector("#qaNombre").focus(); return; } cuerpo = { nombre: n }; }
      else cuerpo = { usuario_id: Number(v) };
      if (!cuerpo.quitar) { if (num) cuerpo.whatsapp = num; else if (h.quitarNum) cuerpo.whatsapp = ""; }
      b.disabled = true; const t0 = b.textContent; b.textContent = l.guardando;
      try { await o.llamar({ accion: "escalar_guardar", marca: h.marca, tipo: h.tipo, ...cuerpo }); st.Q = await o.llamar({ accion: "escalar_ver" }); d.close(); pintar();
        raiz.querySelector(`[data-qa-tipo="${h.tipo}"]`)?.focus(); }
      catch (x) { b.disabled = false; b.textContent = t0; msg.textContent = window.CWError ? CWError.texto(x) : x.message; msg.hidden = false; }
    }
    document.addEventListener("change", (e) => {
      const d = e.target.closest("#qaHoja"); if (!d || !st.hoja) return;
      if (e.target.name === "qaQuien") { d.querySelector("[data-qa-otra]").hidden = e.target.value !== OTRA; d.querySelector("[data-qa-wa]").hidden = e.target.value === ""; if (e.target.value === OTRA) d.querySelector("#qaNombre").focus(); }
    });
    document.addEventListener("click", (e) => {
      const d = e.target.closest("#qaHoja"); if (!d || !st.hoja) return;
      if (e.target.closest("[data-qa-cerrar]")) { d.close(); return; }
      const q = e.target.closest("[data-qa-quitar-num]"); if (q) { st.hoja.quitarNum = true; q.parentElement.innerHTML = `${i("chat")}<s>··${esc(fin2(st.hoja.regla?.whatsapp))}</s> · ${esc(L().numQuitado)}`; }
    });
    document.addEventListener("submit", (e) => { const d = e.target.closest("#qaHoja"); if (!d || !st.hoja) return; e.preventDefault(); guardarHoja(d); });

    raiz.addEventListener("click", async (e) => {
      const t = e.target.closest("button[data-qa-tipo]"); if (t) return abrirHoja(t.dataset.qaTipo);
      const m = e.target.closest("[data-qa-ir-marca]"); if (m) { st.marca = m.dataset.qaIrMarca; pintar(); raiz.querySelector("#qaMarca")?.focus(); return; }
      if (e.target.closest("[data-qa-reintentar]")) return recargar();
      const b = e.target.closest("#qaSw"); if (!b) return;
      const encender = b.getAttribute("aria-checked") !== "true", msg = raiz.querySelector("#qaSwMsg"); msg.hidden = true; b.disabled = true;
      try { await o.llamar({ accion: "escalar_ajustes", whatsapp: encender }); st.Q = await o.llamar({ accion: "escalar_ver" }); pintar(); }
      catch (x) { b.disabled = false; msg.textContent = window.CWError ? CWError.texto(x) : x.message; msg.hidden = false; }
    });
    raiz.addEventListener("change", async (e) => {
      if (e.target.id === "qaMarca") { st.marca = e.target.value; pintar(); raiz.querySelector("#qaMarca")?.focus(); return; }
      if (e.target.id !== "qaAprender" && e.target.id !== "qaHoras") return;
      try { await o.llamar({ accion: "escalar_ajustes", ...(e.target.id === "qaAprender" ? { aprender: e.target.value } : { seguimiento_horas: Number(e.target.value) }) }); st.Q = await o.llamar({ accion: "escalar_ver" }); }
      catch (x) { const msg = raiz.querySelector("#qaSwMsg"); msg.textContent = window.CWError ? CWError.texto(x) : x.message; msg.hidden = false; }
    });
    async function recargar() {
      const l = L();
      if (!st.Q) raiz.innerHTML = `<div class="tarjeta" data-nt><span class="cargando"></span>${esc(l.cargando)}</div>`;
      try { st.Q = await o.llamar({ accion: "escalar_ver" }); }
      catch (x) { raiz.innerHTML = `<div class="tarjeta aviso mal no-cargo" role="alert" data-nt><span>${esc(window.CWError ? CWError.texto(x, l.noCargo) : l.noCargo)}</span> <button class="btn chico" type="button" data-qa-reintentar>${esc(l.reintentar)}</button></div>`; return; }
      pintar();
    }
    return { recargar, pintar: () => (st.Q ? pintar() : recargar()), marca: (m) => { st.marca = m || ""; if (st.Q) pintar(); } };
  }

  // El panel de escucha cuando va solo: el mismo módulo en una ventana a pantalla completa.
  let vent = null;
  function ventana(o) {
    let d = document.getElementById("qaVentana");
    if (!d) { d = document.createElement("dialog"); d.id = "qaVentana"; d.className = "qa2-ventana"; d.innerHTML = `<div class="qa2-vcab"><button type="button" class="qa2-x" data-qa-vcerrar aria-label="Cerrar">${i("cerrar") || "×"}</button></div><div class="qa2-vcuerpo"></div>`;
      document.body.appendChild(d); d.addEventListener("click", (e) => { if (e.target.closest("[data-qa-vcerrar]")) d.close(); }); }
    if (!vent) vent = montar(d.querySelector(".qa2-vcuerpo"), o);
    d.showModal(); vent.recargar();
    return vent;
  }
  return { montar, ventana };
})();

// Quién atiende cada caso (Fase 6 · 4-dic-2026). Dentro del caso abierto:
//   · quién lo atiende (lo puso la regla de «Quién atiende» de Mi cuenta, o alguien tocó «Yo lo atiendo»);
//   · el aviso por WhatsApp al responsable (hoy apagado: se dice por qué);
//   · «¿Cómo se resolvió?»: lo cuenta quien lo atendió (aquí, o por WhatsApp con texto o audio cuando esté encendido);
//   · la lección para el asistente: se propone y se enseña con un toque (va a lo que el asistente sabe).
// Solo define funciones: usa el estado y las utilidades de la página (S, llamar, esc, ico, toastTxt, hace, pintar).
// Lo que escribe un cliente o un responsable es dato: todo pasa por esc().
"use strict";

const ESC = { caso: null, datos: null, cargando: false, form: null };
const ESC_TIPO = { queja_grave: "Queja grave", queja: "Queja", pregunta: "Pregunta que el chat no resolvió" };
const escPuede = () => (typeof CS === "undefined" || CS.yo?.puede_editar !== false);
// Dentro de Mi cuenta se abre Conexiones → Quién atiende; con el panel solo (MC1 · 10-dic), el mismo «Quién atiende» de Mi cuenta
// (assets/quien-atiende.js) en una ventana, con el enlace del panel. Si el módulo no cargó, se va a Mi cuenta.
function irAQuienAtiende() {
  try { if (window.parent !== window && typeof window.parent.ir === "function") { window.parent.ir("escalar"); return; } } catch (x) { /* otro origen */ }
  if (window.QuienAtiende && typeof llamar === "function") { QuienAtiende.ventana({ llamar: (c) => llamar(c), idioma: () => "es" }); return; }
  location.href = "../cuenta/#escalar";
}

function escWaTx(w) {
  if (!w) return "";
  const que = w.tipo === "seguimiento" ? "«¿Ya la atendiste?»" : "Aviso";
  if (w.estado === "enviado") return `${ico("celular")} ${que} por WhatsApp enviado ${w.enviado_en ? esc(hace(Date.parse(w.enviado_en))) : ""}`;
  if (w.estado === "pendiente") return `${ico("reloj")} ${que} por WhatsApp: sale en unos minutos`;
  if (w.estado === "fallo") return `${ico("aviso")} ${que} por WhatsApp no salió${w.motivo ? `: ${esc(w.motivo)}` : ""}`;
  return `${ico("pausa")} ${que} por WhatsApp apagado${w.motivo ? ` · ${esc(w.motivo)}` : ""}`;
}

// El bloque del caso. c = el caso; d = su escalamiento (o null si nadie lo tiene todavía).
function escHtml(c) {
  const d = ESC.caso === c.id ? ESC.datos : null, at = c.atiende, puede = escPuede();
  const quien = at?.nombre
    ? `<div class="esc-q"><span class="esc-av" aria-hidden="true">${esc(String(at.nombre).trim().slice(0, 1).toUpperCase())}</span><div><b id="escQuien">${esc(at.nombre)}</b><small>${at.como === "manual" ? "Lo tomó" : `Le toca por «${esc(ESC_TIPO[d?.tipo] || "este tipo de caso")}»${c.marca ? ` de ${esc(c.marca)}` : ""}`}${at.desde ? ` · ${esc(hace(Date.parse(at.desde)))}` : ""}</small></div>${puede && c.estado !== "resuelto" ? `<button class="lnk" data-esc="tomar" data-id="${c.id}">Lo atiendo yo</button>` : ""}</div>`
    : `<div class="esc-q sin"><span class="esc-av" aria-hidden="true">?</span><div><b id="escQuien">Nadie lo atiende todavía</b><small>Elige quién atiende cada tipo de problema y los casos nacen con su responsable.</small></div></div>
       <div class="esc-acc">${puede && c.estado !== "resuelto" ? `<button class="btn btn-verde" data-esc="tomar" data-id="${c.id}">${ico("persona")} Yo lo atiendo</button>` : ""}<button class="btn btn-claro" data-esc="config">${ico("ajustes")} Elegir quién atiende</button></div>`;
  const was = (d?.whatsapp || []).map((w) => `<div class="esc-wa ${esc(w.estado)}">${escWaTx(w)}</div>`).join("");
  const via = { whatsapp: "por WhatsApp", whatsapp_audio: "por WhatsApp, con un audio", panel: "en el panel" }[d?.respuesta_via] || "";
  const resp = d?.respuesta ? `<div class="esc-r"><small>${esc(d.respuesta_de || d.nombre || "Quien lo atendió")} contó ${via}${d.respondido_en ? ` · ${esc(hace(Date.parse(d.respondido_en)))}` : ""}${d.atendido === false ? " · todavía en proceso" : ""}</small><p>${esc(d.respuesta)}</p></div>` : "";
  const lec = d?.leccion_id
    ? `<div class="esc-ok">${ico("aprende")} <b>${esc(S.cuenta?.asistente || "El asistente")} ya lo aprendió.</b> Cuando ${esc(d.leccion?.cuando || "pase algo parecido")}: ${esc(d.leccion?.respuesta || "")}</div>`
    : d?.leccion && puede ? `<form class="esc-lec" data-esc-lec="${c.id}"><b>${ico("aprende")} Para la próxima vez</b><small>Revísala. Al enseñársela, ${esc(S.cuenta?.asistente || "el asistente")} la usa desde su siguiente respuesta.</small>
        <label>Cuando… <input name="cuando" maxlength="300" value="${esc(d.leccion.cuando)}"></label>
        <label>Debe responder… <textarea name="respuesta" rows="3" maxlength="700">${esc(d.leccion.respuesta)}</textarea></label>
        <div class="esc-acc"><button class="btn btn-verde" type="submit">${ico("check")} Enseñárselo</button><button class="btn btn-claro" type="button" data-esc="no-leccion" data-id="${c.id}">No, gracias</button></div><div class="esc-msg" role="status"></div></form>` : "";
  // «¿Cómo se resolvió?»: siempre a mano mientras no haya una respuesta de alguien que ya lo atendió.
  const abierto = ESC.form === c.id;
  const como = !puede ? "" : d?.respuesta && d.atendido !== false && !abierto ? `<button class="lnk" data-esc="abrir-como" data-id="${c.id}">Corregir lo que se contó</button>`
    : abierto || c.estado !== "abierto" || at ? `<form class="esc-como" data-esc-como="${c.id}"><label for="escComo"><b>¿Cómo se resolvió?</b></label><textarea id="escComo" name="texto" rows="3" maxlength="2000" placeholder="Ej.: La llamamos, le cambiamos el producto y le explicamos que los pedidos de la tarde llegan al día siguiente."></textarea>
        <small>Queda en el caso. Si sirve para otra vez, te proponemos una lección para ${esc(S.cuenta?.asistente || "el asistente")}. No pongas nombres ni teléfonos.</small>
        <div class="esc-acc"><button class="btn btn-verde" type="submit">Guardar</button><button class="btn btn-claro" type="submit" data-todavia="1">Todavía en proceso</button></div><div class="esc-msg" role="status"></div></form>`
    : `<button class="lnk" data-esc="abrir-como" data-id="${c.id}">Contar cómo se resolvió</button>`;
  return `<h2 style="margin:0 0 8px;font-size:14px;color:var(--g800)">Quién lo atiende</h2>${quien}${was}${resp}${lec}${como}${at ? `<button class="lnk esc-cfg" data-esc="config">Cambiar quién atiende siempre este tipo de caso</button>` : ""}`;
}
function escPintar(c) { const z = document.getElementById("escBox"); if (z && c) z.innerHTML = escHtml(c); }
// Al abrir el caso: lo que trajo «conversacion» (su escalamiento, recién leído).
function escAbrir(c, datos) { ESC.caso = c.id; ESC.datos = datos || null; ESC.form = null; escPintar(c); }

document.addEventListener("click", async (e) => {
  const b = e.target.closest("[data-esc]"); if (!b) return;
  const a = b.dataset.esc, id = Number(b.dataset.id), c = id ? S.casos.get(id) : null;
  if (a === "config") { irAQuienAtiende(); return; }
  if (a === "abrir-como" && c) { ESC.form = c.id; escPintar(c); document.getElementById("escComo")?.focus(); return; }
  if (a === "tomar" && c) {
    b.disabled = true;
    try { const r = await llamar({ accion: "caso_atender", caso: c.id }); c.atiende = r.atiende; if (c.tipo === "traspaso" && c.estado === "abierto") { c.estado = "en_proceso"; c.en_proceso_en = new Date().toISOString(); } if (ESC.caso === c.id && ESC.datos) ESC.datos.nombre = r.atiende.nombre; toastTxt(`Listo: lo atiende ${r.atiende.nombre}.`); pintar(); escPintar(c); }
    catch (x) { b.disabled = false; toastTxt(CWError.texto(x, "No se pudo guardar.")); }
    return;
  }
  if (a === "no-leccion" && c) {
    b.disabled = true;
    try { await llamar({ accion: "escalar_leccion", caso: c.id, descartar: true }); if (ESC.datos) ESC.datos.leccion = null; escPintar(c); }
    catch (x) { b.disabled = false; toastTxt(CWError.texto(x, "No se pudo guardar.")); }
  }
});
document.addEventListener("submit", async (e) => {
  const f = e.target.closest("form[data-esc-como], form[data-esc-lec]"); if (!f) return;
  e.preventDefault();
  const id = Number(f.dataset.escComo || f.dataset.escLec), c = S.casos.get(id), msg = f.querySelector(".esc-msg"), bt = e.submitter;
  const decir = (t) => { if (msg) msg.textContent = t; };
  if (!c) return;
  if (bt) bt.disabled = true;
  try {
    if (f.dataset.escComo) {
      const texto = f.texto.value.trim(), todavia = !!bt?.dataset.todavia;
      if (texto.length < 2) { decir("Cuéntanos qué pasó, aunque sea en una frase."); if (bt) bt.disabled = false; f.texto.focus(); return; }
      decir(todavia ? "Guardando…" : "Guardando y viendo si sirve para otra vez…");
      const r = await llamar({ accion: "escalar_responder", caso: c.id, texto, atendido: !todavia });
      const d = (await llamar({ accion: "conversacion", id: c.id })).escalamiento;
      ESC.datos = d || ESC.datos; ESC.form = null; escPintar(c);
      toastTxt(todavia ? "Anotado: todavía en proceso." : r.aprendida ? "Guardado. El asistente ya lo aprendió." : r.leccion ? "Guardado. Revisa la lección que te proponemos." : "Guardado en el caso.");
    } else {
      decir("Enseñándoselo…");
      await llamar({ accion: "escalar_leccion", caso: c.id, cuando: f.cuando.value, respuesta: f.respuesta.value });
      ESC.datos = { ...(ESC.datos || {}), leccion_id: 1, leccion: { cuando: f.cuando.value.trim(), respuesta: f.respuesta.value.trim() } }; escPintar(c);
      toastTxt("Listo: el asistente ya lo sabe. Lo ves en «Aprende».");
    }
  } catch (x) { decir(CWError.texto(x, "No se pudo guardar. Inténtalo otra vez.")); if (bt) bt.disabled = false; }
});

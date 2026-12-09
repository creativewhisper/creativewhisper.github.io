// «Entrenar al Concierge» (8-dic-2026), dentro de la pestaña Aprende.
// Contexto (lo que debe saber ahora, con vigencia), correcciones (lo que no debe volver a hacer o debe hacer siempre), la lista de lo aprendido
// (quién lo puso y cuándo, para editar o quitar) y «Probar». Se aplica desde la siguiente conversación: WhatsApp, chat de la web y llamada.
// Quien solo lee ve todo y puede probar, pero no cambia nada (el servidor también lo impide).
const ENT = { d: null, cargando: false, error: false, prueba: [], probando: false, edit: null, msg: null };
const hoyISO = () => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Guayaquil" }).format(new Date());
const EJ_CORR = ["No ofrezca precios por el chat: invite a hablar con un asesor.", "Siempre pida la placa del vehículo para las citas de taller.", "No prometa fechas de entrega."];
async function cargarEntrenar(silencio) {
  if (ENT.cargando) return; ENT.cargando = true; ENT.error = false; if (!silencio) pintarEntrenar();
  try { ENT.d = await llamar({ accion: "entrenar_ver" }); } catch (e) { ENT.error = true; }
  ENT.cargando = false; pintarEntrenar();
}
function filaEnt(x, puede) {
  const T = { contexto: ["Contexto", "ctx"], correccion: ["Corrección", "cor"], respuesta: ["Respuesta enseñada", "res"] }[x.tipo];
  const vig = x.vigente_hasta ? (x.vencida ? `<span class="tag ent-venc">venció el ${esc(x.vigente_hasta.split("-").reverse().join("/"))}</span>` : `<span>vale hasta el ${esc(x.vigente_hasta.split("-").reverse().join("/"))}</span>`) : "";
  const cuerpo = x.tipo === "respuesta" ? `<b>Cuando</b> ${esc(x.titulo)}<br><b>responde:</b> ${esc(x.texto)}` : x.tipo === "contexto" ? `<b>${esc(x.titulo)}</b><br>${esc(x.texto)}` : `${esc(x.texto)}`;
  return `<div class="ent-fila ${T[1]}" data-ent-id="${x.id}"><div class="ent-cuerpo"><span class="tag ent-${T[1]}">${T[0]}</span>${x.ejemplo ? `<span class="tag ejemplo">ejemplo</span>` : ""}<p>${cuerpo}</p>
    <small>${x.por ? `Lo puso ${esc(x.por)} · ` : ""}${esc(fechaDia(Date.parse(x.creado)))} ${vig}</small></div>
    ${puede ? `<div class="ent-acc">${x.tipo !== "respuesta" ? `<button class="btn btn-claro" data-ent="editar" data-id="${x.id}">Editar</button>` : ""}<button class="btn btn-claro" data-ent="quitar" data-id="${x.id}">Quitar</button></div>` : ""}</div>`;
}
function pintarEntrenar() {
  const el = $("#entrenarBox"); if (!el) return;
  const asis = S.cuenta?.asistente || "el asistente", d = ENT.d;
  if (!d) { el.innerHTML = `<div class="caja"><h2><span class="ic">${ico("aprende")}</span>Entrenar a ${esc(asis)}</h2><div class="vacio">${ENT.error ? `No se pudo cargar. <button class="lnk" data-ent="recargar">Reintentar</button>` : "Cargando…"}</div></div>`; return; }
  const puede = d.puede_editar, ed = ENT.edit ? [...d.contexto, ...d.correcciones].find((x) => x.id === ENT.edit) : null;
  const dis = puede ? "" : "disabled";
  const todo = [...d.contexto, ...d.correcciones, ...d.respuestas].sort((a, b) => Date.parse(b.actualizado || b.creado) - Date.parse(a.actualizado || a.creado));
  el.innerHTML = `<div class="caja ent"><h2><span class="ic">${ico("aprende")}</span>Entrenar a ${esc(asis)} <span class="d">se aplica desde la siguiente conversación: WhatsApp, chat de la web y llamadas</span></h2>
    ${puede ? "" : `<p class="c-nota">${ico("candado") || ""} Tu acceso es solo de lectura: puedes ver y probar, pero no cambiar.</p>`}
    ${ENT.msg ? `<p class="ent-msg ${ENT.msg.error ? "mal" : "bien"}" role="status">${esc(ENT.msg.t)}</p>` : ""}
    <div class="ent-dos">
      <form class="ent-form" id="entCtx" data-tipo="contexto"><h3>${ico("libro")} Contexto: lo que debe saber ahora</h3>
        <p class="f-ayuda">Horarios especiales, eventos, promociones ya aprobadas. Solo lo que sea verdad: ${esc(asis)} lo dirá tal cual.</p>
        <label>Título corto<input name="titulo" maxlength="120" placeholder="Ej.: Horario de la sede el 24 de diciembre" ${dis} value="${esc(ed?.tipo === "contexto" ? ed.titulo : "")}"></label>
        <label>Lo que debe saber<textarea name="texto" rows="3" maxlength="700" placeholder="Ej.: El taller atiende hasta las 13:00." ${dis}>${esc(ed?.tipo === "contexto" ? ed.texto : "")}</textarea></label>
        <label>Vale hasta (opcional)<input type="date" name="hasta" min="${hoyISO()}" ${dis} value="${esc(ed?.tipo === "contexto" ? ed.vigente_hasta || "" : "")}"></label>
        <div class="ent-botones"><button class="btn btn-verde" type="submit" ${dis}>${ed?.tipo === "contexto" ? "Guardar cambios" : "Guardar contexto"}</button>${ed?.tipo === "contexto" ? `<button class="btn btn-claro" type="button" data-ent="cancelar">Cancelar</button>` : ""}</div></form>
      <form class="ent-form" id="entCor" data-tipo="correccion"><h3>${ico("megafono")} Corrección: qué no debe volver a hacer</h3>
        <p class="f-ayuda">Escríbele como a una persona del equipo: «no vuelva a…» o «siempre…». La cumple en toda conversación nueva.</p>
        <label>Qué debe o no debe hacer<textarea name="texto" rows="4" maxlength="700" placeholder="Ej.: No ofrezca precios por el chat." ${dis}>${esc(ed?.tipo === "correccion" ? ed.texto : "")}</textarea></label>
        ${puede && !ed ? `<div class="ent-ej">${EJ_CORR.map((t) => `<button type="button" class="chip" data-ent="ejemplo" data-t="${esc(t)}">${esc(t)}</button>`).join("")}</div>` : ""}
        <div class="ent-botones"><button class="btn btn-verde" type="submit" ${dis}>${ed?.tipo === "correccion" ? "Guardar cambios" : "Guardar corrección"}</button>${ed?.tipo === "correccion" ? `<button class="btn btn-claro" type="button" data-ent="cancelar">Cancelar</button>` : ""}</div></form>
    </div>
    <h3 class="ent-h">${ico("check")} Lo que ${esc(asis)} tiene aprendido <span class="d">${fmt(todo.length)}</span></h3>
    <div class="ent-lista">${todo.map((x) => filaEnt(x, puede)).join("") || `<div class="vacio">Todavía no le has enseñado nada. Empieza con una nota de contexto o una corrección.</div>`}</div>
    <h3 class="ent-h">${ico("chat")} Probar a ${esc(asis)} <span class="d">no abre casos ni se guarda en el panel</span></h3>
    <div class="ent-prueba"><div class="ent-chat" id="entChat" aria-live="polite">${ENT.prueba.map((m) => `<div class="bu ${m.role === "user" ? "v" : "a"}"><span class="quien">${m.role === "user" ? (window.Usted?.activo ? "Usted" : "Tú") : esc(asis)}</span>${typeof formatoWA === "function" ? formatoWA(m.content) : esc(m.content)}</div>`).join("") || `<div class="vacio">Escríbele algo, por ejemplo lo que preguntaría un cliente, y mira cómo responde con lo que le enseñaste.</div>`}${ENT.probando ? `<div class="bu a"><span class="quien">${esc(asis)}</span>…</div>` : ""}</div>
      <form id="entProbar" class="ent-envio"><input name="m" maxlength="600" autocomplete="off" placeholder="Escribe como si fueras un cliente…" ${ENT.probando ? "disabled" : ""}><button class="btn btn-lima" type="submit" ${ENT.probando ? "disabled" : ""}>Enviar</button>${ENT.prueba.length ? `<button class="btn btn-claro" type="button" data-ent="limpiar">Borrar</button>` : ""}</form></div></div>`;
  const c = $("#entChat"); if (c) c.scrollTop = c.scrollHeight;
}
function msgEnt(t, error) { ENT.msg = { t, error: !!error }; pintarEntrenar(); clearTimeout(msgEnt.t); msgEnt.t = setTimeout(() => { ENT.msg = null; pintarEntrenar(); }, 4500); }
async function guardarEnt(form) {
  const f = new FormData(form), tipo = form.dataset.tipo;
  const cuerpo = { accion: "entrenar_guardar", tipo, texto: f.get("texto"), ...(tipo === "contexto" ? { titulo: f.get("titulo"), vigente_hasta: f.get("hasta") || null } : {}), ...(ENT.edit ? { id: ENT.edit } : {}) };
  const b = form.querySelector('button[type="submit"]'); b.disabled = true;
  try { await llamar(cuerpo); ENT.edit = null; await cargarEntrenar(true); msgEnt(tipo === "contexto" ? "Listo: ya lo sabe desde la siguiente conversación." : "Listo: la cumple desde la siguiente conversación."); }
  catch (e) { msgEnt(CWError.texto(e, "No se pudo guardar. Inténtalo otra vez."), true); }
}
document.addEventListener("submit", async (e) => {
  const f = e.target;
  if (f.id === "entCtx" || f.id === "entCor") { e.preventDefault(); e.stopPropagation(); guardarEnt(f); }
  if (f.id === "entProbar") {
    e.preventDefault(); e.stopPropagation();
    const m = String(new FormData(f).get("m") || "").trim(); if (!m || ENT.probando) return;
    ENT.prueba.push({ role: "user", content: m }); ENT.probando = true; pintarEntrenar();
    try { const r = await llamar({ accion: "entrenar_probar", mensajes: ENT.prueba }); ENT.prueba.push({ role: "assistant", content: r.respuesta || "(sin respuesta)" }); }
    catch (er) { ENT.prueba.pop(); msgEnt(CWError.texto(er, "No pudo responder ahora. Inténtalo otra vez."), true); }
    ENT.probando = false; pintarEntrenar(); $("#entProbar input")?.focus();
  }
}, true);
document.addEventListener("click", async (e) => {
  const b = e.target.closest("[data-ent]"); if (!b) return;
  e.stopPropagation(); const a = b.dataset.ent;
  if (a === "recargar") return cargarEntrenar();
  if (a === "cancelar") { ENT.edit = null; return pintarEntrenar(); }
  if (a === "limpiar") { ENT.prueba = []; return pintarEntrenar(); }
  if (a === "ejemplo") { const t = $("#entCor textarea"); if (t) { t.value = b.dataset.t; t.focus(); } return; }
  if (a === "editar") { ENT.edit = Number(b.dataset.id); pintarEntrenar(); (document.querySelector(ENT.d && [...ENT.d.correcciones].some((x) => x.id === ENT.edit) ? "#entCor" : "#entCtx") || document.body).scrollIntoView({ behavior: "smooth", block: "center" }); return; }
  if (a === "quitar") {
    if (!b.dataset.seguro) { b.dataset.seguro = "1"; b.textContent = "¿Quitarlo? Toca otra vez"; return; }
    b.disabled = true;
    try { await llamar({ accion: "entrenar_archivar", id: Number(b.dataset.id) }); await cargarEntrenar(true); msgEnt("Quitado: deja de aplicarse desde la siguiente conversación."); }
    catch (er) { msgEnt(CWError.texto(er, "No se pudo quitar. Inténtalo otra vez."), true); }
  }
}, true);

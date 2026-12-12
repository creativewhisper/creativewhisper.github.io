/* Piezas que se pasaron de su fecha sin aprobar (V1 · 11-dic-2026, pedido de Matías: «¿Qué pasa con los posts que pasan del día
   de publicación sin ser aprobados?»). Lo usan Studio (Aprobar), Mi cuenta (Contenido) y cualquier pantalla que apruebe.
   Reglas (las cumple el servidor, panel-cliente; aquí solo se pregunta bien):
     · Una vencida no sale sola ni se publica de golpe al aprobarla: se aprueba con una fecha nueva (viene una sugerida: el próximo
       hueco libre de esa marca en su red) o con «Publicar ya», que siempre pide confirmación.
     · Salen de la lista de la semana y quedan juntas, plegadas, en «Se pasó su fecha (N)», con Reprogramar, Publicar ya y Descartar.
     · Si su texto habla de un día o un evento que ya pasó, se marca «Fecha vencida en el texto» y se ofrece Recrear o Descartar.
   Uso: Vencidas.grupoHtml(lista, o) → HTML; Vencidas.enlazar({ reprogramar, publicarYa, descartar, recrear, abrir, todas }) una vez por
   pintada; Vencidas.antesDeAprobar(piezas) → { fechas } | { publicar_ya } | {} | null antes de mandar «aprobar»; y
   Vencidas.conRespuesta(r, reenviar) después, por si el servidor devuelve «necesitan_fecha» (p. ej. «Aprobar el día»).
   Todo lo que viene del servidor se escribe escapado. Sin ventanas del navegador. */
"use strict";
window.Vencidas = (() => {
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const EN = () => window.CWIdioma?.idioma === "en";
  const UD = () => !EN() && (!!window.Usted?.activo || window.VENCIDAS_TRATO === "usted");   // la app de gerencia (bosco) es de usted
  // Cada texto va escrito de tú, de usted y en inglés (no depende del convertidor).
  const tx = (tu, ud, en) => (EN() ? en : UD() ? ud : tu);
  const Q = 5 * 3600_000;
  const PEND = (p) => ["por_revisar", "ajuste"].includes(p?.estado) && !p?.prueba;
  // (12-dic · demo) Pedido de Matías: «En la demo quiero que se vea todo el contenido que se ha hecho como listo para aprobar…
  // el que ya se pasó la fecha, que igual se muestre. Y que no se pierda.» En una cuenta de demostración no hay vencidas: nada
  // se publica, así que todo lo hecho se ve «Por aprobar», con su fecha, y se aprueba sin pedir fecha nueva. Cada página dice
  // si la cuenta es de demostración con Vencidas.siDemo(() => …).
  let demoFn = () => false;
  const enDemo = () => { try { return !!demoFn(); } catch (x) { return false; } };
  const siDemo = (fn) => { demoFn = typeof fn === "function" ? fn : () => !!fn; };
  const es = (p) => !enDemo() && PEND(p) && (!!p.vencida || (!!p.programar_en && Date.parse(p.programar_en) <= Date.now()));
  const separar = (ps) => { const v = [], r = []; for (const p of ps || []) (es(p) ? v : r).push(p); return { vencidas: v, resto: r }; };
  const conConfirmar = (p) => (p.confirmar || []).length > 0 || /\[confirmar/i.test(typeof p.texto === "string" ? p.texto : "");
  const sinImagen = (p) => Array.isArray(p.slides) && !p.slides.filter(Boolean).length && !p.video && !p.video_url;
  const aprobable = (p) => !conConfirmar(p) && !sinImagen(p);
  const textoV = (p) => p?.texto_vencido || p?.vencida?.texto || null;
  // Si el servidor todavía no manda la sugerencia: mañana (o el primer día que deje media hora) a su misma hora.
  function sugerencia(p) {
    if (p?.sugerencia) return p.sugerencia;
    if (p?.vencida?.sugerencia) return p.vencida.sugerencia;
    const h = p?.programar_en ? new Date(Date.parse(p.programar_en) - Q).toISOString().slice(11, 16) : "19:00";
    for (let k = 0; k < 3; k++) { const d = new Date(Date.now() - Q + k * 864e5).toISOString().slice(0, 10), iso = new Date(`${d}T${h}:00-05:00`).toISOString(); if (Date.parse(iso) > Date.now() + 30 * 60000) return iso; }
    return new Date(Date.now() + 864e5).toISOString();
  }
  const loc = () => (EN() ? "en-US" : "es-EC");
  const cuando = (iso) => { try { const d = new Date(iso); return `${d.toLocaleDateString(loc(), { weekday: "short", day: "numeric", month: "short", timeZone: "America/Guayaquil" }).replace(EN() ? /$^/ : /,/g, "")} · ${d.toLocaleTimeString("es-EC", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "America/Guayaquil" })}`; } catch (x) { return ""; } };
  const local = (ms) => new Date(ms - new Date(ms).getTimezoneOffset() * 60000).toISOString().slice(0, 16);   // para <input type="datetime-local"> (hora de este dispositivo)
  const ICO = `<svg class="vc-i" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm0 18a8 8 0 1 1 0-16 8 8 0 0 1 0 16Zm.75-13h-1.5v6.06l5.02 3.01.76-1.24-4.28-2.55Z"/></svg>`;
  const tipo = (p) => (p.clase === "historia" || p.formato === "Historia" ? tx("Historia", "Historia", "Story") : p.clase === "reel" ? "Reel" : tx("Publicación", "Publicación", "Post"));
  const norm = (p) => ({ id: Number(p.id), titulo: p.titulo || "", marca: p.marca || null, programar_en: p.vencida?.desde || p.programar_en, sugerencia: sugerencia(p), texto: textoV(p), aprobable: p.texto_vencido !== undefined ? true : aprobable(p) });

  // ---------- El grupo plegado ----------
  let abierto = false;
  try { abierto = sessionStorage.getItem("cw-vencidas-abierto") === "1"; } catch (x) { /* sin almacenamiento */ }
  const abrirGrupo = (si) => { abierto = !!si; try { sessionStorage.setItem("cw-vencidas-abierto", abierto ? "1" : "0"); } catch (x) { /* sin almacenamiento */ } };
  function tarjeta(p, o) {
    const img = (p.slides || []).filter(Boolean)[0] || "", tv = textoV(p), nota = p.vencida?.nota, conf = conConfirmar(p), puede = o.puede !== false;
    const marca = p.marca ? `${esc(p.marca)} · ` : "";
    const avisos = [
      nota ? `<p class="vc-aviso vc-devuelta">${tx("Estaba aprobada y no salió a tiempo: no la publicamos tarde.", "Estaba aprobada y no salió a tiempo: no la publicamos tarde.", "It was approved but did not go out on time: we don't publish late.")}</p>` : "",
      tv ? `<p class="vc-aviso vc-txt" data-vc-txt><b>${tx("Fecha vencida en el texto", "Fecha vencida en el texto", "Expired date in the text")}:</b> «${esc(tv.frase)}». ${tx("Mejor recrearla o descartarla.", "Mejor recrearla o descartarla.", "Better to remake or discard it.")}</p>` : "",
      conf ? `<p class="vc-aviso">${tx("Tiene un dato por confirmar: corrígelo antes de aprobarla.", "Tiene un dato por confirmar: corríjalo antes de aprobarla.", "It has a detail to confirm: fix it before approving.")}</p>` : "",
    ].join("");
    const b = (acc, texto, cl = "") => `<button type="button" class="vc-btn ${cl}" data-vc-acc="${acc}" data-vc-id="${Number(p.id)}">${texto}</button>`;
    const botones = !puede ? "" : tv
      ? (o.recrear ? b("recrear", tx("Recrear", "Recrear", "Remake"), "pri") : "") + b("descartar", tx("Descartar", "Descartar", "Discard"), "peligro") + b("reprogramar", tx("Reprogramar igual", "Reprogramar igual", "Reschedule anyway"), "fantasma")
      : b("reprogramar", `${tx("Reprogramar", "Reprogramar", "Reschedule")} <small>${esc(cuando(sugerencia(p)))}</small>`, "pri") + (aprobable(p) && o.aprueba !== false ? b("ya", tx("Publicar ya", "Publicar ya", "Publish now")) : "") + b("descartar", tx("Descartar", "Descartar", "Discard"), "peligro");
    return `<article class="vc-p ${tv ? "con-txt" : ""}" data-vc="${Number(p.id)}">
      <button type="button" class="vc-img" data-vc-acc="abrir" data-vc-id="${Number(p.id)}" aria-label="${esc(tx("Abrir grande", "Abrir grande", "Open large") + ": " + (p.titulo || ""))}">${img ? `<img src="${esc(img)}" alt="" loading="lazy" decoding="async">` : `<span>${esc(tipo(p))}</span>`}</button>
      <div class="vc-c"><b class="vc-tit">${esc(p.titulo || "")}</b><span class="vc-m">${marca}${esc(tipo(p))} · ${tx("Era para el", "Era para el", "Was due")} ${esc(cuando(p.vencida?.desde || p.programar_en))}</span>${avisos}<div class="vc-b">${botones}</div></div></article>`;
  }
  // o: { puede, aprueba, recrear, verbo(es, en) }
  function grupoHtml(lista, o = {}) {
    const ls = [...(lista || [])].sort((a, b) => String(a.programar_en || "").localeCompare(String(b.programar_en || "")) || a.id - b.id);
    if (!ls.length) return "";
    const n = ls.length, ap = ls.filter((p) => aprobable(p) && !textoV(p)).length, conTxt = ls.filter((p) => textoV(p)).length;
    const verbo = o.verbo || ((es) => es);
    return `<details class="vc" data-vc-grupo ${abierto ? "open" : ""}><summary><span class="vc-ic">${ICO}</span><span class="vc-s"><b>${tx("Se pasó su fecha", "Se pasó su fecha", "Past their date")} (${n})</b>
        <span class="vc-sub">${n === 1 ? tx("No sale sola ni se publica tarde. Elige una fecha nueva, publícala ya o descártala.", "No sale sola ni se publica tarde. Elija una fecha nueva, publíquela ya o descártela.", "It won't go out on its own or late. Pick a new date, publish it now or discard it.")
          : tx("No salen solas ni se publican tarde. Elige una fecha nueva, publícalas ya o descártalas.", "No salen solas ni se publican tarde. Elija una fecha nueva, publíquelas ya o descártelas.", "They won't go out on their own or late. Pick a new date, publish them now or discard them.")}${conTxt ? ` <i>${conTxt === 1 ? tx("1 con fecha vencida en el texto.", "1 con fecha vencida en el texto.", "1 with an expired date in the text.") : tx(`${conTxt} con fecha vencida en el texto.`, `${conTxt} con fecha vencida en el texto.`, `${conTxt} with an expired date in the text.`)}</i>` : ""}</span></span><span class="vc-flecha" aria-hidden="true">▾</span></summary>
      ${o.puede !== false && ap > 1 && o.aprueba !== false ? `<div class="vc-todas"><button type="button" class="vc-btn pri" data-vc-acc="todas">${esc(verbo("Aprobar con fecha nueva", "Approve with a new date"))} (${ap})</button><span>${tx("Te mostramos la fecha sugerida de cada una antes de aprobar.", "Le mostramos la fecha sugerida de cada una antes de aprobar.", "We show you each suggested date before approving.")}</span></div>` : ""}
      <div class="vc-lista">${ls.map((p) => tarjeta(p, o)).join("")}</div></details>`;
  }

  // ---------- Ventanas (sin las del navegador) ----------
  function ventana({ titulo, cuerpo, botones, clase = "" }) {
    return new Promise((ok) => {
      let d = document.getElementById("vcDialogo");
      if (!d) { d = document.createElement("dialog"); d.id = "vcDialogo"; document.body.appendChild(d); }
      d.className = `vc-dialogo ${clase}`;
      d.innerHTML = `<form method="dialog"><h3>${esc(titulo)}</h3><div class="vc-d-c">${cuerpo}</div><div class="vc-d-b">${botones.map((b) => `<button type="submit" class="vc-btn ${b.pri ? "pri" : ""} ${b.clase || ""}" value="${esc(b.valor)}" ${b.valor === "cancelar" ? "formnovalidate" : ""}>${esc(b.texto)}</button>`).join("")}</div></form>`;
      let leido = null;
      d.querySelector("form").addEventListener("submit", (e) => { const v = e.submitter?.value || ""; leido = { valor: v, campos: [...d.querySelectorAll("[data-vc-campo]")].map((c) => ({ id: Number(c.dataset.vcCampo), valor: c.value, si: c.type === "checkbox" ? c.checked : true, tipo: c.type })) }; });
      const fin = () => { d.removeEventListener("close", fin); ok(leido && leido.valor && leido.valor !== "cancelar" ? leido : null); };
      d.returnValue = ""; d.addEventListener("close", fin);
      d.addEventListener("click", (e) => { if (e.target === d) d.close("cancelar"); }, { once: true });
      d.showModal();
    });
  }
  // Una sola pieza: la fecha nueva (con la sugerida puesta). → { iso, aprobar } o null
  async function pedirFecha(p, o = {}) {
    const n = norm(p), min = local(Date.now() + 15 * 60000), puedeAprobar = o.aprueba !== false && n.aprobable && aprobable(p);
    const r = await ventana({ titulo: tx("Elegir la fecha nueva", "Elegir la fecha nueva", "Choose the new date"),
      cuerpo: `<p><b>${esc(n.titulo)}</b><br><span class="vc-gris">${tx("Era para el", "Era para el", "Was due")} ${esc(cuando(n.programar_en))}</span></p>
        <label class="vc-l">${tx("Nueva fecha y hora", "Nueva fecha y hora", "New date and time")}<input type="datetime-local" data-vc-campo="${n.id}" value="${local(Date.parse(n.sugerencia))}" min="${min}" required></label>
        <p class="vc-gris">${tx("Sugerida", "Sugerida", "Suggested")}: <b>${esc(cuando(n.sugerencia))}</b> · ${n.marca ? tx(`el próximo hueco libre de ${esc(n.marca)} en sus redes.`, `el próximo hueco libre de ${esc(n.marca)} en sus redes.`, `the next free slot for ${esc(n.marca)} on its networks.`) : tx("el próximo hueco libre en tus redes.", "el próximo hueco libre en sus redes.", "the next free slot on your networks.")}</p>
        ${n.texto ? `<p class="vc-aviso vc-txt"><b>${tx("Fecha vencida en el texto", "Fecha vencida en el texto", "Expired date in the text")}:</b> «${esc(n.texto.frase)}». ${tx("Aunque cambies la fecha, el texto seguirá diciendo eso.", "Aunque cambie la fecha, el texto seguirá diciendo eso.", "Even with a new date, the text will still say that.")}</p>` : ""}
        ${puedeAprobar ? "" : `<p class="vc-gris">${conConfirmar(p) ? tx("Tiene un dato por confirmar: se guarda la fecha y la apruebas después.", "Tiene un dato por confirmar: se guarda la fecha y la aprueba después.", "It has a detail to confirm: the date is saved and you approve it later.") : tx("Se guarda la fecha; la aprueba quien aprueba en tu cuenta.", "Se guarda la fecha; la aprueba quien aprueba en su cuenta.", "The date is saved; your account's approver approves it.")}</p>`}`,
      botones: [{ valor: "cancelar", texto: tx("Cancelar", "Cancelar", "Cancel") }, { valor: "fecha", texto: tx("Solo cambiar la fecha", "Solo cambiar la fecha", "Only change the date"), pri: !puedeAprobar },
        ...(puedeAprobar ? [{ valor: "aprobar", texto: (o.verbo || ((es) => es))("Aprobar para esa fecha", "Approve for that date"), pri: true }] : [])] });
    if (!r) return null;
    const v = r.campos[0]?.valor, ms = Date.parse(v);
    if (!v || !Number.isFinite(ms)) return null;
    if (ms < Date.now() + 10 * 60000) { o.aviso?.(tx("Elige una hora de al menos 15 minutos desde ahora.", "Elija una hora de al menos 15 minutos desde ahora.", "Pick a time at least 15 minutes from now.")); return null; }
    return { iso: new Date(ms).toISOString(), aprobar: r.valor === "aprobar" };
  }
  // «Publicar ya» siempre se confirma. → true o false
  async function confirmarYa(lista) {
    const ls = (lista || []).map(norm);
    const r = await ventana({ titulo: ls.length === 1 ? tx("¿Publicarla ya?", "¿Publicarla ya?", "Publish it now?") : tx(`¿Publicar ya estas ${ls.length}?`, `¿Publicar ya estas ${ls.length}?`, `Publish these ${ls.length} now?`), clase: "vc-ya",
      cuerpo: `<p>${ls.length === 1 ? tx("Sale en los próximos minutos en tus redes conectadas, aunque su fecha ya pasó. Una vez publicada no se puede deshacer desde aquí.", "Sale en los próximos minutos en sus redes conectadas, aunque su fecha ya pasó. Una vez publicada no se puede deshacer desde aquí.", "It goes out in the next few minutes on your connected networks, even though its date has passed. Once published it can't be undone from here.")
        : tx("Salen en los próximos minutos en tus redes conectadas, aunque su fecha ya pasó. Una vez publicadas no se puede deshacer desde aquí.", "Salen en los próximos minutos en sus redes conectadas, aunque su fecha ya pasó. Una vez publicadas no se puede deshacer desde aquí.", "They go out in the next few minutes on your connected networks, even though their date has passed. Once published it can't be undone from here.")}</p>
        <ul class="vc-ul">${ls.slice(0, 8).map((p) => `<li>${esc(p.titulo)}</li>`).join("")}${ls.length > 8 ? `<li>${tx(`y ${ls.length - 8} más`, `y ${ls.length - 8} más`, `and ${ls.length - 8} more`)}</li>` : ""}</ul>`,
      botones: [{ valor: "cancelar", texto: tx("Cancelar", "Cancelar", "Cancel") }, { valor: "ya", texto: tx("Publicar ya", "Publicar ya", "Publish now"), pri: true }] });
    return !!r;
  }
  // Varias a la vez (o lo que devolvió el servidor): cada una con su fecha sugerida; las que tienen fecha vencida en el texto van
  // sin marcar. → { fechas: { id: iso } } | { publicar_ya: [ids] } | null
  async function pedirFechas(lista, o = {}) {
    const ls = (lista || []).map(norm); if (!ls.length) return null;
    const min = local(Date.now() + 15 * 60000), verbo = o.verbo || ((es) => es);
    const r = await ventana({ titulo: ls.length === 1 ? tx("Esta pieza ya pasó su fecha", "Esta pieza ya pasó su fecha", "This piece is past its date") : tx(`${ls.length} piezas ya pasaron su fecha`, `${ls.length} piezas ya pasaron su fecha`, `${ls.length} pieces are past their date`), clase: "vc-varias",
      cuerpo: `<p>${tx("No las publicamos con la fecha vieja. Salen en estas fechas nuevas (puedes cambiarlas):", "No las publicamos con la fecha vieja. Salen en estas fechas nuevas (puede cambiarlas):", "We don't publish them with the old date. They go out on these new dates (you can change them):")}</p>
        <div class="vc-filas">${ls.map((p) => `<div class="vc-fila ${p.texto ? "con-txt" : ""}"><label class="vc-chk"><input type="checkbox" data-vc-campo="${p.id}" ${p.texto ? "" : "checked"} aria-label="${esc(tx("Incluir", "Incluir", "Include") + ": " + p.titulo)}"></label>
          <div class="vc-f-t"><b>${esc(p.titulo)}</b><span class="vc-gris">${tx("Era para el", "Era para el", "Was due")} ${esc(cuando(p.programar_en))}</span>${p.texto ? `<span class="vc-aviso vc-txt">${tx("Fecha vencida en el texto", "Fecha vencida en el texto", "Expired date in the text")}: «${esc(p.texto.frase)}». ${tx("Mejor recrearla o descartarla.", "Mejor recrearla o descartarla.", "Better to remake or discard it.")}</span>` : ""}</div>
          <input type="datetime-local" data-vc-campo="${p.id}" value="${local(Date.parse(p.sugerencia))}" min="${min}" aria-label="${esc(tx("Fecha nueva", "Fecha nueva", "New date") + ": " + p.titulo)}"></div>`).join("")}</div>`,
      botones: [{ valor: "cancelar", texto: tx("Cancelar", "Cancelar", "Cancel") }, { valor: "ya", texto: tx("Publicar ya", "Publicar ya", "Publish now"), clase: "fantasma" }, { valor: "fechas", texto: verbo("Aprobar con estas fechas", "Approve with these dates"), pri: true }] });
    if (!r) return null;
    const marcadas = new Set(r.campos.filter((c) => c.tipo === "checkbox" && c.si).map((c) => c.id));
    if (!marcadas.size) { o.aviso?.(tx("No elegiste ninguna.", "No eligió ninguna.", "You didn't choose any.")); return null; }
    if (r.valor === "ya") return (await confirmarYa(ls.filter((p) => marcadas.has(p.id)))) ? { publicar_ya: [...marcadas] } : null;
    const fechas = {};
    for (const c of r.campos) if (c.tipo !== "checkbox" && marcadas.has(c.id)) { const ms = Date.parse(c.valor); if (Number.isFinite(ms)) fechas[c.id] = new Date(ms).toISOString(); }
    if (Object.values(fechas).some((v) => Date.parse(v) < Date.now() + 10 * 60000)) { o.aviso?.(tx("Cada fecha tiene que ser de al menos 15 minutos desde ahora.", "Cada fecha tiene que ser de al menos 15 minutos desde ahora.", "Each date must be at least 15 minutes from now.")); return null; }
    return Object.keys(fechas).length ? { fechas } : null;
  }
  // Antes de aprobar: si entre las piezas hay vencidas, se pregunta. → {} (nada que preguntar) | { fechas } | { publicar_ya } | null (canceló)
  async function antesDeAprobar(piezas, o = {}) {
    const vs = (piezas || []).filter(es);
    if (!vs.length) return {};
    return await pedirFechas(vs, o);
  }
  // Después: el servidor manda «necesitan_fecha» si algo se pasó de su fecha (p. ej. «Aprobar el día» con una pieza de hace una
  // hora). Se pregunta y se reenvía solo eso. Los «rechazados» de esas piezas no se muestran como error.
  async function conRespuesta(r, reenviar, o = {}) {
    const nf = r?.necesitan_fecha || []; if (!nf.length) return r;
    const ids = new Set(nf.map((x) => Number(x.id)));
    const base = { ...r, rechazados: (r.rechazados || []).filter((x) => !ids.has(Number(x.id))) };
    const d = await pedirFechas(nf, o);
    if (!d) return { ...base, sin_fecha: nf.length };
    const r2 = await reenviar({ aprobar: d.publicar_ya || Object.keys(d.fechas).map(Number), ...d });
    return { ...base, aprobados: (base.aprobados || 0) + (r2?.aprobados || 0), propuestos: base.propuestos ?? r2?.propuestos, rechazados: [...base.rechazados, ...((r2?.rechazados) || [])], publicadas_ya: (d.publicar_ya || []).length };
  }

  // ---------- Botones del grupo ----------
  let H = {};
  function enlazar(handlers) { H = handlers || {}; }
  document.addEventListener("click", (e) => {
    const b = e.target.closest?.("[data-vc-acc]"); if (!b) return;
    const acc = b.dataset.vcAcc, id = Number(b.dataset.vcId), p = (H.piezas ? H.piezas() : []).find((x) => Number(x.id) === id);
    e.preventDefault();
    if (acc === "todas") return H.todas?.();
    if (!p) return;
    if (acc === "abrir") return H.abrir?.(p);
    if (acc === "reprogramar") return H.reprogramar?.(p);
    if (acc === "ya") return H.publicarYa?.(p);
    if (acc === "descartar") return H.descartar?.(p);
    if (acc === "recrear") return H.recrear?.(p);
  });
  document.addEventListener("toggle", (e) => { if (e.target?.matches?.("[data-vc-grupo]")) abrirGrupo(e.target.open); }, true);
  // Un botón que lleva a Aprobar (Inicio, un aviso) puede pedir que el grupo llegue abierto.
  document.addEventListener("click", (e) => { if (e.target.closest?.("[data-vc-abrir-grupo]")) abrirGrupo(true); }, true);

  return { es, enDemo, siDemo, separar, sugerencia, cuando, aprobable, textoV, grupoHtml, enlazar, pedirFecha, pedirFechas, confirmarYa, antesDeAprobar, conRespuesta, abrirGrupo, tx };
})();

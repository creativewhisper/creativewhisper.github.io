/* «Producción» de Studio (N14 · 8-dic-2026). Pedir un día de producción con Creative Whisper (fecha, hora, sede, marca y qué
   se graba) y ver lo agendado con su estado: por confirmar → confirmada → hecha. Todo en una sola página, sin cajas que se
   desplacen por dentro. Reutiliza lo que ya existía en la app de Bosco y en el panel (panel-cliente → agendar_produccion):
   el pedido llega a la Oficina de Creative Whisper y a la campana de la cuenta; nada sale a terceros.
   Si el servidor todavía es el de antes (sin la acción «producciones»), sigue funcionando: lista lo que hay y manda la hora,
   la sede y la marca dentro del texto. Usa los ayudantes de app.js (panel, marco, t, esc, toast, ocupado, puede). */
"use strict";
const Produccion = (() => {
  let P = null, enviando = false, borrador = null;
  const UD = () => P?.trato === "usted" || (typeof D !== "undefined" && D.inicio?.cuenta?.trato === "usted");
  const tt = (tu, ud, en) => t(UD() ? ud : tu, en);
  const loc = () => (EN() ? "en-US" : "es-EC");
  const marcaAct = () => (typeof Marcas !== "undefined" && Marcas.varias() ? Marcas.valor() : "");
  const marcas = () => (P?.marcas?.length ? P.marcas : typeof Marcas !== "undefined" && Marcas.varias() ? Marcas.lista() : []);
  const manana = () => { const d = new Date(Date.now() - 5 * 3600e3 + 864e5); return d.toISOString().slice(0, 10); };
  const diaTx = (f) => { const d = new Date(f + "T12:00:00"); return [d.toLocaleDateString(loc(), { weekday: "short" }).replace(".", ""), d.getDate(), d.toLocaleDateString(loc(), { month: "short" }).replace(".", "")]; };
  const ESTADO = () => ({ solicitada: [t("Por confirmar", "To be confirmed"), "pend", t("Creative Whisper confirma la fecha.", "Creative Whisper will confirm the date.")], confirmada: [t("Confirmada", "Confirmed"), "ok", t("El equipo llega ese día.", "The crew arrives that day.")],
    hecha: [t("Hecha", "Done"), "fin", t("El material llega a Archivos.", "The footage arrives in Files.")], cancelada: [t("Cancelada", "Cancelled"), "mal", ""] });

  async function cargar() {
    try { P = await panel({ accion: "producciones" }); if (!P.puedo) P.puedo = { pedir: puede() }; }
    catch (x) {
      // El servidor de antes no conoce «producciones»: se lee lo que ya entregaba con las piezas (fecha, franja, idea y estado).
      try { const r = await panel({ accion: "posts" }); P = { viejo: true, producciones: (r.producciones || []).map((p) => ({ ...p, que: p.idea ?? null })), marcas: [], sedes: [], puedo: { pedir: puede() } }; }
      catch (y) { P = { error: CWError.texto(y) }; }
    }
  }

  function fila(x) {
    const [dn, dd, dm] = diaTx(x.fecha), e = ESTADO()[x.estado] || [x.estado, "", ""], cuando = x.hora || (x.franja && x.franja !== "por definir" ? x.franja : "");
    const puedeCancelar = !P.viejo && P.puedo?.pedir && ["solicitada", "confirmada"].includes(x.estado) && !x.pasada;
    return `<li class="pr-f" data-prod="${Number(x.id)}"><div class="pr-dia" aria-hidden="true"><small>${esc(dn)}</small><b>${dd}</b><small>${esc(dm)}</small></div>
      <div class="pr-tx"><div class="pr-l1"><b>${esc(new Date(x.fecha + "T12:00:00").toLocaleDateString(loc(), { weekday: "long", day: "numeric", month: "long" }))}${cuando ? ` · ${esc(cuando)}` : ""}</b>${x.marca ? ` <span class="mq-tag">${esc(x.marca)}</span>` : ""}</div>
        ${x.sede ? `<div class="pr-l2">${Piezas.ico("pin")} ${esc(x.sede)}</div>` : ""}${x.que ? `<div class="pr-l3">${esc(x.que)}</div>` : ""}${x.nota ? `<div class="pr-l3"><b>Creative Whisper:</b> ${esc(x.nota)}</div>` : ""}</div>
      <div class="pr-est"><span class="pr-e ${e[1]}">${esc(e[0])}</span>${e[2] ? `<small>${esc(e[2])}</small>` : ""}${puedeCancelar ? `<button class="btn chico fantasma" type="button" data-prod-cancelar="${Number(x.id)}">${t("Cancelar", "Cancel")}</button>` : ""}</div></li>`;
  }

  function vista() {
    const cab = `<div class="cab"><div><span class="mono">${t("Fotos, video y reels con el equipo de Creative Whisper", "Photos, video and reels with the Creative Whisper crew")}</span><h1>${t("Producción", "Production")}</h1></div></div>`;
    if (!P || P.error) return marco("produccion", cab + `<div class="aviso mal" role="alert">${esc(P?.error || t("No se pudo cargar.", "It could not be loaded."))}</div>`);
    const m = marcaAct(), ms = marcas(), b = borrador || {};
    const todas = (P.producciones || []).filter((x) => x.estado !== "cancelada" && (!m || !x.marca || x.marca === m));
    const prox = todas.filter((x) => !x.pasada && x.estado !== "hecha"), antes = todas.filter((x) => x.pasada || x.estado === "hecha").reverse().slice(0, 5);
    const porConf = prox.filter((x) => x.estado === "solicitada").length;
    const form = P.puedo?.pedir ? `<form class="tarjeta pr-form" id="prForm"><h2>${tt("Pide un día de producción", "Pida un día de producción", "Request a production day")}</h2>
        <div class="pr-campos">
          <label>${t("Fecha", "Date")}<input class="campo" type="date" id="prFecha" min="${manana()}" value="${esc(b.fecha || "")}" required></label>
          <label>${t("Hora", "Time")}<input class="campo" type="time" id="prHora" step="900" value="${esc(b.hora || "10:00")}" required></label>
          ${ms.length ? `<label>${t("Marca", "Brand")}<select class="campo" id="prMarca"><option value="">${t("Toda la empresa", "The whole company")}</option>${ms.map((x) => `<option ${(b.marca ?? m) === x ? "selected" : ""}>${esc(x)}</option>`).join("")}</select></label>` : ""}
          <label class="${ms.length ? "" : "pr-2"}">${t("Sede o lugar", "Location")}<input class="campo" id="prSede" maxlength="120" list="prSedes" value="${esc(b.sede || "")}" placeholder="${t("Ej.: showroom de Cumbayá", "E.g. Cumbayá showroom")}" required><datalist id="prSedes">${(P.sedes || []).map((s) => `<option value="${esc(s)}">`).join("")}</datalist></label>
          <label class="pr-todo">${t("Qué se graba", "What we shoot")}<textarea class="campo" id="prQue" rows="2" maxlength="600" placeholder="${t("Ej.: reel del evento y fotos de los autos nuevos", "E.g. a reel of the event and photos of the new cars")}" required>${esc(b.que || "")}</textarea></label>
        </div>
        <div class="pr-pie"><button class="btn pri" type="submit" id="prEnviar">${Piezas.ico("play")} ${t("Pedir producción", "Request production")}</button><span class="ayuda">${t("Creative Whisper confirma la fecha. Queda abajo como «Por confirmar».", "Creative Whisper confirms the date. It shows below as “To be confirmed”.")}</span></div>
        <div class="aviso mal" id="prError" role="alert" hidden></div></form>`
      : `<div class="tarjeta"><span class="ayuda">${tt("Tu acceso es solo de lectura: aquí ves lo agendado.", "Su acceso es solo de lectura: aquí ve lo agendado.", "Your access is read-only: here you see what is scheduled.")}</span></div>`;
    const lista = `<div class="tarjeta pr-lista"><div class="pr-cab"><h2>${t("Lo agendado", "Scheduled")}</h2>${prox.length ? `<span class="mono">${porConf ? t(`${porConf} por confirmar`, `${porConf} to be confirmed`) : t("todo confirmado", "all confirmed")}</span>` : ""}</div>
        ${prox.length ? `<ul class="pr-ul" id="prProx">${prox.map(fila).join("")}</ul>` : `<div class="vacio">${m ? t(`No hay producciones agendadas de ${m}.`, `No productions scheduled for ${m}.`) : t("Todavía no hay producciones agendadas.", "No productions scheduled yet.")}</div>`}
        ${antes.length ? `<h3 class="pr-h3">${t("Ya pasaron", "Past")}</h3><ul class="pr-ul pr-antes">${antes.map(fila).join("")}</ul>` : ""}</div>`;
    return marco("produccion", cab + `<div class="pr">${lista}${form}</div>`);
  }

  function enlazar() {
    const f = $("#prForm");
    if (f) {
      const guardar = () => { borrador = { fecha: $("#prFecha").value, hora: $("#prHora").value, marca: $("#prMarca") ? $("#prMarca").value : undefined, sede: $("#prSede").value, que: $("#prQue").value }; };
      f.addEventListener("input", guardar);
      f.onsubmit = async (e) => {
        e.preventDefault(); if (enviando) return; guardar();
        const d = borrador, err = $("#prError"); err.hidden = true;
        if (d.fecha < manana()) { err.textContent = t("La fecha debe ser desde mañana.", "The date must be from tomorrow on."); err.hidden = false; return; }
        enviando = true; const fin = ocupado($("#prEnviar"), t("Enviando…", "Sending…"));
        try {
          const franja = Number(d.hora.slice(0, 2)) < 12 ? "mañana" : "tarde";
          // Con el servidor de antes, la hora, la sede y la marca viajan dentro del texto para que Creative Whisper las vea.
          const cuerpo = P.viejo ? { fecha: d.fecha, franja, idea: [d.marca, d.sede, d.hora].filter(Boolean).join(" · ") + " — " + d.que, contacto: D.inicio?.usuario?.nombre || "" }
            : { v2: true, fecha: d.fecha, hora: d.hora, franja, sede: d.sede, marca: d.marca || "", que: d.que, contacto: D.inicio?.usuario?.nombre || "" };
          await panel({ accion: "agendar_produccion", ...cuerpo });
          borrador = null; await cargar(); enviando = false; pintar();
          toast(t("Pedido enviado. Creative Whisper confirma la fecha.", "Request sent. Creative Whisper will confirm the date."));
        } catch (x) { enviando = false; fin(); err.textContent = CWError.texto(x); err.hidden = false; }
      };
    }
    $$("[data-prod-cancelar]").forEach((b) => (b.onclick = async () => {
      const id = Number(b.dataset.prodCancelar), x = (P.producciones || []).find((y) => y.id === id); if (!x) return;
      const ok = await window.preguntar({ titulo: t("¿Cancelar esta producción?", "Cancel this production?"), cuerpo: `<p>${esc(new Date(x.fecha + "T12:00:00").toLocaleDateString(loc(), { weekday: "long", day: "numeric", month: "long" }))}${x.sede ? ` · ${esc(x.sede)}` : ""}</p><p class="ayuda">${t("Creative Whisper recibe el aviso.", "Creative Whisper is notified.")}</p>`,
        botones: [{ texto: t("No", "No"), valor: "cancelar" }, { texto: t("Sí, cancelar", "Yes, cancel"), valor: "si", pri: true }] });
      if (ok !== "si") return;
      const fin = ocupado(b, "");
      try { await panel({ accion: "produccion_cancelar", id }); await cargar(); pintar(); toast(t("Producción cancelada.", "Production cancelled.")); } catch (e) { fin(); toast(CWError.texto(e)); }
    }));
  }
  return { cargar, vista, enlazar, datos: () => (P && !P.error ? P : null), porConfirmar: () => (P?.producciones || []).filter((x) => x.estado === "solicitada" && !x.pasada).length };
})();

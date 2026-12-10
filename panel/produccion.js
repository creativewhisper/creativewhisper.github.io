/* «Producción» de Studio (N14 · 8-dic-2026). Pedir un día de producción con Creative Whisper (fecha, hora, sede, marca y qué
   se graba) y ver lo agendado con su estado: por confirmar → confirmada → hecha. Todo en una sola página, sin cajas que se
   desplacen por dentro. Reutiliza lo que ya existía en la app de Bosco y en el panel (panel-cliente → agendar_produccion):
   el pedido llega a la Oficina de Creative Whisper y a la campana de la cuenta; nada sale a terceros.
   Si el servidor todavía es el de antes (sin la acción «producciones»), sigue funcionando: lista lo que hay y manda la hora,
   la sede y la marca dentro del texto. Usa los ayudantes de app.js (panel, marco, t, esc, toast, ocupado, puede).
   (R2 · 9-dic, Matías 21:42) El pedido lleva además referencias y detalles: fotos y videos cortos del cliente (los mismos tipos que
   Archivos; van directo a su almacenamiento con un permiso de una sola subida y no se mandan a ningún modelo), enlaces (solo se guarda
   el enlace) y un campo de detalles. Todo se ve en la Oficina, en la tarjeta de la producción. «Recrear» (hoja de detalle) puede
   abrir este formulario ya lleno con la referencia y el detalle (prellenar). Studio no tiene nota de voz: el detalle va escrito. */
"use strict";
const Produccion = (() => {
  let P = null, enviando = false, borrador = null;
  let refArch = [], refEnl = [], desde = null, refErr = "";   // (R2) archivos elegidos (en memoria hasta enviar), enlaces y de dónde viene
  const TIPOS = ["image/jpeg", "image/png", "image/webp", "video/mp4", "video/quicktime", "video/webm"];
  const LIM = () => ({ foto: (P?.referencias?.max_foto_mb || 6) * 1048576, video: (P?.referencias?.max_video_mb || 100) * 1048576, archivos: P?.referencias?.max_archivos || 6, enlaces: P?.referencias?.max_enlaces || 6 });
  const mb = (n) => (n < 1048576 ? `${Math.max(1, Math.round(n / 1024))} KB` : `${(n / 1048576).toLocaleString(EN() ? "en-US" : "es-EC", { maximumFractionDigits: 1 })} MB`);
  const enlaceOk = (u) => { try { const x = new URL(String(u).trim()); return x.protocol === "https:" && x.hostname.includes(".") && !x.username && !x.password; } catch (e) { return false; } };
  const miniOk = (u) => /^https:\/\/[a-z0-9.-]+\.(cdninstagram\.com|fbcdn\.net)\//i.test(String(u || ""));
  const hostDe = (u) => { try { const x = new URL(u); return x.hostname.replace(/^www\./, "") + (x.pathname.length > 1 ? x.pathname.slice(0, 28) + (x.pathname.length > 28 ? "…" : "") : ""); } catch (e) { return u; } };
  function soltarArch() { for (const a of refArch) if (a.vista) { try { URL.revokeObjectURL(a.vista); } catch (e) { /* nada */ } } refArch = []; }
  // Desde la hoja de «Recrear» (Mercado o Competencia): la referencia (enlace y miniatura del reel) y el detalle ya escritos.
  function prellenar(ref = {}) {
    // (M2 · 9-dic) Desde cualquier referencia (regla de Matías 23:27): «formato» dice qué se produce (reel por defecto, como antes).
    const UN = { foto: ["Una foto", "A photo"], carrusel: ["Un carrusel", "A carousel"], idea: ["Una producción", "A production"] }[ref.formato] || ["Un reel", "A reel"];
    const que = ref.tema ? t(`${UN[0]} como «${ref.tema}»${ref.titulo ? ` de ${ref.titulo}` : ""}, con nuestro producto`, `${UN[1]} like “${ref.tema}”${ref.titulo ? ` by ${ref.titulo}` : ""}, with our product`) : t(`${UN[0]} como esta referencia${ref.titulo ? ` (${ref.titulo})` : ""}, con nuestro producto`, `${UN[1]} like this reference${ref.titulo ? ` (${ref.titulo})` : ""}, with our product`);
    borrador = { ...(borrador || {}), que: borrador?.que || que, detalles: ref.detalle || borrador?.detalles || "", ...(ref.marca ? { marca: ref.marca } : {}) };
    if (ref.enlace && enlaceOk(ref.enlace) && !refEnl.some((x) => x.url === ref.enlace)) refEnl = [{ url: ref.enlace, de: ref.de || null, portada: miniOk(ref.portada) ? ref.portada : "" }, ...refEnl].slice(0, 6);
    desde = ref.de || "recrear";
  }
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

  function refsTx(x) {
    const r = x.referencias || [], f = r.filter((y) => y.tipo === "archivo" && !y.video).length, v = r.filter((y) => y.tipo === "archivo" && y.video).length, e = r.filter((y) => y.tipo === "enlace").length;
    return [f ? (f === 1 ? t("1 foto", "1 photo") : t(`${f} fotos`, `${f} photos`)) : "", v ? (v === 1 ? t("1 video", "1 video") : t(`${v} videos`, `${v} videos`)) : "", e ? (e === 1 ? t("1 enlace", "1 link") : t(`${e} enlaces`, `${e} links`)) : ""].filter(Boolean).join(" · ") + (r.length ? t(" de referencia", " for reference") : "");
  }
  function refsHtml() {
    const L = LIM(), items = [...refArch.map((a, i) => `<li class="pr-ref"><span class="pr-ref-m">${a.video ? Piezas.ico("play") : a.vista ? `<img src="${esc(a.vista)}" alt="">` : Piezas.ico("imagen")}</span><span class="pr-ref-n"><b>${esc(a.f.name)}</b><small>${a.video ? t("Video", "Video") : t("Foto", "Photo")} · ${mb(a.f.size)}</small></span><button type="button" class="pr-ref-x" data-pr-qarch="${i}" aria-label="${esc(t("Quitar", "Remove") + " " + a.f.name)}">✕</button></li>`),
      ...refEnl.map((x, i) => `<li class="pr-ref"><span class="pr-ref-m">${x.portada ? `<img src="${esc(x.portada)}" alt="" referrerpolicy="no-referrer">` : Piezas.ico("enlace")}</span><span class="pr-ref-n"><b>${esc(hostDe(x.url))}</b><small>${x.de === "mercado" ? t("De Mercado", "From Market") : x.de === "competencia" ? t("De Competencia", "From Competition") : t("Enlace", "Link")}</small></span><button type="button" class="pr-ref-x" data-pr-qenl="${i}" aria-label="${esc(t("Quitar el enlace", "Remove the link"))}">✕</button></li>`)];
    return `<div class="pr-todo pr-refs"><span class="pr-lbl">${t("Referencias", "References")} <span class="pr-opc">${t("Opcional", "Optional")}</span></span>
      <p class="ayuda">${tt("Fotos o videos cortos de lo que quieres hacer, o enlaces (Instagram, YouTube…). Quedan en tu cuenta y no se envían a ningún proveedor de IA.", "Fotos o videos cortos de lo que quiere hacer, o enlaces (Instagram, YouTube…). Quedan en su cuenta y no se envían a ningún proveedor de IA.", "Photos or short videos of what you want, or links (Instagram, YouTube…). They stay in your account and are not sent to any AI provider.")}</p>
      ${items.length ? `<ul class="pr-ref-l" id="prRefs">${items.join("")}</ul>` : ""}
      <div class="pr-ref-acc"><label class="btn chico fantasma pr-subir">${Piezas.ico("subir")} ${t("Subir fotos o videos", "Upload photos or videos")}<input type="file" id="prArch" multiple accept="${TIPOS.join(",")}" hidden></label>
        <div class="pr-enl"><input class="campo" id="prEnlace" type="url" inputmode="url" maxlength="400" autocomplete="off" autocapitalize="none" placeholder="https://www.instagram.com/reel/…" aria-label="${t("Enlace de referencia", "Reference link")}"><button type="button" class="btn chico" id="prEnlAdd">${t("Agregar enlace", "Add link")}</button></div></div>
      <span class="ayuda pr-lim">${t(`Hasta ${L.archivos} archivos: fotos JPG, PNG o WebP de hasta ${L.foto / 1048576} MB; videos MP4, MOV o WebM de hasta ${L.video / 1048576} MB.`, `Up to ${L.archivos} files: JPG, PNG or WebP photos up to ${L.foto / 1048576} MB; MP4, MOV or WebM videos up to ${L.video / 1048576} MB.`)}</span>
      ${refErr ? `<div class="aviso mal" role="alert" id="prRefErr">${esc(refErr)}</div>` : ""}</div>`;
  }
  function fila(x) {
    const [dn, dd, dm] = diaTx(x.fecha), e = ESTADO()[x.estado] || [x.estado, "", ""], cuando = x.hora || (x.franja && x.franja !== "por definir" ? x.franja : "");
    const puedeCancelar = !P.viejo && P.puedo?.pedir && ["solicitada", "confirmada"].includes(x.estado) && !x.pasada;
    return `<li class="pr-f" data-prod="${Number(x.id)}"><div class="pr-dia" aria-hidden="true"><small>${esc(dn)}</small><b>${dd}</b><small>${esc(dm)}</small></div>
      <div class="pr-tx"><div class="pr-l1"><b>${esc(new Date(x.fecha + "T12:00:00").toLocaleDateString(loc(), { weekday: "long", day: "numeric", month: "long" }))}${cuando ? ` · ${esc(cuando)}` : ""}</b>${x.marca ? ` <span class="mq-tag">${esc(x.marca)}</span>` : ""}</div>
        ${x.sede ? `<div class="pr-l2">${Piezas.ico("pin")} ${esc(x.sede)}</div>` : ""}${x.que ? `<div class="pr-l3">${esc(x.que)}</div>` : ""}${x.detalles ? `<div class="pr-l3 pr-det"><b>${t("Detalles", "Details")}:</b> ${esc(x.detalles)}</div>` : ""}${refsTx(x) ? `<div class="pr-l2 pr-nref">${Piezas.ico("enlace")} ${esc(refsTx(x))}</div>` : ""}${x.nota ? `<div class="pr-l3"><b>Creative Whisper:</b> ${esc(x.nota)}</div>` : ""}</div>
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
        ${desde ? `<div class="aviso info pr-desde">${tt("Viene de «Recrear»: ya pusimos la referencia y tu detalle. Elige la fecha y la sede.", "Viene de «Recrear»: ya pusimos la referencia y su detalle. Elija la fecha y la sede.", "From “Recreate”: the reference and your detail are already in. Pick the date and location.")}</div>` : ""}
        <div class="pr-campos">
          <label>${t("Fecha", "Date")}<input class="campo" type="date" id="prFecha" min="${manana()}" value="${esc(b.fecha || "")}" required></label>
          <label>${t("Hora", "Time")}<input class="campo" type="time" id="prHora" step="900" value="${esc(b.hora || "10:00")}" required></label>
          ${ms.length ? `<label>${t("Marca", "Brand")}<select class="campo" id="prMarca"><option value="">${t("Toda la empresa", "The whole company")}</option>${ms.map((x) => `<option ${(b.marca ?? m) === x ? "selected" : ""}>${esc(x)}</option>`).join("")}</select></label>` : ""}
          <label class="${ms.length ? "" : "pr-2"}">${t("Sede o lugar", "Location")}<input class="campo" id="prSede" maxlength="120" list="prSedes" value="${esc(b.sede || "")}" placeholder="${t("Ej.: showroom de Cumbayá", "E.g. Cumbayá showroom")}" required><datalist id="prSedes">${(P.sedes || []).map((s) => `<option value="${esc(s)}">`).join("")}</datalist></label>
          <label class="pr-todo">${t("Qué se graba", "What we shoot")}<textarea class="campo" id="prQue" rows="2" maxlength="600" placeholder="${t("Ej.: reel del evento y fotos de los autos nuevos", "E.g. a reel of the event and photos of the new cars")}" required>${esc(b.que || "")}</textarea></label>
          <label class="pr-todo"><span>${t("Detalles", "Details")} <span class="pr-opc">${t("Opcional", "Optional")}</span></span><textarea class="campo" id="prDet" rows="3" maxlength="1200" placeholder="${t("Ej.: el X5 en blanco, para el evento del sábado, sin personas", "E.g. the white X5, for Saturday's event, no people")}">${esc(b.detalles || "")}</textarea></label>
          ${refsHtml()}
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
      const guardar = () => { borrador = { fecha: $("#prFecha").value, hora: $("#prHora").value, marca: $("#prMarca") ? $("#prMarca").value : undefined, sede: $("#prSede").value, que: $("#prQue").value, detalles: $("#prDet")?.value || "" }; };
      f.addEventListener("input", guardar);
      // (R2) Referencias: se validan aquí con los mismos tipos y topes que el servidor; nada se sube hasta enviar el pedido.
      const arch = $("#prArch"); if (arch) arch.onchange = () => { guardar(); refErr = ""; const L = LIM();
        for (const fl of [...(arch.files || [])]) {
          if (!TIPOS.includes(fl.type)) { refErr = t(`«${fl.name}» no se puede subir: fotos JPG, PNG o WebP, o videos MP4, MOV o WebM.`, `“${fl.name}” cannot be uploaded: JPG, PNG or WebP photos, or MP4, MOV or WebM videos.`); continue; }
          const video = fl.type.startsWith("video/"); if (fl.size > (video ? L.video : L.foto)) { refErr = t(`«${fl.name}» pesa ${mb(fl.size)}: el máximo es ${mb(video ? L.video : L.foto)}.`, `“${fl.name}” is ${mb(fl.size)}: the maximum is ${mb(video ? L.video : L.foto)}.`); continue; }
          if (refArch.length >= L.archivos) { refErr = t(`Hasta ${L.archivos} archivos por pedido.`, `Up to ${L.archivos} files per request.`); break; }
          refArch.push({ f: fl, video, vista: video ? null : URL.createObjectURL(fl) });
        }
        pintar(); };
      const add = () => { guardar(); const u = ($("#prEnlace")?.value || "").trim(); if (!u) return; refErr = "";
        if (!enlaceOk(u)) refErr = t("Ese enlace no es válido: pega la dirección completa, que empiece con https://.", "That link is not valid: paste the full address starting with https://.");
        else if (refEnl.length >= LIM().enlaces) refErr = t(`Hasta ${LIM().enlaces} enlaces.`, `Up to ${LIM().enlaces} links.`);
        else if (!refEnl.some((x) => x.url === u)) refEnl.push({ url: u, de: null, portada: "" });
        pintar(); if (!refErr) $("#prEnlace")?.focus(); };
      const bAdd = $("#prEnlAdd"); if (bAdd) bAdd.onclick = add;
      const iEnl = $("#prEnlace"); if (iEnl) iEnl.onkeydown = (ev) => { if (ev.key === "Enter") { ev.preventDefault(); add(); } };
      $$("[data-pr-qarch]").forEach((b) => (b.onclick = () => { guardar(); const [a] = refArch.splice(Number(b.dataset.prQarch), 1); if (a?.vista) try { URL.revokeObjectURL(a.vista); } catch (e) { /* nada */ } pintar(); }));
      $$("[data-pr-qenl]").forEach((b) => (b.onclick = () => { guardar(); refEnl.splice(Number(b.dataset.prQenl), 1); pintar(); }));
      if (desde) setTimeout(() => f.scrollIntoView({ block: "start" }), 0);
      f.onsubmit = async (e) => {
        e.preventDefault(); if (enviando) return; guardar();
        const d = borrador, err = $("#prError"); err.hidden = true;
        if (d.fecha < manana()) { err.textContent = t("La fecha debe ser desde mañana.", "The date must be from tomorrow on."); err.hidden = false; return; }
        enviando = true; const fin = ocupado($("#prEnviar"), t("Enviando…", "Sending…"));
        try {
          const franja = Number(d.hora.slice(0, 2)) < 12 ? "mañana" : "tarde";
          // Con el servidor de antes, la hora, la sede y la marca viajan dentro del texto para que Creative Whisper las vea.
          const cuerpo = P.viejo ? { fecha: d.fecha, franja, idea: [d.marca, d.sede, d.hora].filter(Boolean).join(" · ") + " — " + d.que, contacto: D.inicio?.usuario?.nombre || "" }
            : { v2: true, fecha: d.fecha, hora: d.hora, franja, sede: d.sede, marca: d.marca || "", que: d.que, contacto: D.inicio?.usuario?.nombre || "",
              ...(d.detalles?.trim() ? { detalles: d.detalles.trim() } : {}), ...(refEnl.length ? { enlaces: refEnl.map((x) => ({ url: x.url, de: x.de })) } : {}),
              ...(refArch.length ? { archivos: refArch.map((a) => ({ mime: a.f.type, bytes: a.f.size, nombre: a.f.name })) } : {}) };
          const r = await panel({ accion: "agendar_produccion", ...cuerpo });
          // (R2) Cada archivo va directo al almacenamiento de la cuenta con su permiso de una sola subida; después se confirma.
          let fallan = 0;
          if ((r.subidas || []).length) {
            const usados = new Set();
            for (const [i, s] of r.subidas.entries()) {
              const k = refArch.findIndex((a, j) => !usados.has(j) && a.f.type === s.mime); if (k < 0) { fallan++; continue; } usados.add(k);
              const bE = $("#prEnviar"); if (bE) bE.innerHTML = `<span class="cargando"></span>${esc(t(`Subiendo ${i + 1} de ${r.subidas.length}…`, `Uploading ${i + 1} of ${r.subidas.length}…`))}`;
              try { const up = await sb.storage.from(r.bucket).uploadToSignedUrl(s.ruta, s.token, refArch[k].f, { contentType: s.mime }); if (up.error) fallan++; } catch (e) { fallan++; }
            }
            try { const c = await panel({ accion: "produccion_ref_confirmar", id: r.id, final: true }); fallan = Math.max(fallan, Number(c.fallaron) || 0); } catch (e) { fallan = r.subidas.length; }
          }
          fallan += Math.max(0, refArch.length - (r.subidas || []).length);
          borrador = null; soltarArch(); refEnl = []; desde = null; refErr = ""; await cargar(); enviando = false; pintar();
          toast(fallan ? t(`Pedido enviado. ${fallan === 1 ? "Un archivo no se pudo subir" : `${fallan} archivos no se pudieron subir`}: puedes mandarlo por WhatsApp a Creative Whisper.`, `Request sent. ${fallan} file(s) could not be uploaded: you can send them to Creative Whisper on WhatsApp.`) : t("Pedido enviado. Creative Whisper confirma la fecha.", "Request sent. Creative Whisper will confirm the date."));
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
  return { cargar, vista, enlazar, prellenar, datos: () => (P && !P.error ? P : null), porConfirmar: () => (P?.producciones || []).filter((x) => x.estado === "solicitada" && !x.pasada).length };
})();

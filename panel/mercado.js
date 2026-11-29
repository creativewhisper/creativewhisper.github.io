/* Pantalla «Mercado» del panel (fase 11B · 8a): «Investigar el mercado» y «Recrear con mi marca».
   Habla con la función mercado-cliente usando el mismo enlace del panel. Usa los ayudantes de app.js (t, esc, marco, panel…).
   Todo lo que llega del servidor se escribe escapado. De otras cuentas solo se muestran números y su enlace público. */
"use strict";
const Mercado = (() => {
  const API_M = () => SUPABASE_URL + "/functions/v1/mercado-cliente";   // app.js se carga después: se lee al usarlo
  let E = null, R = null, REC = [], dias = 7, reloj = null, charla = [], cargando = false;
  async function m(cuerpo, otra = true) {
    if (!panelTok) panelTok = D.inicio?.panel?.token || (await api("panel_token")).token;
    const r = await fetch(API_M(), { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ token: panelTok, idioma: CWIdioma.idioma, ...cuerpo }) }); const j = await r.json().catch(() => ({}));
    if (r.status === 401 && otra) { panelTok = null; return m(cuerpo, false); }
    if (!r.ok) throw Object.assign(new Error(j.error || t("No se pudo completar.", "It could not be completed.")), { status: r.status, json: j });
    return j;
  }
  // ¿La cuenta tiene este módulo? Se pregunta una vez; si no, la pantalla ni aparece en el menú.
  async function sondear() { try { E = await m({ accion: "estado" }); D.merc = { activo: !!E.activo }; } catch (x) { D.merc = { activo: false }; } return D.merc; }
  async function cargar() { if (cargando) return; cargando = true; try { const [e, r, c] = await Promise.all([m({ accion: "estado" }), m({ accion: "ranking", dias }), m({ accion: "recreadas" })]); E = e; R = r; REC = c.recreadas || []; } finally { cargando = false; } vigilar(); }
  const corriendo = () => E?.ultima?.estado === "corriendo";
  const armando = () => REC.some((x) => ["pendiente", "compuesta", "lista"].includes(x.estado));
  function vigilar() { clearTimeout(reloj); if (!(corriendo() || armando()) || PANTALLA !== "mercado" && (location.hash || "").indexOf("#/mercado") !== 0) return; reloj = setTimeout(async () => { try { await cargar(); if ((location.hash || "").indexOf("#/mercado") === 0) pintar(); } catch (x) { /* se reintenta al volver */ } }, 5000); }
  const num = (n) => (n == null ? "—" : Number(n) >= 1e6 ? (n / 1e6).toFixed(1).replace(".", t(",", ".")) + " M" : Number(n) >= 1e4 ? Math.round(n / 1000) + " k" : Number(n).toLocaleString(EN() ? "en-US" : "es-EC"));
  const fecha = (iso) => new Date(iso).toLocaleDateString(EN() ? "en-US" : "es-EC", { day: "numeric", month: "short", timeZone: "America/Guayaquil" });
  const cuando = (iso) => new Date(iso).toLocaleString(EN() ? "en-US" : "es-EC", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "America/Guayaquil" });
  const DIA = { domingo: "Sunday", lunes: "Monday", martes: "Tuesday", "miércoles": "Wednesday", jueves: "Thursday", viernes: "Friday", "sábado": "Saturday" };
  const FMT = { foto: ["Foto", "Photo"], carrusel: ["Carrusel", "Carousel"], reel: ["Reel", "Reel"], video: ["Video", "Video"] };
  const enlaceIG = (u) => (/^https:\/\/www\.instagram\.com\//.test(String(u || "")) ? esc(u) : "#");

  function tarjeta(p, i) {
    const a = p.analisis, de = p.cuenta ? "@" + p.cuenta : "#" + (p.hashtag || "");
    return `<article class="mk-p tarjeta"><div class="mk-n" aria-hidden="true">${i + 1}</div><div class="mk-c">
      <div class="mk-l1"><b>${esc(de)}</b>${p.puntaje != null ? `<span class="pill ok" title="${t("Me gusta más dos veces los comentarios, por cada 1.000 seguidores", "Likes plus twice the comments, per 1,000 followers")}">${esc(String(p.puntaje).replace(".", t(",", ".")))} ${t("por 1.000 seguidores", "per 1,000 followers")}</span>` : ""}
        <span class="mono">♥ ${num(p.me_gusta)} · 💬 ${num(p.comentarios)}${p.vistas ? ` · ▶ ${num(p.vistas)}` : ""}</span></div>
      <div class="mono mk-l2">${esc(fecha(p.publicado))} · ${esc(EN() ? DIA[p.dia] || p.dia : p.dia)} ${String(Number(p.hora) || 0).padStart(2, "0")}:00${p.seguidores ? ` · ${num(p.seguidores)} ${t("seguidores", "followers")}` : ""}</div>
      ${a ? `<div class="chips mk-ch"><span>${esc(t(...(FMT[a.formato] || [a.formato, a.formato])))}</span><span>${esc(a.tema)}</span><span>${t("Gancho", "Hook")}: ${esc(a.gancho)}</span></div>
        <p class="mk-pq"><b>${t("Por qué funcionó", "Why it worked")}:</b> ${esc(a.por_que)}</p><p class="ayuda">${t("Qué se ve", "What you see")}: ${esc(a.escena)}</p>` : `<p class="ayuda">${t("Sin explicación todavía: sale en la próxima investigación.", "No explanation yet: it comes with the next research.")}</p>`}
      <div class="mk-b"><a class="btn chico fantasma" href="${enlaceIG(p.enlace)}" target="_blank" rel="noopener noreferrer">${t("Ver en Instagram", "View on Instagram")} ↗</a>
        ${a && p.cuenta && E?.imagenes && puede() ? `<button class="btn chico pri" type="button" data-recrear="${Number(p.id)}">${t("Recrear con mi marca", "Recreate with my brand")}</button>` : ""}</div></div></article>`;
  }
  function vUltima() {
    const u = E?.ultima; if (!u) return `<div class="aviso info" role="status">${t("Todavía no has investigado tu mercado. Toca el botón: tarda cerca de un minuto.", "You have not researched your market yet. Tap the button: it takes about a minute.")}</div>`;
    if (u.estado === "corriendo") return `<div class="aviso info" role="status"><span class="cargando"></span> ${t("Investigando tu mercado… puedes seguir en otra pantalla.", "Researching your market… you can keep working elsewhere.")}</div>`;
    if (u.estado === "error") return `<div class="aviso mal" role="alert"><b>${t("La última investigación no se pudo completar.", "The last research could not be completed.")}</b> ${esc(u.error || "")}</div>`;
    return `<div class="aviso ok" role="status">${t("Última investigación", "Last research")}: ${esc(cuando(u.creado))} · ${Number(u.cuentas)} ${t("cuentas", "accounts")} · ${Number(u.posts)} ${t("publicaciones", "posts")}${(u.avisos || []).length ? ` · ${t("avisos", "notes")}: ${esc(u.avisos.slice(0, 3).join("; "))}` : ""}</div>`;
  }
  function vCruce() {
    const c = E?.ultima?.cruce; if (!c || !(c.cruces || []).length) return "";
    return `<section class="mk-s"><h2>${t("Mercado vs. tus clientes", "Market vs. your customers")}</h2><p class="ayuda">${c.sin_escucha ? t("Aún no hay mensajes de tus clientes este mes: el cruce usa solo el mercado.", "No customer messages this month yet: this uses the market only.") : t("Lo que gusta afuera, frente a lo que te preguntan a ti.", "What works out there, next to what your customers ask you.")}</p>
      <div class="mk-x">${c.cruces.map((x) => `<div class="tarjeta"><span class="mono">${t("Gusta en el mercado", "Works in the market")}</span><p>${esc(x.mercado)}</p><span class="mono">${t("Tus clientes", "Your customers")}</span><p>${esc(x.clientes)}</p><span class="mono">${t("Oportunidad", "Opportunity")}</span><p><b>${esc(x.oportunidad)}</b></p></div>`).join("")}</div></section>`;
  }
  const ESTADO = () => ({ pendiente: t("Armando la imagen…", "Building the image…"), compuesta: t("Revisando la calidad…", "Checking quality…"), lista: t("Pasando a tu cola…", "Moving to your queue…"), en_cola: t("Por aprobar", "Awaiting approval"), descartada: t("No se propuso", "Not proposed"), error: t("No se pudo", "Failed") });
  function vRecreadas() {
    if (!REC.length) return "";
    return `<section class="mk-s"><h2>${t("Recreadas con tu marca", "Recreated with your brand")}</h2><p class="ayuda">${t("Quedan por aprobar, como todo. Nada se publica solo.", "They wait for your approval, like everything. Nothing is published on its own.")}</p>
      <div class="mk-r">${REC.map((x) => `<figure class="tarjeta">${x.url ? `<img src="${esc(x.url)}" alt="${esc(x.titulo || t("Pieza recreada", "Recreated piece"))}" loading="lazy">` : `<div class="mk-v" aria-hidden="true">${["pendiente", "compuesta", "lista"].includes(x.estado) ? '<span class="cargando"></span>' : "—"}</div>`}
        <figcaption><span class="pill ${x.estado === "en_cola" ? "pend" : x.estado === "descartada" || x.estado === "error" ? "mal" : ""}">${esc(ESTADO()[x.estado] || x.estado)}</span><b>${esc(x.titulo || "")}</b>${x.motivo ? `<span class="ayuda">${esc(EN() ? ({ "Se parecía demasiado al original.": "It looked too much like the original.", "El control de calidad la descartó.": "Quality control discarded it.", "No se pudo armar la imagen.": "The image could not be built." }[x.motivo] || x.motivo) : x.motivo)}</span>` : ""}
        ${x.texto ? `<span class="ayuda mk-t">${esc(x.texto)}</span>` : ""}${x.estado === "en_cola" && Number(x.post) > 0 && puede() ? `<button class="btn chico pri" type="button" data-aprobar="${Number(x.post)}">${t("Aprobar", "Approve")}</button>` : ""}</figcaption></figure>`).join("")}</div></section>`;
  }
  function vLista() {
    const act = (E?.cuentas || []).filter((c) => c.activo);
    return `<section class="mk-s"><h2>${t("Cuentas que miras", "Accounts you follow")}</h2><p class="ayuda">${t(`Hasta ${E?.limite?.cuentas || 12} cuentas de empresa o de creador. Tú eliges; estas son sugerencias para tu industria.`, `Up to ${E?.limite?.cuentas || 12} business or creator accounts. You choose; these are suggestions for your industry.`)}</p>
      <div class="chips mk-cu">${act.map((c) => `<span class="${c.error ? "mal" : ""}" title="${esc(c.error ? t("No se pudo leer: revisa el usuario", "Could not be read: check the username") : "")}">@${esc(c.usuario)}${c.seguidores ? ` · ${num(c.seguidores)}` : ""}${puede() ? ` <button type="button" data-quitar="${Number(c.id)}" aria-label="${t("Quitar", "Remove")} @${esc(c.usuario)}">✕</button>` : ""}</span>`).join("") || `<span>${t("Sin cuentas todavía", "No accounts yet")}</span>`}</div>
      ${puede() ? `<form id="mkAgregar" class="mk-f"><label for="mkUsuario" class="mono">${t("Agregar cuenta", "Add account")}</label><input id="mkUsuario" type="text" placeholder="@marca" maxlength="60" autocomplete="off" autocapitalize="none"><button class="btn chico" type="submit">${t("Agregar", "Add")}</button></form>
      ${(E?.sugeridas || []).length ? `<div class="chips">${E.sugeridas.map((s) => `<button type="button" data-sugerida="${esc(s.usuario)}" title="${esc(s.nota || "")}">+ @${esc(s.usuario)}</button>`).join("")}</div>` : ""}
      <form id="mkHash" class="mk-f"><label for="mkTags" class="mono">${t("Hashtags (hasta 3)", "Hashtags (up to 3)")}</label><input id="mkTags" type="text" value="${esc((E?.hashtags || []).map((h) => "#" + h).join(" "))}" maxlength="120" autocomplete="off" autocapitalize="none"><button class="btn chico" type="submit">${t("Guardar", "Save")}</button></form>` : ""}</section>`;
  }
  function vChat() {
    return `<section class="mk-s"><h2>${t("Pregúntale a tu asistente", "Ask your assistant")}</h2><div id="mkCharla" class="mk-ch2" aria-live="polite">${charla.map((c) => `<p class="${c.role === "user" ? "yo" : "el"}">${esc(c.content)}</p>`).join("")}</div>
      <form id="mkPreguntar" class="mk-f"><label for="mkPregunta" class="mono">${t("Tu pregunta", "Your question")}</label><input id="mkPregunta" type="text" maxlength="300" placeholder="${t("¿Qué me conviene recrear esta semana?", "What should I recreate this week?")}" autocomplete="off"><button class="btn chico osc" type="submit">${t("Preguntar", "Ask")}</button></form></section>`;
  }
  function vista() {
    const lista = R?.cuentas || [], hs = R?.hashtags || [];
    return marco("mercado", `<div class="cab"><div><span class="mono">${t("Tu mercado", "Your market")}</span><h1>${t("Qué funciona allá afuera.", "What works out there.")}</h1></div>
      <div class="der">${puede() ? `<button class="btn pri" id="mkInvestigar" type="button" ${corriendo() ? "disabled" : ""}>🔎 ${t("Investigar el mercado", "Research the market")}</button>` : ""}</div></div>
      ${vUltima()}
      <div class="chips mk-d" role="group" aria-label="${t("Periodo", "Period")}">${[7, 14, 30].map((d) => `<button type="button" data-dias="${d}" class="${d === dias ? "on" : ""}" aria-pressed="${d === dias}">${d} ${t("días", "days")}</button>`).join("")}</div>
      <section class="mk-s"><h2>${t("Ranking", "Ranking")}</h2><p class="ayuda">${t("Ordenado por interacciones por cada 1.000 seguidores: así una cuenta chica compite con una grande.", "Sorted by interactions per 1,000 followers, so a small account can compete with a big one.")}</p>
        ${lista.length ? lista.map(tarjeta).join("") : `<div class="vacio">${t("Sin publicaciones en este periodo. Investiga el mercado o elige más días.", "No posts in this period. Research the market or choose more days.")}</div>`}</section>
      ${hs.length ? `<section class="mk-s"><h2>${t("Por hashtag", "By hashtag")}</h2><p class="ayuda">${t("Aquí no se conoce el tamaño de la cuenta: se ordena por interacciones.", "Account size is unknown here: sorted by interactions.")}</p>${hs.map(tarjeta).join("")}</section>` : ""}
      ${vCruce()}${vRecreadas()}${vLista()}${vChat()}
      <p class="ayuda mk-pie">🔒 ${t("De otras cuentas guardamos solo números y su enlace público, con fecha. Se recrea la idea, nunca la pieza. Nada se publica sin tu aprobación.", "From other accounts we keep only numbers and their public link, with the date. We recreate the idea, never the piece. Nothing is published without your approval.")}</p>`);
  }
  function enlazar() {
    const hacer = async (b, tx, f) => { const fin = ocupado(b, tx); try { await f(); } catch (x) { toast(x.message); } finally { fin(); pintar(); } };
    const bi = $("#mkInvestigar"); if (bi) bi.onclick = () => hacer(bi, t("Empezando…", "Starting…"), async () => { await m({ accion: "investigar" }); E = await m({ accion: "estado" }); toast(t("Investigando. Te aviso aquí cuando termine.", "Researching. I'll show it here when done.")); vigilar(); });
    $$("[data-dias]").forEach((b) => (b.onclick = () => hacer(b, "", async () => { dias = Number(b.dataset.dias); R = await m({ accion: "ranking", dias }); })));
    $$("[data-recrear]").forEach((b) => (b.onclick = () => hacer(b, t("Creando…", "Creating…"), async () => { const r = await m({ accion: "recrear", post: Number(b.dataset.recrear), quien: quien() });
      if (r.copia) toast(r.error); else toast(t("Se está armando con tu producto. La verás abajo.", "Building it with your product. You'll see it below.")); REC = (await m({ accion: "recreadas" })).recreadas || []; vigilar(); })));
    $$("[data-aprobar]").forEach((b) => (b.onclick = () => hacer(b, t("Aprobando…", "Approving…"), async () => { const r = await panel({ accion: "revisar_posts", quien: quien(), desde: "panel", aprobar: [Number(b.dataset.aprobar)] }); D.posts = null;
      toast((r.rechazados || []).length ? r.rechazados[0].motivo : t("Aprobada. Sale en la fecha que ves en Aprobar.", "Approved. It goes out on the date shown under Approve.")); REC = (await m({ accion: "recreadas" })).recreadas || []; })));
    $$("[data-quitar]").forEach((b) => (b.onclick = () => hacer(b, "", async () => { E = await m({ accion: "lista", quitar: Number(b.dataset.quitar) }); })));
    $$("[data-sugerida]").forEach((b) => (b.onclick = () => hacer(b, "", async () => { E = await m({ accion: "lista", agregar: b.dataset.sugerida, sugerida: true }); })));
    const fa = $("#mkAgregar"); if (fa) fa.onsubmit = (e) => { e.preventDefault(); const u = $("#mkUsuario").value; if (u.trim()) hacer(e.submitter, "", async () => { E = await m({ accion: "lista", agregar: u }); }); };
    const fh = $("#mkHash"); if (fh) fh.onsubmit = (e) => { e.preventDefault(); const hs = $("#mkTags").value.split(/[\s,]+/).filter(Boolean); hacer(e.submitter, "", async () => { E = await m({ accion: "lista", hashtags: hs }); toast(t("Guardado.", "Saved.")); }); };
    const fp = $("#mkPreguntar"); if (fp) fp.onsubmit = (e) => { e.preventDefault(); const q = $("#mkPregunta").value.trim(); if (!q) return; charla.push({ role: "user", content: q });
      hacer(e.submitter, "", async () => { try { const r = await m({ accion: "guia", historial: charla.slice(-10) }); charla.push({ role: "assistant", content: String(r.texto || "").replace(/\[\[[^\]]*\]\]/g, "").trim() || t("No tengo una respuesta ahora.", "I have no answer right now.") }); } catch (x) { charla.pop(); throw x; } }); };
    vigilar();
  }
  return { sondear, cargar, vista, enlazar };
})();

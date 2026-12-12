/* Pantalla «Mercado» del panel (fase 11B · 8a y 8b): «Investigar el mercado», «Recrear con mi marca»,
   «Recrear algo que me gustó» (desde un enlace o una captura) e «Ideas del día» (de las publicaciones propias).
   Habla con la función mercado-cliente usando el mismo enlace del panel. Usa los ayudantes de app.js (t, esc, marco, panel…).
   Todo lo que llega del servidor se escribe escapado. De otras cuentas se muestran números, su enlace público y (desde el
   2-dic-2026) su portada servida por Instagram; «Ver aquí» abre el post con el embed oficial de Instagram dentro del panel.
   La captura que sube la persona se achica aquí mismo y se manda una sola vez: el servidor la borra al terminar.
   (7-dic-2026) Marca y alcance: el filtro «Marca» es la misma tira de marcas de la Fase 6 (Marcas, arriba en Studio) y
   «Alcance» (Todo, Ecuador o Global) vive aquí. Los dos filtran el ranking, el «por qué funcionó» y el cruce, y
   «Investigar» se pide para ese filtro (sugiere cuentas comprobadas para agregar). Cada cuenta y cada hashtag de la lista
   lleva su marca (o «General») y su alcance, y se cambian ahí mismo. Sirve para cualquier cuenta con varias marcas.
   (7-dic-2026) «Recrear como video»: en cada reel del ranking, para los planes Completo y Empresas y las cuentas «sin tope»
   (los demás ven «Disponible en el plan Completo»). Antes de pedir se ve el costo y lo que queda del mes; después, cada paso,
   el video grande, «Descargar» y «Mandar a Aprobar». Si no pasa el control de calidad no se cobra: «Usarla igual» o «Descartar».
   (M2 · 9-dic-2026) Con el formato de Competencia: una o dos frases arriba, la cuadrícula grande con filtros en menús, el visor de
   Digital Whisper (visor.js) y las acciones de un toque; lo demás plegado. Toda publicación que se ve trae su «por qué funcionó».
   Todo botón de recrear o parecido abre la hoja del detalle (detalle.js) y, en Empresas, «Agendar una producción». */
"use strict";
const Mercado = (() => {
  const API_M = () => SUPABASE_URL + "/functions/v1/mercado-cliente";   // app.js se carga después: se lee al usarlo
  let E = null, R = null, REC = [], REFS = [], IDEAS = null, dias = (() => { const g = Number(window.Filtro ? Filtro.recordar("mk-dias") : 0); return g === 14 || g === 30 ? g : 7; })(), reloj = null, charla = [], cargando = false;
  let refAbierta = false, refError = "", refBorrador = { enlace: "", texto: "", producto: "" }, refImagen = null, ideando = false, ideasMotivo = null, ideasError = "";
  let refDet = null;   // (R2) el detalle de «Recrear algo que me gustó» mientras se pide el permiso de la foto y se reintenta
  let verTodas = false, hayMas = false;   // «Ver todas» las recreadas (3-dic): sin esto solo salen las 12 últimas
  // (7-dic) El alcance elegido se recuerda en este navegador; la marca es la de la tira de marcas (Marcas.valor()).
  const ALC_K = "dw-mk-alcance";
  let alcance = (() => { try { const v = localStorage.getItem(ALC_K); return v === "ecuador" || v === "global" ? v : ""; } catch (x) { return ""; } })();
  let editando = null;   // { tipo: "cuenta" | "hashtag", id }: la fila que se está cambiando de marca o alcance
  const varias = () => typeof Marcas !== "undefined" && Marcas.varias();
  const marcaSel = () => (varias() ? Marcas.valor() || "" : "");
  const filtro = () => ({ marca: marcaSel() || undefined, alcance: alcance || undefined });
  const hayFiltro = () => !!(marcaSel() || alcance);
  const ALC = () => ({ ecuador: t("Ecuador", "Ecuador"), global: t("Global", "Global") });
  const nombreFiltro = (f = { marca: marcaSel(), alcance }) => [f.marca, f.alcance ? ALC()[f.alcance] : ""].filter(Boolean).join(" · ") || t("Todo", "All");
  const etiquetaDe = (x) => `${x.marca ? esc(x.marca) : t("General", "General")} · ${esc(ALC()[x.alcance === "ecuador" ? "ecuador" : "global"])}`;
  const CON_FILTRO = ["estado", "ranking", "lista", "investigar", "cruce"];
  // (9-dic, N16) «Estilo de referencia»: la guía de estilo de cada marca (de las publicaciones de sus cuentas oficiales).
  let EST = null, estMarca = "", estCorre = false, estAviso = "", estFondo = false;
  let REELS = [], RINFO = null, reelFoco = null;   // (7-dic) reels en video: los de la cuenta y lo que permite su plan este mes
  // (M2 · 9-dic) La cuadrícula: filtros de esta pantalla (cuenta, hashtag y formato; la marca es la de Studio) y lo plegado abierto.
  let filC = "", filH = "", filF = (() => { const g = window.Filtro ? Filtro.recordar("mk-formato") : ""; return ["foto", "carrusel", "reel"].includes(g) ? g : ""; })();
  const abiertos = new Set();
  async function m(cuerpo, otra = true) {
    if (cuerpo.accion === "recreadas" && verTodas) cuerpo = { ...cuerpo, todas: true };
    if (CON_FILTRO.includes(cuerpo.accion)) cuerpo = { ...filtro(), ...cuerpo, ver_marca: marcaSel(), ver_alcance: alcance };
    if (!panelTok) panelTok = D.inicio?.panel?.token || (await api("panel_token")).token;
    const r = await fetch(API_M(), { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ token: panelTok, idioma: CWIdioma.idioma, ...cuerpo }) }); const j = await r.json().catch(() => ({}));
    if (r.status === 401 && otra) { panelTok = null; return m(cuerpo, false); }
    if (!r.ok) throw Object.assign(new Error(j.error || t("No se pudo completar.", "It could not be completed.")), { status: r.status, json: j });
    return j;
  }
  // ¿La cuenta tiene este módulo? Se pregunta una vez; si no, la pantalla ni aparece en el menú.
  async function sondear() { try { E = await m({ accion: "estado" }); D.merc = { activo: !!E.activo }; } catch (x) { D.merc = { activo: false }; } return D.merc; }
  const ponRecreadas = (c) => { REC = c.recreadas || []; REFS = c.referencias || []; hayMas = !!c.hay_mas; };
  async function cargar() {
    if (cargando) return; cargando = true;
    try { const [e, r, c] = await Promise.all([m({ accion: "estado" }), m({ accion: "ranking", dias }), m({ accion: "recreadas" })]); E = e; R = r; ponRecreadas(c); window.ponerCreditos?.(E.creditos);
      await cargarReels();
      if (varias()) { try { EST = await m({ accion: "estilo_ver" }); } catch (x) { EST = EST || null; } } else EST = null;
      if (E.ideas) { try { const i = await m({ accion: "ideas", solo_leer: true }); IDEAS = (i.ideas || []).length ? i : { ...i, ideas: [], motivo: i.motivo || ideasMotivo }; } catch (x) { IDEAS = IDEAS || { ideas: [] }; } } else IDEAS = null;
    } finally { cargando = false; }
    vigilar();
  }
  // Las ideas de hoy se arman cuando la persona toca el botón (8c: cuesta créditos; al abrir la pantalla solo se leen).
  // Si no salieron, se explica por qué y no se insiste. Si el plan no alcanza, el servidor responde 402 y se muestra el límite.
  async function idear() {
    if (ideando || !E?.ideas || !puede() || !IDEAS || (IDEAS.ideas || []).length || IDEAS.motivo) return;
    { const a = alcanza(costoIdeas()); if (!a.ok) return void sinCreditos(t("Las ideas del día", "Today's ideas"), costoIdeas(), a.restantes); }
    ideando = true; ideasError = ""; pintar();
    try { IDEAS = await m({ accion: "ideas" }); if (!(IDEAS.ideas || []).length) ideasMotivo = IDEAS.motivo = IDEAS.motivo || "mas_tarde"; else window.refrescarCreditos?.(); }
    catch (x) { if (x.status === 402 || x.json?.limite) { ideasError = msj(CWError.texto(x)); sinCreditos(t("Las ideas del día", "Today's ideas"), costoIdeas(), alcanza(0).restantes); } else { IDEAS = { ideas: [], motivo: "mas_tarde" }; ideasMotivo = "mas_tarde"; } }
    ideando = false; if (enMercado()) { guardaBorrador(); pintar(); }
  }
  async function cargarReels() {
    RINFO = E?.reel_video || null;
    if (!RINFO?.encendido) { REELS = []; return; }
    try { const v = await m({ accion: "reel_ver" }); REELS = v.reels || []; RINFO = v.info || RINFO; } catch (x) { /* se queda con lo que había */ }
  }
  const enMercado = () => (location.hash || "").indexOf("#/mercado") === 0;
  // Lo que la persona lleva escrito en el formulario se guarda antes de cada repintado (la pantalla se vuelve a dibujar entera).
  const guardaBorrador = () => { if (refAbierta && $("#mkRefEnlace")) refBorrador = { enlace: $("#mkRefEnlace").value, texto: $("#mkRefTexto").value, producto: $("#mkRefProd")?.value || "" }; };
  const corriendo = () => E?.ultima?.estado === "corriendo";
  const REEL_ACTIVO = ["cuadros", "pidiendo", "uniendo", "control"];
  const armando = () => REC.some((x) => ["pendiente", "compuesta", "lista"].includes(x.estado)) || REFS.some((x) => ["procesando", "en_imagen"].includes(x.estado)) || REELS.some((x) => REEL_ACTIVO.includes(x.estado));
  // Mientras algo se arma, se vuelve a preguntar cada 5 segundos. Si la persona está escribiendo en el formulario, no se repinta.
  const escribiendo = () => refAbierta && !!document.activeElement && !!document.activeElement.closest && !!document.activeElement.closest("#mkRef");
  function vigilar() { clearTimeout(reloj); if (!(corriendo() || armando()) || PANTALLA !== "mercado" && !enMercado()) return; reloj = setTimeout(async () => { try { await cargar(); if (enMercado() && !escribiendo()) { guardaBorrador(); pintar(); } } catch (x) { /* se reintenta al volver */ } }, 5000); }
  // (Fase 9 · 5-dic) Me gusta, comentarios y vistas con ícono propio (antes ♥ 💬 ▶, que en varios teléfonos salen como emoji) y con
  // su nombre para quien usa lector de pantalla (con aria-label: un texto escondido con posición absoluta, dentro de la fila
  // de ideas que se desliza, ensanchaba la página entera).
  const cifrasIG = (p) => [["corazon", p.me_gusta, t("me gusta", "likes")], ["chat", p.comentarios, t("comentarios", "comments")], ...(p.vistas ? [["play", p.vistas, t("vistas", "views")]] : [])].map((x) => `<span class="mk-num" role="img" title="${x[2]}" aria-label="${x[2]}: ${num(x[1])}">${Piezas.ico(x[0])}${num(x[1])}</span>`).join(" · ");
  const num = (n) => (n == null ? "—" : Number(n) >= 1e6 ? (n / 1e6).toFixed(1).replace(".", t(",", ".")) + " M" : Number(n) >= 1e4 ? Math.round(n / 1000) + " k" : Number(n).toLocaleString(EN() ? "en-US" : "es-EC"));
  const fecha = (iso) => new Date(iso).toLocaleDateString(EN() ? "en-US" : "es-EC", { day: "numeric", month: "short", timeZone: "America/Guayaquil" });
  const cuando = (iso) => new Date(iso).toLocaleString(EN() ? "en-US" : "es-EC", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "America/Guayaquil" });
  const DIA = { domingo: "Sunday", lunes: "Monday", martes: "Tuesday", "miércoles": "Wednesday", jueves: "Thursday", viernes: "Friday", "sábado": "Saturday" };
  const FMT = { foto: ["Foto", "Photo"], carrusel: ["Carrusel", "Carousel"], reel: ["Reel", "Reel"], video: ["Video", "Video"] };
  const enlaceIG = (u) => (/^https:\/\/www\.instagram\.com\//.test(String(u || "")) ? esc(u) : "#");
  // El código del post (instagram.com/p/<código>/ o /reel/<código>/) para el embed oficial.
  const codigoIG = (u) => { const x = String(u || "").match(/^https:\/\/www\.instagram\.com\/(?:[A-Za-z0-9_.]+\/)?(?:p|reel|reels|tv)\/([A-Za-z0-9_-]{5,40})/); return x ? x[1] : null; };
  const portadaOk = (u) => /^https:\/\/[a-z0-9.-]+\.(cdninstagram\.com|fbcdn\.net)\//i.test(String(u || ""));
  const ICONO = { VIDEO: Piezas.ico("play"), CAROUSEL_ALBUM: Piezas.ico("laminas"), IMAGE: Piezas.ico("imagen") };   // (Fase 9) antes ▶ ▦ ◼, que en varios teléfonos salen como emoji
  function tarjeta(p, i) {
    const a = p.analisis, de = p.cuenta ? "@" + p.cuenta : "#" + (p.hashtag || "");
    const portada = portadaOk(p.portada) ? `<img src="${esc(p.portada)}" alt="" loading="lazy" referrerpolicy="no-referrer" decoding="async">` : "";
    return `<article class="mk-p tarjeta"><div class="mk-n" aria-hidden="true">${i + 1}</div>
      <button type="button" class="mk-portada ${portada ? "" : "sin"}" data-mk-ver="${Number(p.id)}" aria-label="${t("Ver el post aquí", "View the post here")}">${portada}<span class="mk-ic" aria-hidden="true">${ICONO[p.tipo] || ICONO.IMAGE}</span><span class="mk-vt">${t("Ver aquí", "View here")}</span></button><div class="mk-c">
      <div class="mk-l1"><b>${esc(de)}</b>${p.puntaje != null ? `<span class="pill ok" title="${t("Me gusta más dos veces los comentarios, por cada 1.000 seguidores", "Likes plus twice the comments, per 1,000 followers")}">${esc(String(p.puntaje).replace(".", t(",", ".")))} ${t("por 1.000 seguidores", "per 1,000 followers")}</span>` : ""}
        <span class="mono mk-nums">${cifrasIG(p)}</span></div>
      <div class="mono mk-l2">${esc(fecha(p.publicado))} · ${esc(EN() ? DIA[p.dia] || p.dia : p.dia)} ${String(Number(p.hora) || 0).padStart(2, "0")}:00${p.seguidores ? ` · ${num(p.seguidores)} ${t("seguidores", "followers")}` : ""}${p.alcance ? ` <span class="mk-tg">${etiquetaDe(p)}</span>` : ""}</div>
      ${a ? `<div class="chips mk-ch"><span>${esc(t(...(FMT[a.formato] || [a.formato, a.formato])))}</span><span>${esc(a.tema)}</span><span>${t("Gancho", "Hook")}: ${esc(a.gancho)}</span></div>
        <p class="mk-pq"><b>${t("Por qué funcionó", "Why it worked")}:</b> ${esc(a.por_que)}</p>${a.escena ? `<p class="ayuda">${t("Qué se ve", "What you see")}: ${esc(a.escena)}</p>` : ""}` : ""}
      <div class="mk-b"><button class="btn chico" type="button" data-mk-ver="${Number(p.id)}">${t("Ver aquí", "View here")}</button><a class="btn chico fantasma" href="${enlaceIG(p.enlace)}" target="_blank" rel="noopener noreferrer">${t("Ver en Instagram", "View on Instagram")} ${Piezas.ico("abrir")}</a>
        ${p.cuenta && esReel(p) && RINFO?.encendido && puede() ? botonReel(p) : ""}
        ${botonRecrear(p)}</div></div></article>`;
  }
  // (M2 · 9-dic) «Recrear con mi marca» en TODAS las publicaciones, también las de hashtag (antes solo las de cuentas).
  // Si la cuenta no hace imágenes nuevas, «Pedir un post así» (lleva la referencia a «Crear un post»). En la cuadrícula el botón es
  // corto (el costo se ve en el visor y en la hoja, antes de confirmar).
  function botonRecrear(p, grande = false, corto = false) {
    if (!puede()) return "";
    const c = grande ? "btn pri" : "btn chico pri";
    if (!E?.imagenes) return `<button class="${grande ? "btn" : "btn chico"}" type="button" data-mk-pedir="${Number(p.id)}">${Piezas.ico("mas")} ${t("Pedir un post así", "Request a post like it")}</button>`;
    if (!alcanza(costoRecrear()).ok) return `<a class="${c}" href="${PLAN}" title="${t("No te alcanzan los créditos de este mes", "Not enough credits this month")}">${Piezas.ico("subir")} ${t("Mejorar plan para recrear", "Upgrade to recreate")}</a>`;
    const cuesta = costoRecrear() && !corto ? ` · ${Number(p.laminas) > 1 ? t("hasta ", "up to ") : ""}${creditos(costoRecrearN(Number(p.laminas) || 1))}` : "";
    return `<button class="${c}" type="button" data-recrear="${Number(p.id)}">${grande ? Piezas.ico("chispa") + " " : ""}${t("Recrear con mi marca", "Recreate with my brand")}${cuesta}</button>`;
  }
  // ---------- Recrear como video (7-dic-2026) ----------
  const esReel = (p) => p.tipo === "VIDEO" || p.producto_tipo === "REELS" || ["reel", "video"].includes(p.analisis?.formato);
  const costoReel = () => Number(RINFO?.creditos || 63);
  const quedanReels = (I) => (!I ? "" : I.sin_tope ? t("Sin tope de reels en video este mes.", "No cap on video reels this month.") : I.tope != null ? t(`Te quedan ${Number(I.quedan)} de ${Number(I.tope)} reels en video este mes.`, `You have ${Number(I.quedan)} of ${Number(I.tope)} video reels left this month.`) : "");
  function botonReel(p) {
    const I = RINFO, rot = `${Piezas.ico("play")} ${t("Recrear como video", "Recreate as video")}`;
    if (!I.permitido) return `<a class="btn chico mk-rvb" href="${PLAN}" data-reel-plan title="${t("Recrear un reel como video es de los planes Completo y Empresas", "Recreating a reel as video is part of the Complete and Business plans")}">${rot} · ${t("Disponible en el plan Completo", "Available on the Complete plan")}</a>`;
    if (I.motivo) return `<button class="btn chico mk-rvb" type="button" disabled>${rot} · ${I.motivo === "tope_mes" ? t(`Ya usaste tus ${Number(I.tope)} de este mes`, `You used your ${Number(I.tope)} this month`) : t("Vuelve el próximo mes", "Back next month")}</button>`;
    if (!alcanza(costoReel()).ok) return `<a class="btn chico mk-rvb" href="${PLAN}" title="${t("No te alcanzan los créditos de este mes", "Not enough credits this month")}">${Piezas.ico("subir")} ${t("Mejorar plan para recrear como video", "Upgrade to recreate as video")}</a>`;
    return `<button class="btn chico osc mk-rvb" type="button" data-reel-video="${Number(p.id)}">${rot} · ${creditos(costoReel())}</button><span class="ayuda mk-rvq">${esc(quedanReels(I))}</span>`;
  }
  const PASOS_REEL = () => [t("Fotos con tu producto", "Photos with your product"), t("Video de cada toma", "Video for each shot"), t("Uniendo, tu frase y el cierre", "Joining, your line and closing"), t("Control de calidad", "Quality check")];
  function vReel(x) {
    const activo = REEL_ACTIVO.includes(x.estado), c = x.control || {};
    const pasos = activo ? `<ol class="mk-rvp" aria-label="${t("Cómo va", "Progress")}">${PASOS_REEL().map((p, i) => `<li class="${i + 1 < x.paso ? "hecho" : i + 1 === x.paso ? "ahora" : ""}"${i + 1 === x.paso ? ' aria-current="step"' : ""}>${i + 1 === x.paso ? '<span class="cargando"></span>' : i + 1 < x.paso ? Piezas.ico("check") : ""}${esc(p)}</li>`).join("")}</ol><p class="ayuda">${t("Puede tardar unos minutos. Puedes seguir en otra pantalla: te avisamos en la campana cuando esté.", "It can take a few minutes. You can keep working elsewhere: we'll let you know in the notifications when it's ready.")}</p>` : "";
    const video = x.video ? `<video class="mk-rvv" src="${esc(x.video)}" ${x.portada ? `poster="${esc(x.portada)}"` : ""} controls playsinline preload="metadata" aria-label="${t("Tu reel en video", "Your video reel")}"></video>` : "";
    const estado = { cuadros: t("Haciendo las fotos con tu producto…", "Making the photos with your product…"), pidiendo: t("Haciendo el video de cada toma…", "Making the video for each shot…"), uniendo: t("Uniendo las tomas con tu frase y tu cierre…", "Joining the shots with your line and closing…"), control: t("Revisando la calidad…", "Checking quality…"),
      listo: t("Listo", "Ready"), en_cola: t("Por aprobar", "Awaiting approval"), descartado: c.revisada === "descartada" ? t("Descartado", "Discarded") : t("No pasó el control", "Did not pass the check"), error: t("No se pudo", "Failed") }[x.estado] || x.estado;
    const descargar = x.descarga ? `<a class="btn chico" href="${esc(x.descarga)}" download="reel-${Number(x.id)}.mp4">${Piezas.ico("bajar")} ${t("Descargar", "Download")}</a>` : "";
    const rev = x.revisable ? `<div class="mk-rev"><b>${t("Lo que vio el control de calidad", "What the quality check saw")}</b><span class="ayuda">${esc(msj(c.motivo || ""))}</span>
      ${(c.cuadros || []).some((q) => !q.pasa && q.url) ? `<div class="mk-rvc">${c.cuadros.filter((q) => !q.pasa && q.url).slice(0, 3).map((q) => `<figure><img src="${esc(q.url)}" alt="${esc(t(`Cuadro de la toma ${q.toma}`, `Frame from shot ${q.toma}`))}" loading="lazy" decoding="async"><figcaption class="ayuda">${t("Toma", "Shot")} ${Number(q.toma)}${q.motivo ? `: ${esc(q.motivo)}` : ""}</figcaption></figure>`).join("")}</div>` : ""}
      <span class="ayuda">${t("No se cobró.", "You were not charged.")}</span>${puede() ? `<span class="mk-rev-b"><button class="btn chico pri" type="button" data-reel-usar="${Number(x.id)}">${t("Usarla igual", "Use it anyway")} · ${creditos(x.creditos_reel || costoReel())}</button><button class="btn chico" type="button" data-reel-quitar="${Number(x.id)}">${t("Descartar", "Discard")}</button></span>` : ""}</div>` : "";
    const botones = x.estado === "listo" ? `<span class="mk-rev-b">${puede() ? `<button class="btn chico pri" type="button" data-reel-aprobar="${Number(x.id)}">${t("Mandar a Aprobar", "Send to Approve")}</button>` : ""}${descargar}</span>`
      : x.estado === "en_cola" ? `<span class="mk-rev-b">${Number(x.post) > 0 ? `<button class="btn chico pri" type="button" data-abrir-post="${Number(x.post)}">${t("Abrir en Aprobar", "Open in Approve")}</button>` : ""}${descargar}</span>`
      : x.revisable ? `<span class="mk-rev-b">${descargar}</span>` : "";
    const otra = (x.estado === "error" || (x.estado === "descartado" && !x.reintentado)) && puede() && RINFO?.encendido ? `<span class="mk-rev-b"><button class="btn chico" type="button" data-reel-otra="${Number(x.id)}">${t("Intentar otra vez", "Try again")} · ${creditos(costoReel())}</button></span><span class="ayuda">${t("Es un intento extra: se cobra aunque no pase el control.", "It's an extra attempt: charged even if it doesn't pass the check.")}</span>` : "";
    return `<article class="tarjeta mk-rv ${activo ? "armando" : ""}" id="reel-${Number(x.id)}" aria-busy="${activo}">${video}<div class="mk-rvt">
      <span class="pill ${x.estado === "listo" ? "ok" : x.estado === "en_cola" ? "pend" : ["error", "descartado"].includes(x.estado) ? "mal" : ""}">${esc(estado)}</span>
      <b>${esc(x.titulo || t("Reel en video", "Video reel"))}</b>${x.segundos ? `<span class="mono">${t(`${Number(x.tomas?.length || 0)} tomas y cierre · ${String(x.segundos).replace(".", ",")} s`, `${Number(x.tomas?.length || 0)} shots and closing · ${x.segundos} s`)}${x.una_toma ? ` · ${t("una sola toma", "a single shot")}` : ""}</span>` : ""}
      ${x.estado === "listo" || x.estado === "en_cola" ? `<span class="ayuda">${x.creditos ? t(`Usó ${creditos(x.creditos)}.`, `Used ${creditos(x.creditos)}.`) : ""} ${t("Nada se publica sin tu aprobación.", "Nothing is published without your approval.")}</span>` : ""}
      ${x.estado === "error" ? `<span class="ayuda">${esc(msj(x.motivo || ""))} ${t("No se cobró.", "You were not charged.")}</span>` : ""}${x.estado === "descartado" && c.revisada === "descartada" ? `<span class="ayuda">${t("No se cobró.", "You were not charged.")}</span>` : ""}
      ${pasos}${rev}${botones}${otra}${x.texto && !activo ? `<details class="mk-an"><summary>${t("Texto de la publicación", "Post caption")}</summary><p class="ayuda" style="white-space:pre-wrap">${esc(x.texto)}</p></details>` : ""}</div></article>`;
  }
  function vReels() {
    if (!REELS.length) return "";
    return `<section class="mk-s" id="mkReels" aria-labelledby="mkReelsT"><h2 id="mkReelsT">${t("Reels en video", "Video reels")}</h2><p class="ayuda">${t("Hechos con la foto real de tu producto. Se cobran solo si pasan el control de calidad. Nada se publica sin tu aprobación.", "Made with the real photo of your product. Charged only if they pass the quality check. Nothing is published without your approval.")} ${esc(quedanReels(RINFO))}</p>
      <div class="mk-rvs">${REELS.map(vReel).join("")}</div></section>`;
  }
  function vUltima() {
    const u = E?.ultima; if (!u) return `<div class="aviso info" role="status">${t("Todavía no has investigado tu mercado. Toca el botón: tarda cerca de un minuto.", "You have not researched your market yet. Tap the button: it takes about a minute.")}</div>`;
    if (u.estado === "corriendo") return `<div class="aviso info" role="status"><span class="cargando"></span> ${t("Investigando tu mercado… puedes seguir en otra pantalla.", "Researching your market… you can keep working elsewhere.")}</div>`;
    if (u.estado === "error") return `<div class="aviso mal" role="alert"><b>${t("La última investigación no se pudo completar.", "The last research could not be completed.")}</b> ${esc(u.error || "")}</div>`;
    return `<div class="aviso ok" role="status">${t("Última investigación", "Last research")}${u.filtro ? ` (${esc(nombreFiltro({ marca: u.filtro.marca || "", alcance: u.filtro.alcance || "" }))})` : ""}: ${esc(cuando(u.creado))} · ${Number(u.cuentas)} ${t("cuentas", "accounts")} · ${Number(u.posts)} ${t("publicaciones", "posts")}${(u.avisos || []).length ? ` · ${t("avisos", "notes")}: ${esc(u.avisos.slice(0, 3).join("; "))}` : ""}</div>`;
  }
  function vCruce() {
    const c = E?.ultima?.cruce;
    // (7-dic) Con un filtro elegido y sin cruce todavía: se arma a pedido (no lee Instagram; usa lo ya investigado).
    if ((!c || !(c.cruces || []).length) && hayFiltro()) return `<section class="mk-s"><h2>${t("Mercado vs. tus clientes", "Market vs. your customers")} · ${esc(nombreFiltro())}</h2><p class="ayuda">${t("Todavía no cruzamos este filtro con lo que te dicen tus clientes.", "We have not crossed this filter with what your customers say yet.")}</p>${puede() ? `<button class="btn chico" type="button" id="mkCruce">${Piezas.ico("chispa")} ${t("Cruzar con mis clientes", "Cross with my customers")}</button>` : ""}</section>`;
    if (!c || !(c.cruces || []).length) return "";
    return `<section class="mk-s"><h2>${t("Mercado vs. tus clientes", "Market vs. your customers")}${hayFiltro() ? ` · ${esc(nombreFiltro())}` : ""}</h2><p class="ayuda">${c.sin_escucha ? t("Aún no hay mensajes de tus clientes este mes: el cruce usa solo el mercado.", "No customer messages this month yet: this uses the market only.") : t("Lo que gusta afuera, frente a lo que te preguntan a ti.", "What works out there, next to what your customers ask you.")}</p>
      <div class="mk-x">${c.cruces.map((x) => `<div class="tarjeta"><span class="mono">${t("Gusta en el mercado", "Works in the market")}</span><p>${esc(x.mercado)}</p><span class="mono">${t("Tus clientes", "Your customers")}</span><p>${esc(x.clientes)}</p><span class="mono">${t("Oportunidad", "Opportunity")}</span><p><b>${esc(x.oportunidad)}</b></p>${x.por_que ? `<p class="ayuda mk-pqc"><b>${t("Por qué", "Why")}:</b> ${esc(x.por_que)}${x.coherencia ? ` <span class="mono">${t(`Coherencia ${Number(x.coherencia.cumple)}/${Number(x.coherencia.de)}`, `Coherence ${Number(x.coherencia.cumple)}/${Number(x.coherencia.de)}`)}</span>` : ""}</p>` : ""}</div>`).join("")}</div>${c.coherencia && Number(c.coherencia.descartados) > 0 ? `<p class="ayuda">${t(`${Number(c.coherencia.descartados) === 1 ? "1 cruce no se muestra" : `${Number(c.coherencia.descartados)} cruces no se muestran`}: no pasaron la revisión de coherencia.`, `${Number(c.coherencia.descartados)} not shown: they did not pass the coherence check.`)}</p>` : ""}</section>`;
  }
  const ESTADO = () => ({ pendiente: t("Armando la imagen…", "Building the image…"), compuesta: t("Revisando la calidad…", "Checking quality…"), lista: t("Pasando a tu cola…", "Moving to your queue…"), en_cola: t("Por aprobar", "Awaiting approval"), descartada: t("No se propuso", "Not proposed"), error: t("No se pudo", "Failed") });
  function vRecreadas() {
    if (!REC.length && !REFS.length) return "";
    return `<section class="mk-s"><h2>${t("Recreadas con tu marca", "Recreated with your brand")}</h2><p class="ayuda">${t("Quedan por aprobar, como todo. Nada se publica solo.", "They wait for your approval, like everything. Nothing is published on its own.")}</p>${hayMas || verTodas ? `<button class="btn chico" type="button" data-todas>${verTodas ? t("Ver solo las últimas", "Show only the latest") : t("Ver todas", "See all")}</button>` : ""}
      <div class="mk-r">${REFS.map((x) => `<figure class="tarjeta"><div class="mk-v" aria-hidden="true">${x.estado === "procesando" || x.estado === "en_imagen" ? '<span class="cargando"></span>' : "—"}</div>
        <figcaption><span class="pill ${x.estado === "descartada" || x.estado === "error" ? "mal" : ""}">${esc(ESTADO_REF()[x.estado] || x.estado)}</span><b>${t("De tu referencia", "From your reference")}</b>${x.motivo ? `<span class="ayuda">${esc(msj(x.motivo))}</span>` : ""}
        ${x.enlace ? `<a class="ayuda" href="${enlaceWeb(x.enlace)}" target="_blank" rel="noopener noreferrer">${t("Ver la referencia", "View the reference")} ${Piezas.ico("abrir")}</a>` : ""}${vAnalisis(x.analisis)}</figcaption></figure>`).join("")}${REC.map((x) => `<figure class="tarjeta"><button class="mk-abrir" type="button" data-detalle="${Number(x.id)}" aria-label="${esc(t("Ver detalle", "See details"))}">${x.url ? `<img src="${esc(x.url)}" alt="${esc(x.titulo || t("Pieza recreada", "Recreated piece"))}" loading="lazy" decoding="async">` : `<div class="mk-v" aria-hidden="true">${["pendiente", "compuesta", "lista"].includes(x.estado) ? '<span class="cargando"></span>' : "—"}</div>`}</button>
        <figcaption><span class="pill ${x.estado === "en_cola" ? "pend" : x.estado === "descartada" || x.estado === "error" ? "mal" : ""}">${esc(x.estado === "lista" && Number(x.laminas) > 1 ? t("Terminando las láminas…", "Finishing the slides…") : ESTADO()[x.estado] || x.estado)}</span><b>${esc(x.titulo || "")}</b>${Number(x.laminas) > 1 ? `<span class="mono">${t(`Carrusel · ${Number(x.laminas)} láminas`, `Carousel · ${Number(x.laminas)} slides`)}</span>` : ""}${x.fuente === "referencia" ? `<span class="mono">${t("De tu referencia", "From your reference")}</span>` : x.fuente === "idea" ? `<span class="mono">${t("De una idea del día", "From an idea of the day")}</span>` : ""}${x.motivo ? `<span class="ayuda">${esc(msj(x.motivo))}</span>` : ""}
        <span class="mk-rev-b"><button class="btn chico" type="button" data-detalle="${Number(x.id)}">${x.estado === "descartada" || x.estado === "error" ? t("Ver qué pasó", "See what happened") : t("Ver detalle", "See details")}</button>${x.estado === "en_cola" && Number(x.post) > 0 ? `<button class="btn chico" type="button" data-abrir-post="${Number(x.post)}">${t("Abrir en Aprobar", "Open in Approve")}</button>` : ""}</span>
        ${x.revision ? vRevision(x) : ""}${x.texto ? `<span class="ayuda mk-t">${esc(x.texto)}</span>` : ""}${x.estado === "en_cola" && Number(x.post) > 0 && puede() ? `<button class="btn chico pri" type="button" data-aprobar="${Number(x.post)}">${t("Aprobar", "Approve")}</button>` : ""}${x.fuente === "referencia" ? vAnalisis(x.analisis) : ""}</figcaption></figure>`).join("")}</div></section>`;
  }
  // Lo que el control de calidad descartó (2-dic-2026): se ve la imagen y lo que vio el control, y la persona decide.
  const NOTA_CONTROL = () => ({ forma: t("Forma", "Shape"), etiqueta: t("Etiqueta", "Label"), logo: "Logo", color: "Color", escena: t("Escena", "Scene"), integracion: t("Integración", "Blending") });
  function vRevision(x) {
    const r = x.revision || {}, n = Object.entries(r.notas || {});
    return `<div class="mk-rev"><b>${t("Lo que vio el control de calidad", "What the quality check saw")}</b>${r.motivo ? `<span class="ayuda">${esc(r.motivo)}</span>` : ""}
      ${n.length ? `<span class="mono">${n.map(([k, v]) => `${esc(NOTA_CONTROL()[k] || k)} ${Number(v)}/10`).join(" · ")}</span>` : ""}${r.intrusos ? `<span class="ayuda">${t("Apareció algo que no es de tu marca.", "Something that is not from your brand appeared.")}</span>` : ""}${r.entera === false ? `<span class="ayuda">${t("Tu producto no sale entero.", "Your product is not fully visible.")}</span>` : ""}${(r.consejos || []).length ? `<b>${t("Para que salga mejor", "To get a better result")}</b><ul class="mk-cons">${r.consejos.map((c) => `<li>${esc(ud(c))}</li>`).join("")}</ul>` : ""}
      ${puede() ? `<span class="mk-rev-b"><button class="btn chico pri" type="button" data-rev-usar="${Number(x.id)}" data-laminas="${Number(x.laminas) || 1}">${t("Usarla igual", "Use it anyway")}</button><button class="btn chico" type="button" data-rev-quitar="${Number(x.id)}">${t("Descartar", "Discard")}</button></span>` : ""}</div>`;
  }
  // «Ver qué pasó» (3-dic): cada opción que sacó y cada lámina, grandes, con lo que vio el control; y desde ahí decidir.
  async function verDetalle(id) {
    let d; try { d = await m({ accion: "detalle_recreada", id }); } catch (x) { return toast(CWError.texto(x)); }
    const notas = (x) => { const n = Object.entries(x.notas || {}); return n.length ? `<span class="mono">${n.map(([k, v]) => `${esc(NOTA_CONTROL()[k] || k)} ${Number(v)}/10`).join(" · ")}</span>` : ""; };
    const ver = (x) => (x.veredicto === "pasa" ? `<span class="pill ok">${t("Pasó el control", "Passed the check")}</span>` : x.sin_vision ? `<span class="pill">${t("Sin revisar", "Not checked")}</span>` : x.veredicto ? `<span class="pill mal">${t("No pasó", "Did not pass")}</span>` : "");
    const bloque = (x, titulo) => `<div class="mk-det">${x.url ? `<a href="${esc(x.url)}" target="_blank" rel="noopener" aria-label="${esc(t("Ver la imagen en grande", "See the image full size"))}"><img src="${esc(x.url)}" alt="" loading="lazy" decoding="async"></a>` : `<div class="mk-v">—</div>`}<div><b>${esc(titulo)}</b> ${ver(x)}${x.motivo ? `<p class="ayuda">${esc(x.motivo)}</p>` : ""}${notas(x)}${x.intrusos ? `<p class="ayuda">${t("Apareció algo que no es de tu marca.", "Something that is not from your brand appeared.")}</p>` : ""}${x.aviso ? `<p class="ayuda">${esc(msj(x.aviso))}</p>` : ""}${x.url ? "" : `<p class="ayuda">${t("Esta imagen no se guardó.", "This image was not kept.")}</p>`}</div></div>`;
    const varias = d.intentos.length > 1, uno = d.laminas.length ? t("Lámina 1", "Slide 1") : t("La imagen", "The image");
    const cuerpo = `${d.frase ? `<p class="ayuda">${t("Frase encima", "Overlay phrase")}: «${esc(d.frase)}»</p>` : ""}${d.intentos.map((x) => bloque(x, varias ? `${uno} · ${x.cual === 1 ? t("primera opción", "first option") : t("segunda opción", "second option")}` : uno)).join("")}${d.laminas.map((x) => bloque(x, t(`Lámina ${x.n}`, `Slide ${x.n}`))).join("")}${(d.consejos || []).length ? `<b>${t("Para que salga mejor", "To get a better result")}</b><ul class="mk-cons">${d.consejos.map((c) => `<li>${esc(ud(c))}</li>`).join("")}</ul>` : ""}${d.texto ? `<p class="ayuda" style="white-space:pre-wrap">${esc(d.texto)}</p>` : ""}`;
    const botones = [{ valor: "cancelar", texto: t("Cerrar", "Close") }];
    if (d.revisable && puede()) { botones.unshift({ valor: "descartar", texto: t("Descartar", "Discard") }); botones.push({ valor: "usar", texto: t("Usarla igual", "Use it anyway"), pri: true }); }
    if (Number(d.post) > 0) botones.push({ valor: "abrir", texto: t("Abrir en Aprobar", "Open in Approve"), pri: true });
    const p = window.preguntar({ titulo: d.titulo || t("Pieza recreada", "Recreated piece"), cuerpo, botones });
    $("#stDialogo")?.classList.add("ancho");
    const v = await p; $("#stDialogo")?.classList.remove("ancho");
    if (v === "usar") $(`[data-rev-usar="${id}"]`)?.click();
    if (v === "descartar") $(`[data-rev-quitar="${id}"]`)?.click();
    if (v === "abrir") { pzSel = Number(d.post); D.posts = null; location.hash = "#/aprobar"; }
  }
  // Mensajes del servidor que pueden salir en inglés (el servidor los guarda en español).
  const EN_MSG = { "Se parecía demasiado al original.": "It looked too much like the original.", "El control de calidad la descartó.": "Quality control discarded it.", "No se pudo armar la imagen.": "The image could not be built.",
    "Se parecía demasiado a tu referencia.": "It looked too much like your reference.", "No se pudo comparar con la referencia.": "It could not be compared with the reference.",
    "El control de calidad descartó la imagen. No se cobró: puedes intentarlo otra vez.": "Quality control discarded the image. You were not charged: you can try again.",
    "El texto salió demasiado parecido al de tu referencia. No se propone: se recrea la idea, no la pieza.": "The text came out too close to your reference. It is not proposed: we recreate the idea, not the piece.",
    "La imagen salió demasiado parecida a tu referencia. No se propone: se recrea la idea, no la pieza.": "The image came out too close to your reference. It is not proposed: we recreate the idea, not the piece.",
    "Eso no parece una publicación ni un anuncio que podamos usar de referencia. Prueba con otra.": "That does not look like a post or an ad we can use as a reference. Try another one.",
    "No se pudo pasar la pieza a tu cola.": "The piece could not be moved to your queue.", "No se pudo guardar la captura. Inténtalo otra vez.": "The screenshot could not be saved. Please try again.",
    "Se cortó antes de terminar. Inténtalo otra vez.": "It stopped before finishing. Please try again.", "No se pudo analizar la referencia. Inténtalo otra vez.": "The reference could not be analyzed. Please try again.",
    "No se pudo completar. Inténtalo otra vez.": "It could not be completed. Please try again.", "Venció el plazo para compararla con la referencia.": "The time to compare it with the reference ran out.",
    "Esa página no permite que la lean programas (su robots.txt). Sube una captura o pega el texto.": "That page does not allow programs to read it (its robots.txt). Upload a screenshot or paste the text.",
    "No se pudo abrir esa página. Sube una captura o pega el texto.": "That page could not be opened. Upload a screenshot or paste the text.",
    "Ese enlace no se puede abrir desde aquí. Sube una captura o pega el texto.": "That link cannot be opened from here. Upload a screenshot or paste the text.",
    "En esa página no encontramos texto para leer. Sube una captura.": "We found no text to read on that page. Upload a screenshot.",
    "Pega un enlace o sube una captura de lo que te gustó.": "Paste a link or upload a screenshot of what you liked.", "Ya hay una referencia en análisis. Espera a que termine.": "A reference is already being analyzed. Wait for it to finish.",
    "Por hoy ya se usaron todas las referencias del día. Mañana puedes subir más.": "Today's references are used up. You can upload more tomorrow.",
    "Ese enlace no es válido. Pégalo completo, como aparece al compartir la publicación.": "That link is not valid. Paste it in full, as shown when you share the post.",
    "Ese enlace no se puede usar. Pega el enlace público de la publicación o de la página.": "That link cannot be used. Paste the public link of the post or page.",
    "No se pudo leer la imagen. Súbela como JPG o PNG de hasta 3 MB.": "The image could not be read. Upload it as a JPG or PNG up to 3 MB.",
    "Tu plan llegó a los créditos de este mes.": "Your plan has reached this month's credits.", "Tu plan llegó a su límite de uso de este mes.": "Your plan has reached its usage limit for this month.",
    "Tu prueba gratuita terminó. Elige un plan para seguir.": "Your free trial has ended. Choose a plan to continue.", "Tu plan no lo permite.": "Your plan does not allow it.",
    "Disponible en el plan Completo.": "Available on the Complete plan.", "Recrear reels como video todavía no está encendido.": "Recreating reels as video is not turned on yet.",
    "Por ahora se llegó al tope de gasto de video. Inténtalo más tarde.": "The video spending cap was reached for now. Try again later.", "Por ahora se llegó al tope de gasto de video.": "The video spending cap was reached for now.",
    "No salió bien la foto con tu producto para una de las tomas.": "The photo with your product did not come out well for one of the shots.", "El proveedor de video no pudo hacer una toma.": "The video provider could not make one of the shots.",
    "El proveedor de video no aceptó una toma.": "The video provider did not accept one of the shots.", "No se pudo bajar una toma del proveedor.": "A shot could not be downloaded from the provider.", "No se pudo armar el video.": "The video could not be put together.",
    "No se pudo terminar a tiempo.": "It could not be finished in time.", "No se pudo revisar el video.": "The video could not be checked.", "No se pudieron leer los cuadros del video para revisarlo.": "The video frames could not be read to check it.",
    "Para recrear un reel como video, primero permite usar la foto de tu producto (Studio → Tu marca).": "To recreate a reel as video, first allow using your product photo (Studio → Your brand).",
    "Los reels en video no están disponibles ahora. Inténtalo más tarde.": "Video reels are not available right now. Try again later.", "Ese reel todavía no está listo.": "That reel is not ready yet.", "Ese reel ya no se puede revisar.": "That reel can no longer be reviewed." };
  const RED_EN = { instagram: "Instagram", tiktok: "TikTok", red: "that social network" };
  const msj = (s, j) => (!EN() ? s : j?.falta_captura ? `We don't read ${RED_EN[j.red] || "social network"} pages: we only use what you upload. Take a screenshot of the post, upload it here and, if you like, paste its text too.` : EN_MSG[s] || s);
  const esRed = (u) => { try { const x = String(u || "").trim(), h = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(x) ? x : "https://" + x).hostname.toLowerCase(); return /(^|\.)(instagram\.com|instagr\.am|tiktok\.com|facebook\.com|fb\.watch|x\.com|twitter\.com|threads\.net|threads\.com|youtube\.com|youtu\.be|linkedin\.com|pin\.it|pinterest\.[a-z.]+)$/.test(h); } catch (x) { return false; } };
  const enlaceWeb = (u) => (/^https:\/\/[^\s<>"']+$/.test(String(u || "")) ? esc(u) : "#");
  const NOTA = { formato: ["Formato", "Format"], gancho: ["Gancho", "Hook"], escena: ["Qué se ve", "What you see"], composicion: ["Cómo está armada", "How it is built"], texto_en_imagen: ["Cómo usa el texto", "How it uses text"], por_que: ["Por qué podría funcionar", "Why it could work"], idea: ["La idea de fondo", "The underlying idea"] };
  const vAnalisis = (a) => (!a ? "" : `<details class="mk-an"><summary>${t("Lo que vimos en tu referencia", "What we saw in your reference")}</summary><dl>${Object.keys(NOTA).filter((k) => a[k]).map((k) => `<dt>${t(...NOTA[k])}</dt><dd>${esc(k === "formato" ? t(...(FMT[a[k]] || [a[k], a[k]])) : a[k])}</dd>`).join("")}</dl></details>`);
  const costoRecrear = () => Number(E?.tarifa?.imagen_ia || 0) + Number(E?.tarifa?.pieza || 0);
  const creditos = (n) => (n === 1 ? t("1 crédito", "1 credit") : t(`${n} créditos`, `${n} credits`));
  const costoIdeas = () => Number(E?.tarifa?.ideas || 0);
  // Recrear: una imagen por lámina (cada una se cobra solo si pasa el control) y la pieza al llegar a la cola.
  const costoRecrearN = (n) => Number(E?.tarifa?.imagen_ia || 0) * Math.max(1, n) + Number(E?.tarifa?.pieza || 0);
  const alcanza = (c) => (window.alcanza ? window.alcanza(c) : { ok: true, restantes: null });
  const PLAN = "../cuenta/#plan";
  const sinCreditos = (que, costo, quedan) => window.preguntar({ titulo: t("No te alcanzan los créditos", "Not enough credits"),
    cuerpo: `<p>${t(`${que} usa ${creditos(costo)}${quedan != null ? ` y te quedan ${quedan}` : ""} este mes.`, `${que} uses ${creditos(costo)}${quedan != null ? ` and you have ${quedan} left` : ""} this month.`)}</p><p>${t("Mejora tu plan para seguir ahora, o espera a que se reinicien.", "Upgrade your plan to keep going now, or wait until they reset.")}</p>`,
    botones: [{ texto: t("Ahora no", "Not now"), valor: "cancelar" }, { texto: t("Mejorar plan", "Upgrade plan"), href: PLAN, pri: true }] });
  // Sin permiso para usar la foto del producto, «Recrear» no puede hacer las fotos: se pide aquí, antes de gastar.
  async function pedirPermiso() {
    const v = await window.preguntar({ titulo: t("Permite usar la foto de tu producto", "Allow using your product photo"),
      cuerpo: `<p>${t("Para recrear con escenas como las del original (tu producto en manos, en un carrito, varias veces) la IA necesita ver la foto recortada de tu producto. Se la enviamos a nuestro proveedor de imágenes (Higgsfield), que puede usarla para mejorar sus modelos.", "To recreate with scenes like the original (your product in hands, in a cart, several times) the AI needs to see the cut-out photo of your product. We send it to our image provider (Higgsfield), which may use it to improve its models.")}</p><p class="ayuda">${t("Puedes apagarlo cuando quieras en Tu marca. Sin este permiso tu foto no sale de Digital Whisper.", "You can turn it off anytime in Your brand. Without it your photo never leaves Digital Whisper.")}</p>`,
      botones: [{ texto: t("Ahora no", "Not now"), valor: "cancelar" }, { texto: t("Permitir y seguir", "Allow and continue"), valor: "si", pri: true }] });
    if (v !== "si") return false;
    try { await api("fotos_permiso", { permitir: true }); E.permiso_fotos = true; return true; } catch (x) { toast(CWError.texto(x)); return false; }
  }
  // El formulario de «Recrear algo que me gustó». La imagen elegida se queda en memoria (achicada) hasta enviar.
  function vReferencia() {
    if (!E?.referencias || !puede() || !refAbierta) return "";
    return `<section class="mk-s tarjeta mk-ref" id="mkRef" aria-labelledby="mkRefT"><h2 id="mkRefT">${t("Recrear algo que me gustó", "Recreate something I liked")}</h2>
      <p class="ayuda">${t("Pega el enlace de una publicación o sube una captura. Miramos qué la hace funcionar y armamos una pieza nueva con tu producto y tu tono. Se recrea la idea, nunca la pieza.", "Paste a post link or upload a screenshot. We look at what makes it work and build a new piece with your product and your voice. We recreate the idea, never the piece.")}</p>
      <form id="mkRefF" novalidate>
        <label for="mkRefEnlace" class="mono">${t("Enlace (Instagram, TikTok o una web)", "Link (Instagram, TikTok or a website)")}</label>
        <input id="mkRefEnlace" type="url" inputmode="url" maxlength="400" placeholder="https://…" autocomplete="off" autocapitalize="none" value="${esc(refBorrador.enlace)}">
        <label for="mkRefArchivo" class="mono">${t("Captura o imagen de referencia", "Screenshot or reference image")}</label>
        <div class="mk-arch"><input id="mkRefArchivo" type="file" accept="image/jpeg,image/png,image/webp" aria-describedby="mkRefAy">${refImagen ? `<img src="${esc(refImagen.vista)}" alt="${t("Vista previa de tu captura", "Preview of your screenshot")}" decoding="async"><button class="btn chico fantasma" type="button" id="mkRefQuitar">${t("Quitar", "Remove")}</button>` : ""}</div>
        <p class="ayuda" id="mkRefAy">${t("De Instagram y TikTok no leemos la página: hace falta la captura. De una web normal leemos solo el texto, si el sitio lo permite.", "We don't read Instagram or TikTok pages: the screenshot is needed. From a regular website we read only the text, if the site allows it.")}</p>
        <label for="mkRefTexto" class="mono">${t("Texto de la publicación (opcional)", "Post text (optional)")}</label>
        <textarea id="mkRefTexto" rows="3" maxlength="2200" placeholder="${t("Pégalo aquí si quieres que también lo tengamos en cuenta.", "Paste it here if you want us to consider it too.")}">${esc(refBorrador.texto)}</textarea>
        ${(E.productos || []).length > 1 ? refGaleria() : ""}
        ${refError ? `<div class="aviso mal" role="alert" id="mkRefErr">${esc(refError)}</div>` : ""}
        <div class="mk-b"><button class="btn pri" type="submit" id="mkRefEnviar">${t("Crear mi versión", "Create my version")}</button><button class="btn fantasma" type="button" id="mkRefCerrar">${t("Cancelar", "Cancel")}</button></div>
        <p class="ayuda">${Piezas.ico("candado")} ${t(`Tu captura se borra en cuanto terminamos de comparar; guardamos solo el enlace y nuestro análisis. Si la pieza llega a tu cola usa ${costoRecrear()} créditos; si no se propone, no se cobra.`, `Your screenshot is deleted as soon as we finish comparing; we keep only the link and our analysis. If the piece reaches your queue it uses ${costoRecrear()} credits; if it is not proposed, you are not charged.`)}</p>
      </form></section>`;
  }
  // (Fase 4) «Tu producto» como galería de fotos, igual que en «Crear un post» (antes era un menú con nombres). Las
  // miniaturas salen de crear_opciones (las mismas de Crear); mientras llegan, se ven los nombres.
  let refFotos = null;
  function refGaleria() {
    if (refFotos === null && typeof Crear !== "undefined") { refFotos = {}; Crear.mc({ accion: "crear_opciones" }).then((o) => { for (const x of o.productos || []) refFotos[Number(x.id)] = x.url; if (refAbierta) { guardaBorrador(); pintar(); } }).catch(() => {}); }
    const v = String(refBorrador.producto || ""), b = (id, nombre, url) => `<button type="button" class="cr-p ${v === id ? "on" : ""}" data-refprod="${esc(id)}" aria-pressed="${v === id}" title="${esc(nombre)}">${url ? `<img src="${esc(url)}" alt="" loading="lazy" decoding="async">` : `<span class="cr-p-sin" aria-hidden="true">${id ? "" : "✦"}</span>`}<span class="cr-p-n">${esc(nombre)}</span></button>`;
    return `<span class="mono">${t("Tu producto", "Your product")}</span><input type="hidden" id="mkRefProd" value="${esc(v)}"><div class="cr-gal" role="group" aria-label="${t("Tu producto", "Your product")}">${b("", t("El que mejor calce", "Whichever fits best"), null)}${E.productos.map((p) => b(String(Number(p.id)), p.nombre, (refFotos || {})[Number(p.id)])).join("")}</div>`;
  }
  const ESTADO_REF = () => ({ procesando: t("Analizando tu referencia…", "Analyzing your reference…"), en_imagen: t("Armando la imagen…", "Building the image…"), descartada: t("No se propuso", "Not proposed"), error: t("No se pudo", "Failed"), en_cola: t("Por aprobar", "Awaiting approval") });
  function vIdeas() {
    if (!E?.ideas || !IDEAS) return "";
    // (9-dic, N12) Cuenta de demostración sin Instagram propio: las ideas salen de las publicaciones de la cuenta, así que no hay
    // nada que mostrar; pedirle «conecta tu Instagram» a una cuenta cuyos canales dicen «Demostración» confunde. No se pinta.
    if (IDEAS.motivo === "sin_conexion" && D.inicio?.cuenta?.modo_demo === true) return "";
    const xs = (IDEAS.ideas || []).filter((i) => i.estado !== "descartada");
    const boton = !ideando && !IDEAS.motivo && !(IDEAS.ideas || []).length && puede() ? `<div class="mk-b"><button class="btn pri" type="button" id="mkIdear">${Piezas.ico("idea")} ${t("Ideas del día", "Ideas of the day")}${costoIdeas() ? ` · ${creditos(costoIdeas())}` : ""}</button></div>
      <p class="ayuda">${t("Se arman una vez al día con tus publicaciones. Volver a verlas no se cobra; si no salen, tampoco.", "They are built once a day from your posts. Viewing them again is free; if none come out, you are not charged.")}</p>` : "";
    const vacio = ideando ? `<div class="aviso info" role="status"><span class="cargando"></span> ${t("Preparando tus ideas de hoy…", "Preparing today's ideas…")}</div>`
      : boton ? `${ideasError ? `<div class="aviso mal" role="alert" id="mkIdeasErr">${esc(ideasError)}</div>` : ""}${boton}`
      : `<div class="vacio">${{ sin_conexion: t("Conecta tu Instagram en «Canales» para ver ideas hechas con tus propias publicaciones.", "Connect your Instagram under “Channels” to see ideas built from your own posts."), pocas_publicaciones: t("Todavía hay pocas publicaciones tuyas para sacar ideas. Vuelve cuando haya al menos tres.", "There are still too few of your posts to draw ideas from. Come back when there are at least three."), sin_lectura: t("Hoy no se pudieron leer tus publicaciones. Mañana lo intentamos otra vez.", "Your posts could not be read today. We will try again tomorrow.") }[IDEAS.motivo] || ((IDEAS.ideas || []).length ? t("Ya revisaste las ideas de hoy. Mañana hay nuevas.", "You have gone through today's ideas. New ones tomorrow.") : puede() ? t("Las ideas de hoy todavía no están. Vuelve en un rato.", "Today's ideas are not ready yet. Come back in a while.") : t("Las ideas de hoy todavía no están.", "Today's ideas are not ready yet."))}</div>`;
    return `<section class="mk-s" aria-labelledby="mkIdeasT"><h2 id="mkIdeasT">${t("Ideas del día", "Ideas of the day")}</h2><p class="ayuda">${t("Salen de tus propias publicaciones que mejor funcionaron. Desliza, guarda las que te sirvan y crea la que quieras.", "They come from your own best-performing posts. Swipe, save the ones you like and create the one you want.")}</p>
      ${xs.length ? `<div class="mk-ideas" role="group" aria-label="${t("Ideas del día: desliza para ver más", "Ideas of the day: swipe to see more")}" tabindex="0">${xs.map((i, k) => `<article class="mk-idea tarjeta${i.estado === "guardada" ? " on" : ""}">
        <div class="mk-l1"><span class="mono">${k + 1} / ${xs.length}</span>${i.estado === "guardada" ? `<span class="pill ok">${t("Guardada", "Saved")}</span>` : i.estado === "usada" ? `<span class="pill pend">${t("En marcha", "In progress")}</span>` : ""}</div>
        <h3>${esc(i.titulo)}</h3><div class="chips mk-ch"><span>${esc(t(...(FMT[i.formato] || [i.formato, i.formato])))}</span><span>${esc(i.tema)}</span></div>
        <p><b>${t("Qué publicar", "What to post")}:</b> ${esc(i.propuesta)}</p><p class="ayuda"><b>${t("Gancho", "Hook")}:</b> ${esc(i.gancho)}</p>
        <p class="ayuda"><b>${t("De dónde sale", "Where it comes from")}:</b> ${i.senal ? `${esc(i.senal)} ` : ""}${esc(i.por_que)}${i.coherencia ? ` <span class="mono">${t(`Coherencia ${Number(i.coherencia.cumple)}/${Number(i.coherencia.de)}`, `Coherence ${Number(i.coherencia.cumple)}/${Number(i.coherencia.de)}`)}</span>` : ""}${i.fuente?.publicado && !i.senal ? ` <span class="mono mk-nums">${esc(fecha(i.fuente.publicado))} · ${cifrasIG(i.fuente)}</span>` : ""}</p>
        <div class="mk-b">${i.fuente?.enlace ? `<a class="btn chico fantasma" href="${enlaceIG(i.fuente.enlace)}" target="_blank" rel="noopener noreferrer">${t("Ver tu publicación", "View your post")} ${Piezas.ico("abrir")}</a>` : ""}
          ${puede() && i.estado !== "usada" ? `<button class="btn chico fantasma" type="button" data-idea="${Number(i.id)}" data-hacer="descartar">${t("Paso", "Skip")}</button>${i.estado !== "guardada" ? `<button class="btn chico" type="button" data-idea="${Number(i.id)}" data-hacer="guardar">${t("Guardar", "Save")}</button>` : ""}${E.imagenes ? `<button class="btn chico pri" type="button" data-idea="${Number(i.id)}" data-hacer="crear" title="${t(`Arma una foto con tu producto y su texto. Usa ${costoRecrear()} créditos si llega a tu cola`, `Builds a photo with your product and its text. Uses ${costoRecrear()} credits if it reaches your queue`)}">${t("Crear con mi producto", "Create with my product")}</button>` : ""}` : ""}</div></article>`).join("")}</div>` : vacio}</section>`;
  }
  // (7-dic) Selects de marca y alcance (para agregar y para cambiar). Con una sola marca no hay select de marca.
  const selMarca = (id, v) => (varias() ? `<select id="${id}" aria-label="${t("Marca", "Brand")}"><option value="">${t("General", "General")}</option>${Marcas.lista().map((x) => `<option value="${esc(x)}" ${x === v ? "selected" : ""}>${esc(x)}</option>`).join("")}</select>` : "");
  const selAlcance = (id, v) => `<select id="${id}" aria-label="${t("Alcance", "Scope")}"><option value="global" ${v !== "ecuador" ? "selected" : ""}>${t("Global", "Global")}</option><option value="ecuador" ${v === "ecuador" ? "selected" : ""}>${t("Ecuador", "Ecuador")}</option></select>`;
  function vEditar(x, tipo) {
    if (!editando || editando.tipo !== tipo || String(editando.id) !== String(tipo === "cuenta" ? x.id : x.etiqueta)) return "";
    return `<form id="mkEditar" class="mk-f mk-ed"><span class="mono">${tipo === "cuenta" ? "@" + esc(x.usuario) : "#" + esc(x.etiqueta)}</span>${selMarca("mkEdMarca", x.marca || "")}${selAlcance("mkEdAlcance", x.alcance)}<button class="btn chico pri" type="submit">${t("Guardar", "Save")}</button><button class="btn chico fantasma" type="button" id="mkEdCancelar">${t("Cancelar", "Cancel")}</button></form>`;
  }
  const chipTg = (x, tipo) => (puede() ? `<button type="button" class="mk-tg" data-editar="${tipo}:${esc(tipo === "cuenta" ? String(Number(x.id)) : x.etiqueta)}" title="${t("Cambiar marca o alcance", "Change brand or scope")}">${etiquetaDe(x)}</button>` : `<em class="mk-tg">${etiquetaDe(x)}</em>`);
  function vLista() {
    const act = (E?.cuentas || []).filter((c) => c.activo);
    const pasa = (x) => (!marcaSel() || x.marca === marcaSel()) && (!alcance || (x.alcance || "global") === alcance);
    const vis = act.filter(pasa), ocultas = act.length - vis.length;
    const hs = (E?.hashtags_info || (E?.hashtags || []).map((h) => ({ etiqueta: h, marca: null, alcance: "global" })));
    const hsVis = hs.filter(pasa);
    return `<section class="mk-s"><h2>${t("Cuentas que miras", "Accounts you follow")}</h2><p class="ayuda">${t(`Hasta ${E?.limite?.cuentas || 12} cuentas de empresa o de creador, cada una con su marca y su alcance. Tú eliges; estas son sugerencias.`, `Up to ${E?.limite?.cuentas || 12} business or creator accounts, each with its brand and scope. You choose; these are suggestions.`)}${ocultas ? ` ${t(`${ocultas} más no son de ${nombreFiltro()}.`, `${ocultas} more are not in ${nombreFiltro()}.`)}` : ""}</p>
      <div class="chips mk-cu">${vis.map((c) => `<span class="${c.error ? "mal" : ""}" title="${esc(c.error ? t("No se pudo leer: revisa el usuario", "Could not be read: check the username") : "")}">@${esc(c.usuario)}${c.seguidores ? ` · ${num(c.seguidores)}` : ""} ${chipTg(c, "cuenta")}${puede() ? ` <button type="button" data-quitar="${Number(c.id)}" aria-label="${t("Quitar", "Remove")} @${esc(c.usuario)}">✕</button>` : ""}</span>`).join("") || `<span>${hayFiltro() ? t(`Sin cuentas de ${nombreFiltro()} todavía`, `No ${nombreFiltro()} accounts yet`) : t("Sin cuentas todavía", "No accounts yet")}</span>`}</div>
      ${vis.map((c) => vEditar(c, "cuenta")).join("")}
      ${puede() ? `<form id="mkAgregar" class="mk-f"><label for="mkUsuario" class="mono">${t("Agregar cuenta", "Add account")}</label><input id="mkUsuario" type="text" placeholder="@marca" maxlength="60" autocomplete="off" autocapitalize="none">${selMarca("mkAgMarca", marcaSel())}${selAlcance("mkAgAlcance", alcance)}<button class="btn chico" type="submit">${t("Agregar", "Add")}</button></form>
      ${(E?.sugeridas || []).length ? `<p class="ayuda">${t("Sugeridas", "Suggested")}${(E.sugeridas || []).some((s) => s.comprobada) ? ` · ${t("las de la última investigación ya se comprobaron en Instagram", "those from the last research were checked on Instagram")}` : ""}</p><div class="chips">${E.sugeridas.map((s) => `<button type="button" data-sugerida="${esc(s.usuario)}" data-smarca="${esc(s.marca || "")}" data-salcance="${esc(s.alcance || "")}" title="${esc(s.nota || "")}">+ @${esc(s.usuario)}${s.seguidores ? ` · ${num(s.seguidores)}` : ""}${s.alcance && s.comprobada ? ` · ${etiquetaDe(s)}` : ""}</button>`).join("")}</div>` : ""}` : ""}
      <h3 class="mk-h3">${t("Hashtags", "Hashtags")}</h3>
      <div class="chips mk-hs">${hsVis.map((h) => `<span>#${esc(h.etiqueta)} ${chipTg(h, "hashtag")}${puede() ? ` <button type="button" data-hquitar="${esc(h.etiqueta)}" aria-label="${t("Quitar", "Remove")} #${esc(h.etiqueta)}">✕</button>` : ""}</span>`).join("") || `<span>${t("Sin hashtags de este filtro", "No hashtags for this filter")}</span>`}</div>
      ${hsVis.map((h) => vEditar(h, "hashtag")).join("")}
      ${puede() ? `<form id="mkHash" class="mk-f"><label for="mkTags" class="mono">${t(`Hashtags (hasta ${E?.limite?.hashtags || 3})`, `Hashtags (up to ${E?.limite?.hashtags || 3})`)}</label><input id="mkTags" type="text" value="${esc((E?.hashtags || []).map((h) => "#" + h).join(" "))}" maxlength="240" autocomplete="off" autocapitalize="none">${selMarca("mkHsMarca", marcaSel())}${selAlcance("mkHsAlcance", alcance)}<button class="btn chico" type="submit">${t("Guardar", "Save")}</button></form><p class="ayuda">${t("Los hashtags nuevos toman la marca y el alcance que elijas aquí.", "New hashtags take the brand and scope you choose here.")}</p>` : ""}</section>`;
  }
  function vChat() {
    return `<section class="mk-s"><h2>${t("Pregúntale a tu asistente", "Ask your assistant")}</h2><div id="mkCharla" class="mk-ch2" aria-live="polite">${charla.map((c) => `<p class="${c.role === "user" ? "yo" : "el"}">${esc(c.content)}</p>`).join("")}</div>
      <form id="mkPreguntar" class="mk-f"><label for="mkPregunta" class="mono">${t("Tu pregunta", "Your question")}</label><input id="mkPregunta" type="text" maxlength="300" placeholder="${t("¿Qué me conviene recrear esta semana?", "What should I recreate this week?")}" autocomplete="off"><button class="btn chico osc" type="submit">${t("Preguntar", "Ask")}</button></form></section>`;
  }
  // (9-dic, N16) Estilo de referencia: una sola sección, con la marca en un menú. Lo que viene del servidor (la guía y las
  // publicaciones de ejemplo) se escribe escapado; los enlaces solo van a Instagram y las portadas solo salen de sus servidores.
  function vEstilo() {
    const ms = (EST && EST.marcas) || []; if (!ms.length) return "";
    const sel = ms.find((x) => x.marca === estMarca) || ms.find((x) => x.marca === marcaSel()) || ms.find((x) => !x.sin_guia) || ms[0];
    estMarca = sel.marca;
    const g = sel.guia || {}, im = g.imagen || {}, pie = g.pie || {}, tx = g.texto || {};
    const cuentas = (sel.cuentas || []).filter((c) => c.alcance !== "ecuador"), deQuien = (cuentas.length ? cuentas : sel.cuentas || []).map((c) => "@" + esc(c.usuario)).join(" · ");
    const de = sel.sin_guia ? t("Todavía sin investigar: vale la regla general.", "Not researched yet: the general rule applies.")
      : sel.fuente === "web" ? t("Guía tomada de la investigación en la web (Instagram no dejó leer la cuenta).", "Guide taken from web research (Instagram did not let us read the account).")
      : `${t("Investigado el", "Researched on")} ${esc(fecha(sel.analizado))}${deQuien ? ` · ${deQuien}` : ""}`;
    const cuantas = (n) => t(`${n} publicaciones recientes`, `${n} recent posts`);
    const fila = (k, v) => (v ? `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>` : "");
    // (10-dic, E4) Guía v2: cuántas publicaciones se miraron y de qué cuentas, las señas que revisa el control de imágenes, lo
    // que se midió imagen por imagen y lo que esta cuenta prefiere (de sus decisiones en Aprobar). Todo llega como texto.
    const mu = sel.muestra && Number(sel.muestra.publicaciones) > 0 ? sel.muestra : null, hayGlobal = (sel.cuentas || []).some((c) => c.alcance !== "ecuador" && !c.propia), soloPie = (c) => hayGlobal && (sel.cuentas || []).some((x) => x.usuario === c && x.alcance === "ecuador"),
      leidas = mu ? Object.entries(mu.por_cuenta || {}).map(([c, n]) => `@${esc(c)} (${Number(n) || 0}${soloPie(c) ? t(", solo los pies, para la voz en español", ", captions only, for the Spanish voice") : ""})`).join(" · ") : "";
    const senas = (sel.senas || []).filter((x) => x && x.sena).slice(0, 8);
    const NOMBRE_SENA = { luz: t("Luz", "Light"), fondo: t("Fondo", "Background"), encuadre: t("Encuadre", "Framing"), distancia: t("Distancia", "Distance"), paleta: t("Paleta", "Palette"), texto: t("Texto", "Text"), personas: t("Personas", "People"), acabado: t("Acabado", "Finish") };
    const vSenas = senas.length ? `<h3 class="mk-h3">${t("Lo que revisa el control de calidad en cada imagen", "What quality control checks in every image")}</h3><p class="ayuda">${t("Cada imagen nueva recibe un puntaje de estilo de 0 a 10 según estas señas. Las marcadas como «clave» valen doble.", "Every new image gets a style score from 0 to 10 based on these signs. The ones marked “key” count double.")}</p><ul class="mk-est-senas">${senas.map((x) => `<li><b>${esc(NOMBRE_SENA[x.id] || x.id)}</b>${Number(x.peso) === 2 ? ` <span class="mk-est-clave">${t("clave", "key")}</span>` : ""}<span>${esc(x.sena)}</span></li>`).join("")}</ul>` : "";
    const NOMBRE_DIM = { luz: t("Luz", "Light"), fondo: t("Fondo", "Background"), encuadre: t("Encuadre", "Framing"), distancia: t("Distancia", "Distance"), texto: t("Texto añadido", "Added text"), paleta: t("Paleta", "Palette"), personas: t("Personas", "People"), pieza: t("Tipo de pieza", "Kind of post") };
    const medidas = mu && mu.medidas ? Object.keys(NOMBRE_DIM).filter((d) => mu.medidas[d] && Object.keys(mu.medidas[d]).length).map((d) => fila(NOMBRE_DIM[d], Object.entries(mu.medidas[d]).slice(0, 3).map(([k, v]) => `${k} ${Number(v) || 0} %`).join(" · "))).join("") : "";
    const pm = mu && mu.pie && Number(mu.pie.publicaciones) > 0 ? mu.pie : null;
    const vMedidas = medidas ? `<details class="mk-est-mas mk-est-med"><summary>${t(`Ver lo que se midió en ${Number(mu.publicaciones)} publicaciones`, `See what was measured in ${Number(mu.publicaciones)} posts`)}</summary><dl class="mk-est-g">${medidas}${pm ? fila(t("Pies de publicación", "Captions"), t(`Largo típico: ${Number(pm.caracteres) || 0} caracteres en ${Number(pm.lineas) || 0} líneas · ${Number(pm.hashtags) || 0} hashtags · con emoji: ${Number(pm.con_emoji) || 0} %`, `Typical length: ${Number(pm.caracteres) || 0} characters in ${Number(pm.lineas) || 0} lines · ${Number(pm.hashtags) || 0} hashtags · with emoji: ${Number(pm.con_emoji) || 0}%`)) : ""}</dl></details>` : "";
    const pf = sel.prefiere && Number(sel.prefiere.basado_en) > 0 ? sel.prefiere : null, pc = pf ? pf.conteo || {} : {};
    const lista = (v) => (v || []).map((x) => `<li>${esc(x)}</li>`).join("");
    const vPrefiere = pf ? `<h3 class="mk-h3">${t("Lo que esta cuenta prefiere", "What this account prefers")}</h3><p class="ayuda">${t(`Aprendido de ${Number(pf.basado_en)} ${Number(pf.basado_en) === 1 ? "decisión" : "decisiones"} en Aprobar (aprobadas: ${Number(pc.aprobadas) || 0} · con cambios: ${Number(pc.cambios) || 0} · descartadas: ${Number(pc.descartadas) || 0}). Se suma a la guía de la marca al escribir las piezas nuevas.`, `Learned from ${Number(pf.basado_en)} ${Number(pf.basado_en) === 1 ? "decision" : "decisions"} in Approve (approved: ${Number(pc.aprobadas) || 0} · with changes: ${Number(pc.cambios) || 0} · discarded: ${Number(pc.descartadas) || 0}). It is added to the brand guide when new pieces are written.`)}</p>
      <dl class="mk-est-g mk-est-pref">${(pf.le_gusta || []).length ? `<div><dt>${t("Suele aprobar", "Usually approves")}</dt><dd><ul>${lista(pf.le_gusta)}</ul></dd></div>` : ""}${(pf.evita || []).length ? `<div><dt>${t("Suele cambiar o descartar", "Usually changes or discards")}</dt><dd><ul>${lista(pf.evita)}</ul></dd></div>` : ""}${(pf.pedidos || []).length ? `<div><dt>${t("Cambios pedidos", "Requested changes")}</dt><dd><ul>${lista(pf.pedidos)}</ul></dd></div>` : ""}</dl>${!(pf.le_gusta || []).length && !(pf.evita || []).length ? `<p class="ayuda">${t("Todavía hay pocas decisiones para sacar un patrón: con 5 o más por marca aparece el resumen.", "There are still few decisions to find a pattern: the summary appears with 5 or more per brand.")}</p>` : ""}` : "";
    if (sel.investigando && !estCorre) setTimeout(() => estEsperar(sel.marca, sel.analizado), 0);
    const ejemplos = (sel.ejemplos || []).slice(0, 6).map((x, i) => `<a class="mk-est-ej${portadaOk(x.portada) ? "" : " sin"}" href="${enlaceIG(x.enlace)}" target="_blank" rel="noopener noreferrer" title="${t("Abrir en Instagram", "Open in Instagram")}">${portadaOk(x.portada) ? `<img src="${esc(x.portada)}" alt="" loading="lazy" referrerpolicy="no-referrer" decoding="async">` : ""}<span>@${esc(x.cuenta)} · ${i + 1}</span></a>`).join("");
    const espera = Number(sel.espera_min) || 0;
    return `<section class="mk-s mk-est" id="mkEstilo" aria-labelledby="mkEstiloT"><h2 id="mkEstiloT">${t("Estilo de referencia", "Reference style")}</h2>
      <p class="ayuda">${EST.activo ? t("Así publican las cuentas oficiales de cada marca. Las piezas nuevas parten de esta guía: el producto como protagonista, casi sin texto en la imagen y la información en el pie.", "This is how each brand's official accounts post. New pieces start from this guide: the product as the hero, almost no text on the image and the information in the caption.") : t("Así publican las cuentas oficiales de cada marca.", "This is how each brand's official accounts post.")}</p>
      <div class="fsel-fila mk-est-cab">${Filtro.html({ etiqueta: t("Marca", "Brand"), opciones: ms.map((x) => [x.marca, x.marca]), valor: sel.marca, attrs: "data-estilo-marca", act: false, clase: "fsel-fijo" })}<span class="ayuda">${de}</span>
        ${puede() ? `<span class="sp"></span><button class="btn chico" type="button" id="mkEstInvestigar" ${estCorre || espera ? "disabled" : ""} ${espera ? `title="${esc(t(`Se puede repetir en ${espera} min`, `It can be repeated in ${espera} min`))}"` : ""}>${estCorre ? `<span class="cargando"></span>${t("Investigando…", "Researching…")}` : `${Piezas.ico("lupa")} ${sel.sin_guia ? t("Investigar el estilo", "Research the style") : t("Volver a investigar", "Research again")}`}</button>` : ""}</div>
      ${estAviso ? `<p class="ayuda mk-est-av" role="status">${esc(estAviso)}</p>` : ""}
      ${mu ? `<p class="ayuda mk-est-mu">${cuantas(Number(mu.publicaciones))} ${t("miradas una por una", "reviewed one by one")}${leidas ? ` · ${t("leídas", "read")}: ${leidas}` : ""}${mu.desde && mu.hasta ? ` · ${t("del", "from")} ${esc(fecha(mu.desde))} ${t("al", "to")} ${esc(fecha(mu.hasta))}` : ""}</p>` : ""}
      <p class="mk-est-res">${esc(g.resumen || "")}</p>
      <dl class="mk-est-g">${fila(t("Imagen", "Image"), [im.luz, im.encuadre].filter(Boolean).join(" "))}${fila(t("Texto en la imagen", "Text on the image"), `${tx.regla || ""}${tx.con_texto != null ? ` ${t(`(${Number(tx.con_texto)} % de lo que se miró lleva texto)`, `(${Number(tx.con_texto)}% of what was reviewed has text)`)}` : ""}`)}${fila(t("Pie de la publicación", "Caption"), [pie.voz, pie.largo ? `${t("Largo", "Length")}: ${pie.largo}.` : ""].filter(Boolean).join(" "))}${fila(t("Hashtags", "Hashtags"), [(g.hashtags || []).join(" "), g.patron_hashtag ? `${t("Por modelo", "Per model")}: ${g.patron_hashtag}` : ""].filter(Boolean).join(" · "))}</dl>
      <details class="mk-est-mas"><summary>${t("Ver la guía completa", "See the full guide")}</summary><dl class="mk-est-g">${fila(t("Paleta", "Palette"), im.paleta)}${fila(t("Escenarios", "Settings"), im.escenarios)}${fila(t("Qué mostrar", "What to show"), im.mostrar)}${fila(t("Qué evitar", "What to avoid"), im.evitar)}${fila(t("Letra, si hay texto", "Lettering, if any"), g.tipografia)}${fila(t("Cierre del pie", "Caption ending"), pie.cierre)}</dl></details>
      ${vSenas}${vMedidas}${vPrefiere}
      ${ejemplos ? `<h3 class="mk-h3">${t("Publicaciones que se miraron", "Posts that were reviewed")}</h3><div class="mk-est-ejs">${ejemplos}</div>` : ""}</section>`;
  }
  // (10-dic, E4) La investigación v2 corre en segundo plano (uno o dos minutos): se pregunta cada 6 segundos hasta que termina.
  async function estEsperar(marca, antes) {
    if (estCorre) return; estCorre = true; guardaBorrador(); pintar();
    let fila = null;
    try {
      for (let i = 0; i < 50; i++) {
        await new Promise((r) => setTimeout(r, window.__estEsperaMs || 6000));
        const v = await m({ accion: "estilo_ver" }); EST = v; fila = (v.marcas || []).find((x) => x.marca === marca) || null;
        if (!fila || !fila.investigando) break;
      }
      if (fila && !fila.investigando && fila.analizado && fila.analizado !== antes) estAviso = fila.fuente === "web" ? t("Instagram no dejó leer la cuenta: quedó la guía de la investigación en la web.", "Instagram did not let us read the account: the web research guide was kept.") : t(`Listo: se miraron ${Number(fila.muestra?.publicaciones) || 0} publicaciones recientes.`, `Done: ${Number(fila.muestra?.publicaciones) || 0} recent posts were reviewed.`);
      else if (fila && fila.investigando) estAviso = t("Sigue en curso. La guía nueva aparecerá aquí al terminar.", "Still running. The new guide will appear here when it finishes.");
      else estAviso = (fila && fila.error_ultimo) || t("No se pudo terminar el análisis. La guía anterior sigue vigente.", "The analysis could not be finished. The previous guide is still in use.");
    } catch (x) { estAviso = msj(CWError.texto(x)); }
    finally { estCorre = false; estFondo = false; guardaBorrador(); pintar(); }
  }
  // =====================================================================================================================
  // (M2 · 9-dic-2026) Mercado con el formato visual de Competencia. Pedido de Matías (23:18): «la pestaña de Mercado la quiero como
  // la de Competencia: la parte de contenido donde se ven los posts en grande». Arriba, una o dos frases de lo que funciona; una
  // cuadrícula de imágenes grandes con filtros en menús (marca, cuenta, hashtag y formato); al tocar, el visor de Digital Whisper
  // (visor.js, el mismo de Competencia) con «Por qué funcionó», «Recrear con mi marca» y «Pedir un post así». Toda publicación que se
  // muestra trae su «por qué» (el servidor solo devuelve las explicadas). Lo demás queda plegado abajo, en un solo desplazamiento.
  // =====================================================================================================================
  const fmtDe = (p) => { const f = p.analisis?.formato || (p.tipo === "CAROUSEL_ALBUM" ? "carrusel" : p.tipo === "VIDEO" ? "reel" : "foto"); return f === "video" ? "reel" : f; };
  const FMT_PL = { foto: ["fotos", "photos"], carrusel: ["carruseles", "carousels"], reel: ["reels", "reels"] };
  const deDonde = (p) => (p.cuenta ? "@" + p.cuenta : "#" + (p.hashtag || ""));
  const inter = (p) => Number(p.me_gusta ?? 0) + 2 * Number(p.comentarios ?? 0);
  const decimal = (n, d = 1) => (n == null ? "—" : Number(n).toLocaleString(EN() ? "en-US" : "es-EC", { minimumFractionDigits: d, maximumFractionDigits: d }));
  function todosR() { return [...(R?.cuentas || []), ...(R?.hashtags || [])].filter((p) => p.analisis?.por_que); }
  function filtrados() {
    return todosR().filter((p) => (!filC || p.cuenta === filC) && (!filH || (!p.cuenta && p.hashtag === filH)) && (!filF || fmtDe(p) === filF));
  }
  // Una o dos frases, sin modelo: el formato que más se repite entre las mejores y la que más respuesta tuvo.
  function resumen() {
    const xs = todosR(); if (!xs.length) return "";
    const cs = (R?.cuentas || []).filter((p) => p.analisis?.por_que), top = cs.slice(0, 12).length ? cs.slice(0, 12) : xs.slice(0, 12);
    const cuenta = {}; top.forEach((p) => { const f = fmtDe(p); cuenta[f] = (cuenta[f] || 0) + 1; });
    const [f, k] = Object.entries(cuenta).sort((a, b) => b[1] - a[1])[0] || [];
    const cuando = dias === 7 ? t("Esta semana", "This week") : t(`En los últimos ${dias} días`, `In the last ${dias} days`);
    const uno = f && FMT_PL[f] && top.length > 1 && k > 1 ? t(`${cuando} funcionan más los ${FMT_PL[f][0]}: ${k} de las ${top.length} mejores.`, `${cuando} ${FMT_PL[f][1]} work best: ${k} of the top ${top.length}.`) : "";
    const m = cs[0] || xs[0], tema = m.analisis?.tema ? `«${esc(m.analisis.tema)}»` : esc(t(...(FMT[fmtDe(m)] || ["publicación", "post"])).toLowerCase());
    const dos = m.puntaje != null ? t(`La de más respuesta: ${tema} de ${esc(deDonde(m))}, con ${decimal(m.puntaje)} por cada 1.000 seguidores.`, `Top response: ${tema} by ${esc(deDonde(m))}, ${decimal(m.puntaje)} per 1,000 followers.`)
      : t(`La de más respuesta: ${tema} en ${esc(deDonde(m))}.`, `Top response: ${tema} on ${esc(deDonde(m))}.`);
    return [uno, dos].filter(Boolean).join(" ");
  }
  function vResumen() {
    const fr = resumen(), u = E?.ultima;
    const fuente = ["Instagram", dias === 7 ? t("últimos 7 días", "last 7 days") : t(`últimos ${dias} días`, `last ${dias} days`), u?.estado === "lista" ? t(`investigado el ${cuando(u.terminado || u.creado)}`, `researched ${cuando(u.terminado || u.creado)}`) : ""].filter(Boolean).join(" · ");
    return `${fr ? `<p class="mk-res" id="mkResumen">${fr}</p>` : ""}<p class="cx-fuente mono mk-fuente">${esc(fuente)}${(u?.avisos || []).length && u?.estado === "lista" ? ` · ${t("avisos", "notes")}: ${esc(u.avisos.slice(0, 2).join("; "))}` : ""}</p>`;
  }
  // Filtros en menús desplegables (regla de Matías): marca (la misma de Studio), cuenta, hashtag, formato, periodo y alcance.
  function vFiltros() {
    const cs = [...new Set((R?.cuentas || []).filter((p) => p.analisis?.por_que).map((p) => p.cuenta).filter(Boolean))];
    const hs = [...new Set((R?.hashtags || []).filter((p) => p.analisis?.por_que).map((p) => p.hashtag).filter(Boolean))];
    if (filC && !cs.includes(filC)) filC = ""; if (filH && !hs.includes(filH)) filH = "";
    return `<div class="mk-fil fsel-fila" role="group" aria-label="${t("Filtros", "Filters")}">
      ${varias() ? Filtro.html({ etiqueta: t("Marca", "Brand"), opciones: [["", t("Todas", "All")], ...Marcas.lista().map((m) => [m, m])], valor: marcaSel(), attrs: "data-mk-marca" }) : ""}
      ${cs.length ? Filtro.html({ etiqueta: t("Cuenta", "Account"), opciones: [["", t("Todas", "All")], ...cs.map((c) => [c, "@" + c])], valor: filC, attrs: "data-mk-cuenta" }) : ""}
      ${hs.length ? Filtro.html({ etiqueta: t("Hashtag", "Hashtag"), opciones: [["", t("Todos", "All")], ...hs.map((h) => [h, "#" + h])], valor: filH, attrs: "data-mk-hashtag" }) : ""}
      ${Filtro.html({ etiqueta: t("Formato", "Format"), opciones: [["", t("Todos", "All")], ["foto", t("Foto", "Photo")], ["carrusel", t("Carrusel", "Carousel")], ["reel", "Reel"]], valor: filF, attrs: "data-mk-formato" })}
      ${Filtro.html({ etiqueta: t("Periodo", "Period"), opciones: [7, 14, 30].map((d) => [d, `${d} ${t("días", "days")}`]), valor: dias, attrs: "data-dias-sel", act: false, clase: "fsel-fijo" })}
      ${Filtro.html({ etiqueta: t("Alcance", "Scope"), opciones: [["", t("Todo", "All")], ["ecuador", t("Ecuador", "Ecuador")], ["global", t("Global", "Global")]], valor: alcance, attrs: "data-alcance-sel" })}</div>`;
  }
  function vGaleria() {
    const xs = filtrados(), hay = todosR().length, sinEx = Number(R?.sin_explicar) || 0;
    const nota = sinEx ? `<p class="cx-fuente mono">${t(`${sinEx === 1 ? "1 publicación más se explica" : `${sinEx} publicaciones más se explican`} en la próxima investigación: solo mostramos las que tienen su «por qué».`, `${sinEx} more ${sinEx === 1 ? "post is" : "posts are"} explained in the next research: we only show posts with their «why».`)}</p>` : "";
    if (!xs.length) return `<section class="mk-s" aria-labelledby="mkGalT"><h2 id="mkGalT" class="vh">${t("Lo que funciona", "What works")}</h2><div class="vacio">${hay ? t("Nada con estos filtros. Prueba con otro formato o con «Todas».", "Nothing with these filters. Try another format or «All».") : hayFiltro() ? t(`Sin publicaciones de ${nombreFiltro()} en este periodo. Investiga este filtro o elige más días.`, `No ${nombreFiltro()} posts in this period. Research this filter or choose more days.`) : t("Sin publicaciones en este periodo. Investiga el mercado o elige más días.", "No posts in this period. Research the market or choose more days.")}</div>${nota}</section>`;
    return `<section class="mk-s" aria-labelledby="mkGalT"><div class="cx-s-c"><h2 id="mkGalT">${t("Lo que funciona", "What works")}</h2><span class="cx-s-a">${t("Toca una para verla", "Tap one to view it")}</span></div>
      <div class="cx-gal mk-gal">${xs.map((p) => { const f = fmtDe(p), por = portadaOk(p.portada), ic = f === "reel" ? Piezas.ico("play") : f === "carrusel" ? Piezas.ico("laminas") : Piezas.ico("imagen");
        const ft = f === "carrusel" && Number(p.laminas) > 1 ? t(`Carrusel · ${Number(p.laminas)}`, `Carousel · ${Number(p.laminas)}`) : t(...(FMT[f] || [f, f]));
        return `<article class="cx-g mk-gi" data-id="${Number(p.id)}">
        <button type="button" class="cx-g-img ${por ? "" : "sin"}" data-mk-ver="${Number(p.id)}" aria-label="${esc(t(`Ver la publicación de ${deDonde(p)}`, `View ${deDonde(p)}'s post`))}">${por ? `<img src="${esc(p.portada)}" alt="" loading="lazy" referrerpolicy="no-referrer" decoding="async">` : `<span class="cx-g-sin">${ic}<span>${t("Ver la publicación", "View the post")}</span></span>`}
          <span class="cx-g-f">${ic}${esc(ft)}</span><span class="cx-g-r">${p.puntaje != null ? `<b>${decimal(p.puntaje)}</b> ${t("por 1.000", "per 1,000")}` : `<b>${num(inter(p))}</b> ${t("interacciones", "interactions")}`}</span></button>
        <div class="cx-g-p"><b>${esc(deDonde(p))}</b><span>${esc(fecha(p.publicado))}</span></div>
        <p class="mk-gi-q">${esc(p.analisis.por_que)}</p>
        ${botonRecrear(p, false, true)}</article>`; }).join("")}</div>${nota}
      <p class="cx-fuente mono">${t("Imágenes servidas por Instagram (conexión oficial). Respuesta = «me gusta» más dos veces los comentarios por cada 1.000 seguidores; en los hashtags no se sabe el tamaño de la cuenta: van las interacciones.", "Images served by Instagram (official connection). Response = likes plus twice the comments per 1,000 followers; for hashtags the account size is unknown: interactions are shown.")}</p></section>`;
  }
  // El visor (el de Competencia, visor.js) con los números, «Por qué funcionó» y las acciones de un toque.
  function abrirVisor(id) {
    const p = todosR().find((x) => Number(x.id) === Number(id)); if (!p) return;
    const a = p.analisis || {}, f = fmtDe(p);
    Visor.abrir({ etiqueta: t(`Publicación de ${deDonde(p)}`, `${deDonde(p)}'s post`), cabeza: `${esc(deDonde(p))}${p.marca ? ` · ${esc(p.marca)}` : ""}`, titulo: esc(a.tema ? a.tema[0].toUpperCase() + a.tema.slice(1) : t(...(FMT[f] || [f, f]))),
      ico: f === "reel" ? "play" : f === "carrusel" ? "laminas" : "imagen",
      linea: `${f === "carrusel" && Number(p.laminas) > 1 ? t(`Carrusel de ${Number(p.laminas)} láminas`, `${Number(p.laminas)}-slide carousel`) : esc(t(...(FMT[f] || [f, f])))} · ${esc(fecha(p.publicado))}${a.gancho ? ` · ${t("gancho", "hook")}: ${esc(a.gancho)}` : ""}`,
      resp: p.puntaje != null ? { valor: decimal(p.puntaje, 2), texto: t("de respuesta por cada 1.000 seguidores", "response per 1,000 followers") } : { valor: num(inter(p)), texto: t("interacciones (en un hashtag no se sabe el tamaño de la cuenta)", "interactions (account size is unknown for a hashtag)") },
      nums: [[Piezas.ico("corazon"), num(p.me_gusta), t("me gusta", "likes")], [Piezas.ico("chat"), num(p.comentarios), t("comentarios", "comments")], ...(p.vistas ? [[Piezas.ico("play"), num(p.vistas), t("reproducciones", "plays")]] : [])],
      por_que: esc(a.por_que || ""), enlace: p.enlace, portada: p.portada,
      botones: puede() ? `${botonRecrear(p, true)}${E?.imagenes ? `<button type="button" class="btn" data-mk-pedir="${Number(p.id)}">${Piezas.ico("mas")} ${t("Pedir un post así", "Request a post like it")}</button>` : ""}` : "",
      enlazar: (d) => {
        d.querySelectorAll("[data-recrear]").forEach((b) => (b.onclick = () => recrearPost(Number(b.dataset.recrear), b)));
        d.querySelectorAll("[data-mk-pedir]").forEach((b) => (b.onclick = () => pedirAsi(Number(b.dataset.mkPedir))));
      } });
  }
  // «Pedir un post así»: la hoja (detalle y, en Empresas, «Agendar una producción») y después «Crear un post» con la referencia escrita.
  async function pedirAsi(id) {
    const p = todosR().find((x) => Number(x.id) === Number(id)); if (!p) return;
    const a = p.analisis || {}, f = fmtDe(p), que = a.tema ? `«${a.tema}»` : t("esta publicación", "this post");
    const v = await HojaDetalle.abrir({ titulo: t("Pedir un post así", "Request a post like it"), img: portadaOk(p.portada) ? p.portada : "", sub: `${deDonde(p)}${a.tema ? ` · ${a.tema}` : ""}`, produccion: HojaDetalle.ofreceProduccion(),
      cuerpo: `<p>${t("Lo llevamos a «Crear un post» con esta publicación como referencia, sin copiar su texto ni nombrar a esa marca.", "We take it to «Create a post» with this post as reference, without copying its text or naming that brand.")}</p>`, crear: t("Seguir en Crear un post", "Continue in Create a post") });
    if (!v) return;
    Visor.cerrar();
    if (p.marca && varias()) Marcas.elegir(p.marca);
    if (v.accion === "produccion") return void HojaDetalle.aProduccion({ enlace: p.enlace || "", portada: portadaOk(p.portada) ? p.portada : "", detalle: v.detalle, de: "mercado", formato: f, titulo: deDonde(p), tema: a.tema || "", marca: p.marca || "" });
    const pedido = t(`Un ${f === "carrusel" ? "carrusel" : f === "reel" ? "reel" : "post"} como ${que}, que funcionó en ${deDonde(p)} el ${fecha(p.publicado)}${a.gancho ? ` (gancho: ${a.gancho})` : ""}. Con nuestro producto y nuestro estilo, sin copiar su texto ni nombrar a esa marca. Referencia: ${p.enlace || ""}`,
      `A ${f === "carrusel" ? "carousel" : f} like ${que}, which worked on ${deDonde(p)} on ${fecha(p.publicado)}${a.gancho ? ` (hook: ${a.gancho})` : ""}. With our product and style, without copying its text or naming that brand. Reference: ${p.enlace || ""}`) + (v.detalle ? `\n${t("Detalle", "Detail")}: ${v.detalle}` : "");
    if (typeof Crear !== "undefined") Crear.prellenar(pedido);
    location.hash = "#/crear";
  }
  // Lo demás, plegado. El contenido de cada bloque se pinta solo cuando está abierto (al abrirlo se pinta ahí mismo, sin pedir nada).
  const PLEG = { ranking: () => vRanking(), cruce: () => vCruce(), estilo: () => vEstilo(), lista: () => vLista(), chat: () => vChat() };
  const pleg = (k, titulo, meta, hay = true) => (hay ? `<details class="cx-det mk-pleg" data-pleg="${k}" ${abiertos.has(k) ? "open" : ""}><summary><span>${titulo}</span><span class="cx-det-a">${meta}</span></summary>${abiertos.has(k) ? PLEG[k]() : ""}</details>` : "");
  function vRanking() {
    const lista = R?.cuentas || [], hs = R?.hashtags || [];
    if (!lista.length && !hs.length) return "";
    return `<section class="mk-s"><h2>${t("Ranking", "Ranking")}</h2><p class="ayuda">${t("Ordenado por interacciones por cada 1.000 seguidores: así una cuenta chica compite con una grande.", "Sorted by interactions per 1,000 followers, so a small account can compete with a big one.")}</p>${lista.map(tarjeta).join("")}</section>
      ${hs.length ? `<section class="mk-s"><h2>${t("Por hashtag", "By hashtag")}</h2><p class="ayuda">${t("Aquí no se conoce el tamaño de la cuenta: se ordena por interacciones.", "Account size is unknown here: sorted by interactions.")}</p>${hs.map(tarjeta).join("")}</section>` : ""}`;
  }
  function vista() {
    guardaBorrador();
    const nCu = (E?.cuentas || []).filter((c) => c.activo).length, nRk = (R?.cuentas || []).length + (R?.hashtags || []).length, cru = E?.ultima?.cruce?.cruces?.length || 0;
    const u = E?.ultima, aviso = !u || u.estado !== "lista" ? vUltima() : "";
    return marco("mercado", `<div class="cab"><div><span class="mono">${t("Tu mercado", "Your market")}</span><h1>${t("Qué funciona allá afuera.", "What works out there.")}</h1></div>
      <div class="der">${puede() ? (alcanza(Number(E?.tarifa?.investigacion || 0)).ok ? `<button class="btn pri" id="mkInvestigar" type="button" ${corriendo() ? "disabled" : ""}>${Piezas.ico("lupa")} ${hayFiltro() ? t(`Investigar ${nombreFiltro()}`, `Research ${nombreFiltro()}`) : t("Investigar el mercado", "Research the market")}${Number(E?.tarifa?.investigacion) ? ` · ${creditos(Number(E.tarifa.investigacion))}` : ""}</button>` : `<a class="btn pri" href="${PLAN}">${Piezas.ico("subir")} ${t("Mejorar plan para investigar", "Upgrade to research")}</a>`) + `${E?.referencias ? `<button class="btn osc" id="mkReferencia" type="button" aria-expanded="${refAbierta}" aria-controls="mkRef">${Piezas.ico("chispa")} ${t("Recrear algo que me gustó", "Recreate something I liked")}</button>` : ""}` : ""}</div></div>
      ${vResumen()}${vFiltros()}${vReferencia()}${aviso}
      ${vGaleria()}
      ${vReels()}${vRecreadas()}${vIdeas()}
      <div class="cx-pleg mk-plegados">
        ${pleg("ranking", t("Ranking detallado", "Detailed ranking"), t(`${nRk} publicaciones`, `${nRk} posts`), nRk > 0)}
        ${pleg("cruce", t("Mercado vs. tus clientes", "Market vs. your customers"), cru ? t(`${cru} oportunidades`, `${cru} opportunities`) : hayFiltro() ? esc(nombreFiltro()) : "", cru > 0 || hayFiltro())}
        ${pleg("estilo", t("Estilo de referencia", "Reference style"), (EST?.marcas || []).length ? t(`${EST.marcas.length} marcas`, `${EST.marcas.length} brands`) : "", (EST?.marcas || []).length > 0)}
        ${pleg("lista", t("Cuentas que miras", "Accounts you follow"), t(`${nCu} cuentas · ${(E?.hashtags || []).length} hashtags`, `${nCu} accounts · ${(E?.hashtags || []).length} hashtags`))}
        ${pleg("chat", t("Pregúntale a tu asistente", "Ask your assistant"), "")}
      </div>
      <p class="ayuda mk-pie">${Piezas.ico("candado")} ${t("De otras cuentas guardamos solo números y su enlace público, con fecha. De una referencia que subes guardamos solo el enlace y nuestro análisis: la captura se borra al terminar. Se recrea la idea, nunca la pieza. Nada se publica sin tu aprobación.", "From other accounts we keep only numbers and their public link, with the date. From a reference you upload we keep only the link and our analysis: the screenshot is deleted when we finish. We recreate the idea, never the piece. Nothing is published without your approval.")}</p>`);
  }
  // Recrear: primero el permiso de la foto (si falta) y el costo; si no alcanza, «Mejorar plan». Nada se gasta antes de confirmar.
  // (M2) Una sola función para la cuadrícula, el visor y el ranking detallado; vale también para las publicaciones de hashtag.
  async function recrearPost(id, b) {
    const hacer = async (b, tx, f) => { const fin = ocupado(b, tx); try { await f(); } catch (x) { toast(msj(CWError.texto(x))); } finally { fin(); guardaBorrador(); pintar(); } };
      const p = [...(R?.cuentas || []), ...(R?.hashtags || [])].find((x) => Number(x.id) === Number(id));
      const n = Math.max(1, Number(p?.laminas) || 1), img = Number(E?.tarifa?.imagen_ia || 0), pz = Number(E?.tarifa?.pieza || 0), costo = costoRecrearN(n), minimo = costoRecrearN(1);
      if (E?.imagenes && E.permiso_fotos === false && !(await pedirPermiso())) return;
      const a = alcanza(minimo);
      if (!a.ok) return void sinCreditos(t("Recrear", "Recreating"), minimo, a.restantes);
      const k = a.restantes != null && a.restantes < costo && img > 0 ? Math.max(1, Math.min(n, Math.floor((a.restantes - pz) / img))) : n;
      // (R2 · 9-dic) Antes de crear se abre la hoja «¿Quieres agregar algún detalle?» con la miniatura, el campo opcional y el costo.
      // Si es un reel y la cuenta es Empresas, la hoja ofrece también «Agendar una producción» (el video con IA sigue apagado).
      const conProd = HojaDetalle.ofreceProduccion();   // (M2 · regla de Matías 23:27) cualquier referencia, solo en Empresas
      const v = await HojaDetalle.abrir({ titulo: n > 1 ? t(`Recrear este carrusel de ${n} láminas`, `Recreate this ${n}-slide carousel`) : t("Recrear esta publicación", "Recreate this post"),
        img: portadaOk(p?.portada) ? p.portada : "", sub: p ? `${deDonde(p)}${p.analisis?.tema ? ` · ${p.analisis.tema}` : ""}` : "", produccion: conProd,
        cuerpo: `<p>${t("Hacemos el mismo formato con tu producto real y frases propias. Llega a «Aprobar»: nada se publica sin ti.", "We make the same format with your real product and your own lines. It goes to «Approve»: nothing is published without you.")}</p>`,
        costo: `<p>${t(`Usa hasta ${creditos(costo)}: ${creditos(img)} por lámina que pase el control de calidad y ${creditos(pz)} al llegar a tu cola. Lo que no pasa, no se cobra.`, `Uses up to ${creditos(costo)}: ${creditos(img)} per slide that passes quality control and ${creditos(pz)} when it reaches your queue. What does not pass is not charged.`)}${a.restantes != null ? " " + t(`Te quedan ${a.restantes}.`, `You have ${a.restantes} left.`) : ""}</p>
          <p class="ayuda">${t(`Si una imagen no pasa el control, la pedimos otra vez: cada intento extra que tampoco pase usa ${creditos(img)}. Lo que falla por el proveedor no se cobra.`, `If an image doesn't pass the check we request it again: each extra attempt that also fails uses ${creditos(img)}. Provider failures are not charged.`)}</p>
          ${k < n ? `<p class="aviso info">${t(`Te alcanza para ${k} de ${n} láminas: se hace con esas.`, `You have enough for ${k} of ${n} slides: it will be made with those.`)} <a href="${PLAN}">${t("Mejorar plan", "Upgrade plan")}</a></p>` : ""}`,
        crear: conProd && p && esReel(p) ? t("Hacer una foto o carrusel con esta idea", "Make a photo or carousel with this idea") : t("Crear", "Create") });
      if (!v) return;
      if (v.accion === "produccion") { Visor.cerrar(); if (p?.marca && varias()) Marcas.elegir(p.marca); return void HojaDetalle.aProduccion({ enlace: p?.enlace || "", portada: portadaOk(p?.portada) ? p.portada : "", detalle: v.detalle, de: "mercado", formato: p ? fmtDe(p) : "", titulo: p ? deDonde(p) : "", tema: p?.analisis?.tema || "", marca: p?.marca || "" }); }
      await hacer(b, t("Creando…", "Creating…"), async () => {
      let r;
      try { r = await m({ accion: "recrear", post: Number(id), quien: quien(), ...(v.detalle ? { detalle: v.detalle } : {}) }); }
      catch (x) {
        if (x.json?.pide_permiso) { E.permiso_fotos = false; if (await pedirPermiso()) recrearPost(id, b); return; }
        if (x.status === 402 || x.json?.limite) return void sinCreditos(t("Recrear", "Recreating"), minimo, alcanza(0).restantes);
        throw x;
      }
      window.refrescarCreditos?.();
      Visor.cerrar(); if (r.copia) toast(msj(r.error)); else toast(Number(r.laminas) > 1 ? t(`Se está armando un carrusel de ${Number(r.laminas)} láminas con tu producto: tarda unos minutos. Lo verás abajo.`, `Building a ${Number(r.laminas)}-slide carousel with your product: it takes a few minutes. You'll see it below.`) : t("Se está armando con tu producto. La verás abajo.", "Building it with your product. You'll see it below.")); ponRecreadas(await m({ accion: "recreadas" })); vigilar(); });
  }
  function enlazar() {
    const hacer = async (b, tx, f) => { const fin = ocupado(b, tx); try { await f(); } catch (x) { toast(CWError.texto(x)); } finally { fin(); guardaBorrador(); pintar(); } };
    // (9-dic, N16) Estilo de referencia: elegir la marca y «Volver a investigar» (tarda cerca de un minuto; no cobra créditos).
    const sm = $("select[data-estilo-marca]"); if (sm) sm.onchange = () => { estMarca = sm.value; estAviso = ""; guardaBorrador(); pintar(); };
    const be = $("#mkEstInvestigar"); if (be) be.onclick = async () => {
      if (estCorre) return; const marca = estMarca; estCorre = true; estAviso = ""; guardaBorrador(); pintar();
      const antes = ((EST && EST.marcas) || []).find((x) => x.marca === marca)?.analizado || null;
      try { const r = await m({ accion: "estilo_investigar", marca, quien: quien() });
        if (r.en_curso) { estCorre = false; estFondo = true; estAviso = t("Investigando: se miran hasta 50 publicaciones por cuenta, una por una. Tarda uno o dos minutos.", "Researching: up to 50 posts per account are reviewed one by one. It takes a minute or two."); return void estEsperar(marca, antes); }
        if (r.estilo && EST) EST.marcas = EST.marcas.map((x) => (x.marca === r.estilo.marca ? r.estilo : x));
        estAviso = r.respaldo ? t("Instagram no dejó leer la cuenta: quedó la guía de la investigación en la web.", "Instagram did not let us read the account: the web research guide was kept.") : t(`Listo: se miraron ${Number(r.publicaciones) || 0} publicaciones recientes.`, `Done: ${Number(r.publicaciones) || 0} recent posts were reviewed.`); }
      catch (x) { estAviso = msj(CWError.texto(x)); }
      finally { if (!estFondo) estCorre = false; guardaBorrador(); pintar(); }
    };
    const bi = $("#mkInvestigar"); if (bi) bi.onclick = () => hacer(bi, t("Empezando…", "Starting…"), async () => {
      try { await m({ accion: "investigar" }); } catch (x) { if (x.status === 402 || x.json?.limite) return void sinCreditos(t("Investigar el mercado", "Researching the market"), Number(E?.tarifa?.investigacion || 0), alcanza(0).restantes); throw x; }
      E = await m({ accion: "estado" }); window.ponerCreditos?.(E.creditos); toast(hayFiltro() ? t(`Investigando ${nombreFiltro()}. Te aviso aquí cuando termine.`, `Researching ${nombreFiltro()}. I'll show it here when done.`) : t("Investigando. Te aviso aquí cuando termine.", "Researching. I'll show it here when done.")); vigilar(); });
    // (7-dic) Alcance, cruce del filtro y cambiar la marca o el alcance de una cuenta o un hashtag.
    { const sa = $("select[data-alcance-sel]"); if (sa) sa.onchange = () => { const v = ["ecuador", "global"].includes(sa.value) ? sa.value : ""; sa.disabled = true; hacer(null, "", async () => { alcance = v; try { if (alcance) localStorage.setItem(ALC_K, alcance); else localStorage.removeItem(ALC_K); } catch (x) { /* sin almacenamiento */ } editando = null;
      const [e2, r2] = await Promise.all([m({ accion: "estado" }), m({ accion: "ranking", dias })]); E = e2; R = r2; }); }; }
    const bx = $("#mkCruce"); if (bx) bx.onclick = () => hacer(bx, t("Cruzando…", "Crossing…"), async () => { const r = await m({ accion: "cruce" }); if (r.sin_mercado || !r.cruce) toast(t("Todavía no hay publicaciones explicadas de este filtro: investígalo primero.", "There are no explained posts for this filter yet: research it first.")); else E = { ...E, ultima: { ...(E.ultima || {}), cruce: r.cruce } }; });
    $$("[data-editar]").forEach((b) => (b.onclick = () => { const [tipo, id] = b.dataset.editar.split(":"); editando = editando && editando.tipo === tipo && String(editando.id) === id ? null : { tipo, id }; pintar(); setTimeout(() => $("#mkEditar select")?.focus(), 0); }));
    const fe = $("#mkEditar"); if (fe) fe.onsubmit = (ev) => { ev.preventDefault(); const marca = $("#mkEdMarca")?.value || "", alc = $("#mkEdAlcance").value, ed = editando;
      hacer(ev.submitter, "", async () => { E = await m(ed.tipo === "cuenta" ? { accion: "lista", editar: { id: Number(ed.id), marca, alcance: alc } } : { accion: "lista", hashtag: { etiqueta: ed.id, marca, alcance: alc } }); editando = null; R = await m({ accion: "ranking", dias }); toast(t("Guardado.", "Saved.")); }); };
    const fc = $("#mkEdCancelar"); if (fc) fc.onclick = () => { editando = null; pintar(); };
    $$("[data-hquitar]").forEach((b) => (b.onclick = () => hacer(b, "", async () => { E = await m({ accion: "lista", hashtag_quitar: b.dataset.hquitar }); })));
    { const sd = $("select[data-dias-sel]"); if (sd) sd.onchange = () => { const v = [7, 14, 30].includes(Number(sd.value)) ? Number(sd.value) : 7; sd.disabled = true; hacer(null, "", async () => { dias = v; Filtro.recordar("mk-dias", dias === 7 ? null : dias); R = await m({ accion: "ranking", dias }); }); }; }
    // (M2) Tocar una publicación (la imagen de la cuadrícula o «Ver aquí» del ranking) abre el visor de Digital Whisper.
    $$("#cont [data-mk-ver]").forEach((b) => (b.onclick = () => abrirVisor(Number(b.dataset.mkVer))));
    $$("#cont [data-mk-pedir]").forEach((b) => (b.onclick = () => pedirAsi(Number(b.dataset.mkPedir))));
    // Los filtros de la cuadrícula (en esta pantalla) y la marca (la misma de toda Studio).
    { const s = $("select[data-mk-marca]"); if (s) s.onchange = () => { filC = ""; filH = ""; Marcas.elegir(s.value); }; }
    { const s = $("select[data-mk-cuenta]"); if (s) s.onchange = () => { filC = s.value; if (filC) filH = ""; guardaBorrador(); pintar(); }; }
    { const s = $("select[data-mk-hashtag]"); if (s) s.onchange = () => { filH = s.value; if (filH) filC = ""; guardaBorrador(); pintar(); }; }
    { const s = $("select[data-mk-formato]"); if (s) s.onchange = () => { filF = ["foto", "carrusel", "reel"].includes(s.value) ? s.value : ""; Filtro.recordar("mk-formato", filF || null); guardaBorrador(); pintar(); }; }
    // Lo plegado se queda como la persona lo dejó; al abrir un bloque se pinta ahí mismo.
    $$("details[data-pleg]").forEach((d) => (d.ontoggle = () => { const k = d.dataset.pleg;
      if (!d.open) { abiertos.delete(k); return; }
      if (abiertos.has(k)) return; abiertos.add(k);
      d.insertAdjacentHTML("beforeend", PLEG[k] ? PLEG[k]() : ""); enlazar(); }));
    // Una portada que Instagram ya no sirve (venció) se cambia por el ícono, sin romper la tarjeta.
    $$(".mk-portada img").forEach((im) => { const q = () => { im.parentNode.classList.add("sin"); im.remove(); }; if (im.complete && !im.naturalWidth) q(); else im.onerror = q; });
    $$(".mk-gal .cx-g-img img").forEach((im) => { const q = () => { const p = im.parentNode; p.classList.add("sin"); im.remove(); p.insertAdjacentHTML("afterbegin", `<span class="cx-g-sin">${Piezas.ico("imagen")}<span>${t("Ver la publicación", "View the post")}</span></span>`); }; if (im.complete && !im.naturalWidth) q(); else im.onerror = q; });
    // Recrear: primero el permiso de la foto (si falta) y el costo; si no alcanza, «Mejorar plan». Nada se gasta antes de confirmar.
    $$("#cont [data-recrear]").forEach((b) => (b.onclick = () => recrearPost(Number(b.dataset.recrear), b)));
    $$("[data-detalle]").forEach((b) => (b.onclick = () => verDetalle(Number(b.dataset.detalle))));
    // --- Recrear como video (7-dic): primero el guion (sin gasto) y el costo; nada se pide hasta confirmar ---
    $$("[data-reel-video]").forEach((b) => (b.onclick = async () => {
      if (E?.permiso_fotos === false && !(await pedirPermiso())) return;
      const post = Number(b.dataset.reelVideo), costo = costoReel(), a = alcanza(costo);
      if (!a.ok) return void sinCreditos(t("Recrear como video", "Recreating as video"), costo, a.restantes);
      // (M2 · regla de Matías 23:27) Primero la hoja: el detalle (llega al guion como dato) y, en Empresas, «Agendar una producción».
      const p = [...(R?.cuentas || []), ...(R?.hashtags || [])].find((x) => Number(x.id) === post);
      const h = await HojaDetalle.abrir({ titulo: t("Recrear como video", "Recreate as video"), img: portadaOk(p?.portada) ? p.portada : "", sub: p ? `${deDonde(p)}${p.analisis?.tema ? ` · ${p.analisis.tema}` : ""}` : "", produccion: HojaDetalle.ofreceProduccion(),
        cuerpo: `<p>${t("Primero armamos el guion (no se cobra) y te mostramos el costo antes de hacer el video.", "First we write the script (free) and show you the cost before making the video.")}</p>`, crear: t("Ver el guion", "See the script") });
      if (!h) return;
      if (h.accion === "produccion") return void HojaDetalle.aProduccion({ enlace: p?.enlace || "", portada: portadaOk(p?.portada) ? p.portada : "", detalle: h.detalle, de: "mercado", formato: "reel", titulo: p ? deDonde(p) : "", tema: p?.analisis?.tema || "", marca: p?.marca || "" });
      let r; const fin = ocupado(b, t("Armando el guion…", "Writing the script…"));
      try { r = await m({ accion: "reel_plan", post, quien: quien(), ...(h.detalle ? { detalle: h.detalle } : {}) }); }
      catch (x) { fin(); if (x.json?.pide_permiso) { E.permiso_fotos = false; if (await pedirPermiso()) b.click(); return; } if (x.status === 402 || x.json?.limite) return void sinCreditos(t("Recrear como video", "Recreating as video"), costo, alcanza(0).restantes); if (x.json?.cupo) RINFO = { ...RINFO, ...x.json.cupo }; toast(msj(CWError.texto(x))); return pintar(); }
      fin();
      if (r.copia) return void toast(msj(r.error));
      const I = { ...RINFO, ...(r.cupo || {}) };
      const v = await window.preguntar({ titulo: t("Recrear como video", "Recreate as video"),
        cuerpo: `<p>${t("Hacemos un reel nuevo con la foto real de tu producto, con el ritmo del que funcionó:", "We make a new reel with the real photo of your product, with the pace of the one that worked:")}</p>
          <ol class="mk-tomas">${(r.plan?.tomas || []).map((x) => `<li>${t("Toma", "Shot")} ${Number(x.n)} · 5 s${x.frase ? ` · «${esc(x.frase)}»` : ""}</li>`).join("")}<li>${t("Cierre de tu marca", "Your brand's closing")}${r.plan?.cierre ? ` · «${esc(r.plan.cierre)}»` : ""}</li></ol>
          <p class="ayuda"><b>${t(`Recrear como video · ${creditos(costo)}`, `Recreate as video · ${creditos(costo)}`)}</b>. ${t("Solo se cobra si pasa el control de calidad.", "Charged only if it passes the quality check.")} ${r.plan?.con_texto ? t("Como el original, lleva texto en la imagen.", "Like the original, it has text in the image.") : t("Como el original, va sin texto en la imagen: el mensaje va en el pie.", "Like the original, no text in the image: the message goes in the caption.")} ${esc(quedanReels(I))}${a.restantes != null ? " " + t(`Te quedan ${a.restantes} créditos.`, `You have ${a.restantes} credits left.`) : ""}</p>
          <p class="ayuda">${t("Tarda unos minutos. Te avisamos en la campana cuando esté. Nada se publica sin tu aprobación.", "It takes a few minutes. We'll let you know in the notifications. Nothing is published without your approval.")}</p>`,
        botones: [{ texto: t("Cancelar", "Cancel"), valor: "cancelar" }, { texto: t(`Hacer el video · ${creditos(costo)}`, `Make the video · ${creditos(costo)}`), valor: "si", pri: true }] });
      if (v !== "si") return;
      await hacer(b, t("Empezando…", "Starting…"), async () => {
        try { await m({ accion: "reel_empezar", id: r.id, quien: quien() }); }
        catch (x) { if (x.status === 402 || x.json?.limite) return void sinCreditos(t("Recrear como video", "Recreating as video"), costo, alcanza(0).restantes); throw Object.assign(new Error(msj(x.message)), { status: x.status, json: x.json }); }
        toast(t("Estamos haciendo tu reel en video. Tarda unos minutos: te avisamos en la campana.", "We're making your video reel. It takes a few minutes: we'll let you know in the notifications."));
        await cargarReels(); reelFoco = r.id; vigilar(); });
    }));
    enlazarReels(document);
    $$("[data-abrir-post]").forEach((a) => (a.onclick = () => { pzSel = Number(a.dataset.abrirPost); D.posts = null; location.hash = "#/aprobar"; }));
    const bTodas = $("[data-todas]"); if (bTodas) bTodas.onclick = () => hacer(bTodas, "", async () => { verTodas = !verTodas; ponRecreadas(await m({ accion: "recreadas" })); });
    $$("[data-rev-usar]").forEach((b) => (b.onclick = async () => {
      const n = Number(b.dataset.laminas) || 1, cobra = Number(E?.tarifa?.imagen_ia || 0) * n, min = costoRecrearN(n), a = window.alcanza ? window.alcanza(min) : { ok: true };
      if (!a.ok) return void sinCreditos(t("Usar esta imagen", "Using this image"), min, a.restantes);
      const si = await window.preguntar({ titulo: t("¿Usarla igual?", "Use it anyway?"), cuerpo: `<p>${n > 1 ? t("El carrusel pasa a «Aprobar» con las láminas que sí pasaron el control.", "The carousel moves to Approve with the slides that did pass the check.") : t("Pasa a «Aprobar» tal como la ves.", "It moves to Approve exactly as you see it.")}</p>${cobra ? `<p class="ayuda">${t(`Usa ${cobra} créditos.`, `Uses ${cobra} credits.`)}</p>` : ""}<p class="ayuda">${t("Igual no se publica nada sin que lo apruebes.", "Nothing is published until you approve it.")}</p>`,
        botones: [{ valor: "cancelar", texto: t("Cancelar", "Cancel") }, { valor: "si", texto: t("Usarla", "Use it"), pri: true }] });
      if (si !== "si") return;
      hacer(b, t("Pasándola…", "Moving it…"), async () => {
        let r; try { r = await m({ accion: "revisar_descartada", id: Number(b.dataset.revUsar), decision: "usar" }); }
        catch (x) { if (x.status === 402 || x.json?.limite) return void sinCreditos(t("Usar esta imagen", "Using this image"), min, alcanza(0).restantes); throw x; }
        window.ponerCreditos?.(r.creditos); toast(t("Listo: la verás en «Aprobar» en un momento.", "Done: you'll see it under Approve in a moment.")); ponRecreadas(await m({ accion: "recreadas" })); vigilar(); });
    }));
    $$("[data-rev-quitar]").forEach((b) => (b.onclick = () => hacer(b, "", async () => { await m({ accion: "revisar_descartada", id: Number(b.dataset.revQuitar), decision: "descartar" }); ponRecreadas(await m({ accion: "recreadas" })); })));
    $$("[data-aprobar]").forEach((b) => (b.onclick = () => hacer(b, t("Aprobando…", "Approving…"), async () => { let r = await panel({ accion: "revisar_posts", quien: quien(), desde: "panel", aprobar: [Number(b.dataset.aprobar)] }); D.posts = null;
      if (typeof Vencidas !== "undefined") r = await Vencidas.conRespuesta(r, (x) => panel({ accion: "revisar_posts", quien: quien(), desde: "panel", ...x }), { aviso: toast });   // (V1) si ya pasó su fecha, se pide la nueva
      toast((r.rechazados || []).length ? r.rechazados[0].motivo : t("Aprobada. Sale en la fecha que ves en Aprobar.", "Approved. It goes out on the date shown under Approve.")); ponRecreadas(await m({ accion: "recreadas" })); })));
    $$("[data-quitar]").forEach((b) => (b.onclick = () => hacer(b, "", async () => { E = await m({ accion: "lista", quitar: Number(b.dataset.quitar) }); })));
    $$("[data-sugerida]").forEach((b) => (b.onclick = () => hacer(b, "", async () => { E = await m({ accion: "lista", agregar: b.dataset.sugerida, sugerida: true, ...(b.dataset.salcance ? { marca: b.dataset.smarca || "", alcance: b.dataset.salcance } : {}) }); })));
    const fa = $("#mkAgregar"); if (fa) fa.onsubmit = (e) => { e.preventDefault(); const u = $("#mkUsuario").value; if (u.trim()) hacer(e.submitter, "", async () => { E = await m({ accion: "lista", agregar: u, ...($("#mkAgMarca") ? { marca: $("#mkAgMarca").value } : {}), alcance: $("#mkAgAlcance")?.value || "global" }); }); };
    const fh = $("#mkHash"); if (fh) fh.onsubmit = (e) => { e.preventDefault(); const hs = $("#mkTags").value.split(/[\s,]+/).filter(Boolean); hacer(e.submitter, "", async () => { E = await m({ accion: "lista", hashtags: hs, ...($("#mkHsMarca") ? { marca: $("#mkHsMarca").value } : {}), alcance: $("#mkHsAlcance")?.value || "global" }); toast(t("Guardado.", "Saved.")); }); };
    const fp = $("#mkPreguntar"); if (fp) fp.onsubmit = (e) => { e.preventDefault(); const q = $("#mkPregunta").value.trim(); if (!q) return; charla.push({ role: "user", content: q });
      hacer(e.submitter, "", async () => { try { const r = await m({ accion: "guia", historial: charla.slice(-10) }); charla.push({ role: "assistant", content: String(r.texto || "").replace(/\[\[[^\]]*\]\]/g, "").trim() || t("No tengo una respuesta ahora.", "I have no answer right now.") }); } catch (x) { charla.pop(); throw x; } }); };
    // --- Recrear algo que me gustó ---
    $$("[data-refprod]").forEach((bp) => (bp.onclick = () => { const h = $("#mkRefProd"); if (h) h.value = bp.dataset.refprod; guardaBorrador(); pintar(); }));
    const br = $("#mkReferencia"); if (br) br.onclick = () => { guardaBorrador(); refAbierta = !refAbierta; refError = ""; pintar(); if (refAbierta) setTimeout(() => $("#mkRefEnlace")?.focus(), 0); };
    const bc = $("#mkRefCerrar"); if (bc) bc.onclick = () => { refAbierta = false; refError = ""; pintar(); };
    const bq = $("#mkRefQuitar"); if (bq) bq.onclick = () => { guardaBorrador(); soltarImagen(); pintar(); };
    const fa2 = $("#mkRefArchivo"); if (fa2) fa2.onchange = async () => { guardaBorrador(); const f = fa2.files && fa2.files[0]; if (!f) return; try { soltarImagen(); refImagen = await achicar(f); refError = ""; } catch (x) { refError = CWError.texto(x); } pintar(); };
    const fr = $("#mkRefF"); if (fr) fr.onsubmit = (e) => { e.preventDefault(); guardaBorrador(); const enlace = refBorrador.enlace.trim();
      if (!enlace && !refImagen) { refError = t("Pega un enlace o sube una captura de lo que te gustó.", "Paste a link or upload a screenshot of what you liked."); pintar(); return; }
      if (enlace && !refImagen && esRed(enlace)) { refError = t("De esa red no leemos la página: solo usamos lo que tú subes. Toma una captura de la publicación y súbela aquí.", "We don't read that network's pages: we only use what you upload. Take a screenshot of the post and upload it here."); pintar(); $("#mkRefArchivo")?.focus(); return; }
      // (R2 · 9-dic) Antes de crear, la hoja «¿Quieres agregar algún detalle?» con la captura en miniatura y el costo. Si hay que pedir el
      // permiso de la foto y se reintenta, se usa el mismo detalle sin volver a preguntar.
      const pedir = async () => {
        if (refDet != null) return refDet;
        let host = ""; try { host = enlace ? new URL(enlace).hostname.replace(/^www\./, "") : ""; } catch (x) { /* nada */ }
        const esVideo = /instagram\.com\/(reels?|tv)\/|tiktok\.com\/|youtube\.com\/|youtu\.be\//i.test(enlace), conProd = HojaDetalle.ofreceProduccion();   // (M2 · 23:27) cualquier referencia, solo Empresas
        const v = await HojaDetalle.abrir({ titulo: t("Recrear algo que me gustó", "Recreate something I liked"), img: refImagen?.vista || "", sub: host || (refImagen ? t("Tu captura", "Your screenshot") : ""), produccion: conProd,
          cuerpo: `<p>${t("Armamos una pieza nueva con tu producto y tu tono. Se recrea la idea, nunca la pieza. Llega a «Aprobar»: nada se publica sin ti.", "We build a new piece with your product and your voice. We recreate the idea, never the piece. It goes to «Approve»: nothing is published without you.")}</p>`,
          costo: costoRecrear() ? `<p>${t(`Si la pieza llega a tu cola usa ${creditos(costoRecrear())}; si no se propone, no se cobra.`, `If the piece reaches your queue it uses ${creditos(costoRecrear())}; if it is not proposed, it is not charged.`)}</p>` : "", crear: conProd && esVideo ? t("Hacer una foto o carrusel con esta idea", "Make a photo or carousel with this idea") : t("Crear", "Create") });
        if (v?.accion === "produccion") { HojaDetalle.aProduccion({ enlace, portada: "", detalle: v.detalle, de: "referencia", formato: esVideo ? "reel" : "idea", titulo: host, tema: "" }); return null; }
        return v ? (refDet = v.detalle) : null;
      };
      pedir().then((detalle) => { if (detalle == null) return;
      const fin = ocupado($("#mkRefEnviar"), t("Enviando…", "Sending…"));
      m({ accion: "referencia", enlace, captura: refImagen ? refImagen.b64 : "", texto: refBorrador.texto, producto: Number(refBorrador.producto) || undefined, quien: quien(), ...(detalle ? { detalle } : {}) })
        .then(async () => { refDet = null; refAbierta = false; refError = ""; refBorrador = { enlace: "", texto: "", producto: "" }; soltarImagen(); toast(t("Recibida. La analizamos y armamos tu versión: la verás abajo.", "Got it. We are analyzing it and building your version: you'll see it below.")); ponRecreadas(await m({ accion: "recreadas" })); })
        .catch(async (x) => { if (x.json?.pide_permiso) { E.permiso_fotos = false; if (await pedirPermiso()) { setTimeout(() => $("#mkRefF")?.requestSubmit(), 0); return; } } refDet = null; refError = msj(CWError.texto(x), x.json); })
        .finally(() => { fin(); pintar(); if (refError) $("#mkRefErr")?.scrollIntoView({ block: "nearest" }); else vigilar(); }); }); };
    // --- Ideas del día ---
    const bI = $("#mkIdear"); if (bI) bI.onclick = () => idear();
    $$("[data-idea]").forEach((b) => (b.onclick = async () => { const id = Number(b.dataset.idea), que = b.dataset.hacer;
      // (M2 · regla de Matías 23:27) «Crear con mi producto» abre la hoja: el detalle y, en Empresas, «Agendar una producción».
      let det = "";
      if (que === "crear") { const i0 = (IDEAS?.ideas || []).find((x) => x.id === id);
        const h = await HojaDetalle.abrir({ titulo: t("Crear con mi producto", "Create with my product"), img: "", sub: i0?.titulo || "", produccion: HojaDetalle.ofreceProduccion(),
          cuerpo: `<p>${t("Armamos una foto con tu producto y el texto de la idea. Llega a «Aprobar»: nada se publica sin ti.", "We build a photo with your product and the idea's text. It goes to «Approve»: nothing is published without you.")}</p>`,
          costo: costoRecrear() ? `<p>${t(`Si llega a tu cola usa ${creditos(costoRecrear())}; si no se propone, no se cobra.`, `If it reaches your queue it uses ${creditos(costoRecrear())}; if it is not proposed, it is not charged.`)}</p>` : "" });
        if (!h) return;
        if (h.accion === "produccion") return void HojaDetalle.aProduccion({ enlace: i0?.fuente?.enlace || "", portada: "", detalle: h.detalle, de: "mercado", formato: ["foto", "carrusel", "reel"].includes(i0?.formato) ? i0.formato : "idea", titulo: i0?.titulo || "", tema: i0?.tema || "" });
        det = h.detalle; }
      hacer(b, que === "crear" ? t("Creando…", "Creating…") : "", async () => {
      await m({ accion: "idea", id, hacer: que, quien: quien(), ...(det ? { detalle: det } : {}) }); const i = (IDEAS?.ideas || []).find((x) => x.id === id); if (i) i.estado = que === "crear" ? "usada" : que === "guardar" ? "guardada" : "descartada";
      if (que === "crear") { toast(t("Se está armando con tu producto. La verás abajo.", "Building it with your product. You'll see it below.")); ponRecreadas(await m({ accion: "recreadas" })); vigilar(); } }); }));
    vigilar();
  }
  const soltarImagen = () => { if (refImagen?.vista) { try { URL.revokeObjectURL(refImagen.vista); } catch (x) { /* nada */ } } refImagen = null; };
  // Achica la imagen en el navegador (lado mayor de 1.600 px, JPG): sube menos, sin los datos ocultos de la foto.
  async function achicar(archivo) {
    if (!/^image\/(jpeg|png|webp)$/.test(archivo.type) || archivo.size > 25e6) throw new Error(t("Sube una imagen JPG, PNG o WebP de hasta 25 MB.", "Upload a JPG, PNG or WebP image up to 25 MB."));
    const url = URL.createObjectURL(archivo);
    try {
      const img = await new Promise((ok, mal) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => mal(new Error(t("No se pudo abrir esa imagen.", "That image could not be opened."))); i.src = url; });
      if (img.naturalWidth < 200 || img.naturalHeight < 200) throw new Error(t("La imagen es muy pequeña (mínimo 200 píxeles por lado).", "The image is too small (at least 200 pixels per side)."));
      const k = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement("canvas"); c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
      const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
      const blob = await new Promise((ok) => c.toBlob(ok, "image/jpeg", 0.86)); if (!blob) throw new Error(t("No se pudo preparar la imagen.", "The image could not be prepared."));
      const b64 = await new Promise((ok, mal) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(",")[1] || ""); r.onerror = () => mal(new Error(t("No se pudo preparar la imagen.", "The image could not be prepared."))); r.readAsDataURL(blob); });
      return { b64, vista: URL.createObjectURL(blob) };
    } finally { URL.revokeObjectURL(url); }
  }
  // (8-dic noche, N9) Los botones de los reels en video, en Mercado y en «Crear un post» (montarReels): misma tarjeta, mismos pasos.
  let reelHost = null, relojR = null;
  function pintarReels() { if (!reelHost || !document.body.contains(reelHost)) { reelHost = null; return; } reelHost.innerHTML = vReels(); enlazarReels(reelHost); vigilarReels(); }
  const repintar = () => { if (reelHost && document.body.contains(reelHost)) pintarReels(); else { reelHost = null; pintar(); } };
  function vigilarReels() { clearTimeout(relojR); if (!reelHost || !REELS.some((x) => REEL_ACTIVO.includes(x.estado))) return; relojR = setTimeout(async () => { await cargarReels(); pintarReels(); }, 6000); }
  async function montarReels(host, info) { reelHost = host; if (info) RINFO = info; await cargarReels(); pintarReels(); }
  function enlazarReels(raiz) {
    const $$r = (q) => [...raiz.querySelectorAll(q)];
    const hacerR = async (b, tx, f) => { const fin = ocupado(b, tx); try { await f(); } catch (x) { toast(msj(CWError.texto(x))); } finally { fin(); repintar(); } };
    $$r("[data-abrir-post]").forEach((a) => (a.onclick = () => { pzSel = Number(a.dataset.abrirPost); D.posts = null; location.hash = "#/aprobar"; }));
    $$r("[data-reel-aprobar]").forEach((b) => (b.onclick = () => hacerR(b, t("Pasándolo…", "Moving it…"), async () => {
      const r = await m({ accion: "reel_aprobar", id: Number(b.dataset.reelAprobar) }); D.posts = null;
      toast(t("Listo: está en «Aprobar» como reel.", "Done: it's under Approve as a reel.")); await cargarReels(); if (Number(r.post) > 0) reelFoco = Number(b.dataset.reelAprobar); })));
    $$r("[data-reel-usar]").forEach((b) => (b.onclick = async () => {
      const costo = costoReel(), a = alcanza(costo); if (!a.ok) return void sinCreditos(t("Usar este reel", "Using this reel"), costo, a.restantes);
      const si = await window.preguntar({ titulo: t("¿Usarlo igual?", "Use it anyway?"), cuerpo: `<p>${t("Queda listo tal como lo ves, para descargarlo o mandarlo a «Aprobar».", "It is ready exactly as you see it, to download or send to Approve.")}</p><p class="ayuda">${t(`Usa ${creditos(costo)} y cuenta en tus reels del mes.`, `Uses ${creditos(costo)} and counts toward this month's reels.`)}</p>`,
        botones: [{ valor: "cancelar", texto: t("Cancelar", "Cancel") }, { valor: "si", texto: t("Usarlo", "Use it"), pri: true }] });
      if (si !== "si") return;
      hacerR(b, t("Guardando…", "Saving…"), async () => { let r; try { r = await m({ accion: "reel_decidir", id: Number(b.dataset.reelUsar), decision: "usar" }); } catch (x) { if (x.status === 402 || x.json?.limite) return void sinCreditos(t("Usar este reel", "Using this reel"), costo, alcanza(0).restantes); throw Object.assign(new Error(msj(x.message)), { status: x.status, json: x.json }); }
        window.ponerCreditos?.(r.creditos); await cargarReels(); });
    }));
    $$r("[data-reel-quitar]").forEach((b) => (b.onclick = () => hacerR(b, "", async () => { await m({ accion: "reel_decidir", id: Number(b.dataset.reelQuitar), decision: "descartar" }); await cargarReels(); })));
    if (reelFoco) { const k = document.getElementById("reel-" + reelFoco); reelFoco = null; if (k) k.scrollIntoView({ block: "nearest" }); }
    $$r("[data-reel-otra]").forEach((b) => (b.onclick = async () => {
      const costo = costoReel(), a = alcanza(costo); if (!a.ok) return void sinCreditos(t("Intentar otra vez", "Trying again"), costo, a.restantes);
      const si = await window.preguntar({ titulo: t("¿Intentar otra vez?", "Try again?"), cuerpo: `<p>${t("Hacemos el video otra vez con el mismo guion.", "We make the video again with the same script.")}</p><p class="ayuda"><b>${t(`Es un intento extra: usa ${creditos(costo)} aunque no pase el control de calidad.`, `It's an extra attempt: it uses ${creditos(costo)} even if it doesn't pass the quality check.`)}</b> ${t("Si falla el proveedor de video, no se cobra.", "If the video provider fails, you are not charged.")}</p>`,
        botones: [{ valor: "cancelar", texto: t("Cancelar", "Cancel") }, { valor: "si", texto: t(`Intentar · ${creditos(costo)}`, `Try · ${creditos(costo)}`), pri: true }] });
      if (si !== "si") return;
      hacerR(b, t("Empezando…", "Starting…"), async () => { try { await m({ accion: "reel_reintentar", id: Number(b.dataset.reelOtra), quien: quien() }); } catch (x) { if (x.status === 402 || x.json?.limite) return void sinCreditos(t("Intentar otra vez", "Trying again"), costo, alcanza(0).restantes); throw Object.assign(new Error(msj(x.message)), { status: x.status, json: x.json }); }
        toast(t("Estamos haciendo tu reel otra vez. Te avisamos en la campana.", "We're making your reel again. We'll let you know in the notifications.")); await cargarReels(); });
    }));
  }
  // La campana lleva al reel (destino { v: "mercado", reel }).
  const irReel = (id) => { reelFoco = Number(id) || null; };
  return { sondear, cargar, vista, enlazar, irReel, montarReels, msjReel: (s) => msj(s) };
})();

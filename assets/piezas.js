/* Piezas · lo común de «Aprobar» (Studio) y «Contenido» (Mi cuenta) desde la Fase 4 (4-dic-2026, revisión de Matías:
   «contenido bonito, grande y con porqué»). Las dos pantallas usan estas mismas piezas para que se vean y se usen igual:
     · de dónde salió cada pieza (lo que dice tu gente, tu mercado, lo pediste tú o tu marca), con etiqueta, color e ícono,
       y el filtro;
     · el tablero: tarjetas grandes ordenadas por día, por tipo o por estado;
     · «Por qué se hizo»: los mensajes exactos (con su conversación) o la publicación del Mercado que la inspiró;
     · «Cómo se ve en cada red»: Instagram, TikTok y Facebook, dónde se corta el texto («más») y lo que tapa la interfaz en
       reels e historias;
     · el calendario para arrastrar una pieza a otro día, con la mejor hora según lo que funcionó;
     · «Reels con alcance»: lo que ya trae el Mercado (sin scrapers).
   Cada pantalla pone sus datos y sus acciones (aprobar, pedir cambio, cambiar día y hora, descartar). Los textos de clientes
   y de otras cuentas son datos: todo pasa por esc(). */
"use strict";
const Piezas = (() => {
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const EN = () => !!(window.CWIdioma && window.CWIdioma.idioma === "en");
  const t = (es, en) => (EN() ? en : window.Usted && Usted.activo ? Usted.de(es) : es);   // (8-dic · N15) de usted si la cuenta lo pide (assets/usted.js)
  const Q = 5 * 3600_000;   // la hora de la cuenta (Quito)
  const diaQ = (iso) => new Date(new Date(iso).getTime() - Q).toISOString().slice(0, 10);
  const horaQ = (iso) => new Date(new Date(iso).getTime() - Q).toISOString().slice(11, 16);
  const loc = () => (EN() ? "en-US" : "es-EC");
  const fechaLarga = (d) => new Date(d + "T12:00:00Z").toLocaleDateString(loc(), { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
  const fechaCorta = (d) => new Date(d + "T12:00:00Z").toLocaleDateString(loc(), { weekday: "short", day: "numeric", timeZone: "UTC" });
  const cap = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);
  const num = (n) => { const v = Number(n); if (!isFinite(v)) return "—"; if (v >= 1e6) return `${String(Math.round(v / 1e5) / 10).replace(".", EN() ? "." : ",")} M`; if (v >= 1e4) return `${Math.round(v / 1e3)} mil`.replace(" mil", EN() ? "k" : " mil"); return v.toLocaleString(loc()); };

  // Íconos propios (SVG, se ven igual en Windows). 24×24, trazo.
  const P = {
    ayuda: "M4 5h16v10H9l-5 4zM9.8 8.6a2.3 2.3 0 114 1.5c-.7.6-1.3 1-1.3 1.9M12.5 13.3v.1", mas3: "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z",
    // (Fase 9 · 5-dic) Los que reemplazan a los emojis que quedaban como ícono: un emoji se dibuja distinto en cada sistema.
    chat: "M4 5h16v10H9l-5 4z", instagram: "M7.5 3.5h9a4 4 0 014 4v9a4 4 0 01-4 4h-9a4 4 0 01-4-4v-9a4 4 0 014-4zM12 16a4 4 0 100-8 4 4 0 000 8zM17 7h.01", facebook: "M14.5 21v-7.5h2.6l.5-3.5h-3.1V8c0-1 .5-1.6 1.7-1.6h1.6V3.3c-.6-.1-1.5-.2-2.5-.2-2.5 0-4.3 1.5-4.3 4.4V10H8.3v3.5H11V21",
    musica: "M9 17.5V5.5l10-2v12M9 17.5a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0zM19 15.5a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0z", globo: "M12 21a9 9 0 100-18 9 9 0 000 18zM3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z", carpeta: "M3.5 6h6l2 2.5h9V19h-17z",
    robot: "M7.5 8h9A2.5 2.5 0 0119 10.5V16a2.5 2.5 0 01-2.5 2.5h-9A2.5 2.5 0 015 16v-5.5A2.5 2.5 0 017.5 8zM12 8V4.5M9.3 12.5V14M14.7 12.5V14M2.8 12.5v3M21.2 12.5v3", pin: "M12 21s6.5-6.2 6.5-11a6.5 6.5 0 00-13 0c0 4.8 6.5 11 6.5 11zM12 12.3a2.3 2.3 0 100-4.6 2.3 2.3 0 000 4.6z", bandera: "M5.5 21V4M5.5 4.5h11l-2.2 4 2.2 4h-11",
    aviso: "M12 4l9 15.5H3zM12 10v4.5M12 17.2v.1", tijera: "M6 9a3 3 0 100-6 3 3 0 000 6zM6 21a3 3 0 100-6 3 3 0 000 6zM20 4L8.1 15.9M14.5 14.5L20 20M8.1 8.1L12 12", idea: "M8.5 14.5a6 6 0 117 0c-.7.6-1 1.3-1 2.3h-5c0-1-.3-1.7-1-2.3zM9.8 20h4.4", corazon: "M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0112 7.3 4.3 4.3 0 0119.5 10c0 5.4-7.5 10-7.5 10z",
    abrir: "M13.5 4.5h6v6M19.5 4.5L11 13M18 14v5.5H4.5V6H10", pulso: "M3 12h4l2.5-6 4 12 2.5-6h5", aprende: "M2.5 9.5L12 5l9.5 4.5L12 14zM6.5 11.8V16c1.5 1.5 3.3 2.2 5.5 2.2s4-.7 5.5-2.2v-4.2M21.5 9.5V15", lapiz: "M4 20h4L19 9l-4-4L4 16zM13 7l4 4",
    imagen: "M4 5h16v14H4zM4 15.5l4.5-4.5 4 4 2.5-2.5 5 5M15.5 9.5h.01", laminas: "M8 4h12v12H8zM4 8v12h12",
    gente: "M4 5h16v10H9l-5 4z", mercado: "M3 17l6-6 4 4 8-8M15 7h6v6", tuyo: "M4 20h4L19 9l-4-4L4 16zM13 7l4 4", marca: "M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.6 6.7 19.4l1.2-6L3.4 9.3l6-.7z",
    ojo: "M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 15a3 3 0 100-6 3 3 0 000 6z", reloj: "M12 7v5l3 2M12 21a9 9 0 110-18 9 9 0 010 18z", mover: "M12 3v18M3 12h18M8 7l4-4 4 4M8 17l4 4 4-4",
    chispa: "M12 3v6M12 15v6M3 12h6M15 12h6", casa: "M3 11l9-7 9 7M5 10v10h14V10", mas: "M12 5v14M5 12h14", lupa: "M11 18a7 7 0 110-14 7 7 0 010 14zM16 16l5 5",
    calendario: "M4 6h16v15H4zM4 10h16M8 3v4M16 3v4", calizq: "M15 5l-7 7 7 7", calder: "M9 5l7 7-7 7", paleta: "M12 3a9 9 0 100 18c1.5 0 2-1 2-2s-1-1.5-1-2.5 1-1.5 2.5-1.5H18a3 3 0 003-3c0-5-4-9-9-9zM7.5 11h.01M10 7h.01M15 7h.01",
    enchufe: "M9 3v5M15 3v5M6 8h12v3a6 6 0 01-12 0zM12 17v4", lista: "M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01", senal: "M4 20v-3M9 20v-7M14 20V9M19 20V4",
    basura: "M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13", escudo: "M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z", candado: "M6 11h12v10H6zM8 11V7a4 4 0 018 0v4", rayo: "M13 3L5 14h6l-1 7 8-11h-6z", bajar: "M12 4v11M7 10.5l5 5 5-5M5 20h14", subir: "M12 19V5M5 12l7-7 7 7", play: "M8 5v14l11-7z", enlace: "M10 14a4 4 0 006 0l3-3a4 4 0 00-6-6l-1 1M14 10a4 4 0 00-6 0l-3 3a4 4 0 006 6l1-1", check: "M5 12l5 5L20 7",
    megafono: "M3 10v4h4l6 4V6L7 10zM16 9a4 4 0 010 6M19 6a8 8 0 010 12",
  };
  const ico = (k, cls = "") => `<svg class="pz-i ${cls}" viewBox="0 0 24 24" aria-hidden="true"><path d="${P[k] || P.chispa}"/></svg>`;

  // ---------- De dónde salió (punto 18 del 4-dic) ----------
  const ORIGENES = () => ({
    gente: { n: t("Lo que dice tu gente", "What your people say"), c: t("Tu gente", "Your people"), d: t("Salió del análisis de sentimiento: preguntas, quejas o elogios de tus clientes.", "From the sentiment analysis: your customers' questions, complaints or praise.") },
    mercado: { n: t("Tu mercado", "Your market"), c: t("Mercado", "Market"), d: t("Salió del análisis de mercado: una publicación que funcionó en tu mercado o en tu cuenta.", "From the market analysis: a post that worked in your market or on your account.") },
    tuyo: { n: t("Lo pediste tú", "You asked for it"), c: t("Tu pedido", "Your request"), d: t("Lo creaste tú en «Crear un post» o desde una referencia que subiste.", "You created it in “Create a post” or from a reference you uploaded.") },
    marca: { n: t("Tu marca y tus fechas", "Your brand and dates"), c: t("Tu marca", "Your brand"), d: t("Información de tu negocio, fechas especiales o la tanda de la semana sin mensajes nuevos.", "Your business info, special dates or the weekly batch with no new messages.") },
  });
  function origen(p) {
    const s = p?.senal || {}, id = String(s.id || "").toUpperCase(), tipo = String(s.tipo || "").toLowerCase();
    if (s.origen === "sentimiento" || /^S\d+$/.test(id) || ["pregunta", "queja", "elogio", "interes", "felicitacion", "consulta"].includes(tipo) || (Array.isArray(s.mensaje_ids) && s.mensaje_ids.length)) return "gente";
    if (["MERCADO", "IDEA"].includes(id) || ["mercado", "idea"].includes(tipo)) return "mercado";
    if (["PEDIDO", "REFERENCIA"].includes(id) || ["pedido", "referencia"].includes(tipo) || (p?.origen === "manual" && !s.evento)) return "tuyo";
    return "marca";
  }
  // (Fase 7 · 4-dic) Junto al origen, si la pieza es para un ad: «Ad» (lo orgánico no lleva marca, es lo de siempre).
  const etiquetaUso = (p) => (p?.uso === "ad" ? ` <span class="pz-or pz-or-ad" title="${esc(t("Es para un ad: se paga para que llegue a más gente. Se lanza solo con tu aprobación.", "It is for an ad: paid to reach more people. It only launches with your approval."))}">${ico("megafono")}Ad</span>` : "");
  const etiqueta = (p, corta = true) => { const k = origen(p), o = ORIGENES()[k]; return `<span class="pz-or pz-or-${k}" title="${esc(o.d)}">${ico(k)}${esc(corta ? o.c : o.n)}</span>${etiquetaUso(p)}`; };
  // El filtro: «Todas» y solo los orígenes que tienen piezas, con cuántas hay.
  function filtroHtml(posts, actual) {
    const n = { gente: 0, mercado: 0, tuyo: 0, marca: 0 }; for (const p of posts) n[origen(p)]++;
    const O = ORIGENES(), ks = Object.keys(n).filter((k) => n[k]);
    if (ks.length < 2 && !(actual && actual !== "todo")) return "";
    // (8-dic · N7, pedido de Matías) Un menú desplegable compacto, «Origen: Todas (7) ▾», como los demás filtros (filtros.js).
    if (window.Filtro) { if (actual && actual !== "todo" && !ks.includes(actual) && O[actual]) ks.push(actual);
      return Filtro.html({ etiqueta: t("Origen", "Source"), titulo: t("De dónde salió cada pieza", "Where each piece came from"), opciones: [["todo", `${t("Todas", "All")} (${posts.length})`], ...ks.map((k) => [k, `${O[k].c} (${n[k] || 0})`])], valor: actual || "todo", attrs: "data-pzfiltro-sel" }); }
    return `<div class="pz-filtro" role="group" aria-label="${t("De dónde salió", "Where it came from")}"><button type="button" data-pzfiltro="todo" aria-pressed="${!actual || actual === "todo"}">${t("Todas", "All")} <b>${posts.length}</b></button>${ks.map((k) => `<button type="button" class="pz-or-${k}" data-pzfiltro="${k}" aria-pressed="${actual === k}" title="${esc(O[k].d)}">${ico(k)}${esc(O[k].c)} <b>${n[k]}</b></button>`).join("")}</div>`;
  }
  const filtrar = (posts, f) => (!f || f === "todo" ? posts : posts.filter((p) => origen(p) === f));

  // ---------- Orden: por día, por tipo o por estado ----------
  const tipoDe = (p) => (p.clase === "historia" || p.formato === "Historia" ? "historia" : p.clase === "reel" || /reel|tiktok/i.test(p.formato || "") ? "reel" : (p.slides || []).length > 1 || /carrusel/i.test(p.formato || "") ? "carrusel" : "post");
  const TIPOS = () => ({ post: t("Publicaciones", "Posts"), carrusel: t("Carruseles", "Carousels"), reel: "Reels", historia: t("Historias", "Stories") });
  const TIPO1 = () => ({ post: t("Publicación", "Post"), carrusel: t("Carrusel", "Carousel"), reel: "Reel", historia: t("Historia", "Story") });
  const ESTADOS = () => ({ por_revisar: t("Por revisar", "To review"), ajuste: t("En cambio", "Being changed"), aprobado: t("Aprobadas", "Approved"), programado: t("Programadas", "Scheduled"), publicando: t("Publicándose", "Publishing"), publicado: t("Publicadas", "Published"), en_reserva: t("Reservas", "Backups"), error: t("Con un problema", "With a problem") });
  const ORDEN_EST = ["por_revisar", "ajuste", "aprobado", "programado", "publicando", "publicado", "en_reserva", "error"];
  function agrupar(posts, modo) {
    const g = new Map(), add = (k, p) => { if (!g.has(k)) g.set(k, []); g.get(k).push(p); };
    const porFecha = (a, b) => String(a.programar_en || "9").localeCompare(String(b.programar_en || "9"));
    for (const p of [...posts].sort(porFecha)) add(modo === "tipo" ? tipoDe(p) : modo === "estado" ? p.estado : p.programar_en ? diaQ(p.programar_en) : "sin", p);
    const claves = [...g.keys()].sort((a, b) => modo === "tipo" ? Object.keys(TIPOS()).indexOf(a) - Object.keys(TIPOS()).indexOf(b) : modo === "estado" ? ORDEN_EST.indexOf(a) - ORDEN_EST.indexOf(b) : (a === "sin") - (b === "sin") || a.localeCompare(b));
    return claves.map((k) => ({ k, items: g.get(k), titulo: modo === "tipo" ? TIPOS()[k] || k : modo === "estado" ? ESTADOS()[k] || k : k === "sin" ? t("Sin fecha", "No date") : cap(fechaLarga(k)) }));
  }
  const ordenHtml = (modo) => window.Filtro ? Filtro.html({ etiqueta: t("Ordenar por", "Sort by"), opciones: [["dia", t("Día", "Day")], ["tipo", t("Tipo", "Type")], ["estado", t("Estado", "Status")]], valor: modo || "dia", attrs: "data-pzorden-sel", act: false, clase: "fsel-fijo" }) : `<div class="pz-seg" role="group" aria-label="${t("Ordenar por", "Sort by")}"><span>${t("Ordenar por", "Sort by")}</span>${[["dia", t("Día", "Day")], ["tipo", t("Tipo", "Type")], ["estado", t("Estado", "Status")]].map(([k, n]) => `<button type="button" data-pzorden="${k}" aria-pressed="${modo === k}">${n}</button>`).join("")}</div>`;
  const vistaHtml = (v, extra = []) => `<div class="pz-seg pz-vistas" role="group" aria-label="${t("Cómo verlas", "How to see them")}">${[["tablero", t("Tablero", "Board")], ["calendario", t("Calendario", "Calendar")], ...extra].map(([k, n]) => `<button type="button" data-pzvista="${k}" aria-pressed="${v === k}">${n}</button>`).join("")}</div>`;

  // (R2 · 9-dic) El detalle que el cliente dejó al recrear («el modelo X5 en blanco»), en una línea. Es texto del cliente: solo se escapa.
  const detalleDe = (p) => String(p?.senal?.detalle || "").trim();
  const detalleHtml = (p) => { const d = detalleDe(p); return d ? `<p class="pz-t-det" title="${esc(d)}"><b>${t("Tu detalle", "Your detail")}:</b> «${esc(d)}»</p>` : ""; };
  // ---------- La tarjeta grande ----------
  const ESTADO_CL = { por_revisar: "rev", ajuste: "aj", aprobado: "ok", programado: "ok", publicando: "ok", publicado: "pub", en_reserva: "res", error: "mal" };
  function tarjeta(p, o = {}) {
    const img = (p.slides || [])[0] || "", tp = tipoDe(p), est = ESTADOS()[p.estado] || p.estado, n = (p.slides || []).length;
    const cuando = p.programar_en ? `${cap(fechaCorta(diaQ(p.programar_en)))} · ${horaQ(p.programar_en)}` : t("Sin fecha", "No date");
    return `<article class="pz-t ${tp === "historia" || tp === "reel" ? "vert" : ""} ${o.sel ? "sel" : ""}" data-pz="${Number(p.id)}" data-pzt="${Number(p.id)}" ${o.arrastrar ? 'draggable="true"' : ""}>
      <button type="button" class="pz-t-img" data-pzabrir="${Number(p.id)}" aria-label="${esc(t("Abrir grande", "Open large") + ": " + (p.titulo || ""))}">${img ? `<img src="${esc(img)}" alt="" loading="lazy" decoding="async">` : `<span class="pz-t-sin">${t("Sin imagen todavía", "No image yet")}</span>`}
        ${n > 1 ? `<span class="pz-t-n">${n} ${t("láminas", "slides")}</span>` : ""}${p.video_url || tp === "reel" ? `<span class="pz-t-play">${ico("play")}</span>` : ""}
        <span class="pz-t-est ${ESTADO_CL[p.estado] || ""}">${esc(est)}</span>${p.opcion?.de > 1 ? `<span class="pz-t-op">${t(`Opción ${p.opcion.n} de ${p.opcion.de}`, `Option ${p.opcion.n} of ${p.opcion.de}`)}</span>` : ""}</button>
      <div class="pz-t-c">${etiqueta(p)}${window.Marcas ? window.Marcas.etiqueta(p.marca) : ""}<b class="pz-t-tit">${esc(p.titulo || "")}</b><span class="pz-t-m">${esc(TIPO1()[tp])} · ${esc(cuando)}</span>
        ${detalleHtml(p)}${p.por_que ? `<p class="pz-t-pq">${esc(p.por_que)}</p>` : ""}${o.pie || ""}</div></article>`;
  }
  function tableroHtml(posts, o = {}) {
    const gs = agrupar(posts, o.modo || "dia");
    if (!gs.length) return `<div class="pz-vacio">${o.vacio || t("No hay piezas con este filtro.", "No pieces with this filter.")}</div>`;
    return gs.map((g) => `<section class="pz-g"><header class="pz-g-cab"><h3>${esc(g.titulo)}</h3><span>${g.items.length} ${g.items.length === 1 ? t("pieza", "piece") : t("piezas", "pieces")}</span>${o.cabExtra ? o.cabExtra(g) : ""}</header>
      <div class="pz-grid">${g.items.map((p) => (o.tarjeta ? o.tarjeta(p) : tarjeta(p, { sel: o.sel === p.id }))).join("")}</div></section>`).join("");
  }

  // ---------- Por qué se hizo (punto 15 del 4-dic) ----------
  const FAM = () => ({ queja: t("Queja", "Complaint"), compra: t("Intención de compra", "Purchase intent"), interes: t("Interés", "Interest"), promotor: t("Promotor", "Promoter"), neutra: t("Neutra", "Neutral") });
  const CANAL = { whatsapp: "WhatsApp", instagram: "Instagram", facebook: "Facebook", web: "Web", voz: t("Voz", "Voice"), tiktok: "TikTok", encuesta: t("Encuesta", "Survey") };
  const fechaHora = (iso) => { try { return new Date(iso).toLocaleString(loc(), { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "America/Guayaquil" }); } catch (x) { return ""; } };
  function porQueHtml(p) {
    const k = origen(p), O = ORIGENES()[k], s = p.senal || {};
    const cifra = k === "gente" && (s.n || s.personas) ? `<div class="pz-pq-cifras">${s.personas ? `<span><b>${Number(s.personas)}</b> ${Number(s.personas) === 1 ? t("persona", "person") : t("personas", "people")}</span>` : ""}${s.n ? `<span><b>${Number(s.n)}</b> ${Number(s.n) === 1 ? t("mensaje", "message") : t("mensajes", "messages")}</span>` : ""}${(s.canales || []).length ? `<span>${s.canales.map((c) => esc(CANAL[c] || c)).join(" · ")}</span>` : ""}${s.tema ? `<span>${t("Tema", "Topic")}: <b>${esc(s.tema)}</b></span>` : ""}</div>` : s.tema ? `<div class="pz-pq-cifras"><span>${t("Tema", "Topic")}: <b>${esc(s.tema)}</b></span></div>` : "";
    // (dic-2026, E3) Con la revisión de coherencia de la cuenta, cada pieza dice que pasó la rúbrica y con qué prioridad.
    const co = s.coherencia && Number(s.coherencia.de) > 0 ? s.coherencia : null, PR = { alta: t("Prioridad alta", "High priority"), media: t("Prioridad media", "Medium priority"), baja: t("Prioridad baja", "Low priority") };
    const coh = co ? `<p class="pz-pq-coh" data-coh="${Number(co.cumple)}/${Number(co.de)}"><b>${t("Revisión de coherencia", "Coherence check")}:</b> ${t(`cumple ${Number(co.cumple)} de ${Number(co.de)} puntos (señal real, sentimiento, marca, datos, formato, privacidad y prioridad)`, `meets ${Number(co.cumple)} of ${Number(co.de)} points (real signal, sentiment, brand, facts, format, privacy and priority)`)}${co.rehecha ? t(". Se reescribió una vez para cumplirlos", ". It was rewritten once to meet them") : ""}.${PR[co.prioridad] ? ` <span class="pz-prio ${esc(co.prioridad)}">${PR[co.prioridad]}</span>` : ""}</p>` : "";
    return `<section class="pz-pq pz-pq-${k}" data-pq="${Number(p.id)}"><h4>${ico(k)}${t("Por qué se hizo", "Why it was made")} <span class="pz-or pz-or-${k}">${esc(O.n)}</span></h4>
      ${p.por_que ? `<p class="pz-pq-tx">${esc(p.por_que)}</p>` : `<p class="pz-pq-tx">${esc(O.d)}</p>`}${detalleDe(p) ? `<p class="pz-pq-det"><b>${t("Tu detalle", "Your detail")}:</b> «${esc(detalleDe(p))}»</p>` : ""}${cifra}${coh}<div class="pz-pq-mas" aria-live="polite">${k === "gente" || k === "mercado" || p.mercado ? `<span class="pz-carga">${t("Buscando de dónde salió…", "Looking up where it came from…")}</span>` : ""}</div></section>`;
  }
  // Trae los mensajes exactos o la publicación del Mercado. `llamar` es el pedido a panel-cliente de cada pantalla.
  async function cargarPorQue(root, p, llamar) {
    const caja = root?.querySelector(`[data-pq="${Number(p.id)}"] .pz-pq-mas`); if (!caja || !caja.querySelector(".pz-carga")) return;
    let r; try { r = await llamar({ accion: "por_que", id: p.id }); } catch (x) { caja.innerHTML = ""; return; }
    let h = "";
    if ((r.mensajes || []).length) {
      h += `<b class="pz-pq-sub">${t(`Los ${r.mensajes.length} mensajes de donde salió`, `The ${r.mensajes.length} messages it came from`)}</b><ul class="pz-msgs">${r.mensajes.map((m) => `<li data-msg="${Number(m.i)}"><div class="pz-msg-m"><span class="pz-fam ${esc(m.f)}">${esc(FAM()[m.f] || m.f)}</span><span>${esc(CANAL[m.c] || m.c || "")}${m.sc ? " · " + esc(m.sc) : ""}</span><span>${esc(fechaHora(m.t))}</span></div>
        <p>«${esc(m.x)}»</p><button type="button" class="pz-lnk" data-pzhilo="${Number(m.i)}">${t("Ver la conversación", "See the conversation")}</button><div class="pz-hilo" hidden></div></li>`).join("")}</ul>`;
    }
    const i = r.inspiracion;
    if (i) {
      const tipo = { reel: "Reel", carrusel: t("Carrusel", "Carousel"), video: "Video", foto: t("Foto", "Photo") }[i.tipo] || "";
      h += `<b class="pz-pq-sub">${i.de === "propia" ? t("Tu publicación que la inspiró", "Your post that inspired it") : t("La publicación del Mercado que la inspiró", "The Market post that inspired it")}</b>
        <div class="pz-insp">${i.portada ? `<img src="${esc(i.portada)}" alt="" loading="lazy" referrerpolicy="no-referrer" decoding="async">` : `<span class="pz-insp-sin">${ico("mercado")}</span>`}<div>
          <div class="pz-insp-q">${i.cuenta ? `<b>@${esc(i.cuenta)}</b>` : i.hashtag ? `<b>#${esc(i.hashtag)}</b>` : ""}${tipo ? `<span>${esc(tipo)}</span>` : ""}${i.publicado ? `<span>${esc(new Date(i.publicado).toLocaleDateString(loc(), { day: "numeric", month: "short" }))}</span>` : ""}</div>
          <div class="pz-insp-n">${i.vistas ? `<span><b>${num(i.vistas)}</b> ${t("vistas", "views")}</span>` : ""}${i.me_gusta != null ? `<span><b>${num(i.me_gusta)}</b> ${t("me gusta", "likes")}</span>` : ""}${i.comentarios != null ? `<span><b>${num(i.comentarios)}</b> ${t("comentarios", "comments")}</span>` : ""}${i.seguidores ? `<span>${t("de una cuenta de", "from an account of")} ${num(i.seguidores)} ${t("seguidores", "followers")}</span>` : ""}</div>
          ${i.por_que ? `<p><b>${t("Por qué funcionó", "Why it worked")}:</b> ${esc(i.por_que)}</p>` : ""}${i.gancho ? `<p><b>${t("El gancho", "The hook")}:</b> ${esc(i.gancho)}</p>` : ""}
          ${/^https:\/\/(www\.)?(instagram\.com|tiktok\.com|facebook\.com)\//.test(i.enlace || "") ? `<a class="pz-lnk" href="${esc(i.enlace)}" target="_blank" rel="noopener noreferrer">${ico("enlace")}${t("Verla en la red", "See it on the network")}</a>` : ""}</div></div>`;
    }
    if (r.pedido && !i && !(r.mensajes || []).length) h += `<b class="pz-pq-sub">${t("Lo que pediste", "What you asked for")}</b><p class="pz-pq-tx">«${esc(r.pedido)}»</p>`;
    caja.innerHTML = h;
    caja.querySelectorAll("[data-pzhilo]").forEach((b) => (b.onclick = async () => {
      const d = b.nextElementSibling; if (!d.hidden) { d.hidden = true; b.textContent = t("Ver la conversación", "See the conversation"); return; }
      d.hidden = false; d.innerHTML = `<span class="pz-carga">${t("Cargando…", "Loading…")}</span>`; b.textContent = t("Ocultar la conversación", "Hide the conversation");
      try { const hl = await llamar({ accion: "hilo", id: Number(b.dataset.pzhilo) });
        d.innerHTML = (hl.mensajes || []).map((x) => `<div class="pz-bu ${x.dir === "entrante" ? "cli" : x.dir === "manual" ? "cta" : "bot"} ${x.i === Number(b.dataset.pzhilo) ? "esta" : ""}"><small>${x.dir === "entrante" ? t("Cliente", "Customer") : x.dir === "manual" ? esc(x.a || t("Tu cuenta", "Your account")) : t("Asistente", "Assistant")} · ${esc(fechaHora(x.t))}</small>${esc(x.x)}</div>`).join("") || `<p class="pz-pq-tx">${t("No encontramos más mensajes.", "No more messages found.")}</p>`; }
      catch (x) { d.innerHTML = `<p class="pz-pq-tx">${t("No se pudo traer la conversación.", "The conversation could not be loaded.")}</p>`; }
    }));
  }

  // ---------- Cómo se ve en cada red (mejora 5) ----------
  // Dónde se corta el texto (aprox., celular): Instagram ~125 caracteres en el feed; Facebook ~ 3 líneas (~180); TikTok ~ 1 línea (~80).
  const CORTE = { instagram: 125, facebook: 180, tiktok: 80, reel: 70, historia: 0 };
  function corte(txt, n) {
    const s = String(txt || "").replace(/\s+/g, " ").trim(); if (!n || s.length <= n) return { vis: s, resto: "", corta: false };
    let k = s.lastIndexOf(" ", n); if (k < n * 0.6) k = n; return { vis: s.slice(0, k).trim(), resto: s.slice(k).trim(), corta: true };
  }
  function redesDe(p) {
    const tp = tipoDe(p);
    if (tp === "historia") return [["ig_historia", "Instagram"], ["fb_historia", "Facebook"]];
    if (tp === "reel") return [["ig_reel", "Instagram"], ["tiktok", "TikTok"], ["fb_reel", "Facebook"]];
    return [["ig_feed", "Instagram"], ["tiktok_foto", "TikTok"], ["fb_feed", "Facebook"]];
  }
  function marcoRed(p, red, o) {
    const img = (p.slides || [])[0] || "", usuario = esc(o.usuario || "tu_marca"), txt = [p.texto || "", (p.hashtags || []).join(" ")].filter(Boolean).join(" ");
    const vertical = /historia|reel|tiktok/.test(red), n = red.startsWith("fb") ? CORTE.facebook : red.startsWith("ig_feed") ? CORTE.instagram : /historia/.test(red) ? 0 : red === "ig_reel" ? CORTE.reel : CORTE.tiktok;
    const c = corte(txt, n), mas = red.startsWith("fb") ? t("Ver más", "See more") : t("más", "more");
    const capTx = n ? `<p class="pz-r-cap"><b>${usuario}</b> <span class="pz-r-vis">${esc(c.vis)}</span>${c.corta ? `<span class="pz-r-resto" hidden> ${esc(c.resto)}</span>… <button type="button" class="pz-r-mas" data-pzmas>${mas}</button>` : ""}</p>` : "";
    const media = p.video_url && /reel|tiktok/.test(red) ? `<video src="${esc(p.video_url)}" poster="${esc(img)}" muted playsinline preload="metadata"></video>` : img ? `<img src="${esc(img)}" alt="" loading="lazy" decoding="async">` : "";
    // Zonas que tapa la interfaz (aprox.): arriba (perfil y barra), abajo (texto, música y botones) y a la derecha (botones).
    const zonas = vertical ? `<div class="pz-zonas" hidden><i class="z-arr" style="height:${/historia/.test(red) ? 13 : 9}%"><span>${t("Perfil y barra", "Profile and bar")}</span></i><i class="z-aba" style="height:${/historia/.test(red) ? 14 : red === "tiktok" ? 24 : 20}%"><span>${/historia/.test(red) ? t("Responder y reacciones", "Reply and reactions") : t("Texto, música y cuenta", "Caption, music and account")}</span></i>${/historia/.test(red) ? "" : `<i class="z-der" style="width:15%"><span>${t("Botones", "Buttons")}</span></i>`}</div>` : "";
    const cab = `<div class="pz-r-cab"><i></i><b>${usuario}</b><small>${red.startsWith("fb") ? t("Ahora", "Just now") : ""}</small></div>`;
    const pie = vertical ? "" : `<div class="pz-r-acc"><span>♡</span><span>○</span><span>➤</span></div>`;
    return `<div class="pz-r pz-r-${red} ${vertical ? "vert" : ""}" data-pzred="${red}">${vertical ? "" : cab}<div class="pz-r-media">${media}${vertical ? `<div class="pz-r-sobre">${cab}${n ? capTx : ""}</div>` : ""}${zonas}</div>${vertical ? "" : pie + capTx}</div>`;
  }
  function redHtml(p, o = {}) {
    const rs = redesDe(p), txt = String(p.texto || "").replace(/\s+/g, " ").trim(), primera = (txt.split(/(?<=[.!?¡¿])\s/)[0] || "").trim();
    const vert = /historia|reel/.test(tipoDe(p));
    const consejo = primera.length > 125 ? t("La primera frase es larga: en Instagram se corta antes. Pon lo importante al inicio.", "The first sentence is long: Instagram cuts it earlier. Put the key idea first.") : txt.length > 125 ? t("El inicio se lee completo antes del «más». Bien.", "The opening reads in full before “more”. Good.") : t("El texto se ve completo en todas.", "The text shows in full everywhere.");
    return `<section class="pz-redes" data-pzredes><h4>${ico("ojo")}${t("Cómo se ve en cada red", "How it looks on each network")}</h4>
      <div class="pz-seg" role="tablist">${rs.map(([k, n], i) => `<button type="button" role="tab" data-pzredtab="${k}" aria-selected="${i === 0}">${n}</button>`).join("")}${vert ? `<label class="pz-zon-l"><input type="checkbox" data-pzzonas> ${t("Lo que tapa la interfaz", "What the app covers")}</label>` : ""}</div>
      <div class="pz-r-caja">${rs.map(([k], i) => `<div data-pzredpanel="${k}" ${i ? "hidden" : ""}>${marcoRed(p, k, o)}</div>`).join("")}</div>
      <p class="pz-ayuda">${vert ? t("Mantén el texto y el producto fuera de las zonas marcadas: ahí van los botones de la app.", "Keep text and product out of the marked zones: the app's buttons go there.") + " " : ""}${esc(consejo)}</p></section>`;
  }
  function enlazarRed(root) {
    if (!root) return;
    root.querySelectorAll("[data-pzredes]").forEach((s) => {
      s.querySelectorAll("[data-pzredtab]").forEach((b) => (b.onclick = () => { s.querySelectorAll("[data-pzredtab]").forEach((x) => x.setAttribute("aria-selected", String(x === b))); s.querySelectorAll("[data-pzredpanel]").forEach((d) => (d.hidden = d.dataset.pzredpanel !== b.dataset.pzredtab)); }));
      const z = s.querySelector("[data-pzzonas]"); if (z) z.onchange = () => s.querySelectorAll(".pz-zonas").forEach((d) => (d.hidden = !z.checked));
      s.querySelectorAll("[data-pzmas]").forEach((b) => (b.onclick = () => { const r = b.parentElement.querySelector(".pz-r-resto"); if (r) r.hidden = false; b.previousSibling && b.previousSibling.nodeType === 3 && (b.previousSibling.textContent = ""); b.remove(); }));
    });
  }

  // ---------- La mejor hora (mejora 7) ----------
  // horas viene de panel-cliente (posts → horas): por día de la semana (0 = domingo) o la general.
  function horaSugerida(horas, dia) {
    if (!horas) return null;
    const d = new Date(dia + "T12:00:00Z").getUTCDay(), h = (horas.dias || {})[String(d)] || horas.general || null;
    if (!h) return null;
    const por = horas.base === "resultados" ? ((horas.dias || {})[String(d)] ? t(`Lo que funcionó tus ${new Date(dia + "T12:00:00Z").toLocaleDateString(loc(), { weekday: "long", timeZone: "UTC" })}`, `What worked on your ${new Date(dia + "T12:00:00Z").toLocaleDateString(loc(), { weekday: "long", timeZone: "UTC" })}s`) : t("Lo que mejor te funcionó", "What worked best for you")) : horas.base === "tu_semana" ? t("Tu hora de «Tu semana»", "Your “Your week” time") : t("Cuando más gente mira", "When most people are watching");
    return { hora: h, por };
  }
  const isoDe = (dia, hora) => new Date(`${dia}T${hora}:00-05:00`).toISOString();

  // ---------- Calendario (mejora 7; CAL1 · 11-dic-2026, pedido de Matías: «todo el mes actual» y «meses pasados o años») ----------
  // Abre en el mes entero; semana y día siguen a un toque y se recuerda la última vista (en este navegador). Flechas, «Hoy» y un
  // selector de mes y año. Los meses pasados muestran lo publicado con sus resultados; los siguientes, lo programado. En el celular
  // el mes es una cuadrícula con un punto por pieza: al tocar un día se abre su lista, y deslizar cambia de mes.
  const MOVIBLE = (p) => ["por_revisar", "ajuste", "aprobado"].includes(p.estado) && !!p.programar_en && !p.prueba;
  // «Se pasó su fecha»: sin aprobar y con la fecha pasada (o el estado «vencida», si el servidor lo trae). (12-dic) En una cuenta de
  // demostración nunca: ahí todo lo hecho se ve «Por aprobar» (assets/vencidas.js, Vencidas.enDemo).
  const VENCIDA = (p) => !window.Vencidas?.enDemo?.() && (["vencida", "vencido"].includes(p.estado) || p.vencida === true || (!!p.vencida && typeof p.vencida === "object") || (["por_revisar", "ajuste"].includes(p.estado) && !!p.programar_en && !p.prueba && Date.parse(p.programar_en) < Date.now()));
  const estadoCal = (p) => VENCIDA(p) ? ["ven", t("Se pasó su fecha", "Past its date")] : p.estado === "por_revisar" ? ["rev", t("Por aprobar", "To approve")] : p.estado === "ajuste" ? ["aj", t("En cambio", "Being changed")]
    : ["aprobado", "programado", "publicando"].includes(p.estado) ? ["ok", t("Aprobada", "Approved")] : p.estado === "publicado" ? ["pub", t("Publicada", "Published")] : ["descartado", "descartada"].includes(p.estado) ? ["des", t("Descartada", "Discarded")]
    : p.estado === "en_reserva" ? ["res", t("Reserva", "Backup")] : p.estado === "error" ? ["mal", t("Con un problema", "With a problem")] : ["", ""];
  const ORDEN_CAL = ["ven", "rev", "aj", "ok", "pub", "res", "mal", "des"];
  const cuentaCal = (k, n) => ({ ven: t(`${n} con la fecha pasada`, `${n} past ${n === 1 ? "its" : "their"} date`), rev: t(`${n} por aprobar`, `${n} to approve`), aj: t(`${n} en cambio`, `${n} being changed`), ok: t(n === 1 ? "1 aprobada" : `${n} aprobadas`, `${n} approved`),
    pub: t(n === 1 ? "1 publicada" : `${n} publicadas`, `${n} published`), res: t(n === 1 ? "1 reserva" : `${n} reservas`, n === 1 ? "1 backup" : `${n} backups`), mal: t(`${n} con un problema`, `${n} with a problem`), des: t(n === 1 ? "1 descartada" : `${n} descartadas`, `${n} discarded`) }[k] || "");
  // Lo publicado va en el día en que salió; lo demás, en el día para el que está programado.
  const fechaCal = (p) => (p.estado === "publicado" && p.publicado_en ? p.publicado_en : p.programar_en) || null;
  const hoyQ = () => diaQ(new Date().toISOString());
  const dUTC = (d) => new Date(d + "T12:00:00Z");
  const masDias = (d, n) => { const x = dUTC(d); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
  const masMeses = (d, n) => { const x = dUTC(d.slice(0, 7) + "-01"); x.setUTCMonth(x.getUTCMonth() + n); return x.toISOString().slice(0, 10); };
  const lunesDe = (d) => masDias(d, -((dUTC(d).getUTCDay() + 6) % 7));
  const compacto = () => { try { return window.matchMedia("(max-width:700px)").matches; } catch (x) { return false; } };
  // El color de la marca (B1): el mismo del círculo «Todas». Sin el tema por marca no hay color y la marca va con su nombre.
  const colorMarca = (m) => { try { const c = m && window.TemaMarca && TemaMarca.activo() && TemaMarca.colorDe ? TemaMarca.colorDe(m) : ""; return /^#[0-9a-f]{6}$/i.test(c || "") ? c : ""; } catch (x) { return ""; } };
  const variasMarcas = () => !!(window.Marcas && Marcas.varias());
  const VISTAS_CAL = ["mes", "semana", "dia"];
  const CAL = { vista: "mes", cursor: null, sel: null };
  try { const v = localStorage.getItem("cw-cal-vista"); if (VISTAS_CAL.includes(v)) CAL.vista = v; } catch (x) { /* sin almacenamiento: abre en el mes */ }
  let CALU = null;   // lo último que se pintó (para volver a pintarlo al moverse sin que la pantalla lo pida)

  function chipCal(p, modo) {   // modo: "mini" (celda del mes), "" (semana) o "fila" (día y lista del celular)
    const [cl, tx] = estadoCal(p), mov = MOVIBLE(p), col = colorMarca(p.marca), hora = horaQ(fechaCal(p)), r = p.estado === "publicado" ? p.resultados : null;
    const rot = [hora, p.titulo || "", p.marca || "", tx, r && r.alcance != null ? t(`alcance ${num(r.alcance)}`, `reach ${num(r.alcance)}`) : ""].filter(Boolean).join(" · ");
    const meta = modo === "mini" ? "" : `<small class="pz-cal-meta">${tx ? `<em class="pz-cal-et ${cl}">${esc(tx)}</em>` : ""}${variasMarcas() && p.marca ? `<em class="pz-cal-mk">${esc(p.marca)}</em>` : ""}${r && r.alcance != null ? `<em class="pz-cal-res">${ico("ojo")}${esc(num(r.alcance))}${r.interacciones != null ? ` ${ico("corazon")}${esc(num(r.interacciones))}` : ""}</em>` : p.estado === "publicado" && modo === "fila" ? `<em class="pz-cal-res">${t("Sin medir todavía", "Not measured yet")}</em>` : ""}</small>`;
    return `<div class="pz-cal-p ${modo} ${mov ? "" : "fija"} ${cl}" data-pzcal="${Number(p.id)}" ${mov ? 'draggable="true"' : ""} tabindex="0" role="button" title="${esc(rot)}" aria-label="${esc(rot)}"${col ? ` style="--mk:${col}"` : ""}>${(p.slides || [])[0] ? `<img src="${esc(p.slides[0])}" alt="" loading="lazy" decoding="async">` : `<span class="pz-cal-sin" aria-hidden="true"></span>`}<span class="pz-cal-tx"><b>${esc(hora)}</b>${esc(p.titulo || "")}</span>${meta}<i class="pz-cal-e ${cl}" aria-hidden="true"></i></div>`;
  }
  const puntoCal = (p) => { const col = colorMarca(p.marca); return `<i class="pz-cal-pt ${estadoCal(p)[0]}"${col ? ` style="--mk:${col}"` : ""}></i>`; };

  function calendarioHtml(posts, o = {}) {
    CALU = { posts, o, enl: CALU && CALU.enl };
    const hoy = hoyQ(); if (!CAL.cursor) CAL.cursor = hoy;
    const cur = CAL.cursor, V = CAL.vista, cmp = compacto(), mes = cur.slice(0, 7), ini = mes + "-01";
    const con = (posts || []).filter((p) => fechaCal(p));
    const porDia = new Map();
    for (const p of con) { const d = diaQ(fechaCal(p)); if (!porDia.has(d)) porDia.set(d, []); porDia.get(d).push(p); }
    for (const l of porDia.values()) l.sort((a, b) => fechaCal(a).localeCompare(fechaCal(b)));
    const de = (d) => porDia.get(d) || [];
    const anio = (d) => d.slice(0, 4), corta = (d) => dUTC(d).toLocaleDateString(loc(), { day: "numeric", month: "short", timeZone: "UTC" });
    let dias, titulo, paso;
    if (V === "mes") { const l = lunesDe(ini); dias = Array.from({ length: 42 }, (_, i) => masDias(l, i)); titulo = cap(dUTC(ini).toLocaleDateString(loc(), { month: "long", year: "numeric", timeZone: "UTC" })); paso = [t("Mes anterior", "Previous month"), t("Mes siguiente", "Next month")]; }
    else if (V === "semana") { const l = lunesDe(cur); dias = Array.from({ length: 7 }, (_, i) => masDias(l, i)); titulo = `${corta(dias[0])} – ${corta(dias[6])} ${anio(dias[6])}`; paso = [t("Semana anterior", "Previous week"), t("Semana siguiente", "Next week")]; }
    else { dias = [cur]; titulo = `${cap(fechaLarga(cur))} ${EN() ? "" : "de "}${anio(cur)}`; paso = [t("Día anterior", "Previous day"), t("Día siguiente", "Next day")]; }
    // El día elegido en el celular: el que se tocó; si no, hoy (si es de este mes) o el primer día del mes con piezas.
    const sel = cmp && V === "mes" ? (CAL.sel && CAL.sel.startsWith(mes) ? CAL.sel : hoy.startsWith(mes) ? hoy : dias.find((d) => d.startsWith(mes) && de(d).length) || ini) : null;
    // Lo de este periodo, en una línea: cuántas hay de cada estado y el alcance de lo publicado.
    const enPer = V === "mes" ? con.filter((p) => diaQ(fechaCal(p)).startsWith(mes)) : dias.flatMap(de);
    const cta = {}; for (const p of enPer) { const k = estadoCal(p)[0]; cta[k] = (cta[k] || 0) + 1; }
    const alc = enPer.reduce((s, p) => s + (p.estado === "publicado" && p.resultados && p.resultados.alcance > 0 ? Number(p.resultados.alcance) : 0), 0);
    const finPer = V === "mes" ? masDias(masMeses(ini, 1), -1) : dias[dias.length - 1], pasadoPer = finPer < hoy;
    const resumen = enPer.length ? `<b>${enPer.length === 1 ? t("1 pieza", "1 piece") : t(`${enPer.length} piezas`, `${enPer.length} pieces`)}</b> · ${ORDEN_CAL.filter((k) => cta[k]).map((k) => `<span class="pz-cal-r ${k}">${esc(cuentaCal(k, cta[k]))}</span>`).join(" · ")}${alc ? ` · ${ico("ojo")} ${t("Alcance de lo publicado", "Reach of what was published")}: <b>${esc(num(alc))}</b>` : ""}`
      : V === "mes" ? t("No hay piezas en este mes.", "No pieces this month.") : V === "semana" ? t("No hay piezas en esta semana.", "No pieces this week.") : t("No hay piezas este día.", "No pieces on this day.");
    const ayuda = pasadoPer ? `${ico("ojo")}<span>${t("Lo que salió en estas fechas, con sus resultados cuando ya se midieron.", "What went out on these dates, with its results once measured.")}</span>`
      : `${ico("mover")}<span>${t("Arrastra una pieza a otro día (o tócala y elige «Mover»). Te sugerimos la mejor hora según lo que funcionó.", "Drag a piece to another day (or tap it and choose “Move”). We suggest the best time based on what worked.")}${o.horas?.texto ? ` <b>${esc(o.horas.texto)}</b>` : ""}${o.horas?.aprendido ? ` ${esc(o.horas.aprendido)}` : ""}</span>`;
    // Selector de mes y año: desde el año de la pieza más vieja (o el año pasado) hasta el de la más lejana (o el que viene).
    const aH = Number(anio(hoy)), aC = Number(anio(cur)), as = con.map((p) => Number(anio(diaQ(fechaCal(p))))).filter((a) => a > 2000 && a < 2100);
    const a0 = Math.min(aH - 1, aC, ...as), a1 = Math.max(aH + 1, aC, ...as);
    const meses = Array.from({ length: 12 }, (_, i) => cap(new Date(Date.UTC(2024, i, 1, 12)).toLocaleDateString(loc(), { month: "long", timeZone: "UTC" })));
    const nav = `<div class="pz-cal-nav">
        <div class="pz-cal-mov"><button type="button" class="pz-cal-fl" data-pzcalir="-1" data-pzfoco="ant" aria-label="${esc(paso[0])}" title="${esc(paso[0])}">${ico("calizq")}</button><button type="button" class="pz-cal-hoy" data-pzcalhoy data-pzfoco="hoy">${t("Hoy", "Today")}</button><button type="button" class="pz-cal-fl" data-pzcalir="1" data-pzfoco="sig" aria-label="${esc(paso[1])}" title="${esc(paso[1])}">${ico("calder")}</button></div>
        <h3 class="pz-cal-tit" aria-live="polite">${esc(titulo)}</h3>
        <div class="pz-cal-salto"><select data-pzcalmes data-pzfoco="mes" aria-label="${t("Mes", "Month")}">${meses.map((m, i) => `<option value="${String(i + 1).padStart(2, "0")}" ${Number(mes.slice(5)) === i + 1 ? "selected" : ""}>${esc(m)}</option>`).join("")}</select><select data-pzcalanio data-pzfoco="anio" aria-label="${t("Año", "Year")}">${Array.from({ length: a1 - a0 + 1 }, (_, i) => a0 + i).map((a) => `<option value="${a}" ${a === aC ? "selected" : ""}>${a}</option>`).join("")}</select></div>
        <div class="pz-seg pz-cal-vistas" role="group" aria-label="${t("Ver por", "View by")}">${[["mes", t("Mes", "Month")], ["semana", t("Semana", "Week")], ["dia", t("Día", "Day")]].map(([k, n]) => `<button type="button" data-pzcalvista="${k}" data-pzfoco="v${k}" aria-pressed="${V === k}">${n}</button>`).join("")}</div>
      </div>`;
    const sugerida = (d) => { const h = d >= hoy ? horaSugerida(o.horas, d) : null; return h ? `<span title="${esc(h.por)}">${ico("reloj")}${esc(h.hora)}</span>` : ""; };
    const celda = (d) => {
      const its = de(d), n = its.length, fuera = V === "mes" && !d.startsWith(mes), num1 = Number(d.slice(8));
      const rot = `${cap(fechaLarga(d))}${n ? ` · ${n === 1 ? t("1 pieza", "1 piece") : t(`${n} piezas`, `${n} pieces`)}` : ""}`;
      const cls = `pz-cal-d ${d === hoy ? "hoy" : ""} ${d < hoy ? "pasado" : ""} ${fuera ? "fuera" : ""} ${d === sel ? "sel" : ""}`.replace(/\s+/g, " ").trim();
      const nTx = fuera && num1 === 1 ? corta(d) : String(num1);
      if (V === "mes" && cmp) return `<div class="${cls}" data-pzdia="${d}" role="listitem"><button type="button" class="pz-cal-n" data-pzcaldia="${d}" data-pzfoco="d${d}" aria-label="${esc(rot)}" aria-pressed="${d === sel}"><b>${esc(nTx)}</b><span class="pz-cal-pts">${its.slice(0, 4).map(puntoCal).join("")}${n > 4 ? "<em>+</em>" : ""}</span></button></div>`;
      const cab = V === "mes" ? `<button type="button" class="pz-cal-n" data-pzcaldia="${d}" data-pzfoco="d${d}" aria-label="${esc(t("Ver el día", "Open the day"))}: ${esc(fechaLarga(d))}"><b>${esc(nTx)}</b></button>` : `<b>${esc(cap(V === "dia" ? fechaLarga(d) : fechaCorta(d)))}</b>`;
      const tope = V !== "mes" ? n : n <= 3 ? n : 2;
      return `<div class="${cls}" data-pzdia="${d}" role="listitem" aria-label="${esc(rot)}"><div class="pz-cal-c">${cab}${V !== "mes" || n ? sugerida(d) : ""}</div>${its.slice(0, tope).map((p) => chipCal(p, V === "mes" ? "mini" : V === "dia" ? "fila" : "")).join("")}${n > tope ? `<button type="button" class="pz-cal-mas" data-pzcaldia="${d}" data-pzfoco="m${d}">${t(`+${n - tope} más`, `+${n - tope} more`)}</button>` : ""}${V === "dia" && !n ? `<p class="pz-ayuda">${t("Nada este día.", "Nothing on this day.")}</p>` : ""}</div>`;
    };
    const semana = V === "mes" ? `<div class="pz-cal-sem" aria-hidden="true">${Array.from({ length: 7 }, (_, i) => `<span>${esc(cap(new Date(Date.UTC(2024, 0, 1 + i, 12)).toLocaleDateString(loc(), { weekday: "short", timeZone: "UTC" }).replace(".", "")))}</span>`).join("")}</div>` : "";
    const lista = sel ? `<div class="pz-cal-lista" data-pzcallista="${sel}"><div class="pz-cal-c"><b>${esc(cap(fechaLarga(sel)))}</b>${sugerida(sel)}</div>${de(sel).map((p) => chipCal(p, "fila")).join("") || `<p class="pz-ayuda">${t("Nada este día.", "Nothing on this day.")}</p>`}</div>` : "";
    // Qué significa cada color: los estados que hay a la vista y, con el color por marca, las marcas.
    const marcasVis = [...new Set(enPer.map((p) => p.marca).filter((m) => colorMarca(m)))];
    const NOMBRE = { ven: t("Se pasó su fecha", "Past its date"), rev: t("Por aprobar", "To approve"), aj: t("En cambio", "Being changed"), ok: t("Aprobada", "Approved"), pub: t("Publicada", "Published"), res: t("Reserva", "Backup"), mal: t("Con un problema", "With a problem"), des: t("Descartada", "Discarded") };
    const leyenda = enPer.length ? `<div class="pz-cal-ley">${ORDEN_CAL.filter((k) => cta[k]).map((k) => `<span><i class="pz-cal-pt ${k}"></i>${esc(NOMBRE[k])}</span>`).join("")}${marcasVis.map((m) => `<span><i class="pz-cal-mkc" style="--mk:${colorMarca(m)}"></i>${esc(m)}</span>`).join("")}</div>` : "";
    return `<div class="pz-calx ${cmp ? "cmp" : ""}" data-pzcalx data-vista="${V}">${nav}
      <p class="pz-cal-resumen">${resumen}</p>
      ${cmp ? "" : `<div class="pz-cal-ayuda">${ayuda}</div>`}
      ${semana}<div class="pz-cal pz-cal-${V}" role="list">${dias.map(celda).join("")}</div>
      ${lista}${leyenda}${cmp ? `<div class="pz-cal-ayuda abajo">${ayuda}</div>` : ""}</div>`;
  }
  function repintarCal() {
    const e = CALU && CALU.enl; if (!e || !e.root.isConnected) return;
    const c = e.root.querySelector("[data-pzcalx]"); if (!c) return;
    const foco = c.contains(document.activeElement) ? document.activeElement.closest("[data-pzfoco]")?.dataset.pzfoco : null;
    c.outerHTML = calendarioHtml(CALU.posts, CALU.o); enlazarCalendario(e.root, e.o);
    if (foco) e.root.querySelector(`[data-pzfoco="${foco}"]`)?.focus({ preventScroll: true });
  }
  // Al pasar de computadora a celular (o girar el teléfono) el mes cambia de forma: se vuelve a pintar.
  try { window.matchMedia("(max-width:700px)").addEventListener("change", repintarCal); } catch (x) { /* navegador sin matchMedia */ }
  // mover(p, iso) lo pone cada pantalla (reprogramar en panel-cliente). Al soltar se elige la hora: la de la pieza o la sugerida.
  function enlazarCalendario(root, o) {
    if (!root) return;
    const caja = root.querySelector("[data-pzcalx]"); if (!caja) return;
    if (CALU) CALU.enl = { root, o };
    const de = (id) => (o.posts || []).find((x) => x.id === Number(id)) || ((CALU && CALU.posts) || []).find((x) => x.id === Number(id));
    // ----- moverse en el tiempo -----
    const ir = (n) => { CAL.cursor = CAL.vista === "mes" ? masMeses(CAL.cursor, n) : masDias(CAL.cursor, CAL.vista === "semana" ? 7 * n : n); CAL.sel = null; repintarCal(); };
    caja.querySelectorAll("[data-pzcalir]").forEach((b) => (b.onclick = () => ir(Number(b.dataset.pzcalir))));
    caja.querySelectorAll("[data-pzcalhoy]").forEach((b) => (b.onclick = () => { CAL.cursor = hoyQ(); CAL.sel = null; repintarCal(); }));
    const sm = caja.querySelector("[data-pzcalmes]"), sa = caja.querySelector("[data-pzcalanio]");
    const saltar = () => { CAL.cursor = `${sa.value}-${sm.value}-01`; CAL.sel = null; if (CAL.cursor.slice(0, 7) === hoyQ().slice(0, 7)) CAL.cursor = hoyQ(); repintarCal(); };
    if (sm && sa) { sm.onchange = saltar; sa.onchange = saltar; }
    caja.querySelectorAll("[data-pzcalvista]").forEach((b) => (b.onclick = () => { const v = b.dataset.pzcalvista; if (!VISTAS_CAL.includes(v) || v === CAL.vista) return;
      // Del mes a la semana o al día: al día elegido; si no hay, a hoy (si es de este mes) o al día 1.
      if (CAL.vista === "mes") { const h = hoyQ(), m = CAL.cursor.slice(0, 7); CAL.cursor = CAL.sel && CAL.sel.startsWith(m) ? CAL.sel : h.startsWith(m) ? h : m + "-01"; }
      CAL.vista = v; try { localStorage.setItem("cw-cal-vista", v); } catch (x) { /* sin almacenamiento */ } repintarCal(); }));
    // Tocar un día: en el celular abre su lista debajo; en la computadora abre ese día (no cambia la vista recordada).
    caja.querySelectorAll("[data-pzcaldia]").forEach((b) => (b.onclick = () => { const d = b.dataset.pzcaldia;
      if (CAL.vista === "mes" && compacto()) { CAL.sel = d; if (!d.startsWith(CAL.cursor.slice(0, 7))) CAL.cursor = d; } else { CAL.vista = "dia"; CAL.cursor = d; }
      repintarCal(); }));
    // Deslizar hacia los lados cambia de mes (o de semana o de día).
    const zona = caja.querySelector(".pz-cal"); let tx = null, ty = 0;
    if (zona) {
      zona.addEventListener("touchstart", (e) => { const p = e.touches[0]; tx = p ? p.clientX : null; ty = p ? p.clientY : 0; }, { passive: true });
      zona.addEventListener("touchend", (e) => { if (tx == null) return; const p = e.changedTouches[0], dx = p.clientX - tx, dy = p.clientY - ty; tx = null; if (Math.abs(dx) > 50 && Math.abs(dx) > 1.5 * Math.abs(dy)) ir(dx < 0 ? 1 : -1); }, { passive: true });
    }
    // ----- mover una pieza -----
    let arrastra = null;
    const soltar = async (p, dia) => {
      if (!p || !dia) return;
      if (dia < diaQ(new Date().toISOString())) return o.aviso?.(t("Ese día ya pasó: elige uno desde hoy.", "That day has passed: pick one from today."));
      const suya = horaQ(p.programar_en), h = horaSugerida(o.horas, dia);
      const bot = [{ valor: suya, texto: t(`A las ${suya} (su hora)`, `At ${suya} (its time)`), pri: !h || h.hora === suya }];
      if (h && h.hora !== suya) bot.push({ valor: h.hora, texto: t(`A las ${h.hora} (sugerida)`, `At ${h.hora} (suggested)`), pri: true });
      const v = await preguntar({ titulo: t(`¿Moverla al ${fechaLarga(dia)}?`, `Move it to ${fechaLarga(dia)}?`), cuerpo: `<p><b>${esc(p.titulo || "")}</b></p>${h ? `<p class="pz-ayuda">${ico("reloj")} ${t("Hora sugerida", "Suggested time")}: <b>${esc(h.hora)}</b> · ${esc(h.por)}</p>` : ""}${p.estado === "aprobado" ? `<p class="pz-ayuda">${t("Sigue aprobada: solo cambia el día y la hora.", "It stays approved: only the date and time change.")}</p>` : ""}`, botones: [{ valor: "cancelar", texto: t("Cancelar", "Cancel") }, ...bot] });
      if (!v) return;
      const iso = isoDe(dia, v);
      if (Date.parse(iso) < Date.now() + 20 * 60000) return o.aviso?.(t("Elige una hora al menos 20 minutos desde ahora.", "Pick a time at least 20 minutes from now."));
      o.mover(p, iso);
    };
    caja.querySelectorAll("[data-pzcal]").forEach((el) => {
      const fija = el.classList.contains("fija");
      if (!fija) {
        el.ondragstart = (e) => { arrastra = Number(el.dataset.pzcal); el.classList.add("arrastrando"); try { e.dataTransfer.setData("text/plain", String(arrastra)); e.dataTransfer.effectAllowed = "move"; } catch (x) { /* sin dataTransfer */ } };
        el.ondragend = () => { el.classList.remove("arrastrando"); caja.querySelectorAll(".pz-cal-d.sobre").forEach((d) => d.classList.remove("sobre")); };
      }
      // Sin arrastrar (celular o teclado): tocarla abre «Mover» con los días. Lo que ya no se mueve (publicada…) se abre grande.
      const elegir = async () => { const p = de(el.dataset.pzcal); if (!p) return;
        if (fija) return o.abrir?.(p);
        const hoy = hoyQ(), ds = [...new Set([...caja.querySelectorAll("[data-pzdia]")].map((d) => d.dataset.pzdia))].filter((d) => d >= hoy && d !== diaQ(p.programar_en)).sort();
        const v = await preguntar({ titulo: t("Mover a otro día", "Move to another day"), cuerpo: `<p><b>${esc(p.titulo || "")}</b> · ${esc(cap(fechaCorta(diaQ(p.programar_en))))} ${esc(horaQ(p.programar_en))}</p>`, botones: [{ valor: "cancelar", texto: t("Cancelar", "Cancel") }, ...(o.abrir ? [{ valor: "abrir", texto: t("Abrir grande", "Open large") }] : []), ...ds.slice(0, 13).map((d) => ({ valor: "d:" + d, texto: cap(fechaCorta(d)) }))] });
        if (v === "abrir") return o.abrir(p);
        if (v && v.startsWith("d:")) soltar(p, v.slice(2)); };
      el.onclick = elegir; el.onkeydown = (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); elegir(); } };
    });
    caja.querySelectorAll("[data-pzdia]").forEach((d) => {
      d.ondragover = (e) => { if (arrastra == null || d.classList.contains("pasado")) return; e.preventDefault(); d.classList.add("sobre"); };
      d.ondragleave = () => d.classList.remove("sobre");
      d.ondrop = (e) => { e.preventDefault(); d.classList.remove("sobre"); const id = arrastra; arrastra = null; const p = de(id); if (p && diaQ(p.programar_en) !== d.dataset.pzdia) soltar(p, d.dataset.pzdia); };
    });
  }

  // ---------- Reels con alcance (punto 17) ----------
  function reelsHtml(r, o = {}) {
    if (!r || !r.mercado || (!(r.reels || []).length && !(r.ideas || []).length)) return "";
    return `<section class="pz-reels"><header><h3>${ico("mercado")}${t("Reels con alcance", "Reels with reach")}</h3><p>${t("Temas que hoy llegan lejos en tu mercado, más allá de lo que dicen tus clientes. Sale de tu investigación de mercado (Instagram oficial): no gasta créditos.", "Topics reaching far in your market today, beyond what your customers say. From your market research (official Instagram): uses no credits.")}</p></header>
      <div class="pz-reels-l">${(r.reels || []).map((x) => `<article class="pz-reel">${x.portada ? `<img src="${esc(x.portada)}" alt="" loading="lazy" referrerpolicy="no-referrer" decoding="async">` : `<span class="pz-reel-sin">${ico("play")}</span>`}<div>
        <b>${esc(x.tema ? cap(x.tema) : x.cuenta ? "@" + x.cuenta : t("Reel de tu mercado", "Reel in your market"))}</b>
        <span class="pz-reel-n"><b>${num(x.vistas)}</b> ${t("vistas", "views")}${x.alcance ? ` · ${String(x.alcance).replace(".", EN() ? "." : ",")}× ${t("sus seguidores", "its followers")}` : ""}${x.cuenta && x.tema ? ` · @${esc(x.cuenta)}` : ""}</span>
        ${x.gancho ? `<p>${t("Gancho", "Hook")}: ${esc(x.gancho)}</p>` : x.por_que ? `<p>${esc(x.por_que)}</p>` : ""}
        <div class="pz-reel-b">${o.hacer ? `<button type="button" class="pz-btn" data-pzreel="${Number(x.id)}">${t("Hacer uno así", "Make one like this")}</button>` : ""}${/^https:\/\/(www\.)?instagram\.com\//.test(x.enlace || "") ? `<a class="pz-lnk" href="${esc(x.enlace)}" target="_blank" rel="noopener noreferrer">${t("Verlo", "See it")}</a>` : ""}</div></div></article>`).join("")}
      ${(r.ideas || []).map((x) => `<article class="pz-reel idea"><span class="pz-reel-sin">${ico("chispa")}</span><div><b>${esc(x.titulo)}</b><span class="pz-reel-n">${t("Idea del día · de tu propia cuenta", "Idea of the day · from your own account")}</span>${x.gancho ? `<p>${t("Gancho", "Hook")}: ${esc(x.gancho)}</p>` : ""}<div class="pz-reel-b">${o.hacer ? `<button type="button" class="pz-btn" data-pzidea="${Number(x.id)}">${t("Hacer este reel", "Make this reel")}</button>` : ""}</div></div></article>`).join("")}</div></section>`;
  }
  // El pedido que se deja escrito en «Crear un post» (el reel se hace con tu video; recrearlo como video con IA va aparte).
  function pedidoReel(r, x, idea) {
    // (8-dic · N15) Es el pedido para crear una pieza (con su título y su gancho): nunca pasa al usted. El texto de las piezas tampoco.
    const t = (es, en) => (EN() ? en : es);
    if (idea) return t(`Un reel: «${x.titulo}».${x.gancho ? ` Gancho: ${x.gancho}.` : ""} Con mi video.`, `A reel: “${x.titulo}”.${x.gancho ? ` Hook: ${x.gancho}.` : ""} With my video.`);
    return t(`Un reel sobre ${x.tema || "este tema"}, que hoy llega lejos en mi mercado (${num(x.vistas)} vistas).${x.gancho ? ` Gancho: ${x.gancho}.` : ""} Con mi video, con mi producto y mi tono.`, `A reel about ${x.tema || "this topic"}, which is reaching far in my market today (${num(x.vistas)} views).${x.gancho ? ` Hook: ${x.gancho}.` : ""} With my video, my product and my tone.`);
  }

  // ---------- Un aviso con botones (sin ventanas del navegador) ----------
  function preguntar({ titulo, cuerpo, botones }) {
    if (typeof window.preguntar === "function" && window.preguntar !== preguntar) return window.preguntar({ titulo, cuerpo, botones });
    return new Promise((ok) => {
      let d = document.getElementById("pzDialogo");
      if (!d) { d = document.createElement("dialog"); d.id = "pzDialogo"; d.className = "pz-dialogo"; document.body.appendChild(d); }
      d.innerHTML = `<form method="dialog"><h3>${esc(titulo)}</h3><div class="pz-d-c">${cuerpo || ""}</div><div class="pz-d-b">${botones.map((b) => `<button class="pz-btn ${b.pri ? "pri" : ""}" value="${esc(b.valor)}">${esc(b.texto)}</button>`).join("")}</div></form>`;
      const fin = () => { d.removeEventListener("close", fin); ok(d.returnValue && d.returnValue !== "cancelar" ? d.returnValue : null); };
      d.returnValue = ""; d.addEventListener("close", fin); d.onclick = (e) => { if (e.target === d) d.close("cancelar"); }; d.showModal();
    });
  }
  // Pedir un texto (reemplaza a prompt()).
  function pedirTexto({ titulo, ayuda = "", valor = "", largo = false, max = 2000, boton }) {
    return new Promise((ok) => {
      let d = document.getElementById("pzTexto");
      if (!d) { d = document.createElement("dialog"); d.id = "pzTexto"; d.className = "pz-dialogo"; document.body.appendChild(d); }
      d.innerHTML = `<form method="dialog"><h3>${esc(titulo)}</h3>${ayuda ? `<p class="pz-ayuda">${esc(ayuda)}</p>` : ""}${largo ? `<textarea name="v" rows="8" maxlength="${max}">${esc(valor)}</textarea>` : `<input name="v" maxlength="${max}" value="${esc(valor)}" autocomplete="name">`}<div class="pz-d-b"><button class="pz-btn" value="cancelar" formnovalidate>${t("Cancelar", "Cancel")}</button><button class="pz-btn pri" value="ok">${esc(boton || t("Listo", "Done"))}</button></div></form>`;
      const campo = d.querySelector("[name=v]");
      const fin = () => { d.removeEventListener("close", fin); ok(d.returnValue === "ok" ? campo.value.trim() : null); };
      d.returnValue = ""; d.addEventListener("close", fin); d.showModal(); campo.focus();
      const m = /\[confirmar[^\]]*\]/i.exec(campo.value); if (m && campo.setSelectionRange) campo.setSelectionRange(m.index, m.index + m[0].length);
    });
  }

  return { esc, detalleHtml, origen, etiqueta, etiquetaUso, filtroHtml, filtrar, agrupar, tipoDe, ordenHtml, vistaHtml, tarjeta, tableroHtml, porQueHtml, cargarPorQue, redHtml, enlazarRed, horaSugerida, isoDe, calendarioHtml, enlazarCalendario, reelsHtml, pedidoReel, preguntar, pedirTexto, ico, diaQ, horaQ, MOVIBLE, VENCIDA, estadoCal };
})();
window.Piezas = Piezas;

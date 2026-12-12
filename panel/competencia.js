/* «Competencia» de Studio. E5b (10-dic-2026) la construyó; E5c (10-dic-2026) la rediseñó por pedido de Matías del 9-dic (20:17):
   «Demasiado texto. Quisiera, como en el Mercado, ver la imagen del reel o la foto y poder verlo desde Digital Whisper».
   Arriba, de un vistazo y sin párrafos:
   · su marca frente a la competencia local (respuesta por cada 1.000 seguidores y publicaciones por semana) con una sola frase;
   · lo que les funcionó este mes: las portadas de sus mejores publicaciones, tal como las guarda Mercado (Business Discovery, la
     dirección pública de Instagram mientras está vigente, nunca la imagen). Al tocar una se abre el visor de Digital Whisper con el
     visor oficial de Instagram (imagen, video si es reel, y el pie), los números y las acciones;
   · sus anuncios: los que llevan más tiempo y los nuevos, con «Ver el anuncio» (Biblioteca de Meta). Las capturas no se guardan.
     La presión publicitaria va pequeña y siempre con «estimación».
   Con un toque: «Hacer una así con mi marca» (el Recrear de Mercado: dice cuántos créditos usa y pide confirmar), «Pedir un post así»
   (abre «Crear un post» con la referencia escrita), y sobre las propuestas que pasaron la coherencia: «Aprobar» (Creative Whisper la
   prepara; no cobra) o «No me interesa». Abajo y plegado: el detalle por competidor, el reporte y la nota de transparencia.
   Solo existe en la cuenta que tiene la pestaña encendida. La marca se elige con el filtro de Studio. Textos de usted si la cuenta lo
   pide. Usa los ayudantes de app.js (panel, mercadoApi, api, marco, t, esc, toast, ocupado, puede, quien, EN).
   C3 (10-dic): a la derecha, «Sus competidores» (competidores.js: agregar, pausar, quitar); el detalle por competidor, compacto
   (una línea de 5 segundos, sus posts en grande con el visor, sus anuncios y lo de fondo detrás de ⓘ).
   C4 (11-dic), pedido de Matías (21:33): «que salgan primero los ads de la competencia y después la demás info». Arriba van sus
   anuncios (cada uno con el competidor, su marca, la fecha, «Hacer un ad así» y «Ver el anuncio»), enseguida lo que les funcionó
   (las imágenes con «Hacer una así») y después lo demás: la presión, su marca frente a la competencia, las propuestas y, plegado,
   el detalle por competidor, donde cada competidor también empieza por sus anuncios. Los textos se escriben de tú y assets/usted.js
   los pasa a usted si la cuenta lo pide. */
"use strict";
const Competencia = (() => {
  let C = null, repMes = null;
  const UD = () => C?.trato === "usted";
  const tt = (tu, ud, en) => t(UD() ? ud : tu, en);
  const loc = () => (EN() ? "en-US" : "es-EC");
  const nf = (n, d = 0) => (n == null ? "—" : Number(n).toLocaleString(loc(), { minimumFractionDigits: d, maximumFractionDigits: d }));
  const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
  const dia = (s) => { if (!s) return "—"; const [, m, d] = String(s).slice(0, 10).split("-").map(Number); return `${d} ${MESES[m - 1].slice(0, 3)}`; };
  const mesTx = (s) => { const [y, m] = String(s).split("-").map(Number); return `${MESES[m - 1]} de ${y}`; };
  const Mayus = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);
  const seg = (n) => (n == null ? "—" : n >= 1e6 ? `${nf(n / 1e6, 1)} M` : n >= 1e3 ? `${nf(n / 1e3, 1)} mil` : nf(n));
  const FMT = { carrusel: "Carrusel", reel: "Reel", foto: "Foto", imagen: "Imagen", video: "Video", texto: "Texto", otro: "Otro", historia: "Historia" };
  const LUG = { facebook: "Facebook", instagram: "Instagram", messenger: "Messenger", audience_network: "Audience Network", threads: "Threads", google_busqueda: "Búsqueda de Google", youtube: "YouTube", google_display: "Display de Google", google_maps: "Google Maps", google_shopping: "Google Shopping" };
  const EJ = () => `<span class="ad-ej">${t("ejemplo", "sample")}</span>`;
  const ico = (k) => Piezas.ico(k);
  const marcaAct = () => (typeof Marcas !== "undefined" && Marcas.varias() ? Marcas.valor() : "");
  const lista = () => (typeof Marcas !== "undefined" && Marcas.varias() ? Marcas.lista() : C?.marcas || []);

  async function sondear() { try { C = await panel({ accion: "competencia_ver" }); } catch (x) { C = { activo: false, error: CWError.texto(x) }; } return { activo: !!C?.activo }; }
  async function cargar() { try { C = await panel({ accion: "competencia_ver" }); } catch (x) { C = { activo: true, error: CWError.texto(x) }; } }

  // ---------- (C3 · 10-dic) El detalle por competidor, de un vistazo ----------
  // Pedido de Matías (9-dic, 23:54): «demasiado texto y espacios en blanco muy grandes». Arriba, en una línea, lo que importa en 5
  // segundos (anuncios activos, presión como estimación, su mejor post y lo que le funciona); debajo sus posts en grande (con el visor)
  // y sus anuncios; las acciones a un toque. Métodos, notas y el desglose del índice, detrás de ⓘ. Un bloque sin datos no se muestra.
  const vale = (x) => x && !/^ninguna$/i.test(String(x).trim());
  const enlaceAdOk = (u) => (/^https:\/\/(www\.facebook\.com\/ads\/library\/|adstransparency\.google\.com\/)/.test(String(u || "")) ? String(u) : null);
  // (C4 · 11-dic) Una sola tarjeta de anuncio, arriba y en el detalle. Arriba lleva el competidor (su foto de perfil o su inicial) y,
  // en «Todas» con varias marcas, la marca con la que compite; en el detalle no repite el nombre. Abajo, «Hacer un ad así» (la hoja
  // del detalle y, en Empresas, «Agendar una producción») y «Ver el anuncio» (la Biblioteca de Meta o el Centro de Google).
  // La imagen del anuncio no existe aquí: de la competencia no se guardan imágenes ni videos (ver la nota de transparencia).
  let ADS = [];   // los anuncios que están en pantalla (para «Hacer un ad así»)
  function tarjetaAd(a, conNombre = true) {
    const i = ADS.push(a) - 1;
    const g = conNombre && typeof Competidores !== "undefined" ? Competidores.enLista(a.comp_id) : null;
    const av = conNombre && typeof Competidores !== "undefined" ? Competidores.avatar(g || { nombre: a.quien }, "mini") : "";
    const mk = conNombre && C.marcas?.length > 1 && a.marca && !marcaAct() ? `<em class="mk-tg">${esc(a.marca)}</em>` : "";
    return `<article class="cx-ad2" data-cx-ad="${i}"><div class="cx-ad2-c">${conNombre ? `<span class="cx-ad2-q">${av}<span class="cx-ad2-nm"><b>${esc(a.quien || "")}</b>${mk}</span></span>` : ""}<span class="cx-ad2-n ${a.dias >= 30 ? "largo" : ""}">${a.dias} ${t("días", "days")}</span></div>
      <span class="cx-ad2-d">${ico("reloj")} ${t(`Activo desde el ${dia(a.activo_desde)}`, `Running since ${dia(a.activo_desde)}`)}</span>
      <h4>${esc(a.titular)}</h4><p>${esc(a.mensaje)}</p>
      <dl>${vale(a.oferta) ? `<div><dt>${t("Oferta", "Offer")}</dt><dd>${esc(a.oferta)}</dd></div>` : ""}${vale(a.llamado) ? `<div><dt>${t("Llamado", "Call to action")}</dt><dd>${esc(a.llamado)}</dd></div>` : ""}</dl>
      <div class="cx-ad2-b">${puede() && !a.ejemplo ? `<button type="button" class="btn chico cx-ad2-h" data-cx-adasi="${i}">${ico("chispa")} ${t("Hacer un ad así", "Make an ad like it")}</button>` : ""}${enlaceAdOk(a.enlace) ? `<a class="btn chico fantasma" href="${esc(enlaceAdOk(a.enlace))}" target="_blank" rel="noopener noreferrer">${t("Ver el anuncio", "View the ad")} ${ico("abrir")}</a>` : ""}</div></article>`;
  }
  const ICO_I = `<svg class="pz-i" viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 2a8 8 0 1 1 0 16 8 8 0 0 1 0-16zm-1 6h2v7h-2zm0-3h2v2h-2z"/></svg>`;
  // Sus posts en grande: se suman a GAL para usar el mismo visor y «Hacer una así».
  function postsDe(o, quien, marca, n = 4) {
    const gs = (o?.galeria || []).slice(0, n); if (!gs.length) return "";
    return `<div class="cxd-posts">${gs.map((g) => { const i = GAL.push({ ...g, quien, usuario: o.usuario, marca, seguidores: o.seguidores }) - 1;
      return `<div class="cxd-g"><button type="button" class="cx-g-img ${portadaOk(g.portada) ? "" : "sin"}" data-cx-ver="${i}" aria-label="${t(`Ver la publicación de ${esc(quien)}`, `View ${esc(quien)}'s post`)}">${portadaOk(g.portada) ? `<img src="${esc(g.portada)}" alt="" loading="lazy" referrerpolicy="no-referrer" decoding="async">` : `<span class="cx-g-sin">${fmtIco(g)}<span>${t("Ver la publicación", "View the post")}</span></span>`}
        <span class="cx-g-f">${fmtIco(g)}${esc(fmtTx(g))}</span><span class="cx-g-r"><b>${nf(g.i1000, 1)}</b> ${t("por 1.000", "per 1,000")}</span></button>
        ${puede() ? `<button type="button" class="btn chico cx-g-h" data-cx-asi="${i}">${ico("chispa")} ${t("Hacer una así", "Make one like it")}</button>` : ""}</div>`; }).join("")}</div>`;
  }
  // La línea de 5 segundos. Solo lo que hay.
  function linea5(c, o) {
    const xs = [], g0 = (o?.galeria || [])[0];
    if (c?.revisado) xs.push(c.revisado.sin_anuncios || !(c.total_activos ?? c.activos) ? `<li class="cxd-0">${t("Sin anuncios activos", "No active ads")}</li>`
      : `<li><b>${c.total_aprox ? "~" : ""}${nf(c.total_activos ?? c.activos)}</b> ${t("anuncios activos", "active ads")}</li>`);
    if (c?.indice && c.indice.valor > 0) xs.push(`<li class="cxd-pr ${esc(c.indice.nivel)}"><b>${c.indice.valor}</b> ${t("presión", "pressure")} · ${esc(c.indice.nivel)} <span class="cx-est">${t("estimación", "estimate")}</span></li>`);
    if (g0) xs.push(`<li><b>${nf(g0.i1000, 1)}</b> ${t("su mejor post", "best post")} · ${esc((FMT[g0.formato] || g0.formato || "").toLowerCase())}</li>`);
    if (o?.mejor_formato) xs.push(`<li>${t("Le funciona", "Works for them")}: <b class="cxd-t">${esc((FMT[o.mejor_formato.formato] || "").toLowerCase())}</b></li>`);
    return xs.length ? `<ul class="cxd-k">${xs.join("")}</ul>` : "";
  }
  // Lo de fondo, detrás de ⓘ: el desglose del índice, de dónde sale cada número, la cuenta global y las notas.
  function info(c, o) {
    const I = c?.indice, ps = [];
    if (o?.publicaciones) ps.push(t(`Instagram: ${o.publicaciones} publicaciones del ${dia(o.desde)} al ${dia(o.hasta)}, ${nf(o.por_semana, 1)} por semana, ${nf(o.i1000, 2)} de respuesta por cada 1.000 seguidores. Medido el ${dia(o.medido)}.`, `Instagram: ${o.publicaciones} posts ${dia(o.desde)}–${dia(o.hasta)}, ${nf(o.por_semana, 1)} a week, ${nf(o.i1000, 2)} per 1,000 followers. Measured ${dia(o.medido)}.`));
    const g = c?.organico_global; if (g?.publicaciones) ps.push(t(`Cuenta global @${esc(g.usuario)}: ${nf(g.por_semana, 1)} por semana · ${nf(g.i1000, 2)} por cada 1.000 · ${seg(g.seguidores)} seguidores.`, `Global account @${esc(g.usuario)}: ${nf(g.por_semana, 1)} a week · ${nf(g.i1000, 2)} per 1,000 · ${seg(g.seguidores)} followers.`));
    if (c?.revisado) ps.push(t(`Anuncios revisados el ${dia(c.revisado.cuando)} en la Biblioteca de Meta y el Centro de Transparencia de Google${c.total_activos != null && c.activos ? `: ${c.activos} en detalle` : ""}.`, `Ads reviewed ${dia(c.revisado.cuando)} in the Meta Ad Library and Google Transparency Center.`));
    if (I && I.valor > 0 && I.partes) { const P = I.partes;
      ps.push(t(`Presión ${I.valor} = cantidad ${nf(P.cantidad.puntos, 1)} de 40 (${P.cantidad.n} activos) + constancia ${nf(P.constancia.puntos, 1)} de 35 (mediana de ${P.constancia.mediana} días)${P.despliegue.puntos == null ? " · despliegue sin dato de lugares: se lleva a 100" : ` + despliegue ${nf(P.despliegue.puntos, 1)} de 25`}.`, `Pressure ${I.valor} = amount ${nf(P.cantidad.puntos, 1)}/40 + persistence ${nf(P.constancia.puntos, 1)}/35${P.despliegue.puntos == null ? " · no placement data: scaled to 100" : ` + spread ${nf(P.despliegue.puntos, 1)}/25`}.`)); }
    if (c?.ya_no) ps.push(t(`${c.ya_no} anuncios ya no estaban en esta revisión.`, `${c.ya_no} ads were gone by this review.`));
    if (!c?.revisado && c) ps.push(tt("Los anuncios los revisa Creative Whisper una vez al mes.", "Los anuncios los revisa Creative Whisper una vez al mes.", "Creative Whisper reviews ads once a month."));
    return ps.length ? `<details class="cxd-i"><summary title="${t("De dónde salen los números", "Where the numbers come from")}">${ICO_I}<span class="sr">${t("De dónde salen los números", "Where the numbers come from")}</span></summary><ul>${ps.map((x) => `<li>${x}</li>`).join("")}</ul></details>` : "";
  }
  function detalleComp(c) {
    // Dentro de su tarjeta, sin repetir el nombre (se guarda para «Hacer un ad así»).
    const o = c.organico, ads = (c.anuncios || []).filter((a) => a.estado === "activo").map((a) => ({ ...a, quien: c.nombre, marca: c.marca, comp_id: c.id }));
    const g = typeof Competidores !== "undefined" ? Competidores.enLista(c.id) : null;
    const av = typeof Competidores !== "undefined" ? Competidores.avatar(g || { nombre: c.nombre }) : "";
    const posts = postsDe(o, c.nombre, c.marca);
    // (C4) Primero sus anuncios; después la línea de 5 segundos y sus posts.
    const adsHtml = ads.length ? `<div class="cx-ads2 cxd-ads" data-n="${ads.length}">${ads.sort((a, b) => b.dias - a.dias).map((a) => tarjetaAd(a, false)).join("")}</div>${ads.length > 2 ? `<button type="button" class="btn chico fantasma cxd-todos ${ads.length <= 4 ? "solo-cel" : ""}" data-cxd-todos aria-expanded="false">${t(`Ver los ${ads.length} anuncios`, `See all ${ads.length} ads`)}</button>` : ""}` : "";
    return `<article class="cxd" id="cxd-${c.id}"><header class="cxd-c">${av}<div class="cxd-n"><h3>${esc(c.nombre)}${c.ejemplo ? " " + EJ() : ""}</h3><span>${o ? `@${esc(o.usuario)} · ${seg(o.seguidores)}` : c.ig_usuarios?.[0] ? `@${esc(c.ig_usuarios[0])}` : ""}${C.marcas?.length > 1 && c.marca && !marcaAct() ? `${o || c.ig_usuarios?.[0] ? " · " : ""}${esc(c.marca)}` : ""}</span></div>${info(c, o)}${typeof Competidores !== "undefined" && !c.ejemplo ? Competidores.menuDe(c.id) : ""}</header>
      ${adsHtml}${linea5(c, o)}${posts}</article>`;
  }
  function detallePropia(p) {
    return `<article class="cxd propia"><header class="cxd-c"><span class="cxc-av suya" aria-hidden="true"><i>${esc(String(p.marca || "·").slice(0, 1))}</i></span><div class="cxd-n"><h3>${tt("Tu cuenta", "Su cuenta", "Your account")}</h3><span>@${esc(p.usuario)} · ${seg(p.seguidores)}${C.marcas?.length > 1 ? ` · ${esc(p.marca)}` : ""}</span></div>${info(null, p)}</header>
      ${linea5(null, p)}${postsDe(p, tt("Tu cuenta", "Su cuenta", "Your account"), p.marca)}</article>`;
  }
  const explicaPresion = () => `<details class="cxd-i cxd-i-pr"><summary>${ICO_I}<span>${t("Presión publicitaria", "Ad pressure")} <span class="cx-est">${t("estimación", "estimate")}</span></span></summary><ul>
    <li>${t("Del 0 al 100: cuántos anuncios tiene activos, cuánto llevan corriendo y en cuántas versiones y lugares.", "0 to 100: how many active ads, how long they have run and in how many versions and placements.")}</li>
    <li><b>${t("No es lo que invierten:", "It is not their spend:")}</b> ${t("ese dato no es público en Ecuador.", "that figure is not public in Ecuador.")}</li>
    <li>${t("Baja 1–33 · media 34–66 · alta 67–100. Sin revisar no tiene índice.", "Low 1–33 · medium 34–66 · high 67–100. Not reviewed: no index.")}</li></ul></details>`;
  const nota = () => `<section class="cx-s"><h2>${t("Lo que esta pestaña puede decir y lo que no", "What this tab can and cannot tell")}</h2>
    <div class="tarjeta cx-nota"><div class="cx-nota-2">
      <div class="no"><h3>${t("Lo que no se puede saber", "What cannot be known")}</h3><ul>
        <li>${ico("aviso")}<span><b>${t("Cuánto invierte la competencia en anuncios.", "How much competitors spend on ads.")}</b> ${t("En Ecuador ese dato no es público. Meta solo lo publica para anuncios políticos o de temas sociales. Google no publica la inversión de anuncios comerciales.", "In Ecuador that figure is not public. Meta only publishes it for political or social-issue ads. Google does not publish spend for commercial ads.")}</span></li>
        <li>${ico("aviso")}<span><b>${t("Qué resultados tienen sus anuncios:", "What results their ads get:")}</b> ${t("a cuánta gente llegan, cuántos clics o cuántas ventas. Tampoco es público.", "reach, clicks or sales. Not public either.")}</span></li>
        <li>${ico("aviso")}<span><b>${t("A quién le muestran cada anuncio.", "Who each ad is shown to.")}</b></span></li></ul></div>
      <div class="si"><h3>${t("Lo que sí mostramos", "What we do show")}</h3><ul>
        <li>${ico("check")}<span><b>${t("Qué anuncios tienen activos, desde cuándo y en cuántas versiones,", "Which ads they run, since when and in how many versions,")}</b> ${t("con su mensaje, su oferta y su llamado. Sale de la Biblioteca de Anuncios de Meta y del Centro de Transparencia de Google, que son públicos.", "with their message, offer and call to action, from the public Meta Ad Library and Google Ads Transparency Center.")}</span></li>
        <li>${ico("check")}<span><b>${t("Cómo les va en sus publicaciones normales:", "How their regular posts do:")}</b> ${t("cuánto publican y cuánta respuesta reciben. Se lee con la conexión oficial de Instagram.", "how much they post and how much response they get, read with the official Instagram connection.")}</span></li>
        <li>${ico("check")}<span><b>${t("Un índice de presión publicitaria,", "An ad pressure index,")}</b> ${t("que es una estimación nuestra con lo anterior. Nunca es «cuánto pautaron».", "our estimate from the above. Never «how much they spent».")}</span></li></ul></div></div>
      <p class="cx-pie">${ico("candado")} ${t("Los anuncios los revisa una persona de Creative Whisper una vez al mes; ningún programa entra a esas páginas. De la competencia guardamos solo números públicos, el enlace público, las fechas y nuestra lectura de cada anuncio (titular, oferta y llamado). No guardamos sus imágenes ni sus videos, y la captura que se usa para leer un anuncio se descarta en el momento.", "Ads are reviewed by a person at Creative Whisper once a month; no program visits those pages. From competitors we keep only public numbers, the public link, dates and our reading of each ad. We keep no images or videos; the screenshot used to read an ad is discarded right away.")}</p></div></section>`;
  function reporte(marca) {
    const rs = C.reportes || [], ult = rs[0];
    return `<section class="cx-s"><h2>${t("El reporte del mes", "The monthly report")}</h2>
      <div class="tarjeta cx-rep"><div><span class="mono">${t("Reporte de competencia", "Competition report")}${ult?.formal && ult.numero ? ` · ${ult.numero} ${t("de", "of")} ${ult.de}` : ` · ${t(`${C.reportes_al_ano || 6} al año`, `${C.reportes_al_ano || 6} a year`)}`}</span><h3>${Mayus(mesTx(ult?.mes || C.mes))}</h3>
        <p>${t("Lo mismo que ves aquí, listo para compartir: el resumen del mes, la comparación, lo que les funciona, las propuestas y la nota de fuentes.", "What you see here, ready to share: summary, comparison, what works, proposals and sources.")}${marca ? " " + t(`Se descarga el de ${esc(marca)}.`, `The ${esc(marca)} one downloads.`) : ""}</p>
        <ul class="cx-rep-l">${rs.length ? rs.map((r) => `<li><b>${Mayus(mesTx(r.mes))}</b>${r.formal && r.numero ? `<span class="pill ok">${t("Reporte", "Report")} ${r.numero} ${t("de", "of")} ${r.de}</span>` : `<span class="pill">${t("Revisión del mes", "Monthly review")}</span>`}<span class="sp"></span><button type="button" class="btn chico" data-cx-rep="${esc(r.mes)}">${t("Ver y descargar", "View and download")}</button></li>`).join("") : `<li><b>${Mayus(mesTx(C.mes))}</b><span class="pill pend">${t("Se cierra con la primera revisión de anuncios", "Closes with the first ad review")}</span></li><li class="ayuda">${t("Los reportes quedarán aquí. Se revisa cada mes y el reporte formal sale cada 2 meses.", "Reports will be listed here. Reviewed monthly; the formal report comes every 2 months.")}</li>`}</ul></div>
        ${ult ? `<div class="cx-p-b"><button class="btn pri" type="button" data-cx-rep="${esc(ult.mes)}" data-imprimir="1">${ico("bajar")} ${t("Descargar en PDF", "Download as PDF")}</button></div>` : ""}</div></section>`;
  }

  // =====================================================================================================================
  // (E5c · 10-dic) Lo de arriba, de un vistazo: su marca frente a la competencia local, lo que les funcionó (con la imagen) y sus
  // anuncios. Lo que se puede hacer va con un toque: «Hacer una así con mi marca» (el Recrear de Mercado, con el costo antes de
  // confirmar), «Pedir un post así», «Aprobar» o «No me interesa». El detalle, la nota y el reporte quedan abajo, plegados.
  // =====================================================================================================================
  const nombreCuenta = () => esc((typeof D !== "undefined" && D.inicio?.cuenta?.nombre) || C?.cuenta_nombre || t("tu marca", "your brand"));
  const lista2 = (xs) => (xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} ${t("y", "and")} ${xs[xs.length - 1]}`);
  const portadaOk = (u) => /^https:\/\/[a-z0-9.-]+\.(cdninstagram\.com|fbcdn\.net)\//i.test(String(u || ""));
  const fmtIco = (g) => (g.formato === "reel" ? ico("play") : g.formato === "carrusel" ? ico("laminas") : ico("imagen"));
  const fmtTx = (g) => (g.formato === "carrusel" && g.laminas > 1 ? t(`Carrusel · ${g.laminas}`, `Carousel · ${g.laminas}`) : FMT[g.formato] || g.formato);
  let GAL = [];   // las publicaciones de la galería que está en pantalla (para el visor y los botones)

  // Qué marcas tienen competidores reales con datos, y con cuál cuenta propia se comparan.
  function grupos(marca) {
    const ms = marca ? [marca] : [...new Set(C.competidores.filter((c) => !c.ejemplo && c.marca).map((c) => c.marca))];
    return ms.map((m) => ({ marca: m, propia: (C.propias || []).find((p) => p.marca === m) || null, cs: C.competidores.filter((c) => !c.ejemplo && c.marca === m) })).filter((g) => g.cs.length);
  }

  // 1 · Su marca frente a la competencia local: dos barras (respuesta por cada 1.000 y publicaciones por semana) y una frase.
  function frase(p, cs) {
    const cn = cs.filter((c) => c.organico?.publicaciones);
    if (!p || !cn.length) return "";
    const masPub = cn.filter((c) => (c.organico.por_semana ?? 0) > (p.por_semana ?? 0)), masRes = cn.filter((c) => (c.organico.i1000 ?? 0) > (p.i1000 ?? 0)).sort((a, b) => b.organico.i1000 - a.organico.i1000);
    const pub = !masPub.length ? [t("publica más que todos", "posts more than all of them"), 1] : masPub.length === cn.length ? [t("publica menos que todos", "posts less than all of them"), -1] : [t(`publica menos que ${lista2(masPub.map((c) => esc(c.nombre)))}`, `posts less than ${lista2(masPub.map((c) => esc(c.nombre)))}`), -1];
    const res = !masRes.length ? [t("logra la mayor respuesta por seguidor", "gets the most response per follower"), 1] : masRes.length === cn.length ? [t("responde menos por seguidor que todos", "gets less response per follower than all of them"), -1] : [t(`logra menos respuesta por seguidor que ${lista2(masRes.map((c) => esc(c.nombre)))}`, `gets less response per follower than ${lista2(masRes.map((c) => esc(c.nombre)))}`), -1];
    const y = pub[1] === res[1] ? t("y", "and") : t("pero", "but");
    return `@${esc(p.usuario)} ${pub[0]}, ${y} ${res[0]}.`;
  }
  function barras(titulo, filas, campo, dec, nota) {
    const max = Math.max(...filas.map((f) => Number(f[campo]) || 0), 0.0001);
    return `<div class="cx-bar"><h3>${titulo}</h3>${nota ? `<p class="cx-bar-n">${nota}</p>` : ""}<ol>${[...filas].sort((a, b) => (b[campo] ?? -1) - (a[campo] ?? -1)).map((f) => `<li class="${f.suya ? "suya" : ""}"><span class="cx-bar-q">${f.suya ? `<b>${esc(f.nombre)}</b>` : esc(f.nombre)}</span><span class="cx-bar-b" aria-hidden="true"><i style="width:${Math.max(2, ((Number(f[campo]) || 0) / max) * 100)}%"></i></span><span class="cx-bar-v">${nf(f[campo], dec)}</span></li>`).join("")}</ol></div>`;
  }
  function frente(g) {
    const p = g.propia, cn = g.cs.filter((c) => c.organico?.publicaciones);
    if (!cn.length) return "";
    const filas = [...(p ? [{ nombre: `@${p.usuario}`, i1000: p.i1000, por_semana: p.por_semana, suya: true }] : []), ...cn.map((c) => ({ nombre: c.nombre, i1000: c.organico.i1000, por_semana: c.organico.por_semana }))];
    const desde = [p, ...cn.map((c) => c.organico)].filter(Boolean).map((o) => o.desde).filter(Boolean).sort()[0], hasta = [p, ...cn.map((c) => c.organico)].filter(Boolean).map((o) => o.hasta).filter(Boolean).sort().pop();
    return `<section class="cx-s cx-frente" aria-labelledby="cxFr-${esc(g.marca)}"><div class="cx-s-c"><h2 id="cxFr-${esc(g.marca)}">${t("Tu marca frente a la competencia", "Your brand vs. the competition")}</h2>${C.marcas?.length > 1 ? `<em class="mk-tg">${esc(g.marca)}</em>` : ""}</div>
      ${p ? `<p class="cx-concl">${frase(p, cn)}</p>` : ""}
      <div class="tarjeta cx-bars">${barras(t("Respuesta por cada 1.000 seguidores", "Response per 1,000 followers"), filas, "i1000", 2, t("«Me gusta» más comentarios, mediana del mes", "Likes plus comments, monthly median"))}${barras(t("Publicaciones por semana", "Posts per week"), filas, "por_semana", 1)}</div>
      <p class="cx-fuente mono">${t("Instagram en Ecuador", "Instagram in Ecuador")}${desde && hasta ? ` · ${dia(desde)} – ${dia(hasta)}` : ""}${C.medido ? ` · ${t(`medido el ${dia(C.medido)}`, `measured ${dia(C.medido)}`)}` : ""}</p></section>`;
  }

  // 2 · Lo que les funcionó este mes: las imágenes de sus mejores publicaciones. Al tocar una, se abre el visor.
  function galeria(gs) {
    const items = gs.flatMap((g) => g.cs.flatMap((c) => ((c.organico?.galeria || []).slice(0, 2)).map((x) => ({ ...x, quien: c.nombre, usuario: c.organico.usuario, marca: c.marca, seguidores: c.organico.seguidores }))))
      .sort((a, b) => (b.i1000 ?? 0) - (a.i1000 ?? 0)).slice(0, 8);
    GAL = items;
    if (!items.length) return "";
    return `<section class="cx-s" aria-labelledby="cxGalT"><div class="cx-s-c"><h2 id="cxGalT">${t("Lo que les funcionó este mes", "What worked for them this month")}</h2><span class="cx-s-a">${t("Toca una para verla", "Tap one to view it")}</span></div>
      <div class="cx-gal">${items.map((g, i) => `<article class="cx-g">
        <button type="button" class="cx-g-img ${portadaOk(g.portada) ? "" : "sin"}" data-cx-ver="${i}" aria-label="${t(`Ver la publicación de ${esc(g.quien)}`, `View ${esc(g.quien)}'s post`)}">${portadaOk(g.portada) ? `<img src="${esc(g.portada)}" alt="" loading="lazy" referrerpolicy="no-referrer" decoding="async">` : `<span class="cx-g-sin">${fmtIco(g)}<span>${t("Ver la publicación", "View the post")}</span></span>`}
          <span class="cx-g-f">${fmtIco(g)}${esc(fmtTx(g))}</span><span class="cx-g-r"><b>${nf(g.i1000, 1)}</b> ${t("por 1.000", "per 1,000")}</span></button>
        <div class="cx-g-p"><b>${esc(g.quien)}</b><span>${dia(g.dia)}</span></div>${C.marcas?.length > 1 && g.marca && !marcaAct() ? `<span class="cx-g-mk">${esc(g.marca)}</span>` : ""}
        ${puede() ? `<button type="button" class="btn chico cx-g-h" data-cx-asi="${i}">${ico("chispa")} ${t("Hacer una así", "Make one like it")}</button>` : ""}
      </article>`).join("")}</div>
      <p class="cx-fuente mono">${t("Imágenes servidas por Instagram (conexión oficial). Respuesta = «me gusta» más comentarios por cada 1.000 seguidores.", "Images served by Instagram (official connection). Response = likes plus comments per 1,000 followers.")}</p></section>`;
  }

  // El visor de Digital Whisper: la imagen (o el reel) y el pie con el visor oficial de Instagram, y al lado los números y las acciones.
  // (M2 · 9-dic) El visor vive en visor.js (Visor.abrir) y lo comparte Mercado: aquí solo se pasan los datos y los botones.
  function abrirVisor(i) {
    const g = GAL[i]; if (!g) return;
    Visor.abrir({ etiqueta: t(`Publicación de ${g.quien}`, `${g.quien}'s post`), cabeza: `${esc(g.quien)} · @${esc(g.usuario)}`, titulo: g.tema ? esc(Mayus(g.tema)) : esc(fmtTx(g)),
      ico: g.formato === "reel" ? "play" : g.formato === "carrusel" ? "laminas" : "imagen",
      linea: `${g.formato === "carrusel" && g.laminas > 1 ? t(`Carrusel de ${g.laminas} láminas`, `${g.laminas}-slide carousel`) : esc(FMT[g.formato] || g.formato)} · ${dia(g.dia)}`,
      resp: { valor: nf(g.i1000, 2), texto: t("de respuesta por cada 1.000 seguidores", "response per 1,000 followers") },
      nums: [[ico("corazon"), nf(g.me_gusta), t("me gusta", "likes")], [ico("chat"), nf(g.comentarios), t("comentarios", "comments")], ...(g.vistas ? [[ico("play"), nf(g.vistas), t("reproducciones", "plays")]] : [])],
      por_que: g.por_que ? esc(g.por_que) : "", enlace: g.enlace, portada: g.portada,
      botones: puede() ? `<button type="button" class="btn pri" data-cx-asi="${i}">${ico("chispa")} ${tt("Hacer una así con mi marca", "Hacer una así con mi marca", "Make one like it with my brand")}</button>
          <button type="button" class="btn" data-cx-pedir-g="${i}">${ico("mas")} ${t("Pedir un post así", "Request a post like it")}</button>` : "",
      enlazar: (d) => {
        d.querySelectorAll("[data-cx-asi]").forEach((b) => (b.onclick = () => hacerAsi(Number(b.dataset.cxAsi), b)));
        d.querySelectorAll("[data-cx-pedir-g]").forEach((b) => (b.onclick = () => pedirAsi(Number(b.dataset.cxPedirG))));
      } });
  }

  // «Hacer una así con mi marca»: el Recrear de Mercado (misma idea y formato, producto real, anti-copia, la revisión de la marca y el
  // control de calidad; la pieza llega a Aprobar). Antes de confirmar dice cuántos créditos usa; sin confirmar no se pide nada.
  let ME = null;
  async function hacerAsi(i, b) {
    const g = GAL[i]; if (!g || !puede()) return;
    let fin = ocupado(b, "");
    try { ME = await mercadoApi({ accion: "estado" }); } catch (x) { fin(); toast(CWError.texto(x)); return; }
    fin();
    if (!ME?.imagenes) { if ((await window.preguntar({ titulo: t("Esta cuenta no hace imágenes nuevas", "This account does not make new images"), cuerpo: `<p>${t("Puedes pedir un post con esta publicación como referencia y Creative Whisper lo prepara.", "You can request a post with this post as reference and Creative Whisper prepares it.")}</p>`, botones: [{ texto: t("Cancelar", "Cancel"), valor: "cancelar" }, { texto: t("Pedir un post así", "Request a post like it"), valor: "si", pri: true }] })) === "si") pedirAsi(i); return; }
    if (ME.permiso_fotos === false) {
      const v = await window.preguntar({ titulo: tt("Permite usar la foto de tu producto", "Permita usar la foto de su producto", "Allow using your product photo"), cuerpo: `<p>${t("Para hacerla con tu producto real, la IA necesita ver la foto recortada del producto. Se envía a nuestro proveedor de imágenes (Higgsfield).", "To make it with your real product, the AI needs to see the cut-out product photo. It is sent to our image provider (Higgsfield).")}</p>`, botones: [{ texto: t("Ahora no", "Not now"), valor: "cancelar" }, { texto: t("Permitir y seguir", "Allow and continue"), valor: "si", pri: true }] });
      if (v !== "si") return;
      try { await api("fotos_permiso", { permitir: true }); ME.permiso_fotos = true; } catch (x) { toast(CWError.texto(x)); return; }
    }
    const n = Math.max(1, Number(g.laminas) || 1), img = Number(ME.tarifa?.imagen_ia || 0), pz = Number(ME.tarifa?.pieza || 0), costo = img * n + pz, minimo = img + pz;
    const cr = (k) => (k === 1 ? t("1 crédito", "1 credit") : t(`${nf(k)} créditos`, `${nf(k)} credits`));
    const a = window.alcanza ? window.alcanza(minimo) : { ok: true, restantes: null };
    if (!a.ok) { await window.preguntar({ titulo: t("No te alcanzan los créditos", "Not enough credits"), cuerpo: `<p>${t(`Hacer una así usa desde ${cr(minimo)} y te quedan ${nf(a.restantes)} este mes.`, `Making one uses from ${cr(minimo)} and you have ${nf(a.restantes)} left this month.`)}</p>`, botones: [{ texto: t("Entendido", "OK"), valor: "cancelar" }] }); return; }
    // (R2 · 9-dic) Antes de crear, la hoja «¿Desea agregar algún detalle?»: miniatura, campo opcional, el costo y «Crear» / «Cancelar».
    // Un reel en una cuenta Empresas ofrece además «Agendar una producción» (abre Producción con la referencia y el detalle).
    const conProd = HojaDetalle.ofreceProduccion();   // (M2 · regla de Matías 23:27) cualquier referencia, solo en Empresas
    const v = await HojaDetalle.abrir({ titulo: tt("Hacer una así con tu marca", "Hacer una así con su marca", "Make one like it with your brand"),
      img: portadaOk(g.portada) ? g.portada : "", sub: [g.quien, fmtTx(g), g.tema].filter(Boolean).join(" · "), produccion: conProd,
      cuerpo: `<p>${t(`La misma idea y el mismo formato (${esc(fmtTx(g).toLowerCase())}), con tu producto real y frases propias. Antes de llegar a «Aprobar» pasa el control anti-copia, la revisión de la marca y el control de calidad. Nada se publica sin tu aprobación.`, `Same idea and format (${esc(fmtTx(g).toLowerCase())}), with your real product and your own lines. Before reaching «Approve» it passes the anti-copy check, the brand review and quality control. Nothing is published without your approval.`)}</p>`,
      costo: `<p class="cx-costo"><b>${t(`Usa hasta ${cr(costo)}`, `Uses up to ${cr(costo)}`)}</b>: ${n > 1 ? t(`${cr(img)} por lámina (${n})`, `${cr(img)} per slide (${n})`) : t(`${cr(img)} por la imagen`, `${cr(img)} for the image`)} ${t(`y ${cr(pz)} al llegar a Aprobar. Lo que no pasa el control, no se cobra.`, `and ${cr(pz)} when it reaches Approve. What does not pass is not charged.`)}${a.restantes != null ? ` ${t(`Te quedan ${nf(a.restantes)}.`, `You have ${nf(a.restantes)} left.`)}` : ""}</p>`,
      crear: conProd && g.formato === "reel" ? t(`Hacer una foto o carrusel · ${cr(costo)}`, `Make a photo or carousel · ${cr(costo)}`) : t(`Crear · ${cr(costo)}`, `Create · ${cr(costo)}`) });
    if (!v) return;
    if (v.accion === "produccion") { $("#cxVisor")?.open && $("#cxVisor").close(); if (g.marca && typeof Marcas !== "undefined" && Marcas.varias()) Marcas.elegir(g.marca); return void HojaDetalle.aProduccion({ enlace: g.enlace || "", portada: portadaOk(g.portada) ? g.portada : "", detalle: v.detalle, de: "competencia", formato: g.formato, titulo: g.quien || "", tema: g.tema || "", marca: g.marca || "" }); }
    fin = ocupado(b, t("Empezando…", "Starting…"));
    try {
      if (g.marca && typeof Marcas !== "undefined" && Marcas.varias() && Marcas.valor() !== g.marca) Marcas.elegir(g.marca);
      const r = await mercadoApi({ accion: "recrear", post: Number(g.id), quien: quien(), ...(v.detalle ? { detalle: v.detalle } : {}) });
      window.refrescarCreditos?.();
      if (r.copia) toast(r.error || t("Salió muy parecida al original: no se propone.", "It came out too close to the original: not proposed."));
      else if (r.ya) toast(t("Ya se está haciendo una con esta publicación. Te llegará a Aprobar.", "One is already being made from this post. It will reach Approve."));
      else toast(t("Se está armando con tu producto. Te llegará a «Aprobar» en unos minutos.", "It is being built with your product. It will reach «Approve» in a few minutes."));
      $("#cxVisor")?.open && $("#cxVisor").close();
    } catch (x) { toast(x.status === 402 || x.json?.limite ? t("No te alcanzan los créditos de este mes.", "Not enough credits this month.") : CWError.texto(x)); }
    fin();
  }
  // «Pedir un post así»: abre «Crear un post» con la referencia escrita (no hay un campo de referencia: va en el pedido).
  async function pedirAsi(i) {
    const g = GAL[i]; if (!g) return;
    // (M2 · regla de Matías 23:27) Antes, la hoja: el detalle y, en Empresas, «Agendar una producción».
    const v = await HojaDetalle.abrir({ titulo: t("Pedir un post así", "Request a post like it"), img: portadaOk(g.portada) ? g.portada : "", sub: [g.quien, fmtTx(g), g.tema].filter(Boolean).join(" · "), produccion: HojaDetalle.ofreceProduccion(),
      cuerpo: `<p>${t("Lo llevamos a «Crear un post» con esta publicación como referencia, sin copiar su texto ni nombrar a esa marca.", "We take it to «Create a post» with this post as reference, without copying its text or naming that brand.")}</p>`, crear: t("Seguir en Crear un post", "Continue in Create a post") });
    if (!v) return;
    Visor.cerrar();
    if (v.accion === "produccion") { if (g.marca && typeof Marcas !== "undefined" && Marcas.varias()) Marcas.elegir(g.marca); return void HojaDetalle.aProduccion({ enlace: g.enlace || "", portada: portadaOk(g.portada) ? g.portada : "", detalle: v.detalle, de: "competencia", formato: g.formato, titulo: g.quien || "", tema: g.tema || "", marca: g.marca || "" }); }
    const que = g.tema ? `«${g.tema}»` : t(`este ${(fmtTx(g) || "").toLowerCase()}`, `this ${(fmtTx(g) || "").toLowerCase()}`);
    const pedido = t(`Un ${g.formato === "carrusel" ? "carrusel" : g.formato === "reel" ? "reel" : "post"} como ${que}, que le funcionó a otra marca el ${dia(g.dia)}${g.gancho ? ` (gancho: ${g.gancho})` : ""}. Con nuestro producto y nuestro estilo, sin copiar su texto ni nombrar a esa marca. Referencia: ${g.enlace || ""}`,
      `A ${g.formato} like ${que}, which worked for another brand on ${dia(g.dia)}${g.gancho ? ` (hook: ${g.gancho})` : ""}. With our product and style, without copying its text or naming that brand. Reference: ${g.enlace || ""}`) + (v.detalle ? `\n${t("Detalle", "Detail")}: ${v.detalle}` : "");
    if (g.marca && typeof Marcas !== "undefined" && Marcas.varias()) Marcas.elegir(g.marca);
    if (typeof Crear !== "undefined") Crear.prellenar(pedido);
    location.hash = "#/crear";
  }

  // 1 · (C4 · 11-dic) Lo primero: los anuncios de la competencia. Los que llevan más tiempo y los nuevos, en tarjetas compactas, cada
  // una con el competidor, su marca y la fecha, «Hacer un ad así» y «Ver el anuncio». Debajo, la presión publicitaria (estimación).
  function anuncios(gs) {
    const cs = gs.flatMap((g) => g.cs).filter((c) => c.revisado);
    const todos = cs.flatMap((c) => (c.anuncios || []).filter((a) => a.estado === "activo" && !a.ejemplo).map((a) => ({ ...a, quien: c.nombre, marca: c.marca, comp_id: c.id })));
    const pend = gs.flatMap((g) => g.cs).filter((c) => !c.revisado);
    const tit = t("Los anuncios de tu competencia", "Your competitors' ads");
    if (!todos.length && !cs.length) return `<section class="cx-s cx-ads-top" id="cxAds"><div class="cx-s-c"><h2>${tit}</h2></div><div class="vacio">${t("La revisión de anuncios de este mes todavía no está hecha.", "This month's ad review is not done yet.")}</div></section>`;
    // De a uno por competidor (para que no sean los 4 de la misma marca); entre los del mismo día, primero los que dicen oferta o llamado.
    const variado = (xs) => { const por = new Map(); xs.forEach((a) => por.set(a.quien, [...(por.get(a.quien) || []), a])); const out = [];
      for (let k = 0; out.length < 4 && k < 50; k++) for (const v of por.values()) if (v[k] && out.length < 4) out.push(v[k]); return out; };
    const dice = (a) => (vale(a.oferta) ? 2 : 0) + (vale(a.llamado) ? 1 : 0);
    const largos = variado(todos.filter((a) => a.dias >= 30).sort((a, b) => b.dias - a.dias || dice(b) - dice(a)));
    const nuevos = variado(todos.filter((a) => a.dias < 30).sort((a, b) => String(b.activo_desde).localeCompare(String(a.activo_desde)) || dice(b) - dice(a) || b.id - a.id));
    const tot = cs.reduce((s, c) => s + (c.total_activos ?? c.activos ?? 0), 0), aprox = cs.some((c) => c.total_aprox);
    const pres = cs.filter((c) => c.indice).sort((a, b) => b.indice.valor - a.indice.valor);
    return `<section class="cx-s cx-ads-top" id="cxAds" aria-labelledby="cxAdT"><div class="cx-s-c"><h2 id="cxAdT">${tit}</h2>${tot ? `<span class="cx-s-a">${t(`${aprox ? "~" : ""}${nf(tot)} activos en Meta entre ${cs.length === 1 ? "1 competidor" : `los ${cs.length}`}`, `${aprox ? "~" : ""}${nf(tot)} active on Meta across ${cs.length}`)}</span>` : ""}</div>
      ${largos.length ? `<h3 class="cx-sub">${t("Los que llevan más tiempo", "Running the longest")}</h3><div class="cx-ads2">${largos.map((a) => tarjetaAd(a)).join("")}</div>` : ""}
      ${nuevos.length ? `<h3 class="cx-sub">${t("Nuevos este mes", "New this month")}</h3><div class="cx-ads2">${nuevos.map((a) => tarjetaAd(a)).join("")}</div>` : ""}
      ${todos.length > largos.length + nuevos.length ? `<p class="cx-fuente mono">${t(`${todos.length - largos.length - nuevos.length} anuncios más en el detalle por competidor, abajo.`, `${todos.length - largos.length - nuevos.length} more ads in the competitor detail below.`)}</p>` : ""}
      ${pend.length ? `<p class="cx-fuente mono">${t(`Sin revisar todavía: ${lista2(pend.map((c) => esc(c.nombre)))}.`, `Not reviewed yet: ${lista2(pend.map((c) => esc(c.nombre)))}.`)}</p>` : ""}
      ${pres.length ? `<div class="cx-pmini abajo" role="list" aria-label="${t("Presión publicitaria, estimación", "Ad pressure, estimate")}"><span class="cx-pmini-t">${t("Presión publicitaria", "Ad pressure")} <span class="cx-est">${t("estimación", "estimate")}</span></span>${pres.map((c) => `<span class="cx-pm" role="listitem" title="${t("No es lo que invierten: resume cuántos anuncios tiene y cuánto tiempo llevan.", "Not their spend: it sums up how many ads they run and for how long.")}"><b>${esc(c.nombre)}</b><i class="cx-pm-b" aria-hidden="true"><i style="width:${c.indice.valor}%"></i></i><span>${c.indice.valor} · ${esc(c.indice.nivel)}</span></span>`).join("")}</div>` : ""}</section>`;
  }

  // «Hacer un ad así» (C4 · 11-dic): como todo botón de recrear, primero la hoja del detalle y, en Empresas, «Agendar una producción».
  // Sigue en «Crear un ad» de Studio con el anuncio como referencia escrita (sin copiar su texto ni nombrar a esa marca). Prepararlo no
  // usa créditos y nada sale sin aprobación.
  async function adAsi(i) {
    const a = ADS[i]; if (!a || !puede()) return;
    const v = await HojaDetalle.abrir({ titulo: t("Hacer un ad así", "Make an ad like it"), img: "", sub: [a.quien, a.titular].filter(Boolean).join(" · "), produccion: HojaDetalle.ofreceProduccion(),
      cuerpo: `<p>${t("Lo llevamos a «Crear un ad» con este anuncio como referencia, sin copiar su texto ni nombrar a esa marca. Preparar el ad no usa créditos y nada sale sin tu aprobación.", "We take it to «Create an ad» with this ad as reference, without copying its text or naming that brand. Preparing the ad uses no credits and nothing goes out without your approval.")}</p>`,
      crear: t("Seguir en Crear un ad", "Continue in Create an ad") });
    if (!v) return;
    if (a.marca && typeof Marcas !== "undefined" && Marcas.varias()) Marcas.elegir(a.marca);
    if (v.accion === "produccion") return void HojaDetalle.aProduccion({ enlace: enlaceAdOk(a.enlace) || "", portada: "", detalle: v.detalle, de: "competencia", formato: { imagen: "foto", carrusel: "carrusel", texto: "idea" }[a.formato] || "reel", titulo: a.quien || "", tema: a.titular || "", marca: a.marca || "" });
    const pedido = t(`Un ad como «${a.titular}», que otra marca tiene activo desde el ${dia(a.activo_desde)}${a.mensaje ? ` (${a.mensaje})` : ""}${vale(a.oferta) ? `. Oferta: ${a.oferta}` : ""}${vale(a.llamado) ? `. Llamado: ${a.llamado}` : ""}. Con nuestro producto y nuestro estilo, sin copiar su texto ni nombrar a esa marca.${enlaceAdOk(a.enlace) ? ` Referencia: ${enlaceAdOk(a.enlace)}` : ""}`,
      `An ad like “${a.titular}”, which another brand has been running since ${dia(a.activo_desde)}${a.mensaje ? ` (${a.mensaje})` : ""}${vale(a.oferta) ? `. Offer: ${a.oferta}` : ""}${vale(a.llamado) ? `. Call to action: ${a.llamado}` : ""}. With our product and style, without copying its text or naming that brand.${enlaceAdOk(a.enlace) ? ` Reference: ${enlaceAdOk(a.enlace)}` : ""}`) + (v.detalle ? `\n${t("Detalle", "Detail")}: ${v.detalle}` : "");
    if (typeof Ads !== "undefined" && Ads.pedir) { Ads.pedir(pedido, a.marca || ""); location.hash = "#/ads"; }
    else if (typeof Crear !== "undefined") { Crear.prellenar(pedido); location.hash = "#/crear"; }
  }

  // 4 · Qué podría responder: las propuestas que pasaron la coherencia. «Aprobar», «Pedir un post así» o «No me interesa».
  function respuestas(marca) {
    const ps = (C.propuestas || []).filter((p) => !marca || p.marca === marca);
    if (!ps.length) return `<section class="cx-s"><div class="cx-s-c"><h2>${t(`Qué podría responder ${nombreCuenta()}`, `How ${nombreCuenta()} could respond`)}</h2></div><div class="vacio">${C.propuestas_de ? t("No hay propuestas para esta marca este mes.", "No proposals for this brand this month.") : t("Las propuestas llegan con la revisión del mes.", "Proposals come with the monthly review.")}</div></section>`;
    return `<section class="cx-s" aria-labelledby="cxPrT"><div class="cx-s-c"><h2 id="cxPrT">${t(`Qué podría responder ${nombreCuenta()}`, `How ${nombreCuenta()} could respond`)}</h2>${C.propuestas_vista_previa ? `<span class="pill">${t("Propuestas del mes, antes del cierre", "This month's proposals, before closing")}</span>` : ""}</div>
      <div class="cx-resp2">${ps.map((p) => `<article class="tarjeta cx-p2 ${p.aprobada ? "ok" : ""}" data-ref="${esc(p.ref)}"><div class="cx-p-c">${C.marcas?.length > 1 && p.marca ? `<em class="mk-tg">${esc(p.marca)}</em>` : ""}<span class="pill">${esc(FMT[p.formato] || p.formato)}</span>${p.prioridad === "alta" ? `<span class="pill pend">${t("Prioridad alta", "High priority")}</span>` : ""}<span class="pill ok" title="${t("Pasó los 8 puntos de la revisión de coherencia, incluido que no nombra a la competencia ni copia sus ofertas.", "Passed the 8 consistency checks, including not naming competitors or copying their offers.")}">${ico("escudo")} ${t("Revisada", "Reviewed")}</span></div>
        <h3>${esc(p.titulo)}</h3><p>${esc(p.texto)}</p>${p.por_que ? `<p class="cx-p2-q">${ico("senal")} ${esc(p.por_que)}</p>` : ""}
        <div class="cx-p2-b">${p.aprobada ? `<span class="cx-p2-ok">${ico("check")} ${t("Aprobada: Creative Whisper la prepara y te llega a «Aprobar».", "Approved: Creative Whisper prepares it and it reaches «Approve».")}</span>`
          : puede() ? `<button class="btn chico pri" type="button" data-cx-aprobar="${esc(p.ref)}">${ico("check")} ${t("Aprobar", "Approve")}</button><button class="btn chico" type="button" data-cx-usar="${esc(p.ref)}" data-para="post">${ico("mas")} ${t("Pedir un post así", "Request a post like it")}</button><button class="btn chico fantasma" type="button" data-cx-descartar="${esc(p.ref)}">${t("No me interesa", "Not interested")}</button>` : ""}</div></article>`).join("")}</div>
      ${C.no_pasaron?.n ? `<p class="cx-fuente mono">${ico("escudo")} ${C.no_pasaron.n === 1 ? t("1 propuesta no pasó la revisión y no se muestra.", "1 proposal did not pass the review and is not shown.") : t(`${C.no_pasaron.n} propuestas no pasaron la revisión y no se muestran.`, `${C.no_pasaron.n} proposals did not pass the review and are not shown.`)}</p>` : ""}</section>`;
  }

  // Marca sin competidores: una frase y un solo botón para proponerlos.
  function porDefinir(marca) {
    const p = (C.propias || []).find((x) => x.marca === marca);
    return `<section class="tarjeta cx-def"><span class="mono">${t(`Competencia de ${esc(marca)}`, `${esc(marca)} competition`)}</span><h2>${t("Falta decidir a quién mirar.", "Still to decide who to watch.")}</h2>
      <p>${tt(`Dinos de 3 a 5 competidores de ${esc(marca)} en Ecuador y empezamos a mirarlos.`, `Díganos de 3 a 5 competidores de ${esc(marca)} en Ecuador y empezamos a mirarlos.`, `Tell us 3 to 5 ${esc(marca)} competitors in Ecuador and we start watching them.`)}</p>
      ${puede() ? `<button class="btn pri" type="button" data-cx-proponer="${esc(marca)}">${t("Proponer competidores", "Suggest competitors")}</button>` : ""}
      ${p ? `<p class="cx-fuente mono">@${esc(p.usuario)} · ${nf(p.por_semana, 1)} ${t("publicaciones por semana", "posts per week")} · ${nf(p.i1000, 2)} ${t("de respuesta por cada 1.000", "response per 1,000")}</p>` : marca === "Marketplace" ? `<p class="cx-fuente mono">${t("En repuestos pesa más la Búsqueda de Google: su revisión incluirá el Centro de Transparencia de Google.", "In parts, Google Search matters more: its review will include the Google Ads Transparency Center.")}</p>` : ""}</section>`;
  }
  async function proponer(marca, b) {
    const v = await window.preguntar({ titulo: t(`Competidores de ${marca}`, `${marca} competitors`), cuerpo: `<label class="mono" for="cxSugTx">${t("Nombres o cuentas de Instagram, separados por comas", "Names or Instagram accounts, comma separated")}</label><textarea id="cxSugTx" class="campo" rows="3" maxlength="500"></textarea><p class="ayuda">${t("Creative Whisper comprueba cada cuenta antes de agregarla.", "Creative Whisper checks each account before adding it.")}</p>`,
      botones: [{ texto: t("Cancelar", "Cancel"), valor: "cancelar" }, { texto: t("Enviar", "Send"), valor: "si", pri: true }] });
    const tx = ($("#cxSugTx")?.value || "").trim();
    if (v !== "si" || !tx) return;
    const fin = ocupado(b, ""); try { await panel({ accion: "competencia_sugerir", marca, texto: tx }); toast(t("Enviado. Creative Whisper comprueba cada cuenta y te avisa.", "Sent. Creative Whisper checks each account and lets you know.")); } catch (x) { toast(CWError.texto(x)); } fin();
  }

  // Abajo y plegado: el detalle por competidor, la nota (una línea con «más información») y el reporte.
  function plegados(marca, gs) {
    const reales = gs.flatMap((g) => g.cs), ejemplo = C.competidores.filter((c) => c.ejemplo && (!marca || c.marca === marca));
    const sinReal = !reales.some((c) => c.revisado);
    const propias = gs.map((g) => g.propia).filter(Boolean);
    return `<div class="cx-pleg">
      ${reales.length ? `<details class="cx-det" id="cxDet" ${DET_ABIERTO ? "open" : ""}><summary><span>${t("Detalle por competidor", "Competitor detail")}</span><span class="cx-det-a">${reales.length} ${t("competidores", "competitors")}</span></summary>
        <div class="cxd-l">${explicaPresion()}${reales.map(detalleComp).join("")}${sinReal ? ejemplo.map(detalleComp).join("") : ""}${propias.map(detallePropia).join("")}</div></details>` : ""}
      <details class="cx-det"><summary><span>${t("El reporte del mes", "The monthly report")}</span><span class="cx-det-a">${(C.reportes || []).length ? t("listo para descargar", "ready to download") : t("sale al cerrar el mes", "comes when the month closes")}</span></summary>${reporte(marca)}</details>
      <div class="cx-nota1">${ico("candado")}<span>${t("Solo vemos lo público: no se puede saber cuánto invierte la competencia ni qué resultados tienen sus anuncios.", "We only see what is public: competitors' ad spend and results cannot be known.")}</span><details><summary>${t("Más información", "More information")}</summary>${nota()}</details></div></div>`;
  }

  function vista() {
    const cab = (der = "") => `<div class="cab"><div><span class="mono">${tt("Tu competencia", "Su competencia", "Your competition")} · ${mesTx(C?.mes || new Date().toISOString().slice(0, 7))}</span><h1>${tt("Qué hace tu competencia.", "Qué hace su competencia.", "What your competition does.")}</h1></div>${der}</div>`;
    if (!C || C.error) return marco("competencia", cab() + `<div class="aviso mal" role="alert">${esc(C?.error || t("No se pudo cargar.", "It could not be loaded."))}</div>`);
    if (!C.activo) return marco("competencia", cab() + `<div class="vacio">${t("Esta sección no está activa en esta cuenta.", "This section is not active on this account.")}</div>`);
    const marca = marcaAct(), gs = grupos(marca);
    const ult = (C.reportes || [])[0];
    // (C3) «Sus competidores»: el botón del celular va arriba, con el del reporte.
    const cxc = typeof Competidores !== "undefined" ? Competidores : null;
    if (cxc) cxc.envolver(C, "");   // deja listos los datos de la lista antes de armar el detalle (avatares y menú)
    const bm = cxc ? cxc.botonMovil() : "";
    const der = ult || bm ? `<div class="der">${bm}${ult ? `<button class="btn chico" type="button" data-cx-rep="${esc(ult.mes)}">${ico("bajar")} ${t("Descargar el reporte", "Download the report")}</button>` : ""}</div>` : "";
    const rev = gs.flatMap((g) => g.cs).filter((c) => c.revisado).map((c) => c.revisado.cuando).sort().pop();
    // (C4) Primero lo de los anuncios, también en esta línea.
    const linea = `<p class="cx-fuente mono cx-top">${rev ? t(`Anuncios: revisados el ${dia(rev)}`, `Ads: reviewed ${dia(rev)}`) : t("Anuncios: revisión pendiente", "Ads: review pending")} · ${C.medido ? t(`Instagram: medido el ${dia(C.medido)}`, `Instagram: measured ${dia(C.medido)}`) : t("Instagram: sin medir", "Instagram: not measured")}</p>`;
    ADS = [];
    let cuerpo;
    if (marca && !gs.length) { GAL = []; cuerpo = porDefinir(marca) + plegados(marca, gs); }
    else {
      const faltan = marca ? [] : lista().filter((m) => !C.competidores.some((c) => !c.ejemplo && c.marca === m));
      // (C4 · pedido de Matías, 11-dic 21:33) Primero los anuncios de la competencia y lo que les funcionó (con las imágenes); después
      // lo demás: su marca frente a la competencia, las propuestas, las otras marcas y, plegado, el detalle por competidor.
      cuerpo = linea + anuncios(gs) + galeria(gs) + gs.map(frente).join("") + respuestas(marca)
        + (faltan.length ? `<section class="cx-s cx-faltan"><div class="cx-s-c"><h2>${t("Otras marcas", "Other brands")}</h2></div><ul>${faltan.map((m) => `<li><b>${esc(m)}</b><span>${t("Falta decidir a quién mirar.", "Still to decide who to watch.")}</span>${puede() ? `<button type="button" class="btn chico" data-cx-proponer="${esc(m)}">${t("Proponer competidores", "Suggest competitors")}</button>` : ""}</li>`).join("")}</ul></section>` : "")
        + plegados(marca, gs);
    }
    return marco("competencia", cab(der) + (cxc ? cxc.envolver(C, cuerpo) : cuerpo));
  }

  // ---------- El reporte del mes: hoja para imprimir o guardar como PDF ----------
  async function abrirReporte(mes, imprimir) {
    let r; try { r = await panel({ accion: "competencia_reporte", mes }); } catch (x) { toast(CWError.texto(x)); return; }
    const R = r.reporte, marca = marcaAct(), cs = (R.competidores || []).filter((c) => !c.ejemplo && (!marca || c.marca === marca));
    const S = marca ? R.por_marca?.[marca] : R.todas, ps = (R.propuestas || []).filter((p) => !marca || p.marca === marca);
    const propias = (R.propias || []).filter((p) => !marca || p.marca === marca);
    const fila = (o, nombre, suya) => `<tr${suya ? ' class="suya"' : ""}><td>${esc(nombre)}</td><td class="n">${seg(o?.seguidores)}</td><td class="n">${nf(o?.por_semana, 1)}</td><td class="n">${nf(o?.i1000, 2)}</td><td>${o?.mejor_formato ? `${FMT[o.mejor_formato.formato]} (${nf(o.mejor_formato.i1000, 2)})` : "—"}</td><td>${suya ? "—" : ""}</td></tr>`;
    const hoja = document.createElement("div"); hoja.className = "rp-capa"; hoja.setAttribute("role", "dialog"); hoja.setAttribute("aria-label", t("Reporte de competencia", "Competition report"));
    hoja.innerHTML = `<div class="rp-barra"><button class="btn chico fantasma" type="button" data-rp-cerrar>${t("Volver a Studio", "Back to Studio")}</button><span class="sp"></span><span class="ayuda">${t("Se guarda como PDF desde la ventana de imprimir.", "Save as PDF from the print window.")}</span><button class="btn chico pri" type="button" data-rp-imprimir>${ico("bajar")} ${t("Descargar en PDF", "Download as PDF")}</button></div>
      <main class="rp-hoja"><div class="franja"><i></i><i></i><i></i><i></i><i></i></div>
        <header class="rp-cab"><div><span class="mono">${esc(r.empresa)}${marca ? " · " + esc(marca) : ""}</span><h1>${t("Reporte de competencia", "Competition report")}</h1><p class="rp-sub">${Mayus(mesTx(R.mes))}${R.formal && R.numero ? ` · ${t("reporte", "report")} ${R.numero} ${t("de", "of")} ${R.de}` : ` · ${t("revisión del mes", "monthly review")}`}</p></div>
          <div class="rp-meta">${window.TemaMarca && TemaMarca.activo() ? `<div class="rp-logo">${TemaMarca.avatar(marca, "rp")}</div>` : ""}<span class="mono">${t("Preparado por", "Prepared by")}</span><b>Creative Whisper</b><span>${t("Publicaciones y anuncios revisados en", "Posts and ads reviewed in")} ${mesTx(R.mes)}</span></div></header>
        <section><h2>1 · ${t("Resumen", "Summary")}</h2><ul class="cx-lista">${(S?.frases || []).map((f, i) => `<li><i>${i + 1}</i><span>${esc(f)}</span></li>`).join("")}</ul>${(R.cambios || []).length ? `<p class="ayuda">${R.cambios.map(esc).join(" ")}</p>` : ""}</section>
        <section><h2>2 · ${t("Comparación", "Comparison")}</h2><table class="cx-tabla rp-t"><thead><tr><th>${t("Cuenta", "Account")}</th><th>${t("Seguidores", "Followers")}</th><th>${t("Por semana", "Per week")}</th><th>${t("Interacciones por 1.000", "Interactions per 1,000")}</th><th>${t("Formato que más le rinde", "Best format")}</th><th>${t("Presión publicitaria", "Ad pressure")} <span class="cx-est">${t("estimación", "estimate")}</span></th></tr></thead>
          <tbody>${propias.map((p) => fila(p, `${tt("Tu cuenta", "Su cuenta", "Your account")} · @${p.usuario}`, true)).join("")}${cs.map((c) => fila(c.organico, c.nombre, false).replace(/<td><\/td><\/tr>$/, `<td>${c.indice ? `${c.indice.valor} · ${esc(c.indice.nivel)} (${c.activos} ${t("anuncios", "ads")})` : t("Sin revisar", "Not reviewed")}</td></tr>`)).join("")}</tbody></table>
          <p class="ayuda">${t("Interacciones: mediana de «me gusta» más comentarios por cada 1.000 seguidores. «Por semana» se calcula con los días que cubre la lectura de cada cuenta.", "Interactions: median likes plus comments per 1,000 followers.")}</p></section>
        <section><h2>3 · ${t("Lo que les funciona", "What works for them")}</h2><div class="rp-2">${(S?.funciona || []).map((f) => `<div><h3>${esc(f.titulo)}</h3><p>${esc(f.quien)}: ${esc(f.apoyo)}</p></div>`).join("")}</div></section>
        <section><h2>4 · ${t("Qué podría responder", "How to respond")} ${esc(r.empresa)}</h2>${ps.length ? `<ol class="rp-ol">${ps.map((p) => `<li><b>${esc(FMT[p.formato] || p.formato)} «${esc(p.titulo)}»</b>${p.prioridad ? ` · ${t("prioridad", "priority")} ${esc(p.prioridad)}` : ""}. ${esc(p.texto)}${p.por_que ? ` ${t("Por qué", "Why")}: ${esc(p.por_que)}` : ""}</li>`).join("")}</ol><p class="ayuda">${t("Cada propuesta pasó la revisión de coherencia. Ninguna nombra a la competencia ni copia sus ofertas.", "Each proposal passed the consistency review.")}</p>` : `<p class="ayuda">${t("Sin propuestas para este mes.", "No proposals this month.")}</p>`}</section>
        <section class="rp-nota"><h2>5 · ${t("Fuentes y límites", "Sources and limits")}</h2><p><b>${t("No se puede saber cuánto invierte la competencia ni qué resultados tienen sus anuncios.", "Competitors' ad spend and results cannot be known.")}</b> ${t("En Ecuador ese dato no es público: Meta solo lo publica para anuncios políticos o de temas sociales, y Google no publica la inversión de anuncios comerciales.", "In Ecuador it is not public.")}</p><p>${t("Las publicaciones se leen con la conexión oficial de Instagram. Los anuncios los revisa una persona de Creative Whisper una vez al mes en la Biblioteca de Anuncios de Meta y en el Centro de Transparencia de Google. El índice de presión publicitaria es una estimación con lo que allí se ve; nunca es inversión.", "Posts are read via the official Instagram connection; ads are reviewed monthly by a person. The ad pressure index is an estimate, never spend.")}</p></section>
        <footer class="rp-pie"><span>Creative Whisper · Digital Whisper</span><span>${esc(r.empresa)}${marca ? " · " + esc(marca) : ""} · ${mesTx(R.mes)}</span></footer></main>`;
    document.body.appendChild(hoja); document.body.classList.add("rp-abierto");
    const cerrar = () => { hoja.remove(); document.body.classList.remove("rp-abierto"); };
    hoja.querySelector("[data-rp-cerrar]").onclick = cerrar; hoja.querySelector("[data-rp-imprimir]").onclick = () => window.print();
    if (imprimir) setTimeout(() => window.print(), 300);
  }

  function enlazar() {
    $$("[data-cx-ver]").forEach((b) => (b.onclick = () => abrirVisor(Number(b.dataset.cxVer))));
    // Una portada que Instagram ya no sirve (venció) se cambia por el ícono, sin romper la tarjeta (como en Mercado).
    $$(".cx-g-img img").forEach((im) => { const q = () => { const p = im.parentNode; p.classList.add("sin"); im.remove(); p.insertAdjacentHTML("afterbegin", `<span class="cx-g-sin">${ico("imagen")}<span>${t("Ver la publicación", "View the post")}</span></span>`); }; if (im.complete && !im.naturalWidth) q(); else im.onerror = q; });
    $$("#cont [data-cx-asi]").forEach((b) => (b.onclick = () => hacerAsi(Number(b.dataset.cxAsi), b)));
    $$("#cont [data-cx-adasi]").forEach((b) => (b.onclick = () => adAsi(Number(b.dataset.cxAdasi))));
    $$("[data-cx-aprobar]").forEach((b) => (b.onclick = async () => {
      const fin = ocupado(b, ""); try { await panel({ accion: "competencia_aprobar", ref: b.dataset.cxAprobar }); C.propuestas = (C.propuestas || []).map((p) => (p.ref === b.dataset.cxAprobar ? { ...p, aprobada: true } : p)); toast(t("Aprobada. Creative Whisper la prepara y te llega a «Aprobar».", "Approved. Creative Whisper prepares it and it reaches «Approve».")); pintar(); } catch (x) { fin(); toast(CWError.texto(x)); } }));
    $$("[data-cx-usar]").forEach((b) => (b.onclick = async () => {
      // (M2 · regla de Matías 23:27) La propuesta también pasa por la hoja: el detalle y, en Empresas, «Agendar una producción» (la
      // referencia es la propuesta).
      const pr = (C.propuestas || []).find((p) => p.ref === b.dataset.cxUsar);
      const h = await HojaDetalle.abrir({ titulo: t("Pedir un post así", "Request a post like it"), img: "", sub: pr?.titulo || "", produccion: HojaDetalle.ofreceProduccion(),
        cuerpo: `<p>${t("Lo llevamos a «Crear un post» con esta propuesta escrita.", "We take it to «Create a post» with this proposal written in.")}</p>`, crear: t("Seguir en Crear un post", "Continue in Create a post") });
      if (!h) return;
      if (h.accion === "produccion") { if (pr?.marca && typeof Marcas !== "undefined" && Marcas.varias()) Marcas.elegir(pr.marca); return void HojaDetalle.aProduccion({ enlace: "", portada: "", detalle: [pr?.texto, h.detalle].filter(Boolean).join(" · "), de: "competencia", formato: "idea", titulo: pr?.titulo || "", tema: pr?.titulo || "", marca: pr?.marca || "" }); }
      const fin = ocupado(b, ""); try { const r0 = await panel({ accion: "competencia_usar", ref: b.dataset.cxUsar, para: b.dataset.para }), r = h.detalle ? { ...r0, pedido: `${r0.pedido || ""}\n${t("Detalle", "Detail")}: ${h.detalle}` } : r0;
        if (r.marca && typeof Marcas !== "undefined" && Marcas.varias()) Marcas.elegir(r.marca);
        if (r.para === "ad" && typeof Ads !== "undefined" && Ads.pedir) { Ads.pedir(r.pedido, r.marca); location.hash = "#/ads"; }
        else { Crear.prellenar(r.pedido); location.hash = "#/crear"; } } catch (x) { fin(); toast(CWError.texto(x)); } }));
    $$("[data-cx-descartar]").forEach((b) => (b.onclick = async () => {
      const fin = ocupado(b, ""); try { await panel({ accion: "competencia_descartar", ref: b.dataset.cxDescartar, motivo: "" }); C.propuestas = (C.propuestas || []).filter((p) => p.ref !== b.dataset.cxDescartar); toast(t("Listo: no se te volverá a mostrar.", "Done: it won't be shown again.")); pintar(); } catch (x) { fin(); toast(CWError.texto(x)); } }));
    $$("[data-cx-proponer]").forEach((b) => (b.onclick = () => proponer(b.dataset.cxProponer, b)));
    $$("[data-cx-rep]").forEach((b) => (b.onclick = () => abrirReporte(b.dataset.cxRep, b.dataset.imprimir === "1")));
    $$("[data-cx-marca]").forEach((b) => (b.onclick = () => { if (typeof Marcas !== "undefined") Marcas.elegir(b.dataset.cxMarca); }));
    $$("[data-cxd-todos]").forEach((b) => (b.onclick = () => { const g = b.previousElementSibling; g.classList.add("todos"); b.remove(); }));
    $$(".cxd .cx-g-img img").forEach((im) => { const q = () => { const p = im.parentNode; p.classList.add("sin"); im.remove(); p.insertAdjacentHTML("afterbegin", `<span class="cx-g-sin">${ico("imagen")}<span>${t("Ver la publicación", "View the post")}</span></span>`); }; if (im.complete && !im.naturalWidth) q(); else im.onerror = q; });
    if (typeof Competidores !== "undefined") { Competidores.enlazar(); $$(".cxd [data-cxc-menu]").forEach((b) => Competidores.enlazarEn(b.parentNode)); }
  }
  // (C3) El detalle sigue abierto si la persona lo abrió (al cambiar de marca o al agregar, la página se vuelve a pintar).
  let DET_ABIERTO = false;
  document.addEventListener("toggle", (e) => { if (e.target?.id === "cxDet") DET_ABIERTO = e.target.open; }, true);
  // (C3) Volver a leer y pintar después de agregar, pausar o quitar (sin perder el lugar en la página).
  async function recargar() { const y = window.scrollY; await cargar(); if (typeof pintar === "function") await pintar(); window.scrollTo(0, y); }
  // (C3) Desde la lista de la derecha: abre el detalle y lleva al competidor.
  async function irA(id) {
    const c = (C?.competidores || []).find((x) => x.id === id);
    if (!c) { toast(t("Está en pausa: no se muestra en la pestaña.", "It is paused: not shown on the tab.")); return; }
    if (c.marca && typeof Marcas !== "undefined" && Marcas.varias() && Marcas.valor() && Marcas.valor() !== c.marca) { Marcas.elegir(c.marca); await new Promise((r) => setTimeout(r, 350)); }
    const det = $("#cxDet"), el = $(`#cxd-${id}`); if (!el) return;
    if (det) det.open = true;
    el.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
    el.classList.remove("cxd-luz"); void el.offsetWidth; el.classList.add("cxd-luz");
  }
  return { sondear, cargar, vista, enlazar, recargar, irA, activa: () => !!C?.activo, datos: () => (C && !C.error ? C : null) };
})();

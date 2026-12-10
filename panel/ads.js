/* «Ads» de Studio (Fase 7 · 4-dic-2026, puntos 19 a 21). Por marca: el presupuesto del mes (lo pone la persona dueña), lo
   aprobado, lo que queda, lo usado y los resultados. Los ads por aprobar salen de lo que dice la gente y del Mercado, con su
   porqué, su público, el texto revisado y un monto dentro del tope. Aprobar NO lanza nada: deja el ad «listo para lanzar».
   Lanzar está apagado y dice qué falta. Lo gastado y los resultados dicen «Sin conectar» hasta que Meta apruebe: no se inventan.
   (9-dic) Con la cuenta de anuncios conectada (Mi cuenta → Conexiones), «Lanzar en pausa» crea el ad en Meta APAGADO (la persona
   lo enciende en Ads Manager) y lo gastado y los resultados se leen de Meta, solo de lo que creó la app («Actualizar desde Meta»).
   (8-dic) El ciclo completo de un ad: por aprobar → listo para lanzar → en circulación → pausado → terminado (y descartado, con
   su motivo). Cada ad dice su objetivo, a dónde llega la persona, sus fechas y su presupuesto diario × días. En una cuenta en
   modo demo, los ads de EJEMPLO muestran resultados inventados marcados «ejemplo» (nunca son gasto real) y lo usado cuenta en
   la barra del mes. Textos de usted si la cuenta lo pide (config.trato = 'usted').
   (8-dic, N3) «Crear un ad»: la persona escribe lo que quiere anunciar; se prepara un borrador (texto, público, objetivo, a
   dónde llega, fechas y presupuesto diario × días dentro de lo que queda del mes de la marca), se pregunta lo que falta (no
   se inventan precios ni promociones), se elige la pieza (una que ya existe o una foto de Archivos, que se arma por el camino
   de «Crear un post»), se dice el costo en créditos antes y el ad queda POR APROBAR. Nada se lanza ni se gasta.
   El tope lo cuida el servidor (y la base); aquí solo se avisa antes. Usa los ayudantes de app.js (panel, marco, t, esc, toast).
   (A2, 9-dic) Al tocar la imagen o la tarjeta de cualquier ad se abre su DETALLE (un <dialog>): a pantalla completa en el
   celular (se cierra con la X, deslizando hacia abajo o con Esc) y como panel a la derecha en la computadora. Muestra la
   imagen grande, el texto completo, el llamado y a dónde llega, la marca, el público, el presupuesto, las fechas y, si ya
   corre, los resultados. Si está por aprobar: «Aprobar» (ad_aprobar), «Cambiar algo» (una línea → ad_cambio, que deja el
   pedido en el ad; no cambia nada solo) y «Descartar» (ad_descartar, con el motivo opcional). Nada sale a Meta ni gasta. */
"use strict";
const Ads = (() => {
  let A = null, abierto = null, resaltar = null;
  // (A2) El detalle abierto: { id, modo: null | "cambio" | "descartar", error, grande } o null.
  let DET = null;
  // (N3) «Crear un ad»: null = cerrado. { pedido, marca, cargando, error, r (lo que preparó el servidor), campos del borrador, pieza }.
  let N = null;
  const UD = () => A?.trato === "usted";
  const tt = (tu, ud, en) => t(UD() ? ud : tu, en);   // tú / usted / inglés
  const loc = () => (EN() ? "en-US" : "es-EC");
  const usd = (n) => (n == null ? "—" : "US$ " + Number(n).toLocaleString(loc(), { minimumFractionDigits: Number(n) % 1 ? 2 : 0, maximumFractionDigits: 2 }));
  const num = (n) => Number(n || 0).toLocaleString(loc());
  const pct = (n) => Number(n || 0).toLocaleString(loc(), { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " %";
  const dia = (d) => new Date(d + "T12:00:00").toLocaleDateString(loc(), { day: "numeric", month: "short" });
  const rango = (a, b) => { if (!a) return ""; const x = new Date(a + "T12:00:00"), y = new Date((b || a) + "T12:00:00"), mes = (d) => d.toLocaleDateString(loc(), { month: "short" });
    if (EN()) return x.getMonth() === y.getMonth() ? `${mes(x)} ${x.getDate()}–${y.getDate()}` : `${dia(a)} – ${dia(b)}`;
    return x.getMonth() === y.getMonth() ? `del ${x.getDate()} al ${y.getDate()} de ${mes(x)}` : `del ${dia(a)} al ${dia(b)}`; };
  const ORIGEN = () => ({ sentimiento: [t("Tu gente", "Your people"), "gente"], mercado: [t("Mercado", "Market"), "mercado"], crear: [tt("Tu pedido", "Su pedido", "Your request"), "tuyo"] });
  const OBJ = () => ({ clientes_potenciales: t("Clientes potenciales", "Leads"), mensajes: t("Mensajes", "Messages"), trafico: t("Tráfico", "Traffic"), reconocimiento: t("Reconocimiento", "Awareness"), interaccion: t("Interacción", "Engagement"), ventas: t("Ventas", "Sales") });
  const DES = () => ({ formulario: t("formulario de Meta", "Meta instant form"), whatsapp: "WhatsApp", instagram: "Instagram Direct", messenger: "Messenger", web: tt("tu web", "su web", "your website") });
  // Las etapas del ciclo, en orden: [estado, nombre, clase de la etiqueta, ícono]
  const ETAPAS = () => [["por_aprobar", t("Por aprobar", "To approve"), "pend", "reloj"], ["listo", t("Listo para lanzar", "Ready to launch"), "ok", "check"], ["lanzado", t("En circulación", "Running"), "vivo", "pulso"],
    ["pausado", t("Pausado", "Paused"), "pausa", "aviso"], ["terminado", t("Terminado", "Finished"), "fin", "bandera"], ["descartado", t("Descartado", "Discarded"), "mal", "basura"]];
  const etapa = (st) => ETAPAS().find((x) => x[0] === st) || [st, st, "", "megafono"];
  const EJ = () => `<span class="ad-ej">${t("ejemplo", "sample")}</span>`;
  const marcaAct = () => (typeof Marcas !== "undefined" && Marcas.varias() ? Marcas.valor() : null);   // null = no hay filtro
  const deMarca = (lista, k = (x) => x.marca) => { const m = marcaAct(); return m ? lista.filter((x) => (k(x) || "") === m) : lista; };
  const nombreMarca = (m) => (m ? m : (typeof Marcas !== "undefined" && Marcas.varias() ? t("Toda la empresa", "Whole company") : tt("Tu cuenta", "Su cuenta", "Your account")));

  async function cargar() { try { A = await panel({ accion: "ads_ver" }); } catch (x) { A = { error: CWError.texto(x) }; } leerSolo(); }
  // (9-dic) Si hay ads creados en Meta, se trae lo gastado en segundo plano (el servidor lee como mucho cada 15 min por ad).
  let leyendo = false;
  function leerSolo(forzar = false, b = null) {
    if (leyendo || !A?.conexion?.conectado || !(A.ads || []).some((a) => a.meta?.completo)) return Promise.resolve(null);
    leyendo = true; const fin = b ? ocupado(b, "") : () => {};
    return panel({ accion: "ads_leer", ...(forzar ? { forzar: true } : {}) }).then(async (r) => { leyendo = false; fin(); if (r?.leidos) { A = await panel({ accion: "ads_ver" }).catch(() => A); repintar(); } else if (forzar) repintar(); if (forzar) toast(r?.error ? r.error : r?.leidos ? t("Listo: datos de Meta al día.", "Done: Meta data is up to date.") : t("Meta no tiene datos nuevos.", "Meta has no new data.")); return r; })
      .catch((x) => { leyendo = false; fin(); if (forzar) toast(CWError.texto(x)); return null; });
  }
  // Lo que «Crear un post» necesita saber: cuánto queda del mes en una marca.
  async function restante(marca) { if (!A) await cargar(); const fs = A?.por_marca || [], f = fs.find((x) => x.marca === (marca || "")) || (fs.length === 1 ? fs[0] : null); return A?.listo_db ? { tope: f?.tope ?? null, restante: f?.restante ?? null } : { tope: null, restante: null, todavia: true }; }

  function vista() {
    const cab = `<div class="cab"><div><span class="mono">${tt("Tu presupuesto, tus reglas", "Su presupuesto, sus reglas", "Your budget, your rules")}</span><h1>Ads</h1></div></div>
      <p class="pill ok ad-seg">${Piezas.ico("check")} ${tt("Ningún ad se lanza ni gasta sin tu aprobación. El tope del mes no se puede pasar.", "Ningún ad se lanza ni gasta sin su aprobación. El tope del mes no se puede pasar.", "No ad launches or spends without your approval. The monthly cap can't be exceeded.")}</p>`;
    if (!A || A.error) return marco("ads", cab + `<div class="aviso mal" role="alert">${esc(A?.error || t("No se pudo cargar.", "It could not be loaded."))}</div>`);
    if (!A.listo_db) return marco("ads", cab + `<div class="vacio"><b>${tt("Ads todavía no está listo en tu cuenta", "Ads todavía no está listo en su cuenta", "Ads isn't ready on your account yet")}</b><br>${t("Creative Whisper lo está terminando. Mientras tanto no se propone ni se gasta nada.", "Creative Whisper is finishing it. Meanwhile nothing is proposed or spent.")}</div>`);
    const filas = deMarca(A.por_marca || []), ads = deMarca(A.ads || []), desc = deMarca(A.descartados || []);
    const de = (st) => ads.filter((a) => a.estado === st);
    const por = de("por_aprobar"), listos = de("listo"), activos = de("lanzado"), pausados = de("pausado"), terminados = de("terminado");
    const ejemplo = A.ejemplo ? `<div class="aviso info ad-demo" role="note">${Piezas.ico("chispa")} <span>${tt(
      "<b>Ads de ejemplo</b> para ver cómo se ve cada etapa. Los resultados marcados «ejemplo» son inventados: no salieron en Meta, no gastaron dinero y no cuentan como gasto real. Lanzar sigue apagado.",
      "<b>Ads de ejemplo</b> para ver cómo se ve cada etapa. Los resultados marcados «ejemplo» son inventados: no salieron en Meta, no gastaron dinero y no cuentan como gasto real. Lanzar sigue apagado.",
      "<b>Sample ads</b> to show what each stage looks like. Results marked “sample” are made up: they never ran on Meta, spent no money and don't count as real spend. Launching stays off.")}</span></div>` : "";
    const sec = (st, titulo, lista, vacio, extra = "") => `<section class="ad-sec" id="ads-${st}" data-ads-sec="${st}"><div class="ad-sec-t"><h2>${titulo}${lista.length ? ` <span class="cnt">${lista.length}</span>` : ""}</h2>${extra}</div>`;
    return marco("ads", cab + ejemplo + vPresupuestos(filas) + vCiclo({ por_aprobar: por.length, listo: listos.length, lanzado: activos.length, pausado: pausados.length, terminado: terminados.length, descartado: desc.length }) +
      sec("por_aprobar", t("Por aprobar", "To approve"), por, "", A.puedo?.editar ? `<span class="ad-sec-b"><button class="btn chico pri" type="button" id="adsCrear" ${N ? "disabled" : ""}>${Piezas.ico("megafono")} ${t("Crear un ad", "Create an ad")}</button><button class="btn chico" type="button" id="adsProponer">${Piezas.ico("chispa")} ${t("Proponer ads", "Suggest ads")}</button></span>` : "") + `
        ${vCrear()}
        <p class="ayuda">${tt("Salen de piezas que ya aprobaste y que nacieron de lo que dice tu gente o del Mercado. Aprobar no gasta nada: el ad queda listo para lanzar.", "Salen de piezas que ya aprobó y que nacieron de lo que dice su gente o del Mercado. Aprobar no gasta nada: el ad queda listo para lanzar.", "They come from pieces you already approved, born from what your people say or from the Market. Approving spends nothing: the ad becomes ready to launch.")}</p>
        ${por.length ? `<div class="ad-lista">${por.map(vAd).join("")}</div>` : `<div class="vacio">${tt("No hay ads por aprobar. Toca «Proponer ads» para que armemos algunos con lo que ya funcionó.", "No hay ads por aprobar. Toque «Proponer ads» para que armemos algunos con lo que ya funcionó.", "No ads to approve. Tap “Suggest ads” and we'll build a few from what already worked.")}</div>`}</section>
      ${sec("listo", t("Listos para lanzar", "Ready to launch"), listos)}${vLanzar()}
        ${listos.length ? `<div class="ad-lista">${listos.map(vAd).join("")}</div>` : `<div class="vacio">${tt("Cuando apruebes un ad, queda aquí. No sale hasta que lo lances tú.", "Cuando apruebe un ad, queda aquí. No sale hasta que usted lo lance.", "When you approve an ad, it waits here. It doesn't go out until you launch it.")}</div>`}</section>
      ${sec("lanzado", t("En circulación", "Running"), activos)}${activos.length ? `<div class="ad-lista">${activos.map(vAd).join("")}</div>` : `<div class="vacio">${tt("Ningún ad en circulación. Cuando lances uno, aquí verás cuánto gastó y qué logró.", "Ningún ad en circulación. Cuando lance uno, aquí verá cuánto gastó y qué logró.", "No ads running. Once you launch one, you'll see here what it spent and achieved.")}</div>`}</section>
      ${pausados.length ? sec("pausado", t("Pausados", "Paused"), pausados) + `<p class="ayuda">${t("Dejaron de salir en la fecha que dice cada uno. Lo que no gastaron sigue apartado del mes.", "They stopped running on the date shown. What they didn't spend stays set aside for the month.")}</p><div class="ad-lista">${pausados.map(vAd).join("")}</div></section>` : ""}
      ${terminados.length ? sec("terminado", t("Terminados", "Finished"), terminados) + `<div class="ad-lista">${terminados.map(vAd).join("")}</div></section>` : ""}
      ${desc.length ? `<section class="ad-sec" id="ads-descartado" data-ads-sec="descartado"><details class="ad-desc-d"><summary><h2>${t("Descartados este mes", "Discarded this month")} <span class="cnt">${desc.length}</span></h2></summary>
        <p class="ayuda">${t("No salieron ni cuentan en el presupuesto.", "They never ran and don't count toward the budget.")}</p><div class="ad-lista">${desc.map(vDesc).join("")}</div></details></section>` : ""}`);
  }

  // El ciclo de un ad, con cuántos hay en cada etapa (se toca para ir a esa parte).
  function vCiclo(n) {
    return `<nav class="ad-ciclo" aria-label="${t("El ciclo de un ad", "An ad's life cycle")}"><span class="mono">${t("El ciclo de un ad", "An ad's life cycle")}</span><ol>${ETAPAS().map(([st, nom, cl, ic]) =>
      `<li class="${n[st] ? "" : "cero"}">${n[st] ? `<a class="ad-paso ${cl}" href="#/ads" data-ads-ir="${st}">` : `<span class="ad-paso ${cl}">`}${Piezas.ico(ic)}<b>${n[st] || 0}</b><span>${nom}</span>${n[st] ? "</a>" : "</span>"}</li>`).join("")}</ol></nav>`;
  }

  function vPresupuestos(filas) {
    const yo = !!A.puedo?.presupuesto, varias = filas.length > 1;
    const tot = (k) => filas.reduce((s, f) => s + (Number(f[k]) || 0), 0), hayUso = filas.some((f) => f.usado_usd != null), ejUso = filas.some((f) => f.ejemplo);
    return `<div class="tarjeta ad-pres" id="adsPres"><h2>${t("Presupuesto del mes", "This month's budget")}</h2>
      <p class="ayuda">${yo ? tt("Pon cuánto puedes invertir al mes. Ningún ad puede pasar ese tope.", "Ponga cuánto puede invertir al mes. Ningún ad puede pasar ese tope.", "Set how much you can invest per month. No ad can go over that cap.") : t("Lo pone la persona dueña de la cuenta.", "The account owner sets it.")}</p>
      ${varias && tot("tope") ? `<p class="ad-total">${t("Pauta en Meta del mes", "Meta ad spend this month")}: <b>${usd(tot("tope"))}</b> · ${t("aprobado", "approved")} <b>${usd(tot("comprometido"))}</b>${hayUso ? ` · ${t("usado", "used")} <b>${usd(tot("usado_usd"))}</b>${ejUso ? " " + EJ() : ""}` : ""}</p>` : ""}
      <div class="ad-marcas ${filas.length === 1 ? "una" : ""}">${filas.map((f) => {
        const ap = f.uso_pct ?? 0, us = f.usado_pct ?? 0, alto = ap >= 80, ej = f.ejemplo;
        const res = ej ? [ej.leads ? `${num(ej.leads)} ${t("leads", "leads")}` : "", ej.mensajes ? `${num(ej.mensajes)} ${t("conversaciones", "conversations")}` : ""].filter(Boolean).join(" · ") || "—" : null;
        return `<div class="ad-m" data-ads-marca="${esc(f.marca)}"><div class="ad-m-c"><b>${esc(nombreMarca(f.marca))}</b>${f.tope ? `<span class="mono">${usd(f.tope)} ${t("al mes", "a month")}</span>` : `<span class="pill pend">${t("Sin presupuesto", "No budget")}</span>`}</div>
          ${yo ? `<form class="ad-tope" data-ads-tope="${esc(f.marca)}"><label><span class="ayuda">${t("Presupuesto del mes (US$)", "Monthly budget (US$)")}</span><input class="campo" type="number" inputmode="decimal" min="0" max="100000" step="1" value="${f.tope ?? ""}" placeholder="${t("Ej.: 150", "E.g.: 150")}" aria-label="${esc(t(`Presupuesto del mes de ${nombreMarca(f.marca)}`, `Monthly budget for ${nombreMarca(f.marca)}`))}"></label><button class="btn chico" type="submit">${t("Guardar", "Save")}</button></form>` : ""}
          ${f.tope ? `<div class="ad-barra ${alto ? "alto" : ""} ${f.usado_usd != null ? "con-uso" : ""}" role="progressbar" aria-label="${t("Aprobado del presupuesto", "Approved of the budget")}" aria-valuenow="${ap}" aria-valuemin="0" aria-valuemax="100"><i style="width:${ap}%"></i>${f.usado_usd != null ? `<i class="us" style="width:${us}%"></i>` : ""}</div>
          ${f.usado_usd != null ? `<p class="ad-num ad-usado"><span class="ad-ley us" aria-hidden="true"></span>${t("Usado", "Used")} <b>${usd(f.usado_usd)}</b> ${t("de", "of")} <b>${usd(f.tope)}</b>${ej ? " " + EJ() : ""}</p>` : ""}
          <p class="ad-num">${f.usado_usd != null ? `<span class="ad-ley ap" aria-hidden="true"></span>` : ""}${t("Aprobado", "Approved")} <b>${usd(f.comprometido)}</b> · ${t("Queda", "Left")} <b>${usd(f.restante)}</b>${alto ? ` · <span class="ad-alto">${tt(`vas en el ${ap} %`, `va en el ${ap} %`, `you're at ${ap}%`)}</span>` : ""}</p>` : ""}
          <dl class="ad-kpi"><div><dt>${t("Gastado", "Spent")}</dt><dd>${f.gastado_usd != null ? usd(f.gastado_usd) : ej ? `${usd(ej.gasto_usd)} ${EJ()}` : A.conexion?.conectado ? `<span class="sin">${t("Sin datos todavía", "No data yet")}</span>` : `<span class="sin">${t("Sin conectar", "Not connected")}</span>`}</dd></div>
            <div><dt>${t("En circulación", "Running")}</dt><dd>${f.activos}</dd></div><div><dt>${t("Por aprobar", "To approve")}</dt><dd>${f.por_aprobar}</dd></div>
            <div><dt>${t("Resultados", "Results")}</dt><dd>${res != null ? `${esc(res)} ${EJ()}` : f.resultados ? `${num(f.resultados.alcance)} ${t("de alcance", "reach")} · ${num(f.resultados.clics_enlace || f.resultados.interacciones)} ${f.resultados.clics_enlace ? t("clics", "clicks") : t("interacciones", "engagements")}` : A.conexion?.conectado ? `<span class="sin">${t("Sin datos todavía", "No data yet")}</span>` : `<span class="sin">${t("Sin conectar", "Not connected")}</span>`}</dd></div></dl>
          ${f.nota ? `<p class="ad-nota">${Piezas.ico("enlace")} <span>${esc(f.nota)}</span></p>` : ""}</div>`; }).join("") || `<div class="vacio">${t("No hay marcas que mostrar.", "No brands to show.")}</div>`}</div>
      ${A.conexion?.conectado ? `<p class="ayuda ad-con">${Piezas.ico("enchufe")} <span>${t("Cuenta de anuncios", "Ad account")}: <b>${esc(A.conexion.cuenta || "")}</b>${A.conexion.pagina ? ` · ${t("firma", "signed by")} ${esc(A.conexion.pagina)}` : ""}. ${tt("Los ads se crean en Meta apagados: tú los enciendes en Ads Manager. Lo gastado viene de Meta.", "Los ads se crean en Meta apagados: usted los enciende en Ads Manager. Lo gastado viene de Meta.", "Ads are created in Meta turned off: you turn them on in Ads Manager. Spend comes from Meta.")}</span>${(A.ads || []).some((a) => a.meta?.completo) ? ` <button class="btn chico" type="button" id="adsLeer">${t("Actualizar desde Meta", "Refresh from Meta")}</button>` : ""}</p>`
        : `<p class="ayuda ad-con">${Piezas.ico("enchufe")} <span>${esc(A.conexion?.motivo || "")} ${t("No inventamos números.", "We don't make up numbers.")} <a href="/cuenta/#conexiones">${t("Ir a Conexiones", "Go to Connections")}</a></span></p>`}</div>`;
  }

  function vLanzar() {
    const f = A.lanzar?.falta || [];
    return f.length ? `<div class="aviso info ad-falta"><b>${t("Para crear tus ads en Meta (apagados) falta:", "To create your ads in Meta (turned off), still needed:")}</b><ul>${f.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div>` : "";
  }

  // Objetivo · a dónde llega · fechas · diario × días = total.
  function vMeta(a) {
    const o = OBJ()[a.objetivo], d = DES()[a.destino];
    const diario = a.diario_usd ?? (a.dias ? Number(a.presupuesto_usd) / a.dias : null);
    return `<dl class="ad-meta">
      ${o ? `<div><dt>${t("Objetivo", "Objective")}</dt><dd>${esc(o)}${d ? ` · ${esc(d)}` : ""}</dd></div>` : ""}
      <div><dt>${t("Fechas", "Dates")}</dt><dd>${a.inicio ? esc(rango(a.inicio, a.fin)) : t(`${a.dias} días`, `${a.dias} days`)}</dd></div>
      <div><dt>${t("Presupuesto", "Budget")}</dt><dd>${diario ? `${usd(diario)} ${t("al día", "a day")} × ${a.dias} ${t("días", "days")} = ` : ""}<b>${usd(a.presupuesto_usd)}</b></dd></div></dl>`;
  }

  // Resultados del ad: reales (cuando haya lectura de Meta) o de ejemplo (solo modo demo, marcados).
  function vRes(a) {
    const r = a.ejemplo;
    // (9-dic) Lo que dice Meta del ad que creó la app: su estado, el enlace a Ads Manager y, si ya hay entrega, lo gastado.
    if (!r && a.meta) return vReal(a);
    if (!r) return `<p class="ad-res-sin">${Piezas.ico("enchufe")} ${t("Gastado y resultados", "Spend and results")}: <span class="sin">${t("Sin conectar", "Not connected")}</span></p>`;
    const g = Number(r.gasto_usd) || 0, p = Math.min(100, Math.round((100 * g) / (Number(a.presupuesto_usd) || 1)));
    const leads = r.resultado === "leads", cant = Number(r.cantidad) || 0;
    const corr = a.estado === "lanzado" ? t(`${r.dias_corridos} días en circulación`, `${r.dias_corridos} days running`) : t(`salió ${r.dias_corridos} días`, `ran ${r.dias_corridos} days`);
    return `<div class="ad-res"><div class="ad-res-t"><b>${t("Resultados", "Results")}</b> ${EJ()} <span class="ayuda">${r.al ? t(`al ${dia(r.al)}`, `as of ${dia(r.al)}`) + " · " : ""}${corr}</span></div>
      <p class="ad-num">${t("Gastado", "Spent")} <b>${usd(g)}</b> ${t("de", "of")} ${usd(a.presupuesto_usd)}</p>
      <div class="ad-barra fina" role="progressbar" aria-label="${t("Gastado del ad", "Spent of the ad")}" aria-valuenow="${p}" aria-valuemin="0" aria-valuemax="100"><i class="us" style="width:${p}%"></i></div>
      <dl class="ad-res-g">
        <div><dt>${t("Alcance", "Reach")}</dt><dd>${num(r.alcance)}</dd></div>
        <div><dt>${t("Impresiones", "Impressions")}</dt><dd>${num(r.impresiones)}</dd></div>
        <div><dt>${t("Clics", "Clicks")}</dt><dd>${num(r.clics)} <small>${pct(r.ctr_pct)}</small></dd></div>
        <div class="fuerte"><dt>${leads ? t("Leads (formulario)", "Leads (form)") : t("Conversaciones", "Conversations")}</dt><dd>${num(cant)}</dd></div>
        <div class="fuerte"><dt>${leads ? t("Costo por lead", "Cost per lead") : t("Costo por conversación", "Cost per conversation")}</dt><dd>${usd(r.costo_resultado_usd)}</dd></div>
        <div><dt>CPM</dt><dd>${usd(r.cpm_usd)}</dd></div></dl>
      ${r.nota ? `<p class="ad-res-n">${esc(r.nota)}</p>` : ""}</div>`;
  }

  function vReal(a) {
    const m = a.meta || {}, rs = a.resultados, g = a.gastado_usd;
    const enlace = m.enlace ? `<a class="btn chico" href="${esc(m.enlace)}" target="_blank" rel="noopener">${Piezas.ico("enlace")} ${t("Abrir en Ads Manager", "Open in Ads Manager")}</a>` : "";
    const estado = m.estado_txt ? `<span class="pill ${m.estado === "ACTIVE" ? "vivo" : "pend"}">${esc(m.estado_txt)}</span>` : "";
    const p = g != null ? Math.min(100, Math.round((100 * g) / (Number(a.presupuesto_usd) || 1))) : 0;
    return `<div class="ad-res"><div class="ad-res-t"><b>${t("En Meta", "In Meta")}</b> ${estado} <span class="ayuda">${m.leido ? t(`leído ${new Date(m.leido).toLocaleString(loc(), { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}`, `read ${new Date(m.leido).toLocaleString(loc(), { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}`) : ""}</span></div>
      ${m.error ? `<p class="aviso mal">${esc(m.error)}</p>` : ""}
      ${g != null ? `<p class="ad-num">${t("Gastado", "Spent")} <b>${usd(g)}</b> ${t("de", "of")} ${usd(a.presupuesto_usd)}</p>
      <div class="ad-barra fina" role="progressbar" aria-label="${t("Gastado del ad", "Spent of the ad")}" aria-valuenow="${p}" aria-valuemin="0" aria-valuemax="100"><i class="us" style="width:${p}%"></i></div>` : `<p class="ayuda">${m.estado === "ACTIVE" ? t("Encendido: los números llegan cuando Meta empiece a mostrarlo.", "On: numbers arrive once Meta starts showing it.") : tt("Creado apagado. No gasta nada hasta que lo enciendas en Ads Manager.", "Creado apagado. No gasta nada hasta que lo encienda en Ads Manager.", "Created turned off. It spends nothing until you turn it on in Ads Manager.")}</p>`}
      ${rs ? `<dl class="ad-res-g"><div><dt>${t("Alcance", "Reach")}</dt><dd>${num(rs.alcance)}</dd></div><div><dt>${t("Impresiones", "Impressions")}</dt><dd>${num(rs.impresiones)}</dd></div>
        <div><dt>${t("Clics al enlace", "Link clicks")}</dt><dd>${num(rs.clics_enlace)}</dd></div><div><dt>${t("Interacciones", "Engagements")}</dt><dd>${num(rs.interacciones)}</dd></div></dl>` : ""}
      ${enlace ? `<div class="ad-b">${enlace}</div>` : ""}</div>`;
  }

  // (8-dic) La pieza de referencia del ad (un post de la cuenta): su título lleva a la pieza en Aprobar. Si todavía no tiene
  // pieza, se dice que la imagen es una foto de Archivos de la marca.
  function vPieza(a) {
    const p = a.pieza;
    if (p) return `<p class="ad-pz">${Piezas.ico("imagen")} <span>${t("Pieza de referencia", "Reference piece")}: ${p.estado && p.estado !== "descartado" ? `<a href="#/aprobar?pz=${Number(p.id)}">«${esc(p.titulo || a.titulo)}»</a>` : `«${esc(p.titulo || a.titulo)}»`}</span></p>`;
    return a.foto_archivos ? `<p class="ad-pz sin-pz">${Piezas.ico("imagen")} <span>${tt("Foto de Archivos de la marca: este ad todavía no tiene su pieza.", "Foto de Archivos de la marca: este ad todavía no tiene su pieza.", "Brand photo from Files: this ad doesn't have its piece yet.")}</span></p>` : "";
  }
  const marcarConf = (tx) => esc(tx || "").replace(/\[confirmar[^\]]*\]/gi, (m) => `<mark class="conf">${m}</mark>`);
  function vAd(a) {
    const [on, ok] = ORIGEN()[a.origen] || ["", "marca"], ed = abierto === a.id, puedeEd = A.puedo?.editar && ["por_aprobar", "listo"].includes(a.estado);
    const p = a.publico || {}, [, nomEt, clEt] = etapa(a.estado), corre = ["lanzado", "pausado", "terminado"].includes(a.estado);
    const botones = a.estado === "por_aprobar" ? `${A.puedo?.aprobar ? `<button class="btn chico pri" type="button" data-ad-aprobar="${a.id}">${Piezas.ico("check")} ${t("Aprobar", "Approve")}</button>` : `<span class="ayuda">${t("Lo aprueba la persona dueña de la cuenta.", "The account owner approves it.")}</span>`}`
      : a.estado === "listo" ? `<button class="btn chico pri" type="button" data-ad-lanzar="${a.id}" ${(A.lanzar?.falta || []).length || a.demo ? `disabled aria-disabled="true" title="${esc(a.demo ? t("Es un ad de ejemplo: no se lanza.", "It's a sample ad: it doesn't launch.") : tt("Lanzar está apagado: mira qué falta arriba.", "Lanzar está apagado: mire qué falta arriba.", "Launching is off: see what's missing above."))}"` : ""}>${Piezas.ico("megafono")} ${t("Lanzar en pausa", "Launch paused")}</button>` : "";
    const texto = `<div class="ad-tx">${marcarConf(a.texto)}</div>${a.estado === "listo" && a.meta?.error ? `<p class="aviso mal">${esc(a.meta.error)} ${t("Al tocar otra vez «Lanzar en pausa» se sigue desde ahí.", "Tapping “Launch paused” again picks up from there.")}</p>` : ""}`;
    return `<article class="tarjeta ad ad-${esc(a.estado)} ${ed || !conDet() ? "" : "ad-toca"} ${resaltar === a.id ? "dw-aqui" : ""}" id="ad-${a.id}" data-ad="${a.id}" data-estado="${esc(a.estado)}">
      ${vImgBtn(a)}
      <div class="ad-c"><div class="ad-tags"><span class="pz-or pz-or-${ok}">${Piezas.ico(ok)}${esc(on)}</span>${typeof Marcas !== "undefined" ? Marcas.etiqueta(a.marca) : ""}<span class="pill ${clEt} ad-et">${esc(nomEt)}</span>${a.demo ? EJ() : ""}</div>
        <h3>${esc(a.titulo)}</h3>
        ${vPieza(a)}
        ${vCambioPedido(a)}
        ${ed ? vEditar(a) : `${vMeta(a)}
        ${corre ? vRes(a) : ""}
        ${a.por_que ? `<p class="ad-pq"><b>${t("Por qué", "Why")}:</b> ${esc(a.por_que)}</p>` : ""}
        <p><b>${t("Público sugerido", "Suggested audience")}:</b> ${esc(p.texto || "")}${p.edad ? ` <span class="ayuda">(${esc(p.edad)})</span>` : ""}</p>
        ${corre ? `<details class="ad-ver"><summary>${t("Ver el texto del ad", "See the ad copy")}</summary>${texto}</details>` : texto}
        ${(a.confirmar || []).length && !corre ? `<p class="aviso info">${tt("Antes de aprobar, confirma lo marcado en amarillo.", "Antes de aprobar, confirme lo marcado en amarillo.", "Before approving, confirm what's highlighted in yellow.")}</p>` : ""}
        ${a.aprobado_por && a.estado !== "por_aprobar" ? `<p class="ayuda">${t("Aprobado por", "Approved by")} ${esc(a.aprobado_por)}${a.aprobado_en ? ` · ${esc(dia(String(a.aprobado_en).slice(0, 10)))}` : ""}</p>` : ""}
        ${botones || puedeEd ? `<div class="ad-b">${botones}${puedeEd ? `<button class="btn chico" type="button" data-ad-editar="${a.id}">${t("Editar", "Edit")}</button><button class="btn chico fantasma" type="button" data-ad-descartar="${a.id}">${t("Descartar", "Discard")}</button>` : ""}</div>` : ""}`}
      </div></article>`;
  }
  // Un descartado: corto, con su motivo.
  function vDesc(a) {
    return `<article class="ad-desc ${conDet() ? "ad-toca" : ""}" id="ad-${a.id}" data-ad-desc="${a.id}">${vImgBtn(a)}
      <div class="ad-c"><div class="ad-tags">${typeof Marcas !== "undefined" ? Marcas.etiqueta(a.marca) : ""}<span class="pill mal ad-et">${t("Descartado", "Discarded")}</span>${a.demo ? EJ() : ""}</div>
        <h3>${esc(a.titulo)}</h3>${vPieza(a)}
        <p><b>${t("Motivo", "Reason")}:</b> ${a.descarte_motivo ? esc(a.descarte_motivo) : `<span class="ayuda">${t("Sin motivo escrito.", "No reason written.")}</span>`}</p>
        <p class="ayuda">${a.descartado_por ? `${t("Lo descartó", "Discarded by")} ${esc(a.descartado_por)} · ` : ""}${t("Iba a ser", "It would have been")} ${usd(a.presupuesto_usd)}${a.inicio ? ` ${esc(rango(a.inicio, a.fin))}` : ""}</p></div></article>`;
  }
  // ---------- (A2, 9-dic) El detalle de un ad ----------
  // La imagen de la tarjeta es un botón que abre el detalle (con nombre para lectores de pantalla).
  // Por ahora solo en cuentas en modo demo (Álvarez Barba): en las demás la tarjeta queda como antes.
  const conDet = () => !!A?.modo_demo;
  const vImgBtn = (a) => !conDet() ? (a.imagen ? `<img class="ad-img" src="${esc(a.imagen)}" alt="" loading="lazy">` : `<div class="ad-img sin" aria-hidden="true">${Piezas.ico("megafono")}</div>`) : `<button type="button" class="ad-img-b" data-ad-ver="${a.id}" aria-label="${esc(t(`Ver el detalle de «${a.titulo}»`, `See the details of “${a.titulo}”`))}">${a.imagen ? `<img class="ad-img" src="${esc(a.imagen)}" alt="" loading="lazy">` : `<span class="ad-img sin" aria-hidden="true">${Piezas.ico("megafono")}</span>`}<span class="ad-lupa" aria-hidden="true">${t("Ver detalle", "See details")}</span></button>`;
  const vCambioPedido = (a) => a.cambio?.pedido ? `<p class="aviso info ad-cambio">${Piezas.ico("lapiz")} <span><b>${t("Cambio pedido", "Change requested")}:</b> «${esc(a.cambio.pedido)}»${a.cambio.por ? ` <span class="ayuda">· ${esc(a.cambio.por)}${a.cambio.en ? ` · ${esc(dia(String(a.cambio.en).slice(0, 10)))}` : ""}</span>` : ""}</span></p>` : "";
  const buscar = (id) => (A?.ads || []).find((x) => x.id === id) || (A?.descartados || []).find((x) => x.id === id) || null;
  // El botón que ve la persona en el ad, según a dónde llega (lo que se arma en Meta al crearlo).
  const LLAMADO = () => ({ whatsapp: t("Enviar mensaje de WhatsApp", "Send WhatsApp message"), formulario: t("Más información (formulario)", "Learn more (form)"), web: t("Más información", "Learn more"), instagram: t("Enviar mensaje", "Send message"), messenger: t("Enviar mensaje", "Send message") });
  function vDet(a) {
    const [on, ok] = ORIGEN()[a.origen] || ["", "marca"], [, nomEt, clEt] = etapa(a.estado), p = a.publico || {}, corre = ["lanzado", "pausado", "terminado"].includes(a.estado);
    const por = a.estado === "por_aprobar", d = DET || {}, o = OBJ()[a.objetivo], de = DES()[a.destino], ll = a.llamado || LLAMADO()[a.destino];
    const diario = a.diario_usd ?? (a.dias ? Number(a.presupuesto_usd) / a.dias : null);
    const media = a.video ? `<video class="add-img" src="${esc(a.video)}" controls playsinline preload="metadata"${a.imagen ? ` poster="${esc(a.imagen)}"` : ""}></video>`
      : a.imagen ? `<button type="button" class="add-zoom" id="addZoom" aria-pressed="${!!d.grande}" aria-label="${esc(d.grande ? t("Ver la imagen entera", "See the whole image") : t("Acercar la imagen", "Zoom in on the image"))}"><img class="add-img ${d.grande ? "grande" : ""}" src="${esc(a.imagen)}" alt="${esc(t(`Imagen del ad «${a.titulo}»`, `Image of the ad “${a.titulo}”`))}"></button>`
      : `<div class="add-img sin" role="img" aria-label="${t("Este ad todavía no tiene imagen", "This ad has no image yet")}">${Piezas.ico("megafono")}<span>${t("Todavía sin imagen", "No image yet")}</span></div>`;
    const fila = (dt, dd) => dd ? `<div><dt>${dt}</dt><dd>${dd}</dd></div>` : "";
    const datos = `<dl class="add-datos">
      ${fila(t("Marca", "Brand"), esc(nombreMarca(a.marca)))}
      ${fila(t("Objetivo", "Objective"), o ? esc(o) : `<span class="ayuda">${t("Sin definir", "Not set")}</span>`)}
      ${fila(t("A dónde llega", "Where it leads"), de ? esc(de) : `<span class="ayuda">${t("Sin definir", "Not set")}</span>`)}
      ${fila(t("Llamado", "Call to action"), ll ? `<span class="add-cta">${esc(ll)}</span>` : "")}
      ${fila(t("Público", "Audience"), `${esc(p.texto || "")}${p.edad ? ` <span class="ayuda">(${esc(p.edad)})</span>` : ""}${p.lugar ? `<br><span class="ayuda">${esc(p.lugar)}</span>` : ""}${(p.intereses || []).length ? `<br><span class="ayuda">${esc(p.intereses.join(" · "))}</span>` : ""}`)}
      ${fila(t("Presupuesto", "Budget"), `${diario ? `${usd(diario)} ${t("al día", "a day")} × ${a.dias} ${t("días", "days")} = ` : ""}<b>${usd(a.presupuesto_usd)}</b>`)}
      ${fila(t("Fechas", "Dates"), a.inicio ? esc(rango(a.inicio, a.fin)) : esc(t(`${a.dias} días, sin fecha de inicio`, `${a.dias} days, no start date`)))}
    </dl>`;
    const res = corre ? vRes(a) : a.estado === "listo" ? `<p class="ayuda add-nota">${Piezas.ico("check")} ${tt("Aprobado: todavía no sale ni gasta. Sale solo cuando lo lances.", "Aprobado: todavía no sale ni gasta. Sale solo cuando usted lo lance.", "Approved: it isn't running or spending yet. It only goes out when you launch it.")}</p>`
      : por ? `<p class="ayuda add-nota">${Piezas.ico("reloj")} ${tt("Todavía no sale. Aprobarlo no gasta nada: queda listo para lanzar.", "Todavía no sale. Aprobarlo no gasta nada: queda listo para lanzar.", "Not running yet. Approving it spends nothing: it becomes ready to launch.")}</p>` : "";
    const err = d.error ? `<div class="aviso mal" role="alert">${esc(d.error)}</div>` : "";
    let acc = "";
    if (por && A.puedo?.editar) {
      if (d.modo === "cambio") acc = `<form class="add-form" id="addCambioF"><label for="addCambio"><b>${tt("¿Qué quieres cambiar?", "¿Qué quiere cambiar?", "What do you want to change?")}</b></label>
        <input class="campo" id="addCambio" maxlength="400" autocomplete="off" placeholder="${esc(t("Ej.: que diga «agende su prueba de manejo» y que empiece el lunes", "E.g.: say “book your test drive” and start on Monday"))}">
        <p class="ayuda">${tt("Le llega al equipo con el ad. El ad queda por aprobar y no se gasta nada.", "Le llega al equipo con el ad. El ad queda por aprobar y no se gasta nada.", "It reaches the team with the ad. The ad stays to approve and nothing is spent.")}${A.puedo?.editar ? ` <button type="button" class="enlace" id="addEditarYo">${tt("Prefiero editarlo yo", "Prefiero editarlo yo", "I'd rather edit it myself")}</button>` : ""}</p>
        ${err}<div class="ad-b"><button class="btn chico pri" type="submit">${t("Enviar el cambio", "Send the change")}</button><button class="btn chico fantasma" type="button" data-add-volver>${t("Cancelar", "Cancel")}</button></div></form>`;
      else if (d.modo === "descartar") acc = `<form class="add-form" id="addDescF"><label for="addMotivo"><b>${tt("¿Por qué lo descartas? (opcional)", "¿Por qué lo descarta? (opcional)", "Why are you discarding it? (optional)")}</b></label>
        <input class="campo" id="addMotivo" maxlength="300" autocomplete="off" placeholder="${esc(t("Ej.: ya no hay stock de ese modelo", "E.g.: that model is out of stock"))}">
        <p class="ayuda">${t("No sale ni cuenta en el presupuesto. Queda en «Descartados» con su motivo.", "It never runs and doesn't count toward the budget. It stays in “Discarded” with its reason.")}</p>
        ${err}<div class="ad-b"><button class="btn chico peligro" type="submit">${Piezas.ico("basura")} ${t("Sí, descartar", "Yes, discard")}</button><button class="btn chico fantasma" type="button" data-add-volver>${t("Cancelar", "Cancel")}</button></div></form>`;
      else acc = `${err}<div class="add-acc">${A.puedo?.aprobar ? `<button class="btn pri" type="button" id="addAprobar">${Piezas.ico("check")} ${t("Aprobar", "Approve")}</button>` : `<span class="ayuda">${t("Lo aprueba la persona dueña de la cuenta.", "The account owner approves it.")}</span>`}
        <button class="btn" type="button" id="addCambiar">${Piezas.ico("lapiz")} ${t("Cambiar algo", "Change something")}</button>
        <button class="btn fantasma" type="button" id="addDescartar">${Piezas.ico("basura")} ${t("Descartar", "Discard")}</button></div>
        ${(a.confirmar || []).length ? `<p class="aviso info">${tt("Antes de aprobar, confirma lo marcado en amarillo.", "Antes de aprobar, confirme lo marcado en amarillo.", "Before approving, confirm what's highlighted in yellow.")}</p>` : ""}`;
    }
    return `<div class="add-cab"><div class="add-tir" aria-hidden="true"></div><div class="ad-tags"><span class="pz-or pz-or-${ok}">${Piezas.ico(ok)}${esc(on)}</span>${typeof Marcas !== "undefined" ? Marcas.etiqueta(a.marca) : ""}<span class="pill ${clEt} ad-et">${esc(nomEt)}</span>${a.demo ? EJ() : ""}</div>
        <button type="button" class="pz-cerrar add-x" id="addCerrar" aria-label="${t("Cerrar", "Close")}">✕</button></div>
      <div class="add-cuerpo"><div class="add-media">${media}</div>
        <div class="add-info"><h2 id="addTit">${esc(a.titulo)}</h2>${vPieza(a)}${vCambioPedido(a)}
          ${acc}
          ${res}
          <section class="add-sec"><h3>${t("Texto del ad", "Ad copy")}</h3><div class="ad-tx">${marcarConf(a.texto)}</div></section>
          ${datos}
          ${a.por_que ? `<p class="ad-pq"><b>${t("Por qué", "Why")}:</b> ${esc(a.por_que)}</p>` : ""}
          ${a.estado === "descartado" ? `<p><b>${t("Motivo", "Reason")}:</b> ${a.descarte_motivo ? esc(a.descarte_motivo) : `<span class="ayuda">${t("Sin motivo escrito.", "No reason written.")}</span>`}</p>` : ""}
          ${a.aprobado_por && a.estado !== "por_aprobar" && a.estado !== "descartado" ? `<p class="ayuda">${t("Aprobado por", "Approved by")} ${esc(a.aprobado_por)}${a.aprobado_en ? ` · ${esc(dia(String(a.aprobado_en).slice(0, 10)))}` : ""}</p>` : ""}
        </div></div>`;
  }
  function dlg() {
    let d = document.getElementById("adDet");
    if (!d) {
      d = document.createElement("dialog"); d.id = "adDet"; d.className = "add"; d.setAttribute("aria-labelledby", "addTit"); document.body.appendChild(d);
      d.addEventListener("cancel", (e) => { e.preventDefault(); cerrarDet(); });   // Esc
      d.addEventListener("click", (e) => { if (e.target === d) cerrarDet(); });    // el fondo, fuera del panel
      // Deslizar hacia abajo (celular): desde arriba del todo, más de 110 px, cierra.
      let y0 = null, dy = 0;
      d.addEventListener("touchstart", (e) => { if (d.scrollTop > 0 || e.touches.length !== 1 || e.target.closest("input,textarea,video")) { y0 = null; return; } y0 = e.touches[0].clientY; dy = 0; }, { passive: true });
      d.addEventListener("touchmove", (e) => { if (y0 == null) return; dy = e.touches[0].clientY - y0; if (dy > 0 && d.scrollTop <= 0) { d.style.transform = `translateY(${dy}px)`; d.style.transition = "none"; } }, { passive: true });
      d.addEventListener("touchend", () => { if (y0 == null) return; d.style.transition = ""; if (dy > 110) cerrarDet(); else d.style.transform = ""; y0 = null; dy = 0; });
    }
    return d;
  }
  let volverA = null;   // a dónde vuelve el foco al cerrar
  function abrirDet(id, desde) {
    const a = buscar(id); if (!a) return;
    DET = { id, modo: null, error: null, grande: false }; volverA = desde || null;
    const d = dlg(); pintarDet(); d.style.transform = "";
    if (!d.open) d.showModal();
    d.scrollTop = 0; const x = $("#addCerrar"); if (x) x.focus({ preventScroll: true });
  }
  function cerrarDet() {
    DET = null; const d = document.getElementById("adDet"); if (!d) return;
    d.style.transform = ""; if (d.open) d.close(); d.innerHTML = "";
    if (volverA && document.contains(volverA)) volverA.focus({ preventScroll: true }); volverA = null;
  }
  function pintarDet() {
    const d = document.getElementById("adDet"); if (!d || !DET) return;
    const a = buscar(DET.id); if (!a) return cerrarDet();
    const arriba = d.scrollTop; d.innerHTML = vDet(a); d.scrollTop = arriba; enlazarDet(a);
  }
  // Una acción del detalle: llama al servidor, vuelve a cargar Ads y deja el detalle abierto con el ad al día.
  async function accionDet(b, cuerpo, ok) {
    const fin = ocupado(b, "");
    try { const r = await panel(cuerpo); await cargar(); abierto = null; DET = DET && { ...DET, modo: null, error: null }; toast(typeof ok === "function" ? ok(r) : ok); repintar(); pintarDet(); return r; }
    catch (x) { fin(); if (DET) { DET.error = CWError.texto(x); pintarDet(); } return null; }
  }
  function enlazarDet(a) {
    const on = (q, f) => { const b = $(q); if (b) b.onclick = f; };
    on("#addCerrar", cerrarDet);
    on("#addZoom", () => { DET.grande = !DET.grande; pintarDet(); const z = $("#addZoom"); if (z) z.focus({ preventScroll: true }); });
    on("#addAprobar", (e) => accionDet(e.currentTarget, { accion: "ad_aprobar", id: a.id }, t("Aprobado: listo para lanzar. No se gastó nada.", "Approved: ready to launch. Nothing was spent.")));
    on("#addCambiar", () => { DET.modo = "cambio"; DET.error = null; pintarDet(); const i = $("#addCambio"); if (i) i.focus(); });
    on("#addDescartar", () => { DET.modo = "descartar"; DET.error = null; pintarDet(); const i = $("#addMotivo"); if (i) i.focus(); });
    on("#addEditarYo", () => { const id = a.id; cerrarDet(); abierto = id; repintar(); setTimeout(() => { const f = document.querySelector(`[data-ad-form="${id}"] textarea`); if (f) { f.scrollIntoView({ block: "center", behavior: "smooth" }); f.focus({ preventScroll: true }); } }, 30); });
    $$("#adDet [data-add-volver]").forEach((b) => (b.onclick = () => { DET.modo = null; DET.error = null; pintarDet(); }));
    const fc = $("#addCambioF"); if (fc) fc.onsubmit = (e) => { e.preventDefault(); const v = $("#addCambio").value.trim();
      if (v.replace(/\s/g, "").length < 3) { DET.error = tt("Escribe qué quieres cambiar.", "Escriba qué quiere cambiar.", "Write what you want to change."); pintarDet(); const i = $("#addCambio"); if (i) { i.value = v; i.focus(); } return; }
      accionDet(fc.querySelector("button[type=submit]"), { accion: "ad_cambio", id: a.id, pedido: v }, t("Listo: el cambio quedó pedido. El ad sigue por aprobar y no se gastó nada.", "Done: the change was requested. The ad is still to approve and nothing was spent.")); };
    const fd = $("#addDescF"); if (fd) fd.onsubmit = (e) => { e.preventDefault(); const m = $("#addMotivo").value.trim();
      accionDet(fd.querySelector("button[type=submit]"), { accion: "ad_descartar", id: a.id, ...(m ? { motivo: m } : {}) }, t("Descartado.", "Discarded.")); };
  }
  // Fuera de Ads, el detalle no queda abierto.
  window.addEventListener("hashchange", () => { if (DET && !(location.hash || "").startsWith("#/ads")) cerrarDet(); });

  function vEditar(a) {
    const f = (A.por_marca || []).find((x) => x.marca === (a.marca || "")) || {}, max = f.tope != null ? (f.restante ?? 0) + (a.estado === "listo" ? Number(a.presupuesto_usd) : 0) : null;
    return `<form class="ad-ed" data-ad-form="${a.id}">
      <label>${t("Texto del ad", "Ad copy")}<textarea class="campo" name="texto" rows="5" maxlength="2200">${esc(a.texto)}</textarea></label>
      <label>${t("Público", "Audience")}<input class="campo" name="publico" maxlength="300" value="${esc(a.publico?.texto || "")}"></label>
      <div class="ad-ed-f"><label>${t("Objetivo", "Objective")}<select class="campo" name="objetivo"><option value="">${t("Sin definir", "Not set")}</option>${Object.entries(OBJ()).map(([k, v]) => `<option value="${k}" ${k === a.objetivo ? "selected" : ""}>${esc(v)}</option>`).join("")}</select></label>
        <label>${t("A dónde llega", "Where it leads")}<select class="campo" name="destino"><option value="">${t("Sin definir", "Not set")}</option>${Object.entries(DES()).map(([k, v]) => `<option value="${k}" ${k === a.destino ? "selected" : ""}>${esc(v)}</option>`).join("")}</select></label></div>
      <div class="ad-ed-f"><label>${t("Presupuesto (US$)", "Budget (US$)")}<input class="campo" name="monto" type="number" inputmode="decimal" min="1" step="1" value="${Number(a.presupuesto_usd)}"></label>
        <label>${t("Días", "Days")}<select class="campo" name="dias">${[...new Set([3, 5, 7, 14, 30, a.dias])].sort((x, y) => x - y).map((d) => `<option value="${d}" ${d === a.dias ? "selected" : ""}>${d}</option>`).join("")}</select></label></div>
      <label>${t("Empieza", "Starts")}<input class="campo" name="inicio" type="date" value="${esc(a.inicio || "")}"></label>
      ${max != null ? `<p class="ayuda">${t(`Hasta ${usd(max)} (lo que queda del mes).`, `Up to ${usd(max)} (what's left this month).`)}</p>` : ""}
      ${a.estado === "listo" ? `<p class="ayuda">${tt("Si lo cambias, vuelve a «Por aprobar».", "Si lo cambia, vuelve a «Por aprobar».", "If you change it, it goes back to “To approve”.")}</p>` : ""}
      <div class="ad-b"><button class="btn chico pri" type="submit">${t("Guardar", "Save")}</button><button class="btn chico fantasma" type="button" data-ad-cerrar>${t("Cancelar", "Cancel")}</button></div></form>`;
  }

  // ---------- (N3) «Crear un ad» ----------
  const fechaMas = (d, n) => new Date(new Date(d + "T12:00:00Z").getTime() + n * 86400000).toISOString().slice(0, 10);
  const numero = (v) => { const n = Number(String(v ?? "").replace(",", ".")); return Number.isFinite(n) ? n : NaN; };
  function abrirCrear() { const m = marcaAct(); N = { pedido: "", marca: m || "", cargando: false, error: null, r: null }; }
  // Lo que cuesta en créditos lo elegido (solo la imagen nueva con IA usa créditos).
  const costoN = () => (N?.pieza?.tipo === "foto" && N.pieza.ia ? Number(N.r?.costo?.imagen_nueva) || 0 : 0);
  function vCrear() {
    if (!N) return "";
    const marcas = typeof Marcas !== "undefined" && Marcas.varias() ? Marcas.lista() : [];
    const chips = marcas.length ? `<div class="ad-n-f"><b>${t("¿De qué marca es?", "Which brand is it for?")}</b><div class="chips" role="group" aria-label="${t("De qué marca es", "Which brand it is for")}">${marcas.map((m) => `<button type="button" data-adn-marca="${esc(m)}" aria-pressed="${N.marca === m}" class="${N.marca === m ? "on" : ""}">${esc(m)}</button>`).join("")}</div></div>` : "";
    const cab = `<div class="ad-n-t"><h3>${Piezas.ico("megafono")} ${t("Crear un ad", "Create an ad")}</h3><button type="button" class="btn chico fantasma" id="adnCerrar">${t("Cancelar", "Cancel")}</button></div>`;
    const err = N.error ? `<div class="aviso mal" role="alert">${esc(N.error)}</div>` : "";
    if (!N.r) return `<div class="tarjeta ad-n" id="adNuevo">${cab}
      <label for="adnPedido"><b>${tt("¿Qué quieres anunciar?", "¿Qué quiere anunciar?", "What do you want to advertise?")}</b></label>
      <textarea class="campo" id="adnPedido" rows="3" maxlength="1200" placeholder="${tt("Ej.: Open house de colores del Countryman este sábado, US$ 200", "Ej.: Open house de colores del Countryman este sábado, US$ 200", "E.g.: Countryman colour open house this Saturday, US$ 200")}">${esc(N.pedido)}</textarea>
      ${chips}${err}
      <div class="ad-b"><button class="btn pri" type="button" id="adnPreparar" ${N.cargando ? "disabled" : ""}>${N.cargando ? `<span class="cargando"></span>${t("Preparando…", "Preparing…")}` : t("Preparar el ad", "Prepare the ad")}</button><span class="ayuda">${tt("Prepararlo no usa créditos ni gasta dinero. Te preguntamos lo que falte y queda por aprobar.", "Prepararlo no usa créditos ni gasta dinero. Le preguntamos lo que falte y queda por aprobar.", "Preparing it uses no credits and spends nothing. We ask for anything missing and it waits for approval.")}</span></div></div>`;
    const r = N.r, pr = r.presupuesto || {}, mo = numero(N.monto), di = Math.round(numero(N.dias)), okM = mo > 0, okD = di >= 1 && di <= 30;
    const fin = N.inicio && okD ? fechaMas(N.inicio, di - 1) : null;
    const cabe = pr.tope != null && okM ? mo <= Number(pr.restante) : null;
    const pregs = (r.preguntas || []).filter((p) => !["presupuesto", "dias", "marca"].includes(p.campo));
    const faltaM = !N.marca && marcas.length > 0;
    const cuenta = `<p class="ad-n-cta ${cabe === false ? "mal" : ""}" id="adnCuenta">${okM && okD ? `<b>${usd(Math.round((mo / di) * 100) / 100)}</b> ${t("al día", "a day")} × ${di} ${t("días", "days")} = <b>${usd(mo)}</b>${N.inicio ? ` · ${esc(rango(N.inicio, fin))}` : ""}` : tt("Pon el monto total y los días.", "Ponga el monto total y los días.", "Enter the total amount and the days.")}
      ${pr.tope != null ? `<br><span class="ayuda">${t(`Quedan ${usd(pr.restante)} de ${usd(pr.tope)} de ${nombreMarca(N.marca)} este mes.`, `${usd(pr.restante)} of ${usd(pr.tope)} left for ${nombreMarca(N.marca)} this month.`)}${cabe === false ? ` <b>${tt("Pasa lo que queda: baja el monto", "Pasa lo que queda: baje el monto", "Over what's left: lower the amount")}${pr.puede_subir ? tt(" o sube el presupuesto del mes arriba.", " o suba el presupuesto del mes arriba.", " or raise the monthly budget above.") : "."}</b>` : ""}</span>` : faltaM ? "" : `<br><span class="ayuda"><b>${esc(pr.aviso || tt("Pon primero el presupuesto del mes de esta marca.", "Ponga primero el presupuesto del mes de esta marca.", "Set this brand's monthly budget first."))}</b></span>`}</p>`;
    const pz = N.pieza, cred = costoN(), rest = r.costo?.creditos?.restantes;
    const vPz = (x, tipo) => { const on = pz && pz.tipo === tipo && pz.id === x.id; return `<button type="button" class="cr-p cr-a ${on ? "on" : ""}" data-adn-pz="${tipo}:${Number(x.id)}" aria-pressed="${!!on}" title="${esc(x.titulo || x.nombre || "")}">${x.imagen ? `<img src="${esc(x.imagen)}" alt="" loading="lazy" decoding="async">` : `<span class="cr-p-sin" aria-hidden="true"></span>`}<span class="cr-p-n">${esc(x.titulo || x.nombre || "")}</span>${on ? `<i aria-hidden="true">✓</i>` : ""}</button>`; };
    return `<div class="tarjeta ad-n" id="adNuevo">${cab}
      <p class="ad-n-ped"><b>${tt("Tu pedido", "Su pedido", "Your request")}:</b> «${esc(r.pedido || N.pedido)}» <button type="button" class="btn chico fantasma" id="adnOtra">${t("Cambiar", "Change")}</button></p>
      ${faltaM ? `<div class="aviso info">${t("Falta la marca del ad:", "The ad's brand is missing:")}</div>${chips}` : ""}
      ${pregs.length ? `<div class="ad-n-preg" id="adnPreguntas"><b>${tt("Antes de crearlo, nos falta saber", "Antes de crearlo, nos falta saber", "Before creating it, we still need to know")}</b><p class="ayuda">${tt("No inventamos fechas, horas, precios ni promociones. Lo que no respondas queda marcado en amarillo para confirmar.", "No inventamos fechas, horas, precios ni promociones. Lo que no responda queda marcado en amarillo para confirmar.", "We don't make up dates, times, prices or promotions. Anything left unanswered stays highlighted to confirm.")}</p>
        ${pregs.map((p, i) => `<label>${esc(p.pregunta)}<input class="campo" type="text" maxlength="240" data-adn-resp="${i}" value="${esc(N.resp?.[i] || "")}"></label>`).join("")}
        <div class="ad-b"><button class="btn chico pri" type="button" id="adnActualizar" ${N.cargando ? "disabled" : ""}>${N.cargando ? `<span class="cargando"></span>${t("Actualizando…", "Updating…")}` : t("Actualizar el borrador", "Update the draft")}</button></div></div>` : ""}
      <form class="ad-ed ad-n-form" id="adnForm">
        <label>${t("Texto del ad", "Ad copy")}<textarea class="campo" name="texto" rows="6" maxlength="2200">${esc(N.texto)}</textarea></label>
        ${/\[confirmar/i.test(N.texto || "") ? `<p class="aviso info">${tt("Lo que está entre [confirmar: …] falta: respóndelo arriba o corrígelo en el texto.", "Lo que está entre [confirmar: …] falta: respóndalo arriba o corríjalo en el texto.", "Anything in [confirmar: …] is missing: answer it above or fix it in the copy.")}</p>` : ""}
        <label>${t("Público", "Audience")}<input class="campo" name="publico" maxlength="300" value="${esc(N.publico || "")}"></label>
        <div class="ad-ed-f"><label>${t("Objetivo", "Objective")}<select class="campo" name="objetivo">${Object.entries(OBJ()).map(([k, v]) => `<option value="${k}" ${k === N.objetivo ? "selected" : ""}>${esc(v)}</option>`).join("")}</select></label>
          <label>${t("A dónde llega", "Where it leads")}<select class="campo" name="destino">${Object.entries(DES()).map(([k, v]) => `<option value="${k}" ${k === N.destino ? "selected" : ""}>${esc(v)}</option>`).join("")}</select></label></div>
        <div class="ad-ed-f ad-n-3"><label>${t("Presupuesto total (US$)", "Total budget (US$)")}<input class="campo" name="monto" type="number" inputmode="decimal" min="1" step="1" value="${esc(N.monto ?? "")}" placeholder="${t("Ej.: 200", "E.g.: 200")}"></label>
          <label>${t("Días", "Days")}<input class="campo" name="dias" type="number" inputmode="numeric" min="1" max="30" step="1" value="${esc(N.dias ?? "")}" placeholder="${t("Ej.: 4", "E.g.: 4")}"></label>
          <label>${t("Empieza", "Starts")}<input class="campo" name="inicio" type="date" min="${esc(A.hoy || "")}" value="${esc(N.inicio || "")}"></label></div>
        ${cuenta}
      </form>
      <div class="ad-n-pz" id="adnPieza"><b>${t("La pieza del ad", "The ad's piece")}</b><p class="ayuda">${tt("Elige una pieza que ya tienes o una foto de Archivos: con la foto armamos la pieza, como en «Crear un post».", "Elija una pieza que ya tiene o una foto de Archivos: con la foto armamos la pieza, como en «Crear un post».", "Pick a piece you already have or a photo from Files: we build the piece from the photo, like in “Create a post”.")}</p>
        ${(r.piezas || []).length ? `<span class="mono">${t("Piezas que ya tienes", "Pieces you already have")}</span><div class="cr-gal">${r.piezas.map((x) => vPz(x, "pieza")).join("")}</div>` : ""}
        ${(r.archivos || []).length ? `<span class="mono">${t("Fotos de Archivos", "Photos from Files")}</span><div class="cr-gal">${r.archivos.map((x) => vPz(x, "foto")).join("")}</div>` : ""}
        ${!(r.piezas || []).length && !(r.archivos || []).length ? `<p class="aviso info">${faltaM ? t("Elige la marca para ver sus piezas y sus fotos.", "Pick the brand to see its pieces and photos.") : tt("Todavía no hay piezas ni fotos de esta marca. Sube una foto en Archivos o crea el ad sin pieza y agrégala después.", "Todavía no hay piezas ni fotos de esta marca. Suba una foto en Archivos o cree el ad sin pieza y agréguela después.", "No pieces or photos for this brand yet. Upload a photo to Files, or create the ad without a piece and add it later.")}</p>` : ""}
        ${pz?.tipo === "foto" && r.costo?.imagen_nueva_ok ? `<div class="chips ad-n-ia" role="group" aria-label="${t("Cómo armamos la pieza", "How we build the piece")}"><button type="button" data-adn-ia="0" aria-pressed="${!pz.ia}" class="${pz.ia ? "" : "on"}">${t("La foto con el texto de la marca encima · 0 créditos", "The photo with the brand's text on top · 0 credits")}</button><button type="button" data-adn-ia="1" aria-pressed="${!!pz.ia}" class="${pz.ia ? "on" : ""}" ${rest != null && Number(r.costo.imagen_nueva) > Number(rest) ? `disabled title="${t("No alcanzan los créditos", "Not enough credits")}"` : ""}>${t(`Imagen nueva con IA a partir de la foto · ${r.costo.imagen_nueva} créditos`, `New AI image from the photo · ${r.costo.imagen_nueva} credits`)}</button></div>` : ""}</div>
      <p class="ad-n-costo" id="adnCosto">${Piezas.ico("check")} <span><b>${t("Costo", "Cost")}: ${cred} ${t("créditos", "credits")}</b>${rest != null ? ` <span class="ayuda">(${tt(`te quedan ${num(rest)}`, `le quedan ${num(rest)}`, `${num(rest)} left`)})</span>` : ""}. ${cred ? t("Solo se cobran si la imagen pasa el control de calidad.", "Charged only if the image passes the quality check.") : ""} ${tt("Crear el ad no gasta dinero: queda por aprobar y nada se lanza sin tu aprobación.", "Crear el ad no gasta dinero: queda por aprobar y nada se lanza sin su aprobación.", "Creating the ad spends no money: it waits for approval and nothing launches without your approval.")}</span></p>
      ${err}
      <div class="ad-b"><button class="btn pri" type="button" id="adnCrear" ${N.cargando ? "disabled" : ""}>${N.creando ? `<span class="cargando"></span>${t("Creando…", "Creating…")}` : t("Crear el ad · queda por aprobar", "Create the ad · awaits approval")}</button><button type="button" class="btn fantasma" id="adnCerrar2">${t("Cancelar", "Cancel")}</button></div></div>`;
  }
  // Lo escrito en el formulario pasa al estado antes de repintar.
  function guardaN() {
    if (!N) return; const p = $("#adnPedido"); if (p) N.pedido = p.value;
    const f = $("#adnForm"); if (f) { N.texto = f.texto.value; N.publico = f.publico.value; N.objetivo = f.objetivo.value; N.destino = f.destino.value; N.monto = f.monto.value; N.dias = f.dias.value; N.inicio = f.inicio.value; }
    $$("[data-adn-resp]").forEach((i) => { N.resp = N.resp || []; N.resp[Number(i.dataset.adnResp)] = i.value; });
  }
  const respuestasN = () => { const ps = (N.r?.preguntas || []).filter((p) => !["presupuesto", "dias", "marca"].includes(p.campo)); return [...(N.r?.respuestas || []), ...ps.map((p, i) => ({ pregunta: p.pregunta, respuesta: (N.resp?.[i] || "").trim() })).filter((x) => x.respuesta)]; };
  async function prepararN(conBorrador) {
    guardaN(); N.error = null;
    if ((N.pedido || "").replace(/\s/g, "").length < 8) { N.error = tt("Cuéntanos un poco más de lo que quieres anunciar.", "Cuéntenos un poco más de lo que quiere anunciar.", "Tell us a bit more about what you want to advertise."); return repintar(); }
    N.cargando = true; repintar();
    try {
      const mo = numero(N.monto), di = Math.round(numero(N.dias));
      const r = await panel({ accion: "ad_preparar", pedido: N.pedido, ...(N.marca ? { marca: N.marca } : {}), ...(conBorrador ? { respuestas: respuestasN(), ...(mo > 0 ? { presupuesto_usd: mo } : {}), ...(di >= 1 ? { dias: di } : {}), ...(N.inicio ? { inicio: N.inicio } : {}) } : {}) });
      const b = r.borrador || {}, antes = N.pieza;
      N = { ...N, r, resp: [], marca: b.marca || N.marca || "", texto: b.texto || "", publico: b.publico?.texto || "", publicoObj: b.publico || {}, titulo: b.titulo || "", objetivo: b.objetivo || "mensajes", destino: b.destino || "whatsapp", monto: b.presupuesto_usd ?? (conBorrador ? N.monto : ""), dias: b.dias ?? (conBorrador ? N.dias : ""), inicio: b.inicio || (conBorrador ? N.inicio : "") || "" };
      // La pieza: se conserva la elegida si sigue en la lista; si no, la primera foto de Archivos de la marca (o la primera pieza).
      const sigue = antes && (antes.tipo === "pieza" ? r.piezas : r.archivos || []).some((x) => x.id === antes.id);
      N.pieza = sigue ? antes : (r.archivos || [])[0] ? { tipo: "foto", id: r.archivos[0].id, ia: false } : (r.piezas || [])[0] ? { tipo: "pieza", id: r.piezas[0].id } : null;
    } catch (x) { N.error = CWError.texto(x); }
    N.cargando = false; repintar();
  }
  async function crearN() {
    guardaN(); N.error = null;
    const mo = numero(N.monto), di = Math.round(numero(N.dias)), pr = N.r?.presupuesto || {};
    const marcas = typeof Marcas !== "undefined" && Marcas.varias() ? Marcas.lista() : [];
    if (marcas.length && !N.marca) N.error = t("Elige la marca del ad.", "Pick the ad's brand.");
    else if ((N.texto || "").trim().length < 10) N.error = t("El texto del ad es muy corto.", "The ad copy is too short.");
    else if (!(mo > 0)) N.error = tt("Falta el monto: ¿cuánto quieres invertir en total?", "Falta el monto: ¿cuánto quiere invertir en total?", "The amount is missing: how much do you want to invest in total?");
    else if (!(di >= 1 && di <= 30)) N.error = tt("Pon cuántos días corre (de 1 a 30).", "Ponga cuántos días corre (de 1 a 30).", "Enter how many days it runs (1 to 30).");
    else if (pr.tope != null && mo > Number(pr.restante)) N.error = t(`Pasa lo que queda del mes: quedan ${usd(pr.restante)} de ${usd(pr.tope)}.`, `Over what's left this month: ${usd(pr.restante)} of ${usd(pr.tope)} left.`);
    if (N.error) return repintar();
    N.cargando = N.creando = true; repintar();
    const pz = N.pieza, marca = N.marca, pedido = N.r?.pedido || N.pedido, resp = respuestasN();
    try {
      const r = await panel({ accion: "ad_crear", pedido, respuestas: resp, marca, titulo: N.titulo, texto: N.texto.trim(), texto_base: N.r?.borrador?.texto || "", publico: { ...(N.publicoObj || {}), texto: (N.publico || "").trim() }, objetivo: N.objetivo, destino: N.destino,
        presupuesto_usd: mo, dias: di, ...(N.inicio ? { inicio: N.inicio } : {}), ...(pz?.tipo === "pieza" ? { post_id: pz.id } : pz?.tipo === "foto" ? { medio_id: pz.id } : {}) });
      N = null; resaltar = r.id; await cargar();
      toast(tt("Listo: tu ad quedó por aprobar. No se gastó nada.", "Listo: su ad quedó por aprobar. No se gastó nada.", "Done: your ad awaits approval. Nothing was spent."));
      repintar();
      // Con una foto de Archivos, su pieza se arma por el camino de «Crear un post» y queda unida al ad (el servidor la une).
      if (pz?.tipo === "foto" && typeof Crear !== "undefined") piezaDelAd(r.id, pz, marca, [pedido, ...resp.map((x) => x.respuesta)].join(". "));
    } catch (x) { N.cargando = N.creando = false; N.error = CWError.texto(x); repintar(); }
  }
  async function piezaDelAd(adId, pz, marca, descripcion) {
    try {
      const r = await Crear.mc({ accion: "crear_post", descripcion, modo: pz.ia ? "ia" : "propio", medios: pz.ia ? [] : [pz.id], producto: pz.id, productos: [pz.id], formato: "post", marca: marca || null, ad: adId, desde: "ad", ...(pz.ia ? {} : { plantilla: true }) });
      if (r.imagen) { window.refrescarCreditos?.(); toast(tt("Armando la imagen nueva de tu ad. Puede tardar un par de minutos.", "Armando la imagen nueva de su ad. Puede tardar un par de minutos.", "Building your ad's new image. It can take a couple of minutes."));
        for (let i = 0; i < 60; i++) { await new Promise((ok) => setTimeout(ok, 5000)); let e2; try { e2 = await Crear.mc({ accion: "crear_estado", imagen: r.imagen }); } catch (x) { continue; }
          if (e2.estado === "en_cola") { window.marcarNueva?.(e2.post, marca); break; }
          if (e2.estado === "descartada" || e2.estado === "error") { toast(tt("La imagen nueva no pasó el control (no se cobra). Tu ad sigue por aprobar con la foto de Archivos.", "La imagen nueva no pasó el control (no se cobra). Su ad sigue por aprobar con la foto de Archivos.", "The new image didn't pass the check (not charged). Your ad still awaits approval with the photo from Files.")); return; } }
      } else if (r.post) { if (r.estado === "preparando") await Crear.esperarPost(r.post); window.marcarNueva?.(r.post, marca); }
      if (typeof D !== "undefined") D.posts = null;
      await cargar(); repintar();
    } catch (x) { toast(tt("Tu ad quedó por aprobar con la foto de Archivos; su pieza no se pudo armar: ", "Su ad quedó por aprobar con la foto de Archivos; su pieza no se pudo armar: ", "Your ad awaits approval with the photo from Files; its piece could not be built: ") + CWError.texto(x)); }
  }
  function enlazarCrear() {
    const bc = $("#adsCrear"); if (bc) bc.onclick = () => { abrirCrear(); repintar(); setTimeout(() => { const el = $("#adnPedido"); if (el) { el.scrollIntoView({ block: "center", behavior: "smooth" }); el.focus({ preventScroll: true }); } }, 30); };
    if (!N) return;
    const cerrar = () => { N = null; repintar(); };
    ["#adnCerrar", "#adnCerrar2"].forEach((q) => { const b = $(q); if (b) b.onclick = cerrar; });
    const pp = $("#adnPreparar"); if (pp) pp.onclick = () => prepararN(false);
    const pa = $("#adnActualizar"); if (pa) pa.onclick = () => prepararN(true);
    const po = $("#adnOtra"); if (po) po.onclick = () => { guardaN(); N = { pedido: N.pedido, marca: N.marca, cargando: false, error: null, r: null }; repintar(); };
    const cr = $("#adnCrear"); if (cr) cr.onclick = crearN;
    // Al cambiar de marca con el borrador abierto se vuelve a preparar (cambian el presupuesto, las piezas y las fotos).
    $$("[data-adn-marca]").forEach((b) => (b.onclick = () => { guardaN(); const antes = N.marca; N.marca = b.dataset.adnMarca; if (N.r && N.marca !== antes) { N.pieza = null; prepararN(true); } else repintar(); }));
    $$("[data-adn-pz]").forEach((b) => (b.onclick = () => { guardaN(); const [tipo, id] = b.dataset.adnPz.split(":"); N.pieza = N.pieza && N.pieza.tipo === tipo && N.pieza.id === Number(id) ? null : { tipo, id: Number(id), ia: false }; repintar(); }));
    $$("[data-adn-ia]").forEach((b) => (b.onclick = () => { guardaN(); if (N.pieza) N.pieza.ia = b.dataset.adnIa === "1"; repintar(); }));
    const tp = $("#adnPedido"); if (tp) tp.oninput = () => { N.pedido = tp.value; };
    $$("[data-adn-resp]").forEach((i) => (i.oninput = guardaN));
    const f = $("#adnForm"); if (f) { f.oninput = guardaN; f.onsubmit = (e) => e.preventDefault(); ["monto", "dias", "inicio"].forEach((k) => { f[k].onchange = () => { guardaN(); N.error = null; repintar(); }; }); }
  }

  const repintar = () => { if ((location.hash || "").startsWith("#/ads")) pintar(); };
  async function hacer(b, cuerpo, ok) { const fin = ocupado(b, ""); try { const r = await panel(cuerpo); await cargar(); abierto = null; if (ok) toast(typeof ok === "function" ? ok(r) : ok); repintar(); return r; } catch (x) { fin(); toast(CWError.texto(x)); return null; } }
  function enlazar() {
    enlazarCrear();
    // (A2) Tocar la imagen o la tarjeta abre el detalle (no al tocar un botón, un enlace, un campo o «Ver el texto del ad»).
    $$("[data-ad-ver]").forEach((b) => (b.onclick = () => abrirDet(Number(b.dataset.adVer), b)));
    $$(".ad-toca").forEach((el) => (el.onclick = (e) => { if (e.target.closest("button,a,input,select,textarea,label,summary,form,details")) return; if (window.getSelection && String(window.getSelection()).length) return;
      const id = Number(el.dataset.ad || el.dataset.adDesc); abrirDet(id, el.querySelector("[data-ad-ver]")); }));
    if (DET) pintarDet();
    if (resaltar) { const el = $("#ad-" + resaltar); if (el) el.scrollIntoView({ block: "center", behavior: "smooth" }); resaltar = null; }
    $$("[data-ads-ir]").forEach((b) => (b.onclick = (e) => { e.preventDefault(); const s = $("#ads-" + b.dataset.adsIr); if (!s) return; const d = s.querySelector("details"); if (d) d.open = true; s.scrollIntoView({ block: "start", behavior: "smooth" }); }));
    $$("[data-ads-tope]").forEach((f) => (f.onsubmit = (e) => { e.preventDefault(); const v = f.querySelector("input").value; hacer(f.querySelector("button"), { accion: "ads_presupuesto", marca: f.dataset.adsTope, mensual_usd: v }, t("Listo: presupuesto guardado.", "Done: budget saved.")); }));
    const pr = $("#adsProponer"); if (pr) pr.onclick = () => hacer(pr, { accion: "ads_proponer", ...(marcaAct() != null ? { marca: marcaAct() } : {}) }, (r) =>
      r.creados ? t(`Listo: ${r.creados} ${r.creados === 1 ? "ad por aprobar" : "ads por aprobar"}.`, `Done: ${r.creados} ${r.creados === 1 ? "ad" : "ads"} to approve.`)
        : r.motivo === "sin_tope" ? tt("Primero pon el presupuesto del mes.", "Primero ponga el presupuesto del mes.", "Set the monthly budget first.")
        : r.motivo === "sin_resto" ? t("Ya no queda presupuesto este mes.", "There's no budget left this month.")
        : t("Todavía no hay piezas aprobadas que convenga pautar. Aprueba algunas y vuelve a intentar.", "No approved pieces worth promoting yet. Approve some and try again."));
    $$("[data-ad-aprobar]").forEach((b) => (b.onclick = () => hacer(b, { accion: "ad_aprobar", id: Number(b.dataset.adAprobar) }, t("Aprobado: listo para lanzar. No se gastó nada.", "Approved: ready to launch. Nothing was spent."))));
    $$("[data-ad-descartar]").forEach((b) => (b.onclick = () => hacer(b, { accion: "ad_descartar", id: Number(b.dataset.adDescartar) }, t("Descartado.", "Discarded."))));
    $$("[data-ad-editar]").forEach((b) => (b.onclick = () => { abierto = Number(b.dataset.adEditar); repintar(); }));
    $$("[data-ad-cerrar]").forEach((b) => (b.onclick = () => { abierto = null; repintar(); }));
    $$("[data-ad-form]").forEach((f) => (f.onsubmit = (e) => { e.preventDefault(); const id = Number(f.dataset.adForm), a = (A.ads || []).find((x) => x.id === id) || {}, c = { accion: "ad_editar", id };
      const tx = f.texto.value.trim(), pu = f.publico.value.trim(), mo = Number(f.monto.value), di = Number(f.dias.value), ob = f.objetivo.value, de = f.destino.value, ini = f.inicio.value;
      if (tx !== a.texto) c.texto = tx; if (pu !== (a.publico?.texto || "")) c.publico = pu; if (mo !== Number(a.presupuesto_usd)) c.presupuesto_usd = mo; if (di !== a.dias) c.dias = di;
      if (ob !== (a.objetivo || "")) c.objetivo = ob; if (de !== (a.destino || "")) c.destino = de; if (ini !== (a.inicio || "")) c.inicio = ini;
      if (Object.keys(c).length === 2) { abierto = null; return repintar(); }
      hacer(f.querySelector("button[type=submit]"), c, (r) => (r.volvio ? t("Guardado. Volvió a «Por aprobar».", "Saved. It went back to “To approve”.") : t("Guardado.", "Saved."))); }));
    // (9-dic) Lanzar EN PAUSA: pide escribir el monto en ese momento. Se crea en Meta apagado; se enciende en Ads Manager.
    $$("[data-ad-lanzar]").forEach((b) => (b.onclick = async () => { const a = (A.ads || []).find((x) => x.id === Number(b.dataset.adLanzar)); if (!a) return;
      const v = await window.preguntar({ titulo: t("Lanzar en pausa", "Launch paused"), cuerpo: `<p>${tt(`Se crea en tu cuenta de anuncios de Meta (${esc(A.conexion?.cuenta || "")}), <b>apagado</b>. No gasta nada hasta que lo enciendas en Ads Manager.`, `Se crea en su cuenta de anuncios de Meta (${esc(A.conexion?.cuenta || "")}), <b>apagado</b>. No gasta nada hasta que lo encienda en Ads Manager.`, `It's created in your Meta ad account (${esc(A.conexion?.cuenta || "")}), <b>turned off</b>. It spends nothing until you turn it on in Ads Manager.`)}</p>
        <p>${t(`Encendido, gasta como máximo ${usd(a.presupuesto_usd)} en ${a.dias} días.`, `Once on, it spends at most ${usd(a.presupuesto_usd)} over ${a.dias} days.`)}</p><label>${tt("Escribe el monto para confirmar", "Escriba el monto para confirmar", "Type the amount to confirm")}<input class="campo" id="adConfirmo" type="number" inputmode="decimal" step="0.01" min="0" placeholder="${esc(String(a.presupuesto_usd))}"></label>`,
        botones: [{ texto: t("Cancelar", "Cancel"), valor: "cancelar" }, { texto: t("Crear en Meta, apagado", "Create in Meta, turned off"), valor: "si", pri: true }] });
      if (v !== "si") return;
      const fin = ocupado(b, t("Creando en Meta…", "Creating in Meta…"));
      try { const r = await panel({ accion: "ad_lanzar", id: a.id, confirmo: $("#adConfirmo")?.value }); await cargar(); repintar();
        await window.preguntar({ titulo: t("Creado en Meta, apagado", "Created in Meta, turned off"), cuerpo: `<p>${esc(r.mensaje || "")}</p>${r.enlace ? `<p><a class="btn pri" href="${esc(r.enlace)}" target="_blank" rel="noopener">${t("Abrir en Ads Manager", "Open in Ads Manager")}</a></p>` : ""}`, botones: [{ texto: t("Listo", "Done"), valor: "ok", pri: true }] });
      } catch (x) { fin(); const fl = x?.datos?.falta || [];
        if (fl.length) await window.preguntar({ titulo: t("Todavía no se puede crear", "It can't be created yet"), cuerpo: `<p>${esc(CWError.texto(x))}</p><ul>${fl.map((y) => `<li>${esc(y)}</li>`).join("")}</ul>`, botones: [{ texto: t("Entendido", "Got it"), valor: "ok", pri: true }] });
        else toast(CWError.texto(x));
        await cargar(); repintar(); } }));
    const lr = $("#adsLeer"); if (lr) lr.onclick = () => leerSolo(true, lr);
  }
  // Un aviso de la campana trae el ad: se resalta al llegar.
  const ir = (id) => { resaltar = Number(id) || null; if (resaltar && !(A?.ads || []).some((x) => x.id === resaltar)) A = null; };
  // Se creó o cambió algo desde otra pantalla (p. ej. un post pedido como ad): lo guardado ya no vale, se vuelve a pedir al entrar.
  const viejo = () => { A = null; };
  // (E5b, 10-dic) «Proponer como ad» desde Competencia: abre «Crear un ad» con el pedido escrito (no prepara ni crea nada solo).
  const pedir = (texto, marca) => { N = { pedido: String(texto || "").slice(0, 1000), marca: marca || marcaAct() || "", cargando: false, error: null, r: null }; };
  return { cargar, vista, enlazar, restante, ir, viejo, pedir, datos: () => (A && !A.error ? A : null) };
})();

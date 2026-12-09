/* «Ads» de Studio (Fase 7 · 4-dic-2026, puntos 19 a 21). Por marca: el presupuesto del mes (lo pone la persona dueña), lo
   aprobado, lo que queda, lo usado y los resultados. Los ads por aprobar salen de lo que dice la gente y del Mercado, con su
   porqué, su público, el texto revisado y un monto dentro del tope. Aprobar NO lanza nada: deja el ad «listo para lanzar».
   Lanzar está apagado y dice qué falta. Lo gastado y los resultados dicen «Sin conectar» hasta que Meta apruebe: no se inventan.
   (8-dic) El ciclo completo de un ad: por aprobar → listo para lanzar → en circulación → pausado → terminado (y descartado, con
   su motivo). Cada ad dice su objetivo, a dónde llega la persona, sus fechas y su presupuesto diario × días. En una cuenta en
   modo demo, los ads de EJEMPLO muestran resultados inventados marcados «ejemplo» (nunca son gasto real) y lo usado cuenta en
   la barra del mes. Textos de usted si la cuenta lo pide (config.trato = 'usted').
   El tope lo cuida el servidor (y la base); aquí solo se avisa antes. Usa los ayudantes de app.js (panel, marco, t, esc, toast). */
"use strict";
const Ads = (() => {
  let A = null, abierto = null, resaltar = null;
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
  const ORIGEN = () => ({ sentimiento: [t("Tu gente", "Your people"), "gente"], mercado: [t("Mercado", "Market"), "mercado"], crear: [t("Tu pedido", "Your request"), "tuyo"] });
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

  async function cargar() { try { A = await panel({ accion: "ads_ver" }); } catch (x) { A = { error: CWError.texto(x) }; } }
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
      sec("por_aprobar", t("Por aprobar", "To approve"), por, "", A.puedo?.editar ? `<button class="btn chico" type="button" id="adsProponer">${Piezas.ico("chispa")} ${t("Proponer ads", "Suggest ads")}</button>` : "") + `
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
          <dl class="ad-kpi"><div><dt>${t("Gastado", "Spent")}</dt><dd>${f.gastado_usd != null ? usd(f.gastado_usd) : ej ? `${usd(ej.gasto_usd)} ${EJ()}` : `<span class="sin">${t("Sin conectar", "Not connected")}</span>`}</dd></div>
            <div><dt>${t("En circulación", "Running")}</dt><dd>${f.activos}</dd></div><div><dt>${t("Por aprobar", "To approve")}</dt><dd>${f.por_aprobar}</dd></div>
            <div><dt>${t("Resultados", "Results")}</dt><dd>${res != null ? `${esc(res)} ${EJ()}` : f.resultados ? esc(f.resultados) : `<span class="sin">${t("Sin conectar", "Not connected")}</span>`}</dd></div></dl>
          ${f.nota ? `<p class="ad-nota">${Piezas.ico("enlace")} <span>${esc(f.nota)}</span></p>` : ""}</div>`; }).join("") || `<div class="vacio">${t("No hay marcas que mostrar.", "No brands to show.")}</div>`}</div>
      <p class="ayuda ad-con">${Piezas.ico("enchufe")} ${esc(A.conexion?.motivo || "")} ${t("Lo gastado y los resultados reales aparecen cuando se conecte. No inventamos números.", "Real spend and results show up once connected. We don't make up numbers.")}</p></div>`;
  }

  function vLanzar() {
    const f = A.lanzar?.falta || [];
    return f.length ? `<div class="aviso info ad-falta"><b>${t("Lanzar está apagado. Falta:", "Launching is off. Still needed:")}</b><ul>${f.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div>` : "";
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
      : a.estado === "listo" ? `<button class="btn chico pri" type="button" data-ad-lanzar="${a.id}" ${(A.lanzar?.falta || []).length || a.demo ? `disabled aria-disabled="true" title="${esc(a.demo ? t("Es un ad de ejemplo: no se lanza.", "It's a sample ad: it doesn't launch.") : tt("Lanzar está apagado: mira qué falta arriba.", "Lanzar está apagado: mire qué falta arriba.", "Launching is off: see what's missing above."))}"` : ""}>${Piezas.ico("megafono")} ${t("Lanzar", "Launch")}</button>` : "";
    const texto = `<div class="ad-tx">${marcarConf(a.texto)}</div>`;
    return `<article class="tarjeta ad ad-${esc(a.estado)} ${resaltar === a.id ? "dw-aqui" : ""}" id="ad-${a.id}" data-ad="${a.id}" data-estado="${esc(a.estado)}">
      ${a.imagen ? `<img class="ad-img" src="${esc(a.imagen)}" alt="" loading="lazy">` : `<div class="ad-img sin" aria-hidden="true">${Piezas.ico("megafono")}</div>`}
      <div class="ad-c"><div class="ad-tags"><span class="pz-or pz-or-${ok}">${Piezas.ico(ok)}${esc(on)}</span>${typeof Marcas !== "undefined" ? Marcas.etiqueta(a.marca) : ""}<span class="pill ${clEt} ad-et">${esc(nomEt)}</span>${a.demo ? EJ() : ""}</div>
        <h3>${esc(a.titulo)}</h3>
        ${vPieza(a)}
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
    return `<article class="ad-desc" id="ad-${a.id}" data-ad-desc="${a.id}">${a.imagen ? `<img class="ad-img" src="${esc(a.imagen)}" alt="" loading="lazy">` : `<div class="ad-img sin" aria-hidden="true">${Piezas.ico("megafono")}</div>`}
      <div class="ad-c"><div class="ad-tags">${typeof Marcas !== "undefined" ? Marcas.etiqueta(a.marca) : ""}<span class="pill mal ad-et">${t("Descartado", "Discarded")}</span>${a.demo ? EJ() : ""}</div>
        <h3>${esc(a.titulo)}</h3>${vPieza(a)}
        <p><b>${t("Motivo", "Reason")}:</b> ${a.descarte_motivo ? esc(a.descarte_motivo) : `<span class="ayuda">${t("Sin motivo escrito.", "No reason written.")}</span>`}</p>
        <p class="ayuda">${a.descartado_por ? `${t("Lo descartó", "Discarded by")} ${esc(a.descartado_por)} · ` : ""}${t("Iba a ser", "It would have been")} ${usd(a.presupuesto_usd)}${a.inicio ? ` ${esc(rango(a.inicio, a.fin))}` : ""}</p></div></article>`;
  }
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

  const repintar = () => { if ((location.hash || "").startsWith("#/ads")) pintar(); };
  async function hacer(b, cuerpo, ok) { const fin = ocupado(b, ""); try { const r = await panel(cuerpo); await cargar(); abierto = null; if (ok) toast(typeof ok === "function" ? ok(r) : ok); repintar(); return r; } catch (x) { fin(); toast(CWError.texto(x)); return null; } }
  function enlazar() {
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
    // Lanzar: aunque el botón se habilite algún día, pide escribir el monto en ese momento. Hoy el servidor responde qué falta.
    $$("[data-ad-lanzar]").forEach((b) => (b.onclick = async () => { const a = (A.ads || []).find((x) => x.id === Number(b.dataset.adLanzar)); if (!a) return;
      const v = await window.preguntar({ titulo: t("Lanzar este ad", "Launch this ad"), cuerpo: `<p>${t(`Se gastarán hasta ${usd(a.presupuesto_usd)} en ${a.dias} días.`, `Up to ${usd(a.presupuesto_usd)} will be spent over ${a.dias} days.`)}</p><label>${tt("Escribe el monto para confirmar", "Escriba el monto para confirmar", "Type the amount to confirm")}<input class="campo" id="adConfirmo" type="number" inputmode="decimal"></label>`,
        botones: [{ texto: t("Cancelar", "Cancel"), valor: "cancelar" }, { texto: t("Lanzar", "Launch"), valor: "si", pri: true }] });
      if (v !== "si") return; try { await panel({ accion: "ad_lanzar", id: a.id, confirmo: $("#adConfirmo")?.value }); } catch (x) { toast(CWError.texto(x)); } }));
  }
  // Un aviso de la campana trae el ad: se resalta al llegar.
  const ir = (id) => { resaltar = Number(id) || null; if (resaltar && !(A?.ads || []).some((x) => x.id === resaltar)) A = null; };
  // Se creó o cambió algo desde otra pantalla (p. ej. un post pedido como ad): lo guardado ya no vale, se vuelve a pedir al entrar.
  const viejo = () => { A = null; };
  return { cargar, vista, enlazar, restante, ir, viejo, datos: () => (A && !A.error ? A : null) };
})();

// Lo esencial del panel (F · 11-dic-2026, pedido de Matías: «el panel de Conversaciones es agobiante, es demasiada información»).
// Al entrar, «Resumen» muestra tres cosas y nada más:
//   1) cómo se siente la gente: el índice, en palabras («Bien»), su tendencia contra el periodo anterior y de qué se compone;
//   2) lo que pide atención ahora: quejas graves sin resolver, personas que esperan al equipo, quejas abiertas, interesados nuevos;
//   3) lo que funcionó: el mejor comentario, lo que más gusta, quiénes quieren comprar y «Hacer contenido con esto».
// Todo lo demás (las familias, las gráficas, por marca, temas, interesados, ideas de contenido, las cifras, el piloto automático y la
// lectura de la semana) sigue en la misma página, plegado en filas que se abren con un toque. No se borró nada: cada bloque conserva
// su id y lo pinta el mismo código de siempre. Lo que cada persona deja abierto se recuerda en su navegador.
// Sirve para cualquier cuenta: un bloque sin datos o de un módulo apagado no muestra su fila (escucha/esencial.css).
// Este archivo solo define funciones: usa el estado y las utilidades de la página (S, F, msgsF, casosF, familias, ico, esc…).
"use strict";

const ES = { html: "", listo: false };
const ES_CLAVE = "escucha-plegados";
const esFilas = () => [...document.querySelectorAll("#esMas details.es-pl")];
function esLeer() { try { const v = JSON.parse(localStorage.getItem(ES_CLAVE) || "[]"); return Array.isArray(v) ? v : []; } catch (e) { return []; } }
function esGuardar() { try { localStorage.setItem(ES_CLAVE, JSON.stringify(esFilas().filter((d) => d.open).map((d) => d.dataset.pl))); } catch (e) { /* sin almacenamiento: no se recuerda */ } }
function esBotonTodo() { const b = document.getElementById("esTodo"); if (!b) return; const visibles = esFilas().filter((d) => d.getClientRects().length), todas = visibles.length > 0 && visibles.every((d) => d.open); b.textContent = todas ? "Plegar todo" : "Abrir todo"; b.setAttribute("aria-expanded", String(todas)); }
// Abre un bloque plegado (y, si se pide, lo trae a la vista). Lo usan las tarjetas de arriba, la guía y «llévame».
function esAbrir(k, traer) {
  const d = document.querySelector(`#esMas details.es-pl[data-pl="${k}"]`); if (!d) return null;
  if (!d.open) d.open = true;
  if (traer) setTimeout(() => { try { d.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth" }); } catch (e) { d.scrollIntoView(); } }, 60);
  return d;
}
// Si lo que se busca (un selector) está dentro de un bloque plegado, lo abre.
function esMostrar(sel) { let el = null; try { el = document.querySelector(sel); } catch (e) { return; } const d = el && el.closest("details.es-pl"); if (d && !d.open) d.open = true; }
function esIniciar() {
  if (ES.listo) return; ES.listo = true;
  const abiertos = new Set(esLeer());
  for (const d of esFilas()) { if (abiertos.has(d.dataset.pl)) d.open = true; d.addEventListener("toggle", () => { esGuardar(); esBotonTodo(); }); }
  document.getElementById("esTodo")?.addEventListener("click", () => { const visibles = esFilas().filter((d) => d.getClientRects().length), abrir = !visibles.every((d) => d.open); for (const d of visibles) d.open = abrir; esGuardar(); esBotonTodo(); });
  esBotonTodo();
}

// ---------- Las tres tarjetas ----------
const esBanda = (i) => (i == null ? { t: "Sin datos todavía", c: "nada" } : i >= 75 ? { t: "Muy bien", c: "bien" } : i >= 62 ? { t: "Bien", c: "bien" } : i > 45 ? { t: "Regular", c: "medio" } : { t: "Necesita atención", c: "mal" });
const esAntes = () => (S.dias === 1 ? "ayer" : S.dias === 7 ? "la semana anterior" : "el periodo anterior");
const esN = (n, uno, varios) => `<b class="num">${fmt(n)}</b> ${n === 1 ? uno : varios}`;
// El índice día por día (o por hora, en «Hoy»), como una línea chica sin números.
function esLinea(ms, r) {
  const claves = typeof clavesPeriodo === "function" ? clavesPeriodo(r) : [], g = new Map(claves.map((k) => [k, []]));
  for (const m of ms) { if (m.p == null) continue; const l = g.get(S.dias === 1 ? String(m._h) : m._dia); if (l) l.push(m.p); }
  const pts = claves.map((k, i) => [i, g.get(k)]).filter(([, l]) => l.length).map(([i, l]) => [i, l.reduce((a, b) => a + b, 0) / l.length]);
  if (pts.length < 3) return "";
  // La línea muestra la forma (sube o baja), no el valor: se ajusta a su propio rango, con un mínimo de 16 puntos para no exagerar cambios chicos.
  const vs = pts.map((p) => p[1]), medio = (Math.max(...vs) + Math.min(...vs)) / 2, mitad = Math.max(8, (Math.max(...vs) - Math.min(...vs)) / 2), lo = medio - mitad, hi = medio + mitad;
  const W = 220, H = 44, x = (i) => 4 + (W - 8) * (claves.length > 1 ? i / (claves.length - 1) : 0), y = (v) => 6 + (H - 14) * (1 - (v - lo) / (hi - lo));
  const d = pts.map(([i, v], n) => (n ? "L" : "M") + x(i).toFixed(1) + " " + y(v).toFixed(1)).join(" "), u = pts[pts.length - 1];
  return `<svg class="es-linea" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><path d="${d} L${x(u[0]).toFixed(1)} ${H} L${x(pts[0][0]).toFixed(1)} ${H} Z" class="a"/><path d="${d}" class="l"/><circle cx="${x(u[0]).toFixed(1)}" cy="${y(u[1]).toFixed(1)}" r="3.4" class="p"/></svg>`;
}
function esSentir(r) {
  const m = msgsF(null, r), ind = indiceDe(m), indP = indiceDe(msgsF(null, r, true)), b = esBanda(ind), n = m.filter((x) => x.p != null).length;
  const dv = ind != null && indP != null ? ind - indP : null;
  const tend = dv == null ? "" : Math.abs(dv) < 2 ? { t: `Igual que ${esAntes()}`, c: "", i: "=" } : dv > 0 ? { t: `Mejor que ${esAntes()}`, c: "sube", i: "▲" } : { t: `Peor que ${esAntes()}`, c: "baja", i: "▼" };
  const R = 50, C = 2 * Math.PI * R, arco = ind == null ? 0 : Math.max(0.02, ind / 100) * C;
  const { o, total } = familias(r), orden = ["promotor", "compra", "interes", "neutra", "queja"].filter((k) => o[k].n);
  const pct = (k) => Math.round(o[k].n / (total || 1) * 100);
  return `<section class="caja es-t es-sentir ${b.c}" aria-label="Cómo se siente tu gente">
    <h2>Cómo se siente tu gente</h2>
    <div class="es-s1">
      <div class="es-aro" role="img" aria-label="${esc(ind == null ? "Índice de sentimiento: sin datos todavía" : `Índice de sentimiento: ${ind} de 100`)}"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="${R}" class="f"/>${ind == null ? "" : `<circle cx="60" cy="60" r="${R}" class="v" stroke-dasharray="${arco.toFixed(1)} ${(C - arco).toFixed(1)}" transform="rotate(-90 60 60)"/>`}</svg><span><b class="num">${ind ?? "—"}</b><small>de 100</small></span></div>
      <div class="es-s2"><strong class="es-banda">${b.t}</strong>
        ${tend ? `<span class="es-tend ${tend.c}" title="${esc(`${dv > 0 ? "+" : ""}${dv} ${Math.abs(dv) === 1 ? "punto" : "puntos"}`)}"><i aria-hidden="true">${tend.i}</i> ${tend.t}</span>` : ""}
        ${esLinea(m, r)}
        ${n && n < 30 ? `<small class="es-poco">Son pocos mensajes: puede cambiar rápido</small>` : ""}</div>
    </div>
    ${total ? `<div class="es-fams" aria-hidden="true">${orden.map((k) => `<i data-fam="${k}" style="flex:${o[k].n} 1 0;--c:${FAM[k].c}" title="${esc(`${FAM[k].n}: ${pct(k)} %`)}"></i>`).join("")}</div>
    <div class="es-ley" role="group" aria-label="De qué se compone">${orden.map((k) => `<button type="button" data-fam="${k}" style="--c:${FAM[k].c}" title="${esc(`${FAM[k].n}: ${pct(k)} %`)}"><i aria-hidden="true"></i>${esc(FAM[k].n)}</button>`).join("")}</div>` : `<p class="es-vacio">Cuando lleguen mensajes, aquí se ve cómo se sienten.</p>`}
    <button type="button" class="lnk es-calc" data-calculo>¿Cómo se calcula?</button>
  </section>`;
}
function esAtencion(r) {
  const tiempo = (c) => (typeof hace === "function" ? hace(c._ts) : "");
  const abiertos = casosF(null, r).filter((c) => c.estado !== "resuelto").sort((a, b) => b._ts - a._ts), graves = abiertos.filter((c) => c.prioridad === "alta"), otras = abiertos.length - graves.length;
  const esperan = (typeof traspasosF === "function" ? traspasosF(r) : []).filter((c) => c.estado === "abierto").sort((a, b) => b._ts - a._ts);
  const nuevos = S.cuenta?.config?.modulos?.interesados ? [...(S.ints || new Map()).values()].filter((o) => o._ts >= r.a && o._ts < r.b && (S.demo || !o.d) && o.estado === "nuevo" && (!F.marca.size || F.marca.has(marcaDe(o.z, o._ts)))).length : 0;
  const filas = [];
  if (graves.length) filas.push({ c: "grave", i: "alerta", t: esN(graves.length, "queja grave sin resolver", "quejas graves sin resolver"), ir: "graves" });
  if (esperan.length) filas.push({ c: "espera", i: "persona", t: esN(esperan.length, "persona espera a tu equipo", "personas esperan a tu equipo"), ir: "atender" });
  if (otras > 0) filas.push({ c: "abierta", i: "megafono", t: graves.length ? `y ${esN(otras, "queja más", "quejas más")}` : esN(otras, "queja abierta", "quejas abiertas"), ir: "abiertos" });
  if (nuevos && filas.length < 3) filas.push({ c: "nuevo", i: "carrito", t: esN(nuevos, "interesado nuevo sin asesor", "interesados nuevos sin asesor"), ir: "ventas" });
  const top = graves[0] || esperan[0] || abiertos[0];
  const marca = top && (MZ.size || top.marca) && marcaCaso(top) !== SIN_MARCA ? marcaCaso(top) : "";
  return `<section class="caja es-t es-atencion${graves.length ? " grave" : filas.length ? "" : " ok"}" aria-label="Pide tu atención">
    <h2>Pide tu atención</h2>
    ${filas.length ? `<div class="es-filas">${filas.slice(0, 3).map((f) => `<button type="button" class="es-fila ${f.c}" data-es-ir="${f.ir}"><span class="ic" aria-hidden="true">${ico(f.i)}</span><span class="tx">${f.t}</span><span class="fl" aria-hidden="true">${ico("flecha")}</span></button>`).join("")}</div>
      ${top ? `<button type="button" class="es-caso" data-caso="${top.id}"><small>Lo más urgente${marca ? ` · ${esc(marca)}` : ""} · ${esc(tiempo(top))}</small><span data-nt>${esc(top.resumen || "(sin resumen)")}</span></button>` : ""}`
    : `<div class="es-ok"><span class="ic" aria-hidden="true">${ico("check")}</span><strong>Todo al día</strong><p>Nada espera tu respuesta ahora.</p></div>`}
  </section>`;
}
// La idea de contenido que sale de lo que felicitan (la misma lista de «De lo que dicen a contenido»).
const esIdeaElogio = () => (typeof IDEAS !== "undefined" && Array.isArray(IDEAS) ? IDEAS.find((x) => x.tipo === "elogio") : null) || null;
function esFunciono(r) {
  const m = msgsF(null, r), buenos = m.filter((x) => x.p != null && x.p >= 70 && x.x && x.x.length > 18).sort((a, b) => b.p - a.p || b._ts - a._ts);
  // Si la idea del elogio es de una marca, el comentario que se cita es de esa marca: el botón de abajo habla de «esto».
  const mi = esIdeaElogio()?.marca || "", cita = (mi && buenos.find((x) => (x.b || marcaDe(x.z, x._ts)) === mi)) || buenos[0];
  const gusta = {}; for (const x of m) if (x.k === "felicitacion" && x.m && x.m !== "saludo u otro") gusta[x.m] = (gusta[x.m] || 0) + 1;
  const tema = Object.entries(gusta).sort((a, b) => b[1] - a[1])[0];
  const compran = new Set(m.filter((x) => x.ic).map((x) => x.z)).size;
  const idea = esIdeaElogio(), hayIdeas = typeof IDEAS !== "undefined" && IDEAS.length > 0;
  const marca = cita && MZ.size ? (cita.b || marcaDe(cita.z, cita._ts)) : "";
  const nada = !cita && !tema && !compran;
  return `<section class="caja es-t es-funciono" aria-label="Lo que funcionó">
    <h2>Lo que funcionó</h2>
    ${nada ? `<p class="es-vacio">Todavía no hay comentarios positivos en este periodo.</p>` : `
    ${cita ? `<button type="button" class="es-cita" data-hilo="${cita.i}" title="Ver la conversación"><span data-nt>“${esc(cita.x)}”</span><small>${esc(CANAL[cita.c]?.n ?? cita.c)}${marca && marca !== SIN_MARCA ? ` · ${esc(marca)}` : ""}${cita.d ? " · ejemplo" : ""}</small></button>` : ""}
    <div class="es-chips">${tema ? `<span class="es-chip">${ico("corazon")} <span>Lo que más gusta: <b data-nt>${esc(cap(tema[0]))}</b></span></span>` : ""}
      ${compran ? `<button type="button" class="es-chip" data-fam="compra">${ico("carrito")} <span>${esN(compran, "persona quiere comprar", "personas quieren comprar")}</span></button>` : ""}</div>`}
    ${idea ? `<button type="button" class="btn btn-lima es-hacer" data-es-idea>${ico("chispa")} Hacer contenido con esto</button>` : hayIdeas ? `<button type="button" class="lnk es-ver" data-es-abrir="contenido">Ver ideas de contenido</button>` : ""}
  </section>`;
}
function pintarEsencial(r) {
  const el = document.getElementById("esencial"); if (!el || typeof tab === "undefined" || tab !== "resumen" || !S.cargado) return;
  esIniciar();
  r = r || rangos();
  let html = "";
  try { html = esSentir(r) + esAtencion(r) + esFunciono(r); } catch (e) { console.error(e); return; }   // si algo de esto falla, el resto del panel sigue igual
  if (html !== ES.html) { ES.html = html; el.innerHTML = html; }
  esBotonTodo();
}

document.addEventListener("click", (e) => {
  const t = e.target;
  const ir = t.closest("[data-es-ir]");
  if (ir) {
    const v = ir.dataset.esIr;
    if (v === "graves") { F.estado = new Set(["abierto", "en_proceso"]); F.prio = new Set(["alta"]); irA("casos"); }
    else if (v === "abiertos") { F.estado = new Set(["abierto", "en_proceso"]); irA("casos"); }
    else if (v === "ventas") esAbrir("ventas", true);
    else irA(v);
    return;
  }
  const ab = t.closest("[data-es-abrir]"); if (ab) { esAbrir(ab.dataset.esAbrir, true); return; }
  if (t.closest("[data-es-idea]")) { const x = esIdeaElogio(); if (x && typeof abrirPieza === "function") abrirPieza({ idea: x }); return; }
});

// Inglés (assets/idioma.js, cuando la página lo carga): los textos de este bloque. Lo que escriben los clientes no se traduce.
if (window.CWIdioma && CWIdioma.registrar) CWIdioma.registrar({
  exactos: {
    "Cómo se siente tu gente": "How your people feel", "Pide tu atención": "Needs your attention", "Lo que funcionó": "What worked",
    "Muy bien": "Very good", "Bien": "Good", "Regular": "Fair", "Necesita atención": "Needs attention", "Sin datos todavía": "No data yet", "de 100": "out of 100",
    "Igual que ayer": "Same as yesterday", "Mejor que ayer": "Better than yesterday", "Peor que ayer": "Worse than yesterday",
    "Igual que la semana anterior": "Same as the previous week", "Mejor que la semana anterior": "Better than the previous week", "Peor que la semana anterior": "Worse than the previous week",
    "Igual que el periodo anterior": "Same as the previous period", "Mejor que el periodo anterior": "Better than the previous period", "Peor que el periodo anterior": "Worse than the previous period",
    "Son pocos mensajes: puede cambiar rápido": "Only a few messages: it can change quickly", "Cuando lleguen mensajes, aquí se ve cómo se sienten.": "When messages arrive, this shows how people feel.",
    "De qué se compone": "What it is made of",
    "queja grave sin resolver": "serious complaint unresolved", "quejas graves sin resolver": "serious complaints unresolved", "persona espera a tu equipo": "person is waiting for your team", "personas esperan a tu equipo": "people are waiting for your team",
    "queja abierta": "open complaint", "quejas abiertas": "open complaints", "y": "and", "queja más": "more complaint", "quejas más": "more complaints",
    "interesado nuevo sin asesor": "new lead without an advisor", "interesados nuevos sin asesor": "new leads without an advisor",
    "Todo al día": "All caught up", "Nada espera tu respuesta ahora.": "Nothing is waiting for your reply right now.",
    "Todavía no hay comentarios positivos en este periodo.": "No positive comments in this period yet.", "Ver la conversación": "See the conversation",
    "Lo que más gusta:": "Most liked:", "persona quiere comprar": "person wants to buy", "personas quieren comprar": "people want to buy",
    "Hacer contenido con esto": "Make content from this", "Ver ideas de contenido": "See content ideas", "¿Cómo se calcula?": "How is it calculated?",
    "Más detalle": "More detail", "Abrir todo": "Open all", "Plegar todo": "Collapse all",
    "Sentimiento en detalle": "Sentiment in detail", "Por familia, en el tiempo y por canal": "By family, over time and by channel",
    "Por marca": "By brand", "Cómo va cada marca": "How each brand is doing",
    "De qué hablan": "What they talk about", "Temas, preguntas, quejas por área y horarios": "Topics, questions, complaints by area and hours",
    "Interesados en comprar": "Leads", "De dónde llegan y qué buscan": "Where they come from and what they look for",
    "Ideas de contenido": "Content ideas", "De lo que dicen a contenido y los comentarios de tus redes": "From what they say to content, and your social comments",
    "Todas las cifras": "All the figures", "Conversaciones, quejas, tiempos y opinión": "Conversations, complaints, times and ratings",
    "Piloto automático": "Autopilot", "El asistente decide los casos nuevos": "The assistant decides new cases",
    "Lectura de la semana": "This week's reading", "Un resumen escrito de los últimos 7 días": "A written summary of the last 7 days",
  },
  patrones: [
    [/^Lo más urgente( · .+)?$/, "Most urgent$1"],
    [/^Índice de sentimiento: (\d+) de 100$/, "Sentiment index: $1 out of 100"], [/^Índice de sentimiento: sin datos todavía$/, "Sentiment index: no data yet"],
    [/^(Promotor|Intención de compra|Interés|Neutra|Queja): (\d+) %$/, (_m, f, p) => `${({ Promotor: "Promoter", "Intención de compra": "Buying intent", "Interés": "Interest", Neutra: "Neutral", Queja: "Complaint" })[f]}: ${p}%`],
    [/^([+-]?\d+) puntos?$/, "$1 pts"],
  ],
});

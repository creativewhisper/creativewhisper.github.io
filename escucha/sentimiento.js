// Panel de sentimiento que se entiende (4-dic-2026, Fase 3).
//   · Familias: cada mensaje cae en una de cinco (Promotor, Intención de compra, Interés, Neutra, Queja), calculadas con lo
//     que ya se clasifica. Al tocar una se ven los mensajes exactos, con canal y fecha, cómo cambió en el tiempo y por canal.
//   · La conversación exacta de cualquier mensaje, con lo que respondió el asistente y la propia cuenta (contexto).
//   · «¿Cómo se calcula?», el botón «Actualizar» y «Traer comentarios anteriores» por red.
// Este archivo solo define funciones: usa el estado y las utilidades de la página (S, F, msgsF, llamar, esc, ico…).
"use strict";

// Misma regla que la base (cli_familia): queja → intención de compra → interés → promotor → neutra.
const FAM = {
  promotor: { n: "Promotor", i: "corazon", c: "var(--pos)", d: "Te felicita o habla bien de ti.", plural: "promotores" },
  compra: { n: "Intención de compra", i: "carrito", c: "var(--g700)", d: "Quiere comprar, cotizar, reservar o agendar.", plural: "con intención de compra" },
  interes: { n: "Interés", i: "pregunta", c: "#3B6FB6", d: "Pregunta algo o muestra interés, sin decidirse todavía.", plural: "con interés" },
  neutra: { n: "Neutra", i: "neutro", c: "var(--neu)", d: "Saludos, agradecimientos y mensajes sin una señal clara.", plural: "neutras" },
  queja: { n: "Queja", i: "megafono", c: "var(--neg)", d: "Algo salió mal o le molesta.", plural: "quejas" },
};
function famDe(m) {
  if (!m.k) return null;   // todavía se está leyendo
  if (m.k === "queja" || m.g === "media" || m.g === "alta") return "queja";
  if (m.ic) return "compra";
  if (m.k === "consulta" || m.k === "interes") return "interes";
  if (m.k === "felicitacion" || m.s === "positivo") return "promotor";
  return "neutra";
}
const fechaHora = (ts) => new Date(ts).toLocaleDateString("es-EC", { timeZone: "America/Guayaquil", weekday: "short", day: "numeric", month: "short" }) + " · " + horaTxt(ts);
const fechaDia = (ts) => new Date(ts).toLocaleDateString("es-EC", { timeZone: "America/Guayaquil", day: "numeric", month: "short" });
const plural = (n, uno, varios) => `${fmt(n)} ${n === 1 ? uno : varios}`;
const SUB = { comentario: "comentario", dm: "mensaje directo" };
const canalTxt = (x) => `${CANAL[x.c]?.n ?? x.c}${SUB[x.sc] ? " · " + SUB[x.sc] : ""}`;

// Los días (u horas, si el periodo es «Hoy») del periodo, para dibujar cómo cambia cada familia.
function clavesPeriodo(r) {
  if (S.dias === 1) return Array.from({ length: 24 }, (_, h) => String(h));
  const c = []; for (let t = inicioDia(r.a); t < r.b; t += 864e5) c.push(diaDe(t + 3600e3));
  return [...new Set(c)];
}
function familias(r) {
  const act = msgsF("fam", r).filter((m) => m.k), prev = msgsF("fam", r, true).filter((m) => m.k), claves = clavesPeriodo(r);
  const o = {};
  for (const k of Object.keys(FAM)) o[k] = { k, n: 0, prev: 0, z: new Set(), dia: Object.fromEntries(claves.map((c) => [c, 0])), canal: {}, ms: [] };
  for (const m of act) { const f = o[famDe(m)]; f.n++; f.z.add(m.z); f.ms.push(m); const c = S.dias === 1 ? String(m._h) : m._dia; if (c in f.dia) f.dia[c]++; f.canal[m.c] = (f.canal[m.c] || 0) + 1; }
  for (const m of prev) o[famDe(m)].prev++;
  return { o, total: act.length, claves };
}
function barritas(f, claves, alto = 26) {
  const max = Math.max(1, ...claves.map((c) => f.dia[c])), w = 100 / claves.length;
  return `<svg class="f-mini" viewBox="0 0 100 ${alto}" preserveAspectRatio="none" aria-hidden="true">${claves.map((c, i) => { const h = f.dia[c] / max * (alto - 2); return `<rect x="${(i * w + w * .14).toFixed(2)}" y="${(alto - Math.max(h, 1)).toFixed(2)}" width="${(w * .72).toFixed(2)}" height="${Math.max(h, 1).toFixed(2)}" rx="1" opacity="${f.dia[c] ? 1 : .22}"/>`; }).join("")}</svg>`;
}
function pintarFamilias(r) {
  const caja = $("#famBox"); if (!caja) return;
  const { o, total, claves } = familias(r);
  const sinLeer = msgsF("fam", r).length - total;
  caja.innerHTML = `<div class="caja fam-caja"><h2><span class="ic">${ico("personas")}</span>Qué siente tu gente <span class="d"><button class="lnk" data-calculo>${ico("info")} ¿Cómo se calcula?</button></span></h2>
    <p class="f-ayuda">Cada mensaje cae en una de cinco familias. Toca una para ver los mensajes exactos, con su canal y su fecha.</p>
    <div class="fams">${Object.entries(FAM).map(([k, d]) => { const f = o[k], pct = total ? Math.round(f.n / total * 100) : 0, dv = f.n - f.prev, on = F.fam.has(k);
      return `<button class="fam${on ? " on" : ""}${F.fam.size && !on ? " apagada" : ""}" data-fam="${k}" style="--c:${d.c}" aria-label="${esc(`${d.n}: ${f.n} mensajes. Ver los mensajes`)}">
        <span class="f-nom">${ico(d.i)} ${esc(d.n)}</span>
        <span class="f-n num">${fmt(f.n)}<small>${total ? ` · ${pct} %` : ""}</small></span>
        ${barritas(f, claves)}
        <span class="f-dl ${dv > 0 ? "sube" : dv < 0 ? "baja" : ""}">${dv ? `${dv > 0 ? "▲" : "▼"} ${Math.abs(dv)} vs. ${S.dias === 1 ? "ayer" : "periodo anterior"}` : f.n || f.prev ? "igual que antes" : "sin mensajes"}</span>
        <span class="f-ver">Ver mensajes ${ico("flecha")}</span></button>`; }).join("")}</div>
    ${sinLeer > 0 ? `<p class="f-ayuda" style="margin:10px 0 0">${plural(sinLeer, "mensaje se está leyendo", "mensajes se están leyendo")} todavía.</p>` : ""}</div>`;
}

// ---------- La hoja lateral: una familia, una conversación o la explicación del cálculo ----------
const HOJA = { tipo: null, k: null, ver: 30, hilos: new Map() };
function hoja() {
  let v = $("#veloS");
  if (!v) { v = document.createElement("div"); v.className = "velo"; v.id = "veloS"; v.innerHTML = `<aside class="lateral hoja" id="hoja" aria-label="Detalle"></aside>`; document.body.appendChild(v); }
  return $("#hoja");
}
function abrirHoja(html) { const h = hoja(); h.innerHTML = html; h.scrollTop = 0; $("#veloS").classList.add("on"); }
function cerrarHoja() { $("#veloS")?.classList.remove("on"); HOJA.tipo = null; }
const cabHoja = (kick, titulo, sub, color) => `<div class="lat-cab"${color ? ` style="--c:${color}"` : ""}><button class="x" data-cerrar-hoja aria-label="Cerrar">✕</button><div class="cod">${kick}</div><h3>${titulo}</h3>${sub ? `<div class="h-sub">${sub}</div>` : ""}</div>`;

function filaHoja(x) {
  const ca = CANAL[x.c] || { n: x.c, c: "#888", i: "•" }, abierto = HOJA.hilos.has(x.i);
  return `<div class="h-msg${abierto ? " abierto" : ""}" data-msg="${x.i}"><div class="cn" style="background:${ca.c}">${ca.i}</div><div>
    <div class="t">${esc(x.x)}</div>
    <div class="m"><span class="tag ${esc(x.k || "")}">${esc(TIPO[x.k] || "analizando…")}</span>${x.m && x.m !== "saludo u otro" ? `<span>${esc(cap(x.m))}</span>` : ""}<span>${esc(canalTxt(x))}${x.w && !["web", "voz", "encuesta"].includes(x.c) ? " · " + esc(x.w) : ""}</span><span>${esc(fechaHora(x._ts))}</span>${x.d ? `<span class="tag ejemplo">ejemplo</span>` : ""}</div>
    <button class="lnk h-conv" data-hilo-en="${x.i}">${abierto ? "Ocultar la conversación" : "Ver la conversación"}</button>
    <div class="h-hilo" id="hilo-${x.i}">${abierto ? hiloHtml(HOJA.hilos.get(x.i), x.i) : ""}</div></div></div>`;
}
// Quién habla en cada burbuja. Lo que respondió la propia cuenta es contexto: se ve, pero no cuenta como mensaje de cliente.
function hiloHtml(h, id) {
  if (!h) return `<div class="conv"><div class="q">Cargando…</div></div>`;
  if (h.error) return `<div class="conv"><div class="q">No se pudo cargar la conversación</div></div>`;
  const asis = S.cuenta?.asistente || "Asistente", ms = h.mensajes || [];
  if (!ms.length) return `<div class="conv"><div class="q">No hay más mensajes de esta conversación</div></div>`;
  const propias = ms.filter((m) => m.dir === "manual").length;
  return `<div class="conv">${ms.map((m) => { const t = Date.parse(m.t), cli = m.dir === "entrante";
    return `<div class="bu ${cli ? "v" : m.dir === "manual" ? "c" : "a"}${m.i === id ? " este" : ""}"><span class="quien">${cli ? `Cliente${m.f && FAM[m.f] ? ` · ${esc(FAM[m.f].n)}` : ""}` : m.dir === "manual" ? `${esc(m.a || "Tu cuenta")} · tu cuenta` : esc(asis)}</span>${formatoWA(m.x)}<small>${esc(fechaHora(t))}</small></div>`; }).join("")}</div>
    ${propias ? `<p class="h-nota">${ico("info")} ${propias === 1 ? "La respuesta de tu cuenta se muestra" : "Las respuestas de tu cuenta se muestran"} como contexto. No ${propias === 1 ? "cuenta" : "cuentan"} como mensajes de clientes ni ${propias === 1 ? "entra" : "entran"} al índice.</p>` : ""}`;
}
async function verHilo(id, destino) {
  if (HOJA.hilos.has(id) && destino) { HOJA.hilos.delete(id); pintarHoja(); return; }
  HOJA.hilos.set(id, null); if (destino) pintarHoja();
  let h; try { h = await llamar({ accion: "hilo", id }); } catch (e) { h = { error: true }; }
  if (!HOJA.hilos.has(id)) return;
  HOJA.hilos.set(id, h);
  const el = $(`#hilo-${id}`); if (el) el.innerHTML = hiloHtml(h, id);
}
function pintarHoja() {
  if (HOJA.tipo === "familia") pintarHojaFamilia();
}
function abrirFamilia(k) { if (!FAM[k]) return; HOJA.tipo = "familia"; HOJA.k = k; HOJA.ver = 30; HOJA.hilos = new Map(); pintarHojaFamilia(true); }
function pintarHojaFamilia(arriba) {
  const k = HOJA.k, d = FAM[k], r = rangos(), { o, total, claves } = familias(r), f = o[k];
  const ms = [...f.ms].sort((a, b) => b._ts - a._ts), max = Math.max(1, ...claves.map((c) => f.dia[c]));
  const etq = (c) => S.dias === 1 ? `${c}h` : new Date(c + "T12:00:00Z").toLocaleDateString("es-EC", { day: "numeric", month: "short", timeZone: "UTC" });
  const cada = claves.length > 16 ? 4 : claves.length > 8 ? 2 : 1;
  const tiempo = `<div class="h-tiempo">${claves.map((c, i) => `<div class="ht" data-tip="${esc(`${etq(c)} · ${f.dia[c]} ${f.dia[c] === 1 ? "mensaje" : "mensajes"}`)}"><i style="height:${Math.max(3, f.dia[c] / max * 64)}px;background:${d.c};opacity:${f.dia[c] ? 1 : .2}"></i><b>${f.dia[c] || ""}</b><small>${i % cada === 0 || i === claves.length - 1 ? esc(etq(c)) : ""}</small></div>`).join("")}</div>`;
  const dv = f.n - f.prev, antes = S.dias === 1 ? "ayer" : `en los ${S.dias} días anteriores`;
  const canales = Object.entries(f.canal).sort((a, b) => b[1] - a[1]), maxC = Math.max(1, ...canales.map((x) => x[1]));
  const sc = hoja().scrollTop;
  const html = `${cabHoja(`${ico(d.i)} Familia`, esc(d.n), `${plural(f.n, "mensaje", "mensajes")} · ${plural(f.z.size, "conversación", "conversaciones")}${total ? ` · ${Math.round(f.n / total * 100)} % de lo que te escribieron` : ""}`, d.c)}
    <div class="lat-cuerpo">
      <p class="h-que">${esc(d.d)} <button class="lnk" data-calculo>¿Cómo se decide?</button></p>
      <div class="h-bloque"><h4>Cómo cambia en el tiempo <span>${S.dias === 1 ? "hoy, por hora" : `últimos ${S.dias} días`}</span></h4>${tiempo}
        <p class="h-dl">${f.n || f.prev ? `Ahora: <b>${fmt(f.n)}</b> · ${antes}: <b>${fmt(f.prev)}</b>${dv ? ` <em class="${dv > 0 ? "sube" : "baja"}">${dv > 0 ? "▲" : "▼"} ${Math.abs(dv)}</em>` : " (igual)"}` : "Todavía no hay mensajes de esta familia."}</p></div>
      ${canales.length ? `<div class="h-bloque"><h4>Por canal</h4>${canales.map(([c, n]) => `<div class="h-canal"><span><span class="punto" style="background:${CANAL[c]?.c || "#888"}"></span>${esc(CANAL[c]?.n ?? c)}</span><div class="bb"><i style="width:${n / maxC * 100}%;background:${CANAL[c]?.c || "#888"}"></i></div><b class="num">${fmt(n)}</b></div>`).join("")}</div>` : ""}
      <div class="h-acc" id="hojaAcc">${typeof accionesFamilia === "function" ? accionesFamilia(k, f) : ""}<button class="btn btn-claro" data-fam-filtro="${k}">${F.fam.has(k) ? "Quitar el filtro de esta familia" : "Filtrar todo el panel por esta familia"}</button></div>
      <div class="h-bloque"><h4>Los mensajes exactos <span>${fmt(ms.length)}</span></h4>
        ${ms.slice(0, HOJA.ver).map(filaHoja).join("") || `<div class="vacio">No hay mensajes de esta familia con el periodo y los filtros de ahora.</div>`}
        ${ms.length > HOJA.ver ? `<button class="btn btn-claro mas" data-hoja-mas>Ver más</button>` : ""}</div>
    </div>`;
  abrirHoja(html);
  if (!arriba) hoja().scrollTop = sc;
}
// Un mensaje suelto (desde «Conversaciones» o «Lo que dicen ahora»): su conversación completa.
function abrirHilo(id) {
  const x = S.msgs.get(Number(id)); if (!x) return;
  HOJA.tipo = "hilo"; HOJA.hilos = new Map([[x.i, null]]);
  const f = famDe(x), d = f ? FAM[f] : null;
  abrirHoja(`${cabHoja(`${esc(canalTxt(x))}`, "Conversación", `${esc(fechaHora(x._ts))}${d ? ` · ${esc(d.n)}` : ""}`, d?.c)}
    <div class="lat-cuerpo"><div class="h-hilo" id="hilo-${x.i}">${hiloHtml(null, x.i)}</div>
    ${d ? `<div class="h-acc"><button class="btn btn-claro" data-fam="${f}">${ico(d.i)} Ver toda la familia «${esc(d.n)}»</button></div>` : ""}</div>`);
  verHilo(x.i, false);
}

// ---------- «¿Cómo se calcula?», en simple ----------
function comoSeCalcula() {
  HOJA.tipo = "calculo";
  const r = rangos(), ms = msgsF(null, r), conNota = ms.filter((m) => m.p != null), ind = indiceDe(ms), n = conNota.length;
  const porZ = {}; for (const m of conNota) (porZ[m.z] ??= []).push(m.p);
  const zs = Object.values(porZ), indZ = zs.length ? Math.round(zs.reduce((s, l) => s + l.reduce((a, b) => a + b, 0) / l.length, 0) / zs.length) : null;
  const tramo = [["Molestos", "0 a 39", conNota.filter((m) => m.p < 40).length, "var(--neg)"], ["Neutros", "40 a 60", conNota.filter((m) => m.p >= 40 && m.p <= 60).length, "var(--neu)"], ["Contentos", "61 a 100", conNota.filter((m) => m.p > 60).length, "var(--pos)"]];
  const maxT = Math.max(1, ...tramo.map((t) => t[2])), mueve = n ? Math.max(1, Math.round(50 / n)) : 0;
  abrirHoja(`${cabHoja("En simple", "¿Cómo se calcula?", "El índice de sentimiento y las cinco familias")}
    <div class="lat-cuerpo calc">
      <div class="h-bloque"><h4>El índice, de 0 a 100</h4>
        <ol class="c-pasos"><li>Leemos <b>cada mensaje</b> que te escriben (WhatsApp, web, voz y comentarios).</li>
          <li>A cada uno le ponemos una <b>nota de 0 a 100</b>: 0 es muy molesto, 50 es neutro y 100 es muy contento.</li>
          <li>El índice es el <b>promedio</b> de esas notas en el periodo que elegiste. Todos los mensajes pesan igual.</li></ol>
        <div class="c-hoy"><div><small>Índice ahora</small><b class="num">${ind ?? "—"}<span>/100</span></b></div><div><small>Mensajes detrás</small><b class="num">${fmt(n)}</b></div><div><small>Por conversación</small><b class="num">${indZ ?? "—"}<span>/100</span></b></div></div>
        ${n ? `<div class="c-tramos">${tramo.map(([t, rg, c, col]) => `<div><span>${t} <small>${rg}</small></span><div class="bb"><i style="width:${c / maxT * 100}%;background:${col}"></i></div><b class="num">${fmt(c)}</b></div>`).join("")}</div>` : ""}
        ${n && n < 30 ? `<p class="c-aviso">${ico("aviso")} <span><b>Son pocos mensajes (${fmt(n)}).</b> Con menos de 30, el número cambia rápido: un solo mensaje lo puede mover hasta ${mueve} ${mueve === 1 ? "punto" : "puntos"}. Mira más la tendencia que el número exacto.</span></p>` : ""}
        <p class="c-nota">«Por conversación» cuenta una vez a cada persona, aunque escriba muchos mensajes. Es un dato de apoyo: el índice que ves en el panel es el promedio por mensaje.</p></div>
      <div class="h-bloque"><h4>Las cinco familias</h4>
        <p class="c-nota" style="margin-top:0">Cada mensaje va a <b>una sola</b> familia. Si cabe en dos, gana la que está más arriba en esta lista:</p>
        <ol class="c-fams">${["queja", "compra", "interes", "promotor", "neutra"].map((k) => `<li style="--c:${FAM[k].c}"><b>${ico(FAM[k].i)} ${esc(FAM[k].n)}</b><span>${esc(FAM[k].d)}</span></li>`).join("")}</ol></div>
      <div class="h-bloque"><h4>Lo que conviene saber</h4>
        <ul class="c-lista"><li>Lo lee una inteligencia artificial, mensaje por mensaje. Puede equivocarse con la ironía o con mensajes muy cortos.</li>
          <li>Las <b>respuestas de tu propia cuenta</b> no cuentan: se muestran solo como contexto de la conversación.</li>
          <li>Se compara con el periodo anterior del mismo largo (por ejemplo, estos 7 días contra los 7 de antes).</li>
          <li>El panel se actualiza solo cada 5 segundos, e Instagram se revisa cada 2 minutos. Con <b>Actualizar</b> lo traes al instante.</li></ul></div>
    </div>`);
}

// ---------- Botón «Actualizar» ----------
async function actualizarAhora() {
  const b = $("#btnActualizar"); if (!b || b.disabled) return;
  b.disabled = true; b.classList.add("gira");
  const antes = new Set(S.msgs.keys()), casosAntes = new Set(S.casos.keys());
  try { await llamar({ accion: "actualizar" }); } catch (e) { /* si las redes no responden, igual se recarga lo que ya llegó */ }
  await cargarTodo();
  const nuevos = [...S.msgs.keys()].filter((k) => !antes.has(k)).length, casos = [...S.casos.keys()].filter((k) => !casosAntes.has(k)).length;
  toastTxt(nuevos || casos ? `Actualizado: ${[nuevos ? plural(nuevos, "mensaje nuevo", "mensajes nuevos") : "", casos ? plural(casos, "caso nuevo", "casos nuevos") : ""].filter(Boolean).join(" y ")}` : "Todo al día: no hay mensajes nuevos");
  b.disabled = false; b.classList.remove("gira");
}

// ---------- Comentarios de tus redes: estado y «Traer comentarios anteriores» ----------
const RED = { instagram: { n: "Instagram", c: "#C2477A", i: "IG" }, facebook: { n: "Facebook", c: "#3B6FB6", i: "f" } };
async function cargarSentimiento() { try { S.sent = await llamar({ accion: "sentimiento" }); pintarRedes(); if (typeof pintarIdeas === "function") pintarIdeas(); } catch (e) { /* sin esta parte el panel sigue igual */ } }
function resultadoTxt(x) {
  if (!x) return "";
  const cu = x.cuando ? ` (${fechaDia(Date.parse(x.cuando))})` : "";
  if (!x.publicaciones) return `La última vez${cu} no encontramos publicaciones de los últimos ${x.dias || 60} días.`;
  return `La última vez${cu}: revisamos ${plural(x.publicaciones, "publicación", "publicaciones")} de los últimos ${x.dias || 60} días y encontramos ${plural(x.comentarios, "comentario", "comentarios")}${x.comentarios ? `: ${x.nuevos ? plural(x.nuevos, "nuevo", "nuevos") : "ninguno nuevo"}${x.ya ? ` y ${x.ya} que ya ${x.ya === 1 ? "estaba" : "estaban"}` : ""}` : ""}.${x.propias ? ` Además, ${plural(x.propias, "comentario de tu propia cuenta", "comentarios de tu propia cuenta")} (no ${x.propias === 1 ? "cuenta" : "cuentan"} como clientes).` : ""}${x.sin_leer ? ` La red no nos dejó leer los comentarios de ${plural(x.sin_leer, "publicación", "publicaciones")}.` : ""}${(x.declarados || 0) > (x.comentarios || 0) + (x.propias || 0) && !x.sin_leer ? ` La red dice que hay ${fmt(x.declarados)}, pero solo deja leer ${fmt((x.comentarios || 0) + (x.propias || 0))}: pasa con cuentas privadas o mientras Meta revisa el permiso.` : ""}${x.pendientes ? ` ${plural(x.pendientes, "comentario se está leyendo", "comentarios se están leyendo")} todavía.` : ""}`;
}
function pintarRedes() {
  const caja = $("#redesBox"); if (!caja) return;
  const redes = S.sent?.redes || [];
  if (!S.sent?.redes_ok) { caja.innerHTML = ""; return; }
  const fila = (k) => { const x = redes.find((y) => y.canal === k), d = RED[k], msg = S.traer?.[k];
    let estado, boton = "";
    if (!x || !x.conectada) estado = `<b>Sin conectar.</b> Conéctala en Mi cuenta → Conexiones y traemos sus comentarios de los últimos 60 días.`;
    else if (x.motivo === "permiso") estado = `<b>Conectada.</b> Para leer sus comentarios falta un permiso que Facebook está revisando. Cuando lo apruebe, llegan solos (con los últimos 60 días).`;
    else if (x.motivo === "otra_marca") estado = `<b>Revisa esta conexión.</b> La página conectada parece de otra marca, así que no leemos sus comentarios. Vuelve a conectar la página correcta en Mi cuenta → Conexiones.`;
    else { estado = `<b>Conectada.</b> Revisamos los comentarios nuevos cada 2 minutos.${x.resultado ? ` ${esc(resultadoTxt(x.resultado))}` : ""}`;
      boton = `<button class="btn btn-claro" data-traer="${k}"${S.trayendo === k ? " disabled" : ""}>${ico("bajar")} ${S.trayendo === k ? "Trayendo…" : "Traer comentarios anteriores"}</button>`; }
    const etq = !x || !x.conectada ? `<span class="tag">Sin conectar</span>` : x.lee ? `<span class="tag ok">Leyendo</span>` : `<span class="tag aj">${x.motivo === "permiso" ? "Pronto" : "Revisar"}</span>`;
    return `<div class="red" data-red="${k}"><div class="cn" style="background:${d.c}">${d.i}</div><div class="r-tx"><div class="r-nom">${esc(d.n)}${x?.nombre ? ` <small>${esc(x.nombre)}</small>` : ""} ${etq}</div><p>${estado}</p>${msg ? `<p class="r-res">${ico("check")} ${esc(msg)}</p>` : ""}</div>${boton}</div>`; };
  caja.innerHTML = `<div class="caja" style="margin-top:14px"><h2><span class="ic">${ico("redes")}</span>Comentarios de tus redes <span class="d">historial de 60 días</span></h2>${fila("instagram")}${fila("facebook")}</div>`;
}
async function traerComentarios(red) {
  if (S.trayendo) return;
  S.trayendo = red; S.traer = { ...(S.traer || {}), [red]: null }; pintarRedes();
  try {
    const r = await llamar({ accion: "traer_comentarios", red });
    S.traer[red] = r.apagado ? (r.motivo === "otra_marca" ? "La página conectada parece de otra marca: no se leyó nada." : "Todavía falta el permiso de Facebook: no se leyó nada.")
      : r.reciente ? `Ya los trajimos hace un momento. ${resultadoTxt(r.resultado)}` : resultadoTxt({ ...r.resultado, cuando: null }).replace("La última vez: r", "R");
    if (r.resultado?.nuevos) await cargarTodo();
  } catch (e) { S.traer[red] = CWError.texto(e, "No pudimos traer los comentarios ahora."); }
  S.trayendo = null;
  try { S.sent = await llamar({ accion: "sentimiento" }); } catch (e) { /* se queda lo que había */ }
  pintarRedes();
}

// ---------- Toques ----------
document.addEventListener("click", (e) => {
  const t = e.target;
  if (t.closest("[data-cerrar-hoja]") || t.id === "veloS") { cerrarHoja(); return; }
  if (t.closest("[data-calculo]")) { e.stopPropagation(); comoSeCalcula(); return; }
  if (t.closest("#btnActualizar")) { actualizarAhora(); return; }
  const tr = t.closest("[data-traer]"); if (tr) { traerComentarios(tr.dataset.traer); return; }
  const ff = t.closest("[data-fam-filtro]"); if (ff) { const k = ff.dataset.famFiltro; F.fam.has(k) ? F.fam.delete(k) : F.fam.add(k); pintar(); pintarHoja(); return; }
  const hm = t.closest("[data-hoja-mas]"); if (hm) { HOJA.ver += 40; pintarHoja(); return; }
  const he = t.closest("[data-hilo-en]"); if (he) { verHilo(Number(he.dataset.hiloEn), true); return; }
  const fa = t.closest("[data-fam]"); if (fa) { abrirFamilia(fa.dataset.fam); return; }
  const hi = t.closest("[data-hilo]"); if (hi && !t.closest("[data-caso]")) { abrirHilo(hi.dataset.hilo); return; }
}, true);
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && $("#veloS")?.classList.contains("on")) { e.stopPropagation(); cerrarHoja(); } }, true);

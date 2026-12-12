/* Panel de escucha de Digital Whisper · código. (Fase 9 · 5-dic-2026) Antes vivía dentro de escucha/index.html: en un archivo aparte, con «?v=», el
   navegador lo guarda y la página pesa menos. Es el mismo código, sin cambios. Al tocarlo, sube el «?v=» en escucha/index.html. */
"use strict";
const API = "https://jlyrymgbykhpktabvlkl.supabase.co/functions/v1/panel-cliente";
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const fmt = (n) => Number(n ?? 0).toLocaleString(locEscucha());
const norm = (s) => String(s ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const TOKEN = ((location.hash.match(/t=([a-f0-9]+)/i) || [])[1]) || (() => { try { return sessionStorage.getItem("cw-panel-token"); } catch (e) { return null; } })();
try { if (TOKEN) sessionStorage.setItem("cw-panel-token", TOKEN); } catch (e) {}

const CANAL = { whatsapp: { n: "WhatsApp", c: "#178445", i: "WA" }, web: { n: "Web", c: "#0A5340", i: "W" }, voz: { n: "Voz", c: "#A8660B", i: ico("mic") }, llamada: { n: "Llamada", c: "#6B4FA0", i: ico("telefono") },
  instagram: { n: "Instagram", c: "#C2477A", i: "IG" }, facebook: { n: "Facebook", c: "#3B6FB6", i: "f" }, tiktok: { n: "TikTok", c: "#27272A", i: ico("musica") }, encuesta: { n: "Encuesta", c: "#736954", i: ico("estrella") } };
const TIPO = { queja: "Queja", consulta: "Consulta", interes: "Interés", sugerencia: "Sugerencia", felicitacion: "Felicitación", otro: "Otro" };
const SENT = { positivo: "Positivo", neutral: "Neutral", negativo: "Negativo" };
const SENT_C = { positivo: "var(--pos)", neutral: "var(--neu)", negativo: "var(--neg)" };
// Mismos nombres e íconos que en la app de Bosco.
// Fase 1: las áreas llegan con la cuenta (cuenta.config.areas). Estas son solo el valor inicial, para la función anterior.
let AREA = { operaciones: { n: "Operaciones", i: ico("ajustes") }, mantenimiento: { n: "Mantenimiento y limpieza", i: ico("brillo") }, seguridad: { n: "Seguridad", i: ico("escudo") }, administracion: { n: "Administración", i: ico("carpeta") } };
const PRIO = { alta: "Alta", media: "Media", baja: "Baja" };
const ESTADO = { abierto: "Abierto", en_proceso: "En proceso", resuelto: "Resuelto" };
const DIAS = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];
const HORAS = Array.from({ length: 13 }, (_, i) => 9 + i);
const DIM = { marca: "Marca", canal: "Canal", tipo: "Tipo", sent: "Sentimiento", fam: "Familia", tema: "Tema", area: "Área", prio: "Prioridad", estado: "Estado" };
const ETIQ = { marca: (v) => v, canal: (v) => CANAL[v]?.n ?? v, tipo: (v) => TIPO[v] ?? v, sent: (v) => SENT[v] ?? v, fam: (v) => FAM[v]?.n ?? v, tema: (v) => cap(v), area: (v) => AREA[v]?.n ?? v, prio: (v) => PRIO[v] ?? v, estado: (v) => ESTADO[v] ?? v };
const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);
// Formato de WhatsApp en la conversación: *negrita*, _cursiva_ y enlaces acortados.
const formatoWA = (t) => esc(t).replace(/(^|[\s(¡¿])\*([^*\n]+?)\*(?=[\s.,!?:;)]|$)/g, "$1<b>$2</b>").replace(/(^|[\s(¡¿])_([^_\n]+?)_(?=[\s.,!?:;)]|$)/g, "$1<i>$2</i>")
  .replace(/https?:\/\/[^\s<]+/g, (u) => `<a href="${u}" target="_blank" rel="noopener">${u.replace(/^https?:\/\//, "").split(/[?#]/)[0]}…</a>`);

// Ecuador no cambia de hora: UTC-5 todo el año.
const Q = 5 * 3600e3;
const diaDe = (ts) => new Date(ts - Q).toISOString().slice(0, 10);
const horaDe = (ts) => new Date(ts - Q).getUTCHours();
const dowDe = (ts) => (new Date(ts - Q).getUTCDay() + 6) % 7;
const inicioDia = (ts) => { const d = new Date(ts - Q); d.setUTCHours(0, 0, 0, 0); return d.getTime() + Q; };
const fechaCorta = (dia) => new Date(dia + "T12:00:00Z").toLocaleDateString(locEscucha(), { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
const horaTxt = (ts) => new Date(ts).toLocaleTimeString(locEscucha(), { timeZone: "America/Guayaquil", hour: "numeric", minute: "2-digit" });
function hace(ts) {
  const s = Math.max(0, (Date.now() - ts) / 1000);
  const en = locEscucha() === "en-US";   // (MC1 · 10-dic) también en inglés
  if (s < 60) return en ? "just now" : "hace un momento";
  if (s < 3600) return en ? `${Math.round(s / 60)} min ago` : `hace ${Math.round(s / 60)} min`;
  if (s < 86400) return en ? `${Math.round(s / 3600)} h ago` : `hace ${Math.round(s / 3600)} h`;
  return new Date(ts).toLocaleDateString(locEscucha(), { timeZone: "America/Guayaquil", day: "numeric", month: "short" }) + " · " + horaTxt(ts);
}
const durTxt = (min) => min < 60 ? `${Math.max(1, Math.round(min))} min` : min < 1440 ? `${(min / 60).toFixed(min < 600 ? 1 : 0).replace(".", locEscucha() === "en-US" ? "." : ",")} h` : `${Math.round(min / 1440)} d`;
function temaCaso(t) {
  const x = norm(t);
  if (/parque|cajero|fila|urbapark/.test(x)) return "parqueadero";
  if (/bano|limpie|papel|jabon|sucio/.test(x)) return "baños y limpieza";
  if (/segur|robo|perdid|guardia/.test(x)) return "seguridad";
  if (/cobro|precio|pago|cobrar/.test(x)) return "precios y cobros";
  if (/atencion|personal|tienda/.test(x)) return "atención y personal";
  if (/wifi|internet/.test(x)) return "wifi";
  if (/acces|ascensor|silla|escalera/.test(x)) return "accesibilidad";
  if (/horario/.test(x)) return "horarios";
  return t || "otro";
}

// ---------- Estado ----------
const S = { dias: 7, demo: true, msgs: new Map(), casos: new Map(), ops: new Map(), sorteo: new Map(), cuenta: null, cargado: false, ultimaSync: 0 };
const F = { marca: new Set(), canal: new Set(), tipo: new Set(), sent: new Set(), fam: new Set(), tema: new Set(), area: new Set(), prio: new Set(), estado: new Set(), pregunta: null, dia: null, dow: null, hora: null, q: "" };
let tab = "resumen", modoCalor = "todo", verConv = 60, colMovil = "abierto", casoAbierto = null, ocupado = false;

function rangos() {
  const now = Date.now();
  if (S.dias === 1) { const h = inicioDia(now); return { a: h, b: now + 6e4, pa: h - 864e5, pb: h }; }
  const span = S.dias * 864e5;
  return { a: now - span, b: now + 6e4, pa: now - 2 * span, pb: now - span };
}
// Cuentas con varias marcas: conversación → [[hora, marca], …]. Un caso o un interesado toma la marca de lo último
// que el cliente escribió antes de que se abriera (la misma conversación puede pasar de un BMW a DIOR).
const MZ = new Map();
const SIN_MARCA = "General"; // preguntas que no nombran ninguna marca (horarios, direcciones)
function anotarMarca(z, ts, b) { let l = MZ.get(z); if (!l) MZ.set(z, (l = [])); l.push([ts, b]); l._o = false; }
function marcaDe(z, ts) {
  const l = MZ.get(z);
  if (!l || !l.length) return SIN_MARCA;
  if (!l._o) { l.sort((p, q) => p[0] - q[0]); l._o = true; }
  let r = l[0][1];
  for (const [t, b] of l) { if (t <= ts + 2000) r = b; else break; }
  return r;
}
// 8-dic: las llamadas al asistente (canal voz, subcanal «llamada») se ven como su propio canal, «Llamada»; sus casos también.
const Z_LLAMADA = new Set();
function prepM(m) { if (m.c === "voz" && (m.sc === "llamada" || /^Llamada/.test(m.w || ""))) { m.c = "llamada"; Z_LLAMADA.add(m.z); } m._ts = Date.parse(m.t); if (m.b) anotarMarca(m.z, m._ts, m.b); m._dia = diaDe(m._ts); m._h = horaDe(m._ts); m._dow = dowDe(m._ts); m._x = norm(m.x); m.k = m.k || null; return m; }
const marcaCaso = (c) => c.marca || marcaDe(c.z, c._ts);   // (Fase 6) el caso ya trae su marca; los de antes, la de su conversación
function prepC(c) { if (c.canal === "voz" && Z_LLAMADA.has(c.z)) c.canal = "llamada"; c._ts = Date.parse(c.creado); c._dia = diaDe(c._ts); c._h = horaDe(c._ts); c._dow = dowDe(c._ts); c._tema = temaCaso(c.tema); c._x = norm([c.codigo, c.resumen, c.zona, c.nota, c.detalle, c.tema].join(" ")); return c; }
function prepT(o) { o._ts = Date.parse(o.t); return o; }

// ---------- Filtros ----------
function zCasos() { // sesiones con casos que pasan los filtros de casos (para cruzar mensajes con área, prioridad y estado)
  if (!F.area.size && !F.prio.size && !F.estado.size) return null;
  const z = new Set();
  for (const c of S.casos.values()) if ((!F.area.size || F.area.has(c.area)) && (!F.prio.size || F.prio.has(c.prioridad)) && (!F.estado.size || F.estado.has(c.estado))) z.add(c.z);
  return z;
}
function pasaM(m, a, b, ex, zs) {
  if (m._ts < a || m._ts >= b) return false;
  if (ex !== "marca" && F.marca.size && !F.marca.has(m.b || marcaDe(m.z, m._ts))) return false;
  if (ex !== "canal" && F.canal.size && !F.canal.has(m.c)) return false;
  if (ex !== "tipo" && F.tipo.size && !F.tipo.has(m.k || "otro")) return false;
  if (ex !== "sent" && F.sent.size && !F.sent.has(m.s || "neutral")) return false;
  if (ex !== "fam" && F.fam.size && !F.fam.has(famDe(m) || "neutra")) return false;
  if (ex !== "tema" && F.tema.size && !F.tema.has(m.m || "saludo u otro")) return false;
  if (ex !== "pregunta" && F.pregunta && m.q !== F.pregunta) return false;
  if (ex !== "dia" && F.dia && m._dia !== F.dia) return false;
  if (ex !== "hora" && F.hora != null && (m._h !== F.hora || m._dow !== F.dow)) return false;
  if (F.q && !m._x.includes(F.q)) return false;
  if (zs && ex !== "area" && !zs.has(m.z)) return false;
  return true;
}
function pasaC(c, a, b, ex, soloPeriodo) {
  const enP = c._ts >= a && c._ts < b;
  if (soloPeriodo ? !enP : (!enP && c.estado === "resuelto" && !(c.resuelto_en && Date.parse(c.resuelto_en) >= a))) return false;
  if (ex !== "marca" && F.marca.size && !F.marca.has(marcaCaso(c))) return false;
  if (ex !== "canal" && F.canal.size && !F.canal.has(c.canal)) return false;
  if (ex !== "area" && F.area.size && !F.area.has(c.area)) return false;
  if (ex !== "prio" && F.prio.size && !F.prio.has(c.prioridad)) return false;
  if (ex !== "estado" && F.estado.size && !F.estado.has(c.estado)) return false;
  if (ex !== "tema" && F.tema.size && !F.tema.has(c._tema)) return false;
  if (F.tipo.size && !F.tipo.has("queja")) return false;
  if (F.sent.size && !F.sent.has("negativo")) return false;
  if (ex !== "dia" && F.dia && c._dia !== F.dia) return false;
  if (ex !== "hora" && F.hora != null && (c._h !== F.hora || c._dow !== F.dow)) return false;
  if (F.q && !c._x.includes(F.q)) return false;
  return true;
}
const msgsF = (ex, r = rangos(), prev = false) => { const zs = ex === "area" ? null : zCasos(); const [a, b] = prev ? [r.pa, r.pb] : [r.a, r.b]; return [...S.msgs.values()].filter((m) => pasaM(m, a, b, ex, zs)); };
const casosF = (ex, r = rangos(), soloPeriodo = false, prev = false) => { const [a, b] = prev ? [r.pa, r.pb] : [r.a, r.b]; return [...S.casos.values()].filter((c) => !esTr(c) && pasaC(c, a, b, ex, soloPeriodo)); };   // 8-dic: lo que pasa el asistente a una persona va aparte (atender.js)
function alternar(dim, v) { const s = F[dim]; s.has(v) ? s.delete(v) : s.add(v); pintar(); }
function hayFiltros() { return Object.keys(DIM).some((k) => F[k].size) || F.pregunta || F.dia || F.hora != null || F.q; }
function limpiarFiltros() { for (const k of Object.keys(DIM)) F[k].clear(); F.pregunta = F.dia = F.dow = F.hora = null; F.q = ""; $("#q").value = ""; pintar(); }

// ---------- Datos ----------
// Las decisiones (aprobar, no enviar a nadie, resolver) y el piloto automático pasan por app-cliente, igual que en el celular:
// al aprobar, Bosco llama por turno a la persona libre del área que más tiempo lleva sin tarea, y cada decisión guarda su motivo.
const APP = "https://jlyrymgbykhpktabvlkl.supabase.co/functions/v1/app-cliente";
async function app(cuerpo) {
  const r = await fetch(APP, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ token: TOKEN, demo: S.demo, ...cuerpo }) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || j.error) throw new Error(j.error || "HTTP " + r.status);
  return j;
}
async function llamar(cuerpo) {
  const r = await fetch(API, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ token: TOKEN, ...cuerpo }) });
  const j = await r.json().catch(() => ({}));
  if (r.status === 404) throw Object.assign(new Error("enlace"), { enlace: true });
  if (!r.ok) { if (cuerpo.accion !== "guia") window.DWUltimoError = { funcion: "panel-cliente", accion: String(cuerpo.accion || "").slice(0, 60), estado: r.status, error: String(j.error || "").slice(0, 300), hora: new Date().toISOString() };   // (N1) contexto técnico si la persona cuenta un error
    throw Object.assign(new Error(j.error || "HTTP " + r.status), { status: r.status, json: j }); }   // (E3) la respuesta viaja con el error (p. ej. «descartada»)
  return j;
}
function ver(id) { for (const v of ["vCargando", "vError", "vSuspendida", "vPanel"]) $("#" + v).classList.toggle("oculto", v !== id); if (id === "vPanel") montarCampana(); }
// Fase 2: «WhatsApp ✓ · Instagram pendiente: falta X». Solo para cuentas dadas de alta con el asistente de alta y mientras falte algo.
async function estadoAlta() {
  try {
    const r = await fetch(API.replace("panel-cliente", "alta-cliente"), { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ accion: "estado", tp: TOKEN }) });
    if (!r.ok) return;
    const { estado: e } = await r.json();
    if (!e?.alta || (e.listo && e.etapa === "activa")) return;
    const items = (e.items || []).filter((i) => ["whatsapp", "instagram", "facebook", "messenger"].includes(i.clave) || i.ok === false);
    const esc2 = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
    $("#estadoAlta").innerHTML = `<div><b>Estado de la conexión${e.etapa === "prueba" ? " (en prueba)" : ""}:</b>${items.map((i) => `<span class="${i.ok === true ? "ok" : i.ok === null ? "apag" : "no"}">${esc2(i.nombre)} ${i.ok === true ? "✓" : i.ok === null ? "apagado" : "pendiente: falta " + esc2(i.falta)}</span>`).join(" · ")}</div>`;
    $("#estadoAlta").classList.remove("oculto");
  } catch (x) { /* sin la función nueva el panel sigue igual */ }
}
// Fase 5: una cuenta sin foto del asistente muestra su inicial; una cuenta sin colores propios usa una paleta neutra (la verde es
// de la primera cuenta, cuyo asistente se llama Bosco y conserva todo como está).
const PALETA_NEUTRA = { "--g950": "#0A0908", "--g900": "#14120F", "--g800": "#1D1A16", "--g700": "#2A2622", "--g600": "#3A342D", "--lima": "#F5A300", "--lima2": "#F7B733", "--lima3": "#FFD7BD", "--menta": "#F3E9DC" };
const inicialDe = (nombre, color) => "data:image/svg+xml;utf8," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><rect width="96" height="96" rx="48" fill="${/^#[0-9a-f]{6}$/i.test(color || "") ? color : "#3EA398"}"/><text x="48" y="62" font-family="Arial,Helvetica,sans-serif" font-size="44" font-weight="700" text-anchor="middle" fill="#fff">${(String(nombre || "A").trim()[0] || "A").toUpperCase().replace(/[<>&"']/g, "A")}</text></svg>`);
// (Fase 9 · 5-dic) El texto sobre el color de acento se elige por contraste: blanco si se lee bien; si no, el oscuro de la
// marca. Con la paleta neutra (naranja) los botones principales salían con letra blanca, casi ilegible (2 a 1).
function lumDe(hex) { const m = /^#?([0-9a-f]{6})$/i.exec(String(hex || "").trim()); if (!m) return null; const n = parseInt(m[1], 16), f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(n >> 16) + 0.7152 * f((n >> 8) & 255) + 0.0722 * f(n & 255); }
function textoSobreAcento() { const cs = getComputedStyle(document.documentElement), L = lumDe(cs.getPropertyValue("--lima")); if (L != null && 1.05 / (L + 0.05) < 4.5) document.documentElement.style.setProperty("--sobre-lima", cs.getPropertyValue("--g950").trim() || "#0A0908"); }
// (8-dic · N7) Un acento de marca muy claro (Álvarez Barba: blanco) no se ve sobre el fondo claro del panel: la tarjeta «Promotor»,
// la pestaña elegida, los interruptores, los botones de aprobar, las franjas y el fondo de lo elegido quedaban blanco sobre blanco.
// Con un acento así (contraste con el blanco menor a 1,6 : 1) el panel marca «acento-claro» y, sobre lo claro, usa el oscuro de
// la marca (o el verde de lo positivo); sobre lo oscuro (cabecera, «Contenido de la semana», el piloto) sigue el acento.
function acentoClaro() { const L = lumDe(getComputedStyle(document.documentElement).getPropertyValue("--lima")); document.body.classList.toggle("acento-claro", L != null && 1.05 / (L + 0.05) < 1.6); }
function aplicarMarca(cu) { pintarMarca(cu); if (cu && cu.asistente !== "Bosco") { textoSobreAcento(); acentoClaro(); } }   // (la primera cuenta conserva todo como está)
function pintarMarca(cu) {
  const m = cu?.marca;
  if (cu && cu.asistente !== "Bosco") {
    if (!m?.colores) for (const [k, v] of Object.entries(PALETA_NEUTRA)) document.documentElement.style.setProperty(k, v);
    if (!m?.asistente_foto) for (const id of ["#boscoFoto", "#mCara", "#guiaCara", "#guiaCara2", "#csBosco"]) $(id).src = inicialDe(cu.asistente || cu.nombre, m?.colores_marca?.acento);
  }
  if (!m) { for (const id of ["#logo", "#logoSus"]) { $(id).classList.add("sin"); $(id).textContent = cu?.nombre || ""; } return; }
  const root = document.documentElement.style, c = m.colores || {};
  const mapa = { g950: "--g950", g900: "--g900", g800: "--g800", g700: "--g700", g600: "--g600", lima: "--lima", lima2: "--lima2", lima3: "--lima3", menta: "--menta", crema: "--crema", papel: "--papel", tinta: "--tinta", suave: "--suave", linea: "--linea", rojo: "--rojo", ambar: "--ambar" };
  for (const [k, v] of Object.entries(mapa)) if (c[k]) root.setProperty(v, c[k]);
  for (const id of ["#logo", "#logoSus"]) {
    if (m.logo_mascara) { root.setProperty("--logo", `url("${m.logo_mascara}")`); $(id).style.aspectRatio = m.logo_ratio || 3.4; $(id).classList.add("lista"); }
    else { $(id).classList.add("sin"); $(id).textContent = cu?.nombre || ""; }
  }
  if (m.asistente_foto) for (const id of ["#boscoFoto", "#mCara", "#guiaCara", "#guiaCara2", "#csBosco"]) $(id).src = m.asistente_foto;
}


// Fase 1 · Nombres por cuenta. Los textos de esta página que nombran al asistente o al lugar del primer cliente se cambian,
// al vuelo, por los de la cuenta que la abre. Para esa primera cuenta no cambia nada.
function personalizar(cu) {
  if (personalizar.hecho || !cu) return;
  const reglas = [];
  if (cu.asistente && cu.asistente !== "Bosco") reglas.push([/\bBosco\b/g, cu.asistente]);
  if (cu.nombre && !/El Bosque/.test(cu.nombre)) reglas.push([/C\.C\. El Bosque|\bEl Bosque\b/g, cu.nombre]);
  const lugar = cu.config?.negocio?.lugar;
  if (lugar && lugar !== "el centro comercial") reglas.push([/\bdel centro comercial\b/g, lugar.startsWith("el ") ? "d" + lugar : "de " + lugar], [/\bel centro comercial\b/g, lugar]);
  if (!reglas.length) return;
  personalizar.hecho = true;
  const cambiar = (s) => reglas.reduce((t, [re, v]) => t.replace(re, v), s);
  const nodo = (n) => {
    if (n.nodeType === 3) { const t = cambiar(n.nodeValue); if (t !== n.nodeValue) n.nodeValue = t; return; }
    if (n.nodeType !== 1 || n.tagName === "SCRIPT" || n.tagName === "STYLE") return;
    for (const a of ["placeholder", "aria-label", "title", "alt"]) { const v = n.getAttribute(a); if (v) { const t = cambiar(v); if (t !== v) n.setAttribute(a, t); } }
    for (const h of n.childNodes) nodo(h);
  };
  nodo(document.body);
  new MutationObserver((ms) => { for (const m of ms) { if (m.type === "characterData") nodo(m.target); for (const n of m.addedNodes) nodo(n); } })
    .observe(document.body, { childList: true, subtree: true, characterData: true });
}

const mayus = (s) => String(s || "").charAt(0).toUpperCase() + String(s || "").slice(1);
// config.redes.instagram puede ser texto («@usuario») o un objeto ({ usuario, bio, web }).
const igCfg = () => { const ig = S.cuenta?.config?.redes?.instagram; return typeof ig === "string" ? { usuario: ig.replace(/^@/, "").trim() } : ig && typeof ig === "object" && !Array.isArray(ig) ? ig : {}; };
const igUsuario = () => igCfg().usuario || String(S.cuenta?.nombre || "cuenta").toLowerCase().normalize("NFD").replace(/[^a-z0-9]/g, "");
const igBio = () => [...String(igCfg().bio || "").split("\n").filter(Boolean).map(esc), igCfg().web ? `<span class="ig-h">${esc(igCfg().web)}</span>` : ""].filter(Boolean).join("<br>");
function aplicarConfig(cu) {
  const nom = cu?.asistente || "Asistente";
  const g = $("#guiaNom"); if (g) g.textContent = nom;
  const mic = $("#guiaMic"); if (mic) mic.setAttribute("aria-label", `Hablar con ${nom}`);
  const tx = $("#guiaTxt"); if (tx) tx.placeholder = `Pregúntale a ${nom}…`;
  const cf = cu?.config;
  if (cf && Array.isArray(cf.areas) && cf.areas.length) AREA = Object.fromEntries(cf.areas.map((a) => [a.id, { n: mayus(a.nombre_app || a.nombre), i: icoDe(a.icono) }]));
  personalizar(cu);
  if (window.UstedPanel) UstedPanel.poner(cu);   // (9-dic · N17) de usted si la cuenta lo pide (cuenta.trato = 'usted')
}
// Cuentas con varias marcas (cli_mensajes.marca): índice de sentimiento, conversaciones, quejas e intención de compra de
// cada marca, comparado con el periodo anterior. Tocar una fila filtra todo el panel por esa marca.
function marcas(r) {
  const caja = $("#marcasBox");
  const hay = [...S.msgs.values()].some((m) => m.b);
  $("#fbMarca").classList.toggle("oculto", !hay || (typeof Marcas !== "undefined" && Marcas.varias()));
  if (!hay) { caja.innerHTML = ""; return; }
  const agrupar = (lista) => lista.reduce((o, x) => { const k = x.b || marcaDe(x.z, x._ts); (o[k] ??= []).push(x); return o; }, {});
  const act = agrupar(msgsF("marca", r)), prev = agrupar(msgsF("marca", r, true));
  const cs = casosF("marca", r, true).filter((c) => (c.tipo || "queja") === "queja");
  const qx = cs.reduce((o, c) => { const k = marcaCaso(c); o[k] = (o[k] || 0) + 1; return o; }, {});
  const prom = (l) => { const p = l.filter((x) => x.p != null).map((x) => x.p); return p.length ? p.reduce((a, b) => a + b, 0) / p.length : null; };
  const filas = Object.entries(act).filter(([k]) => k !== SIN_MARCA || act[k].length > 3).sort((a, b) => (a[0] === SIN_MARCA) - (b[0] === SIN_MARCA) || b[1].length - a[1].length).map(([k, l]) => {
    const i = prom(l), ip = prom(prev[k] || []), dv = i != null && ip != null ? Math.round(i - ip) : null;
    const pos = l.filter((x) => x.s === "positivo").length, neg = l.filter((x) => x.s === "negativo").length, n = l.length;
    const on = F.marca.has(k), apag = F.marca.size && !on;
    const col = i == null ? "var(--suave)" : i >= 62 ? "var(--pos)" : i <= 45 ? "var(--neg)" : "#A35F00";   // (8-dic · N7) el ámbar como texto no se leía sobre blanco (2,2 : 1); este, 5 : 1
    return `<div class="fila-m${on ? " on" : ""}${apag ? " apagada" : ""}" data-dim="marca" data-v="${esc(k)}" data-tip="${esc(`${k}: ${pos} positivos · ${neg} negativos · ${l.filter((x) => x.ic).length} con intención de compra`)}">
      <b>${esc(k)}</b>
      <span class="ind num" style="color:${col}">${i != null ? Math.round(i) : "—"}<small>/100</small>${dv ? `<em class="${dv > 0 ? "sube" : "baja"}">${dv > 0 ? "▲" : "▼"} ${Math.abs(dv)}</em>` : ""}</span>
      <div class="bb"><i style="width:${pos / n * 100}%;background:var(--pos)"></i><i style="width:${(n - pos - neg) / n * 100}%;background:var(--neu)"></i><i style="width:${neg / n * 100}%;background:var(--neg)"></i></div>
      <span class="num">${fmt(new Set(l.map((x) => x.z)).size)}<small> conv.</small></span><span class="num">${fmt(l.filter((x) => x.ic).length)}<small> compra</small></span><span class="num">${fmt(qx[k] || 0)}<small> quejas</small></span></div>`;
  });
  // (Fase 6) Arriba, el total de la empresa: las marcas se leen contra él.
  const todo = Object.values(act).flat(), todoP = Object.values(prev).flat(), it = prom(todo), itp = prom(todoP), dt = it != null && itp != null ? Math.round(it - itp) : null;
  const posT = todo.filter((x) => x.s === "positivo").length, negT = todo.filter((x) => x.s === "negativo").length, nT = todo.length || 1;
  const total = filas.length > 1 ? `<div class="fila-m total" id="marcasTotal"><b>Toda la empresa</b>
      <span class="ind num">${it != null ? Math.round(it) : "—"}<small>/100</small>${dt ? `<em class="${dt > 0 ? "sube" : "baja"}">${dt > 0 ? "▲" : "▼"} ${Math.abs(dt)}</em>` : ""}</span>
      <div class="bb"><i style="width:${posT / nT * 100}%;background:var(--pos)"></i><i style="width:${(nT - posT - negT) / nT * 100}%;background:var(--neu)"></i><i style="width:${negT / nT * 100}%;background:var(--neg)"></i></div>
      <span class="num">${fmt(new Set(todo.map((x) => x.z)).size)}<small> conv.</small></span><span class="num">${fmt(todo.filter((x) => x.ic).length)}<small> compra</small></span><span class="num">${fmt(cs.length)}<small> quejas</small></span></div>` : "";
  caja.innerHTML = `<div class="caja" style="margin-bottom:14px"><h2><span class="ic">${ico("bandera")}</span>Por marca <span class="d">índice de sentimiento · toca una marca para filtrar</span></h2>${total}${filas.join("") || `<div class="vacio">Sin datos con estos filtros</div>`}</div>`;
}
// Interesados, origen y pruebas de manejo (verticales con ventas). Sin nombres ni teléfonos.
const INTERES_TXT = { cotizacion: "cotización", informacion: "información", reunion: "reunión", parte_de_pago: "auto en parte de pago" };
function pintarInteresados(r) {
  const caja = $("#intBox"); if (!caja) return;
  if (!S.cuenta?.config?.modulos?.interesados) { caja.innerHTML = ""; return; }
  const xs = [...(S.ints || new Map()).values()].filter((o) => o._ts >= r.a && o._ts < r.b && (S.demo || !o.d) && (!F.marca.size || F.marca.has(marcaDe(o.z, o._ts)))).sort((a, b) => b._ts - a._ts);
  const por = (f) => Object.entries(xs.reduce((o, x) => ((o[f(x)] = (o[f(x)] || 0) + 1), o), {})).sort((a, b) => b[1] - a[1]);
  const fichas = (l) => l.slice(0, 6).map(([k, n]) => `<span style="display:inline-block;border:1px solid var(--linea);border-radius:999px;padding:2px 10px;margin:2px">${esc(k)} · <b>${n}</b></span>`).join("");
  const EST = { nuevo: "Nuevo", con_asesor: "Con el asesor", contactado: "Contactado", cerrado: "Cerrado", descartado: "Descartado" };
  caja.innerHTML = `<div class="caja" style="margin-top:12px"><div class="et">${ico("carrito")} Interesados: ${fmt(xs.length)} · con el asesor: ${fmt(xs.filter((x) => x.estado === "con_asesor").length)} · pruebas de manejo: ${fmt(xs.filter((x) => x.prueba).length)}</div>
    <div style="margin:8px 0"><small>De dónde llegan</small><br>${fichas(por((x) => x.origen || "Sin dato")) || "—"}</div>
    <div style="margin:8px 0"><small>Qué buscan</small><br>${fichas(por((x) => x.modelo || "Sin modelo")) || "—"}</div>
    ${xs.slice(0, 8).map((x) => `<div style="display:flex;gap:8px;justify-content:space-between;border-top:1px solid var(--linea);padding:6px 0"><span>${esc(x.modelo || "Sin modelo")}${x.version ? " " + esc(x.version) : ""} <small>· ${esc(INTERES_TXT[x.interes] || String(x.interes || "interés").replace(/_/g, " "))}${x.prueba ? " · prueba de manejo" : ""}</small></span><small>${esc(EST[x.estado] || x.estado)}${x.origen ? " · " + esc(x.origen) : ""}</small></div>`).join("")}</div>`;
}

let pidiendoCompleto = false;
async function cargarTodo() {
  if (!TOKEN || pidiendoCompleto) return;
  pidiendoCompleto = true;
  try {
    const r = rangos();
    const d = await llamar({ accion: "datos", desde: new Date(r.pa).toISOString(), demo: S.demo });
    if (d.suspendida) { aplicarMarca(d.cuenta); $("#susTit").textContent = `${d.cuenta?.nombre ?? "La cuenta"}: servicio en pausa`; ver("vSuspendida"); pidiendoCompleto = false; return; }
    const antes = new Set(S.casos.keys()), primera = !S.cargado;
    S.msgs = new Map(d.mensajes.map((m) => [m.i, prepM(m)]));
    S.casos = new Map(d.casos.map((c) => [c.id, prepC(c)]));
    S.ops = new Map(d.opiniones.map((o) => [o.i, prepT(o)]));
    S.sorteo = new Map((d.sorteo || []).map((o) => [o.i, prepT(o)]));
    S.ints = new Map((d.interesados || []).map((o) => [o.i, prepT(o)]));
    if (d.cuenta) { S.cuenta = d.cuenta; aplicarConfig(d.cuenta); if (primera) { aplicarMarca(d.cuenta); estadoAlta(); cargarSentimiento(); iniciarMarcas(d.cuenta); restaurarFiltros(); } }
    S.ultimaSync = Date.parse(d.generado) || Date.now();
    if (!primera) avisarNuevos(antes, new Set());
    S.cargado = true;
    cargarPiloto();
    if (primera && EN_CUENTA && document.body.dataset.modo === "contenido" && tab !== "contenido") irA("contenido");   // (Fase 9) Mi cuenta → Contenido abre directo en el contenido
    ver("vPanel"); pintar();
  } catch (e) {
    if (e.enlace) ver("vError"); else if (!S.cargado) noAbrio(e); else $("#actualizado").textContent = "sin conexión · reintentando";
  }
  pidiendoCompleto = false;
}
// (Fase 9) El panel no abrió (sin internet, o el servidor no respondió o respondió incompleto): antes se quedaba en
// «Abriendo el panel…» para siempre. Ahora lo dice en simple, ofrece «Reintentar» y vuelve a probar solo cada 15 segundos.
let reabrir = null;
function noAbrio(e) {
  const c = $("#vCargando > div"); if (!c || !$("#vPanel").classList.contains("oculto")) return;
  c.innerHTML = `<div class="ico">${ico("alerta")}</div><h1>No pudimos abrir el panel</h1><p>${esc(CWError.texto(e, "Inténtalo otra vez en un momento."))}</p><p style="margin-top:16px"><button class="btn btn-blanco" type="button" id="btnReabrir">Reintentar</button></p>`;
  $("#btnReabrir").onclick = () => { c.innerHTML = `<div class="ico">◔</div><h1>Abriendo el panel…</h1>`; cargarTodo(); };
  clearTimeout(reabrir); reabrir = setTimeout(() => { if (!S.cargado && aLaVista()) cargarTodo(); }, 15000);
}
// (Fase 9 · 5-dic) El panel solo consulta cuando alguien lo mira. Con la pestaña del navegador en segundo plano o, dentro
// de Mi cuenta, con otra pestaña abierta (el marco está escondido), no pide nada: antes seguía consultando cada 5
// segundos. Al volver se pone al día enseguida, sin esperar el siguiente turno.
const marcoVisible = () => { try { const f = window.frameElement; return !f || f.getClientRects().length > 0; } catch (e) { return true; } };
const aLaVista = () => !document.hidden && marcoVisible();
let dormido = false;
function despertar() {
  if (!aLaVista()) { dormido = true; return; }
  if (!dormido) return;
  dormido = false;
  if (S.cargado && Date.now() - S.ultimaSync > 170e3) cargarTodo(); else refrescar();
  if (S.cargado && tab !== "conv") pintar();   // «hace 3 min» y los plazos vuelven a estar al día
}
async function refrescar() {
  // Con la cuenta en pausa se vuelve a preguntar seguido: al reactivarla, el panel vuelve solo.
  if (!aLaVista()) { dormido = true; return; }
  if (!S.cargado) { if (!$("#vSuspendida").classList.contains("oculto")) cargarTodo(); return; }
  if (ocupado) return;
  ocupado = true;
  try {
    const r = rangos();
    const d = await llamar({ accion: "datos", desde: new Date(r.pa).toISOString(), demo: S.demo, cambios_desde: new Date(S.ultimaSync - 90e3).toISOString() });
    if (d.suspendida) { ver("vSuspendida"); ocupado = false; return; }
    if (!$("#vSuspendida").classList.contains("oculto")) ver("vPanel");
    const antesC = new Set(S.casos.keys()), antesM = new Set(S.msgs.keys());
    for (const m of d.mensajes || []) S.msgs.set(m.i, prepM(m));
    for (const c of d.casos || []) S.casos.set(c.id, prepC(c));
    for (const o of d.opiniones || []) S.ops.set(o.i, prepT(o));
    for (const o of d.sorteo || []) S.sorteo.set(o.i, prepT(o));
    for (const o of d.interesados || []) (S.ints || (S.ints = new Map())).set(o.i, prepT(o));
    S.ultimaSync = Date.parse(d.generado) || Date.now();
    const nuevosM = new Set([...S.msgs.keys()].filter((k) => !antesM.has(k)));
    avisarNuevos(antesC, nuevosM);
    pintar(nuevosM);
    if (casoAbierto && S.casos.has(casoAbierto)) pintarLateral(S.casos.get(casoAbierto), false);
  } catch (e) {
    if (e.enlace) ver("vError"); else $("#actualizado").textContent = "sin conexión · reintentando";
  }
  ocupado = false;
}
let nuevosCasos = new Set();
function avisarNuevos(antes) {
  for (const c of S.casos.values()) if (!antes.has(c.id) && !c.demo) { nuevosCasos.add(c.id); toast(c); sonar(); setTimeout(() => nuevosCasos.delete(c.id), 15000); }
}

// ---------- Pintar ----------
function pintar(nuevosM = new Set()) {
  const cu = S.cuenta || {};
  document.title = `${cu.nombre || "Digital Whisper"} · Panel de gerencia`;
  $("#nombreCuenta").textContent = cu.nombre ? "· " + cu.nombre : "";
  $("#nomAsis").textContent = cu.asistente || "el asistente";
  $("#boscoNom").textContent = cu.asistente ? `${cu.asistente} · asistente` : "Asistente";
  $("#actualizado").textContent = "actualizado " + horaTxt(Date.now());
  $("#swDemo").classList.toggle("oculto", !cu.modo_demo);
  $("#avisoDemo").classList.toggle("oculto", !(cu.modo_demo && S.demo));
  pintarFiltros();
  const r = rangos();
  const abiertos = [...S.casos.values()].filter((c) => !esTr(c) && c.estado !== "resuelto" && pasaC(c, r.a, r.b, null));
  $("#bCasos").textContent = abiertos.length; $("#bCasos").classList.toggle("cero", !abiertos.length);
  const nAt = nParaAtender(r); $("#bAtender").textContent = nAt; $("#bAtender").classList.toggle("cero", !nAt);
  $("#bConv").textContent = fmt(msgsF(null, r).length);
  if (tab === "resumen") { marcas(r); kpis(r); pintarFamilias(r); pintarIdeas(); pintarRedes(); serie(r); dona(r); canales(r); temas(r); areas(r); calor(r); preguntas(r); destacados(r); ahora(r, nuevosM); if (typeof pintarEsencial === "function") pintarEsencial(r); }   // (F · 11-dic) lo esencial, arriba
  if (tab === "casos") tablero(r);
  if (tab === "atender") pintarAtender(r);
  if (tab === "conv") conversaciones(r, nuevosM);
  if (tab === "contenido") $("#genBase").textContent = baseTxt();
}

// (Fase 6 · 4-dic) El filtro de marca: la tira de arriba y la tabla «Por marca» son el mismo filtro (F.marca). Se recuerda por
// persona y vale también en Contenido (CS.posts son las piezas de la marca elegida; CS.todos, todas).
let marcasListo = false;
const csDeMarca = () => (typeof Marcas !== "undefined" ? Marcas.filtrar(CS.todos || []) : CS.todos || []);
function iniciarMarcas(cu) {
  if (marcasListo || typeof Marcas === "undefined") return; marcasListo = true;
  Marcas.montar($("#marcaHost"));
  const v = Marcas.iniciar({ marcas: cu.marcas || [], quien: cu.yo || "" });
  if (v) { F.marca.clear(); F.marca.add(v); }
  Marcas.alCambiar((m) => { F.marca.clear(); if (m) F.marca.add(m); CS.posts = csDeMarca(); pintar(); if (tab === "contenido") { CS.forzar = true; pintarCS(); CS.forzar = false; } });
  // (B1 · 9-dic) El color y el logo de cada marca (assets/tema-marca.js), solo si la cuenta lo tiene encendido (config.ui.tema_marca).
  // En «Todas» la cabecera queda con los colores de la cuenta, como antes; con una marca, la cabecera y la franja toman los suyos.
  if (window.TemaMarca && Marcas.varias()) llamar({ accion: "marcas" }).then((r) => {
    if (!r?.tema?.activo) return;
    const top = $(".top"); if (top && !top.querySelector(".tm-franja")) top.insertAdjacentHTML("afterbegin", '<div class="tm-franja" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div>');
    const cs = getComputedStyle(document.documentElement), v = (k) => cs.getPropertyValue(k).trim();
    TemaMarca.poner(r.tema, { inicialTodas: String(cu.nombre || "·").slice(0, 1).toUpperCase(), topTodas: v("--g900") || "#14120F", contraTop: [v("--lima"), v("--lima2")] });
  }).catch(() => {});
}
function sincMarca() {   // si se filtró desde la tabla, la tira lo refleja y lo recuerda
  if (!marcasListo || !Marcas.varias()) return;
  const v = F.marca.size === 1 ? [...F.marca][0] : "";
  if (v !== Marcas.valor() && (v === "" || Marcas.lista().includes(v))) { Marcas.elegir(v, true); CS.posts = csDeMarca(); }
}
// (8-dic · N7, pedido de Matías) Los filtros elegidos se recuerdan en este navegador, por cuenta (la marca la recuerda Marcas).
const claveF = () => "escucha-f:" + (S.cuenta?.nombre || "");
function recordarFiltros() {
  if (typeof Filtro === "undefined" || !S.cuenta || !recordarFiltros.listo) return;
  const o = {}; for (const k of Object.keys(DIM)) if (k !== "marca" && F[k].size) o[k] = [...F[k]];
  Filtro.recordar(claveF(), Object.keys(o).length ? JSON.stringify(o) : null);
}
function restaurarFiltros() {
  recordarFiltros.listo = true;
  if (typeof Filtro === "undefined") return;
  try { const o = JSON.parse(Filtro.recordar(claveF()) || "null"); if (o && typeof o === "object") for (const [k, vs] of Object.entries(o)) if (k !== "marca" && F[k] instanceof Set && Array.isArray(vs)) vs.slice(0, 30).forEach((v) => F[k].add(String(v))); } catch (e) { /* lo guardado no sirve: sin filtros */ }
}
// El periodo: un menú desplegable como los demás filtros; también se recuerda.
const PERIODOS = [["1", "Hoy"], ["7", "7 días"], ["28", "28 días"]];
function pintarPeriodo() { const h = $("#periodo"); if (h && typeof Filtro !== "undefined") h.innerHTML = Filtro.html({ etiqueta: "Periodo", opciones: PERIODOS, valor: String(S.dias), attrs: "data-periodo", act: false, clase: "fsel-fijo fsel-panel" }); }
function pintarFiltros() {
  sincMarca();
  // (8-dic · N7) Cada filtro dice lo elegido: «Canal: WhatsApp ▾», o cuántos si son varios («Canal: 2 ▾»).
  let nMas = 0;
  $$(".fb[data-dim]").forEach((b) => {
    const k = b.dataset.dim, n = F[k].size; if (n && !b.classList.contains("oculto")) nMas += n;
    b.classList.toggle("act", !!n);
    b.innerHTML = `${DIM[k]}${n ? `: <b class="fv">${esc(n === 1 ? ETIQ[k]([...F[k]][0]) : String(n))}</b>` : ""} <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10l5 5 5-5z"/></svg>`;
  });
  { const mb = $("#fbMasB"); if (mb) { mb.classList.toggle("act", !!nMas); mb.innerHTML = `Filtros${nMas ? `: <b class="fv">${nMas}</b>` : ""} <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10l5 5 5-5z"/></svg>`; } }
  recordarFiltros();
  const ch = [];
  for (const k of Object.keys(DIM)) for (const v of F[k]) ch.push(`<span class="chipf"><small>${DIM[k]}:</small> ${esc(ETIQ[k](v))}<button data-quitar="${k}" data-v="${esc(v)}" aria-label="Quitar">✕</button></span>`);
  if (F.dia) ch.push(`<span class="chipf"><small>Día:</small> ${esc(fechaCorta(F.dia))}<button data-quitar="dia">✕</button></span>`);
  if (F.hora != null) ch.push(`<span class="chipf"><small>Franja:</small> ${DIAS[F.dow]} ${F.hora}:00–${F.hora + 1}:00<button data-quitar="hora">✕</button></span>`);
  if (F.pregunta) ch.push(`<span class="chipf"><small>Pregunta:</small> ${esc(F.pregunta)}<button data-quitar="pregunta">✕</button></span>`);
  if (F.q) ch.push(`<span class="chipf"><small>Búsqueda:</small> “${esc($("#q").value)}”<button data-quitar="q">✕</button></span>`);
  $("#activos").innerHTML = ch.length ? ch.join("") + `<button class="limpiar" id="limpiar">Limpiar filtros</button>` : "";
}

function delta(act, prev, unidad, invertir) {
  if (act == null || prev == null || !isFinite(act) || !isFinite(prev) || (unidad === "%" && !prev)) return { t: "", c: "" };
  const etq = S.dias === 1 ? "ayer" : "periodo anterior";
  const dv = unidad === "%" ? Math.round((act - prev) / prev * 100) : Math.round(act - prev);
  if (!dv) return { t: `igual que ${etq === "ayer" ? "ayer" : "el " + etq}`, c: "" };
  const bueno = invertir ? dv < 0 : dv > 0;
  const u = unidad === "%" ? " %" : unidad === " pts" && Math.abs(dv) === 1 ? " pt" : unidad;
  return { t: `${dv > 0 ? "▲" : "▼"} ${Math.abs(dv)}${u} vs. ${etq}`, c: bueno ? "sube" : "baja" };
}
function indiceDe(ms) { const v = ms.filter((m) => m.p != null); return v.length ? Math.round(v.reduce((s, m) => s + m.p, 0) / v.length) : null; }
function kpis(r) {
  const m = msgsF(null, r), mp = msgsF(null, r, true);
  const ind = indiceDe(m), indP = indiceDe(mp);
  const conv = new Set(m.map((x) => x.z)).size, convP = new Set(mp.map((x) => x.z)).size;
  const esQ = (c) => (c.tipo || "queja") === "queja";
  const cp = casosF(null, r, true).filter(esQ), cpP = casosF(null, r, true, true).filter(esQ);
  const abiertos = casosF(null, r).filter((c) => c.estado !== "resuelto"), altas = abiertos.filter((c) => c.prioridad === "alta").length;
  const res = casosF(null, r).filter((c) => c.resuelto_en && Date.parse(c.resuelto_en) >= r.a).map((c) => (Date.parse(c.resuelto_en) - c._ts) / 6e4).sort((a, b) => a - b);
  const mediana = res.length ? res[Math.floor(res.length / 2)] : null;
  const canalOk = (o) => !F.canal.size || F.canal.has(o.c);
  const ops = [...S.ops.values()].filter((o) => o._ts >= r.a && o._ts < r.b && canalOk(o)), opsP = [...S.ops.values()].filter((o) => o._ts >= r.pa && o._ts < r.pb && canalOk(o));
  const prom = (a) => a.length ? a.reduce((s, o) => s + o.v, 0) / a.length : null;
  const op = prom(ops), opP = prom(opsP);
  const so = [...S.sorteo.values()].filter((o) => o._ts >= r.a && o._ts < r.b && canalOk(o)).length, soP = [...S.sorteo.values()].filter((o) => o._ts >= r.pa && o._ts < r.pb && canalOk(o)).length;
  const t = [
    { et: `${ico("corazon")} Índice de sentimiento`, v: ind ?? "—", s: "/100", d: delta(ind, indP, " pts"), med: ind, calc: true,
      sub: (() => { const n = m.filter((x) => x.p != null).length; return n ? `promedio de ${fmt(n)} ${n === 1 ? "mensaje" : "mensajes"}${n < 30 ? " · pocos: cambia rápido" : ""}` : ""; })() },
    { et: `${ico("chat")} Conversaciones`, v: fmt(conv), d: delta(conv, convP, "%"), sub: `${fmt(m.length)} mensajes`, ir: "conv" },
    { et: `${ico("megafono")} Quejas recibidas`, v: fmt(cp.length), d: delta(cp.length, cpP.length, "%", true), ir: "casos" },
    { et: `${ico("alerta")} Casos sin resolver`, v: fmt(abiertos.length), d: { t: altas ? `${altas} de prioridad alta` : "ninguno de prioridad alta", c: altas ? "baja" : "sube" }, alerta: altas > 0, ir: "abiertos" },
    { et: `${ico("persona")} Para atender`, v: fmt(nParaAtender(r)), d: { t: `${fmt(traspasosF(r).filter((c) => c.estado === "abierto").length)} sin tomar`, c: "" }, sub: `lo pasó ${S.cuenta?.asistente || "el asistente"} · no son quejas`, ir: "atender", cls: "para" },
    { et: `${ico("reloj")} Tiempo de resolución`, v: mediana != null ? durTxt(mediana) : "—", d: { t: res.length ? `mediana de ${res.length} casos resueltos` : "sin casos resueltos en el periodo", c: "" } },
    { et: `${ico("estrella")} Opinión de la visita`, v: op != null ? op.toFixed(1).replace(".", ",") : "—", s: "/5", d: delta(op != null ? op * 10 : null, opP != null ? opP * 10 : null, ""), sub: (S.cuenta?.config?.modulos && !S.cuenta.config.modulos.sorteo ? `${fmt(ops.length)} opiniones` : `${fmt(ops.length)} opiniones · ${fmt(so)} al sorteo`) + (F.marca?.size ? " · todas las marcas" : ""), est: op },
  ];
  // La opinión se compara en décimas (×10): se muestra como ▲ 2 = 0,2 puntos.
  if (t[5].d.t) t[5].d.t = t[5].d.t.replace(/(\d+)/, (n) => (Number(n) / 10).toFixed(1).replace(".", ","));
  if (S.cuenta?.config?.modulos?.interesados) {
    const ic = m.filter((x) => x.ic), icP = mp.filter((x) => x.ic);
    t.splice(2, 0, { et: `${ico("carrito")} Intención de compra`, v: fmt(ic.length), d: delta(ic.length, icP.length, "%"), sub: `${fmt(new Set(ic.map((x) => x.z)).size)} conversaciones` });
  }
  pintarInteresados(r);
  // (N14 · 8-dic) Lo que pide acción va primero: «Para atender», casos sin resolver, quejas e intención de compra; después lo informativo.
  { const pri = (x) => (/Para atender/.test(x.et) ? 0 : /Casos sin resolver/.test(x.et) ? 1 : /Quejas recibidas/.test(x.et) ? 2 : /Intención de compra/.test(x.et) ? 3 : 4); t.sort((a, b) => pri(a) - pri(b)); }
  $("#kpis").innerHTML = t.map((x) => `<div class="caja kpi${x.alerta ? " alerta" : ""}${x.ir ? " click" : ""}${x.cls ? " " + x.cls : ""}" ${x.ir ? `data-ir="${x.ir}"` : ""}>
    <div class="et">${x.et}</div><div class="v num">${esc(x.v)}${x.s ? `<small>${x.s}</small>` : ""}</div>
    ${x.med != null ? `<div class="medidor"><i style="left:${Math.max(1, Math.min(99, x.med))}%"></i></div>` : ""}
    ${x.est != null ? `<div class="estrellas">${"★".repeat(Math.round(x.est))}${"☆".repeat(5 - Math.round(x.est))}</div>` : ""}
    <div class="dl ${x.d.c}">${esc(x.d.t || x.sub || "")}</div>${x.d.t && x.sub ? `<div class="dl">${esc(x.sub)}</div>` : ""}${x.calc ? `<button class="lnk" data-calculo>¿Cómo se calcula?</button>` : ""}</div>`).join("");
}

function serie(r) {
  const m = msgsF("dia", r);
  const porHora = S.dias === 1;
  let claves;
  if (porHora) claves = HORAS.map((h) => String(h));
  else { claves = []; for (let t = inicioDia(r.a); t < r.b; t += 864e5) claves.push(diaDe(t + 3600e3)); claves = [...new Set(claves)]; }
  const g = Object.fromEntries(claves.map((k) => [k, { pos: 0, neu: 0, neg: 0, p: [], n: 0 }]));
  for (const x of m) { const k = porHora ? String(x._h) : x._dia; const b = g[k]; if (!b) continue; b.n++; b[x.s === "positivo" ? "pos" : x.s === "negativo" ? "neg" : "neu"]++; if (x.p != null) b.p.push(x.p); }
  $("#serieD").textContent = porHora ? "hoy, por hora" : `últimos ${S.dias} días`;
  const movil = window.innerWidth < 760, W = movil ? 430 : 900, H = movil ? 250 : 230, pl = 30, pr = 30, pt = 14, pb = 28;
  const max = Math.max(4, ...claves.map((k) => g[k].n));
  const bw = (W - pl - pr) / claves.length, y = (v) => pt + (H - pt - pb) * (1 - v / max), yi = (v) => pt + (H - pt - pb) * (1 - v / 100);
  let barras = "", etq = "", pts = [];
  const cada = movil ? (claves.length > 14 ? 7 : claves.length > 8 ? 3 : 2) : (claves.length > 16 ? 4 : claves.length > 9 ? 2 : 1);
  claves.forEach((k, i) => {
    const b = g[k], xc = pl + bw * i + bw / 2, w = Math.max(5, bw * 0.64);
    const sel = porHora ? (F.hora === Number(k) && F.dow === dowDe(Date.now())) : F.dia === k;
    const apag = (porHora ? F.hora != null : !!F.dia) && !sel;
    let yb = H - pb;
    for (const [c, col] of [["neg", "var(--neg)"], ["neu", "var(--neu)"], ["pos", "var(--pos)"]]) {
      if (!b[c]) continue; const h = (H - pt - pb) * b[c] / max;
      barras += `<rect x="${xc - w / 2}" y="${yb - h}" width="${w}" height="${h}" fill="${col}" opacity="${apag ? .3 : 1}"/>`; yb -= h;
    }
    const ind = b.p.length ? Math.round(b.p.reduce((s, v) => s + v, 0) / b.p.length) : null;
    if (ind != null) pts.push([xc, yi(ind), ind]);
    const nom = porHora ? `${k}:00–${Number(k) + 1}:00` : fechaCorta(k);
    barras += `<rect class="barra" x="${pl + bw * i}" y="${pt}" width="${bw}" height="${H - pt - pb}" fill="transparent" data-k="${k}" data-tip="${esc(`${nom} · ${b.n} mensajes${ind != null ? ` · índice ${ind}` : ""}${b.neg ? ` · ${b.neg} negativos` : ""}`)}"/>`;
    if (i % cada === 0 || i === claves.length - 1) etq += `<text x="${xc}" y="${H - 8}" text-anchor="middle" font-size="11.5" font-weight="${sel ? 800 : 600}" fill="${sel ? "#043E2F" : "#56675F"}">${porHora ? k + "h" : new Date(k + "T12:00:00Z").toLocaleDateString(locEscucha(), { day: "numeric", month: "short", timeZone: "UTC" })}</text>`;
  });
  const linea = pts.map((p, i) => (i ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1)).join(" ");
  const ult = pts[pts.length - 1];
  $("#serie").innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Conversaciones y sentimiento">
    ${[0, 50, 100].map((v) => `<line x1="${pl}" x2="${W - pr}" y1="${yi(v)}" y2="${yi(v)}" stroke="#E7EBDD"/><text x="${W - pr + 6}" y="${yi(v) + 4}" font-size="10.5" fill="#8A9A90">${v}</text>`).join("")}
    <text x="${pl - 6}" y="${y(max) + 4}" font-size="10.5" fill="#8A9A90" text-anchor="end">${max}</text>
    ${barras.replace(/<rect class="barra"[^>]*\/>/g, "")}
    <path d="${linea}" fill="none" stroke="#032B21" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"/>
    ${pts.map((p) => `<circle cx="${p[0]}" cy="${p[1]}" r="3.4" fill="#fff" stroke="#032B21" stroke-width="2"/>`).join("")}
    ${ult ? `<text x="${ult[0]}" y="${ult[1] - 10}" text-anchor="middle" font-size="12.5" font-weight="800" fill="#032B21">${ult[2]}</text>` : ""}
    ${(barras.match(/<rect class="barra"[^>]*\/>/g) || []).join("")}
    ${etq}</svg>`;
}

function dona(r) {
  const m = msgsF("sent", r);
  const c = { positivo: 0, neutral: 0, negativo: 0 };
  for (const x of m) c[x.s || "neutral"]++;
  const tot = m.length || 1, ind = indiceDe(msgsF(null, r));
  let ang = -90, arcos = "";
  const R = 52, C = 2 * Math.PI * R;
  let off = 0;
  for (const k of ["positivo", "neutral", "negativo"]) {
    const frac = c[k] / tot, len = frac * C;
    const apag = F.sent.size && !F.sent.has(k);
    if (len > 0) arcos += `<circle r="${R}" cx="66" cy="66" fill="none" stroke="${SENT_C[k]}" stroke-width="18" stroke-dasharray="${len} ${C - len}" stroke-dashoffset="${-off}" transform="rotate(-90 66 66)" opacity="${apag ? .25 : 1}" class="barra" data-sent="${k}" data-tip="${SENT[k]}: ${fmt(c[k])} (${Math.round(frac * 100)} %)"/>`;
    off += len;
  }
  $("#dona").innerHTML = `<svg viewBox="0 0 132 132">${m.length ? arcos : `<circle r="${R}" cx="66" cy="66" fill="none" stroke="#E7EBDD" stroke-width="18"/>`}
    <text x="66" y="66" text-anchor="middle" font-size="27" font-weight="800" fill="#043E2F">${ind ?? "—"}</text><text x="66" y="84" text-anchor="middle" font-size="10.5" font-weight="700" fill="#56675F">índice</text></svg>
    <div class="lst">${["positivo", "neutral", "negativo"].map((k) => `<button class="${F.sent.has(k) ? "on" : ""}" data-sent="${k}"><span class="punto" style="background:${SENT_C[k]}"></span>${SENT[k]}<b class="num">${Math.round(c[k] / tot * 100)} %</b></button>`).join("")}</div>`;
}

function filas(lista, dim, total, extra) {
  if (!lista.length) return `<div class="vacio">Sin datos con estos filtros</div>`;
  const max = Math.max(1, ...lista.map((x) => x.n));
  return lista.map((x) => {
    const on = F[dim].has(x.k), apag = F[dim].size && !on;
    return `<div class="fila-b${on ? " on" : ""}${apag ? " apagada" : ""}" data-dim="${dim}" data-v="${esc(x.k)}" data-tip="${esc(x.tip || "")}">
      <span class="nm">${x.ico || ""}${esc(x.nom)}</span><div class="bb">${extra ? extra(x, max) : `<i style="width:${x.n / max * 100}%;background:${x.col || "var(--g700)"}"></i>`}</div><span class="num">${fmt(x.n)}</span></div>`;
  }).join("");
}
function canales(r) {
  const m = msgsF("canal", r), c = {};
  for (const x of m) c[x.c] = (c[x.c] || 0) + 1;
  const tot = m.length || 1;
  $("#canales").innerHTML = filas(Object.entries(c).sort((a, b) => b[1] - a[1]).map(([k, n]) => ({ k, n, nom: CANAL[k]?.n ?? k, col: CANAL[k]?.c, ico: `<span class="punto" style="background:${CANAL[k]?.c || "#888"}"></span>`, tip: `${CANAL[k]?.n ?? k}: ${Math.round(n / tot * 100)} % de los mensajes` })), "canal", tot);
}
function temas(r) {
  const m = msgsF("tema", r), t = {};
  for (const x of m) { const k = x.m || "saludo u otro"; if (k === "saludo u otro") continue; t[k] ??= { n: 0, pos: 0, neg: 0 }; t[k].n++; if (x.s === "positivo") t[k].pos++; if (x.s === "negativo") t[k].neg++; }
  const lista = Object.entries(t).sort((a, b) => b[1].n - a[1].n).slice(0, 9).map(([k, v]) => ({ k, nom: cap(k), ...v, tip: `${cap(k)}: ${v.pos} positivos · ${v.neg} negativos` }));
  $("#temas").innerHTML = filas(lista, "tema", 0, (x, max) => { const w = x.n / max * 100; return `<i style="width:${x.pos / x.n * w}%;background:var(--pos)"></i><i style="width:${(x.n - x.pos - x.neg) / x.n * w}%;background:var(--neu)"></i><i style="width:${x.neg / x.n * w}%;background:var(--neg)"></i>`; });
}
function areas(r) {
  const cs = casosF("area", r).filter((c) => (c.tipo || "queja") === "queja"), a = {};
  for (const k of Object.keys(AREA)) a[k] = { abierto: 0, en_proceso: 0, resuelto: 0, n: 0 };
  for (const c of cs) { const x = a[c.area] ??= { abierto: 0, en_proceso: 0, resuelto: 0, n: 0 }; x[c.estado]++; x.n++; }
  const lista = Object.entries(a).sort((x, y) => y[1].n - x[1].n).map(([k, v]) => ({ k, nom: AREA[k]?.n ?? k, ico: `<span>${AREA[k]?.i || "•"}</span>`, ...v, tip: `${AREA[k]?.n ?? k}: ${v.abierto} abiertas · ${v.en_proceso} en proceso · ${v.resuelto} resueltas` }));
  $("#areas").innerHTML = cs.length ? filas(lista, "area", 0, (x, max) => `<i style="width:${x.abierto / max * 100}%;background:var(--rojo)"></i><i style="width:${x.en_proceso / max * 100}%;background:var(--ambar)"></i><i style="width:${x.resuelto / max * 100}%;background:var(--resuelto,var(--lima3))"></i>`) : `<div class="vacio">Sin quejas con estos filtros</div>`;
}
function calor(r) {
  const m = msgsF("hora", r).filter((x) => modoCalor === "todo" || x.k === "queja");
  const g = Array.from({ length: 7 }, () => Array(13).fill(0));
  for (const x of m) if (x._h >= 9 && x._h <= 21) g[x._dow][x._h - 9]++;
  const max = Math.max(1, ...g.flat());
  const base = modoCalor === "queja" ? [214, 69, 47] : [10, 83, 64];
  let h = `<span></span>${HORAS.map((x, i) => `<span class="h">${i % 2 ? "" : x}</span>`).join("")}`;
  for (let d = 0; d < 7; d++) {
    h += `<span class="dl">${DIAS[d]}</span>`;
    for (let i = 0; i < 13; i++) {
      const v = g[d][i], a = v ? 0.12 + 0.88 * v / max : 0.04, on = F.hora === HORAS[i] && F.dow === d;
      h += `<span class="c${on ? " on" : ""}" style="background:rgba(${base.join(",")},${a.toFixed(2)})" data-dow="${d}" data-h="${HORAS[i]}" data-tip="${DIAS[d]} ${HORAS[i]}:00–${HORAS[i] + 1}:00 · ${v} ${modoCalor === "queja" ? "quejas" : "mensajes"}"></span>`;
    }
  }
  $("#calor").innerHTML = h;
}
function preguntas(r) {
  const m = msgsF("pregunta", r), p = {};
  for (const x of m) if (x.q) p[x.q] = (p[x.q] || 0) + 1;
  const lista = Object.entries(p).sort((a, b) => b[1] - a[1]).slice(0, 8), max = Math.max(1, ...lista.map((x) => x[1]));
  $("#preguntas").innerHTML = lista.map(([q, n]) => `<li class="${F.pregunta === q ? "on" : ""}" style="--w:${n / max * 100}%" data-preg="${esc(q)}"><span>${esc(q)}</span><b class="num">${fmt(n)}</b></li>`).join("") || `<li style="cursor:default">Todavía no hay preguntas repetidas</li>`;
}
function destacados(r) {
  const m = msgsF(null, r).filter((x) => x.p != null && x.x && x.x.length > 18);
  const unico = (a) => { const s = new Set(); return a.filter((x) => !s.has(x.x) && s.add(x.x)); };
  const pos = unico([...m].sort((a, b) => b.p - a.p || b._ts - a._ts)).filter((x) => x.p >= 70).slice(0, 2);
  const neg = unico([...m].sort((a, b) => a.p - b.p || b._ts - a._ts)).filter((x) => x.p <= 35).slice(0, 2);
  $("#destacados").innerHTML = [...pos.map((x) => [x, ""]), ...neg.map((x) => [x, "neg"])]
    .map(([x, c]) => `<div class="cita ${c}">“${esc(x.x)}”<small>${esc(CANAL[x.c]?.n ?? x.c)} · ${esc(hace(x._ts))}${x.d ? " · ejemplo" : ""}</small></div>`).join("") || `<div class="vacio">Sin comentarios destacados</div>`;
}
function filaMsg(x, nuevo) {
  const ca = CANAL[x.c] || { n: x.c, c: "#888", i: "•" };
  // El caso al que llevó este mensaje: el primero de la conversación que se abrió después (hasta 5 min);
  // si no hay, el que se abrió justo antes (hasta 1 min: el mensaje lo completó, p. ej. con la placa).
  // Si tampoco, el más cercano de la conversación, solo para poder abrirlo con un toque.
  const deZ = [...S.casos.values()].filter((c) => c.z === x.z && Math.abs(c._ts - x._ts) < 6 * 3600e3);
  const siguiente = deZ.filter((c) => c._ts >= x._ts - 2e3 && c._ts - x._ts < 3e5).sort((p, q) => p._ts - q._ts)[0]
    || deZ.filter((c) => c._ts < x._ts && x._ts - c._ts < 6e4).sort((p, q) => q._ts - p._ts)[0];
  const caso = siguiente || deZ.sort((p, q) => Math.abs(p._ts - x._ts) - Math.abs(q._ts - x._ts))[0];
  const origen = !!siguiente;
  const marca = MZ.size ? (x.b || marcaDe(x.z, x._ts)) : null;
  return `<div class="msg${caso ? " click" : ""}${nuevo ? " nuevo" : ""}" ${caso ? `data-caso="${caso.id}"` : `data-hilo="${x.i}" title="Ver la conversación"`}><div class="cn" style="background:${ca.c}">${ca.i}</div><div>
    <div class="t">${esc(x.x)}</div>
    <div class="m"><span class="sd" style="background:${SENT_C[x.s] || "var(--neu)"}"></span>${x.k ? `<span class="tag ${x.k}">${esc(TIPO[x.k] || x.k)}</span>` : `<span class="tag">analizando…</span>`}${x.m && x.m !== "saludo u otro" ? `<span>${esc(cap(x.m))}</span>` : ""}<span>${x.w && x.w.startsWith(ca.n) ? esc(x.w) : `${esc(ca.n)}${x.w ? " · " + esc(x.w) : ""}`}</span><span>${esc(hace(x._ts))}</span>${marca && marca !== SIN_MARCA ? `<span class="tag marca">${esc(marca)}</span>` : ""}${origen ? `<span class="tag ${caso.prioridad}">${esc(caso.codigo)}</span>` : ""}${x.d ? `<span class="tag ejemplo">ejemplo</span>` : ""}</div></div></div>`;
}
function ahora(r, nuevos) {
  const m = msgsF(null, r).sort((a, b) => b._ts - a._ts);
  $("#ahoraD").textContent = `${fmt(m.filter((x) => x._ts >= inicioDia(Date.now())).length)} hoy`;
  $("#ahora").innerHTML = m.slice(0, 6).map((x) => filaMsg(x, nuevos.has(x.i))).join("") || `<div class="vacio">Todavía no hay mensajes con estos filtros</div>`;
}
function conversaciones(r, nuevos) {
  const m = msgsF(null, r).sort((a, b) => b._ts - a._ts);
  $("#convD").textContent = `${fmt(m.length)} mensajes · ${fmt(new Set(m.map((x) => x.z)).size)} conversaciones`;
  $("#convLista").innerHTML = m.slice(0, verConv).map((x) => filaMsg(x, nuevos.has(x.i))).join("") || `<div class="vacio">No hay mensajes con estos filtros</div>`;
  $("#btnMas").classList.toggle("oculto", m.length <= verConv);
}

function tarjeta(c) {
  const ar = AREA[c.area] || { n: c.area, i: "•" };
  const t = c.estado === "resuelto" && c.resuelto_en ? `resuelto en ${durTxt((Date.parse(c.resuelto_en) - c._ts) / 6e4)}` : hace(c._ts);
  const acc = c.estado === "abierto" ? `<button class="btn btn-lima" data-accion="aprobar" data-id="${c.id}">${ico("check")} Aprobar</button><button class="btn btn-claro" data-accion="decidir" data-id="${c.id}">${ico("cerrar")} No enviar a nadie</button>`
    : c.estado === "en_proceso" ? `<button class="btn btn-verde" data-accion="resuelto" data-id="${c.id}">Marcar resuelto</button>` : "";
  return `<div class="tarjeta ${c.prioridad}${nuevosCasos.has(c.id) ? " nuevo" : ""}" data-caso="${c.id}">
    <div class="ar">${ar.i} ${esc(ar.n)} · <span class="tag ${c.prioridad}">${esc(PRIO[c.prioridad])}</span><span class="cod">${esc(c.codigo)}</span></div>
    <div class="r">${esc(c.resumen || "(sin resumen)")}</div>
    <div class="m">${(MZ.size || c.marca) && marcaCaso(c) !== SIN_MARCA ? `<span class="tag marca">${esc(marcaCaso(c))}</span>` : ""}${c.zona ? `<span>${ico("pin")} ${esc(c.zona)}</span>` : ""}<span>${esc(CANAL[c.canal]?.n ?? c.canal)}</span><span>${esc(t)}</span>${chipVerif(c)}${c.app?.piloto ? `<span>${ico("robot")} decidió ${esc(S.cuenta?.asistente || "el asistente")}</span>` : ""}${c.avisados ? `<span>${ico("celular")} avisado</span>` : ""}${c.atiende?.nombre ? `<span class="tag atiende">${ico("persona")} ${esc(c.atiende.nombre)}</span>` : ""}${c.demo ? `<span class="tag ejemplo">ejemplo</span>` : ""}</div>
    ${acc ? `<div class="acc">${acc}</div>` : ""}</div>`;
}
function tablero(r) {
  const cs = casosF(null, r);
  const per = casosF(null, r, true);
  const res = cs.filter((c) => c.resuelto_en && Date.parse(c.resuelto_en) >= r.a).map((c) => (Date.parse(c.resuelto_en) - c._ts) / 6e4).sort((a, b) => a - b);
  const n = (e) => cs.filter((c) => c.estado === e).length;
  const altas = cs.filter((c) => c.estado !== "resuelto" && c.prioridad === "alta").length;
  $("#resCasos").innerHTML = [
    ["Recibidas en el periodo", fmt(per.length)], ["Abiertas", fmt(n("abierto"))], ["En proceso", fmt(n("en_proceso"))],
    ["Prioridad alta sin cerrar", fmt(altas)], ["Tiempo de resolución", res.length ? durTxt(res[Math.floor(res.length / 2)]) : "—"],
  ].map(([e, v]) => `<div class="caja"><div class="et">${e}</div><div class="v num">${v}</div></div>`).join("");
  const orden = { alta: 0, media: 1, baja: 2 };
  const cols = [["abierto", "Abiertos", "var(--rojo)"], ["en_proceso", "En proceso", "var(--ambar)"], ["resuelto", "Resueltos", "var(--resuelto-p,var(--lima))"]];
  $("#kanban").innerHTML = cols.map(([e, nom, col]) => {
    let l = cs.filter((c) => c.estado === e);
    l = e === "resuelto" ? l.sort((a, b) => Date.parse(b.resuelto_en || 0) - Date.parse(a.resuelto_en || 0)) : l.sort((a, b) => orden[a.prioridad] - orden[b.prioridad] || b._ts - a._ts);
    const lim = e === "resuelto" ? 12 : 60;
    return `<div class="col${colMovil === e ? " ver" : ""}"><h3><span class="pt" style="background:${col}"></span>${nom}<span class="n">${l.length}</span></h3>
      ${l.slice(0, lim).map(tarjeta).join("") || `<div class="vacio" style="padding:8px 6px">${e === "abierto" ? "Nada pendiente" : "Sin casos"}</div>`}
      ${l.length > lim ? `<div class="vacio" style="text-align:center">y ${l.length - lim} más · usa los filtros para encontrarlos</div>` : ""}</div>`;
  }).join("");
}

// ---------- Detalle de un caso ----------
async function abrirCaso(id) {
  const c = S.casos.get(Number(id)); if (!c) return;
  casoAbierto = c.id;
  if (typeof ESC !== "undefined") { ESC.caso = c.id; ESC.datos = null; ESC.form = null; }
  pintarLateral(c, true);
  $("#velo").classList.add("on");
  try {
    const r = await llamar({ accion: "conversacion", id: c.id });
    if (casoAbierto !== c.id) return;
    if (typeof escAbrir === "function") escAbrir(c, r.escalamiento);   // (Fase 6) a quién se escaló, qué respondió y la lección
    const ms = r.mensajes || [];
    $("#conv").innerHTML = ms.length ? ms.map((m) => {
      const t = Date.parse(m.t);
      const yo = m.dir === "entrante", propia = m.dir === "manual";
      return `<div class="bu ${yo ? "v" : propia ? "c" : "a"}"><span class="quien">${yo ? "Visitante" : propia ? `${esc(m.a || (window.UstedPanel ? UstedPanel.de("Tu equipo") : "Tu equipo"))} · ${window.UstedPanel ? UstedPanel.de("tu cuenta") : "tu cuenta"}` : esc(S.cuenta?.asistente || "Asistente")}</span>${formatoWA(m.x)}<small>${m.c === "voz" ? "llamada · " : ""}${horaTxt(t)}</small></div>`;
    }).join("") : `<div class="q">No hay más mensajes de esta conversación</div>`;
    $("#conv").scrollTop = $("#conv").scrollHeight;
  } catch (e) { $("#conv").innerHTML = `<div class="q">No se pudo cargar la conversación</div>`; }
}
function pintarLateral(c, completo) {
  const ar = AREA[c.area] || { n: c.area, i: "•" };
  const paso = (ok, t, ts) => `<div class="paso${ok ? " ok" : ""}"><i></i><span>${t}</span><small>${ts ? hace(ts) : "—"}</small></div>`;
  const nota = $("#notaCaso")?.value ?? "";
  const conv = $("#conv")?.innerHTML;
  // La recarga (cada 5 s) vuelve a pintar el detalle: se conservan la indicación escrita y el selector de motivos abierto.
  const instrAntes = completo ? null : $("#instr")?.value, cajaAntes = !completo && $("#cajaMotivo")?.children.length ? $("#cajaMotivo") : null;
  const scrollAntes = $("#lateral").scrollTop;
  const escAntes = !completo && typeof ESC !== "undefined" && ESC.caso === c.id && $("#escBox")?.querySelector("form") ? $("#escBox") : null;   // (Fase 6) lo que se esté escribiendo
  const asis = S.cuenta?.asistente || "el asistente", retenido = !!c.app?.piloto_retenido, p = retenido ? null : c.app?.prediccion;
  const acc = c.estado === "abierto" ? `<div class="decidir"><h2>Decidir</h2>
      ${retenido ? `<div class="pred">${ico("aviso")} <b>El mensaje parece querer darle órdenes a ${esc(asis)}.</b> Decide tú con lo que dice el caso.</div>` : ""}
      ${p ? `<div class="pred">${ico("robot")} <b>${esc(asis)} habría decidido:</b> ${esc({ aprobar: "aprobar y llamar al responsable", descartar: "no enviar a nadie", preguntar: "preguntarte a ti" }[p.decision] || p.decision)} (${Math.round((p.confianza || 0) * 100)} % seguro)${p.motivo ? ` · ${esc(p.motivo)}` : ""}</div>` : ""}
      <input id="instr" maxlength="200" placeholder="Indicación para el responsable (opcional)" value="${esc(p?.decision === "aprobar" && p.instruccion ? p.instruccion : "")}">
      <button class="btn btn-lima" data-accion="aprobar" data-id="${c.id}">${ico("check")} Aprobar y que ${esc(asis)} llame a ${esc(ar.n.toLowerCase())}</button>
      <div class="fila"><button class="btn btn-rojo" data-accion="decidir" data-id="${c.id}">${ico("cerrar")} No enviar a nadie</button><button class="btn btn-claro" data-accion="resuelto" data-id="${c.id}">Marcar resuelto</button></div>
      <div id="cajaMotivo"></div></div>`
    : c.estado === "en_proceso" ? `<button class="btn btn-verde" data-accion="resuelto" data-id="${c.id}">Marcar resuelto</button>` : `<button class="btn btn-claro" data-accion="abierto" data-id="${c.id}">Reabrir</button>`;
  $("#lateral").innerHTML = `<div class="lat-cab"><button class="x" id="cerrarLat" aria-label="Cerrar">✕</button>
    <div class="cod">${esc(c.codigo)}${c.demo ? " · EJEMPLO" : ""}</div><h3>${esc(c.resumen || "(sin resumen)")}</h3>
    <div style="display:flex;gap:6px;flex-wrap:wrap"><span class="tag ${c.prioridad}">Prioridad ${esc(PRIO[c.prioridad]).toLowerCase()}</span><span class="tag ${c.estado}">${esc(ESTADO[c.estado])}</span>${chipVerif(c)}</div>${c.app?.descartado ? `<div class="pred" style="margin-top:8px">${ico("cerrar")} No se envió a nadie · ${esc(c.app.descartado.motivo || "")}${c.app.descartado.por ? ` · ${esc(c.app.descartado.por)}` : ""}</div>` : c.app?.piloto ? `<div class="pred" style="margin-top:8px">${ico("robot")} Lo decidió ${esc(S.cuenta?.asistente || "el asistente")} (piloto automático)</div>` : ""}</div>
    <div class="lat-cuerpo">
      <div class="datos"><div><small>Área</small><b>${ar.i} ${esc(ar.n)}</b></div><div><small>Canal</small><b>${esc(CANAL[c.canal]?.n ?? c.canal)}</b></div>
        <div><small>Zona</small><b>${esc(c.zona || "No la indicó")}</b></div><div><small>Hora del hecho</small><b>${esc(c.hora || "No la indicó")}</b></div>
        <div><small>Tema</small><b>${esc(cap(c._tema))}</b></div><div><small>Contacto</small><b>${c.contacto ? "Dejó un contacto" : "Sin contacto"}</b></div></div>
      <div class="linea-t">${paso(true, "Recibido", c._ts)}${paso(!!c.en_proceso_en || c.estado !== "abierto", "En atención", c.en_proceso_en ? Date.parse(c.en_proceso_en) : null)}${paso(c.estado === "resuelto", "Resuelto", c.resuelto_en ? Date.parse(c.resuelto_en) : null)}</div>
      ${c.detalle ? `<div class="datos" style="grid-template-columns:1fr"><div><small>Más detalle</small><b style="font-weight:600">${esc(c.detalle)}</b></div></div>` : ""}
      <div><h2 style="margin:0 0 8px;font-size:14px;color:var(--g800)">Conversación</h2><div class="conv" id="conv">${completo || !conv ? `<div class="q">Cargando…</div>` : conv}</div></div>
      <div id="escBox"></div>
      <div><h2 style="margin:0 0 8px;font-size:14px;color:var(--g800)">Nota interna</h2><textarea class="nota" id="notaCaso" placeholder="Qué se hizo, quién lo atendió…">${esc(completo ? (c.nota || "") : nota)}</textarea></div>
      <div class="lat-acc">${acc}</div>
    </div>`;
  if (instrAntes != null && $("#instr")) $("#instr").value = instrAntes;
  if (cajaAntes && $("#cajaMotivo")) $("#cajaMotivo").replaceWith(cajaAntes);
  if (escAntes) $("#escBox").replaceWith(escAntes); else if (typeof escPintar === "function") escPintar(c);   // (Fase 6) quién lo atiende
  if (!completo) $("#lateral").scrollTop = scrollAntes;
}
const VERIF = { ubicacion: `${ico("pin")} Verificado en el C.C.`, foto: `${ico("camara")} Con foto`, sin_verificar: `${ico("pregunta")} Sin verificar` };
const chipVerif = (c) => (c.verif?.bloqueado ? `<span class="verif">${ico("prohibido")} Bloqueado</span>` : VERIF[c.verificacion] ? `<span class="verif${c.verificacion === "sin_verificar" ? "" : " ok"}">${VERIF[c.verificacion]}</span>` : "");
async function aprobarCaso(id, boton) {
  const c = S.casos.get(Number(id)); if (!c) return;
  if (boton) boton.disabled = true;
  try {
    const r = await app({ accion: "aprobar", caso: c.id, instruccion: casoAbierto === c.id ? ($("#instr")?.value || "").trim() : "" });
    const nombres = (r.tarea?.pasos || []).filter((x) => x.tipo === "llamada").map((x) => x.txt).pop();
    toastTxt(r.ya ? "Ya hay una tarea en curso para este caso" : r.llamados ? (nombres || `${S.cuenta?.asistente || "el asistente"} está llamando al responsable`) : "Aprobado · nadie del área tiene la app con llamadas activas");
    c.estado = "en_proceso"; c.en_proceso_en = c.en_proceso_en || new Date().toISOString(); prepC(c); pintar(); cargarPiloto();
    if (casoAbierto === c.id) pintarLateral(c, false);
  } catch (e) { toastTxt(CWError.texto(e, "No se pudo aprobar. Inténtalo otra vez.")); if (boton) boton.disabled = false; }
}
const MOTIVOS = [["falso", "Es falso o una broma"], ["resuelto", "Ya se resolvió"], ["repetido", "Repetido: ya hay alguien atendiendo"], ["no_corresponde", "No nos corresponde"], ["no_prioritario", "No es prioritario ahora"], ["otro", "Otro"]];
function elegirMotivo(id) {
  const caja = $("#cajaMotivo"); if (!caja) return;
  let tipo = null;
  caja.innerHTML = `<div style="display:flex;flex-direction:column;gap:8px;margin-top:4px"><b style="font-size:13px;color:var(--g800)">¿Por qué no enviar a nadie? Con tu motivo, ${esc(S.cuenta?.asistente || "el asistente")} aprende a decidir.</b>
    <div class="motivos">${MOTIVOS.map(([k, t]) => `<button type="button" data-m="${k}">${esc(t)}</button>`).join("")}</div>
    <input id="motivoTxt" maxlength="200" placeholder="Detalle (opcional)"><button class="btn btn-verde" id="motivoOk" disabled>Confirmar</button></div>`;
  for (const b of caja.querySelectorAll("[data-m]")) b.onclick = () => { tipo = b.dataset.m; for (const x of caja.querySelectorAll("[data-m]")) x.classList.toggle("on", x === b); $("#motivoOk").disabled = false; };
  $("#motivoTxt").oninput = () => { $("#motivoOk").disabled = !tipo && !$("#motivoTxt").value.trim(); };
  $("#motivoOk").onclick = async (ev) => {
    ev.target.disabled = true;
    try {
      await app({ accion: "descartar", caso: id, motivo_tipo: tipo || "otro", motivo: $("#motivoTxt").value.trim() });
      const c = S.casos.get(Number(id)); const ahora = new Date().toISOString();
      if (c) { c.estado = "resuelto"; c.resuelto_en = ahora; c.app = { ...(c.app || {}), descartado: { motivo: $("#motivoTxt").value.trim() || MOTIVOS.find((m) => m[0] === tipo)?.[1] } }; prepC(c); pintar(); if (casoAbierto === c.id) pintarLateral(c, false); }
      toastTxt("Listo: no se envía a nadie. Motivo guardado"); cargarPiloto();
    } catch (e) { toastTxt(CWError.texto(e, "No se pudo guardar. Inténtalo otra vez.")); ev.target.disabled = false; }
  };
  caja.scrollIntoView({ block: "nearest", behavior: "smooth" });
}
// Piloto automático: el mismo que en la app de la gerencia.
async function cargarPiloto() { try { S.piloto = await app({ accion: "piloto" }); pintarPiloto(); if (tab === "aprende") pintarAprende(); } catch (e) { /* sin piloto */ } }
function pintarPiloto() {
  const el = $("#piloto"), p = S.piloto; if (!el || !p) return;
  const asis = S.cuenta?.asistente || "el asistente", listo = p.comparadas >= 10 && p.pct >= 80;
  el.className = "piloto" + (p.activo ? " on" : "");
  el.innerHTML = `<div class="pt"><h2>${ico("robot")} ${p.activo ? `${esc(asis)} está a cargo` : "Piloto automático"}</h2>
    <p>${p.activo ? `${esc(asis)} aprueba los casos nuevos y llama al responsable. Si cree que no hay que enviar a nadie, te lo propone y tú lo confirmas. Si no está seguro, o el mensaje parece querer darle órdenes, te pregunta. Recibes un aviso de cada decisión.${p.piloto_hoy ? ` Hoy decidió ${p.piloto_hoy}.` : ""}`
      : p.comparadas ? `Coincide contigo en <b>${p.coincide} de ${p.comparadas}</b> decisiones (${p.pct} %). ${listo ? "Ya está listo para hacerse cargo." : "Aprende de cada decisión y de su motivo."}` : `Cada vez que apruebas o no envías a nadie, ${esc(asis)} aprende. Aquí verás cuánto coincide contigo.`}</p>
    ${!p.activo && p.comparadas ? `<div class="barra"><i style="width:${p.pct}%"></i></div>` : ""}
    <button class="lnk" data-ir-aprende>Qué falta para activarlo y qué hace solo</button></div>
    <button class="btn" id="btnPiloto">${p.activo ? `${ico("persona")} Retomar el control` : `${ico("robot")} Poner a ${esc(asis)} a cargo`}</button>`;
  $("#btnPiloto").onclick = async (ev) => {
    const b = ev.currentTarget, activo = !p.activo;
    if (activo && !b.dataset.seguro) { b.dataset.seguro = "1"; b.textContent = `¿Seguro? ${asis} decidirá los casos nuevos. Clic otra vez`; return; }
    b.disabled = true;
    try { S.piloto = await app({ accion: "piloto", activo }); pintarPiloto(); toastTxt(activo ? `${asis} quedó a cargo` : "Retomaste el control"); }
    catch (e) { toastTxt(CWError.texto(e, "No se pudo cambiar. Inténtalo otra vez.")); b.disabled = false; }
  };
}

function cerrarLateral() { $("#velo").classList.remove("on"); casoAbierto = null; }
async function cambiarEstado(id, estado, boton) {
  const c = S.casos.get(Number(id)); if (!c) return;
  if (boton) boton.disabled = true;
  const nota = casoAbierto === c.id ? ($("#notaCaso")?.value || "").trim() : "";
  try {
    if (estado === "abierto") await llamar({ accion: "caso", id: c.id, estado, ...(nota ? { nota } : {}) });
    else await app({ accion: "caso", id: c.id, estado, ...(nota ? { nota } : {}) });
    const ahora = new Date().toISOString();
    c.estado = estado; if (nota) c.nota = nota;
    if (estado === "en_proceso") c.en_proceso_en = ahora;
    if (estado === "resuelto") { c.resuelto_en = ahora; if (!c.en_proceso_en) c.en_proceso_en = ahora; }
    if (estado === "abierto") c.resuelto_en = null;
    prepC(c); pintar();
    if (casoAbierto === c.id) pintarLateral(c, false);
  } catch (e) { toastTxt(CWError.texto(e, "No se pudo actualizar. Inténtalo otra vez.")); if (boton) boton.disabled = false; }
}

// ---------- Avisos ----------
let ac = null;
document.addEventListener("pointerdown", () => { try { if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); } catch (e) {} });
function sonar() {
  try { navigator.vibrate && navigator.vibrate([180, 90, 180]); } catch (e) {}
  try {
    if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)();
    [0, 0.18].forEach((t, i) => { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = i ? 880 : 660; g.gain.setValueAtTime(0.0001, ac.currentTime + t); g.gain.exponentialRampToValueAtTime(0.18, ac.currentTime + t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + t + 0.25); o.connect(g).connect(ac.destination); o.start(ac.currentTime + t); o.stop(ac.currentTime + t + 0.3); });
  } catch (e) {}
}
function toast(c) {
  const ar = AREA[c.area] || { n: c.area, i: "•" };
  const d = document.createElement("div"); d.className = "toast" + (c.prioridad === "alta" ? " alta" : "");
  const ped = c.tipo === "traspaso"; // lo que el asistente pasa a una persona (cotizar, comprar, cita) es un pedido, no una queja
  d.innerHTML = `<b>${ico(c.prioridad === "alta" ? "alerta" : ped ? "persona" : "megafono")} ${ped ? (c.prioridad === "alta" ? "Pedido urgente" : "Nuevo pedido") : c.prioridad === "alta" ? "Queja de prioridad alta" : "Nueva queja"} · ${ar.i} ${esc(ar.n)}</b><p>${esc(c.resumen || "")}</p><small>${esc(c.codigo)} · ${esc(CANAL[c.canal]?.n ?? c.canal)}${c.zona ? " · " + esc(c.zona) : ""} · tocar para ver</small>`;
  d.onclick = () => { d.remove(); abrirCaso(c.id); };
  $("#toasts").appendChild(d); setTimeout(() => d.remove(), 12000);
}

// ---------- QR ----------
function modal(tit, opciones) {
  let i = 0;
  const poner = () => {
    const o = opciones[i];
    $("#mTit").textContent = tit; $("#mTxt").textContent = o.txt; $("#mLink").href = o.url; $("#mLink").textContent = o.boton || "Abrir";
    try { const q = qrcode(0, o.cara ? "H" : "M"); q.addData(o.url); q.make(); $("#mQr").innerHTML = q.createImgTag(6, 0); } catch (e) { $("#mQr").textContent = o.url; }
    $("#mCara").classList.toggle("oculto", !o.cara || !$("#mCara").src);
    $$("#mTabs button").forEach((b, k) => b.classList.toggle("on", k === i));
  };
  $("#mTabs").classList.toggle("oculto", opciones.length < 2);
  $("#mTabs").innerHTML = opciones.map((o) => `<button>${esc(o.t)}</button>`).join("");
  $$("#mTabs button").forEach((b, k) => (b.onclick = () => { i = k; poner(); }));
  poner();
  $("#modal").classList.remove("oculto");
}

// ---------- Eventos ----------
$("#periodo").addEventListener("change", (e) => { if (!e.target.matches("select[data-periodo]")) return; S.dias = [1, 7, 28].includes(Number(e.target.value)) ? Number(e.target.value) : 7; if (typeof Filtro !== "undefined") Filtro.recordar("escucha-dias", S.dias === 7 ? null : S.dias); F.dia = null; F.hora = F.dow = null; cargarTodo(); });
{ const g = typeof Filtro !== "undefined" ? Number(Filtro.recordar("escucha-dias")) : 0; if ([1, 28].includes(g)) S.dias = g; pintarPeriodo(); }
// En el celular, «Filtros» abre y cierra el resto de los filtros (en la computadora se ven todos en la fila).
$("#fbMasB")?.addEventListener("click", () => { const ab = !$(".filtros").classList.contains("mas-abiertos"); $(".filtros").classList.toggle("mas-abiertos", ab); $("#fbMasB").setAttribute("aria-expanded", String(ab)); });
$("#chkDemo").addEventListener("change", (e) => { S.demo = e.target.checked; cargarTodo(); });
$("#tabs").addEventListener("click", (e) => { const b = e.target.closest("button[data-tab]"); if (b) irA(b.dataset.tab); });
function irA(t) {
  if (EN_CUENTA && (t === "contenido") !== (document.body.dataset.modo === "contenido")) { modoCuenta(t === "contenido" ? "contenido" : "panel"); try { window.parent.postMessage({ cw: "panel-ir", v: t === "contenido" ? "contenido" : "panel" }, location.origin); } catch (e) { /* sin página de afuera */ } }
  tab = t; $$("#tabs button").forEach((x) => x.classList.toggle("on", x.dataset.tab === t));
  $("#tResumen").classList.toggle("oculto", t !== "resumen"); $("#tCasos").classList.toggle("oculto", t !== "casos"); $("#tAtender").classList.toggle("oculto", t !== "atender"); $("#tConv").classList.toggle("oculto", t !== "conv"); $("#tContenido").classList.toggle("oculto", t !== "contenido"); $("#tAprende").classList.toggle("oculto", t !== "aprende");
  if (t === "contenido") abrirContenido();
  if (t === "aprende") abrirAprende();
  pintar();
}
let tq = null;
$("#q").addEventListener("input", (e) => { clearTimeout(tq); tq = setTimeout(() => { F.q = norm(e.target.value.trim()); pintar(); }, 220); });
$("#btnMas").addEventListener("click", () => { verConv += 80; pintar(); });
$("#colsel").addEventListener("click", (e) => { const b = e.target.closest("button[data-c]"); if (!b) return; colMovil = b.dataset.c; $$("#colsel button").forEach((x) => x.classList.toggle("on", x === b)); pintar(); });
$("#modoCalor").addEventListener("click", (e) => { const b = e.target.closest("button[data-m]"); if (!b) return; modoCalor = b.dataset.m; $$("#modoCalor button").forEach((x) => x.classList.toggle("on", x === b)); pintar(); });

document.addEventListener("click", (e) => {
  const t = e.target;
  const q = t.closest("[data-quitar]");
  if (q) { const k = q.dataset.quitar; if (k === "dia") F.dia = null; else if (k === "hora") F.hora = F.dow = null; else if (k === "pregunta") F.pregunta = null; else if (k === "q") { F.q = ""; $("#q").value = ""; } else F[k].delete(q.dataset.v); pintar(); return; }
  if (t.closest("#limpiar")) { limpiarFiltros(); return; }
  const acc = t.closest("[data-accion]");
  if (acc) {
    e.stopPropagation();
    const a = acc.dataset.accion;
    if (a === "aprobar") return aprobarCaso(acc.dataset.id, acc);
    if (a === "decidir") { if (casoAbierto !== Number(acc.dataset.id)) { abrirCaso(acc.dataset.id); setTimeout(() => elegirMotivo(Number(acc.dataset.id)), 300); } else elegirMotivo(Number(acc.dataset.id)); return; }
    cambiarEstado(acc.dataset.id, a, acc); return;
  }
  if (t.closest("#cerrarLat") || t.id === "velo") { cerrarLateral(); return; }
  const fb = t.closest(".fb[data-dim]");
  if (fb) { abrirPop(fb); return; }
  if (!t.closest("#pop")) cerrarPop();
  const fila = t.closest(".fila-b[data-dim], .fila-m[data-dim]");
  if (fila) { alternar(fila.dataset.dim, fila.dataset.v); return; }
  const se = t.closest("[data-sent]");
  if (se) { alternar("sent", se.dataset.sent); return; }
  const bar = t.closest(".barra[data-k]");
  if (bar) {
    const k = bar.dataset.k;
    if (S.dias === 1) { const d = dowDe(Date.now()), h = Number(k); if (F.hora === h && F.dow === d) F.hora = F.dow = null; else { F.hora = h; F.dow = d; } }
    else F.dia = F.dia === k ? null : k;
    pintar(); return;
  }
  const cel = t.closest(".calor .c");
  if (cel) { const d = Number(cel.dataset.dow), h = Number(cel.dataset.h); if (F.hora === h && F.dow === d) F.hora = F.dow = null; else { F.hora = h; F.dow = d; } pintar(); return; }
  const pr = t.closest("[data-preg]");
  if (pr) { F.pregunta = F.pregunta === pr.dataset.preg ? null : pr.dataset.preg; pintar(); return; }
  const ir = t.closest(".kpi[data-ir]");
  if (ir) { const v = ir.dataset.ir; if (v === "abiertos") { F.estado = new Set(["abierto", "en_proceso"]); irA("casos"); } else irA(v); return; }
  const caso = t.closest("[data-caso]");
  if (caso) { abrirCaso(caso.dataset.caso); return; }
});
document.addEventListener("keydown", (e) => { if (e.key === "Escape") { cerrarLateral(); cerrarPop(); $("#modal").classList.add("oculto"); if (typeof cerrarGuia === "function" && !$("#guia").classList.contains("oculto")) cerrarGuia(); } });

// Menú de cada filtro, con cuántos mensajes o casos hay en cada opción.
function opcionesDe(dim) {
  const r = rangos(), cuenta = {};
  if (["area", "prio", "estado"].includes(dim)) {
    for (const c of casosF(dim, r)) { const v = dim === "area" ? c.area : dim === "prio" ? c.prioridad : c.estado; cuenta[v] = (cuenta[v] || 0) + 1; }
    const base = dim === "area" ? Object.keys(AREA) : dim === "prio" ? Object.keys(PRIO) : Object.keys(ESTADO);
    return { lista: base.map((k) => [k, cuenta[k] || 0]), unidad: "casos" };
  }
  for (const m of msgsF(dim, r)) { const v = dim === "marca" ? (m.b || marcaDe(m.z, m._ts)) : dim === "canal" ? m.c : dim === "tipo" ? (m.k || "otro") : dim === "sent" ? (m.s || "neutral") : dim === "fam" ? (famDe(m) || "neutra") : (m.m || "saludo u otro"); cuenta[v] = (cuenta[v] || 0) + 1; }
  let base = dim === "canal" ? Object.keys(CANAL).filter((k) => cuenta[k] || F.canal.has(k)) : dim === "tipo" ? Object.keys(TIPO) : dim === "sent" ? Object.keys(SENT) : dim === "fam" ? Object.keys(FAM) : Object.keys(cuenta).sort((a, b) => cuenta[b] - cuenta[a]);
  return { lista: base.map((k) => [k, cuenta[k] || 0]), unidad: "mensajes" };
}
function abrirPop(boton) {
  const dim = boton.dataset.dim, pop = $("#pop");
  if (!pop.classList.contains("oculto") && pop.dataset.dim === dim) { cerrarPop(); return; }
  const { lista, unidad } = opcionesDe(dim);
  const ico = (k) => dim === "canal" ? `<span class="punto" style="background:${CANAL[k]?.c}"></span>` : dim === "sent" ? `<span class="punto" style="background:${SENT_C[k]}"></span>` : dim === "fam" ? `<span class="punto" style="background:${FAM[k]?.c}"></span>` : dim === "area" ? `<span>${AREA[k]?.i}</span>` : "";
  pop.dataset.dim = dim;
  pop.innerHTML = `<h4>${DIM[dim]} · ${unidad}</h4>${lista.map(([k, n]) => `<label><input type="checkbox" value="${esc(k)}" ${F[dim].has(k) ? "checked" : ""}>${ico(k)}${esc(ETIQ[dim](k))}<span class="cnt num">${fmt(n)}</span></label>`).join("")}
    <div class="pie"><button data-todo="0">Quitar selección</button><button data-cerrar>Listo</button></div>`;
  pop.classList.remove("oculto");
  const rc = boton.getBoundingClientRect();
  const w = pop.offsetWidth;
  pop.style.left = Math.max(8, Math.min(window.innerWidth - w - 8, rc.left)) + "px";
  pop.style.top = (rc.bottom + 8) + "px";
  pop.onchange = (e) => { const v = e.target.value; e.target.checked ? F[dim].add(v) : F[dim].delete(v); pintar(); };
  pop.onclick = (e) => { if (e.target.closest("[data-todo]")) { F[dim].clear(); $$("input", pop).forEach((x) => (x.checked = false)); pintar(); } if (e.target.closest("[data-cerrar]")) cerrarPop(); };
}
function cerrarPop() { $("#pop").classList.add("oculto"); $("#pop").dataset.dim = ""; }
window.addEventListener("resize", () => { cerrarPop(); clearTimeout(window._rz); window._rz = setTimeout(() => S.cargado && pintar(), 250); });
window.addEventListener("scroll", cerrarPop, { passive: true });
$(".filtros-in").addEventListener("scroll", cerrarPop);

// Información al pasar el dedo o el ratón.
const tip = $("#tip");
document.addEventListener("pointermove", (e) => {
  const el = e.target.closest?.("[data-tip]");
  if (!el || !el.dataset.tip) { tip.classList.remove("on"); return; }
  tip.textContent = el.dataset.tip; tip.classList.add("on");
  const x = Math.min(window.innerWidth - tip.offsetWidth - 10, e.clientX + 14), y = Math.max(10, e.clientY - tip.offsetHeight - 12);
  tip.style.left = x + "px"; tip.style.top = y + "px";
});
document.addEventListener("pointerdown", (e) => { if (!e.target.closest?.("[data-tip]")) tip.classList.remove("on"); });
window.addEventListener("scroll", () => tip.classList.remove("on"), { passive: true });

$("#btnReporte").addEventListener("click", async () => {
  const b = $("#btnReporte"); b.disabled = true; b.textContent = "Escribiendo…";
  $("#reporte").innerHTML = `<span style="color:var(--suave)">La IA está leyendo la semana…</span>`;
  try {
    const r = await llamar({ accion: "reporte", regenerar: true, demo: S.demo });
    $("#reporte").innerHTML = esc(r.texto).replace(/^(.+:)\s*$/gm, '<span class="tt">$1</span>');
  } catch (e) { $("#reporte").textContent = CWError.texto(e, "No se pudo generar ahora. Inténtalo otra vez."); }
  b.disabled = false; b.textContent = "Generar de nuevo";
});
$("#btnCel").addEventListener("click", () => {
  const nom = S.cuenta?.asistente || "el asistente";
  modal("En tu celular", [
    { t: `App de ${nom}`, txt: `Escanea e instala la app de ${nom}: lo más importante del panel, los casos, el chat con ${nom} y el contenido. Cuando entra algo urgente, ${nom} te llama ahí; si lo apruebas, llama al responsable y tú ves el avance.`, url: `https://creativewhisper.net/bosco/#t=${TOKEN}`, boton: "Abrir la app", cara: true },
    { t: "Panel completo", txt: "Escanea para abrir este mismo panel en tu celular. Cada queja nueva llega al instante, con aviso y vibración.", url: location.href, boton: "Abrir el panel" },
  ]);
});
$("#btnHablar").addEventListener("click", abrirGuia);
function probarVisitante() {
  const cu = S.cuenta || {}, nom = cu.asistente || "el asistente", ops = [];
  if (cu.wa_demo) ops.push({ t: "WhatsApp", txt: `Escanea como lo haría un visitante: se abre el chat de WhatsApp con ${nom}. Escríbele, mándale una foto o llámalo. Deja una queja y mírala llegar aquí.`, url: cu.wa_demo, boton: "Abrir el chat", cara: true });
  if (cu.web) ops.push({ t: "Web nueva", txt: `Se abre la web nueva con ${nom} listo para conversar, por escrito o por voz.`, url: cu.web, boton: "Abrir la web", cara: true });
  if (ops.length) modal(`Prueba a ${nom} como visitante`, ops);
}

// ---------- Generar contenido ----------
// El panel resume lo que ve (periodo + filtros) y la función escribe las piezas en vivo, una por línea (NDJSON).
const ENF = { auto: "Automático", preguntas: "Lo que preguntan", quejas: "Prevenir quejas", eventos: "Eventos y fechas", tiendas: "Tiendas", servicios: "Servicios" };
const SENAL = { pregunta: "Pregunta frecuente", queja: "Queja que se repite", evento: "Evento / fecha", felicitacion: "Lo que felicitan", tienda: "Tienda buscada", servicio: "Servicio", tendencia: "Tendencia" };
let enfoque = "auto", generando = false, contenidoListo = false, historial = [];
function filtrosTxt() {
  const t = [];
  for (const k of Object.keys(DIM)) if (F[k].size) t.push(`${DIM[k]}: ${[...F[k]].map((v) => ETIQ[k](v)).join(", ")}`);
  if (F.dia) t.push(`Día: ${F.dia}`); if (F.hora != null) t.push(`Franja: ${DIAS[F.dow]} ${F.hora}:00`); if (F.pregunta) t.push(`Pregunta: ${F.pregunta}`); if (F.q) t.push(`Búsqueda: ${$("#q").value}`);
  return t;
}
function baseTxt() {
  if (!S.cargado) return "";
  const m = msgsF(null, rangos());
  const f = filtrosTxt();
  return `Se leerán ${fmt(m.length)} mensajes de ${S.dias === 1 ? "hoy" : `los últimos ${S.dias} días`}${f.length ? ` · filtros: ${f.join(" · ")}` : ""}${S.demo && S.cuenta?.modo_demo ? " · incluye histórico de ejemplo" : ""}.`;
}
function senales() {
  const r = rangos(), m = msgsF(null, r), mp = msgsF(null, r, true), cs = casosF(null, r, true);
  const top = (arr, f, n) => { const o = {}; for (const x of arr) { const k = f(x); if (k) o[k] = (o[k] || 0) + 1; } return Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, n); };
  const temasP = Object.fromEntries(top(mp, (x) => x.m, 30));
  const temas = {};
  for (const x of m) { const k = x.m; if (!k || k === "saludo u otro") continue; const t = temas[k] ??= { tema: k, n: 0, positivos: 0, negativos: 0, quejas: 0 }; t.n++; if (x.s === "positivo") t.positivos++; if (x.s === "negativo") t.negativos++; if (x.k === "queja") t.quejas++; }
  const zonas = {};
  for (const c of cs) { const k = `${c.zona || "sin zona"}|${c._tema}`; const z = zonas[k] ??= { zona: c.zona || null, tema: c._tema, area: c.area, n: 0, abiertas: 0, ejemplo: c.resumen }; z.n++; if (c.estado !== "resuelto") z.abiertas++; }
  const textos = (f, n) => { const s = new Set(), out = []; for (const x of [...m].sort((a, b) => b._ts - a._ts)) { if (!f(x) || !x.x || x.x.length < 12 || s.has(x.x)) continue; s.add(x.x); out.push(x.x.slice(0, 160)); if (out.length >= n) break; } return out; };
  const franjas = top(m, (x) => (x._h >= 9 && x._h <= 21 ? `${(locEscucha() === "en-US" ? ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"] : ["lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo"])[x._dow]} ${x._h}:00` : null), 4);
  return {
    periodo: S.dias === 1 ? "hoy" : `últimos ${S.dias} días`, filtros: filtrosTxt(), incluye_historico_de_ejemplo: !!(S.demo && S.cuenta?.modo_demo),
    mensajes: m.length, mensajes_periodo_anterior: mp.length, conversaciones: new Set(m.map((x) => x.z)).size,
    indice_sentimiento: indiceDe(m), indice_periodo_anterior: indiceDe(mp),
    por_tipo: Object.fromEntries(top(m, (x) => x.k, 8)), por_canal: Object.fromEntries(top(m, (x) => CANAL[x.c]?.n ?? x.c, 8)),
    temas: Object.values(temas).sort((a, b) => b.n - a.n).slice(0, 12).map((t) => ({ ...t, periodo_anterior: temasP[t.tema] || 0 })),
    preguntas_frecuentes: top(m, (x) => x.q, 14).map(([pregunta, n]) => ({ pregunta, n })),
    quejas_por_lugar: Object.values(zonas).sort((a, b) => b.n - a.n).slice(0, 12),
    felicitaciones: textos((x) => x.k === "felicitacion", 6), sugerencias: textos((x) => x.k === "sugerencia", 5),
    mensajes_recientes: textos((x) => x.k && x.k !== "felicitacion", 16), horas_con_mas_mensajes: franjas.map(([f, n]) => `${f} (${n})`),
  };
}
async function abrirContenido() {
  $("#genBase").textContent = baseTxt();
  if (contenidoListo) { pintarCS(); return; }
  contenidoListo = true;
  CS.visible = csGenerado;
  $("#genCW").classList.toggle("oculto", !CW_MODO);
  if (CW_MODO) cargarHistorial();
  pintarCS(); cargarPosts(); pintarRepo();
}
async function cargarHistorial(marcar) {
  try {
    const d = await llamar({ accion: "contenidos" });
    historial = d.contenidos || [];
    pintarHistorial(marcar);
  } catch (e) { $("#historial").innerHTML = `<div class="vacio">No se pudo cargar.</div>`; }
}
function pintarHistorial(marcar) {
  $("#historial").innerHTML = historial.map((c) => `<button data-hist="${c.id}" class="${c.id === marcar ? "on" : ""}"><b>${esc(ENF[c.enfoque] || c.enfoque)}${c.pedido ? " · " + esc(c.pedido) : ""}</b><span class="n">${c.piezas.length} piezas</span><small>${esc(hace(Date.parse(c.creado)))} · ${esc(c.lectura || "")}</small></button>`).join("") || `<div class="vacio">Todavía no se ha generado contenido.</div>`;
}
function verHistorial(id) {
  const c = historial.find((x) => String(x.id) === String(id));
  if (!c || generando) return;
  $("#lectura").classList.remove("oculto");
  $("#lectura").innerHTML = `<b>Qué está diciendo la gente · ${esc(hace(Date.parse(c.creado)))}</b>${esc(c.lectura || "")}`;
  $("#piezas").innerHTML = c.piezas.map((p, i) => piezaHTML(p, i)).join("");
  $$("#historial button").forEach((b) => b.classList.toggle("on", b.dataset.hist === String(id)));
}
const cierre = (t) => { t = String(t || "").trim(); return !t || /[.!?…)»"”]$/.test(t) ? t : t + "…"; };
function piezaHTML(p, i) {
  const f = p.foto, tg = `<span class="tag ${esc(p.senal)}">${esc(SENAL[p.senal] || p.senal)}</span><span class="tag ${esc(p.prioridad)}">Prioridad ${esc(p.prioridad)}</span>`;
  const foto = f && f.url ? `<img src="${esc(f.url)}" alt="${esc(f.titulo || "")}" loading="lazy" decoding="async"><span class="cod">${esc(f.codigo)}</span>` : `<div class="sin">Sin foto del banco:<br>producir foto o video nuevo</div>`;
  const tiendas = (p.tiendas || []).map((t) => `<div class="tienda-c">${t.logo ? `<img src="${esc(t.logo)}" alt="" loading="lazy" decoding="async">` : `<span class="ini">${esc((t.nombre || "?")[0])}</span>`}<div><b>${esc(t.nombre)}</b><small>${esc([t.planta, t.local ? "local " + t.local : "", t.categoria].filter(Boolean).join(" · "))}</small>${t.como_llegar ? `<small>${ico("pin")} ${esc(t.como_llegar)}</small>` : ""}<small>${t.ruta ? `<a href="${esc(t.ruta)}" target="_blank" rel="noopener">Ver la ruta en el mapa →</a>` : ""}${t.telefono ? ` · ${ico("telefono")} ${esc(t.telefono)}` : ""}</small></div></div>`).join("");
  return `<article class="pieza" data-i="${i}">
    <div class="fv"><div class="foto">${foto}<span class="fmt">${esc(p.formato)} · ${esc(p.red)}</span></div>
      <div class="cab"><div class="tg">${tg}</div><h3>${esc(p.titulo)}</h3><div class="pq">${ico("grafica")} ${esc(cierre(p.por_que))}</div>${p.gancho ? `<div class="gancho">${ico("video")} “${esc(p.gancho)}”</div>` : ""}</div></div>
    <div class="cuerpo">
      ${p.guion?.length ? `<details open><summary>${p.formato === "Carrusel" ? "Láminas" : "Guion"} (${p.guion.length})</summary><ol>${p.guion.map((g) => `<li>${esc(g)}</li>`).join("")}</ol></details>` : ""}
      <details open><summary>Texto para publicar</summary><div class="txt">${esc(p.texto)}</div>${p.hashtags?.length ? `<div class="hs">${p.hashtags.map((h) => `<span>${esc(h)}</span>`).join("")}</div>` : ""}</details>
      ${p.cta ? `<div class="fila">${ico("flecha")} <span><b>Llamado a la acción:</b> ${esc(p.cta)}</span></div>` : ""}
      ${p.cuando ? `<div class="fila">${ico("calendario")} <span><b>Cuándo:</b> ${esc(p.cuando)}</span></div>` : ""}
      ${f ? `<div class="fila">${ico("camara")} <span><b>Foto base:</b> ${esc(f.codigo)} · ${esc(f.titulo || "")}${f.url ? ` · <a href="${esc(f.url)}" target="_blank" rel="noopener" style="color:var(--g700);font-weight:800">abrir</a>` : ""}</span></div>` : ""}
      ${tiendas}
      ${p.nota_interna ? `<div class="nota-i">${ico("aviso")} <b>Antes de publicar:</b> ${esc(cierre(p.nota_interna))}</div>` : ""}
      <div class="acc"><button class="btn btn-verde" data-copiar="${i}">Copiar texto y hashtags</button><button class="btn btn-claro" data-copiar-todo="${i}">Copiar la pieza completa</button></div>
    </div></article>`;
}
let piezasVista = [];
function textoPieza(p, todo) {
  const base = `${p.texto}${p.hashtags?.length ? "\n\n" + p.hashtags.join(" ") : ""}`;
  if (!todo) return base;
  return [`${p.titulo} (${p.formato} · ${p.red})`, `Por qué: ${p.por_que}`, p.gancho ? `Gancho: ${p.gancho}` : "", p.guion?.length ? `Guion:\n${p.guion.map((g, k) => `${k + 1}. ${g}`).join("\n")}` : "",
    `Texto:\n${base}`, p.cta ? `Llamado a la acción: ${p.cta}` : "", p.cuando ? `Cuándo: ${p.cuando}` : "", p.foto ? `Foto base: ${p.foto.codigo} · ${p.foto.titulo || ""}` : "",
    ...(p.tiendas || []).map((t) => `${t.nombre}: ${t.como_llegar || ""}${t.ruta ? " " + t.ruta : ""}`), p.nota_interna ? `Antes de publicar: ${p.nota_interna}` : ""].filter(Boolean).join("\n\n");
}
async function copiar(txt, boton) {
  try { await navigator.clipboard.writeText(txt); } catch (e) { const t = document.createElement("textarea"); t.value = txt; document.body.appendChild(t); t.select(); try { document.execCommand("copy"); } catch (x) {} t.remove(); }
  const o = boton.textContent; boton.textContent = "¡Copiado!"; setTimeout(() => (boton.textContent = o), 1600);
}
async function generar() {
  if (generando || !S.cargado) return;
  if (tab !== "contenido") irA("contenido");
  generando = true;
  const botones = [$("#btnGenerarIA")];
  botones.forEach((b) => { b.disabled = true; b.innerHTML = `${ico("chispa")} Escribiendo…`; });
  $$("#historial button").forEach((b) => b.classList.remove("on"));
  $("#lectura").classList.remove("oculto");
  $("#lectura").innerHTML = `<b>Leyendo la conversación…</b><span style="color:var(--suave)">${esc(baseTxt())}</span>`;
  $("#piezas").innerHTML = "";
  piezasVista = [];
  let esperas = 0;
  const ponerEsperas = (n) => { $$("#piezas .espera").forEach((x) => x.remove()); for (let k = 0; k < n; k++) $("#piezas").insertAdjacentHTML("beforeend", `<div class="pieza espera">Escribiendo la pieza…</div>`); esperas = n; };
  ponerEsperas(2);
  try {
    const resp = await fetch(API, { method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ token: TOKEN, accion: "contenido", enfoque, pedido: $("#pedido").value.trim(), dias: S.dias, demo: S.demo, senales: senales() }) });
    if (!resp.ok || !resp.body) { const j = await resp.json().catch(() => ({})); throw new Error(j.error || "HTTP " + resp.status); }
    const rd = resp.body.getReader(), dec = new TextDecoder();
    let buf = "", fin = null;
    const manejar = (x) => {
      if (x.tipo === "inicio") ponerEsperas(Math.min(2, x.n || 2));
      else if (x.tipo === "lectura") $("#lectura").innerHTML = `<b>Qué está diciendo la gente</b>${esc(x.texto)}`;
      else if (x.tipo === "pieza") { piezasVista.push(x); const k = piezasVista.length - 1; const pend = $("#piezas .espera"); pend ? pend.insertAdjacentHTML("beforebegin", piezaHTML(x, k)) : $("#piezas").insertAdjacentHTML("beforeend", piezaHTML(x, k)); }
      else if (x.tipo === "fin") fin = x;
      else if (x.tipo === "error") throw new Error(x.error);
    };
    while (true) {
      const { value, done } = await rd.read();
      if (done) break;
      buf += dec.decode(value, { stream: true });
      let k;
      while ((k = buf.indexOf("\n")) >= 0) { const l = buf.slice(0, k).trim(); buf = buf.slice(k + 1); if (l) { try { manejar(JSON.parse(l)); } catch (e) { if (e.message && !(e instanceof SyntaxError)) throw e; } } }
    }
    $$("#piezas .espera").forEach((x) => x.remove());
    if (!piezasVista.length) throw new Error("no llegaron piezas");
    await cargarHistorial(fin?.id);
  } catch (e) {
    $$("#piezas .espera").forEach((x) => x.remove());
    $("#piezas").insertAdjacentHTML("beforeend", `<div class="caja vacio" style="grid-column:1/-1">${esc(CWError.texto(e, "No se pudo terminar. Inténtalo otra vez."))}</div>`);
  }
  generando = false;
  botones.forEach((b) => { b.disabled = false; b.innerHTML = `${ico("chispa")} Generar contenido`; });
}
$("#btnGenerarIA").addEventListener("click", generar);
$("#enfoques").addEventListener("click", (e) => { const b = e.target.closest("button[data-e]"); if (!b) return; enfoque = b.dataset.e; $$("#enfoques button").forEach((x) => x.classList.toggle("on", x === b)); });
$("#pedido").addEventListener("keydown", (e) => { if (e.key === "Enter") generar(); });
$("#tContenido").addEventListener("click", (e) => {
  const h = e.target.closest("[data-hist]"); if (h) { verHistorial(h.dataset.hist); piezasVista = historial.find((x) => String(x.id) === h.dataset.hist)?.piezas || []; return; }
  const c = e.target.closest("[data-copiar]"); if (c) { copiar(textoPieza(piezasVista[Number(c.dataset.copiar)], false), c); return; }
  const t = e.target.closest("[data-copiar-todo]"); if (t) { copiar(textoPieza(piezasVista[Number(t.dataset.copiarTodo)], true), t); return; }
});

// ---------- Contenido de la semana: revisión, Instagram de vista previa, repositorio y producción ----------
const CW_MODO = /[#&]cw=1\b/.test(location.hash);
const DIAS_L = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
const ESTADO_P = { por_revisar: ["Por revisar", "pend"], aprobado: ["Aprobado", "ok"], ajuste: ["En ajuste", "aj"], programado: ["Programado", "ok"], publicado: ["Publicado", "ok"], en_reserva: ["Reserva", "ok"],
  necesita_pieza: ["En producción", "aj"], publicando: ["Publicando…", "ok"], error: ["No se pudo publicar", "aj"] };
// Fase 3: quién aprueba (el enlace del panel es compartido: el nombre se pide una vez y queda en este navegador).
const CLAVE_QUIEN = "cw_quien_" + String(location.hash).slice(3, 11);
function quienAprueba(pedir) {
  let q = ""; try { q = localStorage.getItem(CLAVE_QUIEN) || ""; } catch {}
  return q;
}
// (4-dic · Fase 4) Sin ventanas del navegador: el nombre se pide en una hoja propia, una sola vez.
async function pedirQuien() {
  const q = ((await Piezas.pedirTexto({ titulo: "¿Quién aprueba?", ayuda: "Tu nombre queda en el registro de aprobaciones. Te lo pedimos una sola vez.", max: 80, boton: "Guardar y aprobar" })) || "").trim().slice(0, 80);
  if (q) try { localStorage.setItem(CLAVE_QUIEN, q); } catch {}
  return q;
}
const numF = (n) => (n == null ? "—" : Number(n).toLocaleString(locEscucha()));
// Lo nuevo de cada post: datos por confirmar, quién aprobó, cuándo sale, cómo le fue y si algo falló.
function extraPost(p) {
  let h = "";
  // Fase 7 · el reel con voz se ve y se oye ANTES de aprobarlo; la tanda de muestra de la prueba se puede descargar y no se publica.
  if (p.video_url) h += `<video class="cs-reel" controls playsinline preload="none" poster="${esc(p.slides[0] || "")}" src="${esc(p.video_url)}"></video>${(p.guion || []).length ? `<details class="cs-guion"><summary>Ver el guion de la voz${p.segundos ? ` (${Math.round(p.segundos)} s)` : ""}</summary><ol>${p.guion.map((g) => `<li><b>${esc(g.pantalla)}</b> — ${esc(g.voz)}</li>`).join("")}</ol></details>` : ""}`;
  if (p.prueba) h += `<div class="cs-prueba"><span>Esto es lo que recibirías cada semana. Es una muestra: no se publica.</span><span>${p.slides.map((u, i) => `<a href="${esc(u)}" target="_blank" rel="noopener" download>Descargar${p.slides.length > 1 ? " " + (i + 1) : ""}</a>`).join(" · ")} · <a href="../cuenta/#plan" target="_top">Mejorar plan</a></span></div>`;
  if ((p.confirmar || []).length && ["por_revisar", "ajuste"].includes(p.estado)) h += `<div class="cs-aj">${ico("aviso")} Falta confirmar: ${p.confirmar.map((c) => `<b>${esc(c)}</b>`).join(", ")}<span>No se puede aprobar hasta poner el dato correcto. <button class="lnk" data-cs="editar" data-id="${p.id}">Corregir el texto</button></span></div>`;
  if (p.estado === "necesita_pieza") h += `<div class="cs-aj">${ico("video")} El equipo está produciendo esta pieza<span>Cuando esté lista aparecerá aquí para que la apruebes. Mientras tanto no se publica.</span></div>`;
  if (p.aprobacion && p.aprobacion.vigente && ["aprobado", "programado", "publicando", "publicado", "error"].includes(p.estado)) h += `<div class="cs-m">✓ Aprobado por ${esc(p.aprobacion.quien || "la gerencia")} el ${esc(fechaPost(p.aprobacion.cuando))} desde ${p.aprobacion.desde === "app" ? "la app" : p.aprobacion.desde === "ia" ? "una IA conectada a la cuenta" : "el panel"}</div>`;
  if (p.estado === "programado") h += `<div class="cs-prog">${ico("calendario")} Programado: sale solo el <b>${esc(fechaPost(p.programar_en))}</b> en ${esc(p.red)}.${p.nota_publicacion ? ` <span>${esc(p.nota_publicacion)}</span>` : ""} <button class="lnk" data-cs="reabrir" data-id="${p.id}">Deshacer</button></div>`;
  if (p.estado === "error") h += `<div class="cs-aj">${ico("aviso")} No se pudo publicar<span>El equipo ya recibió el aviso y lo está resolviendo. No se publicó dos veces.</span></div>`;
  if (p.estado === "publicado") {
    const r = p.resultados || {}, e = p.efecto;
    const enl = (r.redes || []).filter((x) => x.enlace).map((x) => `<a href="${esc(x.enlace)}" target="_blank" rel="noopener">${x.red === "instagram" ? "Instagram" : "Facebook"}</a>`).join(" · ");
    h += `<div class="cs-prog">${ico("check")} Publicado el <b>${esc(fechaPost(p.publicado_en))}</b>${enl ? ` · ${enl}` : ""}${p.nota_publicacion ? `<span>${esc(p.nota_publicacion)}</span>` : ""}</div>`;
    h += r.horas ? `<div class="cs-sen">${ico("grafica")} A las ${r.horas} h: alcance ${numF(r.alcance)} · interacciones ${numF(r.interacciones)} · guardados ${numF(r.guardados)} · compartidos ${numF(r.compartidos)} · comentarios ${numF(r.comentarios)}</div>` : `<div class="cs-m">${ico("grafica")} Los resultados se miden a las 24 y a las 48 horas.</div>`;
    if (e && e.cambio_pct != null) h += `<div class="cs-sen">${ico("chat")} Mensajes sobre «${esc(e.tema)}»: ${numF(e.por_dia_antes)} por día antes → ${numF(e.por_dia_despues)} después (${e.cambio_pct > 0 ? "+" : ""}${e.cambio_pct} %)</div>`;
  }
  return h;
}
// Reporte semanal (se arma solo los lunes): lo que dijo la gente, lo publicado y cómo le fue.
async function cargarReporteSemanal() {
  const el = $("#csReporte"); if (!el) return;
  try {
    const d = await llamar({ accion: "reporte_semanal" }), r = (d.reportes || [])[0];
    if (!r) { el.innerHTML = ""; return; }
    const a = new Date(r.semana + "T12:00:00Z"), b = new Date(a.getTime() + 6 * 864e5);
    el.innerHTML = `<details class="caja" style="margin:10px 0"${location.hash.includes("reporte") ? " open" : ""}><summary style="cursor:pointer;font-weight:700">${ico("barras")} Reporte semanal · del ${a.getUTCDate()} al ${b.getUTCDate()} de ${b.toLocaleDateString(locEscucha(), { month: "long", timeZone: "UTC" })}</summary>
      <div style="white-space:pre-wrap;margin-top:10px;line-height:1.5">${esc(r.texto)}</div>
      ${(r.posts || []).length ? `<div style="margin-top:12px;display:grid;gap:8px">${r.posts.map((p) => `<div style="display:flex;gap:10px;align-items:center">${p.portada ? `<img src="${esc(p.portada)}" alt="" style="width:46px;height:58px;object-fit:cover;border-radius:6px" loading="lazy" decoding="async">` : ""}<div><b>${esc(p.titulo)}</b><div class="cs-m">${esc(p.formato)} · alcance ${numF(p.alcance)} · interacciones ${numF(p.interacciones)} · guardados ${numF(p.guardados)}${p.efecto && p.efecto.cambio_pct != null ? ` · mensajes del tema ${p.efecto.cambio_pct > 0 ? "+" : ""}${p.efecto.cambio_pct} %` : ""}</div></div></div>`).join("")}</div>` : ""}
      ${d.reportes.length > 1 ? `<div class="cs-m" style="margin-top:10px">Anteriores: ${d.reportes.slice(1).map((x) => esc(x.semana)).join(" · ")}</div>` : ""}</details>`;
  } catch { el.innerHTML = ""; }
  // Fase 4 · Reporte mensual (se arma solo el día 1): va debajo del semanal.
  try {
    const m = await llamar({ accion: "reporte_mensual" }), x = (m.reportes || [])[0];
    if (x) {
      const f = new Date(String(x.mes).slice(0, 10) + "T12:00:00Z");
      el.insertAdjacentHTML("beforeend", `<details class="caja" style="margin:10px 0"><summary style="cursor:pointer;font-weight:700">${ico("calendario")} Reporte mensual · ${esc(f.toLocaleDateString(locEscucha(), { month: "long", year: "numeric", timeZone: "UTC" }))}</summary><div style="white-space:pre-wrap;margin-top:10px;line-height:1.5">${esc(x.texto)}</div>${m.reportes.length > 1 ? `<div class="cs-m" style="margin-top:10px">Anteriores: ${m.reportes.slice(1).map((y) => esc(String(y.mes).slice(0, 7))).join(" · ")}</div>` : ""}</details>`);
    }
  } catch { /* sin reporte mensual */ }
}
const CS = { posts: [], cargado: false, visible: false, sel: new Set(), redes: false, producciones: [], abierto: null, slide: 0, vista: "perfil", historia: null,
  // (4-dic · Fase 4) tablero | calendario | lista (la de antes, con el teléfono); orden día | tipo | estado; filtro por origen.
  modo: "tablero", orden: "dia", filtro: "todo", horas: null, reels: undefined, visor: null, visorForm: null, visorClave: "" };
try { const g = JSON.parse(localStorage.getItem("cw-contenido-vista") || "{}"); if (["tablero", "calendario", "lista"].includes(g.modo)) CS.modo = g.modo; if (["dia", "tipo", "estado"].includes(g.orden)) CS.orden = g.orden; if (["gente", "mercado", "tuyo", "marca"].includes(g.filtro)) CS.filtro = g.filtro; } catch (x) { /* sin almacenamiento */ }
let csGenerado = false;
try { csGenerado = sessionStorage.getItem("cw-cs-gen") === "1"; } catch (e) {}
const fechaPost = (ts) => { const d = new Date(Date.parse(ts) - Q), hm = `${String(d.getUTCHours()).padStart(2, "0")}:${String(d.getUTCMinutes()).padStart(2, "0")}`;
  // (MC1 · 11-dic) En inglés: «Saturday, Dec 12 · 13:00» (antes el día y el mes salían siempre en español).
  if (locEscucha() === "en-US") return `${d.toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric", timeZone: "UTC" })} · ${hm}`;
  return `${DIAS_L[d.getUTCDay()]} ${d.getUTCDate()} ${["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"][d.getUTCMonth()]} · ${hm}`; };
const esHist = (p) => p.formato === "Historia";
function senalTxt(s) {
  if (!s || !S.cargado) return "";
  const r = rangos(), ms = [...S.msgs.values()].filter((m) => m._ts >= r.a && m._ts < r.b);
  const per = S.dias === 1 ? "hoy" : `últimos ${S.dias} días`, partes = [];
  if (s.preguntas?.length) {
    const c = {}; for (const m of ms) if (m.q && s.preguntas.includes(m.q)) c[m.q] = (c[m.q] || 0) + 1;
    const tot = Object.values(c).reduce((a, b) => a + b, 0), top = Object.entries(c).sort((a, b) => b[1] - a[1])[0];
    if (tot) partes.push(`${tot} pregunta${tot === 1 ? "" : "s"} como «${top[0]}»`);
  }
  if (s.tema) {
    const t = ms.filter((m) => m.m === s.tema), q = t.filter((m) => m.k === "queja").length;
    if (t.length) partes.push(`${t.length} mensajes sobre ${s.tema}${s.quejas && q ? ` (${q} quejas)` : ""}`);
  }
  if (s.felicitaciones) { const re = new RegExp(s.felicitaciones, "i"), n = ms.filter((m) => m.k === "felicitacion" && re.test(m.x || "")).length; if (n) partes.push(`${n} felicitaciones`); }
  if (s.evento) partes.push(s.evento);
  return partes.length ? `Basado en ${partes.join(" · ")} (${per}).` : "";
}
async function cargarPosts(silencio) {
  try {
    const d = await llamar({ accion: "posts", v: 3 });
    CS.todos = d.posts || []; CS.demo = d.modo_demo === true; CS.posts = csDeMarca(); CS.yo = d.yo || CS.yo || null; CS.cierre = d.cierre || null; CS.horas = d.horas || null; if (!silencio) cargarReporteSemanal(); CS.redes = !!d.redes_conectadas; CS.producciones = d.producciones || []; CS.cargado = true;
    if (CS.reels === undefined) { CS.reels = null; llamar({ accion: "reels" }).then((r) => { CS.reels = r; pintarReelsCS(); }).catch(() => {}); }
    // Fase 7 · lo que armó la tanda automática (o la tanda de muestra de una prueba) se ve sin tocar «Generar contenido».
    if (CS.posts.some((p) => p.origen === "tanda" || p.origen === "prueba")) CS.visible = true;
    for (const id of [...CS.sel]) { const p = CS.posts.find((x) => x.id === id); if (!p || !["por_revisar", "ajuste"].includes(p.estado)) CS.sel.delete(id); }
    window.REPINTE_SILENCIOSO = !!silencio; try { pintarCS(); pintarProd(); } finally { window.REPINTE_SILENCIOSO = false; }
  } catch (e) { if (!silencio) $("#csLista").innerHTML = `<div class="caja vacio">${esc(CWError.texto(e, "No pudimos cargar tu contenido."))} <button class="btn btn-claro" type="button" data-reintentar="contenido">Reintentar</button></div>`; }
}
function metaCS() {
  const lote = CS.posts[0]?.lote;
  if (!lote) return "";
  const a = new Date(lote + "T12:00:00Z"), b = new Date(a.getTime() + 6 * 864e5), hoy = new Date(Date.now() - Q);
  const sab = new Date(hoy); sab.setUTCDate(hoy.getUTCDate() + ((6 - hoy.getUTCDay() + 7) % 7 || 7));
  if (locEscucha() === "en-US") return `Week of ${b.toLocaleDateString("en-US", { month: "long", timeZone: "UTC" })} ${a.getUTCDate()}–${b.getUTCDate()} · ${cuantos(CS.posts.filter((p) => !esHist(p)).length, "post", "posts")} and ${cuantos(CS.posts.filter(esHist).length, "story", "stories")} · next batch: Saturday ${sab.getUTCDate()}`;   // (MC1 · 11-dic)
  return `Semana del ${a.getUTCDate()} al ${b.getUTCDate()} de ${b.toLocaleDateString(locEscucha(), { month: "long", timeZone: "UTC" })} · ${cuantos(CS.posts.filter((p) => !esHist(p)).length, "post", "posts")} y ${cuantos(CS.posts.filter(esHist).length, "historia", "historias")} · próxima tanda: sábado ${sab.getUTCDate()}`;
}
function pintarCS() {
  const vis = CS.visible && CS.posts.length;
  const mkSel = typeof Marcas !== "undefined" && Marcas.varias() ? Marcas.valor() : "";
  $("#csMeta").textContent = vis ? metaCS() : mkSel && (CS.todos || []).length ? `No hay piezas de ${mkSel} por ahora. Elige «Todas» arriba para ver las de toda la empresa.` : "La tanda de esta semana todavía no se ha generado.";
  const pend = CS.posts.filter((p) => ["por_revisar", "ajuste"].includes(p.estado));
  const n = (e) => CS.posts.filter((p) => p.estado === e).length;
  $("#csBarra").classList.toggle("oculto", !vis);
  $("#csCuenta").textContent = vis ? `${n("por_revisar")} por revisar · ${n("aprobado") + n("programado")} aprobados · ${n("ajuste")} en ajuste` : "";
  $("#chkTodos").checked = pend.length > 0 && pend.every((p) => CS.sel.has(p.id));
  $("#chkTodos").disabled = !pend.length;
  $("#btnAprobar").disabled = !CS.sel.size;
  $("#btnAprobar").textContent = CS.sel.size ? `${AP("Aprobar seleccionados")} (${CS.sel.size})` : AP("Aprobar seleccionados");
  if (!vis) {
    $("#csLista").innerHTML = `<div class="cs-vacio"><div class="cara" style="background-image:url('${esc($("#boscoFoto").src || "")}')"></div><b>Aún no hay contenido de esta semana</b><span>Toca «Generar contenido»: leemos el reporte de sentimiento y armamos los posts.</span><button class="btn btn-lima" data-cs="generar">${ico("chispa")} Generar contenido</button></div>`;
  } else if (!$("#csLista").dataset.animando) {
    // No borrar un ajuste que se está escribiendo.
    const escribiendo = $$(".cs-form-aj:not(.oculto) textarea").some((t) => t.value.trim() || t === document.activeElement);
    if (!escribiendo || CS.forzar) $("#csLista").innerHTML = listaCS();
  }
  pintarHerrCS(vis);
  if (CS.modo === "calendario" && vis) Piezas.enlazarCalendario($("#csLista"), { posts: CS.posts, horas: CS.horas, aviso: toastTxt, abrir: (p) => abrirVisorCS(p.id), mover: (p, iso) => revisar({ reprogramar: { id: p.id, en: iso } }, `Listo: sale el ${new Date(iso).toLocaleString("es-EC", { weekday: "long", day: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "America/Guayaquil" })}`) });
  pintarVisorCS();
  const sem = $("#csSemana"); if (sem && !(sem.contains(document.activeElement) && document.activeElement.tagName !== "BUTTON")) sem.innerHTML = vis ? bloqueSemana() : "";
  pintarTel();
}
// ----- (4-dic · Fase 4) Tablero, calendario y la pieza grande, igual que «Aprobar» en Studio -----
// (V1 · 11-dic) Lo que se pasó de su fecha sin aprobar va aparte, plegado, en «Se pasó su fecha» (../assets/vencidas.js): no sale solo
// ni se publica de golpe al aprobarlo (se elige la fecha nueva, con la sugerida, o «Publicar ya», que se confirma).
const hayVencCS = () => typeof Vencidas !== "undefined";
// (12-dic · demo) En una cuenta de demostración no hay vencidas: todo lo hecho se ve «Por aprobar», con su fecha (assets/vencidas.js).
if (hayVencCS()) Vencidas.siDemo(() => S.cuenta?.modo_demo === true || CS.demo === true);
const esVencCS = (p) => hayVencCS() && Vencidas.es(p);
const vencidasCS = () => CS.posts.filter(esVencCS);
const apruebaCS = () => CS.yo?.puede_aprobar !== false;
function listaCS() {
  const grupo = hayVencCS() ? Vencidas.grupoHtml(vencidasCS(), { puede: CS.yo?.puede_editar !== false, aprueba: apruebaCS(), recrear: CS.yo?.puede_editar !== false, verbo: (es) => AP(es) }) : "";
  const deFiltro = Piezas.filtrar(CS.posts.filter((p) => !esVencCS(p)), CS.filtro);
  if (CS.modo === "calendario") return grupo + Piezas.calendarioHtml(Piezas.filtrar(CS.posts, CS.filtro), { horas: CS.horas });   // el calendario (CAL1) pinta también lo vencido, en su día
  if (CS.modo === "lista") return grupo + bloqueHistorias() + deFiltro.filter((p) => !esDiaria(p)).map(filaPost).join("");
  const posts = deFiltro.filter((p) => !esDiaria(p));
  return grupo + bloqueHistorias() + `<div class="cs-tablero">${Piezas.tableroHtml(posts, { modo: CS.orden, tarjeta: filaPost, vacio: "No hay publicaciones con este filtro." })}</div>`;
}
async function aprobarVencidasCS(ps) {
  const d = await Vencidas.pedirFechas(ps, { verbo: (es) => AP(es), aviso: toastTxt }); if (!d) return;
  const ids = d.publicar_ya || Object.keys(d.fechas).map(Number);
  revisar({ aprobar: ids, ...d }, d.publicar_ya ? "Aprobadas: salen en los próximos minutos" : ids.length === 1 ? "Aprobada con su fecha nueva" : "Aprobadas con sus fechas nuevas");
}
// «Recrear» (regla de Matías: abre la hoja del detalle y, en Empresas, «Agendar una producción»). El pedido queda escrito en Studio.
async function recrearVencidaCS(p) {
  const tv = Vencidas.textoV(p); let det = "";
  if (window.HojaDetalle) {
    const v = await HojaDetalle.abrir({ titulo: "Recrear", img: (p.slides || [])[0] || "", sub: p.titulo || "", produccion: produccionCS(),
      cuerpo: `<p>${usted() ? "La llevamos a «Crear un post» de Studio con esta pieza como referencia, sin la fecha que ya pasó. La de antes sigue aquí hasta que la descarte." : "La llevamos a «Crear un post» de Studio con esta pieza como referencia, sin la fecha que ya pasó. La de antes sigue aquí hasta que la descartes."}</p>`, crear: "Seguir en Crear un post" });
    if (!v) return;
    if (v.accion === "produccion") return agendarDesdeCS({ enlace: "", que: `Rehacer «${p.titulo || ""}» sin la fecha que ya pasó`, detalle: v.detalle });
    det = v.detalle;
  }
  try { sessionStorage.setItem("cw-crear-pedido", `Rehacer «${p.titulo || ""}» con el mismo estilo, sin la fecha que ya pasó${tv ? ` (decía «${tv.frase}»)` : ""}.` + (det ? `\nDetalle: ${det}` : "")); } catch (e) { /* sin almacenamiento */ }
  (window.top || window).location.href = new URL("../panel/#/crear", location.href).href;
}
if (typeof Vencidas !== "undefined") Vencidas.enlazar({ piezas: vencidasCS, abrir: (p) => abrirVisorCS(p.id), recrear: recrearVencidaCS, todas: () => aprobarVencidasCS(vencidasCS().filter((p) => Vencidas.aprobable(p) && !Vencidas.textoV(p))),
  reprogramar: async (p) => { const d = await Vencidas.pedirFecha(p, { aprueba: apruebaCS(), verbo: (es) => AP(es), aviso: toastTxt }); if (!d) return; const cu = fechaPost(d.iso);
    if (d.aprobar) revisar({ aprobar: [p.id], fechas: { [p.id]: d.iso } }, `Aprobada: sale el ${cu}`); else revisar({ reprogramar: { id: p.id, en: d.iso } }, `Listo: ahora es para el ${cu}. Falta aprobarla`); },
  publicarYa: async (p) => { if (await Vencidas.confirmarYa([p])) revisar({ aprobar: [p.id], publicar_ya: [p.id] }, "Aprobada: sale en los próximos minutos"); },
  descartar: async (p) => { const v = await Piezas.preguntar({ titulo: "¿Descartar esta pieza?", cuerpo: `<p><b>${esc(p.titulo || "")}</b></p><p>Sale de tu contenido y no se publica.</p>`, botones: [{ valor: "cancelar", texto: "Cancelar" }, { valor: "si", texto: "Descartar", pri: true }] });
    if (v === "si") revisar({ descartar: { id: p.id } }, "Descartada: no se publica"); } });
function pintarHerrCS(vis) {
  const h = $("#csHerr"); if (!h) return;
  $("#csCuerpo")?.classList.toggle("ancho", CS.modo !== "lista");
  // (D4) Con piezas a la vista, los cuatro pasos de bienvenida se esconden: las piezas quedan arriba.
  const pasos = $("#tContenido .cs-pasos"); if (pasos) pasos.hidden = !!vis;
  if (!vis) { h.innerHTML = ""; return; }
  const html = Piezas.vistaHtml(CS.modo, [["lista", "Lista y teléfono"]]) + (CS.modo === "tablero" ? Piezas.ordenHtml(CS.orden) : "") + Piezas.filtroHtml(CS.posts, CS.filtro) + (typeof Marcas !== "undefined" ? Marcas.sinMarcaHtml(CS.todos || []) : "");
  if (h.innerHTML !== html) h.innerHTML = html;
}
// (Fase 6) Cambiar la marca de una pieza, en la pieza abierta.
document.addEventListener("change", async (e) => {
  const sl = e.target.closest?.("select[data-mk-pieza]"); if (!sl) return;
  const id = Number(sl.dataset.mkPieza), p = (CS.todos || []).find((x) => x.id === id);
  try { const r = await llamar({ accion: "post_marca", id, marca: sl.value }); if (p) p.marca = r.marca; CS.posts = csDeMarca(); toastTxt(r.marca ? `Listo: ahora es de ${r.marca}.` : "Listo: ahora es de toda la empresa."); CS.forzar = true; pintarCS(); CS.forzar = false; }
  catch (x) { toastTxt(CWError.texto(x, "No se pudo cambiar la marca.")); sl.value = p?.marca || ""; }
});
function pintarReelsCS() { const z = $("#csReels"); if (z) z.innerHTML = Piezas.reelsHtml(CS.reels, { hacer: true }); }
// «Hacer uno así» deja el pedido escrito y abre «Crear un post» en Studio (el reel se arma con tu video).
// (M2 · 9-dic, regla de Matías 23:27) «Hacer uno así» abre la hoja de Studio (../panel/detalle.js): el detalle va escrito en el pedido
// y, en las cuentas Empresas, «Agendar una producción» llena el formulario de producción de ESTE panel (la acción agendar_produccion de
// siempre, con la referencia y el detalle): quien entra con el enlace del panel puede no tener Studio.
async function hacerReelCS(id, idea) {
  const r = CS.reels || {}, x = (idea ? r.ideas : r.reels || []).find((y) => y.id === Number(id)); if (!x) return;
  let det = "";
  if (window.HojaDetalle) {
    const v = await HojaDetalle.abrir({ titulo: "Hacer uno así", img: idea ? "" : x.portada || "", sub: idea ? x.titulo || "" : [x.tema, x.cuenta ? "@" + x.cuenta : ""].filter(Boolean).join(" · "), produccion: produccionCS(),
      cuerpo: `<p>${usted() ? "Lo llevamos a «Crear un post» de Studio con este reel como referencia. Se hace con su video, su producto y su tono." : "Lo llevamos a «Crear un post» de Studio con este reel como referencia. Se hace con tu video, tu producto y tu tono."}</p>`, crear: "Seguir en Crear un post" });
    if (!v) return;
    if (v.accion === "produccion") return agendarDesdeCS({ enlace: idea ? "" : x.enlace || "", que: `Un reel como «${x.tema || x.titulo || "esta referencia"}»${x.cuenta ? ` de @${x.cuenta}` : ""}, con nuestro producto`, detalle: v.detalle });
    det = v.detalle;
  }
  try { sessionStorage.setItem("cw-crear-pedido", Piezas.pedidoReel(r, x, idea) + (det ? `\nDetalle: ${det}` : "")); } catch (e) { /* sin almacenamiento */ }
  (window.top || window).location.href = new URL("../panel/#/crear", location.href).href;
}
const usted = () => S.cuenta?.trato === "usted";
// «Agendar una producción» solo en las cuentas Empresas (S.cuenta.plan_codigo lo manda panel-cliente) y si este panel tiene el formulario.
function produccionCS() { return S.cuenta?.plan_codigo === "empresas" && !!$("#formProd"); }
// Lleva la referencia y el detalle al formulario «Agendar día de producción» de este panel. Se envía con agendar_produccion, como siempre.
function agendarDesdeCS(ref) {
  CS.prodRef = { enlaces: /^https:\/\//.test(ref.enlace || "") ? [ref.enlace] : [], detalles: String(ref.detalle || "").slice(0, 1200) };
  irA("contenido");
  setTimeout(() => {
    const t = $("#prodIdea"); if (t) t.value = [ref.que, ref.detalle ? `Detalle: ${ref.detalle}` : ""].filter(Boolean).join(". ").slice(0, 600);
    $("#prodRefNota")?.remove();
    $("#formProd")?.insertAdjacentHTML("afterbegin", `<p class="cs-nota" id="prodRefNota">${usted() ? "Viene de «Hacer contenido»: ya pusimos la referencia y su detalle. Elija la fecha y envíelo." : "Viene de «Hacer contenido»: ya pusimos la referencia y su detalle. Elige la fecha y envíalo."}</p>`);
    $("#cajaProd")?.scrollIntoView({ behavior: "smooth", block: "center" }); $("#prodFecha")?.focus({ preventScroll: true });
  }, 120);
}
window.agendarDesdeCS = agendarDesdeCS; window.produccionCS = produccionCS;
async function editarTextoCS(p) {
  const tx = await Piezas.pedirTexto({ titulo: "Corrige el texto", ayuda: "Reemplaza cada [confirmar: …] por el dato correcto, o bórralo si no aplica.", valor: p.texto || "", largo: true, max: 2200, boton: "Guardar el texto" });
  if (tx == null) return;
  if (/\[confirmar/i.test(tx)) return toastTxt("Todavía queda un [confirmar: …]: pon el dato correcto o bórralo.");
  if (tx.length < 10) return toastTxt("Escribe el texto de la publicación.");
  revisar({ editar: { id: p.id, texto: tx } }, "Texto corregido: ya puedes aprobarlo");
}
// (Fase 5 · 4-dic) Quien administra propone y el dueño aprueba: el servidor decide; aquí el botón dice la palabra justa.
const AP = (es) => (typeof Equipo !== "undefined" ? Equipo.verbo(CS.yo, es, es) : es);
const cuantos = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;   // (Fase 9) «1 historia», no «1 historias»
const hermanasCS = (p) => CS.posts.filter((x) => x.id !== p.id && x.opcion?.grupo && x.opcion.grupo === p.opcion?.grupo && ["por_revisar", "ajuste"].includes(x.estado));
function abrirVisorCS(id) {
  const p = CS.posts.find((x) => x.id === Number(id)); if (!p) return;
  CS.visor = p.id; CS.visorForm = null; CS.visorClave = ""; pintarVisorCS();
  const d = $("#csVisor"); if (!d.open) d.showModal();
  verCambioCS(p);
}
function cerrarVisorCS() { const d = $("#csVisor"); CS.visor = null; CS.visorForm = null; if (d?.open) d.close(); }
function pintarVisorCS() {
  const d = $("#csVisor"); if (!d || CS.visor == null) return;
  const p = CS.posts.find((x) => x.id === CS.visor); if (!p) { cerrarVisorCS(); return; }
  const c = CAMB[p.id] || {}, ta = d.querySelector("#csvTexto"); if (ta) c.borrador = ta.value;
  if (c.vista?.en_curso && CS.visorForm === "cambio") CS.visorForm = null;
  const clave = JSON.stringify([p.marca || "", p.estado, p.version, p.texto, (p.slides || []).map((u) => String(u).split("?")[0]), p.programar_en, c.pregunta, c.confirmar, c.vista, CS.visorForm, p.propuesta || null, p.comentarios || 0, CS.yo?.rol, CS.yo?.puede_aprobar]);
  if (clave === CS.visorClave) return; CS.visorClave = clave;
  const [et, cl] = ESTADO_P[p.estado] || [p.estado, ""], pend = ["por_revisar", "ajuste"].includes(p.estado) && !p.prueba, conf = (p.confirmar || []).length;
  const media = p.video_url ? `<video src="${esc(p.video_url)}" poster="${esc(p.slides[0] || "")}" controls playsinline preload="metadata"></video>` : (p.slides || []).slice(0, 10).map((u, i) => `<img src="${esc(u || "")}" alt="${p.slides.length > 1 ? `Lámina ${i + 1}` : ""}" loading="lazy" decoding="async">`).join("");
  const loc = (ms) => new Date(ms - new Date(ms).getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  const sug = p.programar_en ? Piezas.horaSugerida(CS.horas, Piezas.diaQ(p.programar_en)) : null;
  const form = CS.visorForm === "cambio" ? `<div class="pz-v-form">${c.pregunta ? `<b>${esc(c.pregunta)}</b>` : ""}${c.confirmar ? `<div class="cs-costo" role="alert">Rehacer ${c.confirmar.laminas > 1 ? `la lámina ${c.confirmar.lamina}` : "la imagen"} usa <b>${Number(c.confirmar.creditos)} créditos</b>${c.confirmar.restantes != null ? ` (te quedan ${Number(c.confirmar.restantes)})` : ""}. <span>Pasa por el control de calidad: si no pasa, tu pieza queda como está y no se cobra.</span>
        <div><button class="btn btn-verde" data-cs="rehacer" data-id="${p.id}">Rehacer la imagen</button> <button class="lnk" data-csv="cancelar">Cancelar</button></div></div>`
      : `<label for="csvTexto"><b>¿Qué cambiamos?</b></label><textarea id="csvTexto" rows="3" maxlength="800" placeholder="Ej.: la foto más clara, otro título, sin precio…">${esc(c.borrador || "")}</textarea>${p.slides.length > 1 ? `<select id="csvLamina" aria-label="Dónde va el cambio"><option value="">Toda la pieza o el texto</option>${p.slides.map((_, i) => `<option value="${i}">Lámina ${i + 1}</option>`).join("")}</select>` : ""}
      <div class="pz-v-acc"><button class="pz-btn pri" data-csv="enviar">Pedir el cambio</button><button class="pz-btn" data-csv="cancelar">Cancelar</button></div><span class="pz-ayuda">El texto se cambia al momento. Si es la imagen, te decimos el costo antes de rehacerla.</span>`}</div>`
    : CS.visorForm === "fecha" ? `<form class="pz-v-form" id="csvFecha"><label><b>Nuevo día y hora</b><input type="datetime-local" id="csvFechaV" value="${loc(Date.parse(p.programar_en))}" min="${loc(Date.now() + 20 * 60000)}" required></label>${sug ? `<button type="button" class="pz-sug" data-csv="sugerida" data-hora="${esc(sug.hora)}">${Piezas.ico("reloj")} Mejor hora: ${esc(sug.hora)} · ${esc(sug.por)}</button>` : ""}<div class="pz-v-acc"><button class="pz-btn pri" type="submit">Guardar</button><button class="pz-btn" type="button" data-csv="cancelar">Cancelar</button></div></form>` : "";
  const enCurso = c.vista?.en_curso ? `<div class="cs-aj" role="status"><span class="cargando"></span> Estamos rehaciendo la imagen.<span>Tarda un par de minutos y pasa por el control de calidad.</span></div>` : "";
  d.innerHTML = `<div class="pz-v-cab">${Piezas.etiqueta(p, false)}<b>${esc(p.titulo)}</b><span class="tag ${cl}">${et}</span>${typeof Marcas !== "undefined" ? Marcas.selectorPieza(p, CS.yo?.puede_editar !== false) : ""}${p.opcion?.de > 1 ? `<span class="tag">Opción ${Number(p.opcion.n)} de ${Number(p.opcion.de)}</span>` : ""}<button class="pz-v-x" type="button" data-csv="cerrar" aria-label="Cerrar">✕</button></div>
    <div class="pz-v-c"><div class="pz-v-media">${media}</div><div>
      <p class="pz-v-tx">${conConfirmar(p.texto)}</p><p class="pz-ayuda">${p.programar_en ? `${esc(fechaPost(p.programar_en))} · ${esc(p.red || "Instagram")}` : locEscucha() === "en-US" ? "No date (backup)" : "Sin fecha (reserva)"}${p.slides.length > 1 ? ` · ${p.slides.length} ${locEscucha() === "en-US" ? "slides" : "láminas"}` : ""}</p>
      ${conf ? `<p class="cs-nota">Falta confirmar: ${p.confirmar.map((x) => `<b>${esc(x)}</b>`).join(", ")}. Corrige el texto y después ya se puede aprobar.</p>` : ""}
      <div class="pz-v-acc">${pend ? `<button class="pz-btn ${conf ? "" : "pri"}" data-csv="aprobar" ${conf ? 'disabled title="Primero corrige el dato por confirmar"' : ""}>${AP("Aprobar")}</button>` : ""}${p.estado === "aprobado" ? `<button class="pz-btn" data-csv="reabrir">Deshacer</button>` : ""}
        ${["por_revisar", "ajuste", "aprobado"].includes(p.estado) && !p.prueba ? `<button class="pz-btn" data-csv="cambio">Pedir cambio</button>` : ""}${["por_revisar", "ajuste", "aprobado"].includes(p.estado) && p.programar_en && !p.prueba ? `<button class="pz-btn" data-csv="fecha">Cambiar día y hora</button>` : ""}
        ${["por_revisar", "ajuste", "aprobado"].includes(p.estado) && !p.prueba && !esHist(p) ? `<button class="pz-btn" data-csv="editar">${conf ? "Corregir el texto" : "Editar el texto"}</button>` : ""}${p.opcion?.de > 1 && pend && hermanasCS(p).length ? `<button class="pz-btn" data-csv="elegir">Quedarme con esta</button>` : ""}
        ${["por_revisar", "ajuste", "aprobado", "en_reserva", "error"].includes(p.estado) && !p.prueba ? `<button class="pz-btn" data-csv="descartar" style="color:#b3261e">Descartar</button>` : ""}</div>
      ${form}${enCurso}${cambioHtml(p)}${Equipo.html(p, CS.yo)}${Piezas.porQueHtml(p)}${Piezas.redHtml(p, { usuario: igUsuario() })}</div></div>`;
  Piezas.enlazarRed(d); Piezas.cargarPorQue(d, p, llamar); Equipo.cargar(d, p, llamar, () => { cargarPosts(true).catch(() => {}); });
  const f = d.querySelector("#csvFecha"); if (f) f.onsubmit = (e) => { e.preventDefault(); const v = d.querySelector("#csvFechaV").value; if (v) { CS.visorForm = null; revisar({ reprogramar: { id: p.id, en: new Date(v).toISOString() } }, "Listo: sale en la nueva fecha"); } };
  if (CS.visorForm === "cambio") d.querySelector("#csvTexto")?.focus();
}
// (8-dic · N7) Ordenar y origen, como menús desplegables (filtros.js): se recuerdan en este navegador.
document.addEventListener("change", (e) => {
  const s = e.target; if (!s.matches || !s.matches("#csHerr select[data-pzorden-sel], #csHerr select[data-pzfiltro-sel]")) return;
  if (s.matches("[data-pzorden-sel]")) CS.orden = ["dia", "tipo", "estado"].includes(s.value) ? s.value : "dia"; else CS.filtro = s.value || "todo";
  try { localStorage.setItem("cw-contenido-vista", JSON.stringify({ modo: CS.modo, orden: CS.orden, filtro: CS.filtro })); } catch (x) { /* sin almacenamiento */ }
  CS.forzar = true; try { pintarCS(); } finally { CS.forzar = false; }
});
document.addEventListener("click", async (e) => {
  const h = e.target.closest("#csHerr [data-pzvista], #csHerr [data-pzorden], #csHerr [data-pzfiltro]");
  if (h) { if (h.dataset.pzvista) CS.modo = h.dataset.pzvista; if (h.dataset.pzorden) CS.orden = h.dataset.pzorden; if (h.dataset.pzfiltro) CS.filtro = h.dataset.pzfiltro;
    try { localStorage.setItem("cw-contenido-vista", JSON.stringify({ modo: CS.modo, orden: CS.orden, filtro: CS.filtro })); } catch (x) { /* sin almacenamiento */ }
    CS.forzar = true; try { pintarCS(); } finally { CS.forzar = false; } return; }
  const r = e.target.closest("#csReels [data-pzreel], #csReels [data-pzidea]"); if (r) return hacerReelCS(r.dataset.pzreel || r.dataset.pzidea, !!r.dataset.pzidea);
  const d = $("#csVisor"); if (d && e.target === d) return cerrarVisorCS();
  const b = e.target.closest("#csVisor [data-csv]"); if (!b) return;
  const a = b.dataset.csv, p = CS.posts.find((x) => x.id === CS.visor); if (!p && a !== "cerrar") return;
  if (a === "cerrar") return cerrarVisorCS();
  if (a === "aprobar" && esVencCS(p)) { cerrarVisorCS(); return aprobarVencidasCS([p]); }   // (V1) nunca con la fecha vieja
  if (a === "aprobar") return revisar({ aprobar: [p.id] }, "Aprobada: se programa en su fecha");
  if (a === "reabrir") return revisar({ reabrir: p.id });
  if (a === "cambio" || a === "fecha") { CS.visorForm = CS.visorForm === a ? null : a; return pintarVisorCS(); }
  if (a === "cancelar") { const c = cambDe(p.id); c.pregunta = null; c.confirmar = null; CS.visorForm = null; return pintarVisorCS(); }
  if (a === "sugerida") { const i = d.querySelector("#csvFechaV"); if (i) i.value = `${i.value.slice(0, 10)}T${b.dataset.hora}`; return; }
  if (a === "editar") return editarTextoCS(p);
  if (a === "enviar") { const com = (d.querySelector("#csvTexto")?.value || "").trim(); if (com.length < 3) { d.querySelector("#csvTexto")?.focus(); return toastTxt("Cuéntanos qué hay que cambiar."); }
    const sv = d.querySelector("#csvLamina")?.value; cambDe(p.id).borrador = com; CS.visorClave = "";
    await pedirCambioCS(p.id, com, sv === "" || sv == null ? null : Number(sv), b);
    const c = cambDe(p.id); if (!c.pregunta && !c.confirmar && CS.visor === p.id) { CS.visorForm = null; CS.visorClave = ""; pintarVisorCS(); } return; }
  if (a === "descartar") { const v = await Piezas.preguntar({ titulo: "¿Descartar esta pieza?", cuerpo: "<p>Sale de tu contenido y no se publica.</p>", botones: [{ valor: "cancelar", texto: "Cancelar" }, { valor: "si", texto: "Descartar", pri: true }] });
    if (v === "si") { cerrarVisorCS(); revisar({ descartar: { id: p.id } }, "Descartada: no se publica"); } return; }
  if (a === "elegir") { const otras = hermanasCS(p), conf = (p.confirmar || []).length;
    const v = await Piezas.preguntar({ titulo: "¿Te quedas con esta opción?", cuerpo: `<p>Descartamos las otras ${otras.length} opciones de este pedido: no se publican.${conf ? " Esta todavía tiene un dato por confirmar: corrígelo y apruébala." : " Y esta queda aprobada."}</p>`, botones: [{ valor: "cancelar", texto: "Cancelar" }, { valor: "si", texto: "Quedarme con esta", pri: true }] });
    if (v !== "si") return;
    try { for (const o of otras) await llamar({ accion: "revisar_posts", v: 3, desde: "panel", quien: quienAprueba(false) || "", descartar: { id: o.id, motivo: "Se eligió otra opción" } }); } catch (x) { return toastTxt(CWError.texto(x)); }
    if (conf) { toastTxt("Listo: quedó esta. Corrige el dato y apruébala."); return cargarPosts(); }
    return revisar({ aprobar: [p.id] }, "Listo: quedó esta y está aprobada"); }
});
$("#csVisor")?.addEventListener("close", () => { CS.visor = null; CS.visorForm = null; });
// Fase 9 · La semana de un vistazo: el plazo para aprobar (y qué pasa si nadie aprueba) y aprobar un día entero de un toque.
// (5-dic) Ya no se pide un cambio escribiendo un código (lun-1, S-mar-2): cada pieza tiene su «Ajustar», y los códigos no se ven.
const diaQ = (iso) => new Date(new Date(iso).getTime() - Q).toISOString().slice(0, 10);
function bloqueSemana() {
  const c = CS.cierre, pend = CS.posts.filter((p) => ["por_revisar", "ajuste"].includes(p.estado) && !p.prueba && p.programar_en && !esVencCS(p));
  const cuando = (iso) => new Date(iso).toLocaleDateString(locEscucha(), { weekday: "long", timeZone: "America/Guayaquil" }) + " a las " + new Date(iso).toLocaleTimeString(locEscucha(), { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "America/Guayaquil" });
  let plazo = "";
  if (c?.activo && c.cerrado) plazo = `<div class="cs-plazo fin">${ico("reloj")} El plazo de esta semana ya pasó. ${c.cerrado.reservas_programadas ? `Como no había publicaciones aprobadas, programamos <b>${c.cerrado.reservas_programadas} reserva${c.cerrado.reservas_programadas === 1 ? "" : "s"}</b> (una por día a las ${esc(c.hora_reserva)}).` : c.cerrado.sin_aprobar ? `Quedaron <b>${c.cerrado.sin_aprobar}</b> piezas sin aprobar: esas no se publican.` : "Todo quedó aprobado."} Todavía puedes aprobar lo que falta.</div>`;
  else if (c?.activo && c.plazo) plazo = `<div class="cs-plazo">${ico("reloj")} Tienes hasta el <b>${esc(cuando(c.plazo))}</b> para aprobar. ${c.con_reservas ? (c.reservas ? `Si no se aprueba ninguna publicación, sale una <b>reserva</b> por día a las ${esc(c.hora_reserva)} (${c.reservas} guardada${c.reservas === 1 ? "" : "s"}).` : `Guarda algunas publicaciones como <b>reserva</b>: salen (una por día) solo si nadie aprueba a tiempo.`) : "Lo que no se apruebe no se publica."}</div>`;
  const dias = new Map(); for (const p of pend) { const d = diaQ(p.programar_en); dias.set(d, (dias.get(d) || 0) + 1); }
  const tira = [...dias.entries()].sort().map(([d, n]) => `<button class="btn btn-claro" data-cs="aprobar-dia" data-dia="${d}" title="${AP("Aprobar")} las ${n} piezas de ese día">✓ ${esc(new Date(d + "T12:00:00Z").toLocaleDateString(locEscucha(), { weekday: "short", day: "numeric", timeZone: "UTC" }))} · ${n}</button>`).join("");
  return `${plazo}${tira ? `<div class="cs-dias"><span>${AP("Aprobar un día entero")}:</span>${tira}</div>` : ""}`;
}
// Fase 7 · las historias diarias de la semana van juntas: se ven todas en una tira, se aprueban de un toque («todas las de la
// semana») y, quien quiera, las abre una por una para ajustar o aprobar solo algunas. Cada una se aprueba en SU versión.
const esDiaria = (p) => p.clase === "historia";
function bloqueHistorias() {
  const hs = CS.posts.filter((p) => esDiaria(p) && !esVencCS(p)); if (!hs.length) return "";
  const pend = hs.filter((p) => ["por_revisar", "ajuste"].includes(p.estado)), lote = (pend[0] || hs[0]).lote, ok = hs.filter((p) => ["aprobado", "programado", "publicado", "publicando"].includes(p.estado)).length;
  const dia = (p) => new Date(p.programar_en).toLocaleDateString(locEscucha(), { weekday: "short", timeZone: "America/Guayaquil" });
  return `<div class="cs-hist" id="csHist"><div class="cs-hist-cab"><div><b>${ico("celular")} Historias de la semana: ${hs.length}</b><span>${pend.length ? `${pend.length} por revisar` : "todas revisadas"}${ok ? ` · ${ok} aprobadas` : ""} · se publican solas en Instagram, cada una en su día</span></div>
    ${pend.length ? `<button class="btn btn-verde" data-cs="aprobar-historias" data-lote="${esc(lote)}">${pend.length === 1 ? AP("Aprobar la historia") : `${AP("Aprobar las")} ${pend.length} historias`}</button>` : ""}</div>
    <div class="cs-hist-tira">${hs.map((p, i) => `${i && dia(p) !== dia(hs[i - 1]) ? `<i class="cs-sep"></i>` : ""}<button type="button" class="${(ESTADO_P[p.estado] || ["", ""])[1]}" data-cs="ver" data-id="${p.id}" title="${esc(p.titulo)}"><img src="${esc(p.slides[0] || "")}" alt="" loading="lazy" decoding="async">${esc(dia(p))}</button>`).join("")}</div>
    <details${CS.histAbierto ? " open" : ""} id="csHistDet"><summary>Revisarlas una por una (ajustar o aprobar solo algunas)</summary>${hs.map(filaPost).join("")}</details></div>`;
}
function filaPost(p) {
  const [et, cl] = ESTADO_P[p.estado] || [p.estado, ""], puede = ["por_revisar", "ajuste"].includes(p.estado) && !p.prueba, sel = CS.sel.has(p.id);
  const sen = senalTxt(p.senal);
  const prog = p.estado === "aprobado" ? `<div class="cs-prog">${ico("calendario")} Se publica solo el <b>${esc(fechaPost(p.programar_en))}</b> en ${esc(p.red)}. ${CS.redes ? "" : "<span>La programación automática se activa cuando conectes tus cuentas.</span>"} <button class="lnk" data-cs="reabrir" data-id="${p.id}">Deshacer</button></div>` : "";
  const cb = CAMB[p.id] || {};
  const aj = cb.vista?.en_curso ? `<div class="cs-aj" role="status"><span class="cargando"></span> Estamos rehaciendo la imagen${p.slides.length > 1 ? ` (lámina ${cb.vista.en_curso.lamina})` : ""}.<span>Tarda un par de minutos y pasa por el control de calidad. Puedes seguir en otra cosa.</span></div>`
    : p.estado === "ajuste" ? `<div class="cs-aj">${ico("editar")} Pediste: «${esc(p.comentario || "")}»<span>Lo tiene nuestro equipo · en corrección${p.slides.length > 1 ? ` (lámina ${(p.ajuste_slide ?? 0) + 1})` : ""}.</span></div>` : "";
  const v2 = p.version > 1 && p.estado === "por_revisar" ? `<div class="cs-v2">${ico("repetir")} Versión ${p.version}: ${esc(p.respuesta_cw || "ajustado según tu comentario")}${p.comentario ? ` <span>Pediste: «${esc(p.comentario)}»</span>` : ""}</div>` : "";
  return `<div class="cs-fila ${cl}${CS.abierto === p.id ? " ver" : ""}" data-post="${p.id}">
    ${puede ? `<label class="cs-chk"><input type="checkbox" data-sel="${p.id}" ${sel ? "checked" : ""} aria-label="${esc("Elegir: " + (p.titulo || "pieza"))}"></label>` : `<span class="cs-chk ok">✓</span>`}
    <img class="cs-min ${esHist(p) ? "h" : ""}" src="${esc(p.slides[0] || "")}" alt="${CS.modo === "lista" ? "" : "Abrir grande"}" loading="lazy" data-cs="${CS.modo === "lista" ? "ver" : "abrir"}" data-id="${p.id}" decoding="async">
    <div class="cs-info">
      <div class="cs-t">${Piezas.etiqueta(p)}${typeof Marcas !== "undefined" ? Marcas.etiqueta(p.marca) : ""}<b>${esc(p.titulo)}</b><span class="tag ${cl}">${et}</span>${p.opcion?.de > 1 ? `<span class="tag">Opción ${Number(p.opcion.n)} de ${Number(p.opcion.de)}</span>` : ""}</div>
      <div class="cs-m">${esc(locEscucha() === "en-US" ? CWIdioma.t(p.formato) : p.formato)}${p.slides.length > 1 ? ` · ${p.slides.length} ${locEscucha() === "en-US" ? "slides" : "láminas"}` : ""} · ${esc(fechaPost(p.programar_en))}</div>
      ${sen ? `<div class="cs-sen">${esc(sen)}</div>` : ""}<div class="cs-pq">${esc(p.por_que || "")}</div>
      ${p.nota_cw && p.estado !== "aprobado" ? `<div class="cs-nota">${ico("idea")} Antes de publicar: ${esc(p.nota_cw)}</div>` : ""}
      ${v2}${aj}${cambioHtml(p)}${prog}${extraPost(p)}
      <div class="cs-acc"><button class="btn btn-claro" data-cs="abrir" data-id="${p.id}">${ico("ojo")} Abrir grande</button>${CS.modo === "lista" ? `<button class="btn btn-claro" data-cs="ver" data-id="${p.id}">Ver en el teléfono</button>` : ""}
        ${puede && !sel ? `<button class="btn btn-claro" data-cs="ajustar" data-id="${p.id}">${ico("editar")} Ajustar</button>` : ""}
        ${puede && sel ? `<span class="cs-hint">${CS.yo && Equipo.aprueba(CS.yo) === false ? "Se propondrá con «Proponer seleccionados»" : "Se aprobará con «Aprobar seleccionados»"}</span>` : ""}
        ${puede && !sel && p.clase !== "historia" && p.clase !== "reel" && CS.cierre?.activo && CS.cierre.con_reservas ? `<button class="btn btn-claro" data-cs="reserva" data-id="${p.id}" title="Queda aprobada y sin fecha: sale solo si llega el plazo y nadie aprobó la semana">${ico("reserva")} Guardar como reserva</button>` : ""}
        ${p.estado === "en_reserva" ? `<button class="btn btn-claro" data-cs="quitar-reserva" data-id="${p.id}">Quitar de las reservas</button>` : ""}
        <button class="btn btn-claro" data-cs="copiar" data-id="${p.id}">Copiar texto</button></div>
      <div class="cs-form-aj${cb.abierto ? "" : " oculto"}" id="aj${p.id}">${cb.pregunta ? `<b class="cs-preg">${esc(cb.pregunta)}</b>` : ""}<textarea rows="3" maxlength="800" placeholder="¿Qué cambiamos? Ej.: la foto más clara, otro título, sin precio…">${esc(cb.borrador || "")}</textarea>
        ${cb.confirmar ? `<div class="cs-costo" role="alert">Rehacer ${cb.confirmar.laminas > 1 ? `la lámina ${cb.confirmar.lamina}` : "la imagen"} usa <b>${Number(cb.confirmar.creditos)} créditos</b>${cb.confirmar.restantes != null ? ` (te quedan ${Number(cb.confirmar.restantes)})` : ""}. <span>Pasa por el control de calidad: si no pasa, tu pieza queda como está y no se cobra.</span>
          <div><button class="btn btn-verde" data-cs="rehacer" data-id="${p.id}">Rehacer la imagen</button><button class="lnk" data-cs="cancelar-aj" data-id="${p.id}">Cancelar</button></div></div>`
        : `<div>${p.slides.length > 1 ? `<select aria-label="Dónde va el cambio"><option value="">Toda la pieza o el texto</option>${p.slides.map((_, i) => `<option value="${i}" ${cb.slide === i ? "selected" : ""}>Lámina ${i + 1}</option>`).join("")}</select>` : ""}<button class="btn btn-verde" data-cs="enviar-aj" data-id="${p.id}">Pedir el cambio</button><button class="lnk" data-cs="cancelar-aj" data-id="${p.id}">Cancelar</button></div>
        <span class="cs-hint">${cb.pregunta ? "Agrega ese detalle y envíalo otra vez." : "El texto se cambia al momento. Si es la imagen, te decimos el costo antes de rehacerla."}</span>`}</div>
    </div></div>`;
}
// ----- Teléfono con el Instagram de vista previa -----
function pintarTel() {
  const t = $("#tel"), cara = $("#boscoFoto").src || "";
  const av = `<div class="ig-av"><div class="logo-mini"></div></div>`;
  const vis = CS.visible ? CS.posts : [];
  const feed = vis.filter((p) => !esHist(p)).sort((a, b) => Date.parse(b.programar_en) - Date.parse(a.programar_en));
  const hist = vis.filter(esHist);
  if (CS.vista === "post" && CS.abierto) {
    const p = CS.posts.find((x) => x.id === CS.abierto); if (!p) { CS.vista = "perfil"; return pintarTel(); }
    if (esHist(p)) { CS.historia = p.id; CS.vista = "historia"; return pintarTel(); }
    const k = Math.min(CS.slide, p.slides.length - 1);
    const cap = esc(p.texto || "").replace(/(#[\wáéíóúñÁÉÍÓÚÑ]+)/g, '<span class="ig-h">$1</span>').replace(/\n/g, "<br>");
    t.innerHTML = `<div class="ig-bar"><button data-tel="perfil">‹</button><b>Publicaciones</b><span></span></div>
      <div class="ig-ph">${av}<div><b>${esc(igUsuario())}</b><small>${p.estado === "aprobado" ? "Programado" : "Propuesta"} · ${esc(fechaPost(p.programar_en))}</small></div></div>
      <div class="ig-img"><img src="${esc(p.slides[k] || "")}" alt="" loading="lazy" decoding="async">${p.slides.length > 1 ? `<span class="ig-n">${k + 1}/${p.slides.length}</span>${k > 0 ? `<button class="ig-f iz" data-tel="ant">‹</button>` : ""}${k < p.slides.length - 1 ? `<button class="ig-f de" data-tel="sig">›</button>` : ""}` : ""}</div>
      <div class="ig-ac"><span>${ico("corazon")}</span><span>${ico("chat")}</span><span>${ico("enviar")}</span>${p.slides.length > 1 ? `<span class="ig-pts">${p.slides.map((_, i) => `<i class="${i === k ? "on" : ""}"></i>`).join("")}</span>` : "<span class='ig-pts'></span>"}<span>${ico("marcador")}</span></div>
      <div class="ig-cap"><b>${esc(igUsuario())}</b> ${cap}</div>
      <div class="ig-est">${(ESTADO_P[p.estado] || [p.estado])[0]}${p.estado === "aprobado" && !CS.redes ? " · se programa al conectar tus cuentas" : ""}</div>`;
    return;
  }
  if (CS.vista === "historia" && CS.historia) {
    const p = CS.posts.find((x) => x.id === CS.historia);
    t.innerHTML = `<div class="ig-hist"><img src="${esc(p?.slides[0] || "")}" alt="" loading="lazy" decoding="async"><div class="ig-hbar"><i></i></div><div class="ig-hcab">${av}<b>${esc(igUsuario())}</b><small>${esc(fechaPost(p?.programar_en))}</small><button data-tel="perfil">✕</button></div></div>`;
    return;
  }
  t.innerHTML = `<div class="ig-bar"><span></span><b>${esc(igUsuario())} ⌄</b><span>☰</span></div>
    <div class="ig-perfil">${av}<div><b>${esc(S.cuenta?.nombre || "")}</b><small>${igBio()}</small></div></div>
    <div class="ig-pill">Vista previa · ${vis.length ? "tanda de esta semana" : "sin posts nuevos"}</div>
    <div class="ig-dest">${hist.map((p) => `<button data-tel="hist" data-id="${p.id}"><span style="background-image:url('${esc(p.slides[0] || "")}')"></span>${esc(((t) => (t.length > 12 ? t.split(" ")[0] : t))(p.titulo.split(":")[0]))}</button>`).join("") || `<button disabled><span class="vac"></span>Historias</button>`}</div>
    <div class="ig-tabs"><span class="on">▦</span><span>${ico("video")}</span><span>${ico("persona")}</span></div>
    <div class="ig-grid" id="igGrid">${feed.map((p, i) => `<button class="ig-cel ${p.estado}" data-tel="post" data-id="${p.id}" style="--d:${i * 0.06}s"><img src="${esc(p.slides[0] || "")}" alt="" loading="lazy" decoding="async">${p.slides.length > 1 ? `<i class="ig-car">❐</i>` : ""}${p.estado === "aprobado" ? `<i class="ig-ok">✓</i>` : p.estado === "ajuste" ? `<i class="ig-aj">✎</i>` : ""}</button>`).join("") || `<div class="ig-vacio"><div class="cara" style="background-image:url('${esc(cara)}')"></div>Aún no hay posts de esta semana</div>`}</div>`;
}
function verPost(id) { CS.abierto = Number(id); CS.slide = 0; CS.vista = "post"; pintarTel(); $$(".cs-fila").forEach((f) => f.classList.toggle("ver", Number(f.dataset.post) === CS.abierto)); if (window.innerWidth < 980) $(".tel-col").scrollIntoView({ behavior: "smooth", block: "start" }); }
// ----- «Generar contenido»: la tanda aparece post por post -----
let generandoCS = false;
async function generarDemo() {
  if (generandoCS) return;
  irA("contenido");
  generandoCS = true;
  if (!CS.cargado) await cargarPosts();
  const r = rangos(), ms = [...S.msgs.values()].filter((m) => m._ts >= r.a && m._ts < r.b);
  const preg = ms.filter((m) => m.k === "consulta" || m.q).length, quejas = ms.filter((m) => m.k === "queja").length, fel = ms.filter((m) => m.k === "felicitacion").length;
  const topTema = Object.entries(ms.filter((m) => m.k === "queja").reduce((o, m) => ((o[m.m] = (o[m.m] || 0) + 1), o), {})).sort((a, b) => b[1] - a[1])[0];
  const pasos = [`Leyendo ${fmt(ms.length)} mensajes de ${S.dias === 1 ? "hoy" : `los últimos ${S.dias} días`}`,
    `Agrupando ${fmt(preg)} preguntas, ${fmt(quejas)} quejas${topTema ? ` (sobre todo de ${topTema[0]})` : ""} y ${fmt(fel)} felicitaciones`,
    "Cruzando con los eventos vigentes y las fechas próximas",
    `Eligiendo fotos del repositorio y diseñando con ${S.cuenta?.asistente || "el asistente"}`];
  CS.visible = false; CS.vista = "perfil"; CS.abierto = null; pintarCS();
  const L = $("#csLista"); L.dataset.animando = "1";
  L.innerHTML = `<div class="cs-gen"><div class="cara" style="background-image:url('${esc($("#boscoFoto").src || "")}')"></div><b>Armando la tanda de esta semana…</b><ol>${pasos.map((p, i) => `<li id="paso${i}">${esc(p)}</li>`).join("")}</ol></div>`;
  ["#btnGenerar", "#btnGenerarDemo"].forEach((s) => { const b = $(s); if (b) { b.disabled = true; b.innerHTML = `${ico("chispa")} Generando…`; } });
  const espera = (ms) => new Promise((ok) => setTimeout(ok, ms));
  for (let i = 0; i < pasos.length; i++) { $("#paso" + i)?.classList.add("act"); await espera(1100); $("#paso" + i)?.classList.replace("act", "ok"); }
  CS.visible = true; delete L.dataset.animando; L.innerHTML = "";
  pintarCS(); L.innerHTML = "";
  const orden = [...CS.posts];
  for (const p of orden) { L.insertAdjacentHTML("beforeend", filaPost(p)); L.lastElementChild.classList.add("entra"); await espera(260); }
  csGenerado = true; try { sessionStorage.setItem("cw-cs-gen", "1"); } catch (e) {}
  ["#btnGenerar", "#btnGenerarDemo"].forEach((s) => { const b = $(s); if (b) { b.disabled = false; b.innerHTML = `${ico("chispa")} Generar contenido`; } });
  generandoCS = false;
  toastTxt(`${cuantos(CS.posts.filter((p) => !esHist(p)).length, "post", "posts")} y ${cuantos(CS.posts.filter(esHist).length, "historia", "historias")} para revisar`);
}
function toastTxt(t) { const d = document.createElement("div"); d.className = "toast ok"; d.innerHTML = `<b>${esc(String(t).replace(/^[\u2600-\u27BF\u{1F000}-\u{1FAFF}\uFE0F\s]+/u, ""))}</b>`; $("#toasts").appendChild(d); setTimeout(() => d.remove(), 5000); }
async function revisar(cuerpo, ok) {
  try {
    const aprueba = !!(cuerpo.aprobar || cuerpo.aprobar_historias || cuerpo.aprobar_dia || cuerpo.reserva?.guardar);
    // Quien entró con su propio enlace ya tiene nombre en la cuenta: no se le pregunta. El enlace compartido de antes sigue pidiéndolo una vez.
    const conNombre = CS.yo && CS.yo.rol && CS.yo.rol !== "enlace";
    const firma = { desde: "panel", quien: conNombre ? CS.yo.nombre : (quienAprueba(false) || (aprueba ? await pedirQuien() : "")) };
    if (aprueba && !firma.quien) { toastTxt("Escribe tu nombre para aprobar."); return; }
    let r = await llamar({ accion: "revisar_posts", v: 3, ...firma, ...cuerpo });
    // (V1) Si algo se pasó de su fecha (p. ej. «Aprobar un día entero» con una pieza de hace una hora), se pregunta y se reenvía solo eso.
    if (hayVencCS()) r = await Vencidas.conRespuesta(r, (x) => llamar({ accion: "revisar_posts", v: 3, ...firma, ...x }), { verbo: (es) => AP(es), aviso: toastTxt });
    const prop = r.propuestos != null;
    if ((r.rechazados || []).length) toastTxt(`${r.aprobados} ${prop ? "propuesta(s)" : "aprobado(s)"}. ${r.rechazados.length} no se pudo: ${r.rechazados[0].motivo}`);
    else if (r.sin_fecha) toastTxt(`${r.aprobados ?? 0} aprobada(s). ${r.sin_fecha} siguen sin aprobar porque se pasó su fecha: están en «Se pasó su fecha»`);
    else if (prop) toastTxt(r.propuestos ? `Listo: se lo propusiste a quien aprueba (${r.propuestos}). Te avisamos cuando lo apruebe.` : "No había nada que proponer.");
    else if (ok) toastTxt(ok);
    await cargarPosts(); if (window.campanaDW) window.campanaDW.refrescar();
  }
  catch (e) { toastTxt(CWError.texto(e, "No se pudo guardar. Inténtalo otra vez.")); }
}
// ----- Repositorio de fotos -----
async function pintarRepo() {
  try {
    const d = await llamar({ accion: "medios", logos: true });
    const fotos = (d.fotos || []).filter((f) => f.url).sort((a, b) => (b.etiquetas || []).includes("subida por el cliente") - (a.etiquetas || []).includes("subida por el cliente") || Number(b.codigo.slice(1)) - Number(a.codigo.slice(1)));
    $("#bancoN").textContent = `${fotos.length} fotos`;
    $("#banco").innerHTML = fotos.map((f) => { const sub = (f.etiquetas || []).includes("subida por el cliente"); return `<a href="${esc(f.url)}" target="_blank" rel="noopener" data-tip="${esc(f.descripcion || f.titulo || "")}" class="${sub ? "sub" : ""}"><img loading="lazy" src="${esc(f.url)}" alt="${esc(f.titulo || "")}" decoding="async"><span>${sub ? `${ico("subir")} Subida por ${esc(S.cuenta?.nombre || "ti")}` : `${esc(f.codigo)} · ${esc(f.titulo || "")}`}</span></a>`; }).join("") || `<div class="vacio">Sin fotos todavía</div>`;
    const logos = (d.logos || []).filter((l) => l.url).sort((a, b) => String(a.titulo).localeCompare(String(b.titulo)));
    $("#logosN").textContent = `(${logos.length})`;
    $("#logos").innerHTML = logos.map((l) => `<img loading="lazy" src="${esc(l.url)}" alt="${esc(l.titulo || "")}" data-tip="${esc(l.titulo || "")}" decoding="async">`).join("");
  } catch (e) { $("#banco").innerHTML = `<div class="vacio">No se pudo cargar el repositorio.</div>`; }
}
function reducir(file) {
  return new Promise((ok, mal) => {
    const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => { const k = Math.min(1, 2048 / Math.max(img.width, img.height)), c = document.createElement("canvas"); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url); ok(c.toDataURL("image/jpeg", 0.86)); };
    img.onerror = () => { URL.revokeObjectURL(url); mal(new Error("no es una imagen")); };
    img.src = url;
  });
}
async function subirFotos(files) {
  const lista = [...files].slice(0, 20); let ok = 0;
  for (let i = 0; i < lista.length; i++) {
    $("#subeEstado").textContent = `Subiendo ${i + 1} de ${lista.length}…`;
    try { const datos = await reducir(lista[i]); await llamar({ accion: "subir_medio", datos, nombre: lista[i].name.replace(/\.[^.]+$/, ""), titulo: lista[i].name.replace(/\.[^.]+$/, "") }); ok++; }
    catch (e) { toastTxt(`${lista[i].name}: ${CWError.texto(e)}`); }
  }
  $("#subeEstado").textContent = ok ? `${ok} foto${ok === 1 ? "" : "s"} en el repositorio` : "";
  if (ok) pintarRepo();
}
// ----- Día de producción -----
function pintarProd() {
  const m = new Date(Date.now() - Q + 864e5).toISOString().slice(0, 10);
  $("#prodFecha").min = m;
  const prods = CS.producciones.filter((x) => x.estado !== "cancelada");
  $("#prodLista").innerHTML = prods.length ? `<div class="cs-prods"><b>Solicitudes enviadas</b>${prods.map((x) => `<div>${ico("video")} ${esc(new Date(x.fecha + "T12:00:00Z").toLocaleDateString(locEscucha(), { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }))} · ${esc(x.franja || "")}<span>${x.estado === "solicitada" ? "Por confirmar con Creative Whisper" : esc(x.estado)}</span></div>`).join("")}</div>` : "";
}
$("#formProd").addEventListener("submit", async (e) => {
  e.preventDefault();
  const b = e.target.querySelector("button[type=submit]"); b.disabled = true;
  try {
    const ref = CS.prodRef || null;   // (M2) la referencia y el detalle de la hoja, si viene de ahí
    await llamar({ accion: "agendar_produccion", fecha: $("#prodFecha").value, franja: $("#prodFranja").value, idea: $("#prodIdea").value, contacto: $("#prodContacto").value, ...(ref ? { ...(ref.enlaces.length ? { enlaces: ref.enlaces } : {}), ...(ref.detalles ? { detalles: ref.detalles } : {}) } : {}) });
    CS.prodRef = null; $("#prodRefNota")?.remove();
    toastTxt("Listo: Creative Whisper recibió tu pedido y te confirma la fecha"); e.target.reset(); await cargarPosts(true);
  } catch (x) { toastTxt(CWError.texto(x, "No se pudo enviar. Inténtalo otra vez.")); }
  b.disabled = false;
});
$("#btnSubir").addEventListener("click", () => $("#archivoFotos").click());
$("#archivoFotos").addEventListener("change", (e) => { if (e.target.files?.length) subirFotos(e.target.files); e.target.value = ""; });
$("#btnGenerar").addEventListener("click", generarDemo);
$("#btnGenerarDemo").addEventListener("click", generarDemo);
$("#chkTodos").addEventListener("change", (e) => { const pend = CS.posts.filter((p) => ["por_revisar", "ajuste"].includes(p.estado) && !p.prueba && !esVencCS(p)); CS.sel = new Set(e.target.checked ? pend.map((p) => p.id) : []); pintarCS(); });
document.addEventListener("click", (e) => { const b = e.target.closest('[data-reintentar="contenido"]'); if (b) { b.disabled = true; cargarPosts(); } });
document.addEventListener("click", (e) => { const b = e.target.closest('[data-cs="aprobar-historias"]'); if (b) revisar({ aprobar_historias: b.dataset.lote }, "Historias de la semana aprobadas: cada una sale en su día"); });
document.addEventListener("toggle", (e) => { if (e.target.id === "csHistDet") CS.histAbierto = e.target.open; }, true);
// Fase 9 · aprobar un día y reservas.
document.addEventListener("click", (e) => {
  const d = e.target.closest('[data-cs="aprobar-dia"]'); if (d) return revisar({ aprobar_dia: d.dataset.dia }, "Día aprobado: cada pieza sale a su hora");
  const r = e.target.closest('[data-cs="reserva"]'); if (r) return revisar({ reserva: { id: Number(r.dataset.id), guardar: true } }, "Guardada como reserva: sale solo si nadie aprueba a tiempo");
  const q = e.target.closest('[data-cs="quitar-reserva"]'); if (q) return revisar({ reserva: { id: Number(q.dataset.id), guardar: false } }, "Vuelve a la lista por revisar");
});
// ----- «Pedir cambio» automático (4-dic-2026) -----
// El texto se reescribe al momento; la imagen se rehace (con el costo avisado antes) sobre la escena anterior y pasa por el
// control de calidad; una lámina, solo esa. Si no se puede solo: una pregunta, o pasa al equipo como antes. Se ve el antes
// y el después y se puede volver a la versión anterior. Lo resuelve mercado-cliente con el mismo enlace del panel.
const CAMB = {};
const cambDe = (id) => (CAMB[id] = CAMB[id] || {});
// La lista no se repinta mientras alguien escribe un pedido; cuando el pedido ya se resolvió (o hay que mostrar la pregunta o
// el costo, que vuelven a pintar el formulario con lo escrito), sí.
const repintarCS = () => { CS.forzar = true; try { pintarCS(); } finally { CS.forzar = false; } };
const cerrarFormCS = (id) => { const f = $("#aj" + id); if (f) { f.classList.add("oculto"); const t = f.querySelector("textarea"); if (t) t.value = ""; } };
async function mcLlamar(cuerpo) {
  const r = await fetch(API.replace("panel-cliente", "mercado-cliente"), { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ token: TOKEN, ...cuerpo }) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(j.error || "HTTP " + r.status), { status: r.status, json: j });
  return j;
}
const conConfirmar = (t) => esc(t || "").replace(/\[confirmar[^\]]*\]/gi, (m) => `<mark>${m}</mark>`);
function cambioHtml(p) {
  const v = (CAMB[p.id] || {}).vista; if (!v || v.en_curso) return "";
  let out = "";
  if (v.ultimo?.fallo) out += `<div class="cs-aj">La imagen nueva no pasó el control de calidad.<span>Tu pieza quedó como estaba y no se cobró.${v.ultimo.motivo ? " " + esc(v.ultimo.motivo) : ""}</span></div>`;
  if (v.antes) {
    const tx = (v.antes.texto || "") !== (v.despues?.texto ?? p.texto ?? ""), a = v.antes.slides || [], d = v.despues?.slides || p.slides || [];
    const dif = a.map((u, i) => i).filter((i) => String(a[i] || "").split("?")[0] !== String(d[i] || "").split("?")[0]);
    out += `<div class="cs-ad"><b>${v.ultimo?.tipo === "volver" ? "Volviste a la versión anterior" : "Cambio hecho"}</b>
      <div class="cs-ad-c"><div><i>Antes</i>${dif.map((i) => `<img src="${esc(a[i] || "")}" alt="Imagen de antes" loading="lazy" decoding="async">`).join("")}${tx ? `<p>${conConfirmar(v.antes.texto)}</p>` : ""}</div><div><i>Ahora</i>${dif.map((i) => `<img src="${esc(d[i] || "")}" alt="Imagen de ahora" loading="lazy" decoding="async">`).join("")}${tx ? `<p>${conConfirmar(v.despues?.texto ?? p.texto)}</p>` : ""}</div></div>
      ${v.puede_volver && ["por_revisar", "ajuste", "aprobado"].includes(p.estado) ? `<button class="btn btn-claro" data-cs="volver" data-id="${p.id}">${v.ultimo?.tipo === "volver" ? "Deshacer: quedarme con el cambio" : "Volver a la versión anterior"}</button>` : ""}</div>`;
  }
  return out;
}
function alEquipoCS(id, com, slide, motivo) { const c = cambDe(id); c.abierto = false; c.pregunta = null; c.confirmar = null; c.borrador = ""; cerrarFormCS(id);
  return revisar({ ajustar: { id, comentario: com, ...(slide != null ? { slide } : {}) } }, motivo ? `Lo pasamos a nuestro equipo: ${motivo}` : "Lo pasamos a nuestro equipo: lo corregimos y vuelve aquí"); }
async function pedirCambioCS(id, com, slide, b) {
  const c = cambDe(id); c.borrador = com; c.slide = slide; c.abierto = true; b.disabled = true;
  let r; try { r = await mcLlamar({ accion: "cambio", post: id, comentario: com, ...(slide != null ? { lamina: slide + 1 } : {}), quien: quienAprueba(false) || "" }); }
  catch (e) { b.disabled = false; if (e.status === 409 || e.status === 400) return toastTxt(CWError.texto(e)); return alEquipoCS(id, com, slide); }
  b.disabled = false;
  if (r.pregunta) { c.pregunta = r.pregunta; c.confirmar = null; return repintarCS(); }
  c.pregunta = null;
  if (r.hecho) { c.abierto = false; c.borrador = ""; cerrarFormCS(id); c.vista = { antes: { ...r.antes, pedido: com }, despues: r.despues, puede_volver: true, ultimo: { tipo: "texto" } }; c.vista_de = r.version; toastTxt((r.confirmar || []).length ? "Texto cambiado. Queda un dato por confirmar." : "Listo: cambiamos el texto. Revísalo y apruébalo."); return cargarPosts(); }
  if (r.confirmar) { c.confirmar = { lamina: r.lamina, laminas: r.laminas, creditos: r.creditos, restantes: r.restantes, plan: r.plan }; return repintarCS(); }
  return alEquipoCS(id, com, slide, r.motivo);
}
async function rehacerCS(id, b) {
  const c = cambDe(id); if (!c.confirmar) return; b.disabled = true;
  try { const k = await mcLlamar({ accion: "cambio", post: id, comentario: c.borrador, confirmar: true, plan: c.confirmar.plan, quien: quienAprueba(false) || "" });
    if (k.equipo) return alEquipoCS(id, c.borrador, c.slide, k.motivo);
    c.vista = { en_curso: { imagen: k.imagen, lamina: k.lamina } }; c.abierto = false; c.confirmar = null; c.borrador = ""; cerrarFormCS(id); await cargarPosts(); sondearCambioCS(id); }
  catch (e) { b.disabled = false; toastTxt(e.json?.limite ? "No te alcanzan los créditos para rehacer la imagen. Mejora tu plan en Mi cuenta." : CWError.texto(e)); }
}
async function sondearCambioCS(id) {
  const c = cambDe(id); if (c.sondeo) return; c.sondeo = true;
  for (let i = 0; i < 60; i++) {
    await new Promise((ok) => setTimeout(ok, 5000));
    let v; try { v = await mcLlamar({ accion: "cambio_estado", post: id }); } catch (e) { continue; }
    c.vista = v;
    if (!v.en_curso) { c.sondeo = false; toastTxt(v.ultimo?.fallo ? "La imagen nueva no pasó el control. Tu pieza quedó como estaba." : "Listo: la imagen nueva ya está en tu pieza."); return cargarPosts(); }
  }
  c.sondeo = false;
}
// Al abrir una pieza se pregunta si tiene una versión anterior o un cambio en curso (una vez por versión).
async function verCambioCS(p) {
  const c = cambDe(p.id); if (c.vista_de === p.version || !["por_revisar", "ajuste", "aprobado"].includes(p.estado)) return; c.vista_de = p.version;
  try { const v = await mcLlamar({ accion: "cambio_estado", post: p.id }); if (v && (v.antes || v.en_curso || v.ultimo)) { c.vista = v; pintarCS(); if (v.en_curso) sondearCambioCS(p.id); } } catch (e) { /* sin el dato, la pieza se ve como siempre */ }
}
$("#btnAprobar").addEventListener("click", () => { const ids = [...CS.sel]; CS.sel.clear(); revisar({ aprobar: ids }, `${ids.length} aprobado${ids.length === 1 ? "" : "s"}: se programan en sus fechas`); });
$("#tContenido").addEventListener("change", (e) => { const c = e.target.closest("[data-sel]"); if (!c) return; const id = Number(c.dataset.sel); c.checked ? CS.sel.add(id) : CS.sel.delete(id); pintarCS(); });
$("#tContenido").addEventListener("click", (e) => {
  const tl = e.target.closest("[data-tel]");
  if (tl) { const a = tl.dataset.tel;
    if (a === "perfil") { CS.vista = "perfil"; CS.abierto = null; CS.historia = null; $$(".cs-fila").forEach((f) => f.classList.remove("ver")); }
    else if (a === "post") { verPost(tl.dataset.id); return; }
    else if (a === "hist") { CS.historia = Number(tl.dataset.id); CS.vista = "historia"; }
    else if (a === "sig") CS.slide++; else if (a === "ant") CS.slide = Math.max(0, CS.slide - 1);
    pintarTel(); return; }
  const b = e.target.closest("[data-cs]"); if (!b) return;
  const a = b.dataset.cs, id = Number(b.dataset.id), p = CS.posts.find((x) => x.id === id);
  if (a === "generar") generarDemo();
  if (a === "ver") { verPost(id); if (p) verCambioCS(p); }
  if (a === "abrir") abrirVisorCS(id);
  if (a === "rehacer") rehacerCS(id, b);
  if (a === "volver") { b.disabled = true; mcLlamar({ accion: "cambio_volver", post: id, quien: quienAprueba(false) || "" }).then((v) => { cambDe(id).vista = v; cambDe(id).vista_de = v.version; toastTxt("Listo. Revísala y apruébala cuando quieras."); return cargarPosts(); }).catch((e) => { b.disabled = false; toastTxt(CWError.texto(e)); }); }
  if (a === "reabrir") revisar({ reabrir: id });
  if (a === "editar" && p) editarTextoCS(p);
  if (a === "copiar" && p) copiar(`${p.texto || ""}${p.hashtags?.length ? "\n\n" + p.hashtags.join(" ") : ""}`, b);
  if (a === "ajustar") { cambDe(id).abierto = true; $("#aj" + id).classList.remove("oculto"); const s = $("#aj" + id + " select"); if (s && CS.abierto === id) s.value = String(CS.slide); $("#aj" + id + " textarea").focus(); }
  if (a === "cancelar-aj") { const c = cambDe(id), eraCosto = !!c.confirmar; c.abierto = eraCosto; c.pregunta = null; c.confirmar = null; if (eraCosto) repintarCS(); else { c.borrador = ""; $("#aj" + id).classList.add("oculto"); } }
  if (a === "enviar-aj") { const f = $("#aj" + id), com = f.querySelector("textarea").value.trim(); if (!com) { f.querySelector("textarea").focus(); return; }
    const sv = f.querySelector("select")?.value; pedirCambioCS(id, com, sv === "" || sv == null ? null : Number(sv), b); }
});
// Repintar sin parpadeo (2-dic-2026). La pestaña Contenido se vuelve a pedir cada 20 s y la lista y el teléfono se armaban de
// nuevo enteros: las imágenes se recargaban y la grilla del teléfono repetía su animación, como si la página se refrescara.
// Ahora, en esa vuelta automática, si nada cambió (aparte de las firmas temporales de las imágenes) no se toca nada; y siempre
// que se vuelve a armar se conservan las imágenes ya cargadas y la grilla no repite la animación de entrada.
(() => {
  const N = Object.getOwnPropertyDescriptor(Element.prototype, "innerHTML");
  const sinFirma = (h) => String(h).replace(/(\/object\/sign\/[^"'?\s]+)\?[^"'\s)]*/g, "$1");
  const clave = (x) => (/\/object\/sign\//.test(x || "") ? String(x).split("?")[0] : String(x || ""));
  for (const el of [$("#csLista"), $("#tel")]) {
    if (!el) continue;
    let ultimo = null;
    Object.defineProperty(el, "innerHTML", { configurable: true, get() { return N.get.call(el); }, set(html) {
      const h = sinFirma(html);
      if (window.REPINTE_SILENCIOSO && h === ultimo && el.childNodes.length) return;
      const viejas = new Map();
      if (ultimo !== null) el.querySelectorAll("img[src]").forEach((i) => { const k = clave(i.getAttribute("src")); if (i.complete && i.naturalWidth > 0 && !viejas.has(k)) viejas.set(k, i); });
      N.set.call(el, html);
      if (ultimo !== null) {
        el.classList.add("repinta");
        if (viejas.size) el.querySelectorAll("img[src]").forEach((n) => { const k = clave(n.getAttribute("src")), v = viejas.get(k); if (!v) return; viejas.delete(k);
          for (const a of [...v.attributes]) if (a.name !== "src" && !n.hasAttribute(a.name)) v.removeAttribute(a.name);
          for (const a of [...n.attributes]) if (a.name !== "src") v.setAttribute(a.name, a.value);
          n.replaceWith(v); });
      }
      ultimo = h;
    } });
  }
})();
setInterval(() => { if (tab === "contenido" && CS.visible && !generandoCS && aLaVista()) cargarPosts(true); }, 20000);

// ---------- Bosco, guía del panel ----------
const GUIA = { hist: [], ocupado: false };
const SUG = ["¿Cómo leo el índice de sentimiento?", "¿Qué debo atender hoy?", "¿Cómo apruebo el contenido?", "¿Qué hago cuando llega una queja?"];
function contextoGuia() {
  const r = rangos(), m = msgsF(null, r), mp = msgsF(null, r, true), cs = casosF(null, r).filter((c) => c.estado !== "resuelto");
  const cuenta = (a, f) => Object.entries(a.reduce((o, x) => { const k = f(x); if (k) o[k] = (o[k] || 0) + 1; return o; }, {})).sort((x, y) => y[1] - x[1]);
  const n = (e) => CS.posts.filter((p) => p.estado === e).length;
  return { pestaña: tab, periodo: S.dias === 1 ? "hoy" : `últimos ${S.dias} días`, filtros: typeof filtrosTxt === "function" ? filtrosTxt() : [], historico_de_ejemplo: !!(S.demo && S.cuenta?.modo_demo),
    indice_sentimiento: indiceDe(m), indice_periodo_anterior: indiceDe(mp), mensajes: m.length, conversaciones: new Set(m.map((x) => x.z)).size, quejas: m.filter((x) => x.k === "queja").length,
    familias: Object.fromEntries(Object.keys(FAM).map((k) => [FAM[k].n, m.filter((x) => famDe(x) === k).length])),
    casos_abiertos: cs.length, casos_abiertos_alta: cs.filter((c) => c.prioridad === "alta").length, casos_abiertos_por_area: Object.fromEntries(cuenta(cs, (c) => c.area)),
    lugares_con_mas_quejas: cuenta(cs, (c) => c.zona).slice(0, 4), lo_que_mas_preguntan: cuenta(m, (x) => x.q).slice(0, 5), temas_con_mas_negativos: cuenta(m.filter((x) => x.s === "negativo"), (x) => x.m).slice(0, 4),
    contenido: CS.cargado ? { mostrado: CS.visible, por_revisar: n("por_revisar"), aprobados: n("aprobado"), en_ajuste: n("ajuste"), redes_conectadas: CS.redes } : "sin abrir" };
}
function burbuja(rol, texto) {
  const d = document.createElement("div"); d.className = "g-b " + (rol === "user" ? "yo" : "bo");
  if (rol === "user") d.textContent = texto;
  else {
    const btns = []; const limpio = texto.replace(/\[\[([a-z]+):([^|\]]+)\|([^\]]+)\]\]/g, (_, t, v, l) => { btns.push([t, v, l]); return ""; }).trim();
    d.innerHTML = esc(limpio).replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>").replace(/\n/g, "<br>") + (btns.length ? `<div class="g-acc">${btns.map(([t, v, l]) => `<button data-g="${esc(t)}" data-v="${esc(v)}">${esc(l)}</button>`).join("")}</div>` : "");
  }
  $("#guiaMsgs").appendChild(d); $("#guiaMsgs").scrollTop = 1e6;
}
const EN_CUENTA = window.parent !== window;
if (EN_CUENTA) document.body.classList.add("en-cuenta");
// (Fase 9) Dentro de Mi cuenta hay dos modos: «panel» (pestaña Conversaciones) y «contenido» (pestaña Contenido). Mi cuenta
// avisa cuál (modoCuenta); y si aquí adentro se salta de uno a otro, se le avisa a Mi cuenta para que marque su pestaña.
function modoCuenta(m) { if (!EN_CUENTA) return; document.body.dataset.modo = m === "contenido" ? "contenido" : "panel"; if (typeof despertar === "function") setTimeout(despertar, 0); }
function pestanaActual() { return tab; }
if (EN_CUENTA) modoCuenta(/[#&]contenido\b/.test(location.hash) ? "contenido" : "panel");
// (Fase 5 · 4-dic) La campana de avisos. Dentro de Mi cuenta la pone Mi cuenta (la misma para toda la cuenta); aquí, solo cuando el panel se abre solo.
function abrirDesdeAviso(tipo, id) {   // devuelve true cuando ya abrió; Mi cuenta lo pregunta hasta que el panel termine de cargar
  try {
    if (tipo === "post") {
      if (tab !== "contenido") irA("contenido");
      if (CS.cargado && !CS.posts.some((x) => x.id === Number(id)) && (CS.todos || []).some((x) => x.id === Number(id)) && typeof Marcas !== "undefined") Marcas.elegir("");   // la pieza es de otra marca: se quita el filtro
      if (!CS.cargado || !CS.posts.some((x) => x.id === Number(id))) return false;
      abrirVisorCS(id); return true;
    }
    if (tipo === "caso") {
      if (!S.casos || !S.casos.get(Number(id))) return false;
      abrirCaso(id); return true;
    }
  } catch (x) { /* todavía cargando */ }
  return false;
}
window.abrirDesdeAviso = abrirDesdeAviso;
function montarCampana() {
  if (window.parent !== window || window.campanaDW || typeof Campana === "undefined") return;
  const h = $("#campanaHost"); if (!h) return;
  h.classList.remove("oculto");
  window.campanaDW = Campana.montar(h, {
    llamar, idioma: () => (window.CWIdioma?.idioma === "en" ? "en" : "es"), base: "../",   // (N1 · 11-dic) sigue al idioma del panel (MC1)
    abrir: (a) => {
      const d = a?.destino || {}, v = d.v;
      if (v === "aprobar") { irA("contenido"); if (d.post) { let n = 0; const t = setInterval(() => { if (abrirDesdeAviso("post", d.post) || ++n > 40) clearInterval(t); }, 400); } }
      else if (v === "casos") { irA(d.bandeja === "atender" ? "atender" : "casos"); if (d.caso) { let n = 0; const t = setInterval(() => { if (abrirDesdeAviso("caso", d.caso) || ++n > 40) clearInterval(t); }, 400); } }
      else if (d.novedad) irDestinoPanel(v);   // (N1) una novedad de la campana
      else if (v === "plan" || v === "canales" || v === "crear" || v === "mercado" || v === "ads") location.href = v === "plan" ? "../cuenta/#plan" : v === "canales" ? "../cuenta/#conexiones" : "../panel/#/" + v;
    },
    idea: ideaGuia,
  });
  // (N1 · 9-dic) La novedad grande también sale aquí (enlaces de panel: una vez por enlace). Lo que es de Studio no existe en este
  // panel: el botón lleva a lo equivalente (Aprobar → Contenido; el asistente → la guía) o no se muestra.
  // (N1 · 11-dic) Con el panel en inglés (MC1), la novedad y su pie también; cambian con la página.
  const idiomaNv = () => (window.CWIdioma?.idioma === "en" ? "en" : "es");
  if (typeof Novedades !== "undefined") Novedades.montar({ llamar: (c) => llamar({ idioma: idiomaNv(), ...c }), puede: (d) => d in DESTINOS_PANEL, ir: irDestinoPanel, idea: ideaGuia, idioma: idiomaNv });
  window.CWIdioma?.alCambiar?.(() => window.__novedadDW?.repintar());
}
const DESTINOS_PANEL = { aprobar: "contenido", inicio: "resumen", asistente: "guia" };
function irDestinoPanel(v) { const t = DESTINOS_PANEL[v]; if (t === "guia") abrirGuia(); else if (t) irA(t); }
function ideaGuia(saludo) { abrirGuia(); GUIA.idea = true; burbuja("assistant", saludo); setTimeout(() => $("#guiaTxt")?.focus(), 60); }
const avisarCuenta = (abierta) => { if (EN_CUENTA) try { window.parent.postMessage({ cw: "panel-guia", abierta }, location.origin); } catch (x) {} };
function abrirGuia() {
  if ($("#guiaVuelve")) $("#guiaVuelve").hidden = !(guiaMover && guiaMover.movido());
  $("#guia").classList.remove("oculto"); $("#guiaBtn").classList.add("oculto"); avisarCuenta(true);
  if (!$("#guiaMsgs").children.length) {
    burbuja("assistant", (window.UstedPanel ? UstedPanel.de : (x) => x)(`¡Hola! Soy ${S.cuenta?.asistente || "el asistente"} 👋 Además de atender a los ${S.cuenta?.config?.negocio?.publico_plural || "visitantes"}, te acompaño aquí: te explico cómo funciona el panel y qué conviene atender. ¿Por dónde empezamos?`));   // (N17) el saludo es de la página: de usted si la cuenta lo pide
    $("#guiaSug").innerHTML = SUG.map((s) => `<button>${esc(s)}</button>`).join("");
  }
  setTimeout(() => $("#guiaTxt").focus(), 50);
}
async function preguntarGuia(txt) {
  txt = txt.trim(); if (!txt || GUIA.ocupado) return;
  GUIA.ocupado = true; $("#guiaSug").innerHTML = ""; burbuja("user", txt); GUIA.hist.push({ role: "user", content: txt });
  const esc2 = document.createElement("div"); esc2.className = "g-b bo esc"; esc2.innerHTML = "<i></i><i></i><i></i>"; $("#guiaMsgs").appendChild(esc2); $("#guiaMsgs").scrollTop = 1e6;
  const idea = GUIA.idea; GUIA.idea = false;   // (N1) abierto desde «¿Tienes una idea…?»: este mensaje se anota como consejo
  try { const r = await llamar({ accion: "guia", historial: GUIA.hist.slice(-12), contexto: contextoGuia(), ...(idea ? { modo: "idea" } : {}), ...(window.DWUltimoError ? { ultimo_error: window.DWUltimoError } : {}), ...(typeof Llevar !== "undefined" ? { llevar: 1 } : {}) }); esc2.remove(); burbuja("assistant", r.texto || "…"); GUIA.hist.push({ role: "assistant", content: r.texto || "" }); }
  catch (e) { esc2.remove(); burbuja("assistant", "Uy, no pude responder ahora. ¿Lo intentamos de nuevo?"); GUIA.hist.pop(); }
  GUIA.ocupado = false;
}
// (Fase 6) El asistente lleva al lugar exacto: aquí, las pestañas del panel. Lo de Mi cuenta y de Studio se abre allá.
if (typeof Llevar !== "undefined") Llevar.aqui("escucha", { ir: (d) => { if (d.v && tab !== d.v) irA(d.v); if (typeof esMostrar === "function" && d.sel?.[0]) esMostrar(d.sel[0]); } });   // (F) si el lugar está en un bloque plegado, se abre
function accionGuia(t, v, texto) {
  if (t === "llevar" && typeof Llevar !== "undefined") Llevar.ir(v, texto);
  if (t === "ir") irA(v);
  if (t === "filtro") { const [k, val] = v.split("="); const dim = { tipo: "tipo", tema: "tema", estado: "estado", area: "area", canal: "canal", sent: "sent", sentimiento: "sent", prioridad: "prio" }[k];
    if (dim && F[dim]) { F[dim].add(val.trim()); irA(["estado", "area", "prio"].includes(dim) ? "casos" : "resumen"); } }
  if (t === "accion") {
    if (v === "generar") generarDemo();
    if (v === "aprobar") { irA("contenido"); if (!CS.visible) generarDemo(); else $("#csBarra").scrollIntoView({ behavior: "smooth", block: "center" }); }
    if (v === "produccion") { irA("contenido"); setTimeout(() => $("#cajaProd").scrollIntoView({ behavior: "smooth", block: "center" }), 100); }
    if (v === "subir") { irA("contenido"); setTimeout(() => $("#cajaRepo").scrollIntoView({ behavior: "smooth", block: "center" }), 100); }
    if (v === "reporte") { irA("resumen"); if (typeof esAbrir === "function") esAbrir("lectura", true); setTimeout(() => $("#btnReporte").click(), 150); }
    if (v === "hablar") hablarGuia();
    if (v === "celular" || v === "app") $("#btnCel").click();
    if (v === "qr") probarVisitante();
    if (v === "limpiar_filtros") limpiarFiltros();
    if (v === "calculo") comoSeCalcula();
    if (v === "actualizar") actualizarAhora();
  }
  if (window.innerWidth < 760 && !VOZ.conv) cerrarGuia();
}

// Bosco por voz dentro del panel: conversa en voz alta y mueve el panel (pestañas, filtros, acciones).
const SDK_VOZ = "https://cdn.jsdelivr.net/npm/@elevenlabs/client@1.30.0/+esm";
const VOZ = { conv: null, conectando: false };
const estVoz = (t) => { $("#guiaVozEst").textContent = t || "Escríbeme o háblame"; };
function burbujaVoz(rol, t) { burbuja(rol, t); $("#guiaMsgs").lastElementChild?.classList.add("voz"); GUIA.hist.push({ role: rol, content: t }); }
function contextoVoz() { try { VOZ.conv?.sendContextualUpdate(`Así está el panel ahora (no lo leas en voz alta, úsalo para responder): ${JSON.stringify(contextoGuia())}`); } catch {} }
async function conectarVoz(mod, cred, op) {
  if (cred.token) {
    let abandonada = false;
    const envuelta = Object.fromEntries(Object.entries(op).map(([k, f]) => [k, typeof f === "function" && k.startsWith("on") ? (...a) => { if (!abandonada) return f(...a); } : f]));
    const intento = mod.Conversation.startSession({ conversationToken: cred.token, connectionType: "webrtc", ...envuelta });
    const r = await Promise.race([intento.then((c) => ({ c }), (e) => ({ e })), new Promise((ok) => setTimeout(() => ok({ tarde: true }), 10000))]);
    if (r.c) return r.c;
    abandonada = true;
    if (r.tarde) intento.then((c) => { try { c.endSession(); } catch {} }, () => {});
    if (!cred.signed_url) throw r.e || new Error("La voz no conectó");
  }
  return mod.Conversation.startSession({ signedUrl: cred.signed_url, connectionType: "websocket", ...op });
}
async function hablarGuia() {
  abrirGuia();
  if (VOZ.conv || VOZ.conectando) { VOZ.conectando = false; try { await VOZ.conv?.endSession(); } catch {} return finVoz(); }
  VOZ.conectando = true; $("#guiaMic").classList.add("on"); $("#guiaSug").innerHTML = ""; estVoz("Pidiendo el micrófono…");
  try { const st = await navigator.mediaDevices.getUserMedia({ audio: true }); st.getTracks().forEach((t) => t.stop()); }
  catch { finVoz(); return burbuja("assistant", "No pude usar el micrófono. Sigamos por escrito 🙂"); }
  estVoz("Conectando…");
  try {
    const [cred, mod] = await Promise.all([llamar({ accion: "voz_guia" }), import(SDK_VOZ)]);
    if (!cred.token && !cred.signed_url) throw new Error(cred.error || "sin voz");
    const mover = (fn) => (p) => { fn(p || {}); setTimeout(contextoVoz, 400); return "ok"; };
    const op = {
      clientTools: {
        ir_a: mover((p) => irA(p.pestana)),
        filtrar: mover((p) => accionGuia("filtro", `${p.dimension}=${p.valor}`)),
        accion: mover((p) => accionGuia("accion", p.nombre)),
        // (N1) La voz también anota dudas, errores y consejos para el equipo (llegan a la Oficina).
        comentario_registrar: (p) => { llamar({ accion: "comentario_registrar", tipo: p?.tipo, texto: p?.texto, donde: p?.donde || "Panel · voz", pantalla: tab, ...(window.DWUltimoError ? { ultimo_error: window.DWUltimoError } : {}) }).catch(() => {}); return "ok"; },
      },
      onConnect: () => estVoz("Te escucho · toca el micrófono para terminar"),
      onDisconnect: () => finVoz(),
      onError: (m) => console.warn("voz", m),
      onModeChange: (m) => { if (VOZ.conv) estVoz(m?.mode === "speaking" ? `${S.cuenta?.asistente || "el asistente"} está hablando…` : "Te escucho"); },
      onMessage: (m) => { const t = String(m?.message || "").trim(); if (t) burbujaVoz(m.role === "user" || m.source === "user" ? "user" : "assistant", t); },
    };
    const c = await conectarVoz(mod, cred, op);
    if (!VOZ.conectando) { try { c.endSession(); } catch {} return; }
    VOZ.conv = c; VOZ.conectando = false; contextoVoz();
  } catch (e) { console.warn(e); finVoz(); burbuja("assistant", "La voz no está disponible en este momento. Sigamos por escrito 🙂"); }
}
function finVoz() { VOZ.conv = null; VOZ.conectando = false; $("#guiaMic").classList.remove("on"); estVoz(); }
$("#guiaMic").addEventListener("click", hablarGuia);
$("#guiaVisitante").addEventListener("click", probarVisitante);
window.addEventListener("pagehide", () => { try { VOZ.conv?.endSession(); } catch {} });
function cerrarGuia() { if (VOZ.conv || VOZ.conectando) { VOZ.conectando = false; try { VOZ.conv?.endSession(); } catch {} finVoz(); } $("#guia").classList.add("oculto"); $("#guiaBtn").classList.remove("oculto"); avisarCuenta(false); }
$("#guiaBtn").addEventListener("click", abrirGuia);
// (B1 · 10-dic, Matías 00:11) El botón de la guía se mueve con presión larga y recuerda dónde quedó; en el celular va abajo a la
// derecha desde el 11-dic (assets/arrastrable.js). Dentro de la guía, «Volver el botón a su lugar» cuando se movió.
const guiaMover = window.CWArrastrable ? CWArrastrable.hacer($("#guiaBtn"), { clave: "escucha", techo: () => document.querySelector(".filtros") }) : null;
$(".guia-barra")?.insertAdjacentHTML("beforeend", '<button type="button" class="guia-vuelve" id="guiaVuelve" hidden>Volver el botón a su lugar</button>');
$("#guiaVuelve")?.addEventListener("click", () => { guiaMover?.devolver(); $("#guiaVuelve").hidden = true; });
// (8-dic · N7) En el celular el asistente vive en la fila de filtros (pegada arriba): el botón flotante tapaba «Aprobar» y otros botones.
$("#fbGuia")?.addEventListener("click", abrirGuia);
$("#guiaX").addEventListener("click", cerrarGuia);
$("#guiaForm").addEventListener("submit", (e) => { e.preventDefault(); const t = $("#guiaTxt").value; $("#guiaTxt").value = ""; if (VOZ.conv) { burbujaVoz("user", t.trim()); try { VOZ.conv.sendUserMessage(t.trim()); } catch {} return; } preguntarGuia(t); });
$("#guiaSug").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) preguntarGuia(b.textContent); });
$("#guiaMsgs").addEventListener("click", (e) => { const b = e.target.closest("[data-g]"); if (b) accionGuia(b.dataset.g, b.dataset.v, b.textContent); });
$("#mCerrar").addEventListener("click", () => $("#modal").classList.add("oculto"));
$("#modal").addEventListener("click", (e) => { if (e.target.id === "modal") $("#modal").classList.add("oculto"); });

if (!TOKEN) ver("vError");
else {
  cargarTodo();
  setInterval(refrescar, 5000);
  setInterval(() => { if (aLaVista()) cargarTodo(); else dormido = true; }, 180000);
  setInterval(() => { if (aLaVista() && S.cargado && tab !== "conv") pintar(); }, 60000);
  document.addEventListener("visibilitychange", despertar);
  // Dentro de Mi cuenta: el marco se esconde y vuelve a verse al cambiar de pestaña (además, Mi cuenta avisa con modoCuenta).
  if (EN_CUENTA && "IntersectionObserver" in window) new IntersectionObserver(() => despertar()).observe(document.documentElement);
}

// ---------- Fase 4 · El enlace del panel vence y se renueva solo; el enlace compartido de antes tiene fecha ----------
// El panel pregunta qué enlace es. Si es personal y está en sus últimos días, lo cambia por uno nuevo sin que la persona
// haga nada. Si es el compartido de antes, ofrece crear el personal. Si ya no abre, lo dice y prueba el que este
// navegador tenga guardado. (Los colores son los de la marca de la cuenta, que el panel ya aplica a sus variables.)
(async () => {
  if (!TOKEN) return;
  const guardado = () => { try { return localStorage.getItem("cw-panel-enlace"); } catch (e) { return null; } };
  const recordar = (t) => { try { localStorage.setItem("cw-panel-enlace", t); sessionStorage.setItem("cw-panel-token", t); } catch (e) {} };
  const irCon = (t) => { recordar(t); location.hash = "#t=" + t; location.reload(); };
  const franja = (html) => { const d = document.createElement("div"); d.id = "enlaceAviso"; d.style.cssText = "position:sticky;top:0;z-index:40;background:var(--g900);color:#fff;padding:10px 14px;font-size:14px;display:flex;gap:10px;align-items:center;justify-content:center;flex-wrap:wrap;text-align:center"; d.innerHTML = html; document.body.prepend(d); return d; };
  let e = null;
  try {
    const r = await fetch(API, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ accion: "enlace", token: TOKEN }) });
    if (r.status === 404) {
      // Fase 5: dentro de la cuenta (sesión con correo) el enlace dura 12 horas: se le pide uno nuevo a la cuenta, sin molestar a la persona.
      if (window.parent !== window) { try { window.parent.postMessage({ cw: "panel-vencido" }, location.origin); } catch (x) {} return; }
      const g = guardado();
      if (g && g !== TOKEN) return irCon(g);
      franja("Este enlace ya no abre el panel. Pide un enlace nuevo a quien administra el panel en tu empresa.");
      return;
    }
    if (!r.ok) return;
    e = (await r.json()).enlace;
  } catch (x) { return; }
  if (!e) return;
  if (e.tipo === "sesion") return;   // fase 5: enlace corto de quien entró con su correo; no se guarda ni se ofrece cambiarlo
  if (e.tipo === "panel") {
    recordar(TOKEN);
    if (e.renovar) { try { const n = await llamar({ accion: "enlace_renovar" }); if (n && n.token) irCon(n.token); } catch (x) { /* se intenta la próxima vez */ } }
    return;
  }
  // Enlace compartido de antes: sigue abriendo hasta su fecha. Cada persona puede sacar el suyo.
  const hasta = new Date(e.vence).toLocaleDateString(locEscucha(), { day: "numeric", month: "long" });
  const f = franja(`<span>Este enlace compartido deja de abrir el <b>${esc(hasta)}</b>. Crea tu enlace personal: es solo tuyo y se renueva solo.</span><button id="enlaceCrear" style="border:0;border-radius:999px;padding:8px 14px;font-weight:700;background:var(--lima);color:var(--g950);cursor:pointer">Crear mi enlace</button>`);
  f.querySelector("#enlaceCrear").addEventListener("click", async () => {
    let nombre = ""; try { nombre = localStorage.getItem(typeof CLAVE_QUIEN === "string" ? CLAVE_QUIEN : "") || ""; } catch (x) {}
    nombre = ((await Piezas.pedirTexto({ titulo: "Crea tu enlace personal", ayuda: "Tu nombre o tu cargo, para saber de quién es cada enlace.", valor: nombre, max: 80, boton: "Crear mi enlace" })) || "").trim().slice(0, 80);
    if (nombre.length < 2) return;
    try { const n = await llamar({ accion: "enlace_personal", nombre }); if (n && n.token) { await Piezas.preguntar({ titulo: "Listo", cuerpo: "<p>Se va a abrir tu enlace personal: guárdalo en tus favoritos y no lo compartas.</p>", botones: [{ valor: "ok", texto: "Abrir mi enlace", pri: true }] }); irCon(n.token); } }
    catch (x) { toastTxt(CWError.texto(x, "No se pudo crear el enlace. Inténtalo otra vez.")); }
  });
})();
// (MC1 · 10-dic) Inglés: assets/idioma.js traduce lo que se ve con escucha/en.js. Al cambiar de idioma (aquí o desde Mi cuenta,
// que avisa al marco) se vuelve a pintar la pestaña abierta, así lo que arma el código (fechas, cifras, piezas) sale en el idioma nuevo.
if (window.CWIdioma) CWIdioma.alCambiar(() => { try { if (S.cargado) irA(tab); if (CS.reels) pintarReelsCS(); if (typeof pintarRedes === "function" && S.sent) pintarRedes(); } catch (e) { /* todavía cargando */ } });

/* Studio de Digital Whisper (antes «Panel nuevo», fase 10; nombre del 2-dic-2026): el arranque en seis pasos, Inicio, Aprobar, Tu semana, Tu marca, Canales, Trae tu flujo y Estado.
   Habla con las mismas funciones de siempre (cuenta-cliente y panel-cliente), con la misma sesión de /cuenta/. Nada se guarda en el
   navegador salvo el idioma. Todo lo que llega del servidor se escribe escapado. */
"use strict";
const SUPABASE_URL = "https://jlyrymgbykhpktabvlkl.supabase.co";
const SUPABASE_KEY = "sb_publishable_ap5wyI1Q4-_IO8fXJ3xBJA_RzGp89dV";   // clave pública (la misma de /cuenta/): no da acceso a nada por sí sola
const API = SUPABASE_URL + "/functions/v1/cuenta-cliente", API_PANEL = SUPABASE_URL + "/functions/v1/panel-cliente";
const sb = supabase.createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: true, autoRefreshToken: true, storageKey: "cw-cuenta", detectSessionInUrl: true } });
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const ss = { get(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } } };
// (8-dic · N15) De usted si la cuenta lo pide (cuenta.trato = 'usted', llega en «inicio»): el español pasa por assets/usted.js.
// Las cuentas de tú y el inglés no cambian. Lo que ya viene de usted (Ads, «Crear un post», Producción) no se toca.
const EN = () => CWIdioma.idioma === "en", t = (es, en) => (EN() ? en : window.Usted?.activo ? Usted.de(es) : es);
// Lo que escribe nuestro servidor (estados de canales y de publicación) también, de usted si la cuenta lo pide.
const ud = (s) => (s && !EN() && window.Usted?.activo ? Usted.de(s) : s);
const TOKEN = ss.get("cw-cuenta-token"), CUENTA = ss.get("cw-cuenta-elegida");
const Q = 5 * 3600_000;   // la hora de la cuenta (Quito)
let sesion = null, D = { inicio: null, arr: null, posts: null, cierre: null, semana: null, marca: null, archivos: null, cx: null, estado: null, ventana: null, merc: undefined }, panelTok = null;
// El medidor de la prueba «desde cero»: toques y campos desde que empieza el arranque (se ve con ?medir=1; no se envía a ningún lado).
const MED = { inicio: 0, clics: 0, campos: 0, hitos: {} }; window.__panel = { MED, D };
const hito = (k) => { if (MED.inicio && !MED.hitos[k]) MED.hitos[k] = { clics: MED.clics, campos: MED.campos, seg: Math.round((Date.now() - MED.inicio) / 100) / 10 }; pintarMedidor(); };

async function api(accion, datos = {}) {
  const cab = { "content-type": "application/json" }, cuerpo = { accion, ...datos };
  if (TOKEN) cuerpo.t = TOKEN; else { const s = (await sb.auth.getSession()).data.session; if (s) cab.authorization = "Bearer " + s.access_token; if (CUENTA) cuerpo.cuenta = CUENTA; }
  const r = await fetch(API, { method: "POST", headers: cab, body: JSON.stringify(cuerpo) }); const j = await r.json().catch(() => ({}));
  if (!r.ok) { ultimoError("cuenta-cliente", accion, r.status, j.error); throw Object.assign(new Error(j.error || t("No se pudo completar. Inténtalo otra vez.", "It could not be completed. Please try again.")), { status: r.status, json: j }); }
  return j;
}
// (N1 · 9-dic) La última acción que falló: si la persona le cuenta un error al asistente, va como contexto técnico (sin datos).
function ultimoError(funcion, accion, estado, error) { if (accion === "agente") return; window.DWUltimoError = { funcion, accion: String(accion || "").slice(0, 60), estado, error: String(error || "").slice(0, 300), hora: new Date().toISOString() }; }
// mercado-cliente con el mismo enlace del panel (para lo aprendido de las aprobaciones; Mercado y Crear tienen la suya).
async function mercadoApi(cuerpo, otra = true) {
  if (!panelTok) panelTok = D.inicio?.panel?.token || (await api("panel_token")).token;
  const r = await fetch(SUPABASE_URL + "/functions/v1/mercado-cliente", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ token: panelTok, idioma: CWIdioma.idioma, ...cuerpo }) }); const j = await r.json().catch(() => ({}));
  if (r.status === 401 && otra) { panelTok = null; return mercadoApi(cuerpo, false); }
  if (!r.ok) { ultimoError("mercado-cliente", cuerpo.accion, r.status, j.error); throw Object.assign(new Error(j.error || t("No se pudo completar.", "It could not be completed.")), { status: r.status, json: j }); }
  return j;
}
async function panel(cuerpo, otra = true) {
  if (!panelTok) panelTok = D.inicio?.panel?.token || (await api("panel_token")).token;
  const r = await fetch(API_PANEL, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ token: panelTok, v: 3, ...cuerpo }) }); const j = await r.json().catch(() => ({}));
  if (r.status === 401 && otra) { panelTok = null; return panel(cuerpo, false); }
  // (9-dic) El error lleva lo que respondió el servidor (p. ej. «falta» de Ads) para mostrarlo completo.
  if (!r.ok || j.error) { ultimoError("panel-cliente", cuerpo.accion, r.status, j.error); throw Object.assign(new Error(j.error || t("No se pudo completar.", "It could not be completed.")), { datos: j, status: r.status }); }
  return j;
}
const toast = (m) => { $$(".toast").forEach((x) => x.remove()); const d = document.createElement("div"); d.className = "toast"; d.setAttribute("role", "status"); d.textContent = m; document.body.appendChild(d); setTimeout(() => d.remove(), 4200); };
const ocupado = (b, tx) => { if (!b) return () => {}; const a = b.innerHTML; b.disabled = true; b.innerHTML = `<span class="cargando"></span>${esc(tx || "")}`; return () => { b.disabled = false; b.innerHTML = a; }; };
const ir = (h) => { if (location.hash === h) pintar(); else location.hash = h; };
// (Fase 5 · 4-dic) La campana de avisos, en el encabezado. Cada aviso abre el lugar exacto: la pieza, el caso o la pantalla.
function abrirAviso(a) {
  const d = a?.destino || {}, v = d.v;
  if (v === "aprobar") { if (d.post) pzSel = Number(d.post); ir("#/aprobar"); }
  else if (["crear", "mercado", "canales", "produccion"].includes(v)) { if (v === "mercado" && d.reel && typeof Mercado !== "undefined") Mercado.irReel(d.reel); ir("#/" + v); }
  else if (v === "ads") { if (typeof Ads !== "undefined") Ads.ir(d.ad); if (d.marca && typeof Marcas !== "undefined" && Marcas.varias()) Marcas.elegir(d.marca); ir("#/ads"); }
  else if (d.novedad) irDestino(v);   // (N1) una novedad en la campana lleva a su pantalla
  else if (v === "plan") location.href = "../cuenta/#plan";
  else if (v === "casos") location.href = "../cuenta/#panel" + (d.caso ? "?caso=" + Number(d.caso) : "");
  else ir("#/inicio");
}
function montarCampana() {
  if (window.campanaDW || typeof Campana === "undefined") return;
  const h = $("#campanaHost"); if (!h) return;
  window.campanaDW = Campana.montar(h, { llamar: (c) => panel(c), abrir: abrirAviso, idioma: () => CWIdioma.idioma, base: "../", idea: ideaChat });
}
// (N1 · 9-dic) Novedades: la tarjeta de la novedad grande al entrar (una vez por persona) y a dónde lleva cada destino aquí.
const destinosStudio = () => ({ inicio: true, aprobar: true, semana: true, marca: true, canales: true, estado: true, crear: puede() && typeof Crear !== "undefined", mercado: !!D.merc?.activo,
  ads: typeof Ads !== "undefined", competencia: !!D.comp?.activo, produccion: typeof Produccion !== "undefined" && D.inicio?.plan?.plan === "empresas", asistente: !!window.agenteDW,
  marcas: !!(window.TemaMarca && TemaMarca.activo()) });
function irDestino(v) {
  if (v === "asistente") { window.agenteDW?.abrir(); return; }
  if (v === "marcas") { if (window.TemaMarca && TemaMarca.activo()) TemaMarca.abrir(true); else ir("#/inicio"); return; }
  ir(destinosStudio()[v] ? "#/" + v : "#/inicio");
}
function ideaChat(saludo) { const a = window.agenteDW; if (!a) return; if (a.idea) a.idea(saludo); else a.abrir(); }
async function montarNovedad() {
  if (typeof Novedades === "undefined" || !D.inicio || D.inicio.cuenta?.etapa === "alta") return;
  // A dónde lleva depende de las pantallas que tiene la cuenta (Mercado, Competencia): se espera esa respuesta, hasta 3 s.
  await Promise.race([Promise.allSettled([D.mercP, D.compP].filter(Boolean)), new Promise((ok) => setTimeout(ok, 3000))]);
  Novedades.montar({ llamar: (c) => panel({ idioma: CWIdioma.idioma, ...c }), puede: (d) => !!destinosStudio()[d], ir: irDestino, idea: ideaChat, idioma: () => CWIdioma.idioma });
}
const quien = () => D.inicio?.usuario?.nombre || D.inicio?.usuario?.correo || "";
const puede = () => D.inicio?.usuario?.rol !== "lector";
const diaQ = (iso) => new Date(new Date(iso).getTime() - Q).toISOString().slice(0, 10);
const horaQ = (iso) => new Date(new Date(iso).getTime() - Q).toISOString().slice(11, 16);
const DIAS = () => t(["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"], ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]);
const diaCorto = (f) => { const d = new Date(f + "T12:00:00Z"); return `${DIAS()[(d.getUTCDay() + 6) % 7]} ${d.getUTCDate()}`; };
const rango = (lote) => { const a = new Date(lote + "T12:00:00Z"), b = new Date(a.getTime() + 6 * 864e5), mes = (d) => d.toLocaleDateString(EN() ? "en-US" : "es-EC", { month: "long", timeZone: "UTC" }), m = mes(b);
  // Una semana que cruza de mes nombra los dos («del 30 de noviembre al 6 de diciembre»).
  if (a.getUTCMonth() !== b.getUTCMonth()) return t(`Semana del ${a.getUTCDate()} de ${mes(a)} al ${b.getUTCDate()} de ${m}`, `Week of ${a.getUTCDate()} ${mes(a)} – ${b.getUTCDate()} ${m}`);
  return t(`Semana del ${a.getUTCDate()} al ${b.getUTCDate()} de ${m}`, `Week of ${a.getUTCDate()}–${b.getUTCDate()} ${m}`); };
function pintarMedidor() { let m = $("#medidor"); if (!/[?&]medir=1/.test(location.search)) return; if (!m) { m = document.createElement("div"); m.id = "medidor"; m.style.cssText = "position:fixed;left:8px;bottom:8px;z-index:95;background:#0A0908;color:#FFD7BD;font:500 11px/1.4 ui-monospace,monospace;padding:6px 10px;border-radius:10px;max-width:70vw"; document.body.appendChild(m); }
  m.textContent = `${MED.clics} toques · ${MED.campos} campos · ${MED.inicio ? Math.round((Date.now() - MED.inicio) / 1000) : 0} s` + Object.entries(MED.hitos).map(([k, v]) => ` · ${k}: ${v.seg}s/${v.clics}t`).join(""); }

// ============================== Datos ==============================
// (Fase 9 · 5-dic) Carga sin esperas de más. Al entrar, cada dato se pide una sola vez (si dos pintados lo piden a la vez,
// comparten el mismo viaje) y «inicio» y «arranque» salen juntos. Al volver a una pantalla ya vista se pinta con lo que
// hay y se pone al día por detrás: si algo cambió, se vuelve a pintar sin parpadeo. Antes, al entrar, «arranque» se pedía
// tres veces y «posts» dos, uno detrás de otro, y cada vuelta a Inicio, Aprobar, Canales o Estado esperaba al servidor.
const VUELO = {};
const unaVez = (k, f) => VUELO[k] || (VUELO[k] = Promise.resolve().then(f).finally(() => { delete VUELO[k]; }));
const firma = (x) => { try { return JSON.stringify(x); } catch (e) { return ""; } };
function alDia(pantalla, k, pedir, leer) { const antes = firma(leer()); unaVez(k, pedir).then(() => { if (PANTALLA === pantalla && firma(leer()) !== antes) pintar(); }).catch(() => { /* se queda con lo que había; la próxima vez se intenta de nuevo */ }); }
let arrEn = 0;
const pedirArranque = async () => { const a = await api("arranque"); D.arr = a; arrEn = Date.now(); return a; };
const traerArranque = () => unaVez("arr", pedirArranque);
const pedirCanales = async () => { const c = await api("conexiones"); D.cx = c.conexiones; D.ventana = c.ventana_segura || null; D.cxEn = Date.now(); };
const pedirEstado = async () => { D.estado = await api("estado"); };
// Las piezas: el último pedido manda (una respuesta vieja no pisa a una nueva). Después de un cambio (aprobar, mover, pedir
// un ajuste) siempre se hace un viaje nuevo; al entrar a una pantalla, si ya hay uno en camino, se comparte.
let nPosts = 0;
async function cargarPosts() { const n = ++nPosts, r = await panel({ accion: "posts" }); if (n === nPosts) { D.todos = r.posts || []; D.postsDemo = r.modo_demo === true; D.posts = deMarca(D.todos); D.cierre = r.cierre || null; D.horas = r.horas || null; D.yo = r.yo || D.yo || null; } return D.posts; }
const postsAlEntrar = () => unaVez("posts", cargarPosts);
// (Fase 6 · 4-dic) Cuentas con varias marcas: el filtro de marca, arriba, vale en todo Studio (Inicio, Aprobar, Crear y Mercado)
// y se recuerda por persona. D.todos son todas las piezas; D.posts, las de la marca elegida. Con una sola marca no cambia nada.
const hayMarcas = () => typeof Marcas !== "undefined" && Marcas.varias();
const deMarca = (ps) => (typeof Marcas !== "undefined" ? Marcas.filtrar(ps) : ps);
let marcasListo = false;
function iniciarMarcas() {
  if (marcasListo || typeof Marcas === "undefined") return; marcasListo = true;
  Marcas.montar($("#marcaHost"));
  Marcas.alCambiar(() => { if (D.todos) D.posts = deMarca(D.todos); if (pzSel && !(D.posts || []).some((p) => p.id === pzSel)) pzSel = null; pintar(); });
  panel({ accion: "marcas" }).then((r) => { D.usoMarca = r.uso || []; Marcas.iniciar({ marcas: r.marcas || [], quien: r.yo || "" }); ponerTema(r.tema); if (Marcas.varias()) { if (D.todos) D.posts = deMarca(D.todos); pintar(); } }).catch(() => {});
}
// (B1 · 9-dic) El color y el logo de cada marca (assets/tema-marca.js): solo si el servidor lo manda (config.ui.tema_marca).
// La tira de marcas se cambia por el chip de la cabecera y los avatares del menú; en el selector, cuántas piezas espera cada marca.
function ponerTema(tema) {
  if (!window.TemaMarca) return;
  const n = (m) => (D.todos || []).filter((p) => PEND(p) && (!m || p.marca === m)).length;
  TemaMarca.poner(tema, { inicialTodas: (D.inicio?.cuenta?.nombre || "·").slice(0, 1).toUpperCase(), tiras: [$("#marcaHost")], logos: "../cuenta/#archivos",
    info: (m) => { const k = n(m), tx = D.todos ? (k === 1 ? t("1 por aprobar", "1 to approve") : t(`${k} por aprobar`, `${k} to approve`)) : ""; return m ? tx : [t("Todas las marcas juntas", "All brands together"), tx].filter(Boolean).join(" · "); } });
}
// Lo que se crea con una marca elegida nace de esa marca (y sus otras opciones también).
async function marcarNueva(postId, marca) {
  if (!postId || !marca || !hayMarcas()) return;
  try {
    await panel({ accion: "post_marca", id: Number(postId), marca }); await cargarPosts();
    const g = (D.todos || []).find((x) => x.id === Number(postId))?.opcion?.grupo;
    const ids = g ? D.todos.filter((x) => x.opcion?.grupo === g && !x.marca).map((x) => x.id) : [];
    if (ids.length) { await panel({ accion: "post_marca", ids, marca }); await cargarPosts(); }
    if ((location.hash || "").startsWith("#/aprobar")) pintar();
  } catch (x) { /* la marca se puede poner después, en la pieza */ }
}
window.marcarNueva = marcarNueva;
document.addEventListener("change", async (e) => {
  const s = e.target.closest?.("select[data-mk-pieza]"); if (!s) return;
  const id = Number(s.dataset.mkPieza), p = (D.todos || []).find((x) => x.id === id);
  try { const r = await panel({ accion: "post_marca", id, marca: s.value }); if (p) p.marca = r.marca; D.posts = deMarca(D.todos || []); toast(r.marca ? t(`Listo: ahora es de ${r.marca}.`, `Done: it now belongs to ${r.marca}.`) : t("Listo: ahora es de toda la empresa.", "Done: it now belongs to the whole company.")); if (pzSel && !D.posts.some((x) => x.id === pzSel)) pzSel = null; pintar(); }
  catch (x) { toast(CWError.texto(x)); s.value = p?.marca || ""; }
});
// (Fase 5, 4-dic) Quien administra propone; el dueño aprueba. El servidor decide; aquí solo se dice con la palabra justa.
const vAp = (es, en) => Equipo.verbo(D.yo, es, en);
const esH = (p) => p.clase === "historia";
// El texto de una pieza se puede corregir mientras no se esté publicando (si estaba aprobada, vuelve a «por revisar»).
const EDITABLE = (p) => ["por_revisar", "ajuste", "aprobado", "programado"].includes(p.estado) && !p.prueba;
const marcarConfirmar = (tx) => esc(tx || "").replace(/\[confirmar[^\]]*\]/gi, (m) => `<mark class="conf">${m}</mark>`);
const PEND = (p) => ["por_revisar", "ajuste"].includes(p.estado) && !p.prueba;
const OKP = (p) => ["aprobado", "programado", "publicando", "publicado"].includes(p.estado);
function semanaActual() {   // la tanda más reciente que todavía se puede revisar (o la última que hubo)
  const de = (D.posts || []).filter((p) => p.origen === "tanda" && p.lote);
  const viva = de.filter((p) => ["por_revisar", "ajuste", "aprobado", "programado", "en_reserva"].includes(p.estado)).map((p) => String(p.lote)).sort().pop();
  const lote = viva || de.map((p) => String(p.lote)).sort().pop() || null;
  const suyas = de.filter((p) => String(p.lote) === lote && p.estado !== "en_reserva");
  return { lote, posts: suyas.filter((p) => !esH(p) && p.programar_en).sort((a, b) => a.programar_en.localeCompare(b.programar_en)), hist: suyas.filter((p) => esH(p) && p.programar_en).sort((a, b) => a.programar_en.localeCompare(b.programar_en)),
    reservas: (D.posts || []).filter((p) => p.estado === "en_reserva"),
    // 2-dic-2026: lo que la cuenta crea («Crear un post») o recrea desde el Mercado no es de la tanda: se aprueba aquí también.
    manuales: (D.posts || []).filter((p) => p.origen === "manual" && !esH(p) && ["por_revisar", "ajuste", "aprobado", "programado"].includes(p.estado)).sort((a, b) => String(a.programar_en || "").localeCompare(String(b.programar_en || ""))),
    publicadas: (D.posts || []).filter((p) => p.estado === "publicado" && !esH(p) && String(p.lote) !== lote).sort((a, b) => String(b.publicado_en || b.programar_en).localeCompare(String(a.publicado_en || a.programar_en))).slice(0, 9) };
}
const clase = (p) => (OKP(p) ? "ok" : p.estado === "ajuste" ? "aj" : p.estado === "en_reserva" ? "res" : "");

// ============================== Marco ==============================
// (4-dic · Fase 4) Íconos propios (SVG) en la navegación: se ven igual en Windows. Los emojis quedan en el contenido.
// (N14 · 8-dic) El menú: lo de todas las semanas a la vista (máximo 6) y lo que se configura una vez dentro de «Más» (cuarto dato en true).
// «Trae tu flujo» ya no es una entrada: se llega con el botón «Traer mi rutina actual» de «Tu semana» (la dirección #/flujo sigue).
const NAV = () => [["inicio", Piezas.ico("casa"), t("Inicio", "Home")], ["aprobar", Piezas.ico("check"), t("Aprobar", "Approve")], ...(puede() && typeof Crear !== "undefined" ? [["crear", Piezas.ico("mas"), t("Crear un post", "Create a post")]] : []), ...(D.merc?.activo ? [["mercado", Piezas.ico("lupa"), t("Mercado", "Market")]] : []), ...(typeof Ads !== "undefined" ? [["ads", Piezas.ico("megafono"), "Ads"]] : []), ...(D.comp?.activo ? [["competencia", Piezas.ico("ojo"), t("Competencia", "Competition")]] : []), ...(typeof Produccion !== "undefined" ? [["produccion", Piezas.ico("play"), t("Producción", "Production")]] : []),
  ["semana", Piezas.ico("calendario"), t("Tu semana", "Your week"), true], ["marca", Piezas.ico("paleta"), t("Tu marca", "Your brand"), true], ["canales", Piezas.ico("enchufe"), t("Canales", "Channels"), true], ["estado", Piezas.ico("senal"), t("Estado", "Status"), true]];
const NAV_MAS = { flujo: "semana" };   // pantallas sin entrada propia: en el menú se marca la que las contiene
// (Fase 9 · 5-dic) El ícono de cada canal, propio y en SVG: antes eran emojis, que se ven distinto en cada sistema.
const canalIco = (c) => Piezas.ico({ whatsapp: "chat", instagram: "instagram", facebook: "facebook", tiktok: "musica", web: "globo", drive: "carpeta" }[c] || "enchufe");
// ============================== Créditos a la vista (2-dic-2026) ==============================
// Como en ElevenLabs: siempre se ve cuánto queda del mes, cada acción que gasta dice su costo antes, y si no alcanza el botón
// se cambia por «Mejorar plan». Los números son los mismos de «Plan y consumo» (cli_creditos_mes).
const CRED = () => D.inicio?.consumo || null;
const nCred = (n) => Math.round(Number(n) || 0).toLocaleString(EN() ? "en-US" : "es-EC");
const credNivel = (c) => (!c || c.total == null ? "sin" : c.nivel === "agotado" ? "agotado" : c.nivel === "cerca" ? "cerca" : "ok");
const PLAN_URL = "../cuenta/#plan";
// (8-dic · N15) ¿Ya tiene el plan más alto? Lo dice el servidor (plan_tope); si todavía no lo manda: Empresas o créditos sin tope.
const planTope = () => D.inicio?.plan_tope === true || D.inicio?.plan?.plan === "empresas" || D.inicio?.consumo?.nivel === "sin_tope";
// Mejora 9 (4-dic · Fase 2): «A este ritmo te alcanza hasta el…». Ritmo = la proyección del mes (cli_creditos_mes) por día.
function alcanzaHasta(c) {
  if (!c || c.total == null || !c.reinicia || !(Number(c.proyeccion) > 0)) return null;
  const fin = new Date(c.reinicia + "T12:00:00Z"), ini = new Date(Date.UTC(fin.getUTCFullYear(), fin.getUTCMonth() - 1, 1, 12));
  const porDia = Number(c.proyeccion) / Math.max(28, Math.round((fin - ini) / 864e5)), quedan = Number(c.restantes ?? Number(c.total) - Number(c.usados));
  if (!(quedan > 0)) return null;
  const f = new Date(Date.now() + (quedan / porDia) * 864e5);
  return f >= fin ? { todo: true } : { fecha: f };
}
function ritmoTx(c) {
  const a = alcanzaHasta(c); if (!a) return "";
  if (a.todo) return t("A este ritmo te alcanzan para todo el mes.", "At this pace they last the whole month.");
  const f = a.fecha.toLocaleDateString(EN() ? "en-US" : "es-EC", { day: "numeric", month: "long", timeZone: "America/Guayaquil" });
  return t(`A este ritmo te alcanzan hasta el ${f}.`, `At this pace they last until ${f}.`);
}
function credLado() {
  const c = CRED(); if (!c) return "";
  const n = credNivel(c), fecha = c.reinicia ? new Date(c.reinicia + "T12:00:00Z").toLocaleDateString(EN() ? "en-US" : "es-EC", { day: "numeric", month: "long", timeZone: "UTC" }) : "";
  const cuerpo = n === "sin" ? `<div class="credito-n"><b>${nCred(c.usados)}</b><small>${t("usados este mes · plan sin tope", "used this month · no cap")}</small></div>`
    : `<div class="credito-n"><b>${nCred(c.restantes)}</b><small>${t(`de ${nCred(c.total)} te quedan`, `of ${nCred(c.total)} left`)}</small></div><div class="credito-barra" role="progressbar" aria-valuenow="${Math.round(Number(c.pct) || 0)}" aria-valuemin="0" aria-valuemax="100" aria-label="${t("Créditos usados", "Credits used")}"><i style="width:${Math.min(100, Number(c.pct) || 0)}%"></i></div>
      <small class="credito-t">${n === "agotado" ? t("Se acabaron los de este mes. ", "This month's are used up. ") : n === "cerca" ? t("Ya usaste más del 80 %. ", "You've used over 80%. ") : ""}${fecha ? t(`Se reinician el ${fecha}.`, `They reset on ${fecha}.`) : ""}</small>${n !== "agotado" && ritmoTx(c) ? `<small class="credito-r ${alcanzaHasta(c)?.fecha ? "corto" : ""}" data-ritmo>${esc(ritmoTx(c))}</small>` : ""}`;
  const corto = n !== "sin" && !!alcanzaHasta(c)?.fecha;
  // (8-dic · N15) Con el plan más alto (Empresas, o créditos sin tope) no hay a qué mejorar: el botón lleva a ver el plan.
  if (planTope()) return `<div class="credito ${n}"><span class="mono">${t("Créditos del mes", "Credits this month")}</span>${cuerpo}${usoMarcaTx()}<a class="btn chico" href="${PLAN_URL}">${t("Ver mi plan", "See my plan")}</a></div>`;
  return `<div class="credito ${n}"><span class="mono">${t("Créditos del mes", "Credits this month")}</span>${cuerpo}${usoMarcaTx()}<a class="btn chico ${n === "agotado" || n === "cerca" || corto ? "pri" : ""}" href="${PLAN_URL}">${Piezas.ico("subir")} ${t("Mejorar plan", "Upgrade plan")}</a></div>`;
}
// (Fase 6) Los créditos son de toda la empresa. Con una marca elegida se dice cuántas piezas lleva esa marca este mes.
function usoMarcaTx() {
  if (!hayMarcas() || !Marcas.valor()) return "";
  const u = (D.usoMarca || []).find((x) => x.marca === Marcas.valor()), n = u?.piezas || 0;
  return `<small class="credito-t" id="credMarca">${esc(t(`${Marcas.valor()}: ${n} ${n === 1 ? "pieza" : "piezas"} este mes. Los créditos son de toda la empresa.`, `${Marcas.valor()}: ${n} ${n === 1 ? "piece" : "pieces"} this month. Credits belong to the whole company.`))}</small>`;
}
function pintarCredChip() {
  const a = $("#credChip"), c = CRED(); if (!a) return;
  if (!c) { a.hidden = true; return; }
  const n = credNivel(c); a.hidden = false; a.className = `cred-chip ${n}`; a.href = PLAN_URL;
  a.innerHTML = n === "sin" ? `${Piezas.ico("rayo")}<b>${nCred(c.usados)}</b><span class="tx"> ${t("usados", "used")}</span>` : `${Piezas.ico("rayo")}<b>${nCred(c.restantes)}</b><span class="tx"> ${t("créditos", "credits")}</span>`;
  a.title = n === "sin" || planTope() ? t("Créditos usados este mes. Toca para ver tu plan.", "Credits used this month. Tap to see your plan.") : t(`Te quedan ${nCred(c.restantes)} de ${nCred(c.total)} créditos este mes. ${ritmoTx(c)} Toca para mejorar tu plan.`, `${nCred(c.restantes)} of ${nCred(c.total)} credits left this month. ${ritmoTx(c)} Tap to upgrade.`);
}
// Lo llaman Mercado y «Crear un post» al recibir los números del servidor, y después de gastar.
window.ponerCreditos = (c) => { if (!c || !D.inicio) return; D.inicio.consumo = { ...(D.inicio.consumo || {}), ...c }; const l = $("#credLado"); if (l) l.innerHTML = credLado(); pintarCredChip(); };
window.refrescarCreditos = async () => { try { const r = await api("consumo"); if (r?.consumo) window.ponerCreditos(r.consumo); } catch (x) { /* el medidor se pone al día en la próxima carga */ } };
// ¿Alcanza para algo que cuesta `costo` créditos? Sin tope, siempre alcanza.
window.alcanza = (costo) => { const c = CRED(); if (!c || c.total == null) return { ok: true, restantes: null, total: null }; const r = Number(c.restantes) || 0; return { ok: r >= costo, restantes: r, total: Number(c.total) || 0 }; };
// Un aviso con botones (para el costo, el permiso o «Mejorar plan»). Devuelve el valor del botón elegido, o null.
window.preguntar = ({ titulo, cuerpo, botones }) => new Promise((ok) => {
  let d = $("#stDialogo");
  if (!d) { d = document.createElement("dialog"); d.id = "stDialogo"; d.className = "st-dialogo"; document.body.appendChild(d); }
  d.innerHTML = `<form method="dialog"><h3>${esc(titulo)}</h3><div class="st-d-c">${cuerpo}</div><div class="st-d-b">${botones.map((b) => b.href ? `<a class="btn chico ${b.pri ? "pri" : ""}" href="${esc(b.href)}">${esc(b.texto)}</a>` : `<button class="btn chico ${b.pri ? "pri" : ""}" value="${esc(b.valor)}">${esc(b.texto)}</button>`).join("")}</div></form>`;
  const fin = () => { d.removeEventListener("close", fin); ok(d.returnValue && d.returnValue !== "cancelar" ? d.returnValue : null); };
  d.returnValue = ""; d.addEventListener("close", fin); d.addEventListener("click", (e) => { if (e.target === d) d.close("cancelar"); }, { once: true }); d.showModal();
});

function marco(v, cu) {
  const n = (D.posts || []).filter(PEND).length, c = D.inicio?.cuenta || {};
  // (9-dic · N17) Una cuenta de demostración con logo (Álvarez Barba) muestra su logo en la columna, no la inicial. El logo es la
  // máscara de la marca (la misma del panel de escucha), pintada con el negro de la página. Las demás cuentas, como antes.
  const logo = c.modo_demo && /^(data:image\/|https:\/\/)/.test(String(c.marca?.logo || "")) ? c.marca.logo : null;
  const cab = logo ? `<div class="marca con-logo"><span class="logo-m" role="img" aria-label="${esc(c.nombre || "Logo")}" style="--logo:url(&quot;${esc(logo)}&quot;);aspect-ratio:${Number(c.marca.logo_ratio) > 0 ? Math.min(8, Number(c.marca.logo_ratio)) : 3.4}"></span><div class="mono" style="font-size:10px">${esc(planNombre())}</div></div>`
    : `<div class="marca"><i>${esc((c.nombre || "·").slice(0, 1).toUpperCase())}</i><div><b>${esc(c.nombre || "")}</b><div class="mono" style="font-size:10px">${esc(planNombre())}</div></div></div>`;
  return `<div class="app"><aside class="lado">${cab}${window.TemaMarca ? TemaMarca.ladoHtml() : ""}
    ${(() => { const N = NAV(), va = NAV_MAS[v] || v, a = (x) => `<a href="#/${x[0]}" class="${va === x[0] ? "on" : ""}" ${va === x[0] ? 'aria-current="page"' : ""}><span>${x[1]}</span>${x[2]}${x[0] === "aprobar" && n ? `<span class="cnt">${n}</span>` : ""}</a>`, mas = N.filter((x) => x[3]), abierto = MAS_ABIERTO || mas.some((x) => x[0] === va);
      return N.filter((x) => !x[3]).map(a).join("") + `<details class="lado-mas" id="ladoMas" ${abierto ? "open" : ""}><summary><span>${Piezas.ico("mas3")}</span>${t("Más", "More")}</summary>${mas.map(a).join("")}</details>`; })()}
    <div class="abajo"><div id="credLado">${credLado()}</div><span class="pill ok">${Piezas.ico("check")} ${t("Nada sale sin tu aprobación", "Nothing goes out unapproved")}</span><span class="pill">${Piezas.ico("candado")} ${t("Claves cifradas", "Encrypted keys")}</span></div></aside>
    <main class="cont" id="cont">${cu}</main>
    ${movilNav(v, n)}</div>`;
}
// (Fase 9 · 5-dic) En el celular la barra de abajo llega a todo: las tres secciones de todos los días a un toque, la ayuda
// (antes un botón flotante que tapaba el texto) y «Más», que abre las demás secciones, Mi cuenta y el idioma. Antes solo se
// veían 5 de las 9 secciones y a las otras no se llegaba desde el celular.
const NAV_CORTA = { crear: () => t("Crear", "Create") };
let MAS_ABIERTO = false;   // «Más» del menú de la computadora: se queda como la persona lo dejó mientras navega
document.addEventListener("toggle", (e) => { if (e.target.id === "ladoMas") MAS_ABIERTO = e.target.open; }, true);
function movilNav(v, n) {
  const N = NAV(), pri = N.slice(0, 3), resto = N.slice(3); v = NAV_MAS[v] || v; const enMas = resto.some((x) => x[0] === v);
  return `<nav class="movil-nav" aria-label="${t("Secciones", "Sections")}">${pri.map((x) => `<a href="#/${x[0]}" class="${v === x[0] ? "on" : ""}" ${v === x[0] ? 'aria-current="page"' : ""}><em>${x[1]}${x[0] === "aprobar" && n ? `<i class="cnt">${n}</i>` : ""}</em>${NAV_CORTA[x[0]] ? NAV_CORTA[x[0]]() : x[2]}</a>`).join("")}
    <button type="button" id="navMas" class="${enMas ? "on" : ""}" aria-haspopup="dialog"><em>${Piezas.ico("mas3")}</em>${enMas ? esc(resto.find((x) => x[0] === v)[2]) : t("Más", "More")}</button>${window.TemaMarca ? TemaMarca.navHtml("#/marca") : ""}</nav>`;
}
function abrirMas() {
  let d = $("#navHoja");
  if (!d) { d = document.createElement("dialog"); d.id = "navHoja"; d.className = "nav-hoja"; document.body.appendChild(d);
    d.addEventListener("click", (e) => { if (e.target === d || e.target.closest("a, [data-cerrar]")) d.close(); }); }
  // (C3 · 10-dic, pedido de Matías 00:09) Lo nuevo (Mercado, Competencia) tiene que estar siempre en «Más secciones»: si la hoja se abre
  // antes de saber si la cuenta lo tiene, se vuelve a llenar en cuanto se sabe.
  const llenar = () => { const v = NAV_MAS[PANTALLA] || PANTALLA, resto = NAV().slice(3);
  d.setAttribute("aria-label", t("Más secciones", "More sections"));
  d.innerHTML = `<div class="nav-hoja-cab"><b>${t("Más secciones", "More sections")}</b><button type="button" class="pz-cerrar" data-cerrar aria-label="${t("Cerrar", "Close")}">✕</button></div>
    <div class="nav-hoja-l">${resto.map((x) => `<a href="#/${x[0]}" class="${v === x[0] ? "on" : ""}" ${v === x[0] ? 'aria-current="page"' : ""}><span>${x[1]}</span>${x[2]}</a>`).join("")}</div>
    <div class="nav-hoja-pie"><a class="btn chico" href="../cuenta/">${t("Ir a Mi cuenta", "Go to My account")}</a><button class="btn chico fantasma" type="button" id="navIdioma" lang="${EN() ? "es" : "en"}">${EN() ? "Ver en español" : "View in English"}</button></div>`;
  $("#navIdioma").onclick = () => { d.close(); CWIdioma.poner(EN() ? "es" : "en"); }; };
  llenar();
  for (const [x, pr] of [[D.merc, D.mercP], [D.comp, D.compP]]) if (x === null && pr) pr.then(() => { if (d.open) llenar(); }, () => {});
  d.showModal();
}
document.addEventListener("click", (e) => {
  if (e.target.closest("#navMas")) return abrirMas();
  if (e.target.closest("#navAyuda")) { if (window.agenteDW) window.agenteDW.abrir(); return; }
});
// Volver a pintar la misma pantalla sin parpadeo (2-dic-2026). Cuando algo llega por detrás (lo aprendido, Mercado que se
// actualiza cada 5 s mientras recrea, los créditos), la página se arma de nuevo; antes se veía como si se recargara: las
// imágenes se volvían a cargar y las tarjetas repetían la animación de entrada. Ahora las imágenes y videos ya cargados se
// conservan (misma ruta aunque cambie la firma temporal) y la animación solo corre al llegar a una pantalla.
const claveMedio = (s) => (/\/object\/sign\//.test(s || "") ? String(s).split("?")[0] : String(s || ""));
function ponerHtml(el, html, misma) {
  if (!misma) { el.innerHTML = html; return; }
  const viejos = new Map(), listo = (x) => (x.tagName === "IMG" ? x.complete && x.naturalWidth > 0 : x.readyState >= 1);
  el.querySelectorAll("img[src], video[src]").forEach((x) => { const k = x.tagName + claveMedio(x.getAttribute("src")); if (listo(x) && !viejos.has(k)) viejos.set(k, x); });
  el.innerHTML = html;
  el.querySelectorAll(".entra").forEach((n) => n.classList.remove("entra"));
  if (viejos.size) el.querySelectorAll("img[src], video[src]").forEach((n) => {
    const k = n.tagName + claveMedio(n.getAttribute("src")), v = viejos.get(k); if (!v) return; viejos.delete(k);
    for (const a of [...v.attributes]) if (a.name !== "src" && !n.hasAttribute(a.name)) v.removeAttribute(a.name);
    for (const a of [...n.attributes]) if (a.name !== "src") v.setAttribute(a.name, a.value);
    n.replaceWith(v);
  });
}
window.ponerHtml = ponerHtml;
const enPrueba = () => !!(D.inicio?.plan?.gratis && D.inicio?.plan?.prueba_hasta && !D.inicio?.plan?.prueba_vencida);
const planNombre = () => (enPrueba() ? t("Prueba gratuita", "Free trial") : D.inicio?.plan?.nombre || D.inicio?.plan_etiqueta || "");
// Un plan sin contenido semanal (la prueba gratuita): en vez de ofrecer ritmos de «0 publicaciones», se explica qué incluye.
const sinSemana = () => { const mx = D.semana?.max || {}; return !!D.semana && !(mx.posts_semana > 0) && !(mx.historias_dia > 0) && !(mx.reels_semana > 0); };
const avisoSinSemana = () => `<div class="aviso" role="note"><b>${enPrueba() ? t("Tu prueba incluye una muestra de 3 publicaciones.", "Your trial includes a sample of 3 posts.") : t("Tu plan no incluye contenido semanal.", "Your plan does not include weekly content.")}</b> ${t("Con un plan eliges cuántas publicaciones e historias quieres cada semana.", "With a plan you choose how many posts and stories you want each week.")} <a href="../cuenta/#plan">${t("Ver planes", "See plans")}</a></div>`;
const cargandoV = (v) => marco(v, `<div class="vacio"><span class="cargando"></span>${t("Cargando…", "Loading…")}</div>`);
// (Fase 9) Una pantalla que no cargó nunca muestra el error técnico: dice qué pasó en simple y ofrece «Reintentar».
const fallo = (v, x) => marco(v, `<div class="vacio no-cargo" role="alert"><b>${t("No pudimos cargar esta pantalla", "We could not load this screen")}</b><br>${esc(CWError.texto(x, t("Algo no cargó bien. Tus datos están a salvo.", "Something did not load properly. Your data is safe.")))}<br><button class="btn pri" type="button" id="reintentar" style="margin-top:14px">${t("Reintentar", "Try again")}</button></div>`);

// ============================== Arranque ==============================
const PASOS = () => [t("Tu web", "Your website"), t("Tu objetivo", "Your goal"), t("Tu marca", "Your brand"), t("Tus primeras piezas", "Your first pieces"), t("Tu canal", "Your channel"), t("Tu semana", "Your week")];
let arrTmp = { logo: null, fotos: null, sem: "recomendada", reservas: false, sinWeb: false, espera: 0 };
function vArranque(n) {
  const A = D.arr, adn = A.adn; let cu = "", sig = t("Continuar", "Continue"), listo = true, saltar = "";
  if (n === 1) {
    listo = !!adn || (A.sin_web && A.tiene_base);
    cu = `<span class="mono">${t("Paso 1 de 6 · menos de un minuto", "Step 1 of 6 · under a minute")}</span><h1>${t("Pega tu web", "Paste your website")}</h1>
      <p class="lede">${t("La leemos y armamos tu marca: logo, colores, tono y productos. No tienes que llenar formularios.", "We read it and build your brand: logo, colours, tone and products. No forms to fill in.")}</p>
      <form id="fWeb" style="display:flex;gap:10px;flex-wrap:wrap"><label for="aWeb" hidden>${t("Tu web", "Your website")}</label><input class="campo" id="aWeb" style="flex:1 1 260px" placeholder="tunegocio.com" value="${esc(adn?.url || "")}" inputmode="url" autocomplete="url" autocapitalize="none" ${puede() ? "" : "disabled"}><button class="btn pri" id="aLeer" type="submit" ${puede() ? "" : "disabled"}>${t("Leer mi web", "Read my website")}</button></form>
      <button class="btn fantasma chico" id="aSin" type="button" style="margin-top:10px">${t("No tengo web", "I don't have a website")}</button>
      <div id="aRes" aria-live="polite">${adn ? tarjetaAdn(adn) : ""}</div>
      <form id="fSin" class="tarjeta" style="margin-top:14px;display:grid;gap:10px" ${arrTmp.sinWeb || (A.sin_web && !adn) ? "" : "hidden"}><b>${t("Cuéntanos lo básico", "Tell us the basics")}</b>
        <label class="grupo">${t("¿Qué vendes o qué haces?", "What do you sell or do?")}<textarea class="campo" id="sQue" rows="2" required minlength="10">${esc(A.negocio?.que_vende || "")}</textarea></label>
        <label class="grupo">${t("¿Dónde y en qué horario atiendes?", "Where and when are you open?")}<input class="campo" id="sDonde" value="${esc(A.negocio?.donde || "")}"></label>
        <label class="grupo">${t("¿Cómo le hablas a tus clientes?", "How do you talk to customers?")}<input class="campo" id="sTono" placeholder="${t("Ej.: de tú, cercano, con humor", "E.g.: informal, warm, playful")}" value="${esc(A.negocio?.tono || "")}"></label>
        <button class="btn pri" type="submit">${t("Guardar", "Save")}</button></form>
      <div class="tarjeta" style="margin-top:22px;display:flex;gap:14px;align-items:center;flex-wrap:wrap"><span class="ic-suelto" aria-hidden="true">${Piezas.ico("robot")}</span><div style="flex:1 1 240px"><b>${t("¿Usas Claude o ChatGPT?", "Do you use Claude or ChatGPT?")}</b><div class="ayuda">${t("Conéctalo y que tu IA haga el arranque contigo: te guía y tú solo confirmas.", "Connect it and let your AI do the onboarding with you: it guides, you just confirm.")}</div></div><a class="btn chico" href="#/arranque/ia">${t("Conectar mi IA", "Connect my AI")}</a></div>`;
  } else if (n === 2) {
    listo = !!A.objetivo;
    const o = [["contenido", Piezas.ico("calendario"), t("Publicar con constancia", "Post consistently"), t("Tu semana de contenido, lista para aprobar.", "Your week of content, ready to approve.")], ["responder", Piezas.ico("chat"), t("Responder a mis clientes", "Answer my customers"), t("Un asistente en WhatsApp e Instagram.", "An assistant on WhatsApp and Instagram.")], ["escuchar", Piezas.ico("pulso"), t("Saber qué piden y de qué se quejan", "Know what people ask and complain about"), t("Casos y reportes semanales.", "Cases and weekly reports.")], ["todo", Piezas.ico("chispa"), t("Todo junto", "All of it"), t("Empezamos por lo más rápido de ver.", "We start with what is quickest to see.")]];
    cu = `<span class="mono">${t("Paso 2 de 6", "Step 2 of 6")}</span><h1>${t("¿Qué quieres primero?", "What do you want first?")}</h1><p class="lede">${t("Según lo que elijas ordenamos tu lista de arranque. Lo demás queda para después.", "We order your setup checklist by what you choose. The rest can wait.")}</p>
      <div class="opc">${o.map((x) => `<button type="button" data-obj="${x[0]}" class="${A.objetivo === x[0] ? "on" : ""}" aria-pressed="${A.objetivo === x[0]}"><em aria-hidden="true">${x[1]}</em><b>${x[2]}</b><span>${x[3]}</span></button>`).join("")}</div>`;
  } else if (n === 3) {
    const cols = [A.marca.colores?.principal || adn?.colores?.[0] || "#0A0908", A.marca.colores?.acento || adn?.colores?.[1] || adn?.colores?.[0] || "#F5A300"];
    if (arrTmp.fotos === null) arrTmp.fotos = (adn?.fotos || []).slice(0, 6);
    if (arrTmp.logo === null) arrTmp.logo = A.marca.logo ? "" : (adn?.logos || []).find((l) => l.tipo === "logo")?.url || "";
    cu = `<span class="mono">${t("Paso 3 de 6", "Step 3 of 6")}</span><h1>${t("¿Esta es tu marca?", "Is this your brand?")}</h1><p class="lede">${t("Esto encontramos. Corrige lo que no esté bien: después lo afinas en «Tu marca».", "This is what we found. Fix anything that is off: you can fine-tune it later in “Your brand”.")}</p>
      <div class="adn"><div class="tarjeta"><span class="mono">${t("Nombre", "Name")}</span><input class="campo" id="mNombre" value="${esc(A.marca.nombre)}" style="margin:10px 0" aria-label="${t("Nombre de tu marca", "Your brand name")}">
          <span class="mono">Logo</span><div class="logos-op" style="margin-top:8px">${A.marca.logo ? `<button type="button" data-logo="" class="${arrTmp.logo === "" ? "on" : ""}"><img src="${esc(A.marca.logo)}" alt="${t("Tu logo actual", "Your current logo")}" decoding="async"></button>` : ""}${(adn?.logos || []).map((l) => `<button type="button" data-logo="${esc(l.url)}" class="${arrTmp.logo === l.url ? "on" : ""}"><img src="${esc(l.url)}" alt="logo" referrerpolicy="no-referrer" loading="lazy" decoding="async"></button>`).join("")}<button type="button" id="mSubir" style="background:#fff">＋ ${t("Subir", "Upload")}</button></div><input type="file" id="mArch" accept="image/png,image/svg+xml,image/webp,image/jpeg" hidden><p class="ayuda" id="mLogoNota" style="margin:8px 0 0">${t("PNG, SVG o WebP. Con fondo transparente se ve mejor.", "PNG, SVG or WebP. A transparent background looks best.")}</p></div>
        <div class="tarjeta"><span class="mono">${t("Colores", "Colours")}</span><div class="col" style="margin-top:12px"><label><input type="color" id="mC1" value="${esc(cols[0])}"><span>${t("Principal", "Main")}</span><code id="mH1">${esc(cols[0].toUpperCase())}</code></label><label><input type="color" id="mC2" value="${esc(cols[1])}"><span>${t("Acento", "Accent")}</span><code id="mH2">${esc(cols[1].toUpperCase())}</code></label></div>
          ${adn?.colores?.length ? `<p class="ayuda" style="margin:12px 0 6px">${t("Encontrados en tu web (toca uno para usarlo como principal):", "Found on your site (tap one to use it as main):")}</p><div class="col">${adn.colores.map((c) => `<button type="button" data-color="${esc(c)}" title="${esc(c)}" style="width:34px;height:34px;border-radius:10px;border:1.5px solid var(--linea);background:${esc(c)};cursor:pointer" aria-label="${esc(c)}"></button>`).join("")}</div>` : ""}</div>
        ${adn?.fotos?.length ? `<div class="tarjeta" style="grid-column:1/-1"><span class="mono">${t("Fotos de tu web: elige las que podemos usar", "Photos from your site: choose the ones we may use")}</span><div class="fotos-op" style="margin-top:10px">${adn.fotos.map((u, i) => `<label><input type="checkbox" data-foto="${esc(u)}" ${arrTmp.fotos.includes(u) ? "checked" : ""} aria-label="${t("Foto", "Photo")} ${i + 1}"><img src="${esc(u)}" alt="" loading="lazy" referrerpolicy="no-referrer" decoding="async"></label>`).join("")}</div></div>` : ""}
        ${adn && !adn.aplicada ? `<details class="tarjeta" style="grid-column:1/-1"><summary><b>${t("Lo que va a saber tu asistente (puedes corregirlo)", "What your assistant will know (you can edit it)")}</b></summary><textarea class="campo" id="mBase" rows="10" style="margin-top:10px">${esc(adn.base)}</textarea></details>` : ""}</div><div id="mMsg"></div>`;
    sig = t("Así es: ver mis piezas", "That's it: show my pieces");
  } else if (n === 4) {
    const ms = A.muestras || [], conv = A.conversacion || [{ de: "cliente", texto: t("Hola, ¿hasta qué hora atienden hoy?", "Hi, what time are you open until today?") }, { de: "asistente", texto: t("¡Hola! Te respondo con el horario que está en la información del negocio.", "Hi! I answer with the opening hours in the business information.") }, { de: "cliente", texto: t("¿Y tienen envío hoy?", "Do you deliver today?") }, { de: "asistente", texto: t("Ese dato no lo tengo confirmado. Se lo paso a una persona del equipo para que te responda.", "I don't have that confirmed. I'm passing it to someone on the team to answer you.") }];
    cu = `<span class="mono">${t("Paso 4 de 6 · todavía no te pedimos ninguna clave", "Step 4 of 6 · we have not asked for any key yet")}</span><h1>${t("Así se va a ver", "This is how it will look")}</h1><p class="lede">${t("Piezas de muestra con tu marca y una conversación de ejemplo de tu asistente. Si te gusta, conectamos tu canal.", "Sample pieces in your brand and a sample conversation from your assistant. If you like it, we connect your channel.")}</p>
      <div id="aMuestras" aria-live="polite">${ms.length ? `<div class="muestras">${ms.slice(0, 3).map((m, i) => `<img class="entra" style="animation-delay:${i * 0.12}s" src="${esc(m.imagen || "")}" alt="${esc(m.titulo)}" loading="lazy" decoding="async">`).join("")}</div>` : `<div class="vacio"><span class="cargando"></span><b>${t("Estamos dibujando tus piezas…", "We are drawing your pieces…")}</b><br>${t("Tarda alrededor de un minuto. Puedes seguir y volver a mirarlas después.", "It takes about a minute. You can continue and come back to them later.")}</div>`}</div>
      <div class="chat" style="margin-top:16px"><span class="mono">${t("Tu asistente, en WhatsApp (ejemplo)", "Your assistant, on WhatsApp (sample)")}</span>${conv.map((c) => `<p class="${c.de === "cliente" ? "u" : "a"}">${esc(c.texto)}</p>`).join("")}</div>
      <p class="ayuda" style="margin-top:10px">${t("Son muestras: no se publican. Lo que no está en tu información, el asistente no lo inventa.", "These are samples: they are not published. What is not in your information, the assistant does not make up.")}</p>`;
  } else if (n === 5) {
    const ok = A.canal_conectado, cx = D.cx || [], ig = cx.find((c) => c.canal === "instagram"), wa = cx.find((c) => c.canal === "whatsapp");
    // (8-dic · N15) En una cuenta de demostración el canal dice qué se usa en la demo, sin «Conectar».
    const fila = (c, nom, d, i) => c?.estado === "demo" ? `<li class="ok"><span class="n">✓</span><div><b>${nom}</b><div class="ayuda">${esc(c.detalle || "")}</div></div><span class="pill demo" style="margin-left:auto">${t("Demostración", "Demo")}</span></li>`
      : `<li class="${c?.estado === "conectado" ? "ok" : i === 1 ? "act" : ""}"><span class="n">${c?.estado === "conectado" ? "✓" : i}</span><div><b>${nom}</b><div class="ayuda">${esc(c?.estado === "conectado" ? (c.detalle || t("Conectado", "Connected")) : d)}</div></div>${c?.estado === "conectado" ? `<span class="pill ok" style="margin-left:auto">${t("Conectado", "Connected")}</span>` : `<a class="btn ${i === 1 ? "pri" : ""} chico" href="../cuenta/?volver=panel#conexiones" data-conectar="${c?.canal || ""}">${t("Conectar", "Connect")}</a>`}</li>`;
    const orden = A.objetivo === "responder" || A.objetivo === "escuchar" ? [[wa, "WhatsApp", t("Tu asistente responde en tu número. Sigues usando tu app.", "Your assistant answers on your number. You keep using your app.")], [ig, "Instagram", t("Para publicar y responder comentarios.", "To publish and reply to comments.")]] : [[ig, "Instagram", t("Para publicar y responder comentarios.", "To publish and reply to comments.")], [wa, "WhatsApp", t("Tu asistente responde en tu número. Sigues usando tu app.", "Your assistant answers on your number. You keep using your app.")]];
    cu = `<span class="mono">${t("Paso 5 de 6", "Step 5 of 6")}</span><h1>${t("Conecta tu canal principal", "Connect your main channel")}</h1><p class="lede">${t("Empieza por uno. Te llevamos a la pantalla exacta de Meta y pegas tu clave en una ventana protegida. Nunca en un chat.", "Start with one. We take you to the exact Meta screen and you paste your key in a protected window. Never in a chat.")}</p>
      <ul class="lista-ch">${orden.map((x, i) => fila(x[0], x[1], x[2], i + 1)).join("")}</ul>
      <p class="ayuda" style="margin-top:12px">${ok ? t("¡Listo! Ya tienes un canal conectado.", "Done! You have a channel connected.") : t("¿Prefieres hacerlo después? Puedes seguir: tus piezas quedan listas y se publican cuando conectes.", "Prefer to do it later? You can continue: your pieces stay ready and are published once you connect.")}</p>`;
    if (!ok) sig = t("Lo hago después", "I'll do it later");
  } else {
    const mx = D.semana?.max || {}, o = [["recomendada", t("Recomendada", "Recommended"), t(`${Math.min(7, mx.posts_semana ?? 7)} publicaciones y ${Math.min(1, mx.historias_dia ?? 1)} historia al día.`, `${Math.min(7, mx.posts_semana ?? 7)} posts and ${Math.min(1, mx.historias_dia ?? 1)} story a day.`)], ["intensa", t("Lo máximo de mi plan", "My plan's maximum"), t(`${mx.posts_semana ?? "—"} publicaciones y hasta ${mx.historias_finde ?? mx.historias_dia ?? "—"} historias el fin de semana.`, `${mx.posts_semana ?? "—"} posts and up to ${mx.historias_finde ?? mx.historias_dia ?? "—"} stories at weekends.`)], ["mia", t("Traer mi rutina", "Bring my routine"), t("Pega cómo publicas hoy y la armamos igual.", "Paste how you publish today and we set it up the same.")]];
    if (sinSemana()) cu = `<span class="mono">${t("Paso 6 de 6", "Step 6 of 6")}</span><h1>${t("Tu semana y cómo apruebas", "Your week and how you approve")}</h1><p class="lede">${t("Cada pieza espera tu aprobación: nada se publica sin que la apruebes.", "Every piece waits for your approval: nothing is published until you approve it.")}</p>${avisoSinSemana()}`;
    else cu = `<span class="mono">${t("Paso 6 de 6", "Step 6 of 6")}</span><h1>${t("Tu semana y cómo apruebas", "Your week and how you approve")}</h1><p class="lede">${t("Elige un ritmo. Cada semana armamos tus piezas; tienes hasta el domingo a las 22:00 para aprobar y te avisamos 3 horas antes.", "Pick a rhythm. Every week we prepare your pieces; you have until Sunday 10 pm to approve and we remind you 3 hours before.")}</p>
      <div class="opc">${o.map((x) => `<button type="button" data-sem="${x[0]}" class="${arrTmp.sem === x[0] ? "on" : ""}" aria-pressed="${arrTmp.sem === x[0]}"><b>${x[1]}</b><span>${x[2]}</span></button>`).join("")}</div>
      <div class="tarjeta" style="margin-top:14px"><label style="display:flex;gap:10px;align-items:flex-start;cursor:pointer"><input type="checkbox" id="aRes6" ${arrTmp.reservas ? "checked" : ""} style="margin-top:4px;width:20px;height:20px"> <span><b>${t("Usar reservas", "Use backups")}</b><br><span class="ayuda">${t("Si un domingo no alcanzas a aprobar, sale una publicación de reserva por día a las 19:00. Las reservas las eliges tú, una por una. Si no marcas esto, lo que no apruebes simplemente no se publica.", "If you miss a Sunday, one backup post goes out per day at 7 pm. You choose the backups, one by one. If you leave this off, what you do not approve is simply not published.")}</span></span></label></div><div id="mMsg"></div>`;
    sig = t("Entrar a Studio", "Go to Studio");
  }
  return `<div class="arr"><div class="arr-top"><span class="mono">${esc(PASOS()[n - 1])}</span><div class="prog" role="progressbar" aria-label="${t("Avance del arranque", "Setup progress")}" aria-valuenow="${n}" aria-valuemin="1" aria-valuemax="6"><i style="width:${(n / 6) * 100}%"></i></div><a class="btn chico fantasma" href="#/inicio">${t("Saltar", "Skip")}</a></div>
    <div class="arr-cu"><div class="arr-caja entra">${cu}</div></div>
    <div class="arr-pie">${n > 1 ? `<a class="btn fantasma" href="#/arranque/${n - 1}" aria-label="${t("Paso anterior", "Previous step")}">←</a>` : ""}<span class="ayuda">${t("Puedes preguntarle al asistente en cualquier paso", "You can ask the assistant at any step")}</span><span class="sp"></span>${saltar}<button class="btn pri" id="aSig" type="button" ${listo ? "" : "disabled"}>${esc(sig)} →</button></div></div>`;
}
const tarjetaAdn = (a) => `<div class="tarjeta entra" style="margin-top:14px;display:flex;gap:14px;align-items:center;flex-wrap:wrap">${a.logos?.[0] ? `<img src="${esc(a.logos[0].url)}" alt="" style="height:44px;max-width:120px;object-fit:contain" referrerpolicy="no-referrer" decoding="async">` : ""}<div style="flex:1 1 200px"><b>${t("Encontramos tu marca", "We found your brand")}${a.nombre ? `: ${esc(a.nombre)}` : ""}</b><div class="ayuda">${t(`Leímos ${a.paginas} página${a.paginas === 1 ? "" : "s"}: ${a.logos.length} logo${a.logos.length === 1 ? "" : "s"}, ${a.colores.length} colores y ${a.fotos.length} fotos.`, `We read ${a.paginas} page${a.paginas === 1 ? "" : "s"}: ${a.logos.length} logo${a.logos.length === 1 ? "" : "s"}, ${a.colores.length} colours and ${a.fotos.length} photos.`)}</div></div><div class="col">${a.colores.map((c) => `<i style="width:26px;height:26px;border-radius:8px;border:1px solid var(--linea);background:${esc(c)}"></i>`).join("")}</div></div>`;
// Enlace oficial de Claude que abre «Agregar conector personalizado» con el nombre y la dirección ya puestos. La persona
// revisa y confirma en Claude: el enlace no agrega nada solo. https://claude.com/docs/connectors/building/directory-vs-custom
const enlaceClaude = (mcp) => `https://claude.ai/customize/connectors?modal=add-custom-connector&connectorName=${encodeURIComponent("Digital Whisper")}&connectorUrl=${encodeURIComponent(mcp)}`;
function vArranqueIA() {
  const mcp = D.arr?.ia?.mcp || "";
  return `<div class="arr"><div class="arr-top"><span class="mono">${t("Con tu IA", "With your AI")}</span></div><div class="arr-cu"><div class="arr-caja entra">
    <span class="mono">${t("Camino alternativo", "Alternative path")}</span><h1>${t("Que tu IA haga el arranque contigo", "Let your AI do the onboarding with you")}</h1><p class="lede">${t("Conecta Claude o ChatGPT a tu cuenta. Tu IA lee tu web, te guía en Meta y te manda un enlace seguro cuando toca pegar la clave. Tú confirmas cada paso.", "Connect Claude or ChatGPT to your account. Your AI reads your site, guides you through Meta and sends a secure link when it is time to paste the key. You confirm each step.")}</p>
    <ol class="lista-ch"><li><span class="n">1</span><div style="flex:1;min-width:0"><b>${t("Agrega Digital Whisper a tu IA", "Add Digital Whisper to your AI")}</b><div class="ayuda">${t("En Claude: toca «Agregar a Claude». Se abre con todo lleno: confirma y toca «Conectar».", "In Claude: tap “Add to Claude”. It opens with everything filled in: confirm and tap “Connect”.")}</div>
        ${mcp ? `<a class="btn chico osc" href="${esc(enlaceClaude(mcp))}" target="_blank" rel="noopener" style="margin-top:10px">${t("Agregar a Claude", "Add to Claude")} ${Piezas.ico("abrir")}</a>` : ""}
        <div class="ayuda" style="margin-top:12px">${t("¿ChatGPT u otra IA? Copia esta dirección y agrégala como conector en sus ajustes (en ChatGPT, con el modo de desarrollador). Pegarla en un chat no conecta nada.", "ChatGPT or another AI? Copy this address and add it as a connector in its settings (in ChatGPT, with developer mode). Pasting it into a chat connects nothing.")}</div>
        <div class="ayuda" style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:6px"><code id="iaDir" style="overflow-wrap:anywhere">${esc(mcp)}</code><button class="btn chico fantasma" type="button" id="iaCopiar">${t("Copiar", "Copy")}</button></div></div></li>
      <li><span class="n">2</span><div><b>${t("Ingresa y elige qué puede hacer", "Sign in and choose what it can do")}</b><div class="ayuda">${t("Al tocar «Conectar» se abre tu cuenta: entras con tu correo y marcas los permisos uno por uno. Para el arranque: «Ver qué canales están conectados» y «Ayudar a conectar canales».", "When you tap “Connect”, your account opens: you sign in and tick permissions one by one. For onboarding: “See which channels are connected” and “Help connect channels”.")}</div></div></li>
      <li><span class="n">3</span><div><b>${t("Abre un chat nuevo y dile: «Ayúdame a conectar mis canales»", "Open a new chat and tell it: “Help me connect my channels”")}</b><div class="ayuda">${t("Nunca le des tus claves en el chat: te mandará un enlace seguro.", "Never give it your keys in chat: it will send you a secure link.")}</div></div></li></ol>
    <div style="display:flex;gap:10px;margin-top:18px;flex-wrap:wrap"><a class="btn pri" href="#/arranque/${D.arr?.paso || 1}">${t("Prefiero hacerlo yo", "I'd rather do it myself")}</a><a class="btn" href="#/inicio">${t("Ir a Studio", "Go to Studio")}</a></div></div></div></div>`;
}
async function esperarMuestras() {
  const mi = ++arrTmp.espera;
  for (let i = 0; i < 40; i++) {
    await new Promise((ok) => setTimeout(ok, i < 3 ? 2000 : 4000));
    if (mi !== arrTmp.espera || !/^#\/arranque\/4/.test(location.hash)) return;
    try { D.arr = await api(puede() ? "arranque_muestras" : "arranque"); } catch (x) { continue; }
    if ((D.arr.muestras || []).length >= 1 && !D.arr.muestras_preparando) { hito("piezas"); return pintar(); }
  }
}

// ============================== Inicio ==============================
// Lo que la cuenta aprendió de tus aprobaciones (2-dic-2026): se ve aquí y lo usan las ideas, Recrear y lo que se escribe.
function gustosHtml() {
  const g = D.gustos;
  if (g === "cargando") return "";
  // (8-dic · N15) En una cuenta de demostración, sin gustos aprendidos todavía, la tarjeta vacía no se muestra.
  if (!g || !((g.le_gusta || []).length || (g.evita || []).length)) return D.inicio?.cuenta?.modo_demo ? "" : `<div class="tarjeta" style="margin-top:6px"><h2 style="font-size:22px">${Piezas.ico("aprende")} ${t("Aprendiendo tus gustos", "Learning your taste")}</h2><p class="ayuda" style="margin:8px 0 0">${t("Con cada publicación que apruebas, descartas o pides cambiar, Studio aprende qué te gusta. Con unas cuantas decisiones más, aquí verás lo aprendido y las ideas te lo tendrán en cuenta.", "Every post you approve, discard or ask to change teaches Studio what you like. After a few more decisions you will see what it learned here, and the ideas will take it into account.")}</p></div>`;
  const li = (xs) => xs.map((x) => `<li>${esc(x)}</li>`).join("");
  return `<div class="tarjeta" style="margin-top:6px"><div style="display:flex;justify-content:space-between;gap:10px;align-items:baseline;flex-wrap:wrap"><h2 style="font-size:22px">${Piezas.ico("aprende")} ${t("Lo que aprendimos de tus aprobaciones", "What we learned from your approvals")}</h2><span class="ayuda">${t(`De ${g.basado_en} decisiones`, `From ${g.basado_en} decisions`)}</span></div>
    ${(g.le_gusta || []).length ? `<b style="display:block;margin-top:10px">${t("Te gusta", "You like")}</b><ul class="ayuda" style="margin:4px 0 0;padding-left:18px">${li(g.le_gusta)}</ul>` : ""}
    ${(g.evita || []).length ? `<b style="display:block;margin-top:10px">${t("Sueles cambiar, descartar o no aprobar", "You usually change, discard or skip")}</b><ul class="ayuda" style="margin:4px 0 0;padding-left:18px">${li(g.evita)}</ul>` : ""}
    <p class="ayuda" style="margin:10px 0 0">${t("Las ideas del día, «Recrear», tu tanda semanal y lo que escribimos para ti ya lo tienen en cuenta.", "Today's ideas, «Recreate», your weekly batch and what we write for you already take it into account.")}</p></div>`;
}
// Mejora 4 (4-dic · Fase 2): lo que funcionó en lo publicado (alcance, guardados, compartidos y comentarios contra tu
// mediana) y «Haz más de esto», que abre «Crear un post» con el pedido escrito. Llega con los gustos (mercado-cliente).
const nRes = (v) => (v == null ? "—" : Math.round(Number(v)).toLocaleString(EN() ? "en-US" : "es-EC"));
const vecesTx = (v) => `${String(Math.round(Number(v) * 10) / 10).replace(".", EN() ? "." : ",")}×`;
function resultadosHtml() {
  const r = D.gustos && D.gustos !== "cargando" ? D.gustos.resultados : null;
  if (!r || !Number(r.medidos)) return "";
  const buenos = (r.posts || []).filter((p) => p.veredicto === "funciono").slice(0, 2), mas = (r.haz_mas || []).slice(0, 2), menos = (r.evita || []).slice(0, 1);
  const que = (g) => (EN() ? (g.tipo === "formato" ? `${g.valor} format` : `Topic «${g.valor}»`) : g.tipo === "formato" ? `Formato ${g.valor}` : `Tema «${g.valor}»`);   // (N15) el tema es dato: no pasa al usted
  const sinBase = Number(r.medidos) < 3;
  return `<div class="tarjeta" id="resFunciono" style="margin-top:6px"><div style="display:flex;justify-content:space-between;gap:10px;align-items:baseline;flex-wrap:wrap"><h2 style="font-size:22px">${Piezas.ico("mercado")} ${t("Lo que funcionó", "What worked")}</h2><span class="ayuda">${t(`De ${r.medidos} publicaciones medidas`, `From ${r.medidos} measured posts`)}</span></div>
    ${sinBase ? `<p class="ayuda" style="margin:8px 0 0">${t("Con 3 publicaciones medidas ya te decimos qué funcionó mejor. Se miden solas a las 24 y 48 horas.", "With 3 measured posts we can tell you what worked best. They are measured automatically at 24 and 48 hours.")}</p>` : ""}
    ${buenos.map((p) => `<div class="res-post">${p.portada ? `<img src="${esc(p.portada)}" alt="" loading="lazy" decoding="async">` : ""}<div><b>${esc(p.titulo || "")}</b><span class="ayuda">${t("Alcance", "Reach")} ${nRes(p.alcance)} (${vecesTx(p.rel_alcance)} ${t("tu promedio", "your usual")}) · ${nRes(p.guardados)} ${t("guardados", "saves")} · ${nRes(p.compartidos)} ${t("compartidos", "shares")} · ${nRes(p.comentarios)} ${t("comentarios", "comments")}</span></div>${puede() && typeof Crear !== "undefined" ? `<button class="btn chico pri" type="button" data-parecido="${Number(p.id)}">${t("Haz más de esto", "Do more of this")}</button>` : ""}</div>`).join("")}
    ${mas.length ? `<p class="ayuda" style="margin:10px 0 0"><b>${t("Haz más de esto", "Do more of this")}:</b> ${mas.map((g) => `${esc(que(g))} (${vecesTx(g.rel)})`).join(" · ")}</p>` : ""}
    ${menos.length ? `<p class="ayuda" style="margin:4px 0 0">${t("Funcionó menos", "Worked less")}: ${menos.map((g) => `${esc(que(g))} (${vecesTx(g.rel)})`).join(" · ")}</p>` : ""}
    <p class="ayuda" style="margin:10px 0 0">${t("Tu semana, las ideas y lo que escribimos para ti ya lo tienen en cuenta.", "Your week, the ideas and what we write for you already take it into account.")}</p></div>`;
}
document.addEventListener("click", async (e) => {
  const b = e.target.closest("[data-parecido]"); if (!b) return;
  const p = (D.gustos?.resultados?.posts || []).find((x) => Number(x.id) === Number(b.dataset.parecido)); if (!p || typeof Crear === "undefined") return;
  // (F · 11-dic, regla de Matías del 9-dic 23:27) «Haz más de esto» también es un «parecido»: antes pasa por la hoja del detalle
  // (el detalle va escrito en el pedido) y, en las cuentas Empresas, ofrece «Agendar una producción». Cancelar no hace nada.
  let det = "";
  if (typeof HojaDetalle !== "undefined") {
    const v = await HojaDetalle.abrir({ titulo: t("Haz más de esto", "Do more of this"), img: p.portada || "", sub: p.titulo || "", produccion: HojaDetalle.ofreceProduccion(),
      cuerpo: `<p>${t("Lo llevamos a «Crear un post» con esta publicación tuya como referencia: mismo estilo, con un ángulo nuevo.", "We take it to «Create a post» with this post of yours as reference: same style, with a new angle.")}</p>`, crear: t("Seguir en Crear un post", "Continue in Create a post") });
    if (!v) return;
    if (v.accion === "produccion") return void HojaDetalle.aProduccion({ enlace: "", portada: p.portada || "", detalle: v.detalle, de: "inicio", formato: /carrusel|carousel/i.test(p.formato || "") ? "carrusel" : /reel|video/i.test(p.formato || "") ? "reel" : "foto", titulo: "", tema: p.titulo || p.tema || "" });
    det = v.detalle;
  }
  // (8-dic · N15) El pedido lleva el título de una pieza: no pasa por el convertidor de usted (el texto de las piezas no cambia de voz).
  Crear.prellenar((EN() ? (es, en) => en : (es) => es)(`Un post parecido a «${p.titulo || ""}», que funcionó bien${p.tema ? ` (tema: ${p.tema})` : ""}${p.formato ? `, en formato ${p.formato}` : ""}. Mismo estilo, con un ángulo nuevo.`, `A post like «${p.titulo || ""}», which worked well${p.tema ? ` (topic: ${p.tema})` : ""}${p.formato ? `, as a ${p.formato}` : ""}. Same style, with a new angle.`) + (det ? `\n${t("Detalle", "Detail")}: ${det}` : ""));
  location.hash = "#/crear";
});
// (Fase 9) «1 historia espera», no «1 historias esperan»: los números se dicen bien, en los dos idiomas.
const cuantos = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
function esperanTx(np, nh) {
  const es = [np ? cuantos(np, "publicación", "publicaciones") : "", nh ? cuantos(nh, "historia", "historias") : ""].filter(Boolean).join(" y "), en = [np ? cuantos(np, "post", "posts") : "", nh ? cuantos(nh, "story", "stories") : ""].filter(Boolean).join(" and ");
  return t(`${es} ${np + nh === 1 ? "espera" : "esperan"} tu aprobación`, `${en} ${np + nh === 1 ? "awaits" : "await"} your approval`);
}
function vInicio() {
  const S = semanaActual(), I = D.inicio, A = D.arr, pend = (D.posts || []).filter(PEND), np = pend.filter((p) => !esH(p)).length, nh = pend.filter(esH).length, ap = S.posts.filter(OKP).length;
  const c = D.cierre, plazo = c?.activo && c.plazo && !c.cerrado ? new Date(c.plazo) : null, cx = I.conexiones || [], ig = cx.find((x) => x.canal === "instagram");
  const cuando = (d) => `${d.toLocaleDateString(EN() ? "en-US" : "es-EC", { weekday: "long", timeZone: "America/Guayaquil" })} ${d.toLocaleTimeString("es-EC", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "America/Guayaquil" })}`;
  const N = { marca: t("Tu marca", "Your brand"), fotos: t("Fotos de producto", "Product photos"), instagram: "Instagram", semana: t("Tu semana", "Your week"), whatsapp: "WhatsApp" };
  const L = (A.pasos || []).map((x, i) => ({ ...x, i })), hechos = L.filter((x) => x.hecho).length, sig = L.find((x) => !x.hecho);
  // (8-dic · N15) La lista del arranque es para empezar: no se muestra completa, en una cuenta de demostración ni con el plan más alto
  // (una cuenta Empresas la deja lista Creative Whisper).
  const arranqueVisible = hechos < L.length && !I.cuenta?.modo_demo && !planTope();
  const dias = [...new Set(S.posts.concat(S.hist).map((p) => diaQ(p.programar_en)))].sort();
  const tarjetas = [];
  const nV = vencidasDe().length;
  if (nV) tarjetas.push(`<div class="proa fuerte entra" data-vc-inicio><div class="ic" aria-hidden="true">${Piezas.ico("reloj")}</div><div><b>${nV === 1 ? t("1 pieza se pasó de su fecha sin aprobar", "1 piece is past its date without approval") : t(`${nV} piezas se pasaron de su fecha sin aprobar`, `${nV} pieces are past their date without approval`)}</b><span class="ayuda">${t("No salen solas ni tarde. Elige una fecha nueva, publícalas ya o descártalas.", "They won't go out on their own or late. Pick a new date, publish them now or discard them.")}</span></div><a class="btn pri chico" href="#/aprobar" data-vc-abrir-grupo>${t("Decidir", "Decide")}</a></div>`);
  if (pend.length) tarjetas.push(`<div class="proa fuerte entra"><div class="ic" aria-hidden="true">${Piezas.ico("calendario")}</div><div><b>${esc(esperanTx(np, nh))}</b><span class="ayuda">${plazo ? t(`Tienes hasta el ${cuando(plazo)}.`, `You have until ${cuando(plazo)}.`) : t("Míralas en el grid, como se verán en tu Instagram.", "See them in the grid, as they will look on your Instagram.")}</span></div><a class="btn pri chico" href="#/aprobar">${t("Revisar", "Review")}</a></div>`);
  if (!A.terminado && puede()) tarjetas.push(`<div class="proa entra"><div class="ic" aria-hidden="true">${Piezas.ico("bandera")}</div><div><b>${t("Termina tu arranque", "Finish your setup")}</b><span class="ayuda">${t(`Vas en el paso ${A.paso} de 6.`, `You are on step ${A.paso} of 6.`)}</span></div><a class="btn chico" href="#/arranque/${A.paso}">${t("Seguir", "Continue")}</a></div>`);
  if (ig && ig.estado !== "conectado" && ig.estado !== "demo") tarjetas.push(`<div class="proa entra"><div class="ic" aria-hidden="true">${Piezas.ico("enchufe")}</div><div><b>${t("Conecta Instagram para publicar", "Connect Instagram to publish")}</b><span class="ayuda">${t("Tus piezas quedan listas; salen cuando conectes.", "Your pieces are ready; they go out once you connect.")}</span></div><a class="btn chico" href="#/canales">${t("Conectar", "Connect")}</a></div>`);
  if (c?.activo && c.con_reservas && !c.reservas && S.posts.length) tarjetas.push(`<div class="proa entra"><div class="ic" aria-hidden="true">${Piezas.ico("escudo")}</div><div><b>${t("Guarda algunas reservas", "Save a few backups")}</b><span class="ayuda">${t("Si un domingo no apruebas, tu cuenta no queda en silencio.", "If you miss a Sunday, your account does not go quiet.")}</span></div><a class="btn chico" href="#/aprobar">${t("Elegir", "Choose")}</a></div>`);
  if (I.resumen?.casos_abiertos) tarjetas.push(`<div class="proa entra"><div class="ic" aria-hidden="true">${Piezas.ico("pin")}</div><div><b>${I.resumen.casos_abiertos === 1 ? t("1 caso abierto", "1 open case") : t(`${I.resumen.casos_abiertos} casos abiertos`, `${I.resumen.casos_abiertos} open cases`)}</b><span class="ayuda">${t("Quejas y pedidos que esperan a tu equipo.", "Complaints and requests waiting for your team.")}</span></div><a class="btn chico" href="../cuenta/#panel">${t("Ver", "See")}</a></div>`);
  if (!tarjetas.length) tarjetas.push(`<div class="proa entra"><div class="ic" style="background:#E6F4F2" aria-hidden="true">✓</div><div><b>${t("Todo al día", "All caught up")}</b><span class="ayuda">${t("Cuando haya algo que decidir, aparece aquí con un solo botón.", "When there is something to decide, it shows up here with a single button.")}</span></div></div>`);
  return marco("inicio", `<div class="cab"><div><span class="mono">${S.lote ? esc(rango(S.lote)) : t("Studio", "Studio")}</span><h1>${pend.length ? t("Hola. Tu semana está lista.", "Hi. Your week is ready.") : S.lote ? t("Hola. Todo va en orden.", "Hi. Everything is on track.") : t("Hola. Empecemos.", "Hi. Let's get started.")}</h1></div>${pend.length ? `<div class="der"><a class="btn pri" href="#/aprobar">${t("Revisar y aprobar", "Review and approve")}</a></div>` : ""}</div>
    <div class="cifras"><div class="cifra entra"><b>${pend.length}</b><span>${pend.length === 1 ? t("pieza por aprobar", "piece to approve") : t("piezas por aprobar", "pieces to approve")}</span>${plazo ? `<small>${t("plazo", "deadline")}: ${esc(cuando(plazo))}</small>` : ""}</div><div class="cifra entra" style="animation-delay:.05s"><b>${ap}</b><span>${ap === 1 ? t("publicación aprobada", "post approved") : t("publicaciones aprobadas", "posts approved")}</span><small>${ap === 1 ? t("sale sola a su hora", "it goes out on time") : t("salen solas a su hora", "they go out on time")}</small></div>
      <div class="cifra entra" style="animation-delay:.1s"><b>${I.resumen?.mensajes_7d ?? 0}</b><span>${I.resumen?.mensajes_7d === 1 ? t("mensaje recibido", "message received") : t("mensajes recibidos", "messages received")}</span><small style="color:var(--gris)">${t("últimos 7 días", "last 7 days")}</small></div><div class="cifra entra" style="animation-delay:.15s"><b>${I.resumen?.casos_abiertos ?? 0}</b><span>${I.resumen?.casos_abiertos === 1 ? t("caso abierto", "open case") : t("casos abiertos", "open cases")}</span>${I.resumen?.graves_7d ? `<small style="color:#8A5A00">${t(`${I.resumen.graves_7d} ${I.resumen.graves_7d === 1 ? "grave" : "graves"} esta semana`, `${I.resumen.graves_7d} serious this week`)}</small>` : ""}</div></div>
    <div class="credito-inicio">${credLado()}</div>
    <div class="rej2"><div>${tarjetas.join("")}${resultadosHtml()}${gustosHtml()}
      <div class="tarjeta" style="margin-top:6px"><div style="display:flex;justify-content:space-between;align-items:baseline;gap:10px;flex-wrap:wrap"><h2 style="font-size:26px">${t("Calendario de la semana", "This week's calendar")}</h2><span class="ayuda">▬ ${t("publicación", "post")} · ▬ ${t("historia", "story")}</span></div>
        ${dias.length ? `<div class="cal" style="margin-top:12px">${dias.map((d) => `<div><b>${esc(diaCorto(d))}</b>${S.posts.filter((p) => diaQ(p.programar_en) === d).map((p) => `<i class="p ${OKP(p) ? "ok" : ""}" title="${esc(p.titulo)}"></i>`).join("")}${(() => { const h = S.hist.filter((p) => diaQ(p.programar_en) === d); return h.length ? `${"<i class='h'></i>".repeat(Math.min(4, h.length))}<span class="ayuda" style="font-size:11px">${h.length} ${t("hist.", "st.")}</span>` : ""; })()}</div>`).join("")}</div>` : `<div class="vacio" style="margin-top:12px"><b>${t("Aquí verás tu semana", "Your week will show here")}</b><br>${t("Cada publicación y cada historia, en su día. La primera tanda se arma el día que elijas en «Tu semana».", "Every post and story, on its day. The first batch is prepared on the day you choose in “Your week”.")}</div>`}</div></div>
      <div>${arranqueVisible ? `<div class="tarjeta"><div style="display:flex;justify-content:space-between;align-items:baseline"><h2 style="font-size:26px">${t("Tu arranque", "Your setup")}</h2><span class="mono">${hechos}/${L.length}</span></div>
        <div class="prog" style="max-width:none;margin:12px 0" role="progressbar" aria-valuenow="${hechos}" aria-valuemin="0" aria-valuemax="${L.length}" aria-label="${t("Tu arranque", "Your setup")}"><i style="width:${L.length ? (hechos / L.length) * 100 : 0}%"></i></div>
        <ul class="lista-ch">${L.map((x) => `<li class="${x.hecho ? "ok" : x === sig ? "act" : ""}"><span class="n">${x.hecho ? "✓" : x.i + 1}</span><b>${esc(N[x.clave] || x.clave)}</b>${x.hecho ? "" : `<a class="btn chico ${x === sig ? "pri" : ""}" href="#/${x.a}">${t("Hacer", "Do it")}</a>`}</li>`).join("")}</ul></div>` : ""}
        <div class="tarjeta" ${arranqueVisible ? `style="margin-top:14px"` : ""}><h2 style="font-size:26px;margin-bottom:10px">${t("Tu grid", "Your grid")}</h2>${S.posts.length ? `<div class="grid3">${S.posts.slice(0, 6).map((p) => `<figure class="${clase(p)}"><img src="${esc(p.slides[0] || "")}" alt="${esc(p.titulo)}" loading="lazy" decoding="async"><figcaption>${esc(p.programar_en ? `${diaCorto(diaQ(p.programar_en))} · ${horaQ(p.programar_en)}` : "")}</figcaption></figure>`).join("")}</div><a class="btn chico" style="margin-top:12px" href="#/aprobar">${S.posts.length === 1 ? t("Verla en Aprobar", "See it in Approve") : t(`Ver las ${S.posts.length}`, `See all ${S.posts.length}`)}</a>` : `<div class="vacio"><b>${t("Todavía no hay piezas", "No pieces yet")}</b><br>${t("Cuando se arme tu semana, las verás aquí como en tu Instagram.", "Once your week is prepared, you will see them here as on your Instagram.")}</div>`}</div></div></div>`);
}

// ============================== Aprobar ==============================
let pzSel = null;
// El detalle de una pieza en «Aprobar» (también para lo creado por la cuenta, que no es de la tanda).
// (Fase 4) Las otras opciones del mismo pedido que siguen por revisar, y el nombre de usuario para la vista por red.
const hermanas = (p) => (D.posts || []).filter((x) => x.id !== p.id && x.opcion?.grupo && x.opcion.grupo === p.opcion?.grupo && PEND(x));
const usuarioIg = () => String(D.inicio?.cuenta?.nombre || "tu_marca").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9_.]+/g, "");
function detalleDe(sel) {
  const c = D.cierre;
  // (3-dic) Se abre grande, en una ventana encima de la grilla: verla, corregirla, cambiarle la fecha, aprobarla o descartarla.
  return `<dialog class="pz-modal" id="pzModal" aria-label="${esc(sel.titulo || "")}"><button class="pz-cerrar" type="button" data-pzcerrar aria-label="${t("Cerrar", "Close")}">✕</button><div class="tarjeta" id="detalle"><div style="display:flex;gap:10px;align-items:baseline;flex-wrap:wrap;padding-right:44px">${Piezas.etiqueta(sel, false)}<b>${esc(sel.titulo)}</b>${hayMarcas() ? Marcas.selectorPieza(sel, puede()) : ""}${sel.opcion?.de > 1 ? `<span class="pill">${t(`Opción ${sel.opcion.n} de ${sel.opcion.de}`, `Option ${sel.opcion.n} of ${sel.opcion.de}`)}</span>` : ""}<span class="pill ${OKP(sel) ? "ok" : sel.estado === "ajuste" ? "pend" : ""}">${esc(({ por_revisar: t("Por revisar", "To review"), aprobado: t("Aprobada", "Approved"), programado: t("Programada", "Scheduled"), ajuste: t("En ajuste", "Being adjusted"), en_reserva: t("Reserva", "Backup"), publicado: t("Publicada", "Published") })[sel.estado] || sel.estado)}</span></div>
      <div class="detalle"><div>${sel.video_url ? `<video src="${esc(sel.video_url)}" poster="${esc(sel.slides[0] || "")}" controls playsinline preload="metadata" style="width:100%;border-radius:12px;background:#000;margin-bottom:6px"></video>` : sel.slides.slice(0, 5).map((u) => `<img src="${esc(u || "")}" alt="" style="margin-bottom:6px" loading="lazy" decoding="async">`).join("")}</div><div><p style="margin-top:0;white-space:pre-wrap" id="pzTexto">${marcarConfirmar(sel.texto)}</p><p class="ayuda">${sel.programar_en ? `${esc(diaCorto(diaQ(sel.programar_en)))} · ${esc(horaQ(sel.programar_en))}` : t("Sin fecha (reserva)", "No date (backup)")}${sel.slides.length > 1 ? ` · ${sel.slides.length} ${t("láminas", "slides")}` : ""}</p>${sel.comentario && sel.estado === "ajuste" ? `<p class="aviso info">${Piezas.ico("lapiz")} ${t("Pediste", "You asked")}: «${esc(sel.comentario)}»</p>` : ""}${(sel.confirmar || []).length ? `<p class="aviso info">${Piezas.ico("aviso")} ${t("Falta confirmar", "To confirm")}: ${sel.confirmar.map((x) => `<b>${esc(x)}</b>`).join(", ")}. ${puede() ? t("Toca «Corregir el texto» y pon el dato correcto (o quítalo): después ya se puede aprobar.", "Tap “Fix the text” and put the right detail (or remove it): then it can be approved.") : t("No se puede aprobar hasta corregirlo.", "It cannot be approved until fixed.")}</p>` : ""}
        ${puede() ? `<div style="display:flex;gap:8px;flex-wrap:wrap">${(sel.confirmar || []).length && EDITABLE(sel) ? `<button class="btn pri chico" type="button" data-ac="editar">${Piezas.ico("tuyo")} ${t("Corregir el texto", "Fix the text")}</button>` : ""}${PEND(sel) ? `<button class="btn ${(sel.confirmar || []).length ? "" : "pri"} chico" type="button" data-ac="aprobar" ${(sel.confirmar || []).length ? `disabled title="${t("Primero corrige el dato por confirmar", "Fix the detail to confirm first")}"` : ""}>${vAp("Aprobar", "Approve")}</button>` : ""}${["aprobado", "programado"].includes(sel.estado) ? `<button class="btn chico" type="button" data-ac="deshacer">${t("Deshacer", "Undo")}</button>` : ""}${PEND(sel) && !esH(sel) && sel.clase !== "reel" && c?.activo && c.con_reservas ? `<button class="btn chico" type="button" data-ac="reserva">${Piezas.ico("escudo")} ${t("Guardar como reserva", "Save as backup")}</button>` : ""}${sel.estado === "en_reserva" ? `<button class="btn chico" type="button" data-ac="quitar">${t("Quitar de las reservas", "Remove from backups")}</button>` : ""}${!(sel.confirmar || []).length && EDITABLE(sel) && !esH(sel) ? `<button class="btn chico" type="button" data-ac="editar">${Piezas.ico("tuyo")} ${t("Editar el texto", "Edit the text")}</button>` : ""}${PEND(sel) ? `<button class="btn chico" type="button" data-ac="cambio">${Piezas.ico("gente")} ${t("Pedir cambio", "Request change")}</button>` : ""}${["por_revisar", "ajuste", "aprobado"].includes(sel.estado) && sel.programar_en ? `<button class="btn chico" type="button" data-ac="fecha">${Piezas.ico("calendario")} ${t("Cambiar día y hora", "Change date and time")}</button>` : ""}${["por_revisar", "ajuste", "aprobado", "en_reserva", "error"].includes(sel.estado) ? `<button class="btn chico peligro" type="button" data-ac="descartar">${Piezas.ico("basura")} ${t("Descartar", "Discard")}</button>` : ""}${sel.opcion?.de > 1 && PEND(sel) && hermanas(sel).length ? `<button class="btn chico" type="button" data-ac="elegir">${t("Quedarme con esta", "Keep this one")}</button>` : ""}</div><div id="pzEditor"></div>` : ""}${typeof Cambio !== "undefined" ? Cambio.bloque(sel) : ""}
        ${Equipo.html(sel, D.yo)}${Piezas.porQueHtml(sel)}${sel.nota_cw && ["por_revisar", "ajuste"].includes(sel.estado) ? `<p class="aviso info pz-nota">${Piezas.ico("imagen")} <span><b>${t("Antes de aprobar", "Before approving")}:</b> ${esc(sel.nota_cw)}</span></p>` : ""}${Piezas.redHtml(sel, { usuario: usuarioIg() })}</div></div></div></dialog>`;
}
// (Fase 4 · 4-dic) «Aprobar» como tablero: piezas grandes, ordenadas por día, tipo o estado, con su origen (lo que dice tu
// gente, tu mercado, lo pediste tú o tu marca) y su filtro; el calendario para arrastrar a otro día; y la vista de antes
// («Como en Instagram»). Las acciones están en la pieza abierta grande, igual que en Contenido de Mi cuenta.
// (12-dic) «Todo el contenido» (Matías: «que haya algún sitio donde se guarde todo el contenido»): en Aprobar, un toque cambia de
// «Por aprobar» a todas las piezas hechas, de cualquier semana y en cualquier estado (por aprobar, aprobadas, publicadas,
// reservas…). Lo descartado no se lista. Se recuerda en este navegador.
const AV = { vista: "tablero", orden: "dia", filtro: "todo", reels: undefined, todo: false };
try { const g = JSON.parse(localStorage.getItem("cw-aprobar-vista") || "{}"); if (["tablero", "calendario", "instagram"].includes(g.vista)) AV.vista = g.vista; if (["dia", "tipo", "estado"].includes(g.orden)) AV.orden = g.orden; if (["gente", "mercado", "tuyo", "marca"].includes(g.filtro)) AV.filtro = g.filtro; AV.todo = g.todo === true; } catch (x) { /* sin almacenamiento */ }
const guardaAV = () => { try { localStorage.setItem("cw-aprobar-vista", JSON.stringify({ vista: AV.vista, orden: AV.orden, filtro: AV.filtro, todo: AV.todo })); } catch (x) { /* sin almacenamiento */ } };
// (12-dic · demo) En una cuenta de demostración nada se pierde: también entra todo lo que falta aprobar de semanas anteriores o de
// otro origen, con su fecha (aunque ya haya pasado), además de la tanda en curso.
const pendientesDemo = () => (enDemo() ? (D.posts || []).filter(PEND).sort((a, b) => String(a.programar_en || "").localeCompare(String(b.programar_en || ""))) : []);
function piezasAprobar(S) { const vistas = new Set(); return [...S.posts, ...S.hist, ...S.manuales, ...pendientesDemo(), ...S.reservas].filter((p) => !vistas.has(p.id) && vistas.add(p.id)); }
// (CAL1 · 11-dic) En el calendario se ve todo lo que tiene fecha, también lo de meses pasados (lo publicado, con sus resultados) y
// lo programado más adelante: no solo la tanda en curso. En las otras vistas no cambia nada.
const piezasTodo = () => (D.posts || []).filter((p) => !["descartado", "descartada"].includes(p.estado)).sort((a, b) => String(a.programar_en || a.publicado_en || "").localeCompare(String(b.programar_en || b.publicado_en || "")));
const queVerHtml = () => `<div class="pz-seg pz-que" role="group" aria-label="${t("Qué ver", "What to see")}" style="margin:0 0 12px">${[["0", t("Por aprobar", "To approve")], ["1", `${t("Todo el contenido", "All content")} <b>${piezasTodo().length}</b>`]].map(([k, n]) => `<button type="button" data-avtodo="${k}" aria-pressed="${AV.todo === (k === "1")}">${n}</button>`).join("")}</div>`;
function piezasVista(S) { const base = AV.todo ? piezasTodo() : piezasAprobar(S); if (AV.vista !== "calendario") return base; const v = new Set(base.map((p) => p.id)); return [...base, ...(D.posts || []).filter((p) => !v.has(p.id) && (p.programar_en || p.publicado_en))]; }
// (Fase 9) Lo que aprueba «Aprobar todo»: todo lo que está por revisar en esta pantalla (también lo que creaste tú), menos
// las piezas con varias opciones, donde primero se elige una. Antes el botón contaba unas y aprobaba otras.
const paraAprobarTodo = (S) => piezasAprobar(S).filter((p) => PEND(p) && !esVencida(p) && !(p.opcion?.de > 1 && hermanas(p).length));
// (V1 · 11-dic) Lo que se pasó de su fecha sin aprobar (de cualquier semana): sale de la lista y va en «Se pasó su fecha», plegado.
// Aprobarla nunca la publica de golpe: se elige la fecha nueva (con la sugerida) o «Publicar ya», que se confirma (assets/vencidas.js).
const hayVencidas = () => typeof Vencidas !== "undefined";
// (12-dic · demo) En una cuenta de demostración no hay vencidas: todo lo hecho se ve «Por aprobar» (ver assets/vencidas.js).
const enDemo = () => D.inicio?.cuenta?.modo_demo === true || D.postsDemo === true;
if (hayVencidas()) Vencidas.siDemo(enDemo);
const esVencida = (p) => hayVencidas() && Vencidas.es(p);
const vencidasDe = () => (hayVencidas() ? (D.posts || []).filter(Vencidas.es) : []);
const puedeAprobar = () => D.yo?.puede_aprobar !== false;
const cuandoTx = (iso) => new Date(iso).toLocaleString(EN() ? "en-US" : "es-EC", { weekday: "long", day: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "America/Guayaquil" });
async function aprobarVencidas(ps) {
  const d = await Vencidas.pedirFechas(ps, { verbo: vAp, aviso: toast }); if (!d) return;
  const ids = d.publicar_ya || Object.keys(d.fechas).map(Number);
  revisar({ aprobar: ids, ...d }, d.publicar_ya ? t("Aprobadas: salen en los próximos minutos.", "Approved: they go out in the next few minutes.") : ids.length === 1 ? t("Aprobada con su fecha nueva.", "Approved with its new date.") : t("Aprobadas con sus fechas nuevas.", "Approved with their new dates."));
}
// «Recrear» (regla de Matías: todo recrear abre la hoja del detalle y, en Empresas, «Agendar una producción»).
async function recrearVencida(p) {
  let det = "";
  const tv = Vencidas.textoV(p), pedido = (EN() ? (es, en) => en : (es) => es)(`Rehacer «${p.titulo || ""}» con el mismo estilo, sin la fecha que ya pasó${tv ? ` (decía «${tv.frase}»)` : ""}.`, `Remake «${p.titulo || ""}» in the same style, without the date that has passed${tv ? ` (it said «${tv.frase}»)` : ""}.`);
  if (typeof HojaDetalle !== "undefined") {
    const v = await HojaDetalle.abrir({ titulo: t("Recrear", "Remake"), img: (p.slides || [])[0] || "", sub: p.titulo || "", produccion: HojaDetalle.ofreceProduccion(),
      cuerpo: `<p>${t("La llevamos a «Crear un post» con esta pieza como referencia, sin la fecha que ya pasó. La de antes sigue aquí hasta que la descartes.", "We take it to «Create a post» with this piece as reference, without the date that has passed. The old one stays here until you discard it.")}</p>`, crear: t("Seguir en Crear un post", "Continue in Create a post") });
    if (!v) return;
    if (v.accion === "produccion") return void HojaDetalle.aProduccion({ enlace: "", portada: (p.slides || [])[0] || "", detalle: v.detalle, de: "aprobar", formato: p.clase === "reel" ? "reel" : (p.slides || []).length > 1 ? "carrusel" : "foto", titulo: "", tema: p.titulo || "" });
    det = v.detalle;
  }
  if (typeof Crear === "undefined") { pzSel = p.id; return pintar(); }
  Crear.prellenar(pedido + (det ? `\n${t("Detalle", "Detail")}: ${det}` : "")); location.hash = "#/crear";
}
function vAprobar() {
  // (12-dic) En «Todo el contenido» lo vencido va en la lista con lo demás (aprobarlo igual pide la fecha nueva en una cuenta real).
  const S = semanaActual(), c = D.cierre, venc = AV.todo ? [] : vencidasDe(), vIds = new Set(venc.map((p) => p.id)), todas = AV.todo ? piezasTodo() : piezasAprobar(S).filter((p) => !vIds.has(p.id));
  const pr = paraAprobarTodo(S).length, sel = [...piezasVista(S), ...venc, ...piezasTodo()].find((p) => p.id === pzSel) || null;
  const grupoV = hayVencidas() && !AV.todo ? Vencidas.grupoHtml(venc, { puede: puede(), aprueba: puedeAprobar(), recrear: puede() && typeof Crear !== "undefined", verbo: vAp }) : "";
  // (Fase 9) «Aprobar todo» va arriba, junto al título, y otra vez al final de la lista: ya no hay una barra fija encima de las piezas.
  const apTodo = (id) => (puede() && pr ? `<button class="btn pri ${id ? "chico" : ""}" type="button" ${id ? `id="${id}"` : ""} data-aptodo>${vAp("Aprobar todo", "Approve everything")} (${pr})</button>` : "");
  const crearBtn = puede() && typeof Crear !== "undefined" ? `<a class="btn chico ${pr ? "" : "pri"}" href="#/crear">${Piezas.ico("mas")} ${t("Crear un post", "Create a post")}</a>` : "";
  const plazoTx = c?.activo ? (c.cerrado ? t("El plazo de esta semana ya pasó", "This week's deadline has passed") : c.plazo ? t("Hasta el ", "Until ") + new Date(c.plazo).toLocaleDateString(EN() ? "en-US" : "es-EC", { weekday: "long", timeZone: "America/Guayaquil" }) + " " + horaQ(c.plazo) : "") : "";
  const cab = `<div class="cab"><div>${S.lote ? `<span class="mono">${esc(rango(S.lote))}</span>` : ""}<h1>${AV.todo ? t("Todo el contenido", "All content") : t("Aprobar", "Approve")}</h1></div><div class="der">${apTodo("apTodo")}${crearBtn}${plazoTx ? `<span class="pill pend">${Piezas.ico("reloj")} ${esc(plazoTx)}</span>` : ""}${c?.con_reservas ? `<span class="pill">${Piezas.ico("escudo")} ${S.reservas.length} ${t("reservas", "backups")}</span>` : ""}</div></div>`;
  if (!todas.length && venc.length) return marco("aprobar", `${cab}${queVerHtml()}${grupoV}<div class="vacio">${t("No hay nada más por aprobar. Lo de arriba ya pasó su fecha: elige qué hacer con cada una.", "Nothing else to approve. The pieces above are past their date: choose what to do with each one.")}</div><div id="pzReels"></div>${sel ? detalleDe(sel) : ""}`);
  if (!todas.length && hayMarcas() && Marcas.valor()) return marco("aprobar", `${cab}${queVerHtml()}<div class="vacio" id="mkVacio"><b>${esc(t(`No hay piezas de ${Marcas.valor()} por ahora`, `No pieces for ${Marcas.valor()} right now`))}</b><br>${t("Elige «Todas» arriba para ver las de toda la empresa, o crea una para esta marca.", "Pick “All” above to see the whole company's, or create one for this brand.")}</div>${Marcas.sinMarcaHtml(D.todos || [])}<div id="pzReels"></div>`);
  if (!todas.length) return marco("aprobar", `${cab}${queVerHtml()}<div class="vacio"><b>${AV.todo ? t("Todavía no hay contenido", "No content yet") : t("Todavía no hay nada que aprobar", "Nothing to approve yet")}</b><br>${t("Aquí verás tus piezas grandes, ordenadas por día, con de dónde salió cada una. Apruebas tocando una pieza, un día entero o todo.", "Here you will see your pieces large, sorted by day, with where each one came from. You approve by tapping a piece, a whole day or everything.")}</div><div id="pzReels"></div>`);
  const vis = Piezas.filtrar(todas, AV.filtro);
  const cerr = c?.cerrado ? `<div class="aviso info">${c.cerrado.reservas_programadas ? t(`Como no había publicaciones aprobadas, programamos ${c.cerrado.reservas_programadas} reserva(s), una por día a las ${c.hora_reserva}.`, `As no posts were approved, we scheduled ${c.cerrado.reservas_programadas} backup(s), one per day at ${c.hora_reserva}.`) : c.cerrado.sin_aprobar ? t(`Quedaron ${c.cerrado.sin_aprobar} piezas sin aprobar: esas no se publican.`, `${c.cerrado.sin_aprobar} pieces were left unapproved: those are not published.`) : ""} ${t("Todavía puedes aprobar lo que falta.", "You can still approve what is left.")}</div>` : "";
  const barra = `<div class="pz-barra">${Piezas.vistaHtml(AV.vista, [["instagram", t("Como en Instagram", "Like Instagram")]])}${AV.vista === "tablero" ? Piezas.ordenHtml(AV.orden) : ""}${Piezas.filtroHtml(todas, AV.filtro)}</div>${hayMarcas() ? Marcas.sinMarcaHtml((D.todos || []).filter((p) => PEND(p) || p.estado === "aprobado")) : ""}`;
  // En el tablero, cada día puede aprobarse entero y las historias de un toque.
  const cabExtra = (g) => !puede() ? "" : AV.orden === "dia" && g.k !== "sin" && g.items.some(PEND) ? `<button class="btn chico pz-g-acc" type="button" data-apdia="${esc(g.k)}">${vAp("Aprobar este día", "Approve this day")} (${g.items.filter(PEND).length})</button>`
    : AV.orden === "tipo" && g.k === "historia" && S.lote && g.items.some(PEND) ? `<button class="btn chico pz-g-acc" type="button" id="apHist">${vAp("Aprobar las", "Approve all")} ${g.items.filter(PEND).length}</button>` : "";
  let cuerpo;
  if (AV.vista === "calendario") cuerpo = `<div class="tarjeta">${Piezas.calendarioHtml(Piezas.filtrar(piezasVista(S), AV.filtro), { horas: D.horas })}</div>`;
  else if (AV.vista === "instagram") {
    const fig = (p, pie) => `<figure class="${clase(p)} ${p.id === pzSel ? "sel" : ""}" data-pz="${p.id}" tabindex="0" role="button" aria-label="${esc(p.titulo)}"><img src="${esc(p.slides[0] || "")}" alt="" loading="lazy" decoding="async"><figcaption>${pie != null ? esc(pie) : `${esc(p.programar_en ? `${diaCorto(diaQ(p.programar_en))} · ${horaQ(p.programar_en)}` : "")}`}</figcaption></figure>`;
    const feed = vis.filter((p) => !esH(p) && p.programar_en).sort((a, b) => b.programar_en.localeCompare(a.programar_en));
    cuerpo = `<div class="tel" style="max-width:520px"><div class="tcab"><i aria-hidden="true"></i><div><b>${esc(D.inicio.cuenta.nombre)}</b><small>${t("Vista previa · las nuevas arriba", "Preview · new ones on top")}</small></div></div>
      <div class="grid3" style="border-radius:0;border:0">${feed.map((p) => fig(p)).join("")}${(AV.todo ? [] : S.publicadas).map((p) => `<figure class="pub"><img src="${esc(p.slides[0] || "")}" alt="" loading="lazy" decoding="async"><figcaption>${t("publicada", "published")}</figcaption></figure>`).join("")}</div></div>
      <p class="ayuda">${t("Toca una pieza para verla grande y aprobarla. Las atenuadas ya están publicadas.", "Tap a piece to see it large and approve it. Dimmed ones are already published.")}</p>`;
  } else cuerpo = Piezas.tableroHtml(vis, { modo: AV.orden, sel: pzSel, cabExtra, tarjeta: (p) => Piezas.tarjeta(p, { sel: p.id === pzSel }) });
  return marco("aprobar", `${cab}${queVerHtml()}${cerr}${grupoV}${barra}${cuerpo}<div id="pzReels">${AV.reels ? Piezas.reelsHtml(AV.reels, { hacer: puede() && typeof Crear !== "undefined" }) : ""}</div>${sel ? detalleDe(sel) : ""}
    ${pr > 3 ? `<div class="ap-fin"><span>${t("¿Ya las viste todas?", "Seen them all?")}</span>${apTodo("")}</div>` : ""}`);
}
// Corregir el texto en el mismo detalle: se abre con el primer «[confirmar…]» seleccionado para escribir encima.
function editorTexto(p) {
  const caja = $("#pzEditor"); if (!caja) return;
  const vuelve = ["aprobado", "programado"].includes(p.estado);
  caja.innerHTML = `<form class="pz-ed" id="fEdTexto"><label for="edTexto"><b>${t("Texto de la publicación", "Post text")}</b></label>
    <textarea class="campo" id="edTexto" rows="9" maxlength="2200">${esc(p.texto || "")}</textarea>
    <p class="ayuda">${(p.confirmar || []).length ? t("Cambia cada [confirmar: …] por el dato correcto, o bórralo si no aplica.", "Replace each [confirmar: …] with the right detail, or delete it if it does not apply.") : ""} ${vuelve ? t("Al guardar vuelve a «por revisar» y hay que aprobarla otra vez.", "Saving puts it back to “to review”: it must be approved again.") : ""}</p>
    <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn pri chico" type="submit">${t("Guardar el texto", "Save the text")}</button><button class="btn chico" type="button" data-cerrar>${t("Cancelar", "Cancel")}</button></div></form>`;
  const ta = $("#edTexto"), marcar = () => { const m = /\[confirmar[^\]]*\]/i.exec(ta.value); ta.focus(); if (m) ta.setSelectionRange(m.index, m.index + m[0].length); };
  marcar();
  caja.querySelector("[data-cerrar]").onclick = () => (caja.innerHTML = "");
  $("#fEdTexto").onsubmit = (e) => { e.preventDefault(); const tx = ta.value.trim();
    if (/\[confirmar/i.test(tx)) return marcar(), toast(t("Todavía queda un [confirmar: …]: pon el dato correcto o bórralo.", "There is still a [confirmar: …]: put the right detail or delete it."));
    if (tx.length < 10) return toast(t("Escribe el texto de la publicación.", "Write the post text."));
    revisar({ editar: { id: p.id, texto: tx } }, t("Texto corregido. Ya la puedes aprobar.", "Text fixed. You can approve it now.")); };
}
// Pedir un cambio sobre la pieza abierta. (4-dic) Lo resuelve cambio.js: el texto al momento, la imagen con el costo avisado
// antes; si no se puede solo, pregunta o pasa al equipo como antes.
function editorCambio(p, texto) {
  if (typeof Cambio !== "undefined") return Cambio.editor(p, texto);
  const tx = (texto || "").trim(); if (tx.length >= 3) revisar({ ajustar: { id: p.id, comentario: tx } }, t("Cambio pedido. Vuelve a ti corregida.", "Change requested. It comes back fixed."));
}
// Cambiar el día y la hora de una pieza (3-dic). La hora es la de este dispositivo.
function editorFecha(p) {
  const loc = (ms) => new Date(ms - new Date(ms).getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  // (Fase 4 · mejora 7) La mejor hora para ese día, según lo que funcionó: un toque la pone.
  const sug = () => { const v = $("#pzFecha")?.value || loc(Date.parse(p.programar_en)), h = Piezas.horaSugerida(D.horas, v.slice(0, 10)); return h ? `<button type="button" class="pz-sug" id="pzSug" data-hora="${esc(h.hora)}" title="${esc(h.por)}">${Piezas.ico("reloj")} ${t("Mejor hora", "Best time")}: ${esc(h.hora)} · ${esc(h.por)}</button>` : ""; };
  $("#pzEditor").innerHTML = `<form class="pz-fecha" id="fFecha"><label>${t("Nuevo día y hora", "New date and time")}<br><input type="datetime-local" id="pzFecha" value="${loc(Date.parse(p.programar_en))}" min="${loc(Date.now() + 20 * 60000)}" required></label><button class="btn chico pri" type="submit">${t("Guardar", "Save")}</button><span id="pzSugC">${sug()}</span></form>`;
  const ponSug = () => { $("#pzSugC").innerHTML = sug(); const b = $("#pzSug"); if (b) b.onclick = () => { const f = $("#pzFecha"); f.value = `${f.value.slice(0, 10)}T${b.dataset.hora}`; }; };
  ponSug(); $("#pzFecha").addEventListener("change", ponSug);
  $("#fFecha").onsubmit = (e) => { e.preventDefault(); const v = $("#pzFecha").value; if (v) revisar({ reprogramar: { id: p.id, en: new Date(v).toISOString() } }, t("Listo: sale en la nueva fecha.", "Done: it goes out on the new date.")); };
}
async function revisar(cuerpo, ok) {
  try { let r = await panel({ accion: "revisar_posts", quien: quien(), desde: "panel", ...cuerpo });
    // (V1) Si algo se pasó de su fecha (p. ej. «Aprobar el día» con una pieza de hace una hora), se pregunta la fecha nueva y se reenvía solo eso.
    if (hayVencidas()) r = await Vencidas.conRespuesta(r, (x) => panel({ accion: "revisar_posts", quien: quien(), desde: "panel", ...x }), { verbo: vAp, aviso: toast });
    await cargarPosts(); const prop = r.propuestos != null;
    toast((r.rechazados || []).length ? `${r.aprobados ?? 0} ${prop ? t("propuestas", "proposed") : t("aprobadas", "approved")}. ${r.rechazados.length} ${t("no se pudo", "could not be")}: ${r.rechazados[0].motivo}`
      : r.sin_fecha ? t(`${r.aprobados ?? 0} aprobadas. ${r.sin_fecha} siguen sin aprobar porque se pasó su fecha: están en «Se pasó su fecha».`, `${r.aprobados ?? 0} approved. ${r.sin_fecha} still unapproved because their date passed: see «Past their date».`)
      : prop ? (r.propuestos ? t(`Listo: se lo propusiste a quien aprueba (${r.propuestos}). Te avisamos cuando lo apruebe.`, `Done: you proposed it to the approver (${r.propuestos}). We will tell you when it is approved.`) : t("No había nada que proponer.", "There was nothing to propose.")) : ok);
    pintar(); if (window.campanaDW) window.campanaDW.refrescar(); }
  catch (x) { toast(CWError.texto(x)); }
}

// ============================== Tu semana ==============================
let SM = null;   // copia editable de «Tu semana»
function vSemana() {
  const s = SM, mx = D.semana.max || {}, pv = D.semana.prevision || {}, tf = pv.tarifa || {}, ed = D.semana.puede_cambiar ? "" : "disabled";
  const hist = s.hd * 4 + s.hf * 3, cr = s.posts * (tf.pieza || 0) + hist * (tf.historia || 0) + s.reels * (tf.reel_voz || 0), queda = pv.restantes, pasa = queda != null && cr > queda;
  const horas = (k, todas) => `<div class="chips">${[...new Set([...todas, ...s[k]])].sort().map((h) => `<button type="button" data-hora="${k}" data-h="${h}" class="${s[k].includes(h) ? "on" : ""}" aria-pressed="${s[k].includes(h)}" ${ed}>${h}</button>`).join("")}</div>`;
  const num = (k, et, max, nota) => `<div class="grupo"><label for="n-${k}">${et} <span class="mono">${t("máx.", "max")} ${max}</span></label><div style="display:flex;gap:10px;align-items:center"><input id="n-${k}" type="range" min="0" max="${max}" value="${Math.min(s[k], max)}" data-num="${k}" style="flex:1" ${ed} ${max ? "" : "disabled"}><b style="font:800 30px/1 var(--f-d);min-width:38px;text-align:right" id="v-${k}">${Math.min(s[k], max)}</b></div>${nota ? `<span class="ayuda">${nota}</span>` : ""}</div>`;
  const DS = t(["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"], ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]);
  return marco("semana", `<div class="cab"><div><span class="mono">${t(`Se arma cada ${DS[D.semana.tanda.dia]} a las ${String(D.semana.tanda.hora).padStart(2, "0")}:00`, `Prepared every ${DS[D.semana.tanda.dia]} at ${String(D.semana.tanda.hora).padStart(2, "0")}:00`)}</span><h1>${t("Tu semana", "Your week")}</h1></div><div class="der"><a class="btn" href="#/flujo">${t("Traer mi rutina actual", "Bring my current routine")}</a>${ed ? "" : `<button class="btn pri" type="button" id="semGuardar">${t("Guardar", "Save")}</button>`}</div></div>${sinSemana() ? avisoSinSemana() : ""}
    ${ed ? `<div class="aviso info">${t("Tu acceso es de solo lectura: puedes ver, pero no cambiar.", "Your access is read-only: you can see but not change.")}</div>` : ""}<div id="semMsg"></div>
    <div class="cont2"><div style="display:grid;gap:14px">
      <div class="tarjeta"><h2 style="font-size:24px">${t("Cuánto", "How much")}</h2>${num("posts", t("Publicaciones por semana", "Posts per week"), mx.posts_semana ?? 0, "")}${num("hd", t("Historias al día (lunes a jueves)", "Stories a day (Mon–Thu)"), mx.historias_dia ?? 0, "")}${num("hf", t("Historias al día (viernes a domingo)", "Stories a day (Fri–Sun)"), mx.historias_finde ?? mx.historias_dia ?? 0, (mx.historias_finde ?? 0) > (mx.historias_dia ?? 0) ? t(`Tu plan permite hasta ${mx.historias_finde} el fin de semana.`, `Your plan allows up to ${mx.historias_finde} at weekends.`) : "")}${num("reels", t("Reels con voz por semana", "Voice reels per week"), mx.reels_semana ?? 0, (mx.reels_semana ?? 0) ? "" : t("Los reels con voz vienen en los planes mayores.", "Voice reels come with the larger plans."))}</div>
      <div class="tarjeta"><h2 style="font-size:24px">${t("A qué horas", "At what times")}</h2><div class="grupo"><span class="mono">${t("Publicaciones", "Posts")}</span>${horas("horasP", ["07:00", "09:00", "11:00", "13:00", "17:00", "19:00", "21:00"])}</div><div class="grupo"><span class="mono">${t("Historias", "Stories")}</span>${horas("horasH", ["08:30", "10:00", "13:15", "16:00", "19:15", "21:00"])}</div><div class="grupo"><span class="mono">${t("Historias extra de viernes a domingo", "Extra stories Fri–Sun")}</span>${horas("horasF", ["11:00", "16:00", "18:00", "21:00", "22:30"])}</div><p class="ayuda" style="margin:10px 0 0">${t("Hora de Ecuador. Sin horas elegidas, cada pieza sale a la hora que mejor le va.", "Ecuador time. With no times chosen, each piece goes out at the time that suits it best.")}</p></div>
      <div class="tarjeta"><h2 style="font-size:24px">${t("La mezcla", "The mix")}</h2><p class="ayuda" style="margin:6px 0 10px">${t("De qué quieres que hablen tus publicaciones, y cuántas de cada tema. Los nombres son tuyos.", "What you want your posts to be about, and how many of each. The names are yours.")}</p>
        ${Object.keys(s.mezcla).length ? `<table class="tbl">${Object.entries(s.mezcla).map(([k, v]) => `<tr><td style="text-transform:capitalize"><b>${esc(k)}</b></td><td style="width:150px"><div style="display:flex;gap:8px;align-items:center;justify-content:flex-end"><button class="btn chico fantasma" type="button" data-mez="${esc(k)}" data-d="-1" aria-label="${t("Menos", "Less")} ${esc(k)}" ${ed}>−</button><b style="font:800 24px/1 var(--f-d);min-width:24px;text-align:center">${v}</b><button class="btn chico fantasma" type="button" data-mez="${esc(k)}" data-d="1" aria-label="${t("Más", "More")} ${esc(k)}" ${ed}>＋</button></div></td></tr>`).join("")}</table>` : `<div class="vacio">${t("Sin mezcla: elegimos los temas según lo que más preguntan tus clientes. Ejemplos: producto, promo, comunidad.", "No mix: we choose topics from what your customers ask most. Examples: product, promo, community.")}</div>`}
        ${ed ? "" : `<form id="fMez" style="display:flex;gap:8px;margin-top:10px"><input class="campo" id="mezN" placeholder="${t("Nuevo tema (ej.: promo)", "New topic (e.g. promo)")}" maxlength="24" aria-label="${t("Nuevo tema", "New topic")}"><button class="btn chico" type="submit">${t("Agregar", "Add")}</button></form>`}</div>
      <div class="tarjeta"><h2 style="font-size:24px">${t("Cómo habla tu marca", "How your brand speaks")}</h2><div class="grupo"><label for="sTono">${t("Tono", "Tone")}</label><textarea class="campo" id="sTono" rows="2" maxlength="600" placeholder="${t("Ej.: de tú, con humor, frases cortas.", "E.g.: informal, playful, short sentences.")}" ${ed}>${esc(s.tono)}</textarea></div><div class="grupo"><label for="sNunca">${t("Nunca decir", "Never say")}</label><textarea class="campo" id="sNunca" rows="3" placeholder="${t("Una regla por línea. Ej.: no prometer efectos sobre la salud.", "One rule per line. E.g.: never promise health effects.")}" ${ed}>${esc(s.nunca)}</textarea></div>
        ${D.semana.referencia ? `<p class="aviso ok" style="white-space:pre-wrap"><b>${t("Tu estilo, aprendido de tu Instagram:", "Your style, learned from your Instagram:")}</b>\n${esc(D.semana.referencia)}</p>` : ""}${ed ? "" : `<button class="btn chico" type="button" id="igRef">${t("Aprender mi estilo de mis publicaciones de Instagram", "Learn my style from my Instagram posts")}</button><p class="ayuda" style="margin:6px 0 0">${t("Leemos los textos de tus últimas publicaciones (no copiamos las fotos) para escribir como tú.", "We read the captions of your latest posts (we do not copy the photos) to write like you.")}</p>`}</div>
      <div class="tarjeta"><h2 style="font-size:24px">${t("Dónde se publica", "Where it is published")}</h2>${[["instagram", Piezas.ico("instagram"), "Instagram", true, t("Siempre", "Always")], ["facebook", Piezas.ico("facebook"), "Facebook", s.facebook, t("Si tu página está conectada.", "If your page is connected.")], ["tiktok", Piezas.ico("musica"), "TikTok", s.tiktok, t("Lo aprobado queda listo, con sus imágenes y su texto, para programarlo en TikTok Studio (tu IA conectada puede hacerlo). No se publica directo.", "Approved posts are left ready, with images and caption, to schedule in TikTok Studio (your connected AI can do it). It is not published directly.")]].map((r) => `<label class="fila-c" style="cursor:pointer"><span class="ic" aria-hidden="true">${r[1]}</span><span><b>${r[2]}</b><br><span class="ayuda">${r[4]}</span></span><input type="checkbox" ${r[3] ? "checked" : ""} ${r[0] === "instagram" ? "disabled" : ed} data-red="${r[0]}" style="width:22px;height:22px"></label>`).join("")}</div>
      <div class="tarjeta"><h2 style="font-size:24px">${t("Plazo y reservas", "Deadline and backups")}</h2><label class="fila-c" style="cursor:pointer"><span class="ic" aria-hidden="true">${Piezas.ico("reloj")}</span><span><b>${t("Plazo para aprobar: domingo 22:00", "Approval deadline: Sunday 10 pm")}</b><br><span class="ayuda">${t("Te recordamos 3 horas antes si falta algo por aprobar. Lo que no apruebes no se publica.", "We remind you 3 hours before if anything is unapproved. What you do not approve is not published.")}</span></span><input type="checkbox" ${s.plazo ? "checked" : ""} data-sw="plazo" style="width:22px;height:22px" ${ed}></label><label class="fila-c" style="cursor:pointer"><span class="ic" aria-hidden="true">${Piezas.ico("escudo")}</span><span><b>${t("Usar reservas (a las 19:00)", "Use backups (at 7 pm)")}</b><br><span class="ayuda">${t(`Si llega el plazo y no aprobaste ninguna publicación, sale una reserva por día. Las eliges tú en «Aprobar». Tienes ${D.semana.cierre.guardadas} guardadas.`, `If the deadline passes with no post approved, one backup goes out per day. You choose them under “Approve”. You have ${D.semana.cierre.guardadas} saved.`)}</span></span><input type="checkbox" ${s.reservas ? "checked" : ""} data-sw="reservas" style="width:22px;height:22px" ${ed}></label></div>
    </div>
    <div class="pega"><div class="tarjeta"><span class="mono">${t("Efecto en tus créditos", "Effect on your credits")}</span><div style="font:800 54px/1 var(--f-d);margin-top:8px" id="crN">${Math.round(cr)}</div><div class="ayuda">${t("créditos por semana", "credits per week")}${queda != null ? ` · ${t("te quedan", "you have")} ${Math.round(queda)} ${t("este mes", "left this month")}` : ""}</div><div class="cred" style="margin-top:10px"><i id="crB" style="width:${queda ? Math.min(100, (cr / queda) * 100) : 0}%;${pasa ? "background:var(--rojo)" : ""}"></i></div>
      <p class="ayuda" style="margin:10px 0 0" id="crT">${pasa ? t("Es más de lo que te queda este mes: baja una cantidad o mejora tu plan.", "More than you have left this month: lower a quantity or upgrade your plan.") : t("Dentro de tu plan.", "Within your plan.")}</p>
      <hr style="border:0;border-top:1px solid var(--linea);margin:14px 0"><span class="mono">${t("Así queda", "Summary")}</span><p style="margin:8px 0 0" id="semRes">${t(`${s.posts} publicaciones${s.horasP.length ? ` (${s.horasP.join(", ")})` : ""} · ${hist} historias · ${s.reels} reels.`, `${s.posts} posts${s.horasP.length ? ` (${s.horasP.join(", ")})` : ""} · ${hist} stories · ${s.reels} reels.`)}</p></div></div></div>`);
}
const semDe = (x) => ({ posts: x.cantidades.posts_semana, hd: x.cantidades.historias_dia, hf: x.cantidades.historias_finde, reels: x.cantidades.reels_semana, horasP: [...x.horas.posts], horasH: [...x.horas.historias], horasF: x.horas.historias_finde.filter((h) => !x.horas.historias.includes(h)), mezcla: { ...x.mezcla }, tono: x.tono || "", nunca: (x.nunca_decir || []).join("\n"), facebook: x.redes.facebook, tiktok: x.redes.tiktok, plazo: x.cierre.activo, reservas: x.cierre.reservas });
const semCuerpo = (s) => ({ cantidades: { posts_semana: s.posts, historias_dia: s.hd, historias_finde: Math.max(s.hf, s.hd), reels_semana: s.reels }, horas: { posts: s.horasP, historias: s.horasH, historias_finde: s.horasF }, mezcla: Object.keys(s.mezcla).length ? s.mezcla : { _: 0 }, cierre: { activo: s.plazo, reservas: s.reservas }, tono: s.tono, nunca_decir: s.nunca, redes: { facebook: s.facebook, tiktok: s.tiktok } });

// ============================== Tu marca ==============================
let MK = null, vistaT = 0, vistaN = 0, cola = [];
const marcaDe = (m) => { const e = m.marca.estilo || {}, p = e.paleta || {}, c = m.marca.colores || {}; return { plantilla: e.plantilla === "ritmo" ? "ritmo" : "clasica", titulo: e.fuentes?.titulo || "anton", texto: e.fuentes?.texto || "space_grotesk", dato: e.fuentes?.dato || "space_mono", a: p.a || c.principal || "#0a0908", b: p.b || c.acento || "#f5a300", tinta: p.tinta || "#0e0e0e", papel: p.papel || "#f3eee4", etiqueta: e.etiqueta || "", web: e.web || "", sello: e.sello || "", usuario: e.usuario || "", fondo: "a", recorte: m.recortes[0]?.id || null }; };
const estiloDe = (k) => (k.plantilla === "ritmo" ? { plantilla: "ritmo", fuentes: { titulo: k.titulo, texto: k.texto, dato: k.dato }, paleta: { a: k.a, b: k.b, tinta: k.tinta, papel: k.papel }, etiqueta: k.etiqueta, web: k.web, sello: k.sello, usuario: k.usuario } : { plantilla: "clasica" });
// Permiso para usar la foto del producto con el proveedor de imágenes (2-dic-2026). Apagado de entrada; queda anotado quién y cuándo.
function fotosPermisoHtml() {
  const F = D.fotos; if (!F?.disponible) return "";
  const cuando = F.en ? new Date(F.en).toLocaleDateString(EN() ? "en-US" : "es-EC", { day: "numeric", month: "long", year: "numeric", timeZone: "America/Guayaquil" }) : "";
  return `<div class="tarjeta" id="fotosPermiso"><h2 style="font-size:24px">${t("Fotos completas con tu producto", "Full photos with your product")}</h2>
    <label class="permiso" style="margin-top:12px"><input type="checkbox" id="fpCheck" ${F.permiso ? "checked" : ""} ${puede() ? "" : "disabled"}><span><b>${t("Usar la foto de mi producto para hacer fotos completas", "Use my product photo to make full photos")}</b>
      <span class="ayuda" style="display:block;margin-top:4px">${t("Con esto, «Recrear» y las imágenes nuevas hacen fotos donde tu producto sale en manos, en una mesa o varias veces, como en los posts que funcionan. Para eso enviamos la foto recortada de tu producto a nuestro proveedor de imágenes (Higgsfield), que puede usarla para mejorar sus modelos. Si lo dejas apagado, tu foto no sale de Digital Whisper, pero esas fotos no se pueden hacer.", "With this, «Recreate» and new images make photos where your product appears in hands, on a table or several times, like the posts that work. To do that we send the cut-out photo of your product to our image provider (Higgsfield), which may use it to improve its models. If you leave it off, your photo never leaves Digital Whisper, but those photos cannot be made.")}</span></span></label>
    ${F.por && cuando ? `<p class="ayuda" style="margin:8px 0 0">${F.permiso ? t(`Encendido por ${F.por} el ${cuando}.`, `Turned on by ${F.por} on ${cuando}.`) : t(`Apagado por ${F.por} el ${cuando}.`, `Turned off by ${F.por} on ${cuando}.`)}</p>` : ""}</div>`;
}
// (4-dic-2026) Archivos de «Tu marca»: nombres para personas (los da el servidor) y borrado en lote con una sola confirmación.
let MSEL = new Set();
const archDe = (id) => (D.archivos || []).find((a) => a.id === id) || null;
const nomArch = (id, titulo) => archDe(id)?.nombre || titulo || "";
const casilla = (id, nombre) => `<label class="sel-ch"><input type="checkbox" data-msel="${Number(id)}" ${MSEL.has(Number(id)) ? "checked" : ""} aria-label="${t("Elegir", "Select")} ${esc(nombre)}"></label>${archDe(id)?.en_uso ? `<span class="uso" title="${t("Está en una pieza que todavía no se publica", "It is in a piece that has not been published yet")}">${t("En uso", "In use")}</span>` : ""}`;
function loteHtml(n) { return `<div class="lote" id="mkLote"><label class="lote-todo"><input type="checkbox" id="mkTodo"><span>${t("Seleccionar todo", "Select all")}</span></label><span id="mkN" aria-live="polite"></span><span class="sp"></span><button class="btn chico peligro" type="button" id="mkBorrar" disabled>${t("Borrar", "Delete")}</button></div>`; }
async function borrarLote(ids, usoServidor) {
  const n = ids.length; if (!n) return;
  const u = usoServidor ? usoServidor.length : ids.filter((id) => archDe(id)?.en_uso).length;
  const v = await window.preguntar({ titulo: n === 1 ? t("¿Borrar 1 archivo?", "Delete 1 file?") : t(`¿Borrar ${n} archivos?`, `Delete ${n} files?`),
    cuerpo: `<p>${t("Se borran de tu cuenta. No se puede deshacer.", "They are deleted from your account. This cannot be undone.")}</p>${u ? `<p class="aviso mal" id="loteUso">${u === 1 ? t("1 está en una pieza que todavía no se publica.", "1 is in a piece that has not been published yet.") : t(`${u} están en piezas que todavía no se publican.`, `${u} are in pieces that have not been published yet.`)} ${t("Si lo borras, esa pieza se queda sin su imagen.", "If you delete it, that piece loses its image.")}</p>` : ""}`,
    botones: [{ valor: "cancelar", texto: t("Cancelar", "Cancel") }, ...(u && u < n ? [{ valor: "libres", texto: t(`Borrar solo los ${n - u} que no se usan`, `Delete only the ${n - u} unused`) }] : []), { valor: "todo", texto: n === 1 ? t("Borrar", "Delete") : t(`Borrar los ${n}`, `Delete all ${n}`), pri: true }] });
  if (!v) return;
  try { const r = await api("archivo_borrar", { ids, ...(v === "libres" ? { solo_libres: true } : u ? { forzar: true } : {}) });
    MSEL.clear(); [D.marca, D.archivos] = [await api("marca"), (await api("archivos")).archivos]; if (!D.marca.recortes.some((x) => x.id === MK.recorte)) MK.recorte = D.marca.recortes[0]?.id || null;
    toast(r.borrados === 1 ? t("Se borró 1 archivo.", "1 file deleted.") : t(`Se borraron ${r.borrados ?? n} archivos.`, `${r.borrados ?? n} files deleted.`)); pintar(); }
  catch (x) { if (x.status === 409 && x.json?.en_uso) return borrarLote(ids, x.json.en_uso); toast(CWError.texto(x)); }
}
function vMarca() {
  const M = D.marca, k = MK, ed = M.puede_cambiar ? "" : "disabled", fs = M.fuentes || {}, fotos = (D.archivos || []).filter((f) => f.tipo === "foto" && f.url).slice(0, 24), drive = (D.cx || []).find((c) => c.canal === "drive");
  // (8-dic · N15) Siempre se ve la fuente que la cuenta tiene de verdad: si no está en la lista, se agrega (antes salía la primera
  // de la lista, y en Álvarez Barba se veía Anton en vez de Hanken Grotesk). Guardar sin tocarla la deja igual.
  const nomF = (id) => String(id || "").split("_").map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ").replace(/^Ibm /, "IBM ");
  const sel = (campo, uso) => { const ops = Object.entries(fs).filter(([, f]) => f.uso.includes(uso)); if (k[campo] && !ops.some(([id]) => id === k[campo])) ops.unshift([k[campo], { nombre: nomF(k[campo]) }]);
    return `<select class="campo" data-fuente="${campo}" ${ed} aria-label="${uso}">${ops.map(([id, f]) => `<option value="${esc(id)}" ${k[campo] === id ? "selected" : ""}>${esc(f.nombre)}</option>`).join("")}</select>`; };
  const tipoSel = (f) => (ed ? "" : `<select data-tipo="${f.id}" aria-label="${t("Tipo de archivo", "File type")}"><option value="foto" ${f.tipo === "foto" ? "selected" : ""}>${t("Foto", "Photo")}</option><option value="recorte" ${f.tipo === "recorte" ? "selected" : ""}>${t("Producto", "Product")}</option><option value="fondo" ${f.tipo === "fondo" ? "selected" : ""}>${t("Fondo", "Background")}</option></select>`);
  return marco("marca", `<div class="cab"><div><span class="mono">${t("Se usa en todas tus piezas", "Used in all your pieces")}</span><h1>${t("Tu marca", "Your brand")}</h1></div>${ed ? "" : `<div class="der"><button class="btn pri" type="button" id="mkGuardar">${t("Guardar", "Save")}</button></div>`}</div><div id="mkMsg"></div>
    <div class="cont2"><div style="display:grid;gap:14px">
      ${ed ? "" : `<div class="tarjeta"><h2 style="font-size:24px">${t("Trae todo de una vez", "Bring everything at once")}</h2><div class="zona" id="zona" style="margin-top:12px" tabindex="0" role="button" aria-label="${t("Elegir archivos, o soltar aquí una carpeta o un zip", "Choose files, or drop a folder or a zip here")}"><b>${t("Arrastra aquí una carpeta, un .zip o tus imágenes", "Drag a folder, a .zip or your images here")}</b><div class="ayuda">${t("Las clasificamos solas: logos, productos recortados, fondos y fotos. Después puedes corregir cada una. Un PNG con transparencia nunca se convierte a JPG.", "We sort them for you: logos, product cut-outs, backgrounds and photos. You can fix each one afterwards. A PNG with transparency is never converted to JPG.")}</div></div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px"><button class="btn chico" type="button" id="zCarpeta">${t("Elegir una carpeta", "Choose a folder")}</button><a class="btn chico" href="../cuenta/?volver=panel#archivos">${drive?.estado === "conectado" ? t("Google Drive: elegir carpeta", "Google Drive: choose folder") : "Google Drive"}</a>${drive?.modo === "no_disponible" ? `<span class="ayuda" style="align-self:center">${t("Drive todavía no está encendido.", "Drive is not switched on yet.")}</span>` : ""}</div>
        <div id="zCola" aria-live="polite">${colaHtml()}</div></div>`}
      ${fotosPermisoHtml()}
      <div class="tarjeta"><h2 style="font-size:24px">Logo</h2><div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:12px">${[["logo", t("Para fondo claro", "For light backgrounds"), "#fff", "var(--negro)"], ["logo_claro", t("Para fondo oscuro", "For dark backgrounds"), "var(--negro)", "#fff"]].map((l) => `<div style="background:${l[2]};color:${l[3]};border:1px solid var(--linea);border-radius:12px;padding:16px;text-align:center;min-height:120px;display:grid;place-items:center;gap:6px">${M.marca[l[0]] ? `<img src="${esc(M.marca[l[0]])}" alt="${esc(l[1])}" style="max-height:60px;max-width:100%" decoding="async">` : `<span class="ayuda" style="color:inherit;opacity:.7">${t("Sin logo", "No logo")}</span>`}<span class="mono" style="color:inherit">${l[1]}</span>${ed ? "" : `<button class="btn chico" type="button" data-logo="${l[0]}" style="color:var(--negro);background:#fff">${M.marca[l[0]] ? t("Cambiar", "Change") : t("Subir", "Upload")}</button>`}</div>`).join("")}</div><input type="file" id="mkLogo" accept="image/png,image/svg+xml,image/webp,image/jpeg" hidden></div>
      <div class="tarjeta"><h2 style="font-size:24px">${t("Colores", "Colours")}</h2><div class="col" style="margin-top:12px">${[["a", t("Principal", "Main")], ["b", t("Acento", "Accent")], ["tinta", t("Oscuro", "Dark")], ["papel", t("Claro", "Light")]].map((c) => `<label><input type="color" value="${esc(k[c[0]])}" data-mcol="${c[0]}" ${ed}><span>${c[1]}</span><code id="hex-${c[0]}">${esc(k[c[0]].toUpperCase())}</code></label>`).join("")}</div><p class="ayuda" style="margin:10px 0 0">${t("Tócalos para cambiarlos. La vista previa se actualiza sola.", "Tap to change them. The preview updates itself.")}</p></div>
      <div class="tarjeta"><h2 style="font-size:24px">${t("Plantilla y fuentes", "Template and fonts")}</h2><div class="chips" style="margin-top:12px">${[["clasica", t("Clásica (foto + texto)", "Classic (photo + text)")], ["ritmo", t("Producto protagonista", "Product hero")]].map((p) => `<button type="button" data-plant="${p[0]}" class="${k.plantilla === p[0] ? "on" : ""}" aria-pressed="${k.plantilla === p[0]}" ${ed}>${p[1]}</button>`).join("")}</div>
        ${k.plantilla === "ritmo" ? `<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin-top:12px"><label class="grupo"><span class="mono">${t("Titulares", "Headlines")}</span>${sel("titulo", "titulo")}</label><label class="grupo"><span class="mono">${t("Texto", "Body")}</span>${sel("texto", "texto")}</label><label class="grupo"><span class="mono">${t("Datos", "Data")}</span>${sel("dato", "dato")}</label></div>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin-top:10px">${[["etiqueta", t("Etiqueta de marca", "Brand label"), 24], ["web", t("Tu web (pie)", "Your site (footer)"), 40], ["sello", t("Sello (ej.: SOLO +18)", "Badge (e.g. 18+ ONLY)"), 14], ["usuario", t("Usuario (ej.: @marca)", "Handle (e.g. @brand)"), 32]].map((c) => `<label class="grupo"><span class="mono">${c[1]}</span><input class="campo" data-txt="${c[0]}" maxlength="${c[2]}" value="${esc(k[c[0]])}" ${ed}></label>`).join("")}</div>` : `<p class="ayuda" style="margin:10px 0 0">${t("La plantilla clásica usa tus fotos con un titular encima. Para que tu producto recortado sea el protagonista, elige la otra.", "The classic template uses your photos with a headline on top. To make your product cut-out the hero, pick the other one.")}</p>`}</div>
      ${ed || !M.fondos.length ? "" : loteHtml()}
      ${M.recortes.length ? `<div class="tarjeta" id="recLinea"><div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap"><span class="mono">${t("Productos recortados", "Product cut-outs")} · ${M.recortes.length}</span>${M.recortes.slice(0, 12).map((p) => `<button type="button" data-rec="${p.id}" class="rec-mini" title="${esc(nomArch(p.id, p.titulo))}" aria-label="${esc(nomArch(p.id, p.titulo))}" aria-pressed="${k.recorte === p.id}" style="width:44px;height:44px;padding:2px;border-radius:8px;border:1px solid var(--linea);background:#fff;cursor:pointer;${k.recorte === p.id ? "outline:2px solid var(--negro)" : ""}"><img src="${esc(p.url || "")}" alt="" loading="lazy" decoding="async" style="width:100%;height:100%;object-fit:contain"></button>`).join("")}</div></div>` : ""}
      <div class="tarjeta"><h2 style="font-size:24px">${t("Fondos y texturas", "Backgrounds and textures")}</h2>${M.fondos.length ? `<div class="act-l">${M.fondos.map((f) => `<figure style="background:none"><img src="${esc(f.url || "")}" alt="${esc(nomArch(f.id, f.titulo))}" style="border-radius:8px;object-fit:cover;width:100%" loading="lazy" decoding="async"><figcaption title="${esc(f.titulo)}">${esc(nomArch(f.id, f.titulo))}</figcaption>${ed ? "" : casilla(f.id, nomArch(f.id, f.titulo))}</figure>`).join("")}</div>` : `<div class="vacio" style="margin-top:10px">${t("Texturas, pintura, papel, madera: lo que va detrás de tu producto. Sube una imagen y elige «Fondo».", "Textures, paint, paper, wood: what goes behind your product. Upload an image and choose “Background”.")}</div>`}<p class="ayuda" style="margin:10px 0 0">${t(`Fotos de ambiente en tu cuenta: ${M.fotos}.`, `Lifestyle photos in your account: ${M.fotos}.`)}</p></div>
    </div>
    <div class="pega"><div class="tarjeta"><span class="mono">${t("Vista previa en vivo", "Live preview")}</span><div class="vistareal" id="vista" style="margin-top:10px"><div class="vel"><span class="cargando"></span></div></div>
      <div class="chips" style="margin-top:10px">${[["a", t("Principal", "Main")], ["b", t("Acento", "Accent")], ["tinta", t("Oscuro", "Dark")], ["papel", t("Claro", "Light")]].map((c) => `<button type="button" data-fondo="${c[0]}" class="${k.fondo === c[0] ? "on" : ""}" aria-pressed="${k.fondo === c[0]}">${c[1]}</button>`).join("")}</div>
      <p class="ayuda" style="margin:10px 0 0">${t("Esta imagen la arma el mismo código que hace tus piezas: lo que ves es lo que sale. Los cambios no se guardan hasta que toques «Guardar».", "This image is made by the same code that makes your pieces: what you see is what goes out. Changes are not saved until you tap “Save”.")}</p></div></div></div>`);
}
const colaHtml = () => (cola.length ? `<table class="tbl" style="margin-top:12px"><tr><th>${t("Archivo", "File")}</th><th>${t("Lo guardamos como", "Saved as")}</th></tr>${cola.map((c) => `<tr><td><code>${esc(c.nombre)}</code></td><td>${c.estado === "subiendo" ? `<span class="cargando"></span>` : c.estado === "mal" ? `<span class="pill mal">${esc(c.error)}</span>` : `<span class="pill ok">${esc({ logo: t("Logo (fondo claro)", "Logo (light bg)"), logo_claro: t("Logo (fondo oscuro)", "Logo (dark bg)"), recorte: t("Producto recortado · PNG intacto", "Product cut-out · PNG untouched"), fondo: t("Fondo / textura", "Background / texture"), foto: t("Foto", "Photo") }[c.tipo])}</span>`}</td></tr>`).join("")}</table>` : "");
function vistaPrevia() {
  clearTimeout(vistaT); const caja = $("#vista"); if (!caja) return; if (!$(".vel", caja)) caja.insertAdjacentHTML("beforeend", `<div class="vel"><span class="cargando"></span></div>`);
  vistaT = setTimeout(async () => { const mi = ++vistaN, k = MK;
    try { const r = await api("marca_vista", { marca: { colores_marca: { principal: k.a, acento: k.b }, estilo: k.plantilla === "ritmo" ? estiloDe(k) : null }, diseno: "producto", fondo: k.fondo, recorte_id: k.recorte, titular: t("Así se ve tu marca.", "This is your brand.") });
      if (mi !== vistaN || !$("#vista")) return; $("#vista").innerHTML = `<img src="${esc(r.imagen)}" alt="${t("Vista previa de una publicación con tu marca", "Preview of a post in your brand")}" loading="lazy" decoding="async">`; }
    catch (x) { if (mi === vistaN && $("#vista")) $("#vista").innerHTML = `<p class="ayuda" style="padding:16px;text-align:center">${esc(CWError.texto(x))}</p>`; } }, 500);
}
// --- Subir muchos archivos de una vez: se clasifican solos (y después se corrigen uno por uno).
const esImagen = (n) => /\.(png|jpe?g|webp|svg)$/i.test(n);
function clasificar(nombre) { const n = nombre.toLowerCase().split("/").pop(); if (/logo|isotipo|marca[-_ ]?de[-_ ]?agua/.test(n)) return /white|blanc|claro|light|negativ/.test(n) ? "logo_claro" : "logo"; if (/fondo|paint|pintura|textur|background|\bbg\b|patron|pattern/.test(n)) return "fondo"; return null; }
async function leerZip(archivo) {   // un .zip sin bibliotecas: directorio central + DecompressionStream (deflate crudo)
  const b = new Uint8Array(await archivo.arrayBuffer()), v = new DataView(b.buffer), out = [];
  let fin = -1; for (let i = b.length - 22; i >= Math.max(0, b.length - 66000); i--) if (v.getUint32(i, true) === 0x06054b50) { fin = i; break; }
  if (fin < 0) throw new Error(t("Ese .zip no se pudo abrir.", "That .zip could not be opened."));
  let p = v.getUint32(fin + 16, true); const n = v.getUint16(fin + 10, true);
  for (let i = 0; i < n && out.length < 60; i++) {
    if (v.getUint32(p, true) !== 0x02014b50) break;
    const met = v.getUint16(p + 10, true), tam = v.getUint32(p + 20, true), real = v.getUint32(p + 24, true), ln = v.getUint16(p + 28, true), le = v.getUint16(p + 30, true), lc = v.getUint16(p + 32, true), loc = v.getUint32(p + 42, true);
    const nombre = new TextDecoder().decode(b.subarray(p + 46, p + 46 + ln)); p += 46 + ln + le + lc;
    if (nombre.endsWith("/") || /(^|\/)(\.|__MACOSX)/.test(nombre) || !esImagen(nombre) || real > 12_000_000) continue;
    const ini = loc + 30 + v.getUint16(loc + 26, true) + v.getUint16(loc + 28, true), crudo = b.subarray(ini, ini + tam);
    let datos; if (met === 0) datos = crudo; else if (met === 8 && typeof DecompressionStream === "function") datos = new Uint8Array(await new Response(new Blob([crudo]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).arrayBuffer()); else continue;
    const ext = nombre.split(".").pop().toLowerCase(); out.push(new File([datos], nombre, { type: ext === "png" ? "image/png" : ext === "webp" ? "image/webp" : ext === "svg" ? "image/svg+xml" : "image/jpeg" }));
  }
  return out;
}
async function deSoltar(dt) {   // carpetas arrastradas: se recorren enteras
  const items = [...(dt.items || [])].map((i) => i.webkitGetAsEntry && i.webkitGetAsEntry()).filter(Boolean); if (!items.length) return [...(dt.files || [])];
  const out = []; const andar = async (e, ruta) => { if (out.length > 80) return; if (e.isFile) { const f = await new Promise((ok, mal) => e.file(ok, mal)); out.push(new File([f], ruta + f.name, { type: f.type })); } else if (e.isDirectory) { const r = e.createReader(); for (;;) { const hijos = await new Promise((ok, mal) => r.readEntries(ok, mal)); if (!hijos.length) break; for (const h of hijos) await andar(h, ruta + e.name + "/"); } } };
  for (const e of items) await andar(e, ""); return out;
}
async function subirVarios(lista) {
  let archivos = []; for (const f of lista) { if (/\.zip$/i.test(f.name)) { try { archivos.push(...await leerZip(f)); } catch (x) { toast(CWError.texto(x)); } } else if (esImagen(f.name) || f.type.startsWith("image/")) archivos.push(f); }
  archivos = archivos.slice(0, 60); if (!archivos.length) return toast(t("No encontramos imágenes ahí (PNG, JPG, WebP o SVG).", "We found no images there (PNG, JPG, WebP or SVG)."));
  cola = archivos.map((f) => ({ nombre: f.name.split("/").pop(), estado: "subiendo", tipo: null })); const pinta = () => { const z = $("#zCola"); if (z) z.innerHTML = colaHtml(); }; pinta();
  for (const [i, f] of archivos.entries()) {
    const c = cola[i]; let tipo = clasificar(f.name);
    try {
      if (tipo === "logo" || tipo === "logo_claro") { const l = await CWImagenes.logo(f); await api("marca_estilo", { [tipo]: l.datos }); }
      else { if (/svg/.test(f.type)) throw new Error(t("Un SVG solo sirve como logo", "An SVG only works as a logo")); const a = await CWImagenes.archivo(f); tipo = a.tipo === "recorte" ? "recorte" : tipo === "fondo" ? "fondo" : "foto"; await api("archivo_subir", { nombre: c.nombre, datos: a.datos, tipo }); }
      c.estado = "ok"; c.tipo = tipo;
    } catch (x) { c.estado = "mal"; c.error = CWError.texto(x).slice(0, 80); if (x.json?.limite) { for (const r of cola.slice(i + 1)) { r.estado = "mal"; r.error = t("sin espacio", "no space"); } pinta(); break; } }
    pinta();
  }
  const ok = cola.filter((c) => c.estado === "ok").length; MED.campos++;
  try { [D.marca, D.archivos] = [await api("marca"), (await api("archivos")).archivos]; if (!MK.recorte) MK.recorte = D.marca.recortes[0]?.id || null; } catch (x) { /* se ve al recargar */ }
  toast(t(`${ok} de ${cola.length} archivos guardados. Revisa cómo los clasificamos.`, `${ok} of ${cola.length} files saved. Check how we sorted them.`)); pintar();
}

// ============================== Canales, flujo y estado ==============================
function vCanales() {
  const cx = D.cx || [], IC = canalIco, E = { conectado: [t("Conectado", "Connected"), "ok"], pendiente: [t("En proceso", "In progress"), "pend"], error: [t("Hay que revisarlo", "Needs attention"), "mal"], sin_conectar: [t("Sin conectar", "Not connected"), ""], no_disponible: [t("Todavía no", "Not yet"), ""], demo: [t("Demostración", "Demo"), "demo"] };
  return marco("canales", `<div class="cab"><div><span class="mono">${t("Por dónde responde y publica", "Where it answers and publishes")}</span><h1>${t("Canales", "Channels")}</h1></div></div>
    ${D.ventana ? `<div class="proa entra" style="border-color:var(--naranja)"><div class="ic" aria-hidden="true">${Piezas.ico("candado")}</div><div><b>${t("Tu ventana segura sigue abierta", "Your secure window is still open")}</b><span class="ayuda">${t("Puedes reabrirla para pegar tus datos de Meta.", "You can reopen it to paste your Meta details.")}</span></div><a class="btn pri chico" href="../cuenta/?volver=panel#conexiones">${t("Reabrir", "Reopen")}</a></div>` : ""}
    <div class="tarjeta">${cx.map((c) => `<div class="fila-c"><span class="ic" aria-hidden="true">${IC(c.canal)}</span><div><b>${esc(ud(c.nombre))}</b> <span class="pill ${(E[c.estado] || ["", ""])[1]}">${esc((E[c.estado] || [c.estado])[0])}</span><div class="ayuda">${esc(ud(c.detalle || c.nota || ""))}</div></div>${c.estado !== "conectado" && c.estado !== "demo" && c.accion && puede() && c.modo !== "no_disponible" ? `<a class="btn pri chico" href="../cuenta/?volver=panel#conexiones">${c.estado === "pendiente" ? t("Ver cómo va", "See progress") : t("Conectar", "Connect")}</a>` : ""}</div>`).join("")}</div>
    <p class="ayuda">${t("Conectar se hace en una ventana protegida de tu cuenta: te llevamos y, al terminar, vuelves aquí. La clave nunca se pega en un chat.", "Connecting happens in a protected window of your account: we take you there and bring you back. The key is never pasted in a chat.")}</p>
    <div class="proa" style="margin-top:14px"><div class="ic" aria-hidden="true">${Piezas.ico("robot")}</div><div><b>${t("¿Quieres que tu IA te ayude?", "Want your AI to help?")}</b><span class="ayuda">${t("Te guía paso a paso y te manda el enlace seguro. La clave la pegas tú; la IA nunca la ve.", "It guides you step by step and sends the secure link. You paste the key; the AI never sees it.")}</span></div><a class="btn chico" href="#/arranque/ia">${t("Conectar mi IA", "Connect my AI")}</a></div>`);
}
let FL = null;
function vFlujo() {
  const p = FL?.propuesta, c = p?.cantidades || {};
  return marco("flujo", `<div class="cab"><div><span class="mono">${t("Sin empezar de cero", "No starting from scratch")}</span><h1>${t("Trae tu flujo actual", "Bring your current workflow")}</h1></div></div>
    <div class="cont2"><form class="tarjeta" id="fFlujo"><p style="margin-top:0">${t("Pega aquí cómo publicas hoy: las instrucciones de tu tarea automática, tu calendario o tus notas. Lo convertimos en tu semana para que la revises. No se guarda nada hasta que tú lo digas.", "Paste how you publish today: the instructions of your automation, your calendar or your notes. We turn it into your week for you to review. Nothing is saved until you say so.")}</p>
        <label for="flTexto" hidden>${t("Cómo publicas hoy", "How you publish today")}</label><textarea class="campo" id="flTexto" rows="10" maxlength="12000" placeholder="${t("Ej.: cada sábado preparo 21 posts (09:00, 13:00, 19:00) y stories a las 08:30, 13:15 y 19:15…", "E.g.: every Saturday I prepare 21 posts (9:00, 13:00, 19:00) and stories at 8:30, 13:15 and 19:15…")}" ${puede() ? "" : "disabled"}>${esc(FL?.texto || "")}</textarea>
        <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:12px"><button class="btn pri" type="submit" id="flLeer" ${puede() ? "" : "disabled"}>${t("Leer mi rutina", "Read my routine")}</button></div>
        <p class="ayuda">${t("Si pegas una clave por error, la quitamos antes de leer.", "If you paste a key by mistake, we remove it before reading.")}</p><div id="flMsg"></div></form>
      <div>${p ? `<div class="tarjeta entra"><span class="mono">${t("Esto entendimos", "This is what we understood")}</span><p><b>${esc(FL.resumen)}</b></p>
        <table class="tbl">${c.posts_semana != null ? `<tr><td>${t("Publicaciones", "Posts")}</td><td><b>${c.posts_semana}</b>${p.horas?.posts?.length ? ` · ${esc(p.horas.posts.join(", "))}` : ""}</td></tr>` : ""}${c.historias_dia != null ? `<tr><td>${t("Historias", "Stories")}</td><td><b>${c.historias_dia}</b> ${t("al día", "a day")}${c.historias_finde != null ? ` · <b>${c.historias_finde}</b> ${t("vie–dom", "Fri–Sun")}` : ""}</td></tr>` : ""}${c.reels_semana != null ? `<tr><td>Reels</td><td><b>${c.reels_semana}</b></td></tr>` : ""}${p.mezcla ? `<tr><td>${t("Mezcla", "Mix")}</td><td>${esc(Object.entries(p.mezcla).map(([a, b]) => `${a} ${b}`).join(" · "))}</td></tr>` : ""}${p.tono ? `<tr><td>${t("Tono", "Tone")}</td><td>${esc(p.tono)}</td></tr>` : ""}${p.nunca_decir?.length ? `<tr><td>${t("Nunca decir", "Never say")}</td><td>${esc(p.nunca_decir.join(" · "))}</td></tr>` : ""}${p.cierre ? `<tr><td>${t("Plazo", "Deadline")}</td><td>${t("sí", "yes")}${p.cierre.reservas ? ` · ${t("con reservas", "with backups")}` : ""}</td></tr>` : ""}</table>
        ${(FL.recortado_por_el_plan || []).map((x) => `<p class="aviso info">${t("Tu plan no llega a tanto: ", "Your plan does not go that far: ")}${esc(x)}</p>`).join("")}${(FL.no_se_hace_igual || []).map((x) => `<p class="aviso info">${t("No se hace igual: ", "Not done the same way: ")}${esc(x)}</p>`).join("")}
        <button class="btn pri" type="button" id="flAplicar">${t("Aplicar a «Tu semana»", "Apply to “Your week”")}</button></div>` : `<div class="vacio"><b>${t("Aquí verás tu semana armada", "Your week will appear here")}</b><br>${t("Cantidades, horarios, mezcla, plazo y lo que no hacemos igual, dicho claro.", "Quantities, times, mix, deadline and what we do differently, stated plainly.")}</div>`}</div></div>`);
}
function vEstado() {
  const e = D.estado, E = { conectado: "ok", pendiente: "pend", error: "mal", demo: "demo" };
  // (8-dic · N15) Una cuenta de demostración no publica a propósito: se dice así, sin el «!» rojo.
  const demo = !e.publica && (e.demo === true || D.inicio?.cuenta?.modo_demo === true);
  return marco("estado", `<div class="cab"><div><span class="mono">${t("Siempre sabes qué pasa", "You always know what is happening")}</span><h1>${t("Estado", "Status")}</h1></div></div>
    <div class="cifras"><div class="cifra"><b style="color:${e.publica ? "var(--verde-o)" : demo ? "var(--gris)" : "var(--rojo)"}">${e.publica ? "✓" : demo ? "—" : "!"}</b><span>${e.publica ? t("Publicando con normalidad", "Publishing normally") : demo ? t("Demostración: no se publica", "Demo: nothing is published") : t("No se está publicando", "Not publishing")}</span></div><div class="cifra"><b>${e.proximas.length}</b><span>${t("listas para salir", "ready to go out")}</span></div><div class="cifra"><b>${e.reservas}</b><span>${t("reservas guardadas", "backups saved")}</span></div><div class="cifra"><b>${e.no_salieron.length}</b><span>${t("no salieron", "did not go out")}</span></div></div>
    ${e.por_que_no ? `<div class="aviso info" style="margin-top:14px">${esc(ud(e.por_que_no))}</div>` : ""}
    ${(() => { const cs = e.canales || [], ok = cs.filter((c) => c.estado === "conectado"), mal = cs.filter((c) => c.estado === "error"), dm = cs.filter((c) => c.estado === "demo");   // (N14) la lista de canales vive en «Canales»: aquí, una línea. (N15) En modo demo, cuántos son de demostración.
      return `<a class="estado-canales ${mal.length ? "mal" : ""}" href="#/canales"><span class="ic" aria-hidden="true">${Piezas.ico("enchufe")}</span><span><b>${mal.length ? t(`Revisa ${mal.map((c) => c.nombre).join(" y ")}`, `Check ${mal.map((c) => c.nombre).join(" and ")}`) : dm.length && !ok.length ? t(`${dm.length} canales de demostración`, `${dm.length} demo channels`) : t(`${ok.length} de ${cs.length} canales conectados`, `${ok.length} of ${cs.length} channels connected`)}</b>${ok.length || dm.length ? ` · ${esc((ok.length ? ok : dm).map((c) => ud(c.nombre)).join(", "))}` : ""}</span><span class="estado-ver">${t("Ver canales", "See channels")} →</span></a>`; })()}
    <div class="rej2"><div class="tarjeta"><h2 style="font-size:24px">${t("Lo que no salió", "What did not go out")}</h2>${e.no_salieron.length ? e.no_salieron.map((p) => `<div class="proa" style="box-shadow:none;margin-top:10px"><div class="ic" style="background:#FDE8EA" aria-hidden="true">!</div><div><b>${esc(p.titulo)}</b><span class="ayuda">${esc(ud(p.por_que))}</span></div></div>`).join("") : `<div class="vacio" style="margin-top:10px"><b>${t("Nada falló", "Nothing failed")}</b><br>${t("Si algo no sale, aquí te decimos por qué y qué hacer, en palabras simples.", "If something does not go out, we tell you why and what to do, in plain words.")}</div>`}</div>
<div class="tarjeta"><h2 style="font-size:24px">${t("Lo próximo que sale", "Going out next")}</h2>${e.proximas.length ? `<table class="tbl" style="margin-top:8px">${e.proximas.map((p) => `<tr><td><b>${esc(p.titulo)}</b></td><td style="white-space:nowrap">${esc(diaCorto(diaQ(p.cuando)))} · ${esc(horaQ(p.cuando))}</td></tr>`).join("")}</table>` : `<div class="vacio" style="margin-top:10px">${t("Todavía no hay nada aprobado. Cuando apruebes, aquí verás qué sale y cuándo.", "Nothing approved yet. Once you approve, you will see what goes out and when.")}</div>`}</div></div>`);
}

// ============================== Enrutador ==============================
const vEntrar = () => `<div class="vacio" style="margin:60px auto;max-width:520px"><h1 style="font-size:40px;color:var(--negro)">${t("Ingresa a tu cuenta", "Sign in to your account")}</h1><p>${t("Para entrar a Studio, ingresa con tu correo. Te traemos de vuelta aquí.", "To open Studio, sign in with your email. We bring you back here.")}</p><a class="btn pri" href="../cuenta/?volver=panel">${t("Ingresar", "Sign in")}</a></div>`;
// Fase 11.1 · Una cuenta que todavía no terminó su alta (datos del negocio y condiciones) no puede armar piezas ni leer su web
// desde aquí: en vez de dejarla chocar en el paso 1, se le dice qué falta y se la lleva.
const vAlta = () => `<div class="vacio" style="margin:60px auto;max-width:560px"><span class="mono">${t("Antes de empezar", "Before you start")}</span><h1 style="font-size:40px;color:var(--negro);margin-top:8px">${t("Termina tu alta", "Finish your setup")}</h1><p>${t("Son unos 10 minutos: los datos de tu negocio y las condiciones del servicio. Después armamos tus primeras piezas aquí.", "It takes about 10 minutes: your business details and the service terms. Then we prepare your first pieces here.")}</p><div id="altaMsg"></div>${D.inicio?.usuario?.rol === "dueno" && D.inicio?.usuario?.via === "sesion" ? `<button class="btn pri" type="button" id="irAlta">${t("Ir a mi alta", "Go to my setup")}</button>` : `<p class="ayuda">${t("El alta la termina la persona dueña de la cuenta, entrando con su correo.", "Setup is finished by the account owner, signing in with their email.")}</p>`} <a class="btn" href="../cuenta/">${t("Volver a mi cuenta", "Back to my account")}</a></div>`;
async function pintar() {
  // (Fase 5) Un aviso del celular llega como «#/aprobar?pz=ID»: se abre esa pieza en grande y la dirección queda limpia.
  { const mp = (location.hash || "").match(/^#\/aprobar\?pz=(\d+)/); if (mp) { pzSel = Number(mp[1]); history.replaceState(null, "", "#/aprobar"); } }
  const r = location.hash || "#/", app = $("#app"), ma = r.match(/^#\/arranque\/(\d|ia)/), v = (r.match(/^#\/(\w+)/) || [])[1] || "";
  try {
    if (!listo) return;   // todavía no se sabe si hay sesión: el arranque de abajo vuelve a pintar
    if (!TOKEN && !sesion) { app.innerHTML = vEntrar(); return; }
    if (!D.inicio) {
      if (!D.arr) traerArranque().catch(() => { /* si falla, se vuelve a pedir abajo y ahí se avisa */ });   // (Fase 9) sale junto con «inicio», no después
      const ini = await unaVez("inicio", () => api("inicio"));
      if (!D.inicio) { D.inicio = ini; D.cx = D.inicio.conexiones; window.Usted?.poner(D.inicio.cuenta?.trato); $("#cuentaNombre").textContent = D.inicio.cuenta.nombre; pintarCredChip(); montarCampana(); iniciarMarcas(); window.__dwCrearAgente?.(); }
    }
    if (D.inicio.cuenta?.etapa === "alta") {
      app.innerHTML = vAlta(); app.dataset.v = "alta"; PANTALLA = "alta";
      if ($("#irAlta")) $("#irAlta").onclick = async (e) => { const fin = ocupado(e.currentTarget, t("Abriendo…", "Opening…")); try { const x = await api("alta_enlace"); location.href = "../alta/" + new URL(x.alta).hash; } catch (err) { fin(); $("#altaMsg").innerHTML = `<div class="aviso mal" role="alert">${esc(CWError.texto(err))}</div>`; } };
      return;
    }
    if (!D.arr) await traerArranque();
    // Fase 11B · 8a: la pantalla «Mercado» solo existe para las cuentas que la tienen (se pregunta una vez).
    if (D.merc === undefined && typeof Mercado !== "undefined") { D.merc = null; D.mercP = Mercado.sondear(); if (v === "mercado") await D.mercP; else D.mercP.then((x) => { if (x.activo) pintar(); }); }
    // (7-dic) Un segundo pintado (p. ej. al llegar las marcas) mientras se pregunta por el Mercado espera esa respuesta: antes
    // mandaba a Inicio a quien abría Studio directo en #/mercado en una cuenta con varias marcas.
    else if (D.merc === null && D.mercP && v === "mercado") await D.mercP;
    // (E5b, 10-dic) «Competencia» solo existe en la cuenta que la tiene encendida (se pregunta una vez, como Mercado).
    if (D.comp === undefined && typeof Competencia !== "undefined") { D.comp = null; D.compP = Competencia.sondear().then((x) => (D.comp = x)); if (v === "competencia") await D.compP; else D.compP.then((x) => { if (x.activo) pintar(); }); }
    else if (D.comp === null && D.compP && v === "competencia") await D.compP;
    if (!ma && !["inicio", "aprobar", "crear", "semana", "marca", "canales", "flujo", "estado", ...(typeof Ads !== "undefined" ? ["ads"] : []), ...(typeof Produccion !== "undefined" ? ["produccion"] : []), ...(D.merc?.activo ? ["mercado"] : []), ...(D.comp?.activo ? ["competencia"] : [])].includes(v)) return ir(!D.arr.terminado && puede() && !(D.arr.pasos || []).every((p) => p.hecho) ? `#/arranque/${D.arr.paso}` : "#/inicio");
    if (ma) {
      if (!MED.inicio) { MED.inicio = Date.now(); MED.clics = 0; MED.campos = 0; }
      const n = ma[1] === "ia" ? 0 : Math.min(6, Math.max(1, Number(ma[1])));
      if (n === 5) { const c = await api("conexiones"); D.cx = c.conexiones; D.ventana = c.ventana_segura || null; D.arr = await api("arranque"); if (D.arr.canal_conectado) hito("canal"); }
      if (n === 6 && !D.semana) D.semana = await api("semana");
      app.innerHTML = n ? vArranque(n) : vArranqueIA(); enlazarArranque(n);
      if (n === 4) { if ((D.arr.muestras || []).length && !D.arr.muestras_preparando) hito("piezas"); else esperarMuestras(); }
      if (n && n !== D.arr.paso && puede()) api("arranque_guardar", { paso: n }).then((x) => { D.arr.paso = x.paso; }).catch(() => {});
    } else {
      if (app.dataset.v !== v) app.innerHTML = cargandoV(v);
      const entra = app.dataset.v !== v;
      if (v === "inicio" || v === "aprobar") { const nuevo = !D.posts || entra;
        if (!D.posts) await postsAlEntrar(); else if (entra) alDia(v, "posts", cargarPosts, () => [D.todos, D.cierre, D.horas]);
        if (v === "inicio" && entra && Date.now() - arrEn > 15000) alDia("inicio", "arr", pedirArranque, () => D.arr);   // la lista «Tu arranque» se pone al día sin frenar el Inicio
        if (nuevo && v === "aprobar" && typeof Cambio !== "undefined") Cambio.alEntrar(D.posts).then((c) => { if (c) cargarPosts().then(() => pintar()); }); }
      if (v === "semana" && (!D.semana || app.dataset.v !== v)) { D.semana = await api("semana"); SM = semDe(D.semana); }
      if (v === "marca" && (!D.marca || app.dataset.v !== v)) { const [m, a, c, fp] = await Promise.all([api("marca"), api("archivos"), api("conexiones"), api("fotos_permiso").catch(() => null)]); D.fotos = fp; D.marca = m; D.archivos = a.archivos; D.cx = c.conexiones; MK = marcaDe(m); }
      // Lo aprendido no frena el inicio: si hay que recalcularlo (una vez cada 12 horas) tarda unos segundos; llega después.
      if (v === "inicio" && D.gustos === undefined) { D.gustos = "cargando"; mercadoApi({ accion: "gustos" }).then((r) => r.gustos ?? null).catch(() => null).then((g) => { D.gustos = g; if (location.hash.startsWith("#/inicio") || !location.hash) pintar(); }); }
      if (v === "canales") { if (!D.cxEn) await unaVez("cx", pedirCanales); else if (entra) alDia("canales", "cx", pedirCanales, () => [D.cx, D.ventana]); }
      if (v === "estado") { if (!D.estado) await unaVez("estado", pedirEstado); else if (entra) alDia("estado", "estado", pedirEstado, () => D.estado); }
      if (v === "mercado") await Mercado.cargar();
      if (v === "competencia") { if (D.compVisto && entra) await Competencia.cargar(); D.compVisto = true; }
      if (v === "crear") await Crear.cargar();
      if (v === "ads") { if (!Ads.datos()) await unaVez("ads", Ads.cargar); else if (entra) alDia("ads", "ads", Ads.cargar, () => Ads.datos()); }
      if (v === "produccion") { if (!Produccion.datos()) await unaVez("prod", Produccion.cargar); else if (entra) alDia("produccion", "prod", Produccion.cargar, () => Produccion.datos()); }
      // (4-dic · Fase 4) Si mientras se cargaba se cambió de pantalla, este pintado ya no vale: lo hace el de la pantalla nueva.
      if ((location.hash || "#/") !== r) return;
      const y = window.scrollY, misma = app.dataset.v === v;
      ponerHtml(app, { inicio: vInicio, aprobar: vAprobar, crear: () => Crear.vista(), semana: vSemana, marca: vMarca, canales: vCanales, flujo: vFlujo, estado: vEstado, mercado: () => Mercado.vista(), ads: () => Ads.vista(), competencia: () => Competencia.vista(), produccion: () => Produccion.vista() }[v](), misma);
      if (misma) window.scrollTo(0, y); else window.scrollTo(0, 0);
      if (v === "mercado") Mercado.enlazar(); else if (v === "crear") Crear.enlazar(); else if (v === "ads") Ads.enlazar(); else if (v === "competencia") Competencia.enlazar(); else if (v === "produccion") Produccion.enlazar(); else enlazar(v); if (v === "marca") vistaPrevia();
    }
    app.dataset.v = ma ? "arranque" : v; PANTALLA = ma ? "arranque" : v; pintarMedidor();
  } catch (x) {
    if (x.status === 401) { app.innerHTML = vEntrar(); return; }
    // Lo que no cargó se pide otra vez al reintentar: se olvida la pantalla a medias y, si falló el inicio, también el inicio.
    app.dataset.v = ""; if (!D.inicio?.cuenta || !D.inicio?.usuario) D.inicio = null; if (D.arr && !Array.isArray(D.arr.pasos)) D.arr = null;
    for (const k of ["marca", "semana", "estado", "posts"]) if (v === k || (k === "posts" && (v === "inicio" || v === "aprobar"))) D[k] = null;
    if (v === "canales") D.cxEn = 0;
    try { app.innerHTML = fallo(v, x); } catch (y) { app.innerHTML = `<div class="vacio no-cargo" role="alert" style="margin:40px auto;max-width:520px"><b>${t("No pudimos cargar Studio", "We could not load Studio")}</b><br>${esc(CWError.texto(x))}<br><button class="btn pri" type="button" id="reintentar" style="margin-top:14px">${t("Reintentar", "Try again")}</button></div>`; }
    const rb = $("#reintentar"); if (rb) rb.onclick = () => { rb.disabled = true; pintar(); };
  }
}
let PANTALLA = "inicio", listo = false;

function enlazarArranque(n) {
  const A = D.arr, msg = (tx, c = "mal") => { const m = $("#mMsg") || $("#aRes"); if (m) m.innerHTML = `<div class="aviso ${c}" role="alert">${esc(tx)}</div>`; };
  const sig = $("#aSig");
  if (n === 0) { const b = $("#iaCopiar"); if (b) b.onclick = async () => { try { await navigator.clipboard.writeText($("#iaDir").textContent); toast(t("Copiada", "Copied")); } catch (e) { toast($("#iaDir").textContent); } }; return; }
  if (n === 1) {
    $("#fWeb").onsubmit = async (e) => { e.preventDefault(); const url = $("#aWeb").value.trim(); if (!url) return $("#aWeb").focus();
      const pasos = [t("Abriendo tu web", "Opening your website"), t("Buscando tu logo y tus colores", "Finding your logo and colours"), t("Leyendo productos y precios", "Reading products and prices"), t("Entendiendo tu tono", "Understanding your tone")];
      $("#aRes").innerHTML = `<div class="leyendo">${pasos.map((p, i) => `<div id="ly${i}" class="${i ? "" : "act"}">${p}</div>`).join("")}</div>`; $("#aLeer").disabled = true;
      let i = 0; const tic = setInterval(() => { if (i < pasos.length - 1) { $("#ly" + i).className = "ok"; i++; $("#ly" + i).className = "act"; } }, 4500);
      try { D.arr = await api("arranque_web", { url }); clearInterval(tic); arrTmp.logo = null; arrTmp.fotos = null; hito("web"); pintar(); } catch (x) { clearInterval(tic); $("#aLeer").disabled = false; $("#aRes").innerHTML = `<div class="aviso mal" role="alert">${esc(CWError.texto(x))}</div>`; } };
    $("#aSin").onclick = () => { arrTmp.sinWeb = true; $("#fSin").hidden = false; $("#sQue").focus(); };
    $("#fSin").onsubmit = async (e) => { e.preventDefault(); const fin = ocupado(e.submitter, ""); try { D.arr = await api("arranque_guardar", { sin_web: true, negocio: { que_vende: $("#sQue").value, donde: $("#sDonde").value, tono: $("#sTono").value }, paso: 2 }); hito("web"); ir("#/arranque/2"); } catch (x) { fin(); toast(CWError.texto(x)); } };
    sig.onclick = () => ir("#/arranque/2");
  }
  if (n === 2) { $$("[data-obj]").forEach((b) => (b.onclick = async () => { A.objetivo = b.dataset.obj; pintar(); try { await api("arranque_guardar", { objetivo: b.dataset.obj }); } catch (x) { toast(CWError.texto(x)); } })); sig.onclick = () => ir(A.adn || A.marca.logo || A.marca.colores ? "#/arranque/3" : "#/arranque/3"); }
  if (n === 3) {
    $$("[data-logo]").forEach((b) => (b.onclick = () => { arrTmp.logo = b.dataset.logo; $$("[data-logo]").forEach((x) => x.classList.toggle("on", x === b)); }));
    $("#mSubir").onclick = () => $("#mArch").click();
    $("#mArch").onchange = async (e) => { const f = e.target.files[0]; e.target.value = ""; if (!f) return; try { const l = await CWImagenes.logo(f); arrTmp.logo = l.datos; $$("[data-logo]").forEach((x) => x.classList.remove("on")); $("#mSubir").innerHTML = `<img src="${esc(l.datos)}" alt="logo" decoding="async">`; $("#mSubir").classList.add("on"); MED.campos++; } catch (x) { $("#mLogoNota").textContent = CWError.texto(x); } };
    for (const [c, h] of [["#mC1", "#mH1"], ["#mC2", "#mH2"]]) $(c).addEventListener("input", () => { $(h).textContent = $(c).value.toUpperCase(); });
    $$("[data-color]").forEach((b) => (b.onclick = () => { $("#mC1").value = b.dataset.color; $("#mH1").textContent = b.dataset.color.toUpperCase(); }));
    $$("[data-foto]").forEach((c) => c.addEventListener("change", () => { arrTmp.fotos = $$("[data-foto]:checked").map((x) => x.dataset.foto); }));
    sig.onclick = async () => { const fin = ocupado(sig, t("Guardando tu marca…", "Saving your brand…"));
      try { const r = await api("arranque_marca", { nombre: $("#mNombre").value, colores: { principal: $("#mC1").value, acento: $("#mC2").value }, ...(arrTmp.logo ? { logo: arrTmp.logo } : {}), fotos: arrTmp.fotos || [], ...($("#mBase") ? { base: $("#mBase").value } : {}) });
        D.arr = r; D.marca = null; D.inicio.cuenta.nombre = r.marca.nombre; $("#cuentaNombre").textContent = r.marca.nombre; (r.avisos || []).forEach((a) => toast(a));
        api("arranque_muestras").then((x) => { D.arr = x; if (/^#\/arranque\/4/.test(location.hash) && (x.muestras || []).length) pintar(); }).catch(() => {});
        ir("#/arranque/4"); } catch (x) { fin(); msg(CWError.texto(x)); } };
  }
  if (n === 4) sig.onclick = () => ir("#/arranque/5");
  if (n === 5) sig.onclick = () => ir("#/arranque/6");
  if (n === 6) {
    $$("[data-sem]").forEach((b) => (b.onclick = () => { arrTmp.sem = b.dataset.sem; arrTmp.reservas = !!$("#aRes6")?.checked; pintar(); }));
    sig.onclick = async () => { const fin = ocupado(sig, ""), mx = D.semana.max || {}, res = !!$("#aRes6")?.checked;
      // Sin contenido semanal en el plan no hay ritmo que guardar: se cierra el arranque y se entra al panel.
      if (sinSemana()) { try { D.arr = await api("arranque_guardar", { terminado: true, semana: true, paso: 6 }); hito("panel"); ir("#/inicio"); } catch (x) { fin(); msg(CWError.texto(x)); } return; }
      try { const cant = arrTmp.sem === "intensa" ? { posts_semana: mx.posts_semana ?? 0, historias_dia: mx.historias_dia ?? 0, historias_finde: mx.historias_finde ?? mx.historias_dia ?? 0 } : arrTmp.sem === "recomendada" ? { posts_semana: Math.min(7, mx.posts_semana ?? 7), historias_dia: Math.min(1, mx.historias_dia ?? 1), historias_finde: Math.min(1, mx.historias_dia ?? 1) } : null;
        D.semana = await api("semana_guardar", { ...(cant ? { cantidades: cant } : {}), cierre: { activo: true, reservas: res } }); SM = semDe(D.semana);
        D.arr = await api("arranque_guardar", { terminado: true, semana: true, paso: 6 }); hito("panel"); ir(arrTmp.sem === "mia" ? "#/flujo" : "#/inicio"); } catch (x) { fin(); msg(CWError.texto(x)); } };
  }
}
// «Hacer uno así» deja escrito el pedido en «Crear un post» (el reel se arma con tu video).
function enlazarReels() {
  const r = AV.reels; if (!r) return;
  // (M2 · 9-dic, regla de Matías 23:27) Antes, la hoja de R2: el detalle (va escrito en el pedido) y, en Empresas, «Agendar una producción».
  const hacer = async (x, idea) => {
    if (!x || typeof Crear === "undefined") return;
    const v = typeof HojaDetalle === "undefined" ? { accion: "crear", detalle: "" } : await HojaDetalle.abrir({ titulo: t("Hacer uno así", "Make one like this"), img: idea ? "" : x.portada || "", sub: idea ? x.titulo || "" : [x.tema, x.cuenta ? "@" + x.cuenta : ""].filter(Boolean).join(" · "), produccion: HojaDetalle.ofreceProduccion(),
      cuerpo: `<p>${t("Lo llevamos a «Crear un post» con este reel como referencia. Se hace con tu video, tu producto y tu tono.", "We take it to «Create a post» with this reel as reference. Made with your video, product and tone.")}</p>`, crear: t("Seguir en Crear un post", "Continue in Create a post") });
    if (!v) return;
    if (v.accion === "produccion") return void HojaDetalle.aProduccion({ enlace: idea ? "" : x.enlace || "", portada: idea ? "" : x.portada || "", detalle: v.detalle, de: "mercado", formato: "reel", titulo: idea ? "" : x.cuenta ? "@" + x.cuenta : "", tema: x.tema || x.titulo || "" });
    Crear.prellenar(Piezas.pedidoReel(r, x, idea) + (v.detalle ? `\n${t("Detalle", "Detail")}: ${v.detalle}` : "")); location.hash = "#/crear";
  };
  $$("[data-pzreel]").forEach((b) => (b.onclick = () => hacer((r.reels || []).find((y) => y.id === Number(b.dataset.pzreel)), false)));
  $$("[data-pzidea]").forEach((b) => (b.onclick = () => hacer((r.ideas || []).find((y) => y.id === Number(b.dataset.pzidea)), true)));
}
function enlazar(v) {
  const on = (s, f) => { const b = $(s); if (b) b.onclick = f; };
  if (v === "aprobar") {
    const S = semanaActual(), abrir = (id) => { pzSel = pzSel === id ? null : id; pintar().then(() => { const d = $("#detalle"); if (d && window.innerWidth < 1020) d.scrollIntoView({ behavior: "smooth", block: "nearest" }); }); };
    $$("[data-pz]").forEach((f) => { f.onclick = () => abrir(Number(f.dataset.pz)); f.onkeydown = (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); abrir(Number(f.dataset.pz)); } }; });
    // (Fase 4) Vista, orden y filtro; aprobar un día entero desde su grupo; el calendario; los reels con alcance.
    $$("[data-pzvista]").forEach((b) => (b.onclick = () => { AV.vista = b.dataset.pzvista; guardaAV(); pintar(); }));
    $$("[data-avtodo]").forEach((b) => (b.onclick = () => { AV.todo = b.dataset.avtodo === "1"; guardaAV(); pzSel = null; pintar(); }));   // (12-dic) «Por aprobar» / «Todo el contenido»
    $$("[data-pzorden]").forEach((b) => (b.onclick = () => { AV.orden = b.dataset.pzorden; guardaAV(); pintar(); }));
    $$("[data-pzfiltro]").forEach((b) => (b.onclick = () => { AV.filtro = b.dataset.pzfiltro; pintar(); }));
    // (8-dic · N7) Ordenar y origen, como menús desplegables (filtros.js); el origen también se recuerda.
    $$("select[data-pzorden-sel]").forEach((s) => (s.onchange = () => { AV.orden = ["dia", "tipo", "estado"].includes(s.value) ? s.value : "dia"; guardaAV(); pintar(); }));
    $$("select[data-pzfiltro-sel]").forEach((s) => (s.onchange = () => { AV.filtro = s.value || "todo"; guardaAV(); pintar(); }));
    $$("[data-apdia]").forEach((b) => (b.onclick = () => revisar({ aprobar_dia: b.dataset.apdia }, t("Día aprobado: cada pieza sale a su hora.", "Day approved: each piece goes out on time."))));
    const todasAp = piezasVista(S);
    Piezas.enlazarCalendario($("#cont"), { posts: todasAp, horas: D.horas, aviso: toast, abrir: (p) => abrir(p.id),
      mover: (p, iso) => revisar({ reprogramar: { id: p.id, en: iso } }, t(`Listo: sale el ${new Date(iso).toLocaleString("es-EC", { weekday: "long", day: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "America/Guayaquil" })}.`, `Done: it goes out on ${new Date(iso).toLocaleString("en-US", { weekday: "long", day: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "America/Guayaquil" })}.`)) });
    if (AV.reels === undefined) { AV.reels = null; panel({ accion: "reels" }).then((r) => { AV.reels = r; const z = $("#pzReels"); if (z && PANTALLA === "aprobar") { z.innerHTML = Piezas.reelsHtml(r, { hacer: puede() && typeof Crear !== "undefined" }); enlazarReels(); } }).catch(() => {}); }
    enlazarReels();
    on("#apHist", () => revisar({ aprobar_historias: S.lote }, t("Historias aprobadas: cada una sale en su día.", "Stories approved: each one goes out on its day.")));
    // (V1) «Se pasó su fecha»: Reprogramar (con la sugerida), Publicar ya (se confirma), Descartar, Recrear y abrirla grande.
    if (hayVencidas()) Vencidas.enlazar({ piezas: vencidasDe, abrir: (p) => abrir(p.id), recrear: recrearVencida, todas: () => aprobarVencidas(vencidasDe().filter((p) => Vencidas.aprobable(p) && !Vencidas.textoV(p))),
      reprogramar: async (p) => { const d = await Vencidas.pedirFecha(p, { aprueba: puedeAprobar(), verbo: vAp, aviso: toast }); if (!d) return; const cu = cuandoTx(d.iso);
        if (d.aprobar) revisar({ aprobar: [p.id], fechas: { [p.id]: d.iso } }, t(`Aprobada: sale el ${cu}.`, `Approved: it goes out on ${cu}.`));
        else revisar({ reprogramar: { id: p.id, en: d.iso } }, t(`Listo: ahora es para el ${cu}. Falta aprobarla.`, `Done: it is now for ${cu}. It still needs approval.`)); },
      publicarYa: async (p) => { if (await Vencidas.confirmarYa([p])) revisar({ aprobar: [p.id], publicar_ya: [p.id] }, t("Aprobada: sale en los próximos minutos.", "Approved: it goes out in the next few minutes.")); },
      descartar: (p) => window.preguntar({ titulo: t("¿Descartar esta pieza?", "Discard this piece?"), cuerpo: `<p><b>${esc(p.titulo || "")}</b></p><p>${t("Sale de «Aprobar» y no se publica.", "It leaves Approve and is not published.")}</p>`, botones: [{ valor: "cancelar", texto: t("Cancelar", "Cancel") }, { valor: "si", texto: t("Descartar", "Discard"), pri: true }] })
        .then((v) => { if (v === "si") revisar({ descartar: { id: p.id } }, t("Descartada: no se publica.", "Discarded: it will not be published.")); }) });
    $$("[data-aptodo]").forEach((b) => (b.onclick = () => revisar({ aprobar: paraAprobarTodo(S).map((p) => p.id) }, t("Todo aprobado. Cada pieza sale sola a su hora.", "All approved. Each piece goes out on time."))));
    $$("[data-ac]").forEach((b) => (b.onclick = () => { const id = pzSel, a = b.dataset.ac, p = (D.posts || []).find((x) => x.id === id);
      if (a === "aprobar" && p && esVencida(p)) return void aprobarVencidas([p]);   // (V1) nunca con la fecha vieja
      if (a === "aprobar") revisar({ aprobar: [id] }, t("Aprobada.", "Approved."));
      if (a === "deshacer") revisar({ reabrir: id }, t("Vuelve a «por revisar».", "Back to “to review”."));
      if (a === "reserva") revisar({ reserva: { id, guardar: true } }, t("Guardada como reserva: sale solo si nadie aprueba a tiempo.", "Saved as backup: it only goes out if nobody approves in time."));
      if (a === "quitar") revisar({ reserva: { id, guardar: false } }, t("Vuelve a la lista por revisar.", "Back to the review list."));
      if (a === "editar" && p) editorTexto(p);
      if (a === "cambio" && p) editorCambio(p);
      if (a === "fecha" && p) editorFecha(p);
      if (a === "elegir" && p) { const otras = hermanas(p); window.preguntar({ titulo: t("¿Te quedas con esta opción?", "Keep this option?"), cuerpo: `<p>${t(`Descartamos las otras ${otras.length} opciones de este pedido: no se publican.`, `We discard the other ${otras.length} options of this request: they will not be published.`)}${(p.confirmar || []).length ? ` ${t("Esta todavía tiene un dato por confirmar: corrígelo y apruébala.", "This one still has a detail to confirm: fix it and approve it.")}` : ` ${t("Y esta queda aprobada.", "And this one is approved.")}`}</p>`, botones: [{ valor: "cancelar", texto: t("Cancelar", "Cancel") }, { valor: "si", texto: t("Quedarme con esta", "Keep this one"), pri: true }] })
        .then(async (v) => { if (v !== "si") return; try { for (const o of otras) await panel({ accion: "revisar_posts", quien: quien(), desde: "panel", descartar: { id: o.id, motivo: "Se eligió otra opción" } }); } catch (x) { return toast(CWError.texto(x)); }
          if ((p.confirmar || []).length) { await cargarPosts(); toast(t("Listo: quedó esta. Corrige el dato y apruébala.", "Done: this one stays. Fix the detail and approve it.")); pintar(); } else revisar({ aprobar: [id] }, t("Listo: quedó esta y está aprobada.", "Done: this one stays and is approved.")); }); }
      if (a === "descartar" && p) window.preguntar({ titulo: t("¿Descartar esta pieza?", "Discard this piece?"), cuerpo: `<p>${t("Sale de «Aprobar» y no se publica.", "It leaves Approve and is not published.")}</p>`, botones: [{ valor: "cancelar", texto: t("Cancelar", "Cancel") }, { valor: "si", texto: t("Descartar", "Discard"), pri: true }] })
        .then((v) => { if (v === "si") { pzSel = null; revisar({ descartar: { id } }, t("Descartada: no se publica.", "Discarded: it will not be published.")); } }); }));
    // La pieza elegida se abre grande, encima de la grilla (3-dic). Al cerrarla (✕, Esc o tocando fuera) se deselecciona.
    const md = $("#pzModal");
    if (md && typeof Cambio !== "undefined") { const pa = (D.posts || []).find((x) => x.id === pzSel); if (pa) Cambio.cargar(pa); }
    if (md) { const pa = (D.posts || []).find((x) => x.id === pzSel); if (pa) { Piezas.cargarPorQue(md, pa, (c) => panel(c)); Piezas.enlazarRed(md); Equipo.cargar(md, pa, (c) => panel(c), () => { cargarPosts().catch(() => {}); }); } }
    if (md) { if (!md.open) md.showModal(); md.onclose = () => { if (md.isConnected && pzSel != null) { pzSel = null; pintar(); } }; md.onclick = (e) => { if (e.target === md) md.close(); }; const cx = md.querySelector("[data-pzcerrar]"); if (cx) cx.onclick = () => md.close(); }
  }
  if (v === "semana") {
    const s = SM;
    $$("[data-num]").forEach((i) => i.addEventListener("input", () => { s[i.dataset.num] = Number(i.value); if (i.dataset.num === "hd" && s.hf < s.hd) s.hf = s.hd; }));
    $$("[data-num]").forEach((i) => i.addEventListener("change", () => { MED.campos++; pintar(); }));
    $$("[data-num]").forEach((i) => i.addEventListener("input", () => { $("#v-" + i.dataset.num).textContent = i.value; }));
    $$("[data-hora]").forEach((b) => (b.onclick = () => { const a = s[b.dataset.hora], h = b.dataset.h, i = a.indexOf(h); if (i >= 0) a.splice(i, 1); else if (a.length < 7) a.push(h); a.sort(); pintar(); }));
    $$("[data-mez]").forEach((b) => (b.onclick = () => { const k = b.dataset.mez; s.mezcla[k] = Math.max(0, (s.mezcla[k] || 0) + Number(b.dataset.d)); if (!s.mezcla[k]) delete s.mezcla[k]; pintar(); }));
    const fm = $("#fMez"); if (fm) fm.onsubmit = (e) => { e.preventDefault(); const k = $("#mezN").value.trim().toLowerCase().slice(0, 24); if (k && Object.keys(s.mezcla).length < 8) { s.mezcla[k] = s.mezcla[k] || 1; pintar(); } };
    $$("[data-red]").forEach((c) => c.addEventListener("change", () => { s[c.dataset.red] = c.checked; }));
    $$("[data-sw]").forEach((c) => c.addEventListener("change", () => { s[c.dataset.sw] = c.checked; }));
    for (const [id, k] of [["#sTono", "tono"], ["#sNunca", "nunca"]]) { const e = $(id); if (e) e.addEventListener("input", () => { s[k] = e.value; }); }
    on("#semGuardar", async () => { const fin = ocupado($("#semGuardar"), ""); try { D.semana = await api("semana_guardar", semCuerpo(s)); SM = semDe(D.semana); D.arr = null; api("arranque_guardar", { semana: true }).catch(() => {}); toast(t("Guardado. La próxima semana se arma así.", "Saved. Next week is prepared this way.")); pintar(); } catch (x) { fin(); $("#semMsg").innerHTML = `<div class="aviso mal" role="alert">${esc(CWError.texto(x))}</div>`; window.scrollTo(0, 0); } });
    on("#igRef", async () => { const fin = ocupado($("#igRef"), t("Leyendo tus publicaciones…", "Reading your posts…")); try { const r = await api("instagram_referencia"); D.semana.referencia = r.referencia; toast(t(`Leímos ${r.publicaciones_leidas} publicaciones. Tu estilo quedó guardado.`, `We read ${r.publicaciones_leidas} posts. Your style is saved.`)); pintar(); } catch (x) { fin(); toast(CWError.texto(x)); } });
  }
  if (v === "marca") {
    const fp = $("#fpCheck"); if (fp) fp.onchange = async () => { fp.disabled = true; try { D.fotos = await api("fotos_permiso", { permitir: fp.checked }); toast(fp.checked ? t("Listo: tu producto ya puede salir en fotos completas.", "Done: your product can now appear in full photos.") : t("Apagado: tu foto no sale de Digital Whisper.", "Off: your photo stays in Digital Whisper.")); pintar(); } catch (x) { fp.checked = !fp.checked; toast(CWError.texto(x)); } finally { fp.disabled = !puede(); } };
    const k = MK, cambio = () => vistaPrevia();
    $$("[data-mcol]").forEach((i) => i.addEventListener("input", () => { k[i.dataset.mcol] = i.value; $("#hex-" + i.dataset.mcol).textContent = i.value.toUpperCase(); cambio(); }));
    $$("[data-fuente]").forEach((s) => s.addEventListener("change", () => { k[s.dataset.fuente] = s.value; cambio(); }));
    $$("[data-txt]").forEach((s) => s.addEventListener("input", () => { k[s.dataset.txt] = s.value; cambio(); }));
    $$("[data-plant]").forEach((b) => (b.onclick = () => { k.plantilla = b.dataset.plant; pintar(); }));
    $$("[data-fondo]").forEach((b) => (b.onclick = () => { k.fondo = b.dataset.fondo; $$("[data-fondo]").forEach((x) => x.classList.toggle("on", x === b)); cambio(); }));
    $$("[data-rec]").forEach((f) => (f.onclick = (e) => { if (e.target.closest(".sel-ch")) return; k.recorte = Number(f.dataset.rec); pintar(); }));
    const cajas = $$("[data-msel]"), todos = [...new Set(cajas.map((c) => Number(c.dataset.msel)))]; for (const id of [...MSEL]) if (!todos.includes(id)) MSEL.delete(id);
    const cuentaLote = () => { const n = MSEL.size; if ($("#mkN")) $("#mkN").textContent = n === 0 ? t("Ninguno elegido", "None selected") : n === 1 ? t("1 elegido", "1 selected") : t(`${n} elegidos`, `${n} selected`); if ($("#mkBorrar")) { $("#mkBorrar").disabled = !n; $("#mkBorrar").textContent = n ? t(`Borrar ${n}`, `Delete ${n}`) : t("Borrar", "Delete"); } if ($("#mkTodo")) { $("#mkTodo").checked = n > 0 && n === todos.length; $("#mkTodo").indeterminate = n > 0 && n < todos.length; } };
    cuentaLote();
    cajas.forEach((c) => c.addEventListener("change", () => { const id = Number(c.dataset.msel); c.checked ? MSEL.add(id) : MSEL.delete(id); $$(`[data-msel="${id}"]`).forEach((x) => (x.checked = c.checked)); cuentaLote(); }));
    const mt = $("#mkTodo"); if (mt) mt.onchange = () => { MSEL = new Set(mt.checked ? todos : []); cajas.forEach((c) => (c.checked = mt.checked)); cuentaLote(); };
    on("#mkBorrar", () => borrarLote([...MSEL]));
    $$("[data-tipo]").forEach((s) => s.addEventListener("change", async () => { try { await api("archivo_tipo", { id: Number(s.dataset.tipo), tipo: s.value }); [D.marca, D.archivos] = [await api("marca"), (await api("archivos")).archivos]; pintar(); } catch (x) { toast(CWError.texto(x)); pintar(); } }));
    let cual = "logo"; $$("button[data-logo]").forEach((b) => (b.onclick = () => { cual = b.dataset.logo; $("#mkLogo").click(); }));
    const ml = $("#mkLogo"); if (ml) ml.onchange = async (e) => { const f = e.target.files[0]; e.target.value = ""; if (!f) return; try { const l = await CWImagenes.logo(f); D.marca = await api("marca_estilo", { [cual]: l.datos }); toast(t("Logo guardado.", "Logo saved.")); pintar(); } catch (x) { toast(CWError.texto(x)); } };
    on("#mkGuardar", async () => { const fin = ocupado($("#mkGuardar"), ""); try { D.marca = await api("marca_estilo", { colores: { principal: k.a, acento: k.b }, estilo: estiloDe(k) }); D.arr = null; toast(t("Guardado. Las próximas piezas salen así.", "Saved. Your next pieces will look like this.")); pintar(); } catch (x) { fin(); $("#mkMsg").innerHTML = `<div class="aviso mal" role="alert">${esc(CWError.texto(x))}</div>`; } });
    const z = $("#zona"); if (z) { z.onclick = () => $("#elegir").click(); z.onkeydown = (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); $("#elegir").click(); } }; z.ondragover = (e) => { e.preventDefault(); z.style.borderColor = "var(--negro)"; }; z.ondragleave = () => { z.style.borderColor = ""; }; z.ondrop = async (e) => { e.preventDefault(); z.style.borderColor = ""; subirVarios(await deSoltar(e.dataTransfer)); }; }
    on("#zCarpeta", () => $("#elegirCarpeta").click());
    $$("[data-fondo-q]").forEach((b) => (b.onclick = async () => { const id = Number(b.dataset.fondoQ), fin = ocupado(b, ""), res = $("#qfRes");
      try { const r = await api("quitar_fondo", { id }); fin();
        res.innerHTML = `<div class="tarjeta entra" style="margin-top:12px;box-shadow:none"><b>${t("Así queda sin fondo", "This is how it looks without the background")}</b><div class="act-l"><figure><img src="${esc(r.vista)}" alt="${t("Resultado sin fondo", "Result without background")}" style="height:180px" decoding="async"></figure></div><div style="display:flex;gap:8px;margin-top:10px"><button class="btn pri chico" type="button" id="qfOk">${t("Guardar como producto", "Save as product")}</button><button class="btn chico" type="button" id="qfNo">${t("Descartar", "Discard")}</button></div></div>`; res.scrollIntoView({ behavior: "smooth", block: "nearest" });
        $("#qfNo").onclick = () => { res.innerHTML = ""; };
        $("#qfOk").onclick = async () => { const f2 = ocupado($("#qfOk"), ""); try { const g = await api("quitar_fondo", { id, guardar: true }); D.marca = await api("marca"); k.recorte = g.id || k.recorte; toast(t("Guardado como producto recortado.", "Saved as a product cut-out.")); pintar(); } catch (x) { f2(); toast(CWError.texto(x)); } };
      } catch (x) { fin(); res.innerHTML = `<div class="aviso ${x.json?.motivo === "apagado" ? "info" : "mal"}" role="alert">${esc(CWError.texto(x))}</div>`; } }));
  }
  if (v === "flujo") {
    const f = $("#fFlujo"); if (f) f.onsubmit = async (e) => { e.preventDefault(); const tx = $("#flTexto").value, fin = ocupado($("#flLeer"), t("Leyendo…", "Reading…")); MED.campos++;
      try { const r = await api("flujo_leer", { texto: tx }); FL = { ...r, texto: tx }; pintar(); } catch (x) { fin(); $("#flMsg").innerHTML = `<div class="aviso mal" role="alert">${esc(CWError.texto(x))}</div>`; } };
    on("#flAplicar", async () => { const p = FL.propuesta, fin = ocupado($("#flAplicar"), "");
      try { D.semana = await api("semana_guardar", { ...(Object.keys(p.cantidades || {}).length ? { cantidades: p.cantidades } : {}), ...(p.horas && (p.horas.posts.length || p.horas.historias.length) ? { horas: p.horas } : {}), ...(p.mezcla ? { mezcla: p.mezcla } : {}), ...(p.carrusel ? { carrusel: p.carrusel } : {}), ...(p.tono ? { tono: p.tono } : {}), ...(p.nunca_decir ? { nunca_decir: p.nunca_decir } : {}), ...(p.cierre ? { cierre: p.cierre } : {}) });
        SM = semDe(D.semana); FL = null; api("arranque_guardar", { semana: true }).catch(() => {}); toast(t("Aplicado. Revísalo en «Tu semana».", "Applied. Review it in “Your week”.")); ir("#/semana"); } catch (x) { fin(); toast(CWError.texto(x)); } });
  }
}
$("#elegir").addEventListener("change", (e) => { const l = [...e.target.files]; e.target.value = ""; if (l.length) subirVarios(l); });
$("#elegirCarpeta").addEventListener("change", (e) => { const l = [...e.target.files].map((f) => new File([f], f.webkitRelativePath || f.name, { type: f.type })); e.target.value = ""; if (l.length) subirVarios(l); });
document.addEventListener("click", (e) => { if (MED.inicio && e.target.closest("button, a, input[type=checkbox], figure[data-pz], .zona")) { MED.clics++; pintarMedidor(); } }, true);
document.addEventListener("change", (e) => { if (MED.inicio && e.target.matches("input[type=text], input:not([type]), input[type=url], textarea, input[type=color]") && !e.target.closest(".ae-p")) { MED.campos++; pintarMedidor(); } }, true);
window.addEventListener("hashchange", pintar);
// Idioma y cabecera
CWIdioma.boton($("#idioma"));
const cabecera = () => { document.documentElement.lang = CWIdioma.idioma; $("#aClasico").textContent = t("Mi cuenta", "My account"); $("#aClasico").title = t("Plan, pagos, conexiones, archivos y ajustes", "Plan, payments, connections, files and settings"); $(".saltar").setAttribute("aria-label", t("Mi cuenta o Studio", "My account or Studio")); document.title = t("Studio · Digital Whisper", "Digital Whisper Studio"); pintarCredChip(); };
// (N1) La novedad y la campana cambian de idioma con la página.
CWIdioma.alCambiar(() => { cabecera(); window.campanaDW?.repintar(); window.campanaDW?.refrescar(); window.__novedadDW?.repintar(); pintar(); }); cabecera();
// El asistente, en todas las pantallas: sabe en cuál está la persona. No recibe claves.
sb.auth.onAuthStateChange((_e, s) => { sesion = s; });
(async () => {
  sesion = (await sb.auth.getSession()).data.session; listo = true;
  $("#elegir")?.setAttribute("aria-label", t("Elegir imágenes o un .zip", "Choose images or a .zip")); $("#elegirCarpeta")?.setAttribute("aria-label", t("Elegir una carpeta", "Choose a folder"));
  const dentro = !!(TOKEN || sesion);
  // (8-dic · N15) Con sesión, el asistente se arma después de «inicio»: así ya se sabe si la cuenta habla de usted (su saludo,
  // su botón y su campo). «Necesito un post para mañana» muestra que el chat también prepara un post o un ad (N4).
  // (B1 · 10-dic, Matías 00:26) El círculo del asistente aparece apenas llega «inicio» (antes esperaba a que toda la pantalla
  // terminara de cargar, y al pasar de Mi cuenta a Studio parecía que había desaparecido).
  let agenteHecho = false;
  const crearAgente = () => { if (agenteHecho) return; agenteHecho = true; window.agenteDW = AgenteEscucha({ api: API, accion: dentro ? "agente" : "agente_publico", idioma: CWIdioma.idioma, titulo: t("Asistente", "Assistant"), boton: t("¿Te ayudo?", "Need help?"), clave: "studio", barra: () => document.querySelector(".movil-nav"), techo: () => document.querySelector(".cabeza"),
    saludo: dentro ? t("Hola. Estoy en cada pantalla para ayudarte con lo que estés haciendo.", "Hi. I'm on every screen to help with whatever you're doing.") : t("Hola. Para entrar a Studio, ingresa con tu correo. Si tienes dudas sobre Digital Whisper, pregúntame.", "Hi. To open Studio, sign in with your email. If you have questions about Digital Whisper, ask me."),
    sugerencias: dentro ? [...(D.inicio && puede() ? [t("Necesito un post para mañana", "I need a post for tomorrow")] : []), t("¿Qué hago ahora?", "What do I do next?"), t("¿Cómo pido un cambio en una pieza?", "How do I request a change to a piece?"), t("¿Qué es una reserva?", "What is a backup?")] : [t("¿Cómo entro a mi cuenta?", "How do I sign in?"), t("¿Cómo pido la prueba?", "How do I request the trial?")],
    filtro: (texto) => (/\b(?:EAA|IGAA|IGQV)[A-Za-z0-9_-]{10,}|\bsd[kaor]_[a-f0-9]{20,}/.test(texto) ? t("Por seguridad no envié lo que pegaste: parece una clave. Las claves se pegan solo en la ventana protegida de Conexiones.", "For your security I did not send what you pasted: it looks like a key. Keys are pasted only in the protected window under Connections.") : null),
    datos: () => ({ idioma: CWIdioma.idioma, pantalla: PANTALLA, ...(window.DWUltimoError ? { ultimo_error: window.DWUltimoError } : {}), ...(TOKEN ? { t: TOKEN } : CUENTA ? { cuenta: CUENTA } : {}) }), cabeceras: () => (sesion && !TOKEN ? { authorization: "Bearer " + sesion.access_token } : {}) });
    if (!EN()) window.Usted?.asistente(); };
  // (Fase 6) El asistente lleva al lugar exacto: aquí, las pantallas de Studio. Lo de Mi cuenta y del panel se abre allá.
  if (typeof Llevar !== "undefined") Llevar.aqui("studio", { ir: (d) => { if (d.v) ir("#/" + d.v); } });
  window.__dwCrearAgente = crearAgente;
  if (dentro) { await pintar(); crearAgente(); montarNovedad(); } else { crearAgente(); await pintar(); }
  if (typeof Llevar !== "undefined" && dentro) Llevar.alLlegar();
})();

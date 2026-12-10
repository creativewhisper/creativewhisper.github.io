/* Mi cuenta de Digital Whisper · código. (Fase 9 · 5-dic-2026) Antes vivía dentro de cuenta/index.html: en un archivo aparte, con «?v=», el
   navegador lo guarda y la página pesa menos. Es el mismo código, sin cambios. Al tocarlo, sube el «?v=» en cuenta/index.html. */
"use strict";
const SUPABASE_URL = "https://jlyrymgbykhpktabvlkl.supabase.co";
const SUPABASE_KEY = "sb_publishable_ap5wyI1Q4-_IO8fXJ3xBJA_RzGp89dV";   // clave pública (la misma de la oficina): no da acceso a nada por sí sola
const API = SUPABASE_URL + "/functions/v1/cuenta-cliente";
const sb = supabase.createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: true, autoRefreshToken: true, storageKey: "cw-cuenta", detectSessionInUrl: true } });
const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const ss = { get(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { v == null ? sessionStorage.removeItem(k) : sessionStorage.setItem(k, v); } catch (e) { /* sin almacenamiento */ } } };
const num = (n) => Number(n ?? 0).toLocaleString(CWIdioma.loc(), { maximumFractionDigits: 1 });
const dinero = (n) => Number(n ?? 0).toLocaleString(CWIdioma.loc(), { minimumFractionDigits: 2, maximumFractionDigits: 2 });   // US$ siempre con 2 decimales
const fecha = (f) => { try { return new Date(String(f).length === 10 ? f + "T12:00:00" : f).toLocaleDateString(CWIdioma.loc(), { day: "numeric", month: "long", timeZone: "America/Guayaquil" }); } catch (e) { return String(f); } };
// Idioma: el botón de la cabecera cambia entre español e inglés sin salir de la página; la vista abierta se vuelve a pintar.
CWIdioma.boton($("#idioma"));
const enlacesPublica = () => { for (const a of $$("[data-publica]")) a.href = CWIdioma.idioma === "en" ? "../digital-whisper/#solicitar" : "../susurro-digital/#solicitar"; };
CWIdioma.alCambiar(() => { enlacesPublica(); window.campanaDW?.repintar(); if (D) { pintarMarco(); if (vista !== "permiso") ir(vista); } });
enlacesPublica();
const mb = (b) => (b >= 1048576 * 1000 ? (b / 1073741824).toFixed(1) + " GB" : b >= 1048576 ? Math.round(b / 1048576) + " MB" : Math.max(0, Math.round(b / 1024)) + " KB");

// Tres maneras de entrar: la sesión (correo y código), un enlace personal (#t=…) o, viniendo del alta, su enlace de alta.
const q = new URLSearchParams(location.search);
let TOKEN = ((location.hash.match(/[#&]t=([a-f0-9]{16,64})/i) || [])[1]) || ss.get("cw-cuenta-token");
if (TOKEN) { ss.set("cw-cuenta-token", TOKEN); if (/[#&]t=/.test(location.hash)) history.replaceState(null, "", location.pathname + location.search); }
// Fase 8b · enlace seguro que pidió una IA (…/cuenta/#canal=sdl_…): se saca de la dirección enseguida y se usa después de entrar.
let CANAL = ((location.hash.match(/[#&]canal=(sdl_[a-f0-9]{48})/) || [])[1]) || ss.get("cw-canal-enlace");
if (CANAL) { ss.set("cw-canal-enlace", CANAL); if (/[#&]canal=/.test(location.hash)) history.replaceState(null, "", location.pathname + location.search + "#conexiones"); }
const TA = ss.get("cw-alta-token");   // solo para terminar de conectar Instagram cuando se vuelve del permiso durante el alta
let CUENTA = ss.get("cw-cuenta-elegida"), D = null, vista = "inicio", sesion = null;

async function api(accion, datos = {}, opciones = {}) {
  const cab = { "content-type": "application/json" }, cuerpo = { accion, ...datos };
  if (opciones.alta && TA) cuerpo.ta = TA;
  else if (TOKEN) cuerpo.t = TOKEN;
  else { const s = (await sb.auth.getSession()).data.session; if (s) cab.authorization = "Bearer " + s.access_token; if (CUENTA) cuerpo.cuenta = CUENTA; }
  const r = await fetch(API, { method: "POST", headers: cab, body: JSON.stringify(cuerpo) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) { const e = Object.assign(new Error(j.error || "No se pudo completar. Inténtalo otra vez."), { status: r.status, json: j }); if (r.status === 402 && j.limite && !opciones.sinMuro) muro(j); throw e; }
  return j;
}
// «Dra. Paula Rivas» → Paula (un título no es un nombre).
function primerNombre(n) { const p = String(n || "").trim().split(/\s+/).filter((x) => !/^(dr|dra|ing|lic|lcdo|lcda|abg|arq|econ|mg|msc|phd|sr|sra|srta|don|doña)\.?$/i.test(x)); return p[0] || ""; }
function dialogo(html) { $("#dlgIn").innerHTML = html; const d = $("#dlg"); if (!d.open) d.showModal(); return d; }
function cerrar() { const d = $("#dlg"); if (d.open) d.close(); }
// (Fase 9) Una confirmación dentro de la página (sin la ventana del navegador). Devuelve true si la persona confirma.
function confirmar(titulo, texto, si, no) {
  return new Promise((ok) => {
    const d = dialogo(`<div data-nt><h2>${esc(titulo)}</h2><p>${esc(texto)}</p><div class="acciones"><button class="btn" type="button" data-conf="no">${esc(no)}</button><button class="btn peligro" type="button" data-conf="si">${esc(si)}</button></div></div>`);
    let r = false; const fin = () => { d.removeEventListener("close", fin); ok(r); };
    d.addEventListener("close", fin);
    for (const b of d.querySelectorAll("[data-conf]")) b.onclick = () => { r = b.dataset.conf === "si"; d.close(); };
  });
}
// Fase 9: la ventana segura (#canalSeguro) NO se cierra al tocar fuera ni con Esc: solo con «Cerrar». Y mientras siga vigente se puede reabrir.
$("#dlg").addEventListener("click", (e) => { if (e.target.closest("[data-cerrar]") || (e.target === $("#dlg") && !$("#canalSeguro") && !$("#crearClave[data-obligatoria]"))) cerrar(); });
$("#dlg").addEventListener("cancel", (e) => { if ($("#canalSeguro") || $("#crearClave[data-obligatoria]")) e.preventDefault(); });
// Muro de pago suave: explica qué pasó y ofrece ver los planes. Nunca bloquea lo demás.
function muro(j) {
  dialogo(`<h2>${j.motivo === "prueba_terminada" ? "Tu prueba terminó" : "Llegaste al límite de tu plan"}</h2><p>${esc(j.error || "Tu plan no lo permite.")}</p><p class="ayuda" style="margin-top:8px">No se borra nada y todo lo demás sigue funcionando.</p>
    <div class="acciones"><button class="btn pri" id="mVerPlanes" type="button">${j.motivo === "prueba_terminada" ? "Elegir un plan" : "Mejorar plan"}</button><button class="btn" type="button" data-cerrar>Ahora no</button></div>`);
  $("#mVerPlanes").onclick = () => { cerrar(); irAPlanes(); };
}
// (Fase 9) Una pantalla que no cargó: el motivo en palabras simples (nunca el error técnico) y «Reintentar».
const noCargo = (x, suelto) => `<div class="${suelto ? "" : "tarjeta "}aviso mal no-cargo" role="alert"><span>${esc(CWError.texto(x, "No pudimos cargar esta parte. Tus datos están a salvo."))}</span> <button class="btn chico" type="button" data-reintentar>Reintentar</button></div>`;
document.addEventListener("click", (e) => { const b = e.target.closest("[data-reintentar]"); if (!b) return; b.disabled = true; if (D) ir(vista); else abrir(); });
const ocupado = (b, texto) => { b.disabled = true; b.dataset.t = b.textContent; b.innerHTML = `<span class="cargando"></span>${esc(texto || "Un momento…")}`; return () => { b.disabled = false; b.textContent = b.dataset.t; }; };

// ---------- Entrar ----------
// El título de la pestaña del navegador, en el idioma elegido (antes quedaba en español en la versión en inglés).
const tituloEntrada = () => { if (!D) document.title = `${CWIdioma.t("Mi cuenta")} · Digital Whisper`; };
CWIdioma.alCambiar(tituloEntrada);
let correoEnCurso = "";
let agentePublico = null, yaEntro = false, porClave = false;
function verEntrar() { tituloEntrada();
  if (!agentePublico && !yaEntro) { const T = CWIdioma.t; agentePublico = AgenteEscucha({ api: API, accion: "agente_publico", idioma: CWIdioma.idioma, titulo: "Digital Whisper", boton: T("¿Dudas? Pregúntame"), saludo: T("Hola. Si no te llega el código o todavía no tienes cuenta, te ayudo."), sugerencias: ["No me llega el código", "¿Cómo pido la prueba gratuita?"].map(T), datos: () => ({ idioma: CWIdioma.idioma }) }); }
  for (const s of ["#vCargando", "#vSinCuenta"]) $(s).hidden = true; $("#vEntrar").hidden = false; $("#tabs").hidden = true; $("#hPestana").hidden = true; $("#ayudaTab").hidden = true; document.body.classList.remove("ayuda-en-barra"); $("#salir").hidden = true; $("#saltar").hidden = true; $("#mejorar").hidden = true; for (const s of $$("section[data-v]")) s.hidden = true; }
$("#fCorreo").addEventListener("submit", async (e) => {
  e.preventDefault(); const er = $("#eCorreo"); er.hidden = true;
  correoEnCurso = $("#correo").value.trim().toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/.test(correoEnCurso)) { er.textContent = "Escribe un correo válido."; er.hidden = false; return; }
  const fin = ocupado($("#bCorreo"), "Enviando…");
  // El acceso es por aprobación: aquí NO se crean usuarios. A un correo que el equipo no aprobó no le llega ningún código.
  const { error } = await sb.auth.signInWithOtp({ email: correoEnCurso, options: { shouldCreateUser: false, emailRedirectTo: location.origin + location.pathname } });
  fin();
  if (error) { er.textContent = /rate|seconds|too many/i.test(error.message || "") ? "Acabamos de enviarte un código. Espera un minuto antes de pedir otro." : /signups? not allowed|otp_disabled|user not found/i.test((error.message || "") + " " + (error.code || "")) ? "Ese correo todavía no tiene una cuenta. El acceso es por aprobación: solicita tu prueba gratuita y el equipo te escribe." : "No pudimos enviar el código ahora. Inténtalo en un momento o escríbenos por WhatsApp."; er.hidden = false; return; }
  $("#aCorreo").textContent = correoEnCurso; $("#fCorreo").hidden = true; $("#fCodigo").hidden = false; $("#codigo").focus();
});
$("#otroCorreo").onclick = () => { $("#fCodigo").hidden = true; $("#fCorreo").hidden = false; $("#codigo").value = ""; };
$("#fCodigo").addEventListener("submit", async (e) => {
  e.preventDefault(); const er = $("#eCodigo"); er.hidden = true;
  const fin = ocupado($("#bCodigo"), "Ingresando…");
  const { error } = await sb.auth.verifyOtp({ email: correoEnCurso, token: $("#codigo").value.replace(/\D/g, ""), type: "email" });
  fin();
  if (error) { er.textContent = "Ese código no es correcto o ya venció. Pide uno nuevo."; er.hidden = false; return; }
  await abrir();
});
// Ingresar con correo y contraseña es lo principal; el código por correo sirve la primera vez o si olvidó la contraseña.
// (?revisor=1, que usaban los revisores de Meta y de Claude, ya no hace falta: la contraseña está a la vista.)
function verClave() { $("#fCorreo").hidden = true; $("#fCodigo").hidden = true; $("#fClave").hidden = false;
  const c = $("#correo").value.trim(); if (c && !$("#claveCorreo").value) $("#claveCorreo").value = c;
  ($("#claveCorreo").value ? $("#clave") : $("#claveCorreo")).focus(); }
function verCodigo() { $("#fClave").hidden = true; $("#fCodigo").hidden = true; $("#fCorreo").hidden = false;
  const c = $("#claveCorreo").value.trim(); if (c && !$("#correo").value) $("#correo").value = c;
  $("#correo").focus(); }
$("#conClave").onclick = (e) => { e.preventDefault(); verClave(); };
$("#conCodigo").onclick = (e) => { e.preventDefault(); verCodigo(); };
// «Mostrar» / «Ocultar» la contraseña (en la entrada y al crearla).
document.addEventListener("click", (e) => { const b = e.target.closest(".ver-clave"); if (!b) return; const i = document.getElementById(b.dataset.ver); if (!i) return;
  const ver = i.type === "password"; i.type = ver ? "text" : "password"; b.textContent = CWIdioma.t(ver ? "Ocultar" : "Mostrar"); i.focus(); });
$("#fClave").addEventListener("submit", async (e) => {
  e.preventDefault(); const er = $("#eClave"); er.hidden = true;
  const correo = $("#claveCorreo").value.trim().toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/.test(correo)) { er.textContent = "Escribe un correo válido."; er.hidden = false; return; }
  const fin = ocupado($("#bClave"), "Ingresando…");
  const { error } = await sb.auth.signInWithPassword({ email: correo, password: $("#clave").value });
  $("#clave").value = ""; fin();
  if (error) { er.textContent = /confirm/i.test(error.message || "") ? "Ese correo todavía no está confirmado. Ingresa con un código por correo."
    : /rate|too many|seconds/i.test(error.message || "") ? "Hubo muchos intentos seguidos. Espera unos minutos o ingresa con un código por correo."
    : "El correo o la contraseña no son correctos. ¿Primera vez o la olvidaste? Ingresa con un código por correo."; er.hidden = false; return; }
  porClave = true;
  await abrir();
});
async function salir() { TOKEN = null; ss.set("cw-cuenta-token", null); ss.set("cw-cuenta-elegida", null); CUENTA = null; try { await sb.auth.signOut(); } catch (e) { /* ya estaba fuera */ } D = null; $("#fCodigo").hidden = true; $("#fCorreo").hidden = true; $("#fClave").hidden = false; verEntrar(); }
$("#salir").onclick = salir; $("#salir2").onclick = salir;

// ---------- Abrir la cuenta ----------
async function abrir() {
  $("#vCargando").hidden = false; $("#vEntrar").hidden = true; $("#vSinCuenta").hidden = true;
  sesion = (await sb.auth.getSession()).data.session;
  // Quien conecta su Instagram DURANTE el alta vuelve aquí desde Instagram: se termina la conexión con su enlace de alta y se le devuelve al alta.
  if (TA && q.get("state")?.startsWith("ig.") && !TOKEN && !sesion) {
    let nota = "ok";
    if (q.get("code")) { try { await api("instagram_conectar", { codigo: q.get("code"), estado: q.get("state") }, { alta: true }); } catch (x) { nota = CWError.texto(x); } } else nota = "No se dio el permiso en Instagram.";
    ss.set("cw-alta-instagram", nota); location.replace("../alta/#a=" + TA); return;
  }
  if (!TOKEN && !sesion) return verEntrar();
  $("#vCargando").innerHTML = `<span class="cargando"></span>Abriendo tu cuenta…`;
  try { D = await api("inicio"); if (!D || !D.cuenta || !D.usuario) { D = null; throw new TypeError("inicio incompleto"); } }
  catch (x) {
    // (Fase 9) La red o el servidor fallaron (no es un problema de permisos): se queda en su sitio, con el motivo y «Reintentar».
    if (!x.status || x.status >= 500) { $("#vCargando").innerHTML = `<div class="aviso mal no-cargo" role="alert" style="margin:0"><span><b>No pudimos abrir tu cuenta.</b> ${esc(CWError.texto(x, "Inténtalo otra vez en un momento."))}</span> <button class="btn chico" type="button" data-reintentar>Reintentar</button></div>`; return; }
    $("#vCargando").hidden = true;
    // Entró con contraseña, pero esta cuenta no la acepta (hoy solo las de revisión): se dice claro en vez de volver en silencio.
    if (porClave && x.status === 401 && !TOKEN) { porClave = false; try { await sb.auth.signOut(); } catch (e) { /* ya estaba fuera */ } verEntrar(); verClave();
      $("#eClave").textContent = "No pudimos abrir tu cuenta con la contraseña. Ingresa con un código por correo."; $("#eClave").hidden = false; return; }
    if (x.status === 403 && !TOKEN) { $("#tSinCuenta").textContent = `Entraste con ${sesion?.user?.email || "tu correo"}, pero ese correo todavía no tiene una cuenta. El acceso es por aprobación: solicita tu prueba gratuita. Si te invitaron, pide que revisen cómo escribieron tu correo.`; $("#vSinCuenta").hidden = false; $("#salir").hidden = false; return; }
    // Un enlace que no abre la cuenta (vencido, o el compartido de antes): se dice por qué y se ofrece entrar con el correo.
    const porQue = TOKEN && x.status === 403 ? CWError.texto(x) : null;
    if (TOKEN) { TOKEN = null; ss.set("cw-cuenta-token", null); }
    verEntrar();
    if (porQue) { verCodigo(); $("#eCorreo").textContent = porQue; $("#eCorreo").hidden = false; }
    return;
  }
  // Fase 10 · quien viene de Studio (antes «panel nuevo»): si solo venía a entrar, vuelve enseguida; si venía a conectar algo, se le deja un botón para volver.
  if (q.get("volver") === "panel") ss.set("cw-volver", "panel");
  if (ss.get("cw-volver") === "panel" && !IA_PIDE && !CANAL) {
    if (!location.hash && !q.get("code") && !q.get("pago")) { ss.set("cw-volver", null); location.replace("../panel/"); return; }
    if (!$("#volverPanel")) { const v = document.createElement("a"); v.id = "volverPanel"; v.href = "../panel/"; v.className = "btn pri"; v.style.cssText = "position:fixed;right:16px;bottom:16px;z-index:60;box-shadow:0 10px 24px -10px rgba(0,0,0,.5)"; v.textContent = CWIdioma.idioma === "en" ? "← Back to Studio" : "← Volver a Studio"; v.addEventListener("click", () => ss.set("cw-volver", null)); document.body.appendChild(v); }
  }
  $("#vCargando").hidden = true; $("#tabs").hidden = false; $("#salir").hidden = false; $("#saltar").hidden = false; montarCampana();
  if (IA_PIDE) setTimeout(() => verPermiso(), 0);   // una IA pidió conectarse: primero la pantalla de permisos
  CWIdioma.sugerir(D.cuenta.idioma);   // el idioma de la cuenta, si la persona no eligió otro antes
  pintarMarco(); await despuesDeVolver();
  { const hm = location.hash.replace("#", "").match(/^([a-z]+)(?:\?(caso|pz)=(\d+))?$/), h = hm ? hm[1] : ""; ir((h && h !== "permiso" && $(`section[data-v="${h}"]`) ? h : null) || ss.get("cw-cuenta-vista") || "inicio");   // …/cuenta/#ia abre esa pestaña
  if (typeof Llevar !== "undefined") Llevar.alLlegar();   // (Fase 6) si se venía de un «llévame» del asistente, se termina el viaje
    if (hm && hm[2]) { history.replaceState(null, "", location.pathname + location.search + "#" + h); enPanel(hm[2] === "caso" ? "caso" : "post", hm[3]); } }   // …/cuenta/#panel?caso=7 y …#contenido?pz=7: el aviso abre ese caso o esa pieza
  agente();
  if (CANAL && !IA_PIDE) abrirCanal();
  else if (!IA_PIDE && D.usuario.via === "sesion" && D.usuario.clave === false) setTimeout(() => crearClave(true), 300);
}
function pintarMarco() {
  const c = D.cuenta, m = c.marca || {};
  // (8-dic · N15) De usted si la cuenta lo pide: assets/usted.js convierte los textos de la interfaz (los que conoce en.js).
  if (window.Usted) { Usted.poner(c.trato); Usted.vigilar(CWIdioma.conoce); }
  $("#cNombre").textContent = c.nombre; document.title = `${c.nombre} · ${CWIdioma.t("Mi cuenta")}`;
  // «Mejorar plan»: siempre a la vista para quien puede cambiar el plan (no en las cuentas a medida, que no tienen plan que mejorar).
  // (8-dic · N15) Con el plan más alto (Empresas o sin tope) no hay «Mejorar plan»: Esencial y Completo serían bajadas.
  $("#mejorar").hidden = !(D.plan && D.usuario.rol !== "lector") || planTope(); $("#mejorar").textContent = D.plan?.prueba_vencida ? "Elegir un plan" : "Mejorar plan";
  const r = document.documentElement.style;
  if (m.colores?.principal) r.setProperty("--marca", m.colores.principal);
  if (m.colores?.acento) r.setProperty("--acento", m.colores.acento);
  const lg = $("#cLogo");
  if (m.logo) { lg.style.setProperty("--logo", `url("${String(m.logo).replace(/"/g, "%22")}")`); lg.style.aspectRatio = m.logo_ratio || 3.4; lg.hidden = false; } else lg.hidden = true;
  const sel = $("#cCuentas");
  if ((D.cuentas || []).length > 1) { sel.innerHTML = D.cuentas.map((x) => `<option value="${esc(x.id)}" ${x.id === c.id ? "selected" : ""}>${esc(x.nombre)}</option>`).join(""); sel.hidden = false; } else sel.hidden = true;
  const faltan = (D.conexiones || []).filter((x) => ["whatsapp", "instagram"].includes(x.canal) && x.estado !== "conectado" && x.estado !== "demo").length;   // (N15) la demo no falta
  $("#nCon").hidden = !(faltan === 2); $("#nCon").textContent = "!";
}
$("#cCuentas").onchange = (e) => { CUENTA = e.target.value; ss.set("cw-cuenta-elegida", CUENTA); abrir(); };
const fotoAsistente = () => D.cuenta.marca?.asistente_foto || CWImagenes.inicial(D.cuenta.asistente || D.cuenta.nombre, D.cuenta.marca?.colores?.principal);
const puedeCambiar = () => D.usuario.rol !== "lector";
$("#mejorar").onclick = () => irAPlanes();
// Lleva a la lista de planes (pestaña «Plan y consumo»), no al principio de la pestaña.
function irAPlanes() { ss.set("cw-cuenta-planes", "1"); ir("plan"); }
const enPrueba = (p) => !!p && p.prueba_hasta != null;
// (8-dic · N15) ¿Ya tiene el plan más alto? Lo dice el servidor (plan_tope); si todavía no lo manda: Empresas o créditos sin tope.
const planTope = (d = D) => !!d && (d.plan_tope === true || d.plan?.plan === "empresas" || d.consumo?.nivel === "sin_tope");
const nombrePlan = (p, etiqueta) => (enPrueba(p) ? "Prueba gratuita" : p?.nombre ? "Plan " + p.nombre : (etiqueta || ""));
// Los avisos con llamado a la acción: la prueba (días que quedan o «terminó») y los límites del plan al 80 % y al 100 %
// (créditos, espacio y canales). Salen de lo que ya trae «inicio»: no hay consultas nuevas.
function llamados(d) {
  const p = d.plan, out = [];
  if (!p) return out;
  const cta = D.usuario.rol === "lector" || planTope(d) ? "" : `<button class="btn chico pri" type="button" data-planes>${p.prueba_vencida ? "Elegir un plan" : "Mejorar plan"}</button>`;
  const pedido = !p.plan_pedido ? "" : p.pago_transferencia ? `<span>Ya pediste un plan: termina el pago en «Plan y consumo».</span>` : `<span>Ya pediste un plan: el equipo te escribe hoy.</span>`;
  if (enPrueba(p)) {
    if (p.prueba_vencida) out.push(`<div class="c12 llamado tope" data-llamado="prueba-fin"><div class="tx"><b>Tu prueba terminó — elige un plan</b><span>Tu asistente dejó de responder y sigue escuchando. No se borró nada: todo lo tuyo está aquí.</span>${pedido}</div>${cta}</div>`);
    else out.push(`<div class="c12 llamado prueba" data-llamado="prueba"><div class="dias-n">${Number(p.prueba_dias)}<small>${Number(p.prueba_dias) === 1 ? "día" : "días"}</small></div><div class="tx"><b>${Number(p.prueba_dias) === 1 ? "Te queda 1 día de prueba" : `Te quedan ${Number(p.prueba_dias)} días de prueba`}</b><span>Termina el ${esc(fecha(p.prueba_hasta))}. Elige un plan antes para que tu asistente no deje de responder.</span>${pedido}</div>${cta}</div>`);
  }
  if (p.prueba_vencida) return out;   // con la prueba terminada, lo demás sobra
  const nivel = (pct) => (pct >= 100 ? "tope" : pct >= 80 ? "cerca" : null);
  const c = d.consumo, a = d.almacenamiento, lim = p.limites || {};
  const uno = (clave, n, titulo, texto) => { if (n) out.push(`<div class="c12 llamado ${n}" data-llamado="${clave}-${n === "tope" ? 100 : 80}"><div class="tx"><b>${titulo}</b><span>${texto}</span></div>${cta}</div>`); };
  if (c && c.total != null) { const pct = Number(c.total) > 0 ? Number(c.usados) / Number(c.total) * 100 : 100, n = nivel(pct);
    uno("creditos", n, n === "tope" ? "Usaste todos los créditos de este mes" : `Ya usaste el ${Math.floor(pct)} % de tus créditos`, n === "tope" ? `Tu asistente dejó de responder hasta el ${esc(fecha(c.reinicia))}. Con un plan más grande vuelve a responder hoy.` : `Llevas ${num(c.usados)} de ${num(c.total)}. Al llegar al 100 %, tu asistente deja de responder hasta el mes siguiente.`); }
  if (a && a.limite_bytes != null) { const pct = Number(a.limite_bytes) > 0 ? Number(a.bytes || 0) / Number(a.limite_bytes) * 100 : 100, n = nivel(pct);
    uno("espacio", n, n === "tope" ? "Tu espacio para archivos está lleno" : `Tus archivos ocupan el ${Math.floor(pct)} % de tu espacio`, n === "tope" ? "No puedes subir más fotos ni videos. Libera espacio o mejora tu plan." : `Llevas ${mb(a.bytes || 0)} de ${mb(a.limite_bytes)}.`); }
  if (lim.canales != null) { const usados = (d.conexiones || []).filter((x) => ["whatsapp", "instagram"].includes(x.canal) && x.estado !== "sin_conectar" && x.estado !== "no_disponible" && x.estado !== "demo").length, pct = Number(lim.canales) > 0 ? usados / Number(lim.canales) * 100 : 100, n = nivel(pct);
    uno("canales", n, n === "tope" ? "Ya usas todos los canales de tu plan" : `Usas ${usados} de ${Number(lim.canales)} canales`, n === "tope" ? `Tu plan incluye ${Number(lim.canales) === 1 ? "1 canal" : Number(lim.canales) + " canales"}. Para conectar otro, mejora tu plan.` : "Te queda poco margen para conectar más canales."); }
  return out;
}
document.addEventListener("click", (e) => { if (e.target.closest("[data-planes]")) { e.preventDefault(); irAPlanes(); } });

function ir(v, desdeAdentro) {
  if (!$(`section[data-v="${v}"]`)) v = "inicio";
  vista = v; ss.set("cw-cuenta-vista", v);
  for (const b of $$("#tabs button")) { b.classList.toggle("on", b.dataset.v === v); if (b.dataset.v) b.toggleAttribute("aria-current", b.dataset.v === v); }
  { const h = $("#hPestana"), propio = ["inicio", "plan", "permiso"].includes(v), bt = $(`#tabs button[data-v="${v}"]`); h.hidden = propio; h.textContent = propio || !bt ? "" : (bt.firstChild?.textContent || bt.textContent).trim(); }
  $(`#tabs button[data-v="${v}"]`)?.scrollIntoView({ block: "nearest", inline: "nearest" });
  // Contenido: arriba, lo que la cuenta elige (cuántas piezas y cuánto gastan) y su muestra; debajo, el panel de siempre para ver y aprobar.
  for (const s of $$("section[data-v]")) s.hidden = !(s.dataset.v === v || (v === "contenido" && s.dataset.v === "panel"));
  const falla = (x) => { if (vista !== v) return; const sec = $(`section[data-v="${v}"]`); if (sec) sec.innerHTML = noCargo(x); };
  try { const r = ({ inicio: vInicio, panel: () => vPanel("panel", desdeAdentro), contenido: () => { const c = vContenido(); vPanel("contenido", desdeAdentro); return c; }, conexiones: vConexiones, archivos: vArchivos, plan: vPlan, ajustes: vAjustes, escalar: vEscalar, ia: vIA, permiso: () => {} })[v](); if (r && r.catch) r.catch(falla); } catch (x) { falla(x); }
  window.scrollTo({ top: 0 });
}
$("#tabs").addEventListener("click", (e) => { const b = e.target.closest("button[data-v]"); if (b) ir(b.dataset.v); });
document.addEventListener("click", (e) => { const b = e.target.closest("[data-ir]"); if (b) { e.preventDefault(); ir(b.dataset.ir); } });

// ---------- Inicio ----------
function barra(c) {
  if (!c || c.total == null) return `<p class="ayuda">Tu plan es a medida: no tiene un tope de créditos. Este mes llevas <b>${num(c?.usados)}</b>.</p>`;
  return `<div class="cifra">${num(c.usados)} <small>de ${num(c.total)} créditos este mes</small></div><div class="barra ${esc(c.nivel)}"><i style="width:${Math.min(100, c.pct || 0)}%"></i></div>
    <p class="ayuda">${c.nivel === "agotado" ? `<b>Tu asistente dejó de responder</b>: sigue escuchando y tu panel muestra todo. Vuelve a responder el ${esc(fecha(c.reinicia))} o al mejorar tu plan.` : `Te quedan ${num(c.restantes)}. Se reinician el ${esc(fecha(c.reinicia))}.`}</p>${ritmo(c)}`;
}
// Mejora 9 (4-dic · Fase 2): «A este ritmo te alcanzan hasta el…», con la proyección del mes (cli_creditos_mes) y «Mejorar plan».
function ritmo(c) {
  if (!c || c.total == null || c.nivel === "agotado" || !c.reinicia || !(Number(c.proyeccion) > 0)) return "";
  const fin = new Date(c.reinicia + "T12:00:00Z"), ini = new Date(Date.UTC(fin.getUTCFullYear(), fin.getUTCMonth() - 1, 1, 12));
  const porDia = Number(c.proyeccion) / Math.max(28, Math.round((fin - ini) / 864e5)), quedan = Number(c.restantes ?? Number(c.total) - Number(c.usados));
  if (!(quedan > 0)) return "";
  const f = new Date(Date.now() + (quedan / porDia) * 864e5);
  if (f >= fin) return `<p class="ayuda ritmo" data-ritmo>A este ritmo te alcanzan para todo el mes.</p>`;
  const puedeMejorar = D.plan && D.usuario?.rol !== "lector" && !planTope();
  return `<p class="ayuda ritmo corto" data-ritmo><b>A este ritmo te alcanzan hasta el ${esc(f.toLocaleDateString(CWIdioma.loc(), { day: "numeric", month: "long", timeZone: "America/Guayaquil" }))}.</b>${puedeMejorar ? ` <button class="btn chico pri" type="button" data-planes>Mejorar plan</button>` : ""}</p>`;
}
const TXT_AVISO = { creditos_80: "Ya usaste el 80 % de tus créditos de este mes.", creditos_100: "Usaste todos los créditos del mes: tu asistente escucha pero no responde.", almacenamiento_90: "Tus archivos ocupan más del 90 % de tu espacio.",
  prueba_por_terminar: null, prueba_terminada: null,
  cobro_proximo: (d) => `Tu plan se renueva el ${fecha(d.el)}${d.automatico ? " con tu tarjeta guardada" : ": el equipo te contacta para el pago"}.`, cobro_fallido: (d) => `No pudimos cobrar tu plan. Tienes hasta el ${fecha(d.gracia_hasta)} para ponerte al día; después tu cuenta pasa al plan gratis (no se borra nada).`,
  baja_a_gratis: "Tu cuenta pasó al plan gratis. Todo lo tuyo sigue aquí.",
  ia_aprobo: (d) => `Una IA conectada («${d.conexion}») aprobó contenido por primera vez. Puedes revisarlo o quitarle el permiso en Conexiones de IA.` };
function vInicio() {
  // Los avisos de créditos, espacio y prueba ya salen como llamados (arriba): de la lista de avisos quedan los de cobros.
  const c = D.cuenta, r = D.resumen || {}, ll = llamados(D), av = (D.avisos || []).filter((a) => TXT_AVISO[a.clave] && !(D.plan && /^(creditos_|almacenamiento_)/.test(a.clave))).slice(0, 3);
  const mejora = D.plan && !D.plan.prueba_vencida && D.usuario.rol !== "lector" && !planTope() && !ll.some((x) => /data-llamado="(creditos|espacio|canales)/.test(x));
  $('section[data-v="inicio"]').innerHTML = `<div class="rejilla">
    <div class="c12"><p class="et">${esc(nombrePlan(D.plan, D.plan_etiqueta))}</p><h1>Hola${primerNombre(D.usuario.nombre) ? `, <span data-nt>${esc(primerNombre(D.usuario.nombre))}</span>` : ""}</h1></div>
    ${D.suspendida ? `<div class="c12 aviso mal">Tu cuenta está en pausa. Escríbenos y la reactivamos.</div>` : ""}
    ${D.alta?.pendiente && D.usuario.rol !== "lector" ? `<div class="c12 llamado cerca" data-llamado="alta"><div class="tx"><b>Termina tu alta</b><span>Son unos 10 minutos: los datos de tu negocio y las condiciones del servicio. Hasta entonces tu asistente no empieza.</span></div>${D.usuario.rol === "dueno" && D.usuario.via === "sesion" ? `<button class="btn chico pri" type="button" data-ir-alta>Ir a mi alta</button>` : `<span class="ayuda">El alta la termina la persona dueña de la cuenta, entrando con su correo.</span>`}</div>` : ""}
    ${ll.join("")}
    ${av.map((a) => `<div class="c12 aviso info">${esc(typeof TXT_AVISO[a.clave] === "function" ? TXT_AVISO[a.clave](a.datos || {}) : TXT_AVISO[a.clave] || "")} <a href="#" data-ir="plan">Ver mi plan</a></div>`).join("")}
    <div class="tarjeta c8"><h2>Tu consumo</h2>${barra(D.consumo)}<div class="acciones"><button class="btn chico" data-ir="plan">Ver el detalle</button></div></div>
    <div class="tarjeta c4"><div class="asis"><img src="${esc(fotoAsistente())}" alt="" loading="lazy" decoding="async"><div><h2 style="margin:0"${c.asistente ? " data-nt" : ""}>${esc(c.asistente || "Tu asistente")}</h2><p class="ayuda">${D.suspendida ? "en pausa" : "atiende las 24 horas"}</p></div></div>
      <div class="acciones"><button class="btn chico oscuro" id="probar" type="button">Probar mi asistente</button><button class="btn chico" data-ir="ajustes">Cambiar nombre o foto</button></div></div>
    <div class="tarjeta c6"><h2>Para dejarlo listo</h2><ul class="pasos">${(D.pasos || []).map((p) => `<li class="${p.hecho ? "hecho" : ""}" ${p.hecho ? "" : `data-paso="${esc(p.pestana)}"`}><span class="ic">${p.hecho ? "✓" : ""}</span><span>${esc(p.texto)}</span></li>`).join("")}</ul></div>
    <div class="tarjeta c6"><h2>Últimos 7 días</h2><div class="kpis"><div><b>${num(r.mensajes_7d)}</b><span class="ayuda">mensajes recibidos</span></div><div><b>${num(r.casos_abiertos)}</b><span class="ayuda">casos abiertos</span></div><div><b>${num(r.graves_7d)}</b><span class="ayuda">quejas graves</span></div>${r.para_atender != null ? `<div><b>${num(r.para_atender)}</b><span class="ayuda">para atender</span></div>` : ""}</div>
      <div class="acciones"><button class="btn chico pri" data-ir="panel">Abrir conversaciones</button>${puedeCambiar() ? `<button class="btn chico" id="abrirApp" type="button">Instalar la app en mi celular</button>` : ""}</div></div>
    ${mejora ? `<div class="tarjeta c12 mejora" data-llamado="mejora"><div class="llamado" style="border:0;background:none;padding:0"><div class="tx"><b>¿Tu negocio necesita más?</b><span>Más respuestas al mes, más canales, contenido semanal y publicación en tus redes. Elige tu plan y el equipo te escribe hoy para activarlo.</span></div><button class="btn pri" type="button" data-planes>Mejorar plan</button></div></div>` : ""}
  </div>`;
  for (const b of $$("[data-ir-alta]")) b.onclick = () => volverAlAlta();
  for (const li of $$(".pasos li[data-paso]")) li.onclick = () => (li.dataset.paso === "alta" ? volverAlAlta() : ir(li.dataset.paso));
  if ($("#abrirApp")) $("#abrirApp").onclick = instalarApp;
  $("#probar").onclick = probarAsistente;
}
// La app se instala con un enlace personal (se renueva solo). Se muestra una vez, con su código para escanear desde el celular.
async function instalarApp() {
  const fin = ocupado($("#abrirApp"), "Preparando…");
  try {
    const r = await api("app_enlace"), enlace = "../bosco/" + new URL(r.app).hash;
    dialogo(`<h2>La app en tu celular</h2><p class="ayuda">Escanea este código con la cámara de tu celular y toca «Instalar». Ahí te llegan los avisos de quejas graves. Es tu enlace personal: no lo compartas.</p><div id="qrApp" style="display:grid;place-items:center;margin:14px 0"></div><div class="acciones"><a class="btn pri" href="${esc(enlace)}" target="_blank" rel="noopener" id="appAbrir">Abrirla aquí</a><button class="btn" data-cerrar type="button">Cerrar</button></div>`);
    try { new QRCode($("#qrApp"), { text: new URL(enlace, location.href).href, width: 180, height: 180, colorDark: "#0A0908", colorLight: "#ffffff" }); } catch (e) { $("#qrApp").textContent = ""; }
  } catch (x) { if (x.status !== 402) dialogo(`<h2>La app</h2><p>${esc(CWError.texto(x))}</p><div class="acciones"><button class="btn" data-cerrar>Cerrar</button></div>`); } finally { fin(); }
}
async function volverAlAlta() { try { const r = await api("alta_enlace"); location.href = "../alta/" + new URL(r.alta).hash; } catch (x) { dialogo(`<h2>Tu alta</h2><p>${esc(CWError.texto(x))}</p><div class="acciones"><button class="btn" data-cerrar>Cerrar</button></div>`); } }
// El mismo chat que verán sus clientes en su web, con su marca.
function probarAsistente() { if (window.CWChatCliente) return window.CWChatCliente.abrir(); const s = document.createElement("script"); s.src = "../asistente/cliente.js"; s.dataset.cuenta = D.cuenta.slug; s.dataset.abrir = "1"; s.dataset.api = SUPABASE_URL + "/functions/v1"; document.body.appendChild(s); }

// ---------- Fase 7 · Contenido: cuántas piezas por semana, cuánto gastan y la muestra de la prueba (en español y en inglés) ----------
const TC = {
  es: { titulo: "Tu contenido de cada semana", ayuda: "Tú eliges cuánto. Cada pieza gasta créditos de tu plan y nada se publica sin tu aprobación.", posts: "Publicaciones por semana", postsTx: "Posts y carruseles con tus fotos.", hist: "Historias por día", histTx: "Verticales, de lunes a domingo. Las apruebas todas de un toque.", reels: "Reels con voz por semana", reelsTx: "Video vertical con tus fotos, voz y subtítulos.",
    noPlan: "No incluido en tu plan.", mejorar: "Mejorar plan", voz: "Voz de tus reels", vozCasa: "La voz de la casa", gasto: (c, m) => `Esta configuración gasta ${c} créditos por semana (unos ${m} al mes).`, detalle: (p, h, r, t) => `${p} × ${t.pieza} + ${h} historias × ${t.historia} + ${r} reels × ${t.reel_voz}`,
    quedan: (n) => `Te quedan ${n} créditos este mes.`, sinTope: "Tu plan no tiene tope de créditos.", corto: (f) => `No te alcanza para tu próxima tanda: faltan ${f} créditos. Si no cambias nada, saldrá con lo que alcance (primero se quitan reels, después historias).`, extra: "Pedir créditos extra", proxima: (f) => `Tu próxima tanda se arma el ${f}.`, guardar: "Guardar", guardado: "Guardado.", max: (n) => `hasta ${n}`,
    muestra: "Tu muestra de contenido", muestraTx: "Tres publicaciones hechas con lo que te escribieron tus clientes. Puedes descargarlas; no se publican.", cinta: "Esto es lo que recibirías cada semana", descargar: "Descargar", copiar: "Copiar texto", copiado: "Copiado",
    prueba: "Durante tu prueba recibes una muestra de 3 publicaciones hechas con lo que te escriben tus clientes. Con un plan, tu contenido llega cada semana: publicaciones, historias diarias y, en los planes mayores, reels con voz.", pronto: "Tu muestra llega hacia el día 5 de tu prueba.", sinTanda: "Tu plan no incluye el contenido semanal.",
    extraMsg: (e) => `Hola. Soy de ${e}. Quiero créditos extra para mi contenido de este mes en Digital Whisper.`, abajo: "Abajo ves tu contenido para revisarlo y aprobarlo.",
    cambiar: "Cambiar cantidades", plegar: "Cerrar", resumen: (p, h, r, c) => `${p} ${p === 1 ? "publicación" : "publicaciones"} por semana · ${h} ${h === 1 ? "historia" : "historias"} al día · ${r} ${r === 1 ? "reel" : "reels"} · ${c} créditos por semana`, cortoRes: (f) => `No te alcanza para tu próxima tanda: faltan ${f} créditos.` },
  en: { titulo: "Your content, every week", ayuda: "You choose how much. Each piece uses credits from your plan and nothing is published without your approval.", posts: "Posts per week", postsTx: "Posts and carousels with your photos.", hist: "Stories per day", histTx: "Vertical, Monday to Sunday. You approve them all in one tap.", reels: "Reels with voice-over per week", reelsTx: "Vertical video with your photos, voice and captions.",
    noPlan: "Not included in your plan.", mejorar: "Upgrade", voz: "Voice for your reels", vozCasa: "The house voice", gasto: (c, m) => `This setup uses ${c} credits per week (about ${m} per month).`, detalle: (p, h, r, t) => `${p} × ${t.pieza} + ${h} stories × ${t.historia} + ${r} reels × ${t.reel_voz}`,
    quedan: (n) => `You have ${n} credits left this month.`, sinTope: "Your plan has no credit cap.", corto: (f) => `Not enough for your next batch: you are ${f} credits short. If you change nothing, it will go out with what fits (reels are dropped first, then stories).`, extra: "Ask for extra credits", proxima: (f) => `Your next batch is prepared on ${f}.`, guardar: "Save", guardado: "Saved.", max: (n) => `up to ${n}`,
    muestra: "Your content sample", muestraTx: "Three posts made from what your customers wrote to you. You can download them; they are not published.", cinta: "This is what you would get every week", descargar: "Download", copiar: "Copy text", copiado: "Copied",
    prueba: "During your trial you get a sample of 3 posts made from what your customers write to you. With a plan, your content arrives every week: posts, daily stories and, on the higher plans, reels with voice-over.", pronto: "Your sample arrives around day 5 of your trial.", sinTanda: "Your plan does not include weekly content.",
    extraMsg: (e) => `Hi. I'm from ${e}. I'd like extra credits for my content this month on Digital Whisper.`, abajo: "Below is your content to review and approve.",
    cambiar: "Change quantities", plegar: "Close", resumen: (p, h, r, c) => `${p} ${p === 1 ? "post" : "posts"} per week · ${h} ${h === 1 ? "story" : "stories"} per day · ${r} ${r === 1 ? "reel" : "reels"} · ${c} credits per week`, cortoRes: (f) => `Not enough for your next batch: you are ${f} credits short.` },
};
let CT = null;
async function vContenido() {
  const s = $('section[data-v="contenido"]');
  if (!CT) { s.innerHTML = `<div class="tarjeta"><span class="cargando"></span></div>`; try { CT = await api("contenido"); } catch (x) { s.innerHTML = ""; return; } }
  pintarContenido();
}
function pintarContenido(aviso = "") {
  const s = $('section[data-v="contenido"]'), L = TC[CWIdioma.idioma === "en" ? "en" : "es"], r = CT, pz = r.piezas || {}, mx = pz.max || {}, pv = r.prevision || {}, t = pv.tarifa || { pieza: 3, historia: 1, reel_voz: 25 };
  const v = CT.elige || (CT.elige = { posts: pz.posts_semana || 0, hist: pz.historias_dia || 0, reels: pz.reels_semana || 0, voz: r.voz || "" });
  const incluye = (mx.posts_semana || 0) + (mx.historias_dia || 0) + (mx.reels_semana || 0) > 0;
  let h = "";
  if ((r.muestra || []).length) h += `<div class="tarjeta" id="muestra" style="margin-bottom:16px"><h2>${esc(L.muestra)}</h2><p class="ayuda">${esc(L.muestraTx)}</p><div class="mu">${r.muestra.map((m) => `<article><div class="cinta"><span>${esc(L.cinta)}</span><a href="#plan" data-planes>${esc(L.mejorar)}</a></div>${m.imagenes[0] ? `<img src="${esc(m.imagenes[0])}" alt="" loading="lazy" decoding="async">` : ""}<div class="tx"><b>${esc(m.titulo)}</b><div class="pq">${esc(m.por_que || "")}</div><div class="cap">${esc(m.texto || "")}</div><div class="ac">${m.imagenes.map((u, i) => `<a class="btn chico" href="${esc(u)}" target="_blank" rel="noopener" download>${esc(L.descargar)}${m.imagenes.length > 1 ? " " + (i + 1) : ""}</a>`).join("")}<button type="button" class="btn chico" data-copia="${esc([m.texto, (m.hashtags || []).join(" ")].filter(Boolean).join("\n\n"))}">${esc(L.copiar)}</button></div></div></article>`).join("")}</div></div>`;
  if (!incluye) {
    const enPrueba = D.plan?.prueba_hasta != null;
    h += `<div class="tarjeta" id="piezas"><h2>${esc(L.titulo)}</h2><p class="ayuda">${esc(enPrueba ? L.prueba : L.sinTanda)}${enPrueba && !(r.muestra || []).length ? " " + esc(L.pronto) : ""}</p><div class="acciones" style="justify-content:flex-start"><button class="btn pri" data-planes>${esc(L.mejorar)}</button></div></div>`;
  } else {
    const semana = v.posts * t.pieza + v.hist * 7 * t.historia + v.reels * t.reel_voz, rest = pv.restantes, corto = rest != null && semana > rest;
    const paso = (k, n, max, min) => `<div class="paso"><button type="button" data-pz="${k}" data-d="-1" ${n <= min ? "disabled" : ""} aria-label="−">−</button><output id="pz-${k}">${n}</output><button type="button" data-pz="${k}" data-d="1" ${n >= max ? "disabled" : ""} aria-label="+">+</button><small>${esc(L.max(max))}</small></div>`;
    const caja = (k, tit, tx, n, max, min) => max > 0 ? `<div><b>${esc(tit)}</b><small>${esc(tx)}</small>${paso(k, n, max, min)}</div>` : `<div class="cand"><b>${ico("candado")} ${esc(tit)}</b><small>${esc(tx)}</small><p style="margin:8px 0 0;font-size:14px">${esc(L.noPlan)} <a href="#plan" data-planes>${esc(L.mejorar)}</a></p></div>`;
    const abierta = CT.abierta ?? false;
    h += `<div class="tarjeta" id="piezas"><details class="pz-mas" id="pzMas" ${abierta ? "open" : ""}><summary><h2>${esc(L.titulo)}</h2><span class="pz-res${corto ? " corto" : ""}" id="pzRes">${esc(corto ? L.cortoRes(num(semana - rest)) : L.resumen(v.posts, v.hist, v.reels, num(semana)))}</span><span class="btn chico pz-abrir">${esc(L.cambiar)}</span><span class="btn chico pz-cerrar">${esc(L.plegar)}</span></summary><p class="ayuda">${esc(L.ayuda)}</p><div class="pz">${caja("posts", L.posts, L.postsTx, v.posts, mx.posts_semana || 0, 1)}${caja("hist", L.hist, L.histTx, v.hist, mx.historias_dia || 0, 0)}${caja("reels", L.reels, L.reelsTx, v.reels, mx.reels_semana || 0, 0)}</div>
      ${(mx.reels_semana || 0) > 0 && (r.voces || []).length ? `<label for="pzVoz" style="margin-top:14px">${esc(L.voz)}</label><select id="pzVoz" style="max-width:320px"><option value="">${esc(L.vozCasa)}</option>${r.voces.map((x) => `<option value="${esc(x.id)}" ${x.id === v.voz ? "selected" : ""}>${esc(x.nombre)}</option>`).join("")}</select>` : ""}
      <div class="pz-gasto${corto ? " corto" : ""}" id="pzGasto"><b>${esc(L.gasto(num(semana), num(Math.round(semana * 30.4 / 7))))}</b><div>${esc(L.detalle(v.posts, v.hist * 7, v.reels, t))} · ${esc(rest == null ? L.sinTope : L.quedan(num(rest)))}</div>
        ${corto ? `<div style="margin-top:6px">${esc(L.corto(num(semana - rest)))}</div><div class="ac"><button class="btn pri chico" data-planes>${esc(L.mejorar)}</button><a class="btn chico" target="_blank" rel="noopener" href="https://wa.me/593969235680?text=${encodeURIComponent(L.extraMsg(D.cuenta.nombre))}">${esc(L.extra)}</a></div>` : ""}</div>
      <p class="ayuda" style="margin:10px 0 0">${pv.proxima_tanda ? esc(L.proxima(new Date(pv.proxima_tanda).toLocaleString(CWIdioma.loc(), { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", timeZone: "America/Guayaquil" }))) + " " : ""}${esc(L.abajo)}</p>
      <div class="acciones" style="justify-content:flex-start;margin-top:12px"><button class="btn oscuro" id="pzGuardar">${esc(L.guardar)}</button><span class="ayuda" id="pzAviso" style="margin:0">${esc(aviso)}</span></div></details></div>`;
  }
  s.innerHTML = h + `<div style="height:16px"></div>`;
  const dm = $("#pzMas"); if (dm) dm.ontoggle = () => { CT.abierta = dm.open; };
  const g = $("#pzGuardar");
  if (g) g.onclick = async () => {
    g.disabled = true;
    try { const n = await api("contenido_guardar", { posts_semana: v.posts, historias_dia: v.hist, reels_semana: v.reels, ...($("#pzVoz") ? { voz: $("#pzVoz").value } : {}) }); CT = n; pintarContenido(L.guardado); }
    catch (x) { $("#pzAviso").textContent = CWError.texto(x); g.disabled = false; }
  };
  const vz = $("#pzVoz"); if (vz) vz.onchange = () => { v.voz = vz.value; };
}
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-pz]");
  if (b && CT) { const mx = CT.piezas.max, lim = { posts: [1, mx.posts_semana], hist: [0, mx.historias_dia], reels: [0, mx.reels_semana] }[b.dataset.pz]; CT.elige[b.dataset.pz] = Math.max(lim[0], Math.min(lim[1], CT.elige[b.dataset.pz] + Number(b.dataset.d))); pintarContenido(); return; }
  const c = e.target.closest("[data-copia]"); if (c) { try { navigator.clipboard.writeText(c.dataset.copia); } catch (x) { /* sin portapapeles */ } c.textContent = TC[CWIdioma.idioma === "en" ? "en" : "es"].copiado; }
});

// ---------- La campana de avisos (Fase 5 · 4-dic) ----------
// Habla con panel-cliente con el mismo enlace que usa el panel de adentro. Cada aviso lleva al lugar exacto.
const API_PANEL = API.replace("cuenta-cliente", "panel-cliente");
async function llamarPanel(c, otra = true) {
  if (!D?.panel?.token) throw new Error("sin panel");
  const r = await fetch(API_PANEL, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ token: D.panel.token, v: 3, ...c }) });
  const j = await r.json().catch(() => ({}));
  if (r.status === 401 && otra && !TOKEN) { try { D.panel = await api("panel_token"); } catch (x) { throw new Error("sesión vencida"); } return llamarPanel(c, false); }
  if (!r.ok || j.error) throw new Error(j.error || "No se pudo completar.");
  return j;
}
// El panel de adentro (escucha) abre una pieza o un caso cuando ya cargó: se le pregunta cada medio segundo, hasta 20 s.
function enPanel(tipo, id) {
  let n = 0;
  const t = setInterval(() => {
    const f = $('section[data-v="panel"] iframe'); let ok = false;
    try { ok = !!f?.contentWindow?.abrirDesdeAviso?.(tipo, id); } catch (x) { /* todavía cargando */ }
    if (ok || ++n > 40) clearInterval(t);
  }, 500);
}
function abrirAviso(a) {
  const d = a?.destino || {}, v = d.v;
  if (v === "aprobar") { ir("contenido"); if (d.post) enPanel("post", d.post); }
  else if (v === "casos") { ir("panel"); if (d.caso) enPanel("caso", d.caso); }
  else if (v === "plan") ir("plan");
  else if (v === "canales") ir("conexiones");
  else if (v === "crear" || v === "mercado" || v === "ads") location.href = "../panel/#/" + v;
  else ir("inicio");
}
// (Fase 6) El asistente lleva al lugar exacto. Lo del panel de escucha está dentro de «Conversaciones»: se abre y se le pide al
// panel que resalte (se insiste hasta que termine de cargar).
if (typeof Llevar !== "undefined") Llevar.aqui("cuenta", {
  ir: (d) => { if (d.v) ir(d.v); },
  panel: (k, texto) => {
    ir("panel"); let n = 0, listo = 0;
    // El panel recién abierto se acomoda en su primera pestaña un momento después de cargar: se espera a que esté quieto
    // (tres miradas seguidas) y recién ahí se le pide ir al lugar.
    const t = setInterval(() => {
      const f = $('section[data-v="panel"] iframe'); let ok = false;
      try { const w = f?.contentWindow; ok = !!(w?.Llevar && w.document.readyState === "complete" && w.document.querySelector("#vPanel:not(.oculto)")); listo = ok ? listo + 1 : 0; if (listo >= 3) w.Llevar.ir(k, texto); } catch (x) { listo = 0; /* todavía cargando */ }
      if (listo >= 3 || ++n > 60) clearInterval(t);
    }, 400);
  },
});
function montarCampana() {
  if (window.campanaDW || typeof Campana === "undefined" || !D?.panel?.token) return;
  window.campanaDW = Campana.montar($("#campanaHost"), { llamar: llamarPanel, abrir: abrirAviso, idioma: () => CWIdioma.idioma, base: "../" });
}

// ---------- Conversaciones y Contenido: el panel de siempre, dentro de la cuenta ----------
// (Fase 9) El panel va sin su propia cabecera: Mi cuenta ya dice de quién es y en qué pestaña estás. Se le avisa el modo
// («panel» en Conversaciones, «contenido» en Contenido) y, si adentro se salta de uno a otro, Mi cuenta marca su pestaña.
function vPanel(cual, desdeAdentro) {
  const s = $('section[data-v="panel"]');
  if (!D.panel?.token) { s.innerHTML = `<div class="tarjeta"><h2>Todavía no disponible</h2><p class="ayuda">Termina de configurar tu cuenta para abrir esta parte.</p></div>`; return; }
  let f = s.querySelector("iframe");
  // Se le dice el modo al panel y, solo si hace falta, se le pide cambiar de pestaña: de Contenido a Conversaciones vuelve al
  // resumen; si ya estaba en una pestaña de conversaciones (por ejemplo, en un caso), se queda donde estaba.
  const acomodar = (modo) => { try { const w = f.contentWindow; if (!w.irA) return; w.modoCuenta?.(modo); const actual = w.pestanaActual ? w.pestanaActual() : null;
    if (actual == null || (modo === "contenido" ? actual !== "contenido" : actual === "contenido")) w.irA(modo === "contenido" ? "contenido" : "resumen"); } catch (e) { /* el panel todavía está cargando */ } };
  if (!f) { s.innerHTML = `<iframe class="panel" title="${cual === "contenido" ? "Tu contenido" : "Tus conversaciones"}" src="../escucha/#t=${esc(D.panel.token)}${cual === "contenido" ? "&contenido" : ""}"></iframe>`; f = s.querySelector("iframe");
    f.addEventListener("load", () => { altoPanel(f); setTimeout(() => { if (vista === "contenido" || vista === "panel") acomodar(vista); }, 600); }); }
  else if (!desdeAdentro) acomodar(cual === "contenido" ? "contenido" : "panel");
  requestAnimationFrame(ventanaPanel);
}
// (8-dic · N7, pedido de Matías: «un solo desplazamiento por pantalla») El panel ya no tiene su propia barra: Mi cuenta le pone
// el alto de lo que tiene adentro, así se baja con la página. Y le avisa qué parte de él está a la vista (--vt: desde dónde,
// --vh: cuánto), para que lo que flota adentro (la barra «Seleccionar todos», los filtros, las hojas, las ventanas y los avisos)
// quede en la parte que se ve. Si algo de esto falla, el panel sigue como antes, con su alto fijo y su barra.
function altoPanel(f) {
  let w, d; try { w = f.contentWindow; d = f.contentDocument; } catch (e) { return; }
  if (!w || !d?.body || typeof w.ResizeObserver !== "function") return;
  const medir = () => {
    if (!f.isConnected || f.closest("[hidden]")) return;
    const h = Math.ceil(d.documentElement.getBoundingClientRect().height), borde = f.offsetHeight - f.clientHeight;
    if (h > 40 && Math.abs(h + borde - f.offsetHeight) > 1) f.style.height = h + borde + "px";
    ventanaPanel();
  };
  try { d.documentElement.classList.add("alto-auto"); f.classList.add("alto-auto"); new w.ResizeObserver(medir).observe(d.body); medir(); } catch (e) { /* queda con su alto fijo */ }
  // Con una hoja o una ventana del panel abierta, la página de atrás no se mueve (un solo desplazamiento a la vez).
  try { const hoja = () => document.documentElement.classList.toggle("panel-hoja", !!d.querySelector(".velo.on, .modal-velo:not(.oculto), dialog[open]"));
    new w.MutationObserver(hoja).observe(d.body, { subtree: true, attributes: true, attributeFilter: ["class", "open"] }); hoja(); } catch (e) { /* sin esto, solo no se bloquea */ }
}
function ventanaPanel() {
  const f = $('section[data-v="panel"] iframe.alto-auto'); if (!f || f.closest("[hidden]")) return;
  let d; try { d = f.contentDocument; } catch (e) { return; }
  if (!d?.documentElement) return;
  const r = f.getBoundingClientRect(), tb = $("#tabs"), arriba = tb && !tb.hidden ? Math.max(0, tb.getBoundingClientRect().bottom) : 0, y = r.top + f.clientTop;
  const vt = Math.max(0, arriba - y), vh = Math.max(160, Math.min(innerHeight, r.bottom) - Math.max(arriba, y));
  d.documentElement.style.setProperty("--vt", Math.round(vt) + "px"); d.documentElement.style.setProperty("--vh", Math.round(vh) + "px");
}
{ let pend = false; const pedir = () => { if (pend) return; pend = true; requestAnimationFrame(() => { pend = false; ventanaPanel(); }); };
  addEventListener("scroll", pedir, { passive: true }); addEventListener("resize", pedir); }
window.addEventListener("message", (e) => { if (e.origin !== location.origin || e.data?.cw !== "panel-ir" || !D) return; const v = e.data.v === "contenido" ? "contenido" : "panel"; if ((vista === "panel" || vista === "contenido") && vista !== v) ir(v, true); });

// ---------- Quién atiende (Fase 6 · 4-dic): a quién se escala cada problema, por marca ----------
// Una fila por tipo de problema. Se guarda al elegir. El caso nace con su responsable, su campana le avisa y, cuando cuenta
// cómo lo resolvió, el asistente lo aprende. El WhatsApp al responsable nace apagado y dice qué falta.
let QA = null;
const QA_OTRA = "__otra__";
function qaRegla(marca, tipo) { return (QA.reglas || []).find((r) => r.marca === marca && r.tipo === tipo) || null; }
function qaHereda(marca, tipo) {   // lo que aplica si esta fila queda vacía (igual que el servidor)
  const de = (m, t) => qaRegla(m, t);
  return (marca ? de("", tipo) : null) || (tipo === "queja_grave" ? de(marca, "queja") || (marca ? de("", "queja") : null) : null);
}
function qaFila(marca, t) {
  const r = qaRegla(marca, t.id), her = r ? null : qaHereda(marca, t.id), ro = QA.puedo.editar ? "" : "disabled", id = `qa-${t.id}-${(QA.marcas || []).indexOf(marca)}`;
  const esEquipo = r && r.usuario_id != null, esOtra = r && r.usuario_id == null;
  const ops = [`<option value="">${her ? "Como arriba" : "Nadie todavía"}</option>`, ...(QA.equipo || []).map((u) => `<option value="${Number(u.id)}" ${esEquipo && r.usuario_id === u.id ? "selected" : ""}>${esc(u.nombre)}${u.id === QA.yo?.usuario_id ? " (yo)" : ""}</option>`), `<option value="${QA_OTRA}" ${esOtra ? "selected" : ""}>Otra persona…</option>`].join("");
  const wa = !r ? "" : r.whatsapp
    ? `<div class="qa-wa"><span>WhatsApp: ${esc(r.whatsapp)}</span>${ro ? "" : `<button type="button" class="lnk" data-qa-wa-cambiar>Cambiar</button><button type="button" class="lnk" data-qa-wa-quitar>Quitar</button>`}</div>`
    : ro ? "" : `<div class="qa-wa"><button type="button" class="lnk" data-qa-wa-cambiar>Agregar su WhatsApp</button><span class="qa-sub">para avisarle ahí cuando se encienda</span></div>`;
  return `<div class="qa-fila" data-qa-fila data-marca="${esc(marca)}" data-tipo="${esc(t.id)}">
    <div><b>${esc(t.nombre)}</b><p class="ayuda">${esc(t.ayuda)}</p></div>
    <div class="qa-ctl"><label for="${id}">Lo atiende</label><select id="${id}" data-qa-quien ${ro}>${ops}</select>
      ${her ? `<span class="qa-her">Hoy le llega a <b style="display:inline" data-nt>${esc(her.nombre)}</b>${her.marca === marca ? " (otras quejas)" : " (todas las marcas)"}.</span>` : ""}
      <div class="fila" data-qa-otra ${esOtra ? "" : "hidden"}><input type="text" data-qa-nombre maxlength="80" placeholder="Nombre de la persona" value="${esOtra ? esc(r.nombre) : ""}" aria-label="Nombre de la persona" style="flex:1;min-width:160px" ${ro}><button class="btn chico" type="button" data-qa-guardar-nombre ${ro}>Guardar</button></div>
      ${wa}<div class="fila" data-qa-wa-form hidden><input type="tel" data-qa-numero maxlength="20" inputmode="tel" autocomplete="off" placeholder="+593 9…" aria-label="WhatsApp de la persona" style="flex:1;min-width:160px"><button class="btn chico" type="button" data-qa-guardar-wa>Guardar</button></div>
      <div class="aviso mal" data-qa-msg hidden role="alert"></div></div></div>`;
}
function qaTarjeta(marca) {
  const titulo = marca ? `<span class="qa-marca">${esc(marca)}</span>Solo para esta marca` : (QA.marcas || []).length > 1 ? "Todas las marcas" : "Tus casos";
  const nota = marca ? "Lo que dejes en «Como arriba» usa lo de todas las marcas." : (QA.marcas || []).length > 1 ? "Vale para cualquier marca que no tenga a alguien propio." : "Elige quién atiende cada tipo de problema.";
  return `<div class="tarjeta c12" data-qa-tarjeta="${esc(marca)}"><h2>${titulo}</h2><p class="ayuda">${nota}</p>${QA.tipos.map((t) => qaFila(marca, t)).join("")}</div>`;
}
function qaWhatsapp() {
  const w = QA.whatsapp, puede = QA.puedo.whatsapp;
  const pasos = [[w.conectado, "El WhatsApp de tu cuenta está conectado."], [(QA.reglas || []).some((r) => r.whatsapp), "Al menos una persona responsable tiene su WhatsApp."], [w.plantillas === "aprobadas", w.plantillas === "en_revision" ? "Meta está revisando los dos mensajes." : "Meta aprobó los dos mensajes (lo tramita Creative Whisper)."]];
  return `<div class="tarjeta c8"><h2>Avisarle por WhatsApp</h2>
      <p class="ayuda">Además de la campana, tu asistente le escribe a la persona responsable desde el WhatsApp de tu cuenta: le avisa del caso, después le pregunta si ya lo atendió, y ella responde con un mensaje o un audio.</p>
      <div class="qa-int"><button class="qa-sw" id="qaSw" type="button" role="switch" aria-checked="${w.encendido && w.activo}" aria-label="Avisar por WhatsApp al responsable" ${puede && (w.puede_encender || w.encendido) ? "" : "disabled"}></button>
        <b id="qaSwTx">${w.activo ? "Encendido" : "Apagado: no se envía nada"}</b></div>
      <ul class="qa-falta" id="qaFalta">${pasos.map(([ok, tx]) => `<li class="${ok ? "ok" : ""}">${esc(tx)}</li>`).join("")}</ul>
      ${puede ? "" : `<p class="ayuda">Lo enciende la persona dueña de la cuenta.</p>`}
      <p class="ayuda">Al poner el número de alguien confirmas que esa persona aceptó recibir estos avisos.</p><div class="aviso mal" id="qaSwMsg" hidden role="alert"></div></div>
    <div class="tarjeta c4"><h2>Lo que aprende</h2><p class="ayuda">Cuando alguien cuenta cómo resolvió un caso, tu asistente saca una lección para la próxima vez.</p>
      <label for="qaAprender">La lección</label><select id="qaAprender" ${QA.puedo.editar ? "" : "disabled"}><option value="proponer" ${QA.aprender === "proponer" ? "selected" : ""}>Me la propone y yo la confirmo</option><option value="solo" ${QA.aprender === "solo" ? "selected" : ""}>La aprende sin preguntarme</option></select>
      <label for="qaHoras">Pregunta «¿ya la atendiste?» después de</label><select id="qaHoras" ${QA.puedo.editar ? "" : "disabled"}>${[1, 2, 4, 8, 24, 48].map((h) => `<option value="${h}" ${Number(QA.seguimiento_horas) === h ? "selected" : ""}>${h === 1 ? "1 hora" : h + " horas"}</option>`).join("")}</select>
      <div class="qa-num"><div><b>${num(QA.ultimos_30.escalados)}</b><span>casos con responsable (30 días)</span></div><div><b>${num(QA.ultimos_30.respondidos)}</b><span>con respuesta</span></div><div><b>${num(QA.ultimos_30.aprendidos)}</b><span>lecciones</span></div></div></div>`;
}
function qaPintar() {
  const s = $('section[data-v="escalar"]');
  s.innerHTML = `<div class="rejilla"><div class="tarjeta c12" id="qaCab"><h2>Quién atiende cada problema</h2>
      <p class="ayuda">Cuando llega una queja, o una pregunta que tu asistente no puede resolver, el caso nace con su responsable: le avisa su campana y queda marcado en el caso. Se guarda al elegir.</p>
      ${QA.puedo.editar ? "" : `<div class="aviso info">Tu acceso es de lectura: puedes ver quién atiende, pero no cambiarlo.</div>`}</div>
    ${qaTarjeta("")}${(QA.marcas || []).length > 1 ? QA.marcas.map(qaTarjeta).join("") : ""}${qaWhatsapp()}</div>`;
}
async function vEscalar() {
  const s = $('section[data-v="escalar"]');
  if (!D.panel?.token) { s.innerHTML = `<div class="tarjeta"><h2>Todavía no disponible</h2><p class="ayuda">Termina de configurar tu cuenta para abrir esta parte.</p></div>`; return; }
  if (!QA) s.innerHTML = `<div class="tarjeta"><span class="cargando"></span>Abriendo…</div>`;
  try { QA = await llamarPanel({ accion: "escalar_ver" }); } catch (x) { s.innerHTML = `${noCargo(x)}`; return; }
  qaPintar();
}
async function qaGuardar(fila, cuerpo) {
  const msg = fila.querySelector("[data-qa-msg]"); msg.hidden = true;
  try { await llamarPanel({ accion: "escalar_guardar", marca: fila.dataset.marca, tipo: fila.dataset.tipo, ...cuerpo }); QA = await llamarPanel({ accion: "escalar_ver" }); qaPintar(); return true; }
  catch (x) { msg.textContent = CWError.texto(x); msg.hidden = false; return false; }
}
$('section[data-v="escalar"]').addEventListener("change", async (e) => {
  const fila = e.target.closest("[data-qa-fila]");
  if (fila && e.target.matches("[data-qa-quien]")) {
    const v = e.target.value;
    if (v === QA_OTRA) { fila.querySelector("[data-qa-otra]").hidden = false; fila.querySelector("[data-qa-nombre]").focus(); return; }
    await qaGuardar(fila, v ? { usuario_id: Number(v) } : { quitar: true });
    return;
  }
  if (e.target.id === "qaAprender" || e.target.id === "qaHoras") {
    try { await llamarPanel({ accion: "escalar_ajustes", ...(e.target.id === "qaAprender" ? { aprender: e.target.value } : { seguimiento_horas: Number(e.target.value) }) }); QA = await llamarPanel({ accion: "escalar_ver" }); }
    catch (x) { $("#qaSwMsg").textContent = CWError.texto(x); $("#qaSwMsg").hidden = false; }
  }
});
$('section[data-v="escalar"]').addEventListener("click", async (e) => {
  const fila = e.target.closest("[data-qa-fila]"), b = e.target.closest("button"); if (!b) return;
  if (fila && b.matches("[data-qa-guardar-nombre]")) { const n = fila.querySelector("[data-qa-nombre]").value.trim(); if (!n) return fila.querySelector("[data-qa-nombre]").focus(); b.disabled = true; if (!(await qaGuardar(fila, { nombre: n }))) b.disabled = false; return; }
  if (fila && b.matches("[data-qa-wa-cambiar]")) { fila.querySelector("[data-qa-wa-form]").hidden = false; fila.querySelector("[data-qa-numero]").focus(); return; }
  if (fila && (b.matches("[data-qa-guardar-wa]") || b.matches("[data-qa-wa-quitar]"))) {
    const r = qaRegla(fila.dataset.marca, fila.dataset.tipo); if (!r) return;
    const quitar = b.matches("[data-qa-wa-quitar]"), n = quitar ? "" : fila.querySelector("[data-qa-numero]").value.trim();
    if (!quitar && !n) return fila.querySelector("[data-qa-numero]").focus();
    b.disabled = true;
    if (!(await qaGuardar(fila, { ...(r.usuario_id != null ? { usuario_id: r.usuario_id } : { nombre: r.nombre }), whatsapp: n }))) b.disabled = false;
    return;
  }
  if (b.id === "qaSw") {
    const encender = b.getAttribute("aria-checked") !== "true", msg = $("#qaSwMsg"); msg.hidden = true; b.disabled = true;
    try { await llamarPanel({ accion: "escalar_ajustes", whatsapp: encender }); QA = await llamarPanel({ accion: "escalar_ver" }); qaPintar(); }
    catch (x) { b.disabled = false; msg.textContent = CWError.texto(x); msg.hidden = false; }
  }
});

// ---------- Conexiones ----------
// (Fase 9 · 5-dic) Íconos propios (escucha/iconos.js): antes eran emojis, que se ven distinto en cada teléfono.
const ICONO = { whatsapp: "chat", instagram: "instagram", facebook: "facebook", anuncios: "facebook", web: "globo", drive: "carpeta" }, icoCanal = (c) => ico(ICONO[c] || "enchufe");
const ESTADO = { conectado: "Conectado", pendiente: "En camino", error: "Revisar", sin_conectar: "Sin conectar", no_disponible: "Pronto", demo: "Demostración" };   // (N15) demo: cuenta de demostración
// DropAgent (servicio 20 de Creative Whisper): vende, cobra y entrega por WhatsApp. Se activa con el equipo: el botón abre
// WhatsApp con el pedido escrito. Si algún día cuenta-cliente lo devuelve como canal propio («dropagent»), esta tarjeta no se muestra.
const DA = {
  es: { p: "Opcional", d: "Tu asistente también vende por WhatsApp: muestra opciones con botones, recibe la ubicación del cliente, cotiza el envío al instante y recibe el comprobante de pago. Tu equipo solo confirma el pago y despacha.", wa: " Primero conecta tu WhatsApp.", v: "Ver el demo", a: "Quiero activarlo", m: (e) => `Hola. Soy de ${e}. Quiero activar DropAgent en mi WhatsApp de Digital Whisper.`, vid: "../assets/servicios/cw-07-dropagent-es.mp4" },
  en: { p: "Optional", d: "Your assistant also sells on WhatsApp: it shows options as buttons, gets the customer's location, quotes delivery instantly and receives the payment receipt. Your team just confirms the payment and ships.", wa: " Connect your WhatsApp first.", v: "Watch the demo", a: "I want it", m: (e) => `Hi. I'm from ${e}. I would like to turn on DropAgent on my Digital Whisper WhatsApp.`, vid: "../assets/servicios/cw-07-dropagent-en.mp4" } };
function tarjetaDropAgent(cx) {
  if ((cx || []).some((c) => c.canal === "dropagent")) return "";
  const L0 = DA[CWIdioma.idioma === "en" ? "en" : "es"], wa = (cx || []).find((c) => c.canal === "whatsapp");
  // (8-dic · N15) La tarjeta no pasa por el diccionario (data-nt): de usted aquí mismo; en una cuenta de demostración no pide conectar WhatsApp.
  const U = (x) => (CWIdioma.idioma !== "en" && window.Usted?.activo ? Usted.de(x) : x), L = { ...L0, d: U(L0.d), wa: wa?.estado === "demo" ? "" : U(L0.wa) };
  const activar = puedeCambiar() ? `<a class="btn chico pri" target="_blank" rel="noopener" href="https://wa.me/593969235680?text=${encodeURIComponent(L.m(D.cuenta.nombre))}">${esc(L.a)}</a>` : "";
  return `<div class="canal" data-canal="dropagent" data-nt><div class="ic">${ico("carrito")}</div><div class="tx"><b>DropAgent</b><span class="pastilla sin_conectar">${esc(L.p)}</span>
    <p class="ayuda">${esc(L.d)}${wa?.estado === "conectado" ? "" : esc(L.wa)}</p></div><div><a class="btn chico" target="_blank" rel="noopener" href="${L.vid}">${esc(L.v)}</a> ${activar}</div></div>`;
}
async function vConexiones() {
  const s = $('section[data-v="conexiones"]');
  s.innerHTML = `<div class="tarjeta"><span class="cargando"></span>Revisando tus canales…</div>`;
  let cx, lectura = null, ventana = null; try { const r = await api("conexiones"); cx = r.conexiones; lectura = r.lectura_web || null; ventana = r.ventana_segura || null; D.conexiones = cx; } catch (x) { s.innerHTML = `${noCargo(x)}`; return; }
  const boton = (c) => !puedeCambiar() || !c.accion ? "" : c.canal === "web" ? `<button class="btn chico" data-con="web">${c.estado === "conectado" ? "Ver el código" : "Poner el chat en mi web"}</button>`
    : c.canal === "drive" ? (c.modo === "no_disponible" ? "" : c.estado === "conectado" ? `<button class="btn chico pri" data-con="drive-elegir">Elegir fotos, videos o una carpeta</button> ${/carpeta «/.test(c.detalle || "") ? `<button class="btn chico" data-con="drive-sinc">Traer lo nuevo de la carpeta</button> ` : ""}<button class="btn chico" data-con="drive-quitar">Desconectar</button>` : `<button class="btn chico pri" data-con="drive">Conectar</button>`)
    : c.canal === "facebook" ? (c.accion === "quitar" ? `<button class="btn chico" data-con="facebook-quitar">Desconectar</button>` : `<button class="btn chico pri" data-con="facebook">Conectar con Facebook</button>`)
    // 9-dic-2026: la cuenta de anuncios de Meta (otra ventana de Meta, con los permisos de ads).
    : c.canal === "anuncios" ? (c.accion === "quitar" ? `<a class="btn chico" href="/panel/#/ads">Ir a Ads</a> ${(c.opciones?.cuentas || []).length > 1 || (c.opciones?.paginas || []).length > 1 ? `<button class="btn chico" data-con="anuncios-elegir">Cambiar cuenta o página</button> ` : ""}<button class="btn chico" data-con="anuncios-quitar">Desconectar</button>` : `<button class="btn chico pri" data-con="anuncios">Conectar mi cuenta de anuncios</button>`)
    : `<button class="btn chico pri" data-con="${esc(c.canal)}">${c.estado === "pendiente" ? "Ver cómo va" : "Conectar"}</button>`;
  s.innerHTML = `<div class="tarjeta"><h2>Tus canales</h2><p class="ayuda">Aquí conectas por dónde responde tu asistente y de dónde salen tus fotos. No necesitas saber de Meta.</p>
    ${cx.map((c) => `<div class="canal" data-canal="${esc(c.canal)}"><div class="ic">${icoCanal(c.canal)}</div><div class="tx"><b>${esc(c.nombre)}</b><span class="pastilla ${esc(c.estado)}">${ESTADO[c.estado] || esc(c.estado)}</span>
      <p class="ayuda">${esc(c.detalle || c.nota || (c.canal === "whatsapp" ? "Tu asistente responde en tu número. Puedes seguir usando tu app de WhatsApp Business." : c.canal === "instagram" ? "Responde los comentarios de tus publicaciones." : c.canal === "web" ? "Un chat con tu marca para tu página web." : c.canal === "drive" ? "Tus fotos y videos se quedan en tu Drive: eliges cuáles usamos." : ""))}</p></div><div>${boton(c)}</div></div>`).join("")}${tarjetaDropAgent(cx)}
    <div id="conDetalle"></div></div>${tarjetaVentana(ventana)}${tarjetaLectura(lectura)}${tarjetaIACanales()}`;
  if (lectura) $("#lwTexto").value = lectura.base;
  s.onclick = (e) => { const b = e.target.closest("[data-con]"); if (b) return conectar(b.dataset.con, b); const l = e.target.closest("[data-lw]"); if (l && lectura) decidirLectura(lectura.id, l.dataset.lw === "usar", l); if (e.target.closest("[data-reabrir]")) reabrirCanal(); };
}
// ---------- Fase 8b · Lo que una IA conectada deja para que lo termine la persona ----------
const TCN = {
  es: { lwT: "Tu IA leyó tu web: revísala", lwTx: "«{c}» leyó {u} ({n} páginas). Esto es lo que aprendería tu asistente. Corrige lo que haga falta. Nada cambia hasta que toques «Usar este texto».", lwUsar: "Usar este texto", lwNo: "Descartar", lwOk: "Listo: tu asistente ya usa este texto.", lwDesc: "Descartada. No cambió nada.", lwSolo: "Solo quien administra la cuenta puede decidir.",
    iaT: "¿Te ayuda tu IA a conectar?", iaTx: "Si usas Claude, ChatGPT u otro asistente, conéctalo a tu cuenta y dale permiso para ayudar con los canales: te dice qué falta, te lleva paso a paso y te manda un enlace seguro. La clave la pegas tú; la IA nunca la ve.", iaBtn: "Abrir «Conexiones de IA»",
    t: "Pega tus datos de Meta", pidio: "Abriste el enlace seguro que pidió «{c}». Estos campos están protegidos: lo que pegues se guarda cifrado y nadie lo vuelve a ver. Tu IA no los recibe.", app: "Identificador de la app", sec: "Clave secreta de la app", tok: "Clave de acceso (Meta la llama «token»)", mas: "Solo si te lo piden", waba: "Identificador de tu cuenta de WhatsApp", pin: "PIN de verificación en dos pasos (si tu número ya tiene uno)",
    reT: "Tu ventana segura sigue abierta", reTx: "Tienes hasta las {h} para pegar tus datos de Meta. Puedes reabrirla las veces que necesites.", reBtn: "Reabrir la ventana segura",
    aqui: "Ábrelo aquí", appAyuda: "Solo números. Si ya lo conocemos, viene escrito.", igNota: "Esta clave empieza con IGAA (inicio de sesión de Instagram): no hacen falta el identificador ni la clave secreta de la app.", eaaNota: "Esta clave empieza con EAA: hacen falta también el identificador y la clave secreta de la app.", noClave: "Eso no parece una clave de acceso de Meta: empiezan con EAA o con IGAA y son largas.",
    dSec: "Configuración de la app → Básica → Clave secreta → «Mostrar»", dTokIg: "Caso de uso de Instagram → Configuración de la API → «Generate token»", dTokSu: "Configuración del negocio → Usuarios del sistema → «Generate token»", dExp: "Comprobar una clave en el Explorador de la API Graph",
    conectar: "Conectar", conectando: "Revisando con Meta…", cerrar: "Cerrar", vence: "Esta ventana sigue abierta hasta las {h}: solo se cierra con «Cerrar», y puedes reabrirla desde Conexiones.", elige: "Hay varios números: elige cuál conectar.", listo: "¡Conectado! Vuelve a tu IA y dile que revise: va a ver el resultado.", falta: "Todavía falta algo. Corrige y vuelve a intentar:", nunca: "Nunca pegues estas claves en un chat ni se las des a nadie.",
    botonT: "Conecta con un botón", botonTx: "Abriste el enlace seguro que pidió «{c}». Toca el canal que quieres conectar y sigue los pasos de Meta. No hace falta ninguna clave.", botonWa: "Conectar WhatsApp", botonIg: "Conectar Instagram",
    mal: { usado: "Este enlace ya se usó. Pídele otro a tu IA.", vencido: "Este enlace venció (duran 15 minutos). Pídele otro a tu IA.", otra_cuenta: "Este enlace es de otra cuenta. Entra con la cuenta para la que se pidió.", no_existe: "Este enlace no es válido. Pídele otro a tu IA.", cerrado: "Esta ventana ya se cerró. Pídele otro enlace seguro a tu IA.", sesion: "Para abrir un enlace seguro entra con tu correo (no con un enlace)." }, malT: "No se pudo abrir el enlace seguro" },
  en: { lwT: "Your AI read your website: review it", lwTx: "“{c}” read {u} ({n} pages). This is what your assistant would learn. Fix anything you need. Nothing changes until you tap “Use this text”.", lwUsar: "Use this text", lwNo: "Discard", lwOk: "Done: your assistant now uses this text.", lwDesc: "Discarded. Nothing changed.", lwSolo: "Only an account admin can decide.",
    iaT: "Want your AI to help you connect?", iaTx: "If you use Claude, ChatGPT or another assistant, connect it to your account and let it help with channels: it tells you what is missing, walks you through each step and sends you a secure link. You paste the key; the AI never sees it.", iaBtn: "Open “AI connections”",
    reT: "Your secure window is still open", reTx: "You have until {h} to paste your Meta details. You can reopen it as many times as you need.", reBtn: "Reopen the secure window",
    aqui: "Open it here", appAyuda: "Digits only. If we already know it, it is filled in for you.", igNota: "This key starts with IGAA (Instagram login): the App ID and the App secret are not needed.", eaaNota: "This key starts with EAA: we also need the App ID and the App secret.", noClave: "That does not look like a Meta access key: they start with EAA or IGAA and are long.",
    dSec: "App settings → Basic → App secret → Show", dTokIg: "Instagram use case → API setup → Generate token", dTokSu: "Business settings → System users → Generate token", dExp: "Check a key in the Graph API Explorer",
    t: "Paste your Meta details", pidio: "You opened the secure link requested by “{c}”. These fields are protected: what you paste is stored encrypted and nobody sees it again. Your AI does not receive it.", app: "App ID", sec: "App secret", tok: "Access key (Meta calls it a “token”)", mas: "Only if asked", waba: "Your WhatsApp account ID", pin: "Two-step verification PIN (if your number already has one)",
    conectar: "Connect", conectando: "Checking with Meta…", cerrar: "Close", vence: "This window stays open until {h}: it only closes with “Close”, and you can reopen it from Connections.", elige: "There are several numbers: choose which one to connect.", listo: "Connected! Go back to your AI and ask it to check: it will see the result.", falta: "Something is still missing. Fix it and try again:", nunca: "Never paste these keys in a chat or give them to anyone.",
    botonT: "Connect with a button", botonTx: "You opened the secure link requested by “{c}”. Tap the channel you want to connect and follow Meta's steps. No key is needed.", botonWa: "Connect WhatsApp", botonIg: "Connect Instagram",
    mal: { usado: "This link was already used. Ask your AI for another one.", vencido: "This link expired (they last 15 minutes). Ask your AI for another one.", otra_cuenta: "This link belongs to another account. Sign in to the account it was requested for.", no_existe: "This link is not valid. Ask your AI for another one.", cerrado: "This window already closed. Ask your AI for another secure link.", sesion: "To open a secure link, sign in with your email (not with a link)." }, malT: "The secure link could not be opened" },
};
// (9-dic · N17) Estas tarjetas no pasan por el diccionario (data-nt): de usted aquí mismo si la cuenta lo pide.
let TCN_UD = null;
const udTodo = (o) => typeof o === "string" ? Usted.de(o.replace("Escanea", "Escanee").replace("Pídele otro", "Pídale otro").replace("Pídele otra", "Pídale otra").replace("toca «Usar este texto»", "toque «Usar este texto»").replace("Vuelve a tu IA y dile que revise", "Vuelva a su IA y dígale que revise").replace("Toca el canal que quieres", "Toque el canal que quiere").replace("Abriste", "Abrió").replace("ni se las des a nadie", "ni se las dé a nadie").replace("y sigue los pasos", "y siga los pasos").replace("elige cuál", "elija cuál").replace("entra con tu correo", "entre con su correo").replace("Entra con la cuenta", "Entre con la cuenta"))
  : o && typeof o === "object" ? Object.fromEntries(Object.entries(o).map(([k, v]) => [k, udTodo(v)])) : o;
const LC = () => CWIdioma.idioma === "en" ? TCN.en : window.Usted?.activo ? (TCN_UD ||= udTodo(TCN.es)) : TCN.es;
function tarjetaLectura(l) {
  if (!l) return ""; const L = LC();
  return `<div class="tarjeta" id="lecturaWeb" data-nt style="margin-top:16px"><h2>${ico("globo")} ${esc(L.lwT)}</h2><p class="ayuda">${esc(L.lwTx.replace("{c}", l.pedida_por).replace("{u}", l.url.replace(/^https?:\/\//, "").replace(/\/$/, "")).replace("{n}", l.paginas ?? "?"))}</p>
    <textarea id="lwTexto" rows="12" style="width:100%;margin-top:8px" ${puedeCambiar() ? "" : "readonly"}></textarea><div class="aviso" id="lwMsg" hidden></div>
    ${puedeCambiar() ? `<div class="acciones"><button class="btn pri" type="button" data-lw="usar">${esc(L.lwUsar)}</button><button class="btn" type="button" data-lw="no">${esc(L.lwNo)}</button></div>` : `<p class="ayuda">${esc(L.lwSolo)}</p>`}</div>`;
}
function tarjetaIACanales() { const L = LC(); return !sesion ? "" : `<div class="tarjeta" id="iaAyuda" data-nt style="margin-top:16px"><h2>${ico("robot")} ${esc(L.iaT)}</h2><p class="ayuda">${esc(L.iaTx)}</p><div class="acciones"><button class="btn chico" type="button" onclick="ir('ia')">${esc(L.iaBtn)}</button></div></div>`; }
async function decidirLectura(id, usar, b) {
  const L = LC(), m = $("#lwMsg"), fin = ocupado(b, "…");
  try { await api("web_lectura_decidir", { id, usar, ...(usar ? { base: $("#lwTexto").value } : {}) }); fin(); $("#lecturaWeb").innerHTML = `<div class="aviso ok">${esc(usar ? L.lwOk : L.lwDesc)}</div>`; }
  catch (x) { fin(); m.className = "aviso mal"; m.textContent = CWError.texto(x); m.hidden = false; }
}
// El enlace seguro: se abre UNA vez, con la sesión de la persona, y muestra los campos protegidos (o, el día que exista, el botón de Meta).
async function abrirCanal() {
  const L = LC(), enlace = CANAL; CANAL = null; ss.set("cw-canal-enlace", null);
  const mal = (t) => dialogo(`<div data-nt><h2>${esc(L.malT)}</h2><div class="aviso mal">${esc(t)}</div><div class="acciones"><button class="btn" type="button" data-cerrar>${esc(L.cerrar)}</button></div></div>`);
  if (!sesion) return mal(L.mal.sesion);
  let r; try { r = await api("canal_abrir", { enlace }); } catch (x) { return mal(L.mal[x.json?.motivo] || CWError.texto(x)); }
  ir("conexiones");
  if (r.modo === "boton") { dialogo(`<div data-nt><h2>${esc(L.botonT)}</h2><p class="ayuda">${esc(L.botonTx.replace("{c}", r.pedido_por))}</p><div class="acciones"><button class="btn pri" type="button" data-cerrar data-boton="whatsapp">${esc(L.botonWa)}</button><button class="btn pri" type="button" data-cerrar data-boton="instagram">${esc(L.botonIg)}</button><button class="btn" type="button" data-cerrar>${esc(L.cerrar)}</button></div></div>`);
    for (const b of $$("#dlgIn [data-boton]")) b.addEventListener("click", () => setTimeout(() => conectar(b.dataset.boton, b), 50)); return; }
  ventanaCanal(r);
}
// Fase 9 · Se cerró la ventana sin terminar: mientras siga vigente, se reabre (el servidor entrega un pase nuevo; el anterior deja de servir).
function tarjetaVentana(v) { if (!v || !sesion || !puedeCambiar()) return ""; const L = LC(); return `<div class="tarjeta" id="ventanaSegura" data-nt style="margin-top:16px;border-color:#F5A300"><h2>${ico("candado")} ${esc(L.reT)}</h2><p class="ayuda">${esc(L.reTx.replace("{h}", horaCorta(v.vence)))}</p><div class="acciones"><button class="btn pri" type="button" data-reabrir>${esc(L.reBtn)}</button></div></div>`; }
const horaCorta = (iso) => { try { return new Date(iso).toLocaleTimeString(CWIdioma.idioma === "en" ? "en-US" : "es-EC", { hour: "2-digit", minute: "2-digit", hour12: false }); } catch { return ""; } };
async function reabrirCanal() {
  const L = LC();
  try { ventanaCanal(await api("canal_ventana")); }
  catch (x) { dialogo(`<div data-nt><h2>${esc(L.malT)}</h2><div class="aviso mal">${esc(L.mal[x.json?.motivo] || CWError.texto(x))}</div><div class="acciones"><button class="btn" type="button" data-cerrar>${esc(L.cerrar)}</button></div></div>`); vConexiones(); }
}
// Los enlaces «Ábrelo aquí»: la pantalla exacta de Meta donde está cada dato. El identificador de la app es TEXTO (nunca se convierte a número).
function enlacesMeta(app) {
  const id = /^\d{5,25}$/.test(String(app || "")) ? String(app) : "", dev = "https://developers.facebook.com/apps/";
  return { app: id ? `${dev}${id}/settings/basic/` : dev, sec: id ? `${dev}${id}/settings/basic/` : dev, ig: id ? `${dev}${id}/use_cases/customize/API-Setup/?use_case_enum=INSTAGRAM_BUSINESS&selected_tab=API-Setup&product_route=instagram-business` : dev,
    su: "https://business.facebook.com/latest/settings/system_users", exp: id ? `https://developers.facebook.com/tools/explorer/${id}/` : "https://developers.facebook.com/tools/explorer/" };
}
function ventanaCanal(r) {
  const L = LC();
  const aqui = (k) => `<a class="aqui" data-aqui="${k}" href="#" target="_blank" rel="noopener noreferrer" style="font-weight:600;white-space:nowrap">${esc(L.aqui)} ${ico("abrir")}</a>`;
  const campo = (id, et, o = {}) => `<div data-campo="${id}"><label for="${id}" style="display:flex;justify-content:space-between;gap:10px;align-items:baseline;flex-wrap:wrap"><span>${esc(et)}</span>${o.aqui || ""}</label><input id="${id}" type="${o.secreto ? "password" : "text"}" name="cw-meta-${id}" ${o.num ? 'inputmode="numeric" pattern="[0-9]*"' : ""} maxlength="${o.max || 40}" autocomplete="${o.secreto ? "new-password" : "off"}" data-lpignore="true" data-1p-ignore spellcheck="false">${o.ayuda ? `<span class="ayuda" style="display:block;margin:2px 0 0">${esc(o.ayuda)}</span>` : ""}</div>`;
  dialogo(`<div data-nt id="canalSeguro"><h2>${esc(L.t)}</h2><p class="ayuda">${esc(L.pidio.replace("{c}", r.pedido_por))}</p>
    <form id="csForm" autocomplete="off">${campo("csTok", L.tok, { secreto: 1, max: 1000, aqui: `<span>IGAA ${aqui("ig")} · EAA ${aqui("su")}</span>`, ayuda: `IGAA: ${L.dTokIg} · EAA: ${L.dTokSu}` })}<div id="csTipo" class="aviso info" style="margin-top:8px" hidden></div>
      ${campo("csApp", L.app, { num: 1, max: 25, aqui: aqui("app"), ayuda: L.appAyuda })}${campo("csSec", L.sec, { secreto: 1, max: 32, aqui: aqui("sec"), ayuda: L.dSec })}
      <details style="margin-top:10px"><summary>${esc(L.mas)}</summary>${campo("csWaba", L.waba, { num: 1, max: 25 })}${campo("csPin", L.pin, { secreto: 1, num: 1, max: 6 })}<p class="ayuda" style="margin-top:8px">${esc(L.dExp)} ${aqui("exp")}</p></details>
      <div id="csElegir"></div><div id="csRes"></div><p class="ayuda" style="margin-top:10px">${ico("candado")} ${esc(L.nunca)} ${esc(L.vence.replace("{h}", horaCorta(r.vence)))}</p>
      <div class="acciones"><button class="btn pri" type="submit" id="csIr">${esc(L.conectar)}</button><button class="btn" type="button" data-cerrar>${esc(L.cerrar)}</button></div></form></div>`);
  // El identificador de la app, si se conoce, viene escrito (como texto: un identificador largo pasado a número pierde sus últimos dígitos).
  if (typeof r.app_id === "string" && /^\d{5,25}$/.test(r.app_id)) $("#csApp").value = r.app_id;
  const enlaces = () => { const u = enlacesMeta($("#csApp").value.trim()); for (const a of $$("#canalSeguro [data-aqui]")) a.href = u[a.dataset.aqui]; };
  // Según cómo empieza la clave se pide solo lo necesario: IGAA no usa identificador ni clave secreta de app; EAA sí.
  const tipo = () => { const t = $("#csTok").value.trim(), ig = /^IG/.test(t), n = $("#csTipo");
    for (const id of ["csApp", "csSec"]) $(`#canalSeguro [data-campo="${id}"]`).hidden = ig;
    n.hidden = !t; n.className = "aviso " + (!t || ig || /^EAA/.test(t) ? "info" : "mal"); n.textContent = !t ? "" : ig ? L.igNota : /^EAA/.test(t) ? L.eaaNota : L.noClave; };
  $("#csApp").addEventListener("input", enlaces); $("#csTok").addEventListener("input", tipo); enlaces(); tipo();
  const pase = r.pase;
  $("#csForm").addEventListener("submit", async (e) => {
    e.preventDefault(); const fin = ocupado($("#csIr"), L.conectando), res = $("#csRes"), num = $('#csElegir input[name="csNum"]:checked')?.value;
    try {
      const tok = $("#csTok").value.trim(), esIg = /^IG/.test(tok);
      const x = await api("canal_conectar", { pase, ...(esIg ? { ig_token: tok } : { token: tok, app_id: $("#csApp").value.trim(), app_secret: $("#csSec").value.trim() }), waba_id: $("#csWaba").value.trim(), pin: $("#csPin").value.trim(), ...(num ? { phone_number_id: num } : {}) });
      fin();
      const pasos = (x.pasos || []).map((p) => `<li class="paso-${p.ok === true ? "bien" : p.ok === false ? "mal" : "nota"}">${ico(p.ok === true ? "check" : p.ok === false ? "cerrar" : "info")} ${esc(p.detalle)}</li>`).join("");
      if (x.elegir) $("#csElegir").innerHTML = `<p class="ayuda" style="margin-top:10px"><b>${esc(L.elige)}</b></p>${x.elegir.map((n, i) => `<label style="display:flex;gap:8px;font-weight:400"><input type="radio" name="csNum" value="${esc(n.id)}" ${i ? "" : "checked"}> ${esc("•••• " + String(n.numero || "").slice(-4))} ${esc(n.nombre || "")}</label>`).join("")}`;
      if (x.ok) { for (const id of ["#csSec", "#csTok", "#csPin"]) $(id).value = ""; $("#csForm").innerHTML = `<div class="aviso ok">${esc(L.listo)}</div><ul class="ayuda res-pasos">${pasos}</ul><div class="acciones"><button class="btn pri" type="button" data-cerrar>${esc(L.cerrar)}</button></div>`; vConexiones(); }
      else res.innerHTML = x.elegir ? "" : `<div class="aviso mal" style="margin-top:10px">${esc(L.falta)}${x.error ? " " + esc(x.error) : ""}</div><ul class="ayuda res-pasos">${pasos}</ul>`;
    } catch (x) { fin(); res.innerHTML = `<div class="aviso mal" style="margin-top:10px">${esc(L.mal[x.json?.motivo] || CWError.texto(x))}</div>`; }
  });
}
function guiaEquipo(r) {
  return `<ol class="guia"><li><b>Agrega al equipo en tu Meta</b> (3 toques): entra a <a href="https://business.facebook.com/settings/people" target="_blank" rel="noopener">business.facebook.com → Configuración → Personas</a>, toca «Invitar personas», escribe <b>${esc(r.equipo?.correo || "el correo que te da el equipo")}</b> y elige «Control total».</li>
    <li><b>Ten a mano el celular de ese número.</b> El mismo día hábil, el equipo te escribe por WhatsApp desde el <b style="white-space:nowrap">096 923 5680</b> y te pide el código que te llega en ese momento. Toma 5 minutos. Nadie más te lo va a pedir: si te lo piden desde otro número, no lo des.</li></ol>
    <p class="ayuda">${r.coexistencia ? "Vas a poder seguir usando tu app de WhatsApp Business en el mismo número. " : ""}¿No tienes una cuenta de empresa en Meta? No pasa nada: el equipo la crea contigo en la misma llamada.</p>`;
}
async function conectar(que, b) {
  const det = $("#conDetalle"), err = (x) => { if (x.status !== 402) det.innerHTML = `<div class="aviso mal">${esc(CWError.texto(x))}</div>`; };
  if (que === "whatsapp") {
    const pend = D.conexiones.find((c) => c.canal === "whatsapp")?.estado === "pendiente";
    if (pend) { try { const e = await api("whatsapp_estado"); if (e.estado === "conectado") return vConexiones(); det.innerHTML = `<div class="aviso info"><b>Tu WhatsApp está en camino.</b> ${esc(e.detalle || "")}</div>${e.asistida ? guiaEquipo({ equipo: D._equipo, coexistencia: true }) : ""}<div class="acciones"><button class="btn chico" data-con="whatsapp-nuevo">Empezar de nuevo</button></div>`; } catch (x) { err(x); } return; }
    que = "whatsapp-nuevo";
  }
  if (que === "whatsapp-nuevo") {
    dialogo(`<h2>Conectar WhatsApp</h2><p class="ayuda">Tu asistente va a responder en este número. El número sigue siendo tuyo.</p>
      <label for="waNum">Número de WhatsApp de tu negocio</label><input id="waNum" type="tel" name="cw-wa-negocio" autocomplete="off" placeholder="0991234567">
      <label style="display:flex;gap:10px;font-weight:500;align-items:flex-start"><input type="checkbox" id="waCoex" checked style="width:18px;height:18px;margin-top:3px;flex:none"> Quiero seguir usando mi app de WhatsApp Business en este número.</label>
      <div class="aviso mal" id="waErr" hidden></div><div class="acciones"><button class="btn pri" id="waIr" type="button">Conectar</button><button class="btn" type="button" data-cerrar>Cancelar</button></div>`);
    $("#waIr").onclick = async () => {
      const fin = ocupado($("#waIr"), "Preparando…");
      try {
        const r = await api("whatsapp_iniciar", { numero: $("#waNum").value || undefined, coexistencia: $("#waCoex").checked });
        cerrar(); D._equipo = r.equipo;
        if (r.conectado) return vConexiones();
        await vConexiones();
        if (r.modo === "boton") { $("#conDetalle").innerHTML = `<div class="aviso info"><b>Un paso más.</b> Se abre una ventana de Meta: entra con tu Facebook, elige tu negocio y tu número. Al terminar vuelve aquí.</div><div class="acciones"><a class="btn pri" href="${esc(r.url)}" target="_blank" rel="noopener" id="waAbrir">Abrir la conexión</a><button class="btn" data-con="whatsapp">Ya terminé</button></div>`; esperarWhatsApp(); }
        else $("#conDetalle").innerHTML = `<div class="aviso ok"><b>Listo: el equipo ya recibió tu pedido.</b> A ti te quedan dos cosas:</div>${guiaEquipo(r)}`;
      } catch (x) { fin(); if (x.status !== 402) { $("#waErr").textContent = CWError.texto(x); $("#waErr").hidden = false; } else cerrar(); }
    };
    return;
  }
  if (que === "instagram") {
    const fin = ocupado(b, "Preparando…");
    try { const r = await api("instagram_iniciar"); if (r.conectado) return vConexiones(); if (r.modo === "boton") { location.href = r.url; return; } await vConexiones(); $("#conDetalle").innerHTML = `<div class="aviso ok"><b>Listo: el equipo conecta tu Instagram.</b> Usa el mismo acceso a tu Meta que para WhatsApp:</div>${guiaEquipo(r)}`; }
    catch (x) { fin(); err(x); }
    return;
  }
  if (que === "web") {
    const aj = await api("ajustes").catch(() => null), w = aj?.web || {};
    dialogo(`<h2>El chat en tu web</h2><p class="ayuda">Escribe la dirección de tu página. Te damos una línea para pegar antes de <code>&lt;/body&gt;</code> (o se la pasas a quien maneja tu web).</p>
      <label for="webUrl">Dirección de tu web</label><input id="webUrl" type="url" name="cw-web" autocomplete="off" placeholder="tuempresa.com" value="${esc((w.origenes || [])[0] || w.url || "")}">
      <div class="aviso mal" id="webErr" hidden></div><div id="webCod">${(w.origenes || []).length ? `<code class="cod">${esc(w.codigo)}</code>` : ""}</div>
      <div class="acciones"><button class="btn pri" id="webIr" type="button">Guardar y ver el código</button><button class="btn" type="button" id="webCopiar" ${(w.origenes || []).length ? "" : "hidden"}>Copiar</button><button class="btn" type="button" data-cerrar>Cerrar</button></div>`);
    let codigo = w.codigo || "";
    $("#webIr").onclick = async () => { try { const r = await api("web_guardar", { url: $("#webUrl").value }); codigo = r.codigo; $("#webCod").innerHTML = `<div class="aviso ok">Listo. El chat solo funciona en ${esc(r.origenes.join(" y ").replace(/https:\/\//g, ""))}.</div><code class="cod">${esc(r.codigo)}</code>`; $("#webCopiar").hidden = false; $("#webErr").hidden = true; } catch (x) { $("#webErr").textContent = CWError.texto(x); $("#webErr").hidden = false; } };
    $("#webCopiar").onclick = async () => { try { await navigator.clipboard.writeText(codigo); $("#webCopiar").textContent = "Copiado ✓"; } catch (e) { /* se copia a mano */ } };
    return;
  }
  // 2-dic-2026: «Conectar con Facebook» (Facebook Login for Business). Meta muestra los permisos y la persona elige su página.
  if (que === "facebook") { const fin = ocupado(b, "Abriendo Facebook…"); try { const r = await api("facebook_iniciar"); location.href = r.url; } catch (x) { fin(); err(x); } return; }
  if (que === "facebook-quitar") {
    dialogo(`<h2>Desconectar tu página de Facebook</h2><p>Dejamos de leer tu mercado con tu página y borramos el acceso guardado. Lo que ya se analizó se queda en tu panel.</p><div class="acciones"><button class="btn peligro" id="fbSi" type="button">Desconectar</button><button class="btn" type="button" data-cerrar>Cancelar</button></div>`);
    $("#fbSi").onclick = async () => { try { const r = await api("facebook_desconectar"); cerrar(); await vConexiones(); $("#conDetalle").innerHTML = `<div class="aviso ok">Desconectada. ${esc(r.nota || "")}</div>`; } catch (x) { cerrar(); err(x); } };
    return;
  }
  // 9-dic-2026: la cuenta de anuncios. Meta muestra los permisos de ads; la persona elige su cuenta de anuncios y su página.
  if (que === "anuncios") { const fin = ocupado(b, "Abriendo Facebook…"); try { const r = await api("anuncios_iniciar"); location.href = r.url; } catch (x) { fin(); err(x); } return; }
  // Cambiar la cuenta de anuncios o la página que firma, entre las que se dieron en la ventana de Meta.
  if (que === "anuncios-elegir") {
    const o = (D.conexiones || []).find((x) => x.canal === "anuncios")?.opciones || {};
    const opc = (l, sel) => (l || []).map((x) => `<option value="${esc(x.id)}" ${x.id === sel ? "selected" : ""}>${esc(x.nombre)}${x.moneda ? ` · ${esc(x.moneda)}` : ""} (${esc(x.id)})</option>`).join("");
    dialogo(`<h2>Cuenta de anuncios y página</h2><p class="ayuda">Elige en qué cuenta de anuncios se crean tus ads y qué página los firma. Solo aparecen las que diste en la ventana de Meta y en las que puedes anunciar.</p>
      <label for="faCuenta">Cuenta de anuncios</label><select id="faCuenta">${opc(o.cuentas, o.cuenta)}</select>
      <label for="faPagina">Página que firma los anuncios</label><select id="faPagina">${opc(o.paginas, o.pagina)}</select>
      <div class="aviso mal" id="faErr" hidden></div><div class="acciones"><button class="btn pri" id="faUsar" type="button">Usar estas</button><button class="btn" type="button" data-cerrar>Cancelar</button></div>`);
    $("#faUsar").onclick = async () => { const fin = ocupado($("#faUsar"), "Guardando…");
      try { const r = await api("anuncios_elegir", { cuenta: $("#faCuenta").value, pagina: $("#faPagina").value || undefined }); cerrar(); await vConexiones(); $("#conDetalle").innerHTML = `<div class="aviso ok">Listo: ${esc(r.cuenta || "")}${r.pagina ? ` · firma ${esc(r.pagina)}` : ""}.${r.falta ? ` Falta ${esc(r.falta)}.` : ""}</div>`; }
      catch (x) { fin(); $("#faErr").textContent = CWError.texto(x); $("#faErr").hidden = false; } };
    return;
  }
  if (que === "anuncios-quitar") {
    dialogo(`<h2>Desconectar tu cuenta de anuncios</h2><p>Digital Whisper deja de crear ads en tu cuenta de anuncios y de leer lo gastado, y borra el acceso guardado. Los ads que ya se crearon siguen en Ads Manager: ahí se pausan o se borran.</p><div class="acciones"><button class="btn peligro" id="faSi" type="button">Desconectar</button><button class="btn" type="button" data-cerrar>Cancelar</button></div>`);
    $("#faSi").onclick = async () => { try { const r = await api("anuncios_desconectar"); cerrar(); await vConexiones(); $("#conDetalle").innerHTML = `<div class="aviso ok">Desconectada. ${esc(r.nota || "")}</div>`; } catch (x) { cerrar(); err(x); } };
    return;
  }
  if (que === "drive") { const fin = ocupado(b, "Abriendo Google…"); try { const r = await api("drive_iniciar"); location.href = r.url; } catch (x) { fin(); err(x); } return; }
  if (que === "drive-elegir") return elegirEnDrive(b);
  if (que === "drive-sinc") { const det = $("#conDetalle"), fin = ocupado(b, "Revisando tu carpeta…"); try { const r = await api("drive_sincronizar"); det.innerHTML = `<div class="aviso ${r.aviso ? "info" : "ok"}">${esc(r.aviso || `Listo: ${r.fotos} foto${r.fotos === 1 ? "" : "s"} y ${r.videos} video${r.videos === 1 ? "" : "s"} nuevos.${r.repetidos ? ` ${r.repetidos} ya estaban.` : ""}`)}</div>`; } catch (x) { det.innerHTML = `<div class="aviso mal">${esc(CWError.texto(x))}</div>`; } finally { fin(); } return; }
  if (que === "drive-quitar") {
    dialogo(`<h2>Desconectar Google Drive</h2><p>Se quitan de tu cuenta las copias de lo que elegiste en Drive. Tus archivos originales no se tocan.</p><div class="acciones"><button class="btn peligro" id="drSi" type="button">Desconectar</button><button class="btn" type="button" data-cerrar>Cancelar</button></div>`);
    $("#drSi").onclick = async () => { try { const r = await api("drive_desconectar"); cerrar(); await vConexiones(); $("#conDetalle").innerHTML = `<div class="aviso ok">Desconectado. ${esc(r.nota || "")}</div>`; } catch (x) { cerrar(); err(x); } };
  }
}
let sondeo = null;
function esperarWhatsApp() { clearInterval(sondeo); let n = 0; sondeo = setInterval(async () => { if (vista !== "conexiones" || ++n > 120) return clearInterval(sondeo); try { const e = await api("whatsapp_estado"); if (e.estado === "conectado" || e.estado === "fallo") { clearInterval(sondeo); await vConexiones(); if (e.estado === "fallo") $("#conDetalle").innerHTML = `<div class="aviso mal">${esc(e.detalle)}</div>`; } } catch (x) { /* se reintenta */ } }, 5000); }
// Selector de Google: la persona elige qué fotos, videos o carpetas puede leer la cuenta (permiso drive.file).
async function elegirEnDrive(b) {
  const det = $("#conDetalle") || $("#arcAviso"), fin = b ? ocupado(b, "Abriendo tu Drive…") : () => {};
  try {
    const { selector: sel } = await api("drive_selector");
    if (!window.google?.picker) { await new Promise((ok, mal) => { const s = document.createElement("script"); s.src = "https://apis.google.com/js/api.js"; s.onload = () => gapi.load("picker", ok); s.onerror = () => mal(new Error("No se pudo abrir el selector de Google.")); document.head.appendChild(s); }); }
    const vistaDocs = new google.picker.DocsView(google.picker.ViewId.DOCS).setIncludeFolders(true).setSelectFolderEnabled(true).setMimeTypes("image/jpeg,image/png,image/webp,image/heic,video/mp4,video/quicktime,application/vnd.google-apps.folder");
    const p = new google.picker.PickerBuilder().addView(vistaDocs).enableFeature(google.picker.Feature.MULTISELECT_ENABLED).setOAuthToken(sel.token).setLocale(CWIdioma.idioma === "en" ? "en" : "es").setTitle(CWIdioma.t("Elige tus fotos y videos"))
      .setCallback(async (d) => {
        if (d.action !== google.picker.Action.PICKED) return;
        if (det) det.innerHTML = `<div class="aviso info"><span class="cargando"></span>Trayendo lo que elegiste…</div>`;
        try { const unaCarpeta = d.docs.length === 1 && (d.docs[0].type === "folder" || d.docs[0].mimeType === "application/vnd.google-apps.folder");   // fase 10: una carpeta sola queda «conectada»
          const r = unaCarpeta ? await api("drive_carpeta", { id: d.docs[0].id }) : await api("drive_importar", { ids: d.docs.map((x) => x.id) }); if (det) det.innerHTML = `<div class="aviso ok">Listo: ${r.fotos} foto${r.fotos === 1 ? "" : "s"} y ${r.videos} video${r.videos === 1 ? "" : "s"}.${r.repetidos ? ` ${r.repetidos} ya estaban.` : ""}${r.carpetas_sin_acceso ? " Google no nos dejó ver dentro de una carpeta: ábrela y elige los archivos." : ""}${r.limite ? " Llegaste al máximo de archivos conectados de tu plan." : ""}</div>`; if (vista === "archivos") vArchivos(); }
        catch (x) { if (det && x.status !== 402) det.innerHTML = `<div class="aviso mal">${esc(CWError.texto(x))}</div>`; }
      });
    if (sel.clave) p.setDeveloperKey(sel.clave); if (sel.proyecto) p.setAppId(sel.proyecto);
    p.build().setVisible(true);
  } catch (x) { if (det) det.innerHTML = `<div class="aviso mal">${esc(CWError.texto(x))}</div>`; } finally { fin(); }
}
// Al volver del permiso de Instagram o de Google, o de la página de pago.
async function despuesDeVolver() {
  const code = q.get("code"), state = q.get("state") || "", pago = q.get("pago");
  if (!code && !pago && !q.get("error")) return;
  history.replaceState(null, "", location.pathname);
  if (pago === "paddle") { ss.set("cw-cuenta-vista", "plan"); setTimeout(() => dialogo(`<h2>¡Pago recibido!</h2><p>Tu plan se activa en unos segundos. Paddle te manda la factura a tu correo.</p><div class="acciones"><button class="btn pri" data-cerrar>Seguir</button></div>`), 50); return; }
  if (pago) {
    try { const r = await api("pago_confirmar", { ref: pago, id: q.get("id") || "", ctoken: q.get("ctoken") || undefined }); ss.set("cw-cuenta-vista", "plan"); D = await api("inicio");
      setTimeout(() => dialogo(r.estado === "aprobado" ? `<h2>¡Pago recibido!</h2><p>Tu plan ya está activo. La factura llega a tu correo.</p><div class="acciones"><button class="btn pri" data-cerrar>Seguir</button></div>` : `<h2>El pago no se completó</h2><p>${esc(r.error || "No se cobró nada. Puedes intentarlo otra vez.")}</p><div class="acciones"><button class="btn" data-cerrar>Cerrar</button></div>`), 50);
    } catch (x) { /* se ve el estado en Plan */ }
    return;
  }
  ss.set("cw-cuenta-vista", "conexiones");
  if (!code) return;
  try {
    if (state.startsWith("ig.")) await api("instagram_conectar", { codigo: code, estado: state });
    else if (state.startsWith("fb.")) { const r = await api("facebook_conectar", { codigo: code, estado: state }); setTimeout(() => dialogo(`<h2>Página conectada</h2><p>${esc(r.pagina || "")}${r.instagram ? ` · @${esc(r.instagram)}` : ""}</p><p class="ayuda">${r.sin_instagram ? "Esta página no tiene una cuenta de Instagram de empresa enlazada. Enlázala en Meta y vuelve a conectar." : "Ya puedes investigar tu mercado en tu panel."}</p><div class="acciones"><button class="btn pri" data-cerrar>Seguir</button></div>`), 50); }
    else if (state.startsWith("fa.")) { const r = await api("anuncios_conectar", { codigo: code, estado: state }); setTimeout(() => dialogo(`<h2>Cuenta de anuncios conectada</h2><p><b>${esc(r.cuenta || "")}</b>${r.moneda ? ` · ${esc(r.moneda)}` : ""}${r.pagina ? ` · firma ${esc(r.pagina)}` : ""}</p><p class="ayuda">${r.falta ? `Falta ${esc(r.falta)}.` : "Ya puedes crear en Meta, apagados, los ads que apruebes en Studio → Ads. Tú los enciendes en Ads Manager."}</p><div class="acciones"><a class="btn pri" href="/panel/#/ads">Ir a Ads</a><button class="btn" data-cerrar>Cerrar</button></div>`), 50); }
    else if (state.startsWith("gd.")) { await api("drive_conectar", { codigo: code, estado: state }); setTimeout(() => elegirEnDrive(null), 400); }
    D = await api("inicio");
  } catch (x) { setTimeout(() => dialogo(`<h2>No se completó la conexión</h2><p>${esc(CWError.texto(x))}</p><div class="acciones"><button class="btn" data-cerrar>Cerrar</button></div>`), 50); }
}

// ---------- Archivos ----------
async function vArchivos() {
  const s = $('section[data-v="archivos"]');
  s.innerHTML = `<div class="tarjeta"><span class="cargando"></span>Abriendo tus archivos…</div>`;
  let r; try { r = await api("archivos"); } catch (x) { s.innerHTML = `${noCargo(x)}`; return; }
  const a = r.almacenamiento || {}, drive = (D.conexiones || []).find((c) => c.canal === "drive");
  s.innerHTML = `<div class="tarjeta"><h2>Tus fotos y videos</h2><p class="ayuda">Con esto se arma tu contenido. Súbelos aquí o conéctalos desde tu Drive (esos no ocupan tu espacio).</p>
    ${a.limite_bytes == null ? `<p class="ayuda" style="margin-top:8px">Usas ${mb(a.bytes || 0)}. Tu plan no tiene tope de espacio.</p>` : `<div class="barra ${esc(a.nivel)}"><i style="width:${Math.min(100, a.pct || 0)}%"></i></div><p class="ayuda">${mb(a.bytes || 0)} de ${mb(a.limite_bytes)} usados${a.externos ? ` · ${a.externos} conectados desde tu Drive` : ""}.</p>`}
    <div class="acciones">${puedeCambiar() ? `<button class="btn pri" id="arcSubir" type="button">Subir fotos o videos</button>` : ""}${puedeCambiar() && drive?.estado === "conectado" ? `<button class="btn" id="arcDrive" type="button">Elegir de mi Drive</button>` : puedeCambiar() && drive?.modo === "boton" ? `<button class="btn" data-ir="conexiones" type="button">Conectar mi Drive</button>` : ""}</div>
    <div id="arcAviso"></div>
    ${puedeCambiar() && r.archivos.length ? `<div class="lote" id="arcLote"><label class="lote-todo"><input type="checkbox" id="arcTodo"><span>Seleccionar todo</span></label><span id="arcN" aria-live="polite">Ninguno elegido</span><span class="sp"></span><button class="btn chico peligro" id="arcBorrar" type="button" disabled>Borrar</button></div>` : ""}
    <div class="archivos">${r.archivos.map((f) => `<div class="arch${ARC.sel.has(f.id) ? " sel" : ""}" data-id="${f.id}">${f.tipo === "video" ? `<div class="vid">${ico("video")}</div>` : f.url ? `<img src="${esc(f.url)}" alt="" loading="lazy" decoding="async">` : `<div class="vid">${ico("imagen")}</div>`}
      ${f.origen !== "cw" ? `<span class="dr">Drive</span>` : ""}${f.en_uso ? `<span class="uso" title="Está en una pieza que todavía no se publica">En uso</span>` : ""}${puedeCambiar() && !f.pendiente ? `<label class="chk"><input type="checkbox" data-sel="${f.id}" ${ARC.sel.has(f.id) ? "checked" : ""} aria-label="Elegir este archivo"></label>` : ""}<div class="pie"><span title="${esc(f.titulo || "")}">${esc(f.pendiente ? "Subiendo…" : f.nombre || f.titulo || "")}</span></div></div>`).join("") || `<p class="ayuda">Todavía no hay archivos.</p>`}</div></div>`;
  if ($("#arcSubir")) $("#arcSubir").onclick = () => $("#elegirArchivo").click();
  if ($("#arcDrive")) $("#arcDrive").onclick = (e) => elegirEnDrive(e.target);
  logosMarcas(s);
  // (4-dic-2026) Borrar en lote: casillas, «Seleccionar todo», contador y UNA confirmación que dice cuántos se borran y si
  // alguno está en una pieza que todavía no se publica.
  ARC.lista = r.archivos.filter((f) => !f.pendiente); for (const id of [...ARC.sel]) if (!ARC.lista.some((f) => f.id === id)) ARC.sel.delete(id);
  const cuenta = () => { const n = ARC.sel.size; if ($("#arcN")) $("#arcN").textContent = n === 0 ? "Ninguno elegido" : n === 1 ? "1 elegido" : `${n} elegidos`; if ($("#arcBorrar")) { $("#arcBorrar").disabled = !n; $("#arcBorrar").textContent = n ? `Borrar ${n}` : "Borrar"; } if ($("#arcTodo")) { $("#arcTodo").checked = n > 0 && n === ARC.lista.length; $("#arcTodo").indeterminate = n > 0 && n < ARC.lista.length; } };
  cuenta();
  s.onchange = (e) => { const c = e.target.closest("[data-sel]");
    if (c) { const id = Number(c.dataset.sel); c.checked ? ARC.sel.add(id) : ARC.sel.delete(id); c.closest(".arch").classList.toggle("sel", c.checked); cuenta(); }
    if (e.target.id === "arcTodo") { ARC.sel = new Set(e.target.checked ? ARC.lista.map((f) => f.id) : []); $$("[data-sel]", s).forEach((x) => { x.checked = e.target.checked; x.closest(".arch").classList.toggle("sel", x.checked); }); cuenta(); } };
  if ($("#arcBorrar")) $("#arcBorrar").onclick = () => borrarArchivos();
}
// (B1 · 9-dic-2026) «Logos de las marcas»: en una cuenta con varias marcas y el color por marca encendido (config.ui.tema_marca),
// un lugar simple para subir, cambiar o quitar el logo de cada marca. Ese logo reemplaza la letra en Studio y en el panel.
// Queda en el almacenamiento de la cuenta y en Archivos como logo de esa marca (cuenta-cliente · marca_logo). Textos neutros
// (ni tú ni usted) y su inglés aquí mismo (data-nt): no pasan por el diccionario.
async function logosMarcas(s) {
  let r; try { r = await api("marcas_logos"); } catch (x) { return; }
  if (!r?.activo || !(r.marcas || []).length || !s.isConnected) return;
  const L = (es, en) => (CWIdioma.idioma === "en" ? en : es), puede = puedeCambiar();
  const fuente = (l) => (!l ? L("Sin logo: se ve la letra.", "No logo: the letter shows.") : l.fuente === "instagram" ? L("Foto de perfil de su Instagram.", "Instagram profile photo.") : L("Logo subido.", "Uploaded logo."));
  const fila = (m) => { const c = m.colores || {}, av = m.logo?.url ? `<span class="lm-av con-logo"><img src="${esc(m.logo.url)}" alt="" class="${m.logo.ajuste === "cubrir" ? "cubrir" : ""}" decoding="async"></span>` : `<span class="lm-av" style="background:${esc(c.avatar || "#0A0908")};color:${esc(c.sobre_avatar || "#fff")}">${esc(m.inicial || "·")}</span>`;
    return `<div class="lm-f">${av}<div class="lm-t"><b>${esc(m.marca)}</b><small>${fuente(m.logo)}</small></div>${puede ? `<div class="lm-b"><button class="btn chico" type="button" data-lm-subir="${esc(m.marca)}">${m.logo ? L("Cambiar", "Change") : L("Subir logo", "Upload logo")}</button>${m.logo?.fuente === "archivos" ? `<button class="btn chico" type="button" data-lm-quitar="${esc(m.marca)}">${L("Quitar", "Remove")}</button>` : ""}</div>` : ""}</div>`; };
  let caja = $("#lmCaja", s);
  if (!caja) { caja = document.createElement("div"); caja.id = "lmCaja"; caja.className = "tarjeta lm"; caja.setAttribute("data-nt", ""); s.prepend(caja); }
  caja.innerHTML = `<h2>${L("Logos de las marcas", "Brand logos")}</h2><p class="ayuda">${L("Cada marca muestra su logo en Studio y en el panel, en lugar de la letra. PNG, SVG, WebP o JPG de menos de 300 KB; con fondo transparente se ve mejor.", "Each brand shows its logo in Studio and in the dashboard instead of the letter. PNG, SVG, WebP or JPG under 300 KB; a transparent background looks best.")}</p>
    <div class="lm-l">${r.marcas.map(fila).join("")}</div><div id="lmAviso" role="status"></div><input type="file" id="lmArch" accept="image/png,image/svg+xml,image/webp,image/jpeg" hidden>`;
  let cual = "";
  caja.onclick = async (e) => {
    const sb = e.target.closest("[data-lm-subir]"), q = e.target.closest("[data-lm-quitar]");
    if (sb) { cual = sb.dataset.lmSubir; $("#lmArch", caja).click(); }
    if (q) { q.disabled = true; try { const x = await api("marca_logo", { marca: q.dataset.lmQuitar, quitar: true }); r.marcas = x.marcas || r.marcas; $("#lmCaja", s).remove(); logosMarcas(s); } catch (x) { q.disabled = false; $("#lmAviso", caja).innerHTML = `<div class="aviso mal">${esc(CWError.texto(x))}</div>`; } }
  };
  $("#lmArch", caja).onchange = async (e) => { const f = e.target.files[0]; e.target.value = ""; if (!f || !cual) return;
    $("#lmAviso", caja).innerHTML = `<p class="ayuda"><span class="cargando"></span>${L("Guardando el logo…", "Saving the logo…")}</p>`;
    try { const l = await CWImagenes.logo(f); await api("marca_logo", { marca: cual, datos: l.datos }); $("#lmCaja", s)?.remove(); await logosMarcas(s); const a = $("#lmAviso", s); if (a) a.innerHTML = `<div class="aviso ok">${esc(L(`Listo: el logo de ${cual} ya se ve en Studio y en el panel.`, `Done: the ${cual} logo now shows in Studio and in the dashboard.`))}</div>`; }
    catch (x) { $("#lmAviso", caja).innerHTML = `<div class="aviso mal" role="alert">${esc(CWError.texto(x))}</div>`; } };
}
const ARC = { sel: new Set(), lista: [] };
function borrarArchivos(usoServidor) {
  const ids = [...ARC.sel], n = ids.length; if (!n) return;
  const u = usoServidor ? usoServidor.length : ARC.lista.filter((f) => ARC.sel.has(f.id) && f.en_uso).length;
  const d = dialogo(`<h3>${n === 1 ? "¿Borrar 1 archivo?" : `¿Borrar ${n} archivos?`}</h3><p>Se borran de tu cuenta. No se puede deshacer.</p>
    ${u ? `<p class="aviso mal" id="arcUso">${u === 1 ? "1 está en una pieza que todavía no se publica." : `${u} están en piezas que todavía no se publican.`} <span>Si lo borras, esa pieza se queda sin su imagen.</span></p>` : ""}
    <div class="acciones"><button class="btn" type="button" data-lote="no">Cancelar</button>${u && u < n ? `<button class="btn" type="button" data-lote="libres">${n - u === 1 ? "Borrar solo el que no se usa" : `Borrar solo los ${n - u} que no se usan`}</button>` : ""}<button class="btn peligro" type="button" data-lote="todo">${n === 1 ? "Borrar" : `Borrar los ${n}`}</button></div>`);
  $$("[data-lote]", d).forEach((b) => (b.onclick = async () => { const que = b.dataset.lote;
    if (que === "no") return d.close();
    $$("[data-lote]", d).forEach((x) => (x.disabled = true));
    try { const r = await api("archivo_borrar", { ids, ...(que === "libres" ? { solo_libres: true } : u ? { forzar: true } : {}) }); d.close(); ARC.sel.clear(); await vArchivos();
      if ($("#arcAviso")) $("#arcAviso").innerHTML = `<div class="aviso ok" role="status">${r.borrados === 1 ? "Se borró 1 archivo." : `Se borraron ${r.borrados ?? n} archivos.`}</div>`; }
    catch (x) { if (x.status === 409 && x.json?.en_uso) { d.close(); return borrarArchivos(x.json.en_uso); } $$("[data-lote]", d).forEach((y) => (y.disabled = false)); d.querySelector("p").textContent = CWError.texto(x); } }));
}
$("#elegirArchivo").addEventListener("change", async (e) => {
  const lista = [...e.target.files]; e.target.value = ""; if (!lista.length) return;
  const av = $("#arcAviso"); let ok = 0, mal = [];
  for (const [i, f] of lista.entries()) {
    av.innerHTML = `<div class="aviso info"><span class="cargando"></span>Subiendo ${i + 1} de ${lista.length}: ${esc(f.name)}</div>`;
    try {
      if (f.type.startsWith("image/")) { const a = await CWImagenes.archivo(f); await api("archivo_subir", { nombre: f.name, datos: a.datos, tipo: a.tipo }); }   // fase 9: un PNG con transparencia se sube tal cual, como «producto recortado»
      else {
        const u = await api("archivo_url", { nombre: f.name, mime: f.type, bytes: f.size });
        const up = await sb.storage.from(u.bucket).uploadToSignedUrl(u.ruta, u.token, f, { contentType: f.type });
        if (up.error) { await api("archivo_borrar", { id: u.id }).catch(() => {}); throw new Error("La subida se interrumpió. Inténtalo otra vez."); }
        await api("archivo_confirmar", { id: u.id });
      }
      ok++;
    } catch (x) { mal.push(`${f.name}: ${CWError.texto(x)}`); if (x.status === 402) break; }
  }
  await vArchivos();
  $("#arcAviso").innerHTML = (ok ? `<div class="aviso ok">${ok} archivo${ok === 1 ? "" : "s"} guardado${ok === 1 ? "" : "s"}.</div>` : "") + (mal.length ? `<div class="aviso mal">${mal.map(esc).join("<br>")}</div>` : "");
});

// ---------- Plan y consumo ----------
const NOMBRE_TIPO = { respuesta: "Respuestas escritas", respuesta_voz: "Respuestas por voz", pieza: "Piezas de contenido", ideas: "Tandas de ideas", historia: "Historias diarias", reel_voz: "Reels con voz", imagen_ia: "Imágenes con IA (Recrear y Crear un post)", reel_video: "Reels en video", reintentos: "Intentos extra que no pasaron el control", investigacion: "Investigaciones de mercado", ideas_dia: "Ideas del día" };
const NOMBRE_CANAL = { whatsapp: "WhatsApp", web: "Chat de tu web", instagram: "Instagram", facebook: "Facebook", messenger: "Messenger", encuesta: "Encuestas" };
const LIMITE = (l) => [l.creditos_mes != null ? `${num(l.creditos_mes)} créditos al mes` : "Créditos sin tope", l.canales != null ? `${l.canales} canal${l.canales === 1 ? "" : "es"}` : "Todos los canales", l.almacenamiento_mb != null ? `${mb(l.almacenamiento_mb * 1048576)} para tus archivos` : "Espacio sin tope",
  l.usuarios != null ? `${l.usuarios} persona${l.usuarios === 1 ? "" : "s"} con acceso` : null, l.tanda === false ? null : "Contenido semanal automático", l.publicar === false ? null : "Publicación en tus redes", l.voz === false ? null : "Asistente por voz"].filter(Boolean);
// 2-dic-2026 · Cómo pagar un plan: tarjeta con Paddle, transferencia o Deuna, o la tarjeta local (PayPhone) si está encendida.
// 2-dic-2026: lo que Paddle pide ver antes de pagar: términos, reembolsos (14 días) y quién cobra la tarjeta. Va armado por idioma
// (data-nt) porque lleva enlaces en medio de la frase.
function notaLegalPlan(r) {
  if (!(r.paddle || r.transferencia?.activa || r.pagos_modo === "vivo")) return "";
  const en = CWIdioma.idioma === "en", pd = !!r.paddle;
  return `<p class="ayuda" data-nt style="margin-top:12px">${en
    ? `By paying you accept the <a href="../terms.html" target="_blank" rel="noopener">terms</a> and the <a href="../refunds.html" target="_blank" rel="noopener">refund policy</a> (14 days from each charge).${pd ? " Card payments are processed by Paddle, our reseller and Merchant of Record." : ""}`
    : (window.Usted?.activo ? Usted.de : (x) => x)(`Al pagar aceptas los <a href="../terminos.html" target="_blank" rel="noopener">términos</a> y la <a href="../reembolsos.html" target="_blank" rel="noopener">política de reembolso</a> (14 días desde cada cobro).${pd ? " Los pagos con tarjeta los procesa Paddle, nuestro revendedor y Merchant of Record." : ""}`)}</p>`;   // (N15) de usted si la cuenta lo pide
}
function botonesPlan(x, r, baja = false) {
  const una = (txt, metodo, pri = true) => `<button class="btn chico ${pri ? "pri" : ""}" data-plan="${esc(x.clave)}" ${metodo ? `data-metodo="${metodo}"` : ""} type="button">${txt}</button>`;
  if (x.gratis) return una("Bajar a gratis", "", false);
  const tarjeta = r.paddle || r.pagos_modo === "vivo", transf = !!r.transferencia?.activa;
  if (tarjeta && transf) return `<div class="acciones" style="margin:0">${una("Pagar con tarjeta", r.paddle ? "paddle" : "payphone")}${una(r.transferencia.deuna ? "Transferencia o Deuna" : "Transferencia bancaria", "transferencia", false)}</div>`;
  // (8-dic · N15) Un plan menor que el actual no es «mejorar»: se ofrece como cambio, sin resaltar.
  return baja ? una("Cambiar a este plan", r.paddle && !transf ? "paddle" : "", false) : una("Mejorar a este plan", r.paddle && !transf ? "paddle" : "");
}
let paddleListo = null;
function abrirPaddle(pd) {
  if (!paddleListo) paddleListo = new Promise((ok, no) => { const sc = document.createElement("script"); sc.src = "https://cdn.paddle.com/paddle/v2/paddle.js"; sc.onload = ok; sc.onerror = () => no(new Error("No se pudo abrir el pago con tarjeta. Revisa tu conexión.")); document.head.appendChild(sc); })
    .then(() => { if (pd.entorno === "sandbox") window.Paddle.Environment.set("sandbox");
      window.Paddle.Initialize({ token: pd.token, eventCallback: (ev) => { if (ev?.name === "checkout.completed") setTimeout(() => { try { window.Paddle.Checkout.close(); } catch (e) { /* ya cerró */ } vPlan(); dialogo(`<h2>¡Pago recibido!</h2><p>Tu plan se activa en unos segundos. Paddle te manda la factura a tu correo.</p><div class="acciones"><button class="btn pri" data-cerrar>Seguir</button></div>`); setTimeout(vPlan, 6000); }, 2500); } }); });
  return paddleListo.then(() => window.Paddle.Checkout.open({ items: [{ priceId: pd.precio, quantity: 1 }], ...(pd.correo ? { customer: { email: pd.correo } } : {}), customData: pd.custom,
    settings: { displayMode: "overlay", locale: CWIdioma.idioma === "en" ? "en" : "es", successUrl: pd.exito } }));
}
// 2-dic-2026 · Pago por transferencia o Deuna: los datos que escribió el equipo, el total con IVA, la referencia y el comprobante.
function pagoTransferencia(t) {
  if (!t) return "";
  if (!t.pendiente) return t.rechazado ? `<div class="tarjeta c12"><div class="aviso mal">No pudimos confirmar tu pago de US$ ${dinero(t.rechazado.total)}${t.rechazado.motivo ? `: ${esc(t.rechazado.motivo)}` : "."} Si ya pagaste, escríbenos; si no, elige tu plan otra vez.</div></div>` : "";
  const g = t.pendiente;
  return `<div class="tarjeta c12" id="pagoTr"><h2>Completa tu pago</h2>
    <p>Plan <b data-nt>${esc(g.plan)}</b>: paga <b>US$ ${dinero(g.total)}</b> (US$ ${dinero(g.subtotal)} + IVA US$ ${dinero(g.iva)}) ${/deuna/i.test(g.datos || "") ? "por transferencia o Deuna" : "por transferencia bancaria"} a:</p>
    ${g.datos ? `<div class="datos-pago" data-nt style="white-space:pre-wrap;font-family:inherit;background:rgba(128,128,128,.08);border-radius:12px;padding:12px 14px;margin:8px 0">${esc(g.datos)}</div>` : `<div class="aviso mal">El pago por transferencia no está disponible ahora. Escríbenos y te ayudamos.</div>`}
    <p class="ayuda">En el concepto o la descripción escribe la referencia <b data-nt>${esc(g.referencia)}</b>. Si tu empresa retiene impuestos, paga el total menos la retención y súbenos también el comprobante de retención.</p>
    ${g.comprobante ? `<div class="aviso ok">Recibimos tu comprobante${g.subido ? ` (${esc(fecha(g.subido))})` : ""}. Activamos tu plan apenas confirmemos el pago, normalmente el mismo día hábil. Si te equivocaste de archivo, sube otro.</div>` : ""}
    <label for="trArchivo">${g.comprobante ? "Cambiar el comprobante" : "Foto o PDF del comprobante"}</label><input id="trArchivo" type="file" accept="image/jpeg,image/png,image/webp,application/pdf">
    <div class="aviso" id="trAviso" hidden></div><div class="acciones"><button class="btn pri" id="trSubir" type="button" data-ref="${esc(g.ref)}">Subir comprobante</button></div></div>`;
}
// Una foto del celular puede pesar 8 MB: se achica en el navegador (lado mayor de 2000 px, JPG) antes de subirla.
function achicarFoto(datos, lado) {
  return new Promise((ok) => { const i = new Image(); i.onload = () => { const k = Math.min(1, lado / Math.max(i.width, i.height)), c = document.createElement("canvas");
    c.width = Math.round(i.width * k); c.height = Math.round(i.height * k); c.getContext("2d").drawImage(i, 0, 0, c.width, c.height); ok(c.toDataURL("image/jpeg", 0.85)); }; i.onerror = () => ok(datos); i.src = datos; });
}
async function vPlan() {
  const s = $('section[data-v="plan"]');
  s.innerHTML = `<div class="tarjeta"><span class="cargando"></span>Calculando tu consumo…</div>`;
  let r; try { r = await api("plan"); } catch (x) { s.innerHTML = `${noCargo(x)}`; return; }
  const c = r.consumo || {}, p = r.plan, a = r.almacenamiento || {}, dias = c.por_dia || [], max = Math.max(1, ...dias.map((d) => Number(d.creditos))), hoy = dias.length - 1;
  const peso = Object.fromEntries((r.tarifa || []).map((t) => [t.tipo, Number(t.creditos)]));
  const porCanal = Object.entries(c.por_canal || {}).sort((x, y) => y[1] - x[1]);
  const estado = !p ? "" : p.estado === "gracia" ? `<div class="aviso mal">No pudimos cobrar tu plan. Tienes hasta el ${esc(fecha(p.gracia_hasta))}; después pasa al plan gratis (no se borra nada).</div>` : p.cancelar_al_final ? `<div class="aviso info">Tu plan termina el ${esc(fecha(p.periodo_hasta))} y pasas al plan gratis. <a href="#" id="seguir">Quiero seguir con mi plan</a></div>` : p.plan_pedido ? (r.transferencia?.pendiente ? "" : `<div class="aviso ok">Pediste mejorar tu plan: el equipo te escribe hoy para activarlo.</div>`) : "";
  s.innerHTML = `<div class="rejilla">
    ${llamados({ ...D, plan: p, consumo: c, almacenamiento: a }).join("")}
    <div class="tarjeta c8"><p class="et">${p ? "Tu plan" : "Plan a medida"}</p><h1 style="margin:4px 0 10px"${enPrueba(p) || !(p?.nombre || r.plan_etiqueta) ? "" : " data-nt"}>${esc(enPrueba(p) ? "Prueba gratuita" : p?.nombre || r.plan_etiqueta || "A medida")}</h1>${estado}
      ${barra(c)}${c.total != null && c.proyeccion != null && Number(c.usados) > 0 ? `<p class="ayuda">A este ritmo cierras el mes en <b>${num(c.proyeccion)}</b> créditos${c.proyeccion > c.total ? ": no te va a alcanzar. Conviene mejorar tu plan." : "."}</p>` : ""}
      ${p?.periodo_hasta ? `<p class="ayuda" style="margin-top:6px">Pagado hasta el ${esc(fecha(p.periodo_hasta))}${p.metodo?.ultimos4 ? ` · ${esc(p.metodo.marca || "Tarjeta")} •••• ${esc(p.metodo.ultimos4)}` : ""}.</p>` : ""}
      <h3>Este mes, día por día</h3>${dias.some((d) => Number(d.creditos) > 0) ? "" : `<p class="ayuda">Todavía no hay consumo este mes. Aquí vas a ver cuánto gasta tu asistente cada día.</p>`}<div class="dias" role="img" aria-label="Créditos por día">${dias.map((d, i) => `<i class="${i === hoy ? "hoy" : ""}" style="height:${Math.max(2, Math.round(Number(d.creditos) / max * 100))}%" title="${esc(d.dia)}: ${num(d.creditos)}"></i>`).join("")}</div></div>
    <div class="tarjeta c4"><h2>En qué se fue</h2><table class="t"><tr><th>Qué</th><th class="n">Cuántas</th><th class="n">Créditos</th></tr>
      ${(c.por_tipo || []).map((t) => `<tr><td>${esc(NOMBRE_TIPO[t.tipo] || t.tipo)}</td><td class="n">${num(t.cantidad)}</td><td class="n">${num(t.creditos)}</td></tr>`).join("")}</table>
      <h3>Por canal</h3><table class="t">${porCanal.map(([k, v]) => `<tr><td>${esc(NOMBRE_CANAL[k] || k)}</td><td class="n">${num(v)}</td></tr>`).join("") || `<tr><td class="ayuda">Todavía sin respuestas este mes.</td></tr>`}</table>
      <h3>Tus archivos</h3>${a.limite_bytes == null ? `<p class="ayuda">${mb(a.bytes || 0)} usados, sin tope.</p>` : `<div class="barra ${esc(a.nivel)}"><i style="width:${Math.min(100, a.pct || 0)}%"></i></div><p class="ayuda">${mb(a.bytes || 0)} de ${mb(a.limite_bytes)}</p>`}
      <p class="ayuda" style="margin-top:10px">1 crédito = 1 respuesta escrita de tu asistente. Una respuesta por voz gasta ${num(peso.respuesta_voz ?? 3)}, una pieza de contenido ${num(peso.pieza ?? 3)}, una historia ${num(peso.historia ?? 1)}, un reel con voz ${num(peso.reel_voz ?? 25)} y una tanda de ideas ${num(peso.ideas ?? 5)}. Escuchar y clasificar lo que te escriben no gasta.</p></div>
    ${pagoTransferencia(r.transferencia)}
    ${p ? `<div class="tarjeta c12" id="planes"><h2>${enPrueba(p) ? "Elige tu plan" : "Planes"}</h2><p class="ayuda">${planTope(r) ? "Ya tienes el plan más completo. Si quieres cambiarlo, el equipo te ayuda." : (r.planes || []).length < (enPrueba(p) ? 1 : 2) ? `Por ahora este es el plan disponible. Si necesitas más capacidad, cuéntale al equipo y te arman uno a tu medida: <a href="https://wa.me/593969235680" target="_blank" rel="noopener">escribir al equipo</a>.` : r.pagos_modo === "vivo" ? "Puedes cambiar cuando quieras. El cambio es inmediato." : r.paddle || r.transferencia?.activa ? "Elige tu plan y págalo aquí mismo." : "Elige el que te sirva: el equipo te escribe hoy para activarlo."}</p><div class="planes">${(r.planes || []).map((x) => `<div class="plan ${x.clave === p.plan ? "actual" : ""}" data-plan-tarjeta="${esc(x.clave)}"><b class="nombre" data-nt>${esc(x.nombre)}</b>
        <div class="precio">${x.gratis ? "Sin costo y sin tarjeta" : x.precio_mes_usd != null ? `US$ ${num(x.precio_mes_usd)} al mes + IVA` : x.precio_desde_usd != null ? (CWIdioma.idioma === "en" ? `From US$${num(x.precio_desde_usd)}/month + setup` : `Desde US$ ${num(x.precio_desde_usd)} al mes + implementación`) : "Consulta con el equipo"}</div><ul>${(x.contratable === false ? ["Respuestas, canales y espacio a tu medida", "Varias sedes y marcas en una cuenta", "Acompañamiento del equipo de Creative Whisper"] : LIMITE(x.limites || {})).map((t) => `<li>✓ ${esc(t)}</li>`).join("")}</ul>
        ${x.clave === p.plan ? `<span class="pastilla conectado" style="margin:0">Tu plan</span>` : D.usuario.rol === "lector" ? "" : x.contratable === false ? `<a class="btn chico" href="https://wa.me/593969235680?text=${encodeURIComponent((CWIdioma.idioma === "en" ? "Hi, I would like to know more about the Empresas plan for " : "Hola, quiero conocer el plan Empresas para ") + (D.cuenta?.nombre || (CWIdioma.idioma === "en" ? "my business" : "mi negocio")))}" target="_blank" rel="noopener">Hablemos</a>` : p.plan_pedido === x.clave && !(r.transferencia?.pendiente && p.estado !== "gracia" && x.clave === p.plan) ? `<span class="pastilla pendiente" style="margin:0">${r.transferencia?.pendiente ? "Pedido: falta tu pago" : "Pedido: el equipo te escribe hoy"}</span>` : botonesPlan(x, r, (r.planes || []).findIndex((y) => y.clave === x.clave) < (r.planes || []).findIndex((y) => y.clave === p.plan))}</div>`).join("")}</div>${notaLegalPlan(r)}<div id="planAviso"></div></div>` : ""}
    <div class="tarjeta c6"><h2>Pagos y facturas</h2>${(r.pagos || []).length ? `<table class="t"><tr><th>Fecha</th><th>Periodo</th><th class="n">Total</th><th>Factura</th></tr>${r.pagos.map((g) => `<tr><td>${esc(fecha(g.confirmado || g.creado))}</td><td>${esc(fecha(g.periodo_desde))} – ${esc(fecha(g.periodo_hasta))}</td><td class="n">${g.estado === "aprobado" ? "US$ " + dinero(g.total_usd) : "No aprobado"}</td><td>${g.factura?.url ? `<a href="${esc(g.factura.url)}" target="_blank" rel="noopener">${esc(g.factura.numero || "Ver")}</a>` : esc(g.factura?.numero || (g.estado === "aprobado" ? (g.proveedor === "paddle" ? "Paddle (a tu correo)" : "En camino") : "—"))}</td></tr>`).join("")}</table>` : `<p class="ayuda">Todavía no hay pagos.</p>`}</div>
    ${p && D.usuario.rol === "dueno" && D.usuario.via === "sesion" ? `<div class="tarjeta c6"><h2>Datos para tu factura</h2><form id="fFac" autocomplete="off"><div class="fila"><div><label for="fRazon">Razón social</label><input id="fRazon" type="text" name="cw-razon" autocomplete="off" value="${esc(p.facturacion?.razon_social || "")}"></div><div><label for="fRuc">RUC o cédula</label><input id="fRuc" type="text" name="cw-ruc" inputmode="numeric" maxlength="13" autocomplete="off" value="${esc(p.facturacion?.ruc || "")}"></div></div>
      <label for="fCorreo2">Correo para la factura</label><input id="fCorreo2" type="email" name="cw-correo-factura" autocomplete="off" value="${esc(p.facturacion?.correo || D.usuario.correo || "")}"><label for="fDir">Dirección</label><input id="fDir" type="text" name="cw-dir-factura" autocomplete="off" value="${esc(p.facturacion?.direccion || "")}">
      <div class="aviso" id="facAviso" hidden></div><div class="acciones"><button class="btn" type="submit">Guardar</button></div></form></div>` : ""}
  </div>`;
  if (ss.get("cw-cuenta-planes")) { ss.set("cw-cuenta-planes", null); $("#planes")?.scrollIntoView({ block: "start" }); }
  if ($("#seguir")) $("#seguir").onclick = async (e) => { e.preventDefault(); try { await api("plan_seguir"); vPlan(); } catch (x) { /* queda como estaba */ } };
  if ($("#trSubir")) $("#trSubir").onclick = async () => {
    const f = $("#trArchivo").files?.[0], av = $("#trAviso"), b = $("#trSubir");
    const mal = (t) => { av.className = "aviso mal"; av.textContent = t; av.hidden = false; };
    if (!f) return mal("Elige la foto o el PDF del comprobante.");
    if (!/^(image\/(jpeg|png|webp)|application\/pdf)$/.test(f.type)) return mal("Sube una foto (JPG, PNG o WebP) o un PDF.");
    const fin = ocupado(b, "Subiendo…");
    try {
      let datos = await new Promise((ok, no) => { const l = new FileReader(); l.onload = () => ok(l.result); l.onerror = () => no(new Error("No se pudo leer el archivo.")); l.readAsDataURL(f); });
      if (f.type !== "application/pdf" && f.size > 2.5 * 1048576) datos = await achicarFoto(datos, 2000);
      if (datos.length > 6 * 1048576 * 1.37) { fin(); return mal("El archivo pesa más de 6 MB. Sube una foto más liviana o el PDF."); }
      await api("pago_comprobante", { ref: $("#trSubir").dataset.ref, datos, nombre: f.name });
      fin(); await vPlan(); $("#pagoTr")?.scrollIntoView({ block: "start" });
    } catch (x) { fin(); mal(CWError.texto(x)); }
  };
  for (const b of $$("[data-plan]")) b.onclick = async () => {
    const fin = ocupado(b, "Un momento…"), av = $("#planAviso");
    try { const x = await api("plan_pedir", { plan: b.dataset.plan, ...(b.dataset.metodo ? { metodo: b.dataset.metodo } : {}) }); if (x.url) { location.href = x.url; return; } fin();
      if (x.paddle) { await abrirPaddle(x.paddle); return; }
      if (x.cambiado) { av.innerHTML = `<div class="aviso ok">Listo: cambiamos tu plan. Se cobra o se descuenta la diferencia en tu tarjeta.</div>`; setTimeout(vPlan, 4000); return; }
      if (x.pedido && x.transferencia) { D = await api("inicio").catch(() => D); pintarMarco(); await vPlan(); $("#pagoTr")?.scrollIntoView({ block: "start" }); return; }
      if (x.pedido) { D = await api("inicio").catch(() => D); pintarMarco(); await vPlan(); $("#planAviso").innerHTML = `<div class="aviso ok" id="planPedido"><b>¡Recibido! El equipo te escribe hoy para activar tu plan.</b> Mientras tanto todo sigue funcionando.</div>`; $("#planAviso").scrollIntoView({ block: "center" }); return; }
      av.innerHTML = `<div class="aviso ok">${x.pedido ? "¡Recibido! El equipo te escribe hoy para activar tu plan." : x.cancelar_al_final ? `Listo: sigues con tu plan hasta el ${esc(fecha(x.hasta))} y después pasas al plan gratis. No se borra nada.` : "Ya tienes ese plan."}</div>`; }
    catch (x) { fin(); av.innerHTML = `<div class="aviso mal">${esc(CWError.texto(x))}</div>`; }
  };
  if ($("#fFac")) $("#fFac").onsubmit = async (e) => { e.preventDefault(); const av = $("#facAviso"); try { await api("facturacion_guardar", { razon_social: $("#fRazon").value, ruc: $("#fRuc").value, correo: $("#fCorreo2").value, direccion: $("#fDir").value }); av.className = "aviso ok"; av.textContent = "Guardado."; } catch (x) { av.className = "aviso mal"; av.textContent = CWError.texto(x); } av.hidden = false; };
}

// ---------- Contraseña (2-dic-2026) ----------
// Mismas reglas que el servidor (clave_poner): al menos 10 caracteres, mayúsculas y minúsculas, un número y un símbolo.
const REGLAS_CLAVE = { largo: (c) => c.length >= 10, caso: (c) => /[a-z]/.test(c) && /[A-Z]/.test(c), num: (c) => /[0-9]/.test(c), sim: (c) => /[!-\/:-@[-`{-~]/.test(c) };
// ¿La sesión de ahora entró con el código? Si entró con la contraseña, para cambiarla se pide la actual.
function sesionConCodigo() { try { const p = sesion?.access_token?.split(".")[1]; const j = JSON.parse(atob(p.replace(/-/g, "+").replace(/_/g, "/")));
  return (j.amr || []).some((a) => ["otp", "magiclink", "recovery", "invite"].includes(a?.method ?? a)); } catch (e) { return true; } }
function crearClave(obligatoria) {
  const tiene = D?.usuario?.clave === true, pideActual = tiene && !sesionConCodigo();
  dialogo(`<h2>${tiene ? "Cambia tu contraseña" : "Crea tu contraseña"}</h2>
    <p class="ayuda">${obligatoria ? "Desde ahora ingresas con tu correo y esta contraseña. Si un día la olvidas, ingresas con un código por correo y creas otra." : "Si la olvidas, ingresas con un código por correo y creas otra."}</p>
    <form id="crearClave" ${obligatoria ? "data-obligatoria" : ""}>
      <input type="email" name="cw-correo" autocomplete="username" value="${esc(D?.usuario?.correo || "")}" hidden readonly>
      <div id="cActualCaja" ${pideActual ? "" : "hidden"}><label for="cActual">Tu contraseña actual</label><div class="clave-caja"><input id="cActual" type="password" autocomplete="current-password" maxlength="72"><button type="button" class="ver-clave" data-ver="cActual">Mostrar</button></div></div>
      <label for="cNueva">${tiene ? "Nueva contraseña" : "Tu contraseña"}</label><div class="clave-caja"><input id="cNueva" type="password" autocomplete="new-password" maxlength="72" required><button type="button" class="ver-clave" data-ver="cNueva">Mostrar</button></div>
      <ul class="reglas" id="cReglas"><li data-r="largo">Al menos 10 caracteres</li><li data-r="caso">Mayúsculas y minúsculas</li><li data-r="num">Un número</li><li data-r="sim">Un símbolo (! ? # $ %…)</li></ul>
      <label for="cRepite">Escríbela otra vez</label><input id="cRepite" type="password" autocomplete="new-password" maxlength="72" required>
      <div class="aviso mal" id="cError" hidden></div>
      <div class="acciones"><button class="btn pri" type="submit" id="cGuardar">Guardar contraseña</button>${obligatoria ? `<button class="btn" type="button" id="cSalir">Salir de la cuenta</button>` : `<button class="btn" type="button" data-cerrar>Cancelar</button>`}</div>
    </form>`);
  const marcar = () => { const c = $("#cNueva").value; for (const li of $$("#cReglas li")) li.classList.toggle("ok", REGLAS_CLAVE[li.dataset.r](c)); };
  $("#cNueva").oninput = marcar; marcar();
  if ($("#cSalir")) $("#cSalir").onclick = () => { cerrar(); salir(); };
  ($("#cActualCaja").hidden ? $("#cNueva") : $("#cActual")).focus();
  $("#crearClave").addEventListener("submit", async (e) => {
    e.preventDefault(); const er = $("#cError"); er.hidden = true;
    const nueva = $("#cNueva").value, mal = (t) => { er.textContent = CWIdioma.t(t); er.hidden = false; };
    if (!Object.values(REGLAS_CLAVE).every((f) => f(nueva))) return mal("A tu contraseña todavía le falta algo de la lista.");
    if (nueva !== $("#cRepite").value) return mal("Las dos contraseñas no son iguales.");
    const fin = ocupado($("#cGuardar"), "Guardando…");
    try { await api("clave_poner", { clave: nueva, ...($("#cActualCaja").hidden ? {} : { actual: $("#cActual").value }) }); }
    catch (x) { fin(); if (x.json?.falta_actual) { $("#cActualCaja").hidden = false; $("#cActual").focus(); } return mal(CWError.texto(x)); }
    fin(); for (const id of ["#cNueva", "#cRepite", "#cActual"]) $(id).value = "";
    D.usuario.clave = true; cerrar();
    dialogo(`<h2>${tiene ? "Contraseña cambiada" : "Contraseña creada"}</h2><p>Desde ahora ingresas con tu correo y tu contraseña.</p><div class="acciones"><button class="btn pri" type="button" data-cerrar>Listo</button></div>`);
    if ($('section[data-v="ajustes"]') && !$('section[data-v="ajustes"]').hidden) vAjustes();
  });
}

// ---------- Ajustes ----------
let recorte = null;
async function vAjustes() {
  const s = $('section[data-v="ajustes"]');
  s.innerHTML = `<div class="tarjeta"><span class="cargando"></span>Abriendo tus ajustes…</div>`;
  let r; try { r = await api("ajustes"); } catch (x) { s.innerHTML = `${noCargo(x)}`; return; }
  const a = r.asistente || {}, m = r.marca || {}, ro = puedeCambiar() ? "" : "disabled";
  s.innerHTML = `<div class="rejilla">
    <div class="tarjeta c6"><h2>Tu asistente</h2><p class="ayuda">El nombre y la foto se ven en el chat de tu web, en tu panel, en la app y en el perfil de tu WhatsApp.</p>
      <label for="aNombre">Nombre</label><input id="aNombre" type="text" name="cw-asistente" maxlength="30" autocomplete="off" value="${esc(a.nombre)}" ${ro}>
      <label for="aSaludo">Saludo <small>(opcional)</small></label><input id="aSaludo" type="text" name="cw-saludo" maxlength="200" autocomplete="off" value="${esc(a.saludo)}" ${ro}>
      <label>Foto</label><div class="recorte"><canvas id="aLienzo" width="280" height="280"></canvas><div style="flex:1;min-width:180px"><input type="file" id="aFoto" accept="image/jpeg,image/png,image/webp" hidden>
        <button class="btn chico" id="aElegir" type="button" ${ro}>Elegir una foto</button> <button class="btn chico" id="aQuitar" type="button" ${a.foto && !ro ? "" : "hidden"}>Quitar</button>
        <label for="aZoom" id="aZoomL" hidden>Acercar</label><input type="range" id="aZoom" min="1" max="3" step="0.01" value="1" hidden><p class="ayuda" id="aAyuda" hidden>Arrastra la foto para centrar la cara.</p></div></div>
      <div class="aviso" id="aAviso" hidden></div><div class="acciones"><button class="btn pri" id="aGuardar" type="button" ${ro}>Guardar</button></div></div>
    <div class="tarjeta c6"><h2>Tu marca</h2><p class="ayuda">Tu logo y tus colores visten tu panel, tu app y tu chat.</p>
      <div style="background:var(--marca);border-radius:14px;padding:16px;margin-top:10px;display:flex;align-items:center;gap:12px;color:#fff"><div id="mLogo" style="height:34px;aspect-ratio:3.4;background:var(--acento);-webkit-mask:var(--logo) left center/contain no-repeat;mask:var(--logo) left center/contain no-repeat"></div><b id="mSin" ${m.logo ? "hidden" : ""}>${esc(D.cuenta.nombre)}</b></div>
      <input type="file" id="mArchivo" accept="image/png,image/svg+xml,image/webp,image/jpeg" hidden><div class="acciones"><button class="btn chico" id="mElegir" type="button" ${ro}>Cambiar el logo</button><span class="ayuda" id="mNota">PNG, SVG o WebP. Si pesa mucho lo achicamos solos.</span></div>
      <div class="fila"><div><label for="mPrin">Color principal</label><input type="color" id="mPrin" value="${esc(m.colores?.principal || "#0A0908")}" style="width:100%;height:44px;border:1px solid var(--linea);border-radius:10px;padding:2px" ${ro}></div><div><label for="mAcen">Color de acento</label><input type="color" id="mAcen" value="${esc(m.colores?.acento || "#F5A300")}" style="width:100%;height:44px;border:1px solid var(--linea);border-radius:10px;padding:2px" ${ro}></div></div>
      <div class="aviso" id="mAviso" hidden></div><div class="acciones"><button class="btn pri" id="mGuardar" type="button" ${ro}>Guardar</button></div></div>
    ${D.usuario.via === "sesion" ? `<div class="tarjeta c12"><h2>Tu contraseña</h2><p class="ayuda">${D.usuario.clave ? "Ingresas con tu correo y tu contraseña. Si la olvidas, ingresa con un código por correo y créala de nuevo aquí." : "Todavía no tienes contraseña. Créala para ingresar con tu correo y tu contraseña."}</p><div class="acciones"><button class="btn" type="button" id="cCambiar">${D.usuario.clave ? "Cambiar contraseña" : "Crear contraseña"}</button></div></div>` : ""}
    <div class="tarjeta c12"><h2>Personas con acceso</h2><p class="ayuda">${r.puede_equipo ? "Cada persona ingresa con su correo: la primera vez con un código y luego con su propia contraseña. Quien «usa el panel» ve las conversaciones y el contenido, pero no cambia conexiones, archivos, plan ni ajustes." : D.usuario.via === "enlace" ? "Entraste con un enlace personal. Para manejar quién entra, la dueña o el dueño de la cuenta entra con su correo." : "Solo la dueña o el dueño de la cuenta maneja quién entra."}</p>
      <table class="t">${(r.equipo || []).map((u) => `<tr><td><b>${esc(u.nombre || u.correo)}</b><br><span class="ayuda">${esc(u.correo)}</span></td><td>${{ dueno: "Dueño", admin: "Administra", lector: "Usa el panel" }[u.rol] || esc(u.rol)}</td><td class="n">${r.puede_equipo && u.correo !== D.usuario.correo ? `<button class="btn chico peligro" data-quitar="${u.id}" type="button">Quitar</button>` : ""}</td></tr>`).join("")}</table>
      ${r.puede_equipo ? `<form id="fInv" autocomplete="off"><div class="fila"><div><label for="iCorreo">Correo de la persona</label><input id="iCorreo" type="email" name="cw-invitado" autocomplete="off"></div><div><label for="iRol">Puede</label><select id="iRol"><option value="admin">Administrar la cuenta</option><option value="lector">Usar el panel y la app</option></select></div></div><div class="aviso" id="iAviso" hidden></div><div class="acciones"><button class="btn" type="submit">Dar acceso</button></div></form>` : ""}</div>
  </div>`;
  if ($("#cCambiar")) $("#cCambiar").onclick = () => crearClave(false);
  if (m.logo) $("#mLogo").style.setProperty("--logo", `url("${String(m.logo).replace(/"/g, "%22")}")`);
  // Foto del asistente: vista previa redonda con acercar y arrastrar.
  const cv = $("#aLienzo"), cx = cv.getContext("2d"); recorte = { img: null, zoom: 1, dx: 0, dy: 0, quitar: false };
  const pintar = () => { cx.fillStyle = "#eee"; cx.fillRect(0, 0, 280, 280); const i = recorte.img; if (!i) return; const w = i.naturalWidth || i.width, h = i.naturalHeight || i.height, lado = Math.min(w, h) / recorte.zoom; cx.drawImage(i, (w - lado) / 2 + recorte.dx * (w - lado) / 2, (h - lado) / 2 + recorte.dy * (h - lado) / 2, lado, lado, 0, 0, 280, 280); };
  const previa = new Image(); previa.onload = () => { cx.drawImage(previa, 0, 0, 280, 280); }; previa.src = a.foto || CWImagenes.inicial(a.nombre || D.cuenta.nombre, m.colores?.principal);
  $("#aElegir").onclick = () => $("#aFoto").click();
  $("#aFoto").onchange = async (e) => { const f = e.target.files[0]; e.target.value = ""; if (!f) return; try { recorte.img = await CWImagenes.abrir(f); recorte.zoom = 1; recorte.dx = recorte.dy = 0; recorte.quitar = false; $("#aZoom").value = 1; for (const id of ["#aZoom", "#aZoomL", "#aAyuda"]) $(id).hidden = false; pintar(); } catch (x) { aviso("#aAviso", CWError.texto(x), false); } };
  $("#aZoom").oninput = (e) => { recorte.zoom = Number(e.target.value); pintar(); };
  let arr = null; cv.onpointerdown = (e) => { if (recorte.img) { arr = { x: e.clientX, y: e.clientY, dx: recorte.dx, dy: recorte.dy }; cv.setPointerCapture(e.pointerId); } };
  cv.onpointermove = (e) => { if (!arr) return; const k = 2 / (140 * Math.max(0.2, recorte.zoom - 0.6)); recorte.dx = Math.max(-1, Math.min(1, arr.dx - (e.clientX - arr.x) * k)); recorte.dy = Math.max(-1, Math.min(1, arr.dy - (e.clientY - arr.y) * k)); pintar(); };
  cv.onpointerup = () => { arr = null; };
  $("#aQuitar").onclick = () => { recorte.img = null; recorte.quitar = true; previa.src = CWImagenes.inicial($("#aNombre").value || D.cuenta.nombre, m.colores?.principal); $("#aQuitar").hidden = true; };
  $("#aGuardar").onclick = async () => {
    const fin = ocupado($("#aGuardar"), "Guardando…");
    try { const cuerpo = { nombre: $("#aNombre").value, saludo: $("#aSaludo").value }; if (recorte.img) { const f = CWImagenes.recorte(recorte.img, recorte.zoom, recorte.dx, recorte.dy); cuerpo.foto = f.grande; cuerpo.foto_chica = f.chica; } else if (recorte.quitar) cuerpo.foto = null;
      const x = await api("asistente_guardar", cuerpo); D.cuenta.asistente = x.asistente.nombre; D.cuenta.marca = { ...(D.cuenta.marca || {}), asistente_foto: x.asistente.foto }; fin();
      aviso("#aAviso", "Guardado." + (x.whatsapp?.ok === true ? " " + x.whatsapp.detalle : x.whatsapp?.ok === false ? " " + x.whatsapp.detalle : ""), x.whatsapp?.ok !== false); if (x.asistente.foto) $("#aQuitar").hidden = false; }
    catch (x) { fin(); if (x.status !== 402) aviso("#aAviso", CWError.texto(x), false); }
  };
  let logoNuevo = null;
  $("#mElegir").onclick = () => $("#mArchivo").click();
  $("#mArchivo").onchange = async (e) => { const f = e.target.files[0]; e.target.value = ""; if (!f) return; try { const l = await CWImagenes.logo(f); logoNuevo = l.datos; $("#mLogo").style.setProperty("--logo", `url("${l.datos}")`); $("#mSin").hidden = true; $("#mNota").textContent = l.achicado ? `Lo achicamos solos: de ${mb(l.antes)} a ${mb(l.bytes)}.` : "Listo para guardar."; } catch (x) { aviso("#mAviso", CWError.texto(x), false); } };
  for (const [id, v] of [["#mPrin", "--marca"], ["#mAcen", "--acento"]]) $(id).oninput = (e) => document.documentElement.style.setProperty(v, e.target.value);
  $("#mGuardar").onclick = async () => { const fin = ocupado($("#mGuardar"), "Guardando…"); try { const x = await api("marca_guardar", { ...(logoNuevo ? { logo: logoNuevo } : {}), colores: { principal: $("#mPrin").value, acento: $("#mAcen").value } }); D.cuenta.marca = { ...(D.cuenta.marca || {}), logo: x.marca.logo, colores: x.marca.colores }; fin(); pintarMarco(); aviso("#mAviso", "Guardado. Tu panel y tu app ya usan tu marca.", true); } catch (x) { fin(); aviso("#mAviso", CWError.texto(x), false); } };
  if ($("#fInv")) $("#fInv").onsubmit = async (e) => { e.preventDefault(); try { await api("usuario_invitar", { correo: $("#iCorreo").value, rol: $("#iRol").value }); vAjustes(); } catch (x) { if (x.status !== 402) aviso("#iAviso", CWError.texto(x), false); } };
  s.onclick = async (e) => { const b = e.target.closest("[data-quitar]"); if (!b) return; b.disabled = true; try { await api("usuario_retirar", { id: Number(b.dataset.quitar) }); vAjustes(); } catch (x) { b.disabled = false; } };
  s.querySelector(".rejilla").insertAdjacentHTML("beforeend", `<div class="tarjeta c12" id="privTarjeta"><h2>Tu política de privacidad</h2><div id="privCuerpo"><span class="cargando"></span></div></div>`);
  vPrivacidad();
  if (D.usuario.rol === "dueno" && D.usuario.via === "sesion") { s.querySelector(".rejilla").insertAdjacentHTML("beforeend", `<div class="tarjeta c12" id="datosTarjeta"><h2>Tus datos</h2><div id="datosCuerpo"></div></div>`); vDatos(); }
}
// Mejora 13 · Descargar y borrar los datos de la cuenta (ley de protección de datos de Ecuador). Solo quien es dueño, con su correo.
function vDatos() {
  const c = $("#datosCuerpo"); if (!c) return;
  c.innerHTML = `<p class="ayuda">Son tuyos. Puedes bajarlos en un archivo o pedir que los borremos. Según la ley de protección de datos de Ecuador, te respondemos en 15 días como máximo.</p>
    <div class="acciones"><button class="btn pri" type="button" id="datosBajar">Descargar mis datos</button><button class="btn" type="button" id="datosBorrar">Pedir que borren mis datos</button></div>
    <div class="aviso" id="datosAviso" hidden></div>`;
  $("#datosBajar").onclick = async () => {
    const fin = ocupado($("#datosBajar"), "Preparando tu archivo…");
    try { const x = await api("datos_descargar"); fin(); aviso("#datosAviso", `Listo: ${x.filas} registros${x.incompleto ? " (es una parte: pídenos el resto)" : ""}. El enlace vale 1 hora.`, true);
      const a = document.createElement("a"); a.href = x.url; a.rel = "noopener"; document.body.appendChild(a); a.click(); a.remove(); }
    catch (x) { fin(); aviso("#datosAviso", CWError.texto(x), false); }
  };
  $("#datosBorrar").onclick = async () => {
    let r; try { r = await api("datos_borrar", { paso: "pedir" }); } catch (x) { aviso("#datosAviso", CWError.texto(x), false); return; }
    dialogo(`<h2>¿Pedir que borren tus datos?</h2><p>Se borrarán los mensajes, los casos, las publicaciones y las fotos de tu cuenta, y la cuenta se cerrará. <b>No se puede deshacer.</b> No se borra nada de inmediato: el equipo lo revisa contigo antes y te escribe en 15 días como máximo.</p>
      <p class="ayuda">Antes, descarga tus datos si los quieres conservar.</p>
      <label for="datosEscrito">Para confirmar, escribe el nombre de tu cuenta: <b data-nt>${esc(r.escribe)}</b></label><input id="datosEscrito" type="text" autocomplete="off">
      <div class="aviso mal" id="datosAvisoDlg" hidden></div>
      <div class="acciones"><button class="btn" type="button" data-cerrar>Cancelar</button><button class="btn pri" type="button" id="datosConfirmar" disabled>Sí, pedir el borrado</button></div>`);
    const caja = $("#datosEscrito"), ok = $("#datosConfirmar");
    caja.oninput = () => { ok.disabled = !caja.value.trim(); };
    ok.onclick = async () => {
      const fin = ocupado(ok, "Enviando…");
      try { await api("datos_borrar", { paso: "confirmar", ficha: r.ficha, escrito: caja.value }); fin(); $("#dlg").close(); aviso("#datosAviso", "Recibimos tu pedido. No se borró nada todavía: te escribiremos para hacerlo juntos.", true); }
      catch (x) { fin(); aviso("#datosAvisoDlg", CWError.texto(x), false); }
    };
  };
}
// Fase 11.6b · La política de privacidad de la cuenta: la empresa completa sus datos, lee el borrador y lo aprueba (es la responsable).
// El texto de la política se pinta con textContent (data-nt: no se traduce; es el texto legal tal cual).
async function vPrivacidad() {
  const c = $("#privCuerpo"); if (!c) return;
  let r; try { r = await api("privacidad"); } catch (x) { c.innerHTML = `<div class="aviso mal">${esc(CWError.texto(x))}</div>`; return; }
  if (r.gestionada) { c.innerHTML = `<p class="ayuda">La política de privacidad de esta marca la gestiona Creative Whisper.</p>`; return; }
  const k = r.campos || {}, b = r.borrador, pub = r.publicada, ed = r.puede_editar ? "" : "disabled";
  const campo = (id, et, v, extra = "") => `<div><label for="pv_${id}">${et}</label><input id="pv_${id}" type="text" autocomplete="off" value="${esc(v)}" ${ed} ${extra}></div>`;
  c.innerHTML = `<p class="ayuda">Tu asistente atiende a tus clientes por encargo tuyo: tú eres responsable de sus datos. Esta es tu política de privacidad, armada con tus datos y lo que tienes encendido. Te recomendamos que la revise tu abogado antes de aprobarla.</p>
    ${pub ? `<div class="aviso ok">Publicada: versión ${pub.version}. <a href="${esc(r.url)}" target="_blank" rel="noopener">Verla</a>${pub.revision_legal ? "" : " · Dice «borrador para revisión de abogado» hasta que tu abogado la revise."}</div>` : `<div class="aviso info">Todavía no tienes una política publicada.</div>`}
    <div class="fila">${campo("razon_social", "Razón social", k.razon_social)}${campo("ruc", "RUC", k.ruc, 'inputmode="numeric" maxlength="13"')}</div>
    <div class="fila">${campo("direccion", "Dirección", k.direccion)}${campo("telefono", "Teléfono", k.telefono)}</div>
    <div class="fila">${campo("correo_privacidad", "Correo para temas de datos", k.correo_privacidad, 'inputmode="email"')}<div><label for="pv_edad">Tus canales son para</label><select id="pv_edad" ${ed}><option value="15" ${k.edad_minima === 18 ? "" : "selected"}>Mayores de 15 años</option><option value="18" ${k.edad_minima === 18 ? "selected" : ""}>Solo mayores de 18</option></select></div></div>
    <label class="chk"><input type="checkbox" id="pv_en" ${k.en ? "checked" : ""} ${ed}> También en inglés</label>
    <div class="aviso" id="pvAviso" hidden></div>
    <div class="acciones">${r.puede_editar ? `<button class="btn" id="pvGuardar" type="button">${b || pub ? "Guardar y actualizar el borrador" : "Preparar mi política"}</button>` : ""}${b ? `<button class="btn pri" id="pvLeer" type="button">Leer el borrador (versión ${b.version})</button>` : ""}</div>
    ${b && (b.faltan || []).length ? `<p class="ayuda">Para aprobarla falta: ${esc(b.faltan.map((f) => ({ razon_social: "razón social", ruc: "RUC", direccion: "dirección", telefono: "teléfono", correo_privacidad: "correo para temas de datos" })[f] || f).join(", "))}.</p>` : ""}`;
  const guardar = $("#pvGuardar");
  if (guardar) guardar.onclick = async () => {
    const fin = ocupado(guardar, "Guardando…");
    try { await api("privacidad_datos", { campos: { razon_social: $("#pv_razon_social").value, ruc: $("#pv_ruc").value, direccion: $("#pv_direccion").value, telefono: $("#pv_telefono").value, correo_privacidad: $("#pv_correo_privacidad").value, edad_minima: Number($("#pv_edad").value), en: $("#pv_en").checked } }); fin(); vPrivacidad(); }
    catch (x) { fin(); aviso("#pvAviso", CWError.texto(x), false); }
  };
  if ($("#pvLeer")) $("#pvLeer").onclick = () => leerPolitica(r);
}
function leerPolitica(r) {
  const b = r.borrador;
  dialogo(`<h2>Borrador de tu política</h2><p class="ayuda">Borrador para revisión de abogado. ${esc((b.avisos || []).slice(1).join(" "))}</p><div id="pvTexto" data-nt style="max-height:50vh;overflow:auto;border:1px solid var(--linea);border-radius:12px;padding:12px 16px;margin:10px 0"></div>
    ${r.puede_aprobar && !(b.faltan || []).length ? `<div class="fila"><div><label for="pvNombre">Tu nombre</label><input id="pvNombre" type="text" autocomplete="name"></div><div><label for="pvCargo">Tu cargo</label><input id="pvCargo" type="text" autocomplete="organization-title"></div></div>
      <label class="chk"><input type="checkbox" id="pvSi"> Revisé esta política y la apruebo como responsable de los datos de mis clientes.</label><div class="aviso" id="pvAvisoDlg" hidden></div>
      <div class="acciones"><button class="btn pri" id="pvAprobar" type="button" disabled>Aprobar y publicar</button><button class="btn" type="button" data-cerrar>Cerrar</button></div>`
      : `<p class="ayuda">${(b.faltan || []).length ? "Completa tus datos para poder aprobarla." : "La aprueba quien es dueño de la cuenta, entrando con su correo."}</p><div class="acciones"><button class="btn" type="button" data-cerrar>Cerrar</button></div>`}`);
  const caja = $("#pvTexto");
  const segs = (el, s) => { for (const [t, n] of s || []) { const x = document.createElement(n ? "strong" : "span"); x.textContent = t; el.appendChild(x); } return el; };
  const bloques = (b.bloques || []).concat(b.en ? [{ t: "hr" }, { t: "h1", s: [["English version", false]] }].concat(b.en.bloques || []) : []);
  for (const k of bloques) {
    if (k.t === "tabla") { const t = document.createElement("table"); t.className = "t"; for (const f of k.filas || []) { const tr = document.createElement("tr"); for (const cel of f) tr.appendChild(segs(document.createElement("td"), cel)); t.appendChild(tr); } caja.appendChild(t); }
    else if (k.t === "hr") caja.appendChild(document.createElement("hr"));
    else caja.appendChild(segs(document.createElement(k.t === "h1" ? "h3" : k.t === "h2" ? "h4" : k.t === "p" ? "p" : "div"), (k.t.startsWith("li") || k.t === "ol" ? [["• ", false]] : []).concat(k.s || [])));
  }
  const si = $("#pvSi"), ap = $("#pvAprobar");
  if (si) si.onchange = () => { ap.disabled = !si.checked; };
  if (ap) ap.onclick = async () => {
    const fin = ocupado(ap, "Publicando…");
    try { const x = await api("privacidad_aprobar", { id: b.id, huella: b.huella, huella_en: b.en ? b.en.huella : null, nombre: $("#pvNombre").value, cargo: $("#pvCargo").value }); fin(); $("#dlg").close(); vPrivacidad(); dialogo(`<h2>Política publicada</h2><p>Ya está en <a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.url.replace("https://", ""))}</a>. Tu asistente manda ese enlace en su primera respuesta.</p><div class="acciones"><button class="btn pri" type="button" data-cerrar>Listo</button></div>`); }
    catch (x) { fin(); aviso("#pvAvisoDlg", CWError.texto(x), false); }
  };
}
function aviso(sel, texto, ok) { const a = $(sel); if (!a) return; a.className = "aviso " + (ok ? "ok" : "mal"); a.textContent = texto; a.hidden = false; }

// ---------- Fase 8 · Conexiones de IA: el conector (MCP con OAuth), las claves de API, los permisos y el registro ----------
// Todo esto habla con la función api-cliente usando la SESIÓN de la persona (correo y código), nunca una clave. Los textos van
// en los dos idiomas aquí mismo (los bloques llevan data-nt: no pasan por el diccionario y se vuelven a pintar al cambiar de idioma).
const API_IA = SUPABASE_URL + "/functions/v1/api-cliente";
// Enlace oficial de Claude que abre «Agregar conector personalizado» con el nombre y la dirección ya puestos. La persona
// revisa y confirma en Claude: el enlace no agrega nada solo. https://claude.com/docs/connectors/building/directory-vs-custom
const enlaceClaude = (mcp) => `https://claude.ai/customize/connectors?modal=add-custom-connector&connectorName=${encodeURIComponent("Digital Whisper")}&connectorUrl=${encodeURIComponent(mcp)}`;
const IA_PIDE = /^[a-f0-9]{32}$/.test(q.get("ia") || "") ? q.get("ia") : null;
const TI = {
  es: { titulo: "Conecta tu IA a tu cuenta", intro: "Claude, ChatGPT u otro agente pueden leer tu panel, revisar tu contenido o gestionar tus casos por ti. Tú eliges qué puede hacer cada conexión, permiso por permiso, y lo cambias o lo quitas cuando quieras.",
    conector: "Con un conector (Claude, ChatGPT)", conectorTx: "Sin copiar claves. Agregas el conector en tu IA, entras con tu correo y marcas los permisos.", copiar: "Copiar", copiado: "Copiado ✓", agregarClaude: "Agregar a Claude",
    pasos: ["En Claude: toca «Agregar a Claude». Se abre con el nombre y la dirección ya puestos: confirma y toca «Conectar».", "En ChatGPT u otra IA: copia la dirección y agrégala como conector en sus ajustes (en ChatGPT, con el modo de desarrollador). Pegarla en un chat no conecta nada.", "Se abre tu cuenta: entra con tu correo y marca qué puede hacer."], guia: "Ver la guía con ejemplos",
    clave: "Con una clave de API (si programas)", claveTx: "Para tus propios programas. La clave se muestra una sola vez.", nombre: "Nombre de la clave", nombrePh: "Mi tablero de ventas", vence: "Vence en", dias: "días", crear: "Crear la clave",
    tus: "Tus conexiones", ninguna: "Todavía no hay ninguna conexión.", tipo: { oauth: "Conector", clave: "Clave de API" }, estado: { activa: "Activa", revocada: "Revocada", vencida: "Vencida" },
    creada: "Creada por", el: "el", venceEl: "vence el", ultimo: "último uso", nunca: "sin uso todavía", guardar: "Guardar permisos", revocar: "Revocar", seguroT: "¿Revocar esta conexión?", seguro: "Deja de funcionar al instante y no se puede deshacer.", cancelar: "Cancelar",
    guardado: "Permisos guardados.", registro: "Registro de lo que hicieron", registroTx: "Cada cambio que hace una IA y cada cambio a las conexiones. Lo que solo leyó no aparece.", sinRegistro: "Todavía no hay nada en el registro.", negado: "Sin permiso", noHecho: "No se hizo",
    lista: "Tu clave está lista", listaTx: "Cópiala ahora: no la vamos a mostrar otra vez. Guárdala como una contraseña y nunca la pegues en un chat.", entendido: "Ya la guardé",
    noAdmite: { sin_plan: "Conectar una IA es para cuentas con un plan vigente.", prueba_terminada: "Tu prueba gratuita terminó. Elige un plan para conectar una IA.", cuenta_inactiva: "Tu cuenta está en pausa." }, verPlanes: "Ver los planes",
    lector: "Puedes ver las conexiones, pero solo quien administra la cuenta las cambia.", conCorreo: "Para ver y cambiar las conexiones de IA entra con tu correo (no con un enlace).", limite: "Cada conexión puede hacer hasta {n} pedidos por minuto.",
    pide: "quiere conectarse a", pideTx: "Marca lo que le permites. Puedes cambiarlo o quitarlo cuando quieras en «Conexiones de IA».", como: "Nombre de esta conexión", vuelve: "Al responder, vuelves a", permitir: "Permitir", negar: "No permitir", loPidio: "lo pidió",
    yaNoVale: "Este pedido de conexión ya no vale. Vuelve a tu IA y conéctala otra vez.", irCuenta: "Ir a mi cuenta", conectando: "Listo. Volviendo a tu IA…", escribe: "cambia cosas",
    p: { "panel:leer": ["Leer tu panel", "Resumen, sentimiento, conversaciones y casos. Sin teléfonos ni datos de contacto."], "contenido:leer": ["Ver tu contenido", "Publicaciones, historias y reels: el texto, la fecha y el estado."],
      "contenido:aprobar": ["Aprobar contenido", "Lo que apruebe se publica en su fecha. Te avisamos la primera vez que lo haga."], "contenido:pedir_cambios": ["Pedir cambios en el contenido", "La pieza vuelve a corrección con su comentario."],
      "casos:gestionar": ["Gestionar casos", "Marcarlos en proceso o resueltos y dejar notas. No les escribe a tus clientes."], "creditos:leer": ["Ver créditos y cantidades", "Cuánto llevas usado y cuántas piezas tienes pedidas. Sin precios."],
      "cantidades:cambiar": ["Cambiar las cantidades por semana", "Dentro del máximo de tu plan. Cada pieza gasta créditos."],
      "canales:leer": ["Ver qué canales están conectados y la guía", "Qué falta en WhatsApp, Instagram, Facebook y tu web, y el paso en que vas. Sin claves ni teléfonos completos."],
      "canales:conectar": ["Ayudar a conectar canales", "Lee tu web y la deja para que la revises, y te manda un enlace seguro para que TÚ pegues tu clave. Nunca recibe la clave."],
      "tiktok:publicar": ["Llevar lo aprobado a TikTok", "Ve las publicaciones que ya aprobaste (imágenes y texto) para programarlas en tu TikTok Studio, y anota cuáles quedaron programadas. No aprueba nada ni recibe tu clave de TikTok."] },
    canalesTx: "También puede ayudarte a conectar WhatsApp, Instagram y tu web: te guía paso a paso y te manda un enlace seguro. La clave la pegas tú; la IA nunca la ve." },
  en: { titulo: "Connect your AI to your account", intro: "Claude, ChatGPT or another agent can read your dashboard, review your content or manage your cases for you. You choose what each connection may do, permission by permission, and you can change or remove it whenever you like.",
    conector: "With a connector (Claude, ChatGPT)", conectorTx: "No keys to copy. Add the connector in your AI, sign in with your email and tick the permissions.", copiar: "Copy", copiado: "Copied ✓", agregarClaude: "Add to Claude",
    pasos: ["In Claude: tap “Add to Claude”. It opens with the name and address already filled in: confirm and tap “Connect”.", "In ChatGPT or another AI: copy the address and add it as a connector in its settings (in ChatGPT, with developer mode). Pasting it into a chat connects nothing.", "Your account opens: sign in with your email and tick what it may do."], guia: "See the guide with examples",
    clave: "With an API key (if you code)", claveTx: "For your own programs. The key is shown only once.", nombre: "Key name", nombrePh: "My sales dashboard", vence: "Expires in", dias: "days", crear: "Create the key",
    tus: "Your connections", ninguna: "There are no connections yet.", tipo: { oauth: "Connector", clave: "API key" }, estado: { activa: "Active", revocada: "Revoked", vencida: "Expired" },
    creada: "Created by", el: "on", venceEl: "expires on", ultimo: "last used", nunca: "not used yet", guardar: "Save permissions", revocar: "Revoke", seguroT: "Revoke this connection?", seguro: "It stops working at once and cannot be undone.", cancelar: "Cancel",
    guardado: "Permissions saved.", registro: "Log of what they did", registroTx: "Every change an AI makes and every change to the connections. Reads are not listed.", sinRegistro: "Nothing in the log yet.", negado: "No permission", noHecho: "Not done",
    lista: "Your key is ready", listaTx: "Copy it now: we will not show it again. Keep it like a password and never paste it into a chat.", entendido: "I saved it",
    noAdmite: { sin_plan: "Connecting an AI is for accounts with an active plan.", prueba_terminada: "Your free trial has ended. Choose a plan to connect an AI.", cuenta_inactiva: "Your account is paused." }, verPlanes: "See the plans",
    lector: "You can see the connections, but only an account admin can change them.", conCorreo: "To see and change AI connections, sign in with your email (not with a link).", limite: "Each connection can make up to {n} requests per minute.",
    pide: "wants to connect to", pideTx: "Tick what you allow. You can change or remove it at any time under “AI connections”.", como: "Name of this connection", vuelve: "After you answer, you go back to", permitir: "Allow", negar: "Don't allow", loPidio: "requested",
    yaNoVale: "This connection request is no longer valid. Go back to your AI and connect it again.", irCuenta: "Go to my account", conectando: "Done. Going back to your AI…", escribe: "makes changes",
    p: { "panel:leer": ["Read your dashboard", "Summary, sentiment, conversations and cases. No phone numbers or contact details."], "contenido:leer": ["See your content", "Posts, stories and reels: text, date and status."],
      "contenido:aprobar": ["Approve content", "What it approves is published on its date. We notify you the first time it does."], "contenido:pedir_cambios": ["Request content changes", "The piece goes back for correction with its comment."],
      "casos:gestionar": ["Manage cases", "Mark them in progress or resolved and leave notes. It does not message your customers."], "creditos:leer": ["See credits and quantities", "How much you have used and how many pieces you ordered. No prices."],
      "cantidades:cambiar": ["Change weekly quantities", "Within your plan's maximum. Each piece uses credits."],
      "canales:leer": ["See which channels are connected and the guide", "What is missing in WhatsApp, Instagram, Facebook and your website, and the step you are on. No keys or full phone numbers."],
      "canales:conectar": ["Help connect channels", "Reads your website and leaves it for you to review, and sends you a secure link so YOU paste your key. It never receives the key."],
      "tiktok:publicar": ["Take approved posts to TikTok", "It sees the posts you already approved (images and caption) to schedule them in your TikTok Studio, and records which ones were scheduled. It approves nothing and never receives your TikTok password."] },
    canalesTx: "It can also help you connect WhatsApp, Instagram and your website: it guides you step by step and sends you a secure link. You paste the key; the AI never sees it." },
};
const IA_ESCRIBE = ["contenido:aprobar", "contenido:pedir_cambios", "casos:gestionar", "cantidades:cambiar", "canales:conectar", "tiktok:publicar"];
const LI = () => TI[CWIdioma.idioma === "en" ? "en" : "es"];
let IA = null;
async function apiIA(accion, datos = {}) {
  const s = (await sb.auth.getSession()).data.session;
  if (!s) throw Object.assign(new Error(LI().conCorreo), { status: 401 });
  const r = await fetch(API_IA, { method: "POST", headers: { "content-type": "application/json", authorization: "Bearer " + s.access_token }, body: JSON.stringify({ accion, idioma: CWIdioma.idioma, ...(CUENTA ? { cuenta: CUENTA } : {}), ...datos }) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(j.error || "No se pudo completar. Inténtalo otra vez."), { status: r.status, json: j });
  return j;
}
// La clave se ve una sola vez: al cerrar ese diálogo se borra de la página.
$("#dlg").addEventListener("close", () => { if ($("#iaClave") || $("#canalSeguro")) $("#dlgIn").innerHTML = ""; });   // al cerrar no queda ninguna clave en la página
const casillas = (L, permisos, marcados, o = {}) => `<div class="ia-perm">${permisos.map((p) => `<label class="${IA_ESCRIBE.includes(p) ? "esc" : ""}"><input type="checkbox" value="${esc(p)}" ${marcados.includes(p) ? "checked" : ""} ${o.fijo ? "disabled" : ""}><span><b data-e="${esc(L.escribe)}">${esc(L.p[p]?.[0] ?? p)}${(o.pedidos || []).includes(p) ? ` <small style="display:inline;font-weight:600;color:var(--verde)">· ${esc(L.loPidio)}</small>` : ""}</b><small>${esc(L.p[p]?.[1] ?? "")}</small></span></label>`).join("")}</div>`;
const marcadas = (raiz) => [...raiz.querySelectorAll(".ia-perm input:checked")].map((i) => i.value);
async function vIA() {
  const s = $('section[data-v="ia"]'), L = LI();
  if (TOKEN && !sesion) { s.innerHTML = `<div class="tarjeta"><h2>${esc(L.titulo)}</h2><div class="aviso info">${esc(L.conCorreo)}</div></div>`; return; }
  if (!IA) s.innerHTML = `<div class="tarjeta"><span class="cargando"></span></div>`;
  try { IA = await apiIA("ia_inicio"); } catch (x) { s.innerHTML = `<div class="tarjeta"><h2>${esc(L.titulo)}</h2>${x.status === 401 ? `<div class="aviso info">${esc(CWError.texto(x))}</div>` : noCargo(x, true)}</div>`; return; }
  pintarIA();
}
function pintarIA(nota = "") {
  const s = $('section[data-v="ia"]'), L = LI(), r = IA, puede = r.puede_cambiar && r.admite?.ok;
  const f = (x) => (x ? fecha(x) : "");
  s.innerHTML = `<div class="tarjeta"><h2>${esc(L.titulo)}</h2><p class="ayuda">${esc(L.intro)}</p><p class="ayuda" id="iaCanales">${ico("enlace")} ${esc(L.canalesTx)}</p>
    ${!r.admite?.ok ? `<div class="aviso info">${esc(L.noAdmite[r.admite?.motivo] || L.noAdmite.sin_plan)} ${r.puede_cambiar ? `<button class="btn chico pri" data-planes type="button" style="margin-left:6px">${esc(L.verPlanes)}</button>` : ""}</div>` : !r.puede_cambiar ? `<div class="aviso info">${esc(L.lector)}</div>` : ""}
    ${puede ? `<div class="ia-dos">
      <div class="ia-con" style="margin:0"><h3>${ico("enchufe")} ${esc(L.conector)}</h3><p class="ayuda">${esc(L.conectorTx)}</p><a class="btn oscuro" href="${esc(enlaceClaude(r.mcp))}" target="_blank" rel="noopener" style="margin-top:10px">${esc(L.agregarClaude)} ${ico("abrir")}</a><div class="ia-url"><code id="iaUrl">${esc(r.mcp)}</code><button class="btn chico oscuro" type="button" data-copia-ia="${esc(r.mcp)}">${esc(L.copiar)}</button></div>
        <ol class="ia-pasos">${L.pasos.map((x) => `<li>${esc(x)}</li>`).join("")}</ol><p class="ayuda" style="margin-top:8px"><a href="../api/" target="_blank" rel="noopener">${esc(L.guia)} ${ico("abrir")}</a></p></div>
      <div class="ia-con" style="margin:0"><h3>${ico("llave")} ${esc(L.clave)}</h3><p class="ayuda">${esc(L.claveTx)}</p><form id="iaForm" autocomplete="off">
        <label for="iaNombre">${esc(L.nombre)}</label><input id="iaNombre" type="text" name="cw-ia-nombre" maxlength="80" placeholder="${esc(L.nombrePh)}" autocomplete="off">
        ${casillas(L, r.permisos, ["panel:leer"])}
        <label for="iaDias">${esc(L.vence)}</label><select id="iaDias"><option value="30">30 ${esc(L.dias)}</option><option value="90" selected>90 ${esc(L.dias)}</option><option value="180">180 ${esc(L.dias)}</option><option value="365">365 ${esc(L.dias)}</option></select>
        <div class="aviso mal" id="iaErr" hidden></div><div class="acciones"><button class="btn pri" type="submit">${esc(L.crear)}</button></div></form></div></div>` : ""}
    <p class="ayuda" style="margin-top:12px">${esc(L.limite.replace("{n}", r.limite_por_minuto))}</p></div>
  <div class="tarjeta" style="margin-top:14px"><h2>${esc(L.tus)}</h2>${nota ? `<div class="aviso ok" id="iaNota">${esc(nota)}</div>` : ""}
    ${r.conexiones.length ? r.conexiones.map((c) => `<div class="ia-con ${c.estado === "activa" ? "" : "off"}" data-con="${c.id}"><h3>${esc(c.nombre)} <span class="pastilla ${c.estado === "activa" ? "conectado" : "error"}">${esc(L.estado[c.estado])}</span><span class="pastilla pendiente">${esc(L.tipo[c.tipo])}</span></h3>
      <div class="meta">${c.prefijo ? `<code>${esc(c.prefijo)}</code> · ` : ""}${esc(L.creada)} ${esc(c.creada_por)} ${esc(L.el)} ${esc(f(c.creado))}${c.vence ? ` · ${esc(L.venceEl)} ${esc(f(c.vence))}` : ""} · ${c.ultimo_uso ? `${esc(L.ultimo)} ${esc(f(c.ultimo_uso))}` : esc(L.nunca)}</div>
      ${casillas(L, r.permisos, c.permisos, { fijo: !(puede && c.estado === "activa") })}
      ${puede && c.estado === "activa" ? `<div class="acciones" style="margin-top:4px"><button class="btn chico" type="button" data-ia-guardar="${c.id}">${esc(L.guardar)}</button><button class="btn chico peligro" type="button" data-ia-revocar="${c.id}">${esc(L.revocar)}</button></div>` : ""}</div>`).join("") : `<p class="ayuda">${esc(L.ninguna)}</p>`}</div>
  <div class="tarjeta" style="margin-top:14px"><h2>${esc(L.registro)}</h2><p class="ayuda">${esc(L.registroTx)}</p>
    ${r.registro.length ? `<table class="ia-reg">${r.registro.map((x) => `<tr><td>${esc(new Date(x.creado).toLocaleString(CWIdioma.loc(), { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }))}</td><td><b>${esc(x.conexion)}</b></td><td>${x.ok ? "" : `<span class="no">${esc(/^Sin permiso/.test(x.resumen) ? L.negado : L.noHecho)} · </span>`}${esc(x.resumen)}</td></tr>`).join("")}</table>` : `<p class="ayuda">${esc(L.sinRegistro)}</p>`}</div>`;
  const form = $("#iaForm");
  if (form) form.onsubmit = async (e) => {
    e.preventDefault(); const b = form.querySelector("button[type=submit]"); b.disabled = true; $("#iaErr").hidden = true;
    try { const x = await apiIA("ia_clave_crear", { nombre: $("#iaNombre").value, permisos: marcadas(form), dias: Number($("#iaDias").value) });
      dialogo(`<h2>${esc(L.lista)}</h2><p class="ayuda">${esc(L.listaTx)}</p><code class="ia-clave" id="iaClave">${esc(x.clave)}</code><div class="acciones"><button class="btn pri" type="button" data-copia-ia="${esc(x.clave)}">${esc(L.copiar)}</button><button class="btn" type="button" data-cerrar>${esc(L.entendido)}</button></div>`);
      IA = await apiIA("ia_inicio"); pintarIA();
    } catch (x) { $("#iaErr").textContent = CWError.texto(x); $("#iaErr").hidden = false; b.disabled = false; }
  };
}
document.addEventListener("click", async (e) => {
  const L = LI(), c = e.target.closest("[data-copia-ia]");
  if (c) { try { await navigator.clipboard.writeText(c.dataset.copiaIa); } catch (x) { /* se copia a mano */ } c.textContent = L.copiado; return; }
  const g = e.target.closest("[data-ia-guardar]"), v = e.target.closest("[data-ia-revocar]");
  if (!g && !v) return;
  const b = g || v, caja = b.closest("[data-con]"); b.disabled = true;
  try {
    if (v) { if (!(await confirmar(L.seguroT, L.seguro, L.revocar, L.cancelar))) { b.disabled = false; return; } await apiIA("ia_revocar", { id: Number(v.dataset.iaRevocar) }); IA = await apiIA("ia_inicio"); pintarIA(); }
    else { await apiIA("ia_permisos", { id: Number(g.dataset.iaGuardar), permisos: marcadas(caja) }); IA = await apiIA("ia_inicio"); pintarIA(L.guardado); }
  } catch (x) { b.disabled = false; let er = caja.querySelector(".ia-err"); if (!er) { er = document.createElement("div"); er.className = "aviso mal ia-err"; er.setAttribute("role", "alert"); caja.appendChild(er); } er.textContent = CWError.texto(x); }
});
// La pantalla de permisos: llega aquí quien está conectando su IA (…/cuenta/?ia=<pedido>). Sin decidir, no se ve nada más.
async function verPermiso() {
  const L = LI(), s = $('section[data-v="permiso"]');
  $("#tabs").hidden = true; for (const x of $$("section[data-v]")) x.hidden = x !== s; vista = "permiso";
  document.documentElement.classList.add("cw-permiso");   // en esta pantalla solo se decide: sin pestañas y sin el chat encima de los botones
  const fin = (t) => { s.innerHTML = `<div class="tarjeta permiso"><h2>${esc(L.titulo)}</h2><div class="aviso info">${esc(t)}</div><div class="acciones"><a class="btn pri" href="./">${esc(L.irCuenta)}</a></div></div>`; };
  if (TOKEN && !sesion) return fin(L.conCorreo);
  s.innerHTML = `<div class="tarjeta permiso"><span class="cargando"></span></div>`;
  let r; try { r = await apiIA("ia_solicitud", { id: IA_PIDE }); } catch (x) { return fin(x.status === 410 ? L.yaNoVale : CWError.texto(x)); }
  const pedidos = r.solicitud.permisos_pedidos || [], lectura = r.permisos.filter((p) => !IA_ESCRIBE.includes(p));
  const marcados = pedidos.length ? pedidos.filter((p) => lectura.includes(p)) : ["panel:leer", "contenido:leer"];   // lo que cambia cosas nunca viene marcado: lo marca la persona
  const noPuede = !r.admite?.ok ? (L.noAdmite[r.admite?.motivo] || L.noAdmite.sin_plan) : !r.puede_cambiar ? L.lector : null;
  s.innerHTML = `<div class="tarjeta permiso"><div class="quien"><span class="ic">${ico("enchufe")}</span><div><h1>«${esc(r.solicitud.aplicacion)}» ${esc(L.pide)} ${esc(r.cuenta.nombre)}</h1></div></div>
    <p class="ayuda">${esc(L.pideTx)}</p>
    ${noPuede ? `<div class="aviso info">${esc(noPuede)}</div>` : `${casillas(L, r.permisos, marcados.length ? marcados : ["panel:leer"], { pedidos })}
      <label for="pmNombre">${esc(L.como)}</label><input id="pmNombre" type="text" maxlength="80" name="cw-ia-conexion" autocomplete="off" value="${esc(r.solicitud.aplicacion)}">`}
    <div class="aviso mal" id="pmErr" hidden></div>
    <p class="ayuda" style="margin-top:12px">${esc(L.vuelve)} <b>${esc(r.solicitud.vuelve_a)}</b>.</p>
    <div class="acciones">${noPuede ? "" : `<button class="btn pri" type="button" id="pmSi">${esc(L.permitir)}</button>`}<button class="btn" type="button" id="pmNo">${esc(L.negar)}</button></div></div>`;
  const decidir = async (aprobar) => {
    for (const b of s.querySelectorAll("button")) b.disabled = true; $("#pmErr").hidden = true;
    try { const x = await apiIA("ia_decidir", { id: IA_PIDE, aprobar, ...(aprobar ? { permisos: marcadas(s), nombre: $("#pmNombre").value } : {}) });
      s.innerHTML = `<div class="tarjeta permiso"><h2>${esc(L.conectando)}</h2><span class="cargando"></span></div>`; location.href = x.redirigir;
    } catch (x) { if (x.status === 410) return fin(L.yaNoVale); for (const b of s.querySelectorAll("button")) b.disabled = false; $("#pmErr").textContent = CWError.texto(x); $("#pmErr").hidden = false; }
  };
  if ($("#pmSi")) $("#pmSi").onclick = () => decidir(true);
  $("#pmNo").onclick = () => decidir(false);
}
CWIdioma.alCambiar(() => { if (vista === "permiso" && IA_PIDE) verPermiso(); });

// ---------- Agente de la cuenta ----------
let agenteListo = false;
function agente() {
  if (agenteListo) return; agenteListo = true;
  yaEntro = true; if (agentePublico) { if (agentePublico.quitar) agentePublico.quitar(); agentePublico = null; }
  // (8-dic · N15) De usted si la cuenta lo pide (el saludo va dentro del chat, donde el convertidor de la página no entra); con el
  // plan más alto no ofrece «mejorar tu plan»; «Necesito un post para mañana» muestra que el chat también prepara un post o un ad (N4).
  const T = (x) => (CWIdioma.idioma === "en" ? CWIdioma.t(x) : window.Usted?.activo ? Usted.de(x) : x);
  const ag = AgenteEscucha({ api: API, accion: "agente", idioma: CWIdioma.idioma, titulo: T("Ayuda con tu cuenta"), boton: T("¿Te ayudo?"), izquierda: true, fijo: true,
    saludo: planTope() ? T("Hola. Te ayudo a usar tu cuenta: conectar canales, tus créditos, tus archivos, o preparar un post o un ad.") : T("Hola. Te ayudo a usar tu cuenta: conectar canales, tus créditos, tus archivos o mejorar tu plan."),
    sugerencias: [...(puedeCambiar() ? ["Necesito un post para mañana"] : []), "¿Cómo conecto mi WhatsApp?", "¿Mi IA me ayuda a conectar?", "¿Cómo conecto mi IA?", "¿Qué es un crédito?"].map(T),
    filtro: (texto) => (/\bsd[kaor]_[a-f0-9]{20,}/.test(texto) ? T("Por seguridad no envié lo que pegaste: parece una clave de la API. Revócala en Conexiones de IA y crea otra; las claves nunca se comparten en un chat.")
      : /\b(?:EAA|IGAA|IGQV)[A-Za-z0-9_-]{10,}/.test(texto) ? T("Por seguridad no envié lo que pegaste: parece una clave de Meta. Genera otra en Meta y pégala solo en los campos protegidos (con el enlace seguro que te da tu IA, o en tu alta).") : null),
    datos: () => ({ idioma: CWIdioma.idioma, ...(TOKEN ? { t: TOKEN } : CUENTA ? { cuenta: CUENTA } : {}) }), cabeceras: () => (sesion && !TOKEN ? { authorization: "Bearer " + sesion.access_token } : {}) });
  // (Fase 9) En el celular la ayuda se abre desde la barra de pestañas: el botón flotante tapaba textos y botones.
  if (CWIdioma.idioma !== "en") window.Usted?.asistente();
  if (ag && ag.abrir) { $("#ayudaTab").hidden = false; $("#ayudaTab").onclick = () => ag.abrir(); document.body.classList.add("ayuda-en-barra"); }
}
// El panel avisa cuando su enlace de sesión venció: se le da uno nuevo y se vuelve a abrir, sin que la persona haga nada.
// Un solo asistente por pantalla: mientras la guía del panel (dentro del marco) está abierta, el de la cuenta se esconde.
window.addEventListener("message", (e) => { if (e.origin === location.origin && e.data?.cw === "panel-guia") document.body.classList.toggle("guia-panel", !!e.data.abierta); });
window.addEventListener("message", async (e) => {
  if (e.origin !== location.origin || e.data?.cw !== "panel-vencido" || TOKEN) return;
  try { const n = await api("panel_token"); D.panel = n; const f = $('section[data-v="panel"] iframe'); if (f) f.src = `../escucha/#t=${n.token}`; } catch (x) { /* si la sesión también venció, al cambiar de pestaña se pide entrar */ }
});
sb.auth.onAuthStateChange((_e, s) => { sesion = s; });
abrir();

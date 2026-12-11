/* Acuerdo de confidencialidad para entrar a una demo (10-dic-2026 · T1).
   Va de segundo (justo después de mantenimiento.js) en Studio (/panel/), el panel de escucha (/escucha/) y Mi cuenta (/cuenta/),
   con data-pagina="panel|escucha|cuenta"; y en la página del acuerdo (/acuerdo-demo/), con data-pagina="acuerdo".

   En las páginas de la cuenta:
   - Toma la misma clave que va a usar la página (igual que mantenimiento.js). Sin clave (entrada con correo) no hace nada.
   - Con clave: ninguna llamada sale hasta preguntar a la base (demo_acuerdo_estado) si ese enlace tiene que aceptar el acuerdo.
     Solo lo pide un enlace personal de una cuenta en modo demo con el interruptor «Pedir el acuerdo al entrar» encendido.
   - Si lo pide y este navegador no aceptó esa versión en los últimos 90 días: pantalla «Al aceptar, prometes mantener esta demo en
     secreto. Confiamos en ti.» (siempre de tú) con el correo de su empresa y «Aceptar e ingresar». La base comprueba el formato y que el dominio sea de la lista de la cuenta, y
     registra la aceptación (demo_acuerdo_aceptar). Recién entonces salen las llamadas retenidas y carga la cuenta.
   - Falla cerrada: si la base no registra la aceptación, no entra («No pudimos registrar su aceptación…»). Si la base no
     responde al preguntar, entra solo si este navegador ya sabe que el enlace no pide el acuerdo o que ya lo aceptó; si sabe
     que lo pide y no lo aceptó, sale la pantalla (y aceptar necesita la base). Un enlace que nunca vio: la página sigue (sin
     base tampoco carga nada de la cuenta). Si el acuerdo está apagado o la función no existe (404), la página sigue.
   - «Leer el acuerdo completo» lleva a /acuerdo-demo/ en la misma pestaña; al final de esa página, «Aceptar» acepta y vuelve a
     donde iba y «Volver» regresa sin aceptar (la clave queda en la pestaña, como la deja la página).
   En el navegador (localStorage «cw-acuerdo-demo», con try/catch) se guarda solo: huella corta de la clave → versión aceptada
   y fecha. Nunca la clave ni el correo. Lo que escribe la persona es un dato: se envía tal cual y la base lo valida. */
(() => {
  "use strict";
  const yo = document.currentScript, pagina = (yo && yo.dataset.pagina) || "";
  const SB = "https://jlyrymgbykhpktabvlkl.supabase.co";
  const KEY = "sb_publishable_ap5wyI1Q4-_IO8fXJ3xBJA_RzGp89dV";   // clave pública: la base valida el enlace en cada llamada
  const BASE = yo && yo.src ? yo.src : location.href;
  const LS = "cw-acuerdo-demo", PEND = "cw-acuerdo-pendiente", DIAS = 90, ESPERA_MS = 6000;
  const CLAVE_PAGINA = { escucha: "cw-panel-token", cuenta: "cw-cuenta-token", panel: "cw-cuenta-token" };

  const ss = {
    get: (k) => { try { return sessionStorage.getItem(k); } catch (e) { return null; } },
    set: (k, v) => { try { sessionStorage.setItem(k, v); } catch (e) { /* sin almacenamiento */ } },
    del: (k) => { try { sessionStorage.removeItem(k); } catch (e) { /* sin almacenamiento */ } },
  };
  const leerRegistros = () => { try { const j = JSON.parse(localStorage.getItem(LS) || "{}"); return j && typeof j === "object" ? j : {}; } catch (e) { return {}; } };
  const guardarRegistro = (h, r) => { try { const t = leerRegistros(); if (r) t[h] = r; else delete t[h]; localStorage.setItem(LS, JSON.stringify(t)); } catch (e) { /* vale para esta visita */ } };
  const vigente = (r, v) => !!(r && r.aceptado && (v == null || r.v === v) && Date.now() - Number(r.en || 0) < DIAS * 86400000);

  function idiomaDe() {
    if (yo && yo.dataset.idioma) return yo.dataset.idioma === "en" ? "en" : "es";
    try { const q = new URLSearchParams(location.search).get("lang"); if (q === "en" || q === "es") return q; const s = localStorage.getItem("cw-lang"); if (s === "en" || s === "es") return s; } catch (e) { /* el navegador decide */ }
    const nav = (navigator.languages && navigator.languages[0]) || navigator.language || "";
    return /^es\b/i.test(nav) ? "es" : "en";
  }
  const idi = idiomaDe();
  // (10-dic, 00:42–00:43, pedido de Matías) Tono cálido y siempre de tú en español, para todas las cuentas.
  const TX = {
    es: { titulo: "Al aceptar, prometes mantener esta demo en secreto. Confiamos en ti.", correo: "Correo de tu empresa", ph: "nombre@tuempresa.com",
      boton: "Aceptar e ingresar", leer: "Leer el acuerdo completo", espera: "Registrando…", formato: "Escribe un correo válido.", dominio: "Usa el correo de tu empresa.",
      limite: "Demasiados intentos con este enlace. Espera unos minutos.", version: "El acuerdo cambió. Revísalo y acéptalo de nuevo.",
      fallo: "No pudimos registrar tu aceptación, intenta de nuevo.", pestana: "Demo de Digital Whisper" },
    en: { titulo: "By accepting, you promise to keep this demo secret. We trust you.", correo: "Your company email", ph: "name@yourcompany.com",
      boton: "Accept and enter", leer: "Read the full agreement", espera: "Saving…", formato: "Enter a valid email.", dominio: "Use your company email.",
      limite: "Too many attempts with this link. Please wait a few minutes.", version: "The agreement changed. Please review it and accept it again.",
      fallo: "We couldn’t record your acceptance. Please try again.", pestana: "Digital Whisper demo" },
  }[idi];
  const FORMATO = /^[^\s@]{1,64}@[^\s@]+\.[^\s@]{2,}$/;

  const fetchOriginal = window.fetch.bind(window);   // la de mantenimiento.js, si está: si el enlace está en mantenimiento, nada sale
  async function rpc(nombre, cuerpo, ms) {
    let reloj;
    const corte = new Promise((_, no) => { reloj = setTimeout(() => no(new Error("tiempo")), ms); });
    try {
      const r = await Promise.race([fetchOriginal(`${SB}/rest/v1/rpc/${nombre}`, { method: "POST", credentials: "omit", cache: "no-store",
        headers: { "content-type": "application/json", apikey: KEY }, body: JSON.stringify(cuerpo) }), corte]);
      if (!r.ok) { const e = new Error("http " + r.status); e.status = r.status; throw e; }
      return await r.json();
    } finally { clearTimeout(reloj); }
  }
  async function huella(texto) {
    if (!(window.crypto && crypto.subtle && window.TextEncoder)) return "sin-huella";
    const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(texto));
    return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("").slice(0, 32);
  }
  async function aceptar(clave, version, correo) {
    const c = String(correo || "").trim();
    if (!FORMATO.test(c) || c.length > 254) return { ok: false, msj: TX.formato };
    let r;
    try { r = await rpc("demo_acuerdo_aceptar", { p_token: clave, p_version: version, p_correo: c, p_agente: String(navigator.userAgent || "").slice(0, 300) }, 10000); }
    catch (e) { return { ok: false, msj: TX.fallo }; }
    if (r && r.ok === true) { guardarRegistro(await huella(clave), { requiere: true, aceptado: true, v: Number(r.version) || version, en: Date.now() }); return { ok: true }; }
    const err = r && r.error;
    if (err === "dominio") return { ok: false, msj: TX.dominio };
    if (err === "correo") return { ok: false, msj: TX.formato };
    if (err === "limite") return { ok: false, msj: TX.limite };
    if (err === "version") return { ok: false, msj: TX.version, version: Number(r.version) || null };
    if (err === "enlace") return { ok: false, libre: true };   // el enlace ya no pide el acuerdo (o no vale): que la página decida
    return { ok: false, msj: TX.fallo };
  }
  const urlTerminos = () => new URL(idi === "en" ? "../acuerdo-demo/en/" : "../acuerdo-demo/", BASE).href;
  // A dónde vuelve después de los términos: la misma página, sin la clave en la dirección (queda en la pestaña).
  function volverA() {
    const h = (location.hash || "").replace(/^#/, "").split("&").filter((p) => p && !/^t=/i.test(p)).join("&");
    return location.pathname + location.search + (h ? "#" + h : "");
  }

  // ---------- Página del acuerdo ----------
  if (pagina === "acuerdo") {
    const $ = (id) => document.getElementById(id);
    const art = $("acuerdo"), version = Number(art && art.dataset.version) || 1;
    rpc("demo_acuerdo_texto", { p_version: version }, 6000).then((r) => {
      if (r && r.revision_legal === true) { const b = $("tdBorrador"); if (b) b.hidden = true; document.body.classList.add("td-ok"); }
    }).catch(() => { /* queda el aviso de borrador */ });
    let p = null;
    try { p = JSON.parse(ss.get(PEND) || "null"); } catch (e) { p = null; }
    const valido = p && typeof p.clave === "string" && /^[a-f0-9]{16,64}$/i.test(p.clave) && typeof p.volver === "string" && /^\/(?!\/)/.test(p.volver) && Date.now() - Number(p.t || 0) < 2 * 3600000;
    if (!valido) return;
    const caja = $("tdAceptar"), campo = $("tdCorreo"), error = $("tdError"), si = $("tdSi"), no = $("tdVolver");
    if (!caja) return;
    caja.hidden = false;
    if (p.correo && campo) campo.value = String(p.correo).slice(0, 254);
    const avisar = (m) => { error.textContent = m || ""; error.hidden = !m; };
    si.addEventListener("click", async () => {
      avisar(""); si.disabled = true; const antes = si.textContent; si.textContent = TX.espera;
      const r = await aceptar(p.clave, version, campo.value);
      if (r.ok || r.libre) { ss.del(PEND); location.replace(p.volver); return; }
      si.disabled = false; si.textContent = antes; avisar(r.msj); if (r.msj === TX.formato || r.msj === TX.dominio) campo.focus();
    });
    campo.addEventListener("keydown", (e) => { if (e.key === "Enter") si.click(); });
    no.addEventListener("click", () => { ss.del(PEND); location.href = p.volver; });
    return;
  }

  // ---------- Páginas de la cuenta ----------
  const hash = location.hash || "";
  let clave = null;
  if (pagina === "cuenta") clave = (hash.match(/[#&]t=([a-f0-9]{16,64})/i) || [])[1] || ss.get("cw-cuenta-token");
  else if (pagina === "panel") clave = ss.get("cw-cuenta-token");
  else if (pagina === "escucha") clave = (hash.match(/t=([a-f0-9]+)/i) || [])[1] || ss.get("cw-panel-token");
  if (!clave || !/^[a-f0-9]{16,64}$/i.test(clave)) return;

  const CSS = `html.cw-acuerdo-espera:not(.cw-mant) body{visibility:hidden}
html.cw-acuerdo,html.cw-acuerdo body{margin:0;min-height:100%;background:#F6F4F0!important;overflow:auto!important}
html.cw-acuerdo body>:not(#cwAcuerdo){display:none!important}
#cwAcuerdo{position:fixed;inset:0;z-index:2147483646;overflow:auto;display:flex;flex-direction:column;background:#F6F4F0;color:#1A1917;font-family:"Hanken Grotesk",system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;-webkit-font-smoothing:antialiased;line-height:1.5}
#cwAcuerdo *{box-sizing:border-box;font-family:inherit!important;text-transform:none!important;font-style:normal!important;text-shadow:none!important;letter-spacing:normal}
#cwAcuerdo .ac-marca{display:flex;align-items:center;gap:10px;padding:24px 28px;font-weight:700;font-size:15px}
#cwAcuerdo .ac-marca img{width:30px;height:30px;border-radius:8px}
#cwAcuerdo .ac-centro{flex:1;display:flex;align-items:center;justify-content:center;padding:12px 20px 10vh}
#cwAcuerdo form{width:100%;max-width:460px;margin:0}
#cwAcuerdo h1{margin:0 0 28px;font-size:clamp(28px,3.6vw,40px);line-height:1.18;font-weight:700;color:#1A1917!important;text-wrap:balance;letter-spacing:-.01em}
#cwAcuerdo .ac-raya{width:40px;height:4px;border-radius:2px;background:#F5A300;margin:0 0 22px}
#cwAcuerdo label{display:block;margin:0 0 12px}
#cwAcuerdo label span{display:block;font-weight:600;font-size:15px;margin-bottom:6px;color:#1A1917}
#cwAcuerdo input{width:100%;font-size:16px;padding:13px 14px;border:1px solid #CFC8BC;border-radius:10px;background:#fff;color:#1A1917;margin:0}
#cwAcuerdo input:focus{outline:2px solid #1A1917;outline-offset:1px}
#cwAcuerdo .ac-error{margin:0 0 12px;color:#B3261E;font-weight:600;font-size:15px}
#cwAcuerdo .ac-error[hidden]{display:none}
#cwAcuerdo .ac-leer{margin:14px 0 0;text-align:center;font-size:14px}
#cwAcuerdo .ac-leer a{color:#5C5852;text-decoration:underline;text-underline-offset:2px}
#cwAcuerdo button{width:100%;min-height:50px;border:0;border-radius:999px;background:#1A1917;color:#fff;font-size:16px;font-weight:700;cursor:pointer}
#cwAcuerdo button[disabled]{opacity:.6;cursor:wait}
@media (max-width:480px){#cwAcuerdo .ac-marca{padding:18px 16px}#cwAcuerdo .ac-centro{padding:8px 16px 8vh;align-items:flex-start}}`;
  const estilo = document.createElement("style");
  estilo.id = "cwAcuerdoEstilo"; estilo.textContent = CSS;
  (document.head || document.documentElement).appendChild(estilo);
  const raiz = document.documentElement;
  raiz.classList.add("cw-acuerdo-espera");

  // Toda llamada de la página espera hasta saber si hay que aceptar (y, si hay, hasta que se acepte).
  let soltar, abiertas = [];
  let espera = new Promise((ok) => { soltar = ok; });
  window.fetch = function (input, init) {
    if (!espera) return fetchOriginal(input, init);
    if (init && init.signal) abiertas.push(init.signal);
    return espera.then(() => fetchOriginal(input, init));
  };
  function liberar() {
    raiz.classList.remove("cw-acuerdo-espera", "cw-acuerdo");
    const d = document.getElementById("cwAcuerdo"); if (d) d.remove();
    if (document.title === TX.pestana && tituloAntes) document.title = tituloAntes;
    const p = espera; espera = null; soltar();
    // Una llamada que la página ya canceló mientras esperaba no se puede repetir: se recarga limpia (ya aceptado, entra directo).
    if (p && abiertas.some((s) => s.aborted)) location.reload();
    abiertas = [];
  }
  let tituloAntes = "";

  function pintar(version, hc) {
    if (!document.body) { document.addEventListener("DOMContentLoaded", () => pintar(version, hc), { once: true }); return; }
    if (document.getElementById("cwAcuerdo")) return;
    const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
    const d = document.createElement("div");
    d.id = "cwAcuerdo"; d.setAttribute("data-nt", ""); d.setAttribute("role", "dialog"); d.setAttribute("aria-modal", "true"); d.setAttribute("aria-labelledby", "cwAcTit"); d.lang = idi;
    d.innerHTML = `<div class="ac-marca"><img src="${esc(new URL("pwa/icono-192.png", BASE).href)}" alt="" width="30" height="30">Digital Whisper</div>
<div class="ac-centro"><form novalidate><div class="ac-raya" aria-hidden="true"></div><h1 id="cwAcTit">${esc(TX.titulo)}</h1>
<label><span>${esc(TX.correo)}</span><input id="cwAcCorreo" type="email" inputmode="email" autocomplete="email" autocapitalize="off" spellcheck="false" maxlength="254" placeholder="${esc(TX.ph)}" required></label>
<p class="ac-error" id="cwAcError" role="alert" hidden></p>
<button type="submit" id="cwAcBoton">${esc(TX.boton)}</button>
<p class="ac-leer"><a id="cwAcTerminos" href="${esc(urlTerminos())}">${esc(TX.leer)}</a></p></form></div>`;
    document.body.appendChild(d);
    raiz.classList.add("cw-acuerdo"); raiz.classList.remove("cw-acuerdo-espera");
    tituloAntes = document.title; document.title = TX.pestana;
    const form = d.querySelector("form"), campo = d.querySelector("#cwAcCorreo"), error = d.querySelector("#cwAcError"), boton = d.querySelector("#cwAcBoton"), enlace = d.querySelector("#cwAcTerminos");
    const avisar = (m) => { error.textContent = m || ""; error.hidden = !m; };
    // La clave queda en la pestaña (como la deja la página) para volver de los términos sin ella en la dirección.
    if (window.top !== window.self) enlace.target = "_blank";
    else enlace.addEventListener("click", () => {
      const k = CLAVE_PAGINA[pagina]; if (k) ss.set(k, clave);
      ss.set(PEND, JSON.stringify({ clave, version, volver: volverA(), correo: campo.value.trim().slice(0, 254), t: Date.now() }));
    });
    form.addEventListener("submit", async (e) => {
      e.preventDefault(); avisar("");
      boton.disabled = true; boton.textContent = TX.espera;
      let r = await aceptar(clave, version, campo.value);
      if (!r.ok && r.version && r.version !== version) { version = r.version; r = await aceptar(clave, version, campo.value); }
      if (r.ok || r.libre) { liberar(); return; }
      boton.disabled = false; boton.textContent = TX.boton; avisar(r.msj);
      if (r.msj === TX.formato || r.msj === TX.dominio) campo.focus();
    });
    setTimeout(() => { try { campo.focus({ preventScroll: true }); } catch (e) { /* sin foco */ } }, 0);
  }

  (async () => {
    const hc = await huella(clave), reg = leerRegistros()[hc];
    let r = null;
    try { r = await rpc("demo_acuerdo_estado", { p_token: clave }, ESPERA_MS); }
    catch (e) { r = e && e.status >= 400 && e.status < 500 ? { requiere: false } : null; }   // 4xx: la función no está → no hay acuerdo
    if (r === null) {   // la base no respondió
      if (reg && reg.requiere && !vigente(reg, null)) pintar(Number(reg.v) || 1, hc); else liberar();
      return;
    }
    if (r && r.requiere === true && Number.isInteger(r.version)) {
      if (vigente(reg, r.version)) liberar(); else { guardarRegistro(hc, { ...(reg || {}), requiere: true }); pintar(r.version, hc); }
      return;
    }
    if (reg && reg.requiere && !reg.aceptado) guardarRegistro(hc, null);
    liberar();
  })();
})();

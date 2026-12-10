/* «Instalar Digital Whisper» (I1 · 10-dic-2026, pedido de Matías: «que exista "instalar Digital Whisper" para la computadora»).
   Un botón visible en Studio (menú lateral, abajo, y «Más secciones» del celular), en Mi cuenta y en el panel de escucha (cabecera).
   - Chrome y Edge: el evento beforeinstallprompt se guarda UNA vez para toda la página; la campana (assets/campana.js) usa este mismo.
   - Safari en Mac (Sonoma o más nuevo): una hoja corta «Archivo → Agregar al Dock». En iPhone/iPad: «Compartir → Añadir a pantalla de inicio».
   - Firefox en la computadora: una línea, se instala desde Chrome, Edge o Safari.
   - No sale si ya está instalada (display-mode standalone o después de appinstalled), dentro de un marco, ni si no hay nada útil que decir.
   Sesión en la app instalada: el enlace personal de la cuenta (#t=…) vive en sessionStorage, que es de cada ventana; la ventana de la app
   empieza sin él. Al instalar (y solo dentro de la app instalada) el enlace se recuerda en este navegador (localStorage «cw-app-cuenta»,
   como ya hace el panel de escucha con «cw-panel-enlace») y se pasa a la ventana de la app al abrirla. «Salir», o un enlace vencido, lo borra.
   Quien entra con su correo no necesita nada: esa sesión ya es del navegador. Va en el <head>, antes del código de cada página. */
(() => {
  "use strict";
  if (window.InstalarDW) return;
  const enMarco = (() => { try { return window.parent !== window; } catch (e) { return true; } })();
  const mm = (q) => { try { return matchMedia(q).matches; } catch (e) { return false; } };
  const enApp = () => mm("(display-mode: standalone)") || mm("(display-mode: window-controls-overlay)") || navigator.standalone === true;
  let ya = enApp();
  const ua = navigator.userAgent || "";
  const NAV = (() => {
    if (/iphone|ipad|ipod/i.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)) return "ios";
    if (/Firefox\//.test(ua) && !/Android|Mobile/i.test(ua)) return "firefox";
    if (/Macintosh/.test(ua) && /Safari\//.test(ua) && !/Chrome|Chromium|CriOS|Edg\/|OPR\//.test(ua)) return Number((ua.match(/Version\/(\d+)/) || [])[1]) >= 17 ? "safari" : "";
    return "";
  })();

  // ---------- Almacenamiento (todo con try: en privado o bloqueado, la página sigue igual) ----------
  const de = (s) => ({ get(k) { try { return s().getItem(k); } catch (e) { return null; } }, set(k, v) { try { v == null ? s().removeItem(k) : s().setItem(k, v); } catch (e) { /* sin almacenamiento */ } } });
  const LS = de(() => localStorage), SS = de(() => sessionStorage);
  const K_APP = "cw-app-cuenta", K_SS = "cw-cuenta-token", K_DESDE = "cw-app-desde", ENLACE = /^[a-f0-9]{16,64}$/i;
  const enEscucha = () => /^\/escucha\//.test(location.pathname);
  // Al instalar desde una pestaña: lo que la app necesita para abrir la misma cuenta.
  const recordar = () => { const t = SS.get(K_SS); if (t && ENLACE.test(t)) LS.set(K_APP, t); LS.set(K_DESDE, enEscucha() ? "escucha" : null); };

  if (ya && !enMarco) {
    const conHash = /[#&]t=/.test(location.hash);
    let visto = false;
    { const g = LS.get(K_APP); if (g && !SS.get(K_SS) && !conHash) SS.set(K_SS, g); }
    if (enEscucha() && !conHash && !SS.get("cw-panel-token")) { const p = LS.get("cw-panel-enlace"); if (p) SS.set("cw-panel-token", p); }
    // Instalada desde el panel de escucha, sin cuenta ni sesión de correo: la app abre en su panel, no en «Ingresa» de Studio.
    if (/^\/panel\/?$/.test(location.pathname) && !conHash && !SS.get(K_SS) && !LS.get("cw-cuenta") && LS.get(K_DESDE) === "escucha" && LS.get("cw-panel-enlace")) location.replace("/escucha/");
    // Dentro de la app: si la persona entra con su enlace, se recuerda; si sale (o el enlace venció y la página lo quitó), se olvida.
    const al = () => { const t = SS.get(K_SS); if (t) { visto = true; if (ENLACE.test(t) && t !== LS.get(K_APP)) LS.set(K_APP, t); } else if (visto && LS.get(K_APP)) { LS.set(K_APP, null); visto = false; } };
    al(); setInterval(al, 1500); addEventListener("pagehide", al);
  }

  // ---------- El evento del navegador: uno solo para toda la página ----------
  let evento = null; const oyentes = new Set();
  const avisar = () => { oyentes.forEach((f) => { try { f(); } catch (e) { /* cada quien lo suyo */ } }); programar(); };
  addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); evento = e; avisar(); });
  addEventListener("appinstalled", () => { evento = null; ya = true; recordar(); avisar(); });
  try { matchMedia("(display-mode: standalone)").addEventListener("change", (e) => { if (e.matches) { ya = true; avisar(); } }); } catch (e) { /* navegador viejo */ }

  async function instalar() {
    const e = evento; if (!e) return null;
    evento = null; recordar();   // el enlace se deja listo antes; si la persona cancela, se borra enseguida
    let r = null; try { await e.prompt(); r = await e.userChoice; } catch (x) { /* el navegador no dejó */ }
    if (r?.outcome === "accepted") ya = true; else if (!ya) { LS.set(K_APP, null); LS.set(K_DESDE, null); }
    avisar(); return r?.outcome || null;
  }

  // ---------- Textos (casi ninguno) ----------
  const en = () => (window.CWIdioma?.idioma || document.documentElement.lang || "es").slice(0, 2) === "en";
  const ud = () => !en() && !!window.Usted?.activo;
  const TX = () => en()
    ? { boton: "Install Digital Whisper", mac: "In the menu bar: File → Add to Dock.", primera: "The first time, sign in with your email.", ios: "Tap Share, then “Add to Home Screen”.", ff: "Firefox can't install apps. Open Digital Whisper in Chrome, Edge or Safari.", listo: "Done", archivo: "File", dock: "Add to Dock…" }
    : { boton: "Instalar Digital Whisper", mac: "En la barra de menú: Archivo → Agregar al Dock.", primera: ud() ? "La primera vez, ingrese con su correo." : "La primera vez, ingresa con tu correo.", ios: ud() ? "Toque Compartir y luego «Añadir a pantalla de inicio»." : "Toca Compartir y luego «Añadir a pantalla de inicio».", ff: ud() ? "Firefox no instala apps. Abra Digital Whisper en Chrome, Edge o Safari." : "Firefox no instala apps. Abre Digital Whisper en Chrome, Edge o Safari.", listo: "Listo", archivo: "Archivo", dock: "Agregar al Dock…" };

  const puede = () => !ya && !enMarco && (!!evento || NAV === "safari" || NAV === "firefox" || NAV === "ios");
  const ICONO = "/assets/pwa/icono-192.png";

  // ---------- La hoja (Safari, iPhone/iPad, Firefox) ----------
  const DIBUJO_MAC = (l) => `<svg class="dwi-dib" viewBox="0 0 280 120" role="img" aria-label="${l.archivo} → ${l.dock}"><rect x="1" y="1" width="278" height="118" rx="12" fill="#F1ECE3" stroke="#D9D0C2"/><rect x="1" y="1" width="278" height="26" rx="12" fill="#E4DCCF"/><rect x="1" y="14" width="278" height="13" fill="#E4DCCF"/><text x="16" y="19" font-size="12" font-weight="700" fill="#0A0908" font-family="system-ui,sans-serif">Safari</text><rect x="62" y="5" width="58" height="18" rx="5" fill="#F5A300"/><text x="70" y="18" font-size="12" font-weight="700" fill="#0A0908" font-family="system-ui,sans-serif">${l.archivo}</text><rect x="62" y="30" width="170" height="78" rx="8" fill="#FFFFFF" stroke="#D9D0C2"/><rect x="70" y="40" width="120" height="7" rx="3" fill="#E4DCCF"/><rect x="70" y="55" width="96" height="7" rx="3" fill="#E4DCCF"/><rect x="66" y="70" width="162" height="24" rx="6" fill="#F5A300"/><text x="76" y="86" font-size="12" font-weight="700" fill="#0A0908" font-family="system-ui,sans-serif">${l.dock}</text></svg>`;
  const DIBUJO_IOS = `<svg class="dwi-dib" viewBox="0 0 280 90" role="img" aria-hidden="true"><rect x="1" y="1" width="278" height="88" rx="12" fill="#F1ECE3" stroke="#D9D0C2"/><g transform="translate(118 18)" fill="none" stroke="#0A0908" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M22 4v30M12 14 22 4l10 10"/><path d="M8 24v26h28V24"/></g></svg>`;
  function hoja() {
    const l = TX(); let d = document.getElementById("dwiHoja");
    if (!d) { d = document.createElement("dialog"); d.id = "dwiHoja"; d.className = "dwi-hoja"; document.body.appendChild(d);
      d.addEventListener("click", (e) => { if (e.target === d || e.target.closest("[data-dwi-cerrar]")) d.close(); }); }
    const cuerpo = NAV === "safari" ? `${DIBUJO_MAC(l)}<p>${l.mac}</p><p class="dwi-sec">${l.primera}</p>` : NAV === "ios" ? `${DIBUJO_IOS}<p>${l.ios}</p>` : `<p>${l.ff}</p>`;
    d.setAttribute("aria-label", l.boton); d.dataset.nav = NAV || "otro";
    d.innerHTML = `<div class="dwi-cab"><img src="${ICONO}" alt="" width="36" height="36"><b>${l.boton}</b></div>${cuerpo}<div class="dwi-pie"><button type="button" class="dwi-ok" data-dwi-cerrar>${l.listo}</button></div>`;
    try { d.showModal(); } catch (e) { d.setAttribute("open", ""); }
  }

  // ---------- El botón, en cada lugar donde va ----------
  // Las páginas se vuelven a pintar solas (Studio arma el menú en cada pantalla): el botón se repone donde falte.
  const LUGARES = [
    { sel: ".lado .abajo", como: "prepend", clase: "" },                          // Studio, computadora: menú lateral, abajo
    { sel: "#navHoja .nav-hoja-pie", como: "append", clase: "dwi-hoja-b" },      // Studio, celular: «Más secciones»
    { sel: "header .cab", antes: "#campanaHost", clase: "dwi-chico" },           // Mi cuenta: cabecera
    { sel: "#vPanel .top .acciones", antes: "#campanaHost", clase: "dwi-chico" }, // Panel de escucha: cabecera
  ];
  const html = (l) => `<img src="${ICONO}" alt="" width="20" height="20"><span>${l.boton}</span>`;
  function asegurar() {
    const ok = puede(), l = TX();
    for (const L of LUGARES) for (const host of document.querySelectorAll(L.sel)) {
      let b = host.querySelector(":scope > .dwi-b");
      if (!ok) { if (b) b.remove(); continue; }
      if (!b) {
        b = document.createElement("button"); b.type = "button"; b.className = `dwi-b ${L.clase}`; b.dataset.dwInstalar = "";
        const ref = L.antes && host.querySelector(`:scope > ${L.antes}`);
        if (ref) host.insertBefore(b, ref); else if (L.como === "prepend") host.prepend(b); else host.appendChild(b);
      }
      if (b.dataset.l !== l.boton) { b.dataset.l = l.boton; b.innerHTML = html(l); b.title = l.boton; b.setAttribute("aria-label", l.boton); }
    }
  }
  let pendiente = false;
  const programar = () => { if (pendiente) return; pendiente = true; requestAnimationFrame(() => { pendiente = false; asegurar(); }); };
  document.addEventListener("click", async (e) => {
    const b = e.target.closest("[data-dw-instalar]"); if (!b) return;
    if (evento) { b.closest("dialog")?.close?.(); await instalar(); }
    else { b.closest("dialog")?.close?.(); hoja(); }
  });

  const CSS = `.dwi-b{display:flex;align-items:center;gap:10px;width:100%;min-height:44px;padding:8px 12px;border-radius:12px;border:1px solid rgba(128,118,100,.35);background:transparent;color:inherit;font:inherit;font-weight:600;font-size:14px;line-height:1.2;text-align:left;cursor:pointer}
.dwi-b:hover{border-color:#F5A300}.dwi-b:focus-visible{outline:2px solid #F5A300;outline-offset:2px}
.dwi-b img{width:20px;height:20px;border-radius:5px;flex:none}
.dwi-b.dwi-hoja-b{flex:1 1 100%;min-height:48px;justify-content:center}
.dwi-b.dwi-chico{width:auto;min-height:36px;padding:6px 12px;border-radius:999px;font-size:13px;white-space:nowrap;flex:none}
@media (max-width:900px){.dwi-b.dwi-chico{padding:6px;min-width:36px;justify-content:center}.dwi-b.dwi-chico span{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}}
.dwi-hoja{border:0;border-radius:18px;padding:20px;max-width:min(360px,calc(100vw - 32px));background:#FAF8F4;color:#0A0908;font:15px/1.45 system-ui,-apple-system,sans-serif;box-shadow:0 24px 60px -20px rgba(0,0,0,.55)}
.dwi-hoja::backdrop{background:rgba(10,9,8,.55)}
.dwi-cab{display:flex;align-items:center;gap:10px;margin-bottom:12px}.dwi-cab img{border-radius:9px}.dwi-cab b{font-size:17px}
.dwi-dib{display:block;width:100%;height:auto;margin:0 0 12px}
.dwi-hoja p{margin:0 0 8px}.dwi-hoja .dwi-sec{color:#5E564A;font-size:14px}
.dwi-pie{display:flex;justify-content:flex-end;margin-top:12px}.dwi-ok{background:#F5A300;color:#0A0908;border:0;border-radius:999px;padding:10px 22px;font:700 15px system-ui,sans-serif;cursor:pointer;min-height:44px}`;
  const montar = () => {
    if (!document.getElementById("dwiCss")) { const s = document.createElement("style"); s.id = "dwiCss"; s.textContent = CSS; document.head.appendChild(s); }
    asegurar();
    new MutationObserver(programar).observe(document.body, { childList: true, subtree: true });
    if (window.CWIdioma?.alCambiar) try { CWIdioma.alCambiar(programar); } catch (e) { /* sin idioma */ }
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", montar); else montar();

  window.InstalarDW = { evento: () => evento, instalar, alCambiar: (f) => oyentes.add(f), instalada: () => ya, navegador: NAV, hoja };
})();

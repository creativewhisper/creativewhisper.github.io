/* La campana de Digital Whisper (Fase 5, 4-dic-2026): la misma en Studio, en Mi cuenta y en el panel de escucha.
   Avisa de lo que necesita a la persona (posts por aprobar, lo que no pasó el control, cambios hechos, quejas, créditos, canales, publicaciones,
   pagos y comentarios del equipo). Cada aviso abre el lugar exacto. Lleva también «instalar la app» y «recibir los avisos en el celular».
   Todo lo que llega del servidor se escribe escapado. Nada se guarda en el navegador. */
const Campana = (() => {
  "use strict";
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const TX = {
    es: { avisos: "Avisos", abrir: "Abrir los avisos", sin: "sin leer", marcar: "Marcar todo como leído", vacioT: "Todo al día", vacioX: "Cuando pase algo que necesite tu atención, te avisamos aquí.", cargando: "Buscando avisos…", error: "No pudimos traer tus avisos. Se intentará otra vez.",
      nuevo: "Nuevo", ahora: "ahora", min: (n) => `hace ${n} min`, h: (n) => `hace ${n} h`, ayer: "ayer", d: (n) => `hace ${n} días`,
      cel: "Recibe los avisos en tu celular", instalar: "Instalar la app", instalarX: "Se abre desde tu pantalla de inicio, como cualquier app.", ios: "En iPhone: toca Compartir y luego «Añadir a pantalla de inicio». Después activa los avisos desde la app.",
      activar: "Activar los avisos", activarX: "Te llegan aunque tengas la app cerrada.", activos: "Avisos activados en este dispositivo.", quitar: "Desactivar", bloq: "Bloqueaste los avisos en este navegador. Puedes volver a permitirlos desde el candado de la barra de direcciones.",
      nosoporta: "Este navegador no permite avisos fuera de la página.", listo: "Listo: te avisaremos aquí.", quitado: "Avisos desactivados en este dispositivo.", falla: "No pudimos activar los avisos. Inténtalo otra vez.", cerrar: "Cerrar" },
    en: { avisos: "Notifications", abrir: "Open notifications", sin: "unread", marcar: "Mark all as read", vacioT: "All caught up", vacioX: "When something needs your attention, we'll let you know here.", cargando: "Looking for notifications…", error: "We couldn't load your notifications. We'll try again.",
      nuevo: "New", ahora: "now", min: (n) => `${n} min ago`, h: (n) => `${n} h ago`, ayer: "yesterday", d: (n) => `${n} days ago`,
      cel: "Get notifications on your phone", instalar: "Install the app", instalarX: "It opens from your home screen, like any app.", ios: "On iPhone: tap Share, then “Add to Home Screen”. Then turn on notifications from the app.",
      activar: "Turn on notifications", activarX: "They reach you even with the app closed.", activos: "Notifications are on for this device.", quitar: "Turn off", bloq: "You blocked notifications in this browser. You can allow them again from the lock icon in the address bar.",
      nosoporta: "This browser can't show notifications outside the page.", listo: "Done: we'll notify you here.", quitado: "Notifications turned off for this device.", falla: "We couldn't turn on notifications. Please try again.", cerrar: "Close" },
  };
  const D = { campana: "M6 8a6 6 0 0 1 12 0c0 7 3 8 3 8H3s3-1 3-8M10.3 21a1.94 1.94 0 0 0 3.4 0", check: "M20 6 9 17l-5-5", alerta: "M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0zM12 9v4M12 17h.01",
    msg: "M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z", usuario: "M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM4 21a8 8 0 0 1 16 0", tarjeta: "M4 5h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zM2 10h20",
    enchufe: "M9 2v6M15 2v6M6 8h12v4a6 6 0 0 1-12 0zM12 18v4", imagen: "M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM9 7.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zM21 15l-5-5L5 21",
    enviar: "m22 2-7 20-4-9-9-4zM22 2 11 13", lapiz: "M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z", movil: "M9 2h6a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zM11 18h2",
    megafono: "M3 10v4h4l6 4V6L7 10zM16 9a4 4 0 0 1 0 6M19 6a8 8 0 0 1 0 12", play: "M7 4.5v15l12-7.5z", estrella: "M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z" };
  const ico = (k, c = "") => `<svg class="cp-i ${c}" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="${D[k] || D.campana}"/></svg>`;
  const ICONO = { por_aprobar: "check", control: "imagen", cambio_hecho: "lapiz", caso: "msg", creditos: "tarjeta", canal: "enchufe", publicada: "enviar", publicacion_fallida: "alerta", pago: "tarjeta", comentario: "msg", propuesta: "usuario", decision: "check", ads: "megafono", reel: "play", novedad: "estrella" };
  const cuando = (iso, L) => { const m = Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 60000)); return m < 1 ? L.ahora : m < 60 ? L.min(m) : m < 1440 ? L.h(Math.round(m / 60)) : m < 2880 ? L.ayer : L.d(Math.round(m / 1440)); };

  // «Instalar la app»: el navegador avisa una sola vez; se guarda para cuando se abra la campana.
  // (10-dic · I1) Si la página trae assets/instalar.js («Instalar Digital Whisper»), se usa ESE evento: uno solo para toda la página.
  let instalar = null; const oyentes = new Set(), ID = window.InstalarDW;
  if (ID) { instalar = ID.evento(); ID.alCambiar(() => { instalar = ID.evento(); oyentes.forEach((f) => f()); }); }
  else {
    window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); instalar = e; oyentes.forEach((f) => f()); });
    window.addEventListener("appinstalled", () => { instalar = null; oyentes.forEach((f) => f()); });
  }
  const esIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const instalada = () => { try { return matchMedia("(display-mode: standalone)").matches || navigator.standalone === true; } catch (e) { return false; } };
  const b64aU8 = (s) => { const t = s.replace(/-/g, "+").replace(/_/g, "/"); return Uint8Array.from(atob(t + "=".repeat((4 - (t.length % 4)) % 4)), (c) => c.charCodeAt(0)); };

  // El service worker (uno solo, en la raíz; cada pantalla lo registra solo para su carpeta). Si algo falla, la campana sigue igual.
  async function registrarSW(base = "../") {
    if (!("serviceWorker" in navigator) || !/^https?:$/.test(location.protocol)) return null;
    try { return await navigator.serviceWorker.register(`${base}sw-dw.js`, { scope: new URL("./", location.href).pathname }); } catch (e) { return null; }
  }

  /* montar(host, { llamar, abrir, idioma, base, sw, idea })
       idea(saludo)   (N1) abre el chat del asistente para dejar una idea: con una novedad en la lista, la campana lleva ese pie
       llamar(cuerpo) → Promise del servidor (panel-cliente con el enlace de la persona)
       abrir(aviso)   → lleva al lugar exacto (aviso.destino y aviso.url)
       idioma()       → "es" | "en" */
  function montar(host, o) {
    if (!host || host.dataset.campana) return null;
    host.dataset.campana = "1"; host.classList.add("cp");
    // (9-dic · N17) De usted si la cuenta lo pide (assets/usted.js activo): solo estos textos fijos; los avisos llegan del servidor ya de usted.
    let ud = null;
    const deUd = () => { if (ud) return ud; ud = {}; for (const [k, v] of Object.entries(TX.es)) ud[k] = typeof v === "string" ? Usted.de(v.replace("En iPhone: toca Compartir", "En iPhone: toque Compartir").replace("Después activa los avisos", "Después active los avisos").replace("Recibe los avisos", "Reciba los avisos").replace("Bloqueaste los avisos", "Bloqueó los avisos")) : v; return ud; };
    const L = () => (typeof o.idioma === "function" && o.idioma() === "en" ? TX.en : window.Usted?.activo ? deUd() : TX.es);
    const S = { avisos: null, no: 0, abierto: false, push: null, cargando: false, error: false, sw: null, nota: "" };
    host.innerHTML = `<button type="button" class="cp-b" aria-haspopup="dialog" aria-expanded="false"></button><div class="cp-p" role="dialog" hidden></div>`;
    const b = host.querySelector(".cp-b"), p = host.querySelector(".cp-p");
    const llamar = async (c) => o.llamar({ ...c, idioma: typeof o.idioma === "function" ? o.idioma() : "es" });

    const pintarB = () => {
      const l = L(); b.setAttribute("aria-label", `${l.abrir}${S.no ? ` · ${S.no} ${l.sin}` : ""}`); b.title = l.avisos;
      b.innerHTML = `${ico("campana", "cp-bi")}${S.no ? `<span class="cp-n" aria-hidden="true">${S.no > 9 ? "9+" : S.no}</span>` : ""}`;
      b.classList.toggle("hay", S.no > 0);
      try { if (S.no > 0) navigator.setAppBadge?.(S.no); else navigator.clearAppBadge?.(); } catch (e) { /* sin insignia */ }
    };
    const celular = () => {
      const l = L(), pu = S.push || {}, soporta = "serviceWorker" in navigator && "PushManager" in window && "Notification" in window, ios = esIOS(), inst = instalada(), partes = [];
      if (!inst && instalar) partes.push(`<div class="cp-f"><div><b>${l.instalar}</b><span>${l.instalarX}</span></div><button type="button" class="cp-btn pri" data-cp="instalar">${l.instalar}</button></div>`);
      else if (!inst && ios) partes.push(`<div class="cp-f"><div><span>${l.ios}</span></div></div>`);
      if (pu.disponible) {
        if (!soporta || (ios && !inst)) { if (!(ios && !inst)) partes.push(`<div class="cp-f"><div><span>${l.nosoporta}</span></div></div>`); }
        else if (soporta && Notification.permission === "denied") partes.push(`<div class="cp-f"><div><span>${l.bloq}</span></div></div>`);
        else if (pu.activo && Notification.permission === "granted") partes.push(`<div class="cp-f"><div><span>${ico("check", "cp-ok")} ${l.activos}</span></div><button type="button" class="cp-btn" data-cp="quitar">${l.quitar}</button></div>`);
        else partes.push(`<div class="cp-f"><div><b>${l.activar}</b><span>${l.activarX}</span></div><button type="button" class="cp-btn pri" data-cp="activar">${l.activar}</button></div>`);
      }
      return partes.length ? `<div class="cp-cel"><div class="cp-ct">${ico("movil")} ${l.cel}</div>${partes.join("")}${S.nota ? `<div class="cp-nota" role="status">${esc(S.nota)}</div>` : ""}</div>` : "";
    };
    const pintarP = () => {
      const l = L(), as = S.avisos || [];
      const cab = `<div class="cp-h"><b>${l.avisos}</b>${S.no ? `<button type="button" class="cp-lnk" data-cp="todo">${l.marcar}</button>` : ""}<button type="button" class="cp-x" data-cp="cerrar" aria-label="${l.cerrar}">✕</button></div>`;
      const cuerpo = S.avisos === null ? `<div class="cp-vacio">${S.error ? l.error : l.cargando}</div>`
        : !as.length ? `<div class="cp-vacio"><span class="cp-vi">${ico("check")}</span><b>${l.vacioT}</b><span>${l.vacioX}</span></div>`
        : `<ul class="cp-l">${as.map((a) => `<li><button type="button" class="cp-a ${a.leido ? "" : "nuevo"} n-${esc(a.nivel)}" data-id="${Number(a.id)}"><span class="cp-ai">${ico(ICONO[a.tipo])}</span><span class="cp-at"><b>${esc(a.titulo)}</b>${a.texto ? `<span class="cp-ax">${esc(a.texto)}</span>` : ""}<small>${esc(cuando(a.actualizado, l))}${a.leido ? "" : ` · <em>${l.nuevo}</em>`}</small></span></button></li>`).join("")}</ul>`;
      // (N1 · 9-dic) Con una novedad en la lista, abajo va el pie de las novedades: «¿Tienes una idea…?» con el ícono del asistente.
      const idea = typeof o.idea === "function" && window.Novedades && as.some((a) => a.tipo === "novedad") ? Novedades.pie(typeof o.idioma === "function" && o.idioma() === "en" ? "en" : window.Usted?.activo ? "ud" : "tu", "nv-pie cp-pie") : "";
      p.setAttribute("aria-label", l.avisos); p.innerHTML = cab + cuerpo + idea + celular();
    };
    const traer = async (abierta = false) => {
      if (S.cargando) return; S.cargando = true;
      // (N1) abierta: al abrir la campana, las novedades a la vista cuentan como vistas.
      try { const r = await llamar({ accion: "avisos", ...(abierta === true ? { abierta: true } : {}) }); S.avisos = r.avisos || []; S.no = Number(r.no_leidos) || 0; S.push = r.push || null; S.yo = r.yo || null; S.error = false; if (typeof o.alCargar === "function") o.alCargar(r); }
      catch (e) { S.error = true; } finally { S.cargando = false; pintarB(); if (S.abierto) pintarP(); }
    };
    const abrirP = () => { S.abierto = true; S.nota = ""; p.hidden = false; b.setAttribute("aria-expanded", "true"); pintarP(); traer(true); };
    const cerrarP = (foco = true) => { if (!S.abierto) return; S.abierto = false; p.hidden = true; b.setAttribute("aria-expanded", "false"); if (foco) b.focus(); };
    b.addEventListener("click", () => (S.abierto ? cerrarP(false) : abrirP()));
    document.addEventListener("click", (e) => { if (S.abierto && !host.contains(e.target)) cerrarP(false); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && S.abierto) cerrarP(); });
    const aplicar = (r) => { if (r?.avisos) { S.avisos = r.avisos; S.no = Number(r.no_leidos) || 0; S.push = r.push || S.push; pintarB(); if (S.abierto) pintarP(); } };

    p.addEventListener("click", async (e) => {
      const a = e.target.closest(".cp-a"), c = e.target.closest("[data-cp]");
      if (a) {
        const av = (S.avisos || []).find((x) => x.id === Number(a.dataset.id)); if (!av) return;
        cerrarP(false);
        if (!av.leido) { av.leido = true; S.no = Math.max(0, S.no - 1); pintarB(); llamar({ accion: "avisos_leer", ids: [av.id] }).then(aplicar).catch(() => {}); }
        try { o.abrir?.(av); } catch (x) { /* la pantalla decide qué hacer si no puede abrirlo */ }
        return;
      }
      const nvI = e.target.closest('[data-nv="idea"]');
      if (nvI) { cerrarP(false); try { o.idea(Novedades.textos(typeof o.idioma === "function" && o.idioma() === "en" ? "en" : window.Usted?.activo ? "ud" : "tu").saludoIdea); } catch (x) { /* sin asistente */ } return; }
      if (!c) return; const k = c.dataset.cp, l = L();
      if (k === "cerrar") cerrarP();
      else if (k === "todo") { (S.avisos || []).forEach((x) => (x.leido = true)); S.no = 0; pintarB(); pintarP(); llamar({ accion: "avisos_leer", todos: true }).then(aplicar).catch(() => {}); }
      else if (k === "instalar" && instalar) { if (ID) await ID.instalar(); else { instalar.prompt(); await instalar.userChoice?.catch(() => {}); } instalar = null; pintarP(); }
      else if (k === "activar") {
        c.disabled = true;
        try {
          if ((await Notification.requestPermission()) !== "granted") { S.nota = ""; return; }
          await (S.sw || registrarSW(o.base));
          const r0 = await navigator.serviceWorker.ready;
          let sub = await r0.pushManager.getSubscription();
          if (sub && sub.options?.applicationServerKey) { const k0 = new Uint8Array(sub.options.applicationServerKey), n0 = b64aU8(S.push.publica); if (k0.length !== n0.length || k0.some((x, i) => x !== n0[i])) { await sub.unsubscribe(); sub = null; } }
          if (!sub) sub = await r0.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64aU8(S.push.publica) });
          aplicar(await llamar({ accion: "avisos_push", suscripcion: sub.toJSON(), agente: navigator.userAgent.slice(0, 120) })); S.nota = l.listo;
        } catch (x) { S.nota = l.falla; }
        finally { pintarP(); }
      } else if (k === "quitar") {
        try { const reg = await navigator.serviceWorker.ready, sub = await reg.pushManager.getSubscription(); const ep = sub?.endpoint; await sub?.unsubscribe(); const r = await llamar({ accion: "avisos_push_quitar", endpoint: ep }); S.push = { ...(S.push || {}), ...(r.push || {}), activo: false }; S.nota = l.quitado; } catch (x) { S.nota = l.falla; }
        pintarP();
      }
    });
    oyentes.add(() => { if (S.abierto) pintarP(); });
    // Se mantiene al día: al abrir la página, cada minuto mientras se ve, al volver a ella y cuando el celular recibe un aviso.
    let t = null; const ciclo = () => { clearTimeout(t); t = setTimeout(() => { if (!document.hidden) traer(); ciclo(); }, 60_000 + Math.floor(Math.random() * 8000)); };
    document.addEventListener("visibilitychange", () => { if (!document.hidden) traer(); });
    window.addEventListener("focus", () => traer());
    if ("serviceWorker" in navigator) navigator.serviceWorker.addEventListener("message", (e) => { if (e.data?.cw === "avisos") traer(); });
    if (o.sw !== false) S.sw = registrarSW(o.base);
    pintarB(); traer(); ciclo();
    return { refrescar: traer, cerrar: () => cerrarP(false), repintar: () => { pintarB(); if (S.abierto) pintarP(); }, estado: () => S };
  }
  return { montar, registrarSW, esc, ico };
})();
window.Campana = Campana;

/* Panel de escucha · avance en vivo de las tareas (N6 · 8-dic-2026, demo de Álvarez Barba; sirve para toda cuenta).
   Cuando la gerencia aprueba un caso (o un traspaso «Para atender»), app-cliente crea la tarea y el asistente llama al área.
   Este archivo muestra en el panel, sin recargar, cómo avanza: a quién llamó, quién aceptó y en cuánto llega, «Listo»,
   «No puedo»; avisa con un mensaje en pantalla y, en una cuenta demo, dice quiénes tienen abierta la demo en vivo (QR).
   Va aparte de escucha.js para no tocarlo: usa sus funciones globales (app, S, AREA, casoAbierto, hace, toastTxt, esc). */
"use strict";
(function () {
  const V = { porCaso: new Map(), vistos: new Map(), primera: true, enVivo: [], abierto: false, timer: null, pidiendo: false };
  const EST = { llamando: "Llamando…", aceptada: "En camino", hecha: "Resuelto", rechazada: "No puede", sin_respuesta: "Sin respuesta", cancelada: "Cancelada" };
  const AVISA = new Set(["llamada", "aceptada", "hecha", "rechazada", "sin_respuesta", "mensaje", "sigo", "problema", "pasada", "seguimiento"]);
  const listo = () => typeof S !== "undefined" && S.cargado && typeof app === "function";
  const visible = () => (typeof aLaVista === "function" ? aLaVista() : !document.hidden);
  const demo = () => !!(typeof S !== "undefined" && S.cuenta?.modo_demo);

  const css = document.createElement("style");
  css.textContent = `
  .vivo-av .vivo-cab{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:4px}
  .vivo-av .vivo-cab b{font-size:14px;color:var(--g800)}
  .vivo-av .vivo-cab b::before{content:"";display:inline-block;width:8px;height:8px;border-radius:50%;background:#1F9D57;margin-right:7px;vertical-align:1px;animation:vivoLat 1.6s infinite}
  .vivo-av .vivo-est{font-size:12px;font-weight:800;border-radius:99px;padding:3px 10px;background:var(--menta);color:var(--g800);white-space:nowrap}
  .vivo-av .vivo-est.aceptada,.vivo-av .vivo-est.hecha{background:#DDF3E6;color:#13633A}
  .vivo-av .vivo-est.llamando,.vivo-av .vivo-est.sin_respuesta{background:#FDF0D5;color:#8A5A00}
  .vivo-av .vivo-est.rechazada,.vivo-av .vivo-est.cancelada{background:#FBE3DF;color:#9B2C1F}
  .vivo-av .paso span{font-weight:600}
  .vivo-av .paso.ult span{font-weight:800;color:var(--g800)}
  @keyframes vivoLat{50%{opacity:.25}}
  #vivoChip{position:fixed;left:18px;bottom:18px;z-index:64;font:inherit}
  #vivoChip>button{display:flex;align-items:center;gap:9px;background:var(--g900);color:#fff;border:0;border-radius:999px;padding:10px 16px;font-weight:800;font-size:13.5px;box-shadow:0 16px 40px -12px rgba(2,31,24,.6);cursor:pointer;min-height:44px}
  #vivoChip>button i{width:9px;height:9px;border-radius:50%;background:#3DDC84;animation:vivoLat 1.6s infinite}
  #vivoChip .vivo-lista{margin-bottom:8px;background:var(--blanco);color:var(--g800);border:1px solid var(--linea);border-radius:16px;padding:12px 14px;box-shadow:0 18px 50px -12px rgba(3,43,33,.35);width:min(320px,calc(100vw - 36px));max-height:min(360px,60vh);overflow:auto;font-size:13.5px}
  #vivoChip .vivo-lista h4{margin:0 0 6px;font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:var(--suave)}
  #vivoChip .vivo-lista div{padding:4px 0;border-top:1px solid var(--linea)}#vivoChip .vivo-lista div:first-of-type{border-top:0}
  #vivoChip .vivo-lista small{display:block;color:var(--suave);font-weight:600}
  @media (max-width:700px){#vivoChip{left:12px;bottom:84px}}`;
  document.head.appendChild(css);

  const areaN = (a) => (typeof AREA !== "undefined" && AREA[a]?.n) || a || "";
  const e = (s) => (typeof esc === "function" ? esc(s) : String(s ?? ""));

  function cajaHtml(t) {
    const pasos = (t.pasos || []).slice(-7);
    const est = `${EST[t.estado] || t.estado}${t.estado === "aceptada" && t.eta_min ? ` · ${t.eta_min} min` : ""}`;
    return `<div class="vivo-cab"><b>Avance en vivo</b><span class="vivo-est ${e(t.estado)}">${e(est)}</span></div>` +
      pasos.map((p, i) => `<div class="paso ok${i === pasos.length - 1 ? " ult" : ""}"><i></i><span>${e(p.txt)}</span><small>${p.en ? e(hace(Date.parse(p.en))) : ""}</small></div>`).join("");
  }
  // Pone (o actualiza) la caja debajo de la línea Recibido → En atención → Resuelto del caso abierto.
  function inyectar() {
    const lat = document.getElementById("lateral");
    const id = typeof casoAbierto !== "undefined" ? casoAbierto : null;
    if (!lat || !id) return;
    const t = V.porCaso.get(Number(id));
    let caja = document.getElementById("vivoAv");
    if (!t) { caja?.remove(); return; }
    const linea = lat.querySelector(".linea-t:not(.vivo-av)");
    if (!linea) return;
    if (!caja) { caja = document.createElement("div"); caja.id = "vivoAv"; caja.className = "linea-t vivo-av"; caja.setAttribute("aria-live", "polite"); linea.after(caja); }
    const h = cajaHtml(t);
    if (caja.dataset.h !== h) { caja.innerHTML = h; caja.dataset.h = h; }
  }
  // escucha.js vuelve a pintar el detalle cada 5 s: se repone la caja enseguida.
  new MutationObserver(inyectar).observe(document.getElementById("lateral") || document.body, { childList: true });

  function chip() {
    let c = document.getElementById("vivoChip");
    const n = V.enVivo.length;
    if (!demo() || !n) { c?.remove(); return; }
    if (!c) { c = document.createElement("div"); c.id = "vivoChip"; document.body.appendChild(c); c.addEventListener("click", (ev) => { if (ev.target.closest("button")) { V.abierto = !V.abierto; chip(); } }); }
    const porArea = new Map();
    for (const d of V.enVivo) { const k = areaN(d.area); if (!porArea.has(k)) porArea.set(k, []); porArea.get(k).push(d.nombre); }
    const lista = V.abierto ? `<div class="vivo-lista" role="region" aria-label="Personas en la demo en vivo"><h4>Con la página abierta ahora</h4>${[...porArea].map(([a, ns]) => `<div><small>${e(a)}</small>${ns.map(e).join(", ")}</div>`).join("")}</div>` : "";
    const h = `${lista}<button type="button" aria-expanded="${V.abierto}"><i></i>En vivo · ${n} ${n === 1 ? "persona" : "personas"}</button>`;
    if (c.dataset.h !== h) { c.innerHTML = h; c.dataset.h = h; }
  }

  async function cargar() {
    if (V.pidiendo || !listo() || !visible()) return;
    V.pidiendo = true;
    try {
      const r = await app({ accion: "tareas" });
      const ts = Array.isArray(r.tareas) ? r.tareas : [];
      const por = new Map();
      for (const t of ts) if (!por.has(t.caso_id)) por.set(t.caso_id, t);   // la más reciente de cada caso
      // Un mensaje en pantalla por cada paso nuevo (no al abrir el panel).
      for (const t of ts) {
        const n = (t.pasos || []).length, antes = V.vistos.get(t.id);
        V.vistos.set(t.id, n);
        if (V.primera || antes == null && Date.now() - Date.parse(t.creado) > 120000) continue;
        const nuevos = (t.pasos || []).slice(antes ?? 0).filter((p) => AVISA.has(p.tipo));
        const p = nuevos[nuevos.length - 1];
        if (p && typeof toastTxt === "function") toastTxt(`${t.caso?.codigo ? t.caso.codigo + " · " : ""}${p.txt}`);
      }
      V.porCaso = por; V.enVivo = Array.isArray(r.en_vivo) ? r.en_vivo : []; V.primera = false;
      inyectar(); chip();
    } catch (x) { /* sin conexión: se vuelve a intentar en el siguiente turno */ }
    V.pidiendo = false;
  }
  // Cuenta demo o con tareas en curso: cada 3 s; si no, cada 20 s.
  function turno() {
    clearTimeout(V.timer);
    const activo = demo() || [...V.porCaso.values()].some((t) => ["llamando", "aceptada"].includes(t.estado));
    V.timer = setTimeout(async () => { await cargar(); turno(); }, activo ? 3000 : 20000);
  }
  document.addEventListener("visibilitychange", () => { if (!document.hidden) cargar(); });
  // Al aprobar o abrir un caso, se consulta enseguida (no se espera el turno).
  document.addEventListener("click", (ev) => { if (ev.target.closest('[data-accion], [data-at="aprobar"]')) setTimeout(cargar, 900); }, true);
  const inicio = setInterval(() => { if (listo()) { clearInterval(inicio); cargar().then(turno); } }, 500);
})();

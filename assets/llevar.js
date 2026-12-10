/* Llevar · «¿Te ayudo?» lleva al lugar exacto (Fase 6 · 4-dic-2026).
   El asistente termina su respuesta con [[llevar:CLAVE|Texto]]. Aquí está qué es cada clave: en qué pantalla vive (Studio,
   Mi cuenta o el panel de escucha), cómo se llega y qué control se resalta. Sirve entre pantallas: si el lugar está en otra,
   se va a esa pantalla y, al llegar, se resalta.
   Uso en cada pantalla:  Llevar.aqui("studio" | "cuenta" | "escucha", { ir(destino) { …abre la vista… } })   y   Llevar.alLlegar()
   Las claves son las mismas del servidor (panel-cliente/llevar.ts y cuenta-cliente/llevar.ts). Una clave que no está aquí no
   hace nada: el modelo no inventa lugares. */
"use strict";
window.Llevar = (() => {
  const EN = () => !!(window.CWIdioma && window.CWIdioma.idioma === "en");
  // donde: la pantalla · v: la vista (ruta de Studio, pestaña de Mi cuenta o del panel) · sel: lo que se resalta (el primero que exista)
  const D = {
    st_aprobar: { donde: "studio", v: "aprobar", sel: [".pz-barra", ".pz-t", "#cont h1"] },
    st_crear: { donde: "studio", v: "crear", sel: ["#crDesc", "#cont h1"] },
    st_mercado: { donde: "studio", v: "mercado", sel: ["#cont h1"] },
    st_semana: { donde: "studio", v: "semana", sel: ["#cont .tarjeta", "#cont h1"] },
    st_marca: { donde: "studio", v: "marca", sel: ["#cont .tarjeta", "#cont h1"] },
    st_canales: { donde: "studio", v: "canales", sel: ["#cont .tarjeta", "#cont h1"] },
    st_estado: { donde: "studio", v: "estado", sel: ["#cont .tarjeta", "#cont h1"] },
    st_ads: { donde: "studio", v: "ads", sel: ["#adsPres", "#cont h1"] },
    st_ads_presupuesto: { donde: "studio", v: "ads", sel: ["[data-ads-tope] input", "#adsPres", "#cont h1"] },
    cu_conversaciones: { donde: "cuenta", v: "panel", sel: ['#tabs button[data-v="panel"]'] },
    cu_contenido: { donde: "cuenta", v: "contenido", sel: ['section[data-v="contenido"] .tarjeta', '#tabs button[data-v="contenido"]'] },
    cu_conexiones: { donde: "cuenta", v: "conexiones", sel: ['section[data-v="conexiones"] .tarjeta', '#tabs button[data-v="conexiones"]'] },
    cu_archivos: { donde: "cuenta", v: "archivos", sel: ['section[data-v="archivos"] .tarjeta', '#tabs button[data-v="archivos"]'] },
    cu_plan: { donde: "cuenta", v: "plan", sel: ["#planMedidores", 'section[data-v="plan"] .tarjeta', '#tabs button[data-v="plan"]'] },
    // (MC1 · 10-dic) Plan y consumo: los planes y las facturas están plegados; se resalta su título.
    cu_planes: { donde: "cuenta", v: "plan", sel: ["#planes > summary", 'section[data-v="plan"] .tarjeta', '#tabs button[data-v="plan"]'] },
    cu_facturas: { donde: "cuenta", v: "plan", sel: ["#planFacturas > summary", 'section[data-v="plan"] .tarjeta', '#tabs button[data-v="plan"]'] },
    cu_ajustes: { donde: "cuenta", v: "ajustes", sel: ["#aNombre", '#tabs button[data-v="ajustes"]'] },
    cu_equipo: { donde: "cuenta", v: "ajustes", titulo: /Personas con acceso|People with access/, sel: ['section[data-v="ajustes"] .tarjeta.c12', '#tabs button[data-v="ajustes"]'] },
    // (MC1 · 10-dic) Quién atiende y Conexiones de IA son partes de Conexiones (subpestañas de #subCon).
    cu_ia: { donde: "cuenta", v: "ia", sel: ['section[data-v="ia"] .tarjeta', '#subCon [data-sub="ia"]'] },
    cu_escalar: { donde: "cuenta", v: "escalar", sel: ["#qaCab .qa2-flujo", '#subCon [data-sub="escalar"]'] },
    cu_escalar_wa: { donde: "cuenta", v: "escalar", sel: [".qa2-wa .qa-int", '#subCon [data-sub="escalar"]'] },
    es_resumen: { donde: "escucha", v: "resumen", sel: ['#tabs [data-tab="resumen"]'] },
    es_casos: { donde: "escucha", v: "casos", sel: ["#kanban .tarjeta", "#kanban", '#tabs [data-tab="casos"]'] },
    es_conversaciones: { donde: "escucha", v: "conv", sel: ['#tabs [data-tab="conv"]'] },
    es_aprende: { donde: "escucha", v: "aprende", sel: ["#tAprende .caja", '#tabs [data-tab="aprende"]'] },
    es_calculo: { donde: "escucha", v: "resumen", sel: ["[data-calculo]", '#tabs [data-tab="resumen"]'] },
    es_familias: { donde: "escucha", v: "resumen", sel: ["#famBox", '#tabs [data-tab="resumen"]'] },
    es_actualizar: { donde: "escucha", sel: ["#btnActualizar"] },
    filtro_marca: { donde: "aqui", sel: ["#marcaHost:not([hidden]):not(.oculto)"] },
  };
  let aqui = "", adaptador = null;
  const CLAVE = "dw-llevar";
  const pendiente = {
    poner(k) { try { sessionStorage.setItem(CLAVE, JSON.stringify({ k, t: Date.now() })); } catch (e) { /* sin almacenamiento: se llega a la pantalla, sin resaltar */ } },
    tomar() { try { const j = JSON.parse(sessionStorage.getItem(CLAVE) || "null"); sessionStorage.removeItem(CLAVE); return j && Date.now() - j.t < 90000 && D[j.k] ? j.k : null; } catch (e) { return null; } },
  };

  const css = document.createElement("style");
  css.textContent = ".dw-aqui{outline:3px solid #F5A300 !important;outline-offset:4px;border-radius:10px;animation:dwAqui 1.1s ease-out 4;scroll-margin:110px}"
    + "@keyframes dwAqui{0%{box-shadow:0 0 0 0 rgba(245,163,0,.55)}100%{box-shadow:0 0 0 18px rgba(245,163,0,0)}}"
    + "@media (prefers-reduced-motion:reduce){.dw-aqui{animation:none}}"
    + ".dw-aqui-voz{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}"
    + ".ae-m .ae-ir{display:flex;flex-wrap:wrap;gap:6px;align-self:flex-start;max-width:86%;padding:0;background:none;border:0;white-space:normal}.ae-ir button{border:0;border-radius:999px;background:#F5A300;color:#0A0908;font:700 14px/1.2 'Hanken Grotesk',system-ui,sans-serif;padding:10px 14px;cursor:pointer;text-align:left}.ae-ir button:hover{background:#ECE6DB}.ae-ir button:focus-visible{outline:2px solid #ECE6DB;outline-offset:2px}";
  document.head.appendChild(css);

  const visible = (el) => !!el && el.getClientRects().length > 0;
  // soloPrimero: nada más el control exacto (el primero de la lista). Los demás son el respaldo, por si ese no existe.
  function buscar(d, soloPrimero) {
    for (const [i, s] of (d.sel || []).entries()) {
      if (soloPrimero && i > 0) break;
      let els; try { els = [...document.querySelectorAll(s)]; } catch (e) { continue; }
      // Con «titulo», el primer selector es una lista de tarjetas: vale la que lleva ese título.
      if (d.titulo && i === 0) { const t = els.find((x) => d.titulo.test(x.querySelector("h2,h3")?.textContent || "")); if (visible(t)) return t; continue; }
      const el = els.find(visible); if (el) return el;
    }
    return null;
  }
  let voz = null, turno = 0;
  function decir(t) { if (!voz) { voz = document.createElement("div"); voz.className = "dw-aqui-voz"; voz.setAttribute("role", "status"); voz.setAttribute("aria-live", "polite"); document.body.appendChild(voz); } voz.textContent = t; }
  // Espera a que el control exista (la pantalla puede estar cargando), lo trae a la vista y lo resalta unos segundos.
  function resaltar(k, texto) {
    const d = D[k]; if (!d) return Promise.resolve(false);
    return new Promise((fin) => {
      let n = 0;
      const t = setInterval(() => {
        // Los primeros 4 segundos se espera el control exacto (la pantalla puede estar trayendo sus datos); después vale el respaldo.
        const el = buscar(d, n < 20);
        if (!el && ++n < 40) return;
        clearInterval(t);
        if (!el) return fin(false);
        document.querySelectorAll(".dw-aqui").forEach((x) => { x.classList.remove("dw-aqui"); x.removeAttribute("data-llevar"); });
        const marcar = (x) => { x.classList.add("dw-aqui"); x.setAttribute("data-llevar", k); };
        marcar(el);
        try { el.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth" }); } catch (e) { el.scrollIntoView(); }
        decir((EN() ? "Here it is: " : "Aquí está: ") + (texto || el.getAttribute("aria-label") || (el.textContent || "").trim().slice(0, 60)));
        // Si la pantalla se vuelve a pintar mientras tanto (llegaron sus datos), el control nuevo se resalta otra vez.
        const viaje = ++turno, hasta = Date.now() + 7000;
        const vela = setInterval(() => {
          const vivo = document.querySelector(`[data-llevar="${k}"]`);
          if (viaje !== turno) return clearInterval(vela);
          if (Date.now() > hasta) { clearInterval(vela); if (vivo) { vivo.classList.remove("dw-aqui"); vivo.removeAttribute("data-llevar"); } return; }
          const exacto = buscar(d, true);
          if (exacto && exacto !== vivo) { if (vivo) { vivo.classList.remove("dw-aqui"); vivo.removeAttribute("data-llevar"); } marcar(exacto); }
          else if (!vivo) { const otro = buscar(d); if (otro) marcar(otro); }
        }, 250);
        fin(true);
      }, 200);
    });
  }
  // Va al lugar. Devuelve true si la clave existe.
  function ir(k, texto) {
    const d = D[k]; if (!d) return false;
    const donde = d.donde === "aqui" ? aqui : d.donde;
    if (donde === aqui) { try { adaptador?.ir?.(d, k); } catch (e) { console.error(e); } resaltar(k, texto); return true; }
    // Está en otra pantalla.
    if (aqui === "escucha" && window.parent !== window) { try { if (window.parent.Llevar) { window.parent.Llevar.ir(k, texto); return true; } } catch (e) { /* otro origen */ } }
    if (donde === "escucha" && aqui === "cuenta") { try { adaptador?.panel?.(k, texto); } catch (e) { console.error(e); } return true; }
    pendiente.poner(k);
    const base = aqui === "studio" || aqui === "cuenta" || aqui === "escucha" ? "../" : "/";
    location.href = donde === "studio" ? `${base}panel/#/${d.v}` : donde === "cuenta" ? `${base}cuenta/#${d.v}` : `${base}cuenta/#panel`;
    return true;
  }
  // Al abrir una pantalla: si se venía de un botón «llévame», se termina el viaje.
  function alLlegar() {
    const k = pendiente.tomar(); if (!k) return null;
    const d = D[k], donde = d.donde === "aqui" ? aqui : d.donde;
    if (donde === aqui) { try { adaptador?.ir?.(d, k); } catch (e) { console.error(e); } resaltar(k); }
    else if (donde === "escucha" && aqui === "cuenta") { try { adaptador?.panel?.(k); } catch (e) { console.error(e); } }
    return k;
  }
  // Separa el texto del asistente de sus botones. Solo pasan las claves que existen.
  function partir(texto) {
    const botones = [];
    const limpio = String(texto || "").replace(/\[\[llevar:([a-z_]+)\|([^\]]{1,60})\]\]/g, (_, k, t) => { if (D[k] && botones.length < 2) botones.push({ clave: k, texto: t.trim() }); return ""; }).replace(/\n{3,}/g, "\n\n").trim();
    return { texto: limpio, botones };
  }
  return { aqui: (cual, a) => { aqui = cual; adaptador = a || null; }, ir, alLlegar, resaltar, partir, existe: (k) => !!D[k], claves: () => Object.keys(D) };
})();

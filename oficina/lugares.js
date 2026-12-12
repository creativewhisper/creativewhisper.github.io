// Oficina CW · Lugares: ir a cualquier cosa (F2 · 11-dic-2026, pedido de Matías del 9-dic).
//
// Un solo registro de los lugares de la Oficina: en qué sección vive cada cosa, cómo se llega (pestaña, sub-sección, cuenta y
// su pestaña o desplegable) y qué control se resalta al llegar. Lo usan tres cosas:
//   · la paleta «Ir a…» (Ctrl/Cmd + K, o el botón de la lupa),
//   · el inicio «Hoy» (hoy.js): cada fila lleva a su lugar,
//   · el asistente de la Oficina (asistente.js): «¿dónde creo el enlace de AB?» → lleva y resalta el botón.
// Es el mismo patrón de assets/llevar.js (la app de los clientes), adaptado a la Oficina.
//
// Aquí NO se hace ninguna acción: solo se navega y se resalta. Ningún lugar genera un enlace ni llama a una acción que cambie
// algo: el botón lo toca Matías. Usa lo de index.html (tab, irA, $, esc, cuentasCli, llamarPanel, pend, guardar…).
(function () {
  "use strict";
  const L = (window.OfiLugares = {});
  const sinAc = (s) => String(s ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const PC = () => !!(window.cwEsc && window.cwEsc.activo);
  const pausa = (ms) => new Promise((r) => setTimeout(r, ms));
  // Se cuenta por vueltas, no por reloj: en las pruebas el reloj está fijo.
  async function hasta(fn, vueltas = 50) { for (let i = 0; i < vueltas; i++) { let x = null; try { x = fn(); } catch (e) { x = null; } if (x) return x; await pausa(120); } return null; }
  const visible = (el) => !!el && el.getClientRects().length > 0;
  const css = (v) => CSS.escape(String(v));

  // ---------- Resaltar: espera el control, lo trae a la vista y lo marca unos segundos ----------
  let turno = 0, voz = null;
  function decir(t) {
    if (!voz) { voz = document.createElement("div"); voz.className = "ofi-voz"; voz.setAttribute("role", "status"); voz.setAttribute("aria-live", "polite"); document.body.appendChild(voz); }
    voz.textContent = t;
  }
  // Los selectores van del control exacto al respaldo: el último (si hay más de uno) es el respaldo, su tarjeta o su sección.
  function hallar(sels, sinRespaldo) {
    for (const [i, s] of sels.entries()) {
      if (sinRespaldo && i > 0 && i === sels.length - 1) break;
      let el = null; try { el = document.querySelector(s); } catch (e) { continue; }
      if (!el) continue;
      for (let d = el.closest("details:not([open])"); d; d = d.parentElement?.closest("details:not([open])")) d.open = true;   // estaba plegado
      if (visible(el)) return el;
    }
    return null;
  }
  async function resaltar(sels, texto) {
    sels = [].concat(sels || []).filter(Boolean); if (!sels.length) return false;
    // Primero el control exacto (la pantalla puede estar trayendo sus datos); después vale el respaldo (su tarjeta o su sección).
    const el = (await hasta(() => hallar(sels, true), 22)) || (await hasta(() => hallar(sels, false), 8));
    if (!el) return false;
    document.querySelectorAll(".ofi-aqui").forEach((x) => x.classList.remove("ofi-aqui"));
    const marcar = (x) => { x.classList.add("ofi-aqui"); try { x.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth" }); } catch (e) { x.scrollIntoView(); } };
    marcar(el);
    decir("Aquí está: " + (texto || el.getAttribute("aria-label") || (el.textContent || el.placeholder || "").trim().slice(0, 60)));
    // Si la pantalla se vuelve a pintar (llegaron sus datos), el control nuevo se resalta otra vez. Se apaga a los 7 segundos.
    const viaje = ++turno; let vivo = el;
    (async () => {
      for (let i = 0; i < 28; i++) {
        await pausa(250);
        if (viaje !== turno) return;
        if (!vivo.isConnected) { const otro = hallar(sels, false); if (otro) { vivo = otro; marcar(otro); } }
        if (i === 1 || i === 4) { try { L.alResaltar?.(vivo); } catch (e) { /* nadie se aparta */ } }
      }
      vivo.classList.remove("ofi-aqui");
    })();
    return true;
  }

  // ---------- Cuentas: por nombre, por una palabra o por sus iniciales («AB») ----------
  const cuentas = () => (typeof cuentasCli !== "undefined" && Array.isArray(cuentasCli) ? cuentasCli : []);
  async function traerCuentas() {
    if (!cuentas().length) { try { const r = await llamarPanel({ accion: "cuentas" }); if (Array.isArray(r.cuentas)) cuentasCli = r.cuentas; } catch (e) { /* sin red: se busca con lo que haya */ } }
    return cuentas();
  }
  const VACIAS = new Set(["de", "del", "la", "las", "el", "los", "y", "a", "en", "al", "un", "una", "the", "sa", "cia"]);
  const palabras = (s) => sinAc(s).split(/[^a-z0-9ñ]+/).filter(Boolean);
  function alias(c) {
    const ps = palabras(c.nombre), utiles = ps.filter((p) => !VACIAS.has(p));
    return { ps: utiles, ini: [utiles.map((p) => p[0]).join(""), ps.map((p) => p[0]).join("")], slug: sinAc(c.slug || "") };
  }
  // Busca de qué cuenta habla un texto. Devuelve { cuenta, usadas, dudosas }: la mejor, las palabras que la nombraron y, si
  // dos cuentas empatan, las dos (para preguntar en vez de adivinar).
  function cuentaEn(texto) {
    const toks = palabras(texto); let mejor = null, empate = [];
    for (const c of cuentas()) {
      const a = alias(c), usadas = new Set(); let pts = 0;
      for (const t of toks) {
        if (VACIAS.has(t)) continue;
        if (t.length >= 2 && a.ini.includes(t) && a.ps.length > 1) { pts += 3; usadas.add(t); }
        else if (a.ps.includes(t)) { pts += 3; usadas.add(t); }
        else if (t.length >= 3 && a.ps.some((p) => p.startsWith(t))) { pts += 2; usadas.add(t); }
        else if (t.length >= 4 && a.slug === t) { pts += 3; usadas.add(t); }
      }
      if (!pts) continue;
      if (!mejor || pts > mejor.pts) { mejor = { cuenta: c, usadas, pts }; empate = []; }
      else if (pts === mejor.pts) empate.push(c);
    }
    if (!mejor) return { cuenta: null, usadas: new Set(), dudosas: [] };
    return empate.length ? { cuenta: null, usadas: mejor.usadas, dudosas: [mejor.cuenta, ...empate] } : { cuenta: mejor.cuenta, usadas: mejor.usadas, dudosas: [] };
  }

  // ---------- Cómo se llega ----------
  const TAB = { resumen: "resumen", plan: "plan", contenido: "contenido", salud: "salud", enlaces: "enlaces" };
  const tarjetaDe = (id) => document.querySelector(`#cuerpo .card.cli [data-sw="${css(id)}"]`)?.closest(".card");
  // Abre una cuenta en su parte: en la computadora, el detalle con su pestaña; en el celular, su tarjeta con el desplegable abierto.
  async function abrirCuenta(id, parte = "resumen") {
    if (PC()) {
      const E = window.cwEsc.cli, sel = `#cuerpo .esc-det[data-esc-de="${css(id)}"]`;
      if (!(tab === "cli" && E.sub === "cuentas" && E.sel === id && document.querySelector(sel))) { E.sub = "cuentas"; E.sel = id; E.tab = TAB[parte] || "resumen"; await irA("cli"); }
      const det = await hasta(() => document.querySelector(sel));
      const b = det?.querySelector(`[data-esc-tab="${TAB[parte] || "resumen"}"]`); if (b && b.getAttribute("aria-selected") !== "true") b.click();
      return !!det;
    }
    if (tab !== "cli" || !tarjetaDe(id)) await irA("cli");
    const card = await hasta(() => tarjetaDe(id)); if (!card) return false;
    const d = card.querySelector(parte === "plan" ? "details[data-plan]" : parte === "contenido" ? "details[data-contenido]" : parte === "salud" || parte === "enlaces" ? "details[data-salud]" : "x-nada");
    if (d && !d.open) d.open = true;
    return true;
  }
  // Las sub-secciones de Clientes: El producto, Conexiones de IA y Salud del servicio.
  async function subCli(s) {
    if (PC()) { const E = window.cwEsc.cli; if (!(tab === "cli" && E.sub === s && document.querySelector("#cuerpo > .card"))) { E.sub = s; if (E.sel === "nuevo") E.sel = null; await irA("cli"); } return; }
    if (tab !== "cli" || !document.querySelector("#cuerpo > .card")) await irA("cli");
    const d = await hasta(() => document.querySelector(s === "producto" ? "details[data-producto]" : s === "ia" ? "details[data-ia]" : "#saludCard"));
    if (d && d.tagName === "DETAILS" && !d.open) d.open = true;
  }
  async function nuevoCliente() {
    if (PC()) { const E = window.cwEsc.cli; E.sub = "cuentas"; E.sel = "nuevo"; await irA("cli"); return; }
    if (tab !== "cli" || !document.querySelector("#cuerpo .card.nuevo")) await irA("cli");
    (await hasta(() => document.querySelector("#cuerpo .card.nuevo")))?.classList.add("f2-abierta");
  }
  const biblioteca = async (modo) => { guardar("cw-bib-modo", modo); await irA("bib"); };
  const conN1 = () => !!window.OfiN1;

  // ---------- El registro ----------
  // k: clave · t: cómo se llama · p: otras palabras con que se busca · g: dónde está (se muestra en la paleta) · c: necesita una
  // cuenta (parte = su pestaña o desplegable) · ir(x): cómo se llega · sel(x): qué se resalta (el primero que exista) · si(): existe hoy
  const cta = (k, t, p, parte, sel, x = {}) => ({ k, t, p, g: "Cuenta", c: true, parte, sel, ...x });
  const LUG = [
    { k: "hoy", t: "Hoy", p: "inicio resumen dia pendiente decidir que hay", g: "Sección", ir: () => window.OfiHoy.abrir(), sel: () => ["#f2Hoy"] },
    { k: "para", t: "Para ti", p: "pendientes aprobar decisiones tarjetas equipo agentes", g: "Sección", ir: () => irA("para"), sel: () => ["#cuerpo > .card.esc-sel", "#cuerpo > .card", "#titulo"] },
    { k: "wa", t: "WhatsApp", p: "chats conversaciones bot marcas mensajes clientes escribir responder", g: "Sección", ir: () => irA("wa"), sel: () => ["#escLista .fila.esc-sel", "#cuerpo .fila", "#titulo"] },
    { k: "chat", t: "Chat con los agentes", p: "ceo marketing comercial analista finanzas produccion ejecutivo guardia innovacion preguntar equipo", g: "Sección", ir: () => irA("chat"), sel: () => ["#txt"] },
    { k: "cli", t: "Clientes", p: "cuentas tabla lista digital whisper", g: "Sección", ir: async () => { if (PC()) { window.cwEsc.cli.sub = "cuentas"; if (window.cwEsc.cli.sel === "nuevo") window.cwEsc.cli.sel = null; } await irA("cli"); }, sel: () => ["#escLista .esc-tabla", "#f2Salto", "#cuerpo .card.cli"] },
    { k: "nov", t: "Novedades para los clientes", p: "novedad publicar anuncio lo nuevo tarjeta campana borrador retirar", g: "Sección", si: conN1, ir: () => irA("nov"), sel: () => ['[data-nv-acc="publicar"]', '[data-nv-acc="nueva"]', "#titulo"] },
    { k: "nov_nueva", t: "Nueva novedad", p: "crear novedad redactar borrador anuncio clientes", g: "Novedades", si: conN1, ir: () => irA("nov"), sel: () => ['[data-nv-acc="nueva"]'] },
    { k: "com", t: "Comentarios de clientes", p: "dudas errores consejos ideas quejas bandeja asistente anoto", g: "Sección", si: conN1, ir: () => irA("com"), sel: () => ["#cuerpo .com-c", "#cuerpo .nv-filtros", "#titulo"] },
    { k: "bib", t: "Biblioteca de industria", p: "pieza referencia captura analizar curar subir", g: "Biblioteca", ir: () => biblioteca("industria"), sel: () => ["#bibForm"] },
    { k: "bib_competencia", t: "Competencia: la revisión del mes", p: "competidores anuncios biblioteca meta google transparencia cargar revisar", g: "Biblioteca", ir: () => biblioteca("competencia"), sel: () => [".co-prog", ".co-barra"] },
    { k: "bib_cierre", t: "Cerrar el mes de Competencia", p: "cierre competencia publicar studio reporte propuestas mes cerrar", g: "Biblioteca", ir: () => biblioteca("competencia"), sel: () => ["[data-co-cerrar]", "[data-co-reabrir]", ".co-barra"] },
    { k: "bib_voz", t: "Voz de captions", p: "pies captions aprender voz marca rehacer textos", g: "Biblioteca", ir: () => biblioteca("voz"), sel: () => ["#cuerpo .card", ".co-barra"] },
    { k: "salud", t: "Salud de Digital Whisper", p: "avisos topes prueba diaria sondeo funciones estado servicio", g: "Salud", ir: () => irA("salud"), sel: () => ["#dwHoy"] },
    { k: "salud_gasto", t: "Gasto en IA", p: "higgsfield claude costo gasto dia tope dinero cuanto llevo", g: "Salud", ir: () => irA("salud"), sel: () => ["#dwGasto"] },
    { k: "salud_errores", t: "Errores por función", p: "fallas errores funciones registros", g: "Salud", ir: () => irA("salud"), sel: () => ["#dwErrores"] },
    { k: "salud_margen", t: "Costo y margen por cliente", p: "margen rentable ingreso costo plan cliente mes ganancia", g: "Salud", ir: () => irA("salud"), sel: () => ["#dwMargen"] },
    // Clientes · lo general
    { k: "cli_nuevo", t: "Nuevo cliente", p: "crear cuenta alta enlace de alta dar de alta agregar cliente", g: "Clientes", ir: nuevoCliente, sel: () => ["#ncNombre"] },
    { k: "prod", t: "El producto", p: "planes cobros registro consumo", g: "Clientes", ir: () => subCli("producto"), sel: () => ["#prodCuerpo"] },
    { k: "prod_solicitudes", t: "Pedidos de demo", p: "demo pedido de demo aceptar aprobar rechazar solicitud prueba gratuita pendiente quien pidio", g: "Clientes › El producto", ir: () => subCli("producto"), sel: () => ["[data-sol-fila]", "#prodDias", "#prodCuerpo"] },
    { k: "prod_pagos", t: "Pagos por revisar", p: "comprobante transferencia deuna aprobar pago activar plan revisar cobro", g: "Clientes › El producto", ir: () => subCli("producto"), sel: () => ["[data-pago-fila]", "#prodTransfGuardar", "#prodCuerpo"] },
    { k: "prod_cobros", t: "Cobros en línea, transferencia y Paddle", p: "pasarela tarjeta paddle deuna datos de pago banco encender cobros", g: "Clientes › El producto", ir: () => subCli("producto"), sel: () => ['[data-prod-ajuste="pagos_modo"]', "#prodCuerpo"] },
    { k: "prod_planes", t: "Planes y precios", p: "plan precio creditos canales limites tope visible activo esencial completo empresas", g: "Clientes › El producto", ir: () => subCli("producto"), sel: () => ["[data-plan-fila]", "#prodCuerpo"] },
    { k: "prod_tarifas", t: "Créditos por pieza y voces de los reels", p: "tarifa creditos publicacion historia reel voces elevenlabs tanda de muestra", g: "Clientes › El producto", ir: () => subCli("producto"), sel: () => ["#prodTarifa", "#prodCuerpo"] },
    { k: "prod_consumo", t: "Consumo del mes por cuenta", p: "consumo creditos costo canal ingreso margen cuentas mes", g: "Clientes › El producto", ir: () => subCli("producto"), sel: () => ["#prodCuerpo table:last-of-type", "#prodCuerpo"] },
    { k: "ia", t: "Conexiones de IA", p: "claude chatgpt api conector mcp revocar conexion apagar limite registro", g: "Clientes", ir: () => subCli("ia"), sel: () => ["#iaCuerpo"] },
    { k: "servicio", t: "Salud del servicio", p: "alertas cuentas plataforma tablero trabajos programados crons", g: "Clientes", ir: () => subCli("salud"), sel: () => ["#saludCard"] },
    { k: "guardia", t: "Preguntarle al guardia", p: "guardia alerta que hago explicar tablero", g: "Clientes › Salud del servicio", ir: () => subCli("salud"), sel: () => ["#guardiaTxt"] },
    { k: "priv", t: "Privacidad: borrado, políticas y pedidos de personas", p: "privacidad conservacion borrar politica abogado compuerta pedidos personas esclusa", g: "Clientes › Salud del servicio", ir: () => subCli("salud"), sel: () => ["details[data-priv] > summary"] },
    { k: "calidad", t: "Validación del sentimiento", p: "muestra etiquetar etiquetador kappa acierto sentimiento reclasificar enlace de etiquetado", g: "Clientes › Salud del servicio", ir: () => subCli("salud"), sel: () => ["details[data-calidad] > summary"] },
    { k: "coherencia", t: "Coherencia de las recomendaciones", p: "muestra mensual propuestas evaluar que publicar", g: "Clientes › Salud del servicio", ir: () => subCli("salud"), sel: () => ["[data-coherencia]"] },
    { k: "mfa", t: "Segundo factor de la Oficina", p: "codigo app autenticadora seguridad 2fa doble factor entrada", g: "Clientes › Salud del servicio", ir: () => subCli("salud"), sel: () => ["details[data-mfa] > summary"] },
    // De una cuenta
    cta("cta", "Abrir la cuenta", "resumen ficha cliente ver detalle", "resumen", (id) => [`#cuerpo .esc-det[data-esc-de="${css(id)}"] .esc-det-cab`, `.card.cli:has([data-sw="${css(id)}"]) .cab2`]),
    cta("cta_membresia", "Membresía: suspender o reactivar", "suspender pausar reactivar apagar encender interruptor membresia servicio", "resumen", (id) => [`[data-sw="${css(id)}"]`]),
    cta("cta_pagado", "Pagado hasta y +1 mes", "fecha de pago vence vencida renovar mes membresia pagado", "resumen", (id) => [`[data-mes="${css(id)}"]`, `[data-fecha="${css(id)}"]`]),
    cta("cta_etapa", "Etapa de la cuenta", "alta prueba activa etapa pasar a activa", "resumen", (id) => [`select[data-etapa="${css(id)}"]`]),
    cta("cta_alta", "Enlace de alta", "alta enlace nuevo enlace de alta revisar el alta formulario onboarding", "resumen", (id) => [`[data-enlace="${css(id)}"]`, `[data-sw="${css(id)}"]`]),
    cta("cta_panel", "Panel en vivo y accesos directos", "panel en vivo web con ia probar whatsapp activar alertas abrir panel escucha", "resumen", (id) => [`[data-abrir="panel"][data-id="${css(id)}"]`]),
    cta("cta_demo", "Preparar la demo", "demo borrar pruebas nuevo historico ejemplo", "resumen", (id) => [`[data-limpiar="${css(id)}"]`], { si: (c) => !c || !!c.modo_demo }),
    cta("cta_acuerdo", "Acuerdo de la demo", "acuerdo confidencialidad dominios quien entro texto abogado demo", "resumen", (id) => [`details[data-acuerdo-demo="${css(id)}"] > summary`, `details[data-acuerdo-demo="${css(id)}"]`], { si: (c) => !c || !!c.modo_demo }),
    cta("cta_plan", "Plan, pagos y acceso", "plan pagos acceso creditos archivos personas facturas", "plan", (id) => [`[data-plan-de="${css(id)}"]`]),
    cta("cta_pago", "Registrar un pago", "registrar pago cobro pago total iva transferencia pagado", "plan", (id) => [`[data-pc-accion="pago"][data-id="${css(id)}"]`, `[data-plan-de="${css(id)}"]`]),
    cta("cta_prueba", "Prueba gratuita: días y vencimiento", "prueba dias vencimiento alargar extender plan gratis", "plan", (id) => [`[data-pc-accion="prueba"][data-id="${css(id)}"]`, `[data-pc-accion="gratis"][data-id="${css(id)}"]`, `[data-plan-de="${css(id)}"]`]),
    cta("cta_acceso", "Enlace para abrir su cuenta", "enlace cuenta acceso entrar mi cuenta enlace personal crear enlace de cuenta sin correo", "plan", (id) => [`[data-f2-acceso="${css(id)}"]`, `[data-pc-accion="acceso"][data-id="${css(id)}"]`, `[data-plan-de="${css(id)}"]`], { parteEsc: "enlaces" }),
    cta("cta_correo", "Dar acceso con correo", "correo usuario dueno invitar persona acceso entrar con correo", "plan", (id) => [`[data-plan-de="${css(id)}"] [data-pc="correo"]`, `[data-plan-de="${css(id)}"]`]),
    cta("cta_telnyx", "Conectar número de Telnyx", "telnyx numero whatsapp conectar telefono", "plan", (id) => [`[data-pc-accion="telnyx"][data-id="${css(id)}"]`, `[data-plan-de="${css(id)}"]`]),
    cta("cta_creditos", "Créditos extra del mes", "creditos extra regalar sumar agregar creditos", "plan", (id) => [`[data-plan-de="${css(id)}"] [data-pc="extra"]`, `[data-plan-de="${css(id)}"]`]),
    cta("cta_piezas", "Piezas por semana", "posts historias reels por semana maximo tanda de muestra", "plan", (id) => [`[data-pc-accion="piezas"][data-id="${css(id)}"]`, `[data-plan-de="${css(id)}"]`]),
    cta("cta_contenido", "Contenido y publicación", "tanda semanal publicar reporte semanal posts armar la tanda comprobar conexion reintentar", "contenido", (id) => [`[data-cont="tanda"][data-id="${css(id)}"]`, `[data-contenido-de="${css(id)}"]`], { si: (c) => !c || (c.etapa && c.etapa !== "alta") }),
    cta("cta_salud", "Salud y uso", "alertas canales uso gasto de ia mensajes sin respuesta tokens accesos que vencen", "salud", (id) => [`[data-salud-de="${css(id)}"]`]),
    cta("cta_su_plan", "Su plan: unidades, precio y tope de IA", "unidades incluidas precio del plan tope gasto ia a medida", "salud", (id) => [`[data-salud-accion="plan"][data-id="${css(id)}"]`, `[data-salud-de="${css(id)}"]`]),
    cta("cta_reporte", "Reporte mensual", "reporte mensual armar avisar mes pasado", "salud", (id) => [`[data-salud-accion="reporte"][data-id="${css(id)}"]`, `[data-salud-de="${css(id)}"]`]),
    cta("cta_exportar", "Exportar o borrar datos (privacidad)", "exportar datos borrar persona bloque privacidad descargar", "salud", (id) => [`[data-salud-accion="exportar"][data-id="${css(id)}"]`, `[data-salud-de="${css(id)}"]`]),
    cta("cta_enlaces", "Enlaces: quién tiene acceso", "enlaces panel app quien tiene ultimo uso revocar reactivar vence acceso", "enlaces", (id) => [`[data-esc-enlaces="${css(id)}"] .esc-tabla`, `[data-enlace-persona="${css(id)}"]`, `[data-salud-de="${css(id)}"]`]),
    cta("cta_enlace_crear", "Crear un enlace del panel para una persona", "crear enlace panel persona gerencia nuevo enlace dar enlace sacar enlace", "enlaces", (id) => [`[data-salud-accion="enlace"][data-id="${css(id)}"]`, `[data-enlace-persona="${css(id)}"]`]),
  ];
  const POR_K = new Map(LUG.map((l) => [l.k, l]));
  const existe = (l, c) => !l.si || !!l.si(c || null);
  L.existe = (k) => POR_K.has(k) && existe(POR_K.get(k));
  L.claves = () => LUG.filter((l) => existe(l)).map((l) => l.k);
  L.titulo = (k, c) => { const l = POR_K.get(k); return !l ? "" : l.c && c ? `${l.t} · ${c.nombre}` : l.t; };
  L.necesitaCuenta = (k) => !!POR_K.get(k)?.c;
  L.cuentaEn = cuentaEn; L.traerCuentas = traerCuentas; L.sinAc = sinAc; L.resaltar = resaltar; L.palabras = palabras; L.abrirCuenta = abrirCuenta; L.hasta = hasta; L.VACIAS = VACIAS;

  // Un enlace recién sacado se muestra una sola vez: antes de salir de esa pantalla se pregunta.
  function hayEnlaceALaVista() { return !!document.querySelector("#cuerpo .enlace-alta, #cuerpo [data-sol-hecho]"); }
  // Va al lugar y lo resalta. x: { cuenta (id), persona (para dejar escrito el nombre en «Crear enlace»), texto }. Devuelve true si llegó.
  L.ir = async function (k, x = {}) {
    const l = POR_K.get(k); if (!l) return false;
    const c = l.c ? cuentas().find((y) => y.id === x.cuenta) : null;
    if (l.c && !c) return false;
    if (!existe(l, c)) return false;
    if (hayEnlaceALaVista() && !confirm("Hay un enlace recién creado en la pantalla y no se vuelve a mostrar. ¿Salir de aquí?")) return false;
    L.cerrarPaleta();
    try {
      if (l.c) await abrirCuenta(c.id, PC() && l.parteEsc ? l.parteEsc : l.parte);
      else await l.ir(x);
    } catch (e) { console.error("lugares", k, e); return false; }
    if (k === "cta_enlace_crear" && x.persona) {   // deja escrito para quién es; el botón «Crear enlace» lo toca Matías
      const i = await hasta(() => { const y = document.querySelector(`[data-enlace-persona="${css(c.id)}"]`); return visible(y) ? y : null; }, 30);
      if (i && !i.value) i.value = String(x.persona).slice(0, 80);
    }
    return resaltar(l.sel(c?.id), x.texto || L.titulo(k, c));
  };
  // Lo que no es un lugar fijo: una tarjeta de Para ti, un chat de WhatsApp o un agente del Chat.
  L.irTarjeta = async function (id) {
    L.cerrarPaleta(); await irA("para");
    if (PC()) (await hasta(() => document.querySelector(`#escLista [data-esc-para="${Number(id)}"]`), 20))?.click();
    return resaltar([`#cuerpo > .card[data-id="${Number(id)}"]`], "la tarjeta");
  };
  L.irChatWa = async function (tel) { L.cerrarPaleta(); waChat = tel; await irA("wa"); return resaltar(["#cuerpo .cab .info", "#txt"], "el chat"); };
  L.irAgente = async function (k) { L.cerrarPaleta(); agente = k; guardar("cw-agente", k); await irA("chat"); return resaltar(["#txt"], "el chat con " + (NOMBRES[k] || k)); };

  // ---------- Buscar (la paleta y el asistente usan lo mismo) ----------
  const CHARLA = new Set([...VACIAS, "donde", "como", "que", "quiero", "puedo", "llevame", "lleva", "ir", "ve", "abre", "abrir", "abreme", "muestrame", "muestra", "ver", "esta", "estan", "es", "se", "me", "mi", "mis", "le", "lo", "para", "por", "con", "su", "sus", "hay", "necesito", "busca", "buscar", "favor", "porfa", "oye", "hola", "cual", "cuales", "desde", "hago", "hacer", "pongo", "poner", "cuenta", "cliente"]);
  function puntos(l, toks) {
    const tt = palabras(l.t), pp = palabras(l.p); let pts = 0, dio = 0;
    for (const t of toks) {
      const raiz = t.length > 5 ? t.slice(0, Math.max(4, t.length - 2)) : t;   // «pagos» ~ «pago», «revoco» ~ «revocar»
      if (tt.includes(t)) { pts += 4; dio++; }
      else if (tt.some((p) => p.startsWith(raiz))) { pts += 3; dio++; }
      else if (pp.includes(t)) { pts += 2.5; dio++; }
      else if (pp.some((p) => p.startsWith(raiz))) { pts += 2; dio++; }
    }
    return { pts, dio };
  }
  // Devuelve hasta `max` resultados: { tipo: "lugar" | "cuenta" | "tarjeta" | "chat" | "agente", titulo, sub, ir() }.
  L.buscar = function (texto, { max = 9, estricto = true } = {}) {
    const todos = palabras(texto), hallada = cuentaEn(texto), c = hallada.cuenta;
    let toks = todos.filter((t) => !CHARLA.has(t) && !hallada.usadas.has(t));
    if (!toks.length) { const resto = todos.filter((t) => !VACIAS.has(t) && !hallada.usadas.has(t)); if (resto.length > 1) toks = resto; }   // «abrir su cuenta» es el nombre de un lugar
    const res = [];
    const pon = (pts, o) => res.push({ pts, cob: 1, ...o });   // cob: qué parte de lo pedido coincide (1 = todo)
    if (c && !toks.length) pon(30, { tipo: "cuenta", clave: "cta", cuenta: c, titulo: c.nombre, sub: "Abrir la cuenta", ir: () => L.ir("cta", { cuenta: c.id }) });
    const entero = (l) => { const tt = palabras(l.t).filter((p) => !VACIAS.has(p)); return tt.length > 1 && tt.every((p) => todos.some((t) => t === p || (t.length > 4 && p.startsWith(t.slice(0, t.length - 1))))) ? 3 : 0; };
    for (const l of LUG) {
      if (!existe(l, c) || (l.k === "cta" && c && !toks.length)) continue;
      if (l.c && !c) {   // lugar de una cuenta, sin saber cuál: se ofrece y después se pregunta de qué cuenta
        if (!toks.length) continue;
        const { pts, dio } = puntos(l, toks); if (!dio || (estricto && dio < toks.length)) continue;
        pon(pts - 0.5 + entero(l), { cob: dio / toks.length, tipo: "lugar", clave: l.k, pide: true, titulo: l.t, sub: "De una cuenta: elige cuál", ir: null });
        continue;
      }
      if (l.c) {
        const { pts, dio } = toks.length ? puntos(l, toks) : { pts: 1, dio: 0 };
        if (toks.length && (!dio || (estricto && dio < toks.length))) continue;
        pon(pts + 6 + entero(l), { cob: toks.length ? dio / toks.length : 1, tipo: "lugar", clave: l.k, cuenta: c, titulo: l.t, sub: `Clientes › ${c.nombre}`, ir: () => L.ir(l.k, { cuenta: c.id }) });
        continue;
      }
      if (!toks.length) continue;
      const { pts, dio } = puntos(l, toks); if (!dio || (estricto && dio < toks.length)) continue;
      pon(pts + (l.g === "Sección" ? 0.6 : 0) + entero(l), { cob: dio / toks.length, tipo: "lugar", clave: l.k, titulo: l.t, sub: l.g, ir: () => L.ir(l.k) });
    }
    const q = sinAc(texto).trim();
    if (!c && q.length >= 2) for (const y of cuentas()) { const n = sinAc(y.nombre); if (n.includes(q) || alias(y).ini.includes(q)) pon(n.startsWith(q) ? 12 : 9, { tipo: "cuenta", clave: "cta", cuenta: y, titulo: y.nombre, sub: "Cuenta", ir: () => L.ir("cta", { cuenta: y.id }) }); }
    if (toks.length && typeof pend !== "undefined") for (const t of pend) {
      const titulo = t.tarjeta?.resumen || t.asunto, h = sinAc(`${titulo} ${t.id} ${NOMBRES[t.de_agente] ?? ""}`);
      if (toks.every((x) => h.includes(x))) pon(5, { tipo: "tarjeta", titulo, sub: `Para ti · #${t.id}`, ir: () => L.irTarjeta(t.id) });
    }
    if (q.length >= 3) for (const [k, n] of (typeof AGENTES !== "undefined" ? AGENTES : [])) if (sinAc(n).startsWith(q) || k.startsWith(q)) pon(4, { tipo: "agente", titulo: `Chat con ${n}`, sub: "Chat", ir: () => L.irAgente(k) });
    const tel = texto.replace(/\D/g, "");
    if (tel.length >= 4 && L.chats) for (const x of L.chats) if (String(x.telefono).replace(/\D/g, "").includes(tel.replace(/^0/, ""))) pon(8, { tipo: "chat", titulo: telVisible(x.telefono), sub: "WhatsApp · " + marcaWa(x.marca)[0], ir: () => L.irChatWa(x.telefono) });
    return res.sort((a, b) => b.pts - a.pts).slice(0, max);
  };
  L.lugaresDeCuenta = (c) => LUG.filter((l) => l.c && existe(l, c)).map((l) => ({ tipo: "lugar", clave: l.k, cuenta: c, titulo: l.t, sub: `Clientes › ${c.nombre}`, ir: () => L.ir(l.k, { cuenta: c.id }) }));

  // ---------- La paleta «Ir a…» (Ctrl/Cmd + K) ----------
  let pal = null, items = [], sel = 0, pideCuenta = null;
  const INICIO = ["hoy", "para", "wa", "cli", "cli_nuevo", "prod_pagos", "prod_solicitudes", "nov", "com", "bib_cierre", "salud"];
  function sugeridos() {
    const fijos = INICIO.map((k) => POR_K.get(k)).filter((l) => l && existe(l)).map((l) => ({ tipo: "lugar", clave: l.k, titulo: l.t, sub: l.g, ir: () => L.ir(l.k) }));
    return [...fijos, ...cuentas().slice(0, 12).map((y) => ({ tipo: "cuenta", clave: "cta", cuenta: y, titulo: y.nombre, sub: "Cuenta", ir: () => L.ir("cta", { cuenta: y.id }) }))];
  }
  function pintarPaleta() {
    const q = pal.querySelector("input").value.trim(), ul = pal.querySelector("ul");
    if (pideCuenta) items = cuentas().filter((y) => !q || sinAc(y.nombre).includes(sinAc(q)) || alias(y).ini.includes(sinAc(q))).map((y) => ({ tipo: "cuenta", titulo: y.nombre, sub: POR_K.get(pideCuenta).t, ir: () => L.ir(pideCuenta, { cuenta: y.id }) }));
    else {
      items = q ? L.buscar(q, { max: 9 }) : sugeridos();
      if (q && window.OfiAsistente) items.push({ tipo: "asistente", titulo: `Pedírselo al asistente: «${q.slice(0, 60)}»`, sub: "Te lleva o lo hace él, con tu confirmación", ir: () => { L.cerrarPaleta(); window.OfiAsistente.pedir(q); } });
    }
    sel = Math.min(sel, Math.max(0, items.length - 1));
    pal.querySelector(".f2-pal-pista").textContent = pideCuenta ? `${POR_K.get(pideCuenta).t}: ¿de qué cuenta?` : "";
    ul.innerHTML = items.map((x, i) => `<li role="option" id="f2Op${i}" data-i="${i}" aria-selected="${i === sel}"><span class="f2-pal-t t-${x.tipo}">${x.tipo === "cuenta" ? "Cuenta" : x.tipo === "tarjeta" ? "Para ti" : x.tipo === "chat" ? "WhatsApp" : x.tipo === "agente" ? "Chat" : x.tipo === "asistente" ? "Asistente" : "Ir a"}</span><span class="f2-pal-n"><b>${esc(x.titulo)}</b><small>${esc(x.sub || "")}</small></span></li>`).join("")
      || `<li class="f2-pal-nada" role="option" aria-disabled="true" aria-selected="false">Nada con ese nombre. Prueba con otra palabra o pídeselo al asistente.</li>`;
    pal.querySelector("input").setAttribute("aria-activedescendant", items.length ? "f2Op" + sel : "");
    ul.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: "nearest" });
  }
  function elegir(i) {
    const x = items[i]; if (!x) return;
    if (x.pide) { pideCuenta = x.clave; sel = 0; const inp = pal.querySelector("input"); inp.value = ""; inp.placeholder = "Escribe la cuenta"; pintarPaleta(); return; }
    x.ir();
  }
  L.abrirPaleta = async function (texto = "") {
    if (document.getElementById("vApp")?.classList.contains("oculto")) return;
    if (!pal) {
      pal = document.createElement("div"); pal.id = "f2Paleta"; pal.hidden = true;
      pal.innerHTML = `<div class="f2-pal" role="dialog" aria-modal="true" aria-label="Ir a cualquier lugar de la Oficina"><label class="f2-pal-in"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg>
        <input type="search" role="combobox" aria-expanded="true" aria-controls="f2PalLista" aria-autocomplete="list" autocomplete="off" maxlength="120" placeholder="Ir a… (una cuenta, «enlaces AB», «pagos por revisar»)"><kbd>Esc</kbd></label>
        <div class="f2-pal-pista" aria-live="polite"></div><ul id="f2PalLista" role="listbox" aria-label="Resultados"></ul>
        <div class="f2-pal-pie"><span><kbd>↑</kbd><kbd>↓</kbd> elegir</span><span><kbd>Enter</kbd> ir</span></div></div>`;
      document.body.appendChild(pal);
      const inp = pal.querySelector("input");
      inp.addEventListener("input", () => { sel = 0; pintarPaleta(); });
      inp.addEventListener("keydown", (e) => {
        if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); if (items.length) { sel = (sel + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length; pintarPaleta(); } }
        else if (e.key === "Enter") { e.preventDefault(); elegir(sel); }
        else if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); if (pideCuenta) { pideCuenta = null; inp.placeholder = "Ir a…"; pintarPaleta(); } else L.cerrarPaleta(); }
      });
      pal.addEventListener("click", (e) => { const li = e.target.closest("li[data-i]"); if (li) return elegir(Number(li.dataset.i)); if (e.target === pal) L.cerrarPaleta(); });
    }
    pideCuenta = null; sel = 0; L.vuelve = document.activeElement;
    const inp = pal.querySelector("input"); inp.value = texto; inp.placeholder = "Ir a… (una cuenta, «enlaces AB», «pagos por revisar»)";
    pal.hidden = false; pintarPaleta(); inp.focus();
    if (!cuentas().length) { await traerCuentas(); if (!pal.hidden) pintarPaleta(); }
  };
  L.cerrarPaleta = function () { if (pal && !pal.hidden) { pal.hidden = true; try { L.vuelve?.focus?.(); } catch (e) { /* ya no está */ } } };
  document.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === "k") {
      if (document.getElementById("vApp")?.classList.contains("oculto") || document.querySelector(".cw-mfa")) return;
      e.preventDefault(); if (pal && !pal.hidden) L.cerrarPaleta(); else L.abrirPaleta();
    }
  });
  // El botón de la lupa en la cabecera (en el celular no hay teclado: es la entrada a «Ir a…»).
  function boton() {
    const h = document.querySelector("#vApp header"); if (!h || document.getElementById("f2Ir")) return;
    const b = document.createElement("button"); b.type = "button"; b.id = "f2Ir"; b.className = "rec f2-ir"; b.setAttribute("aria-label", "Ir a cualquier lugar (Ctrl + K)"); b.title = "Ir a… (Ctrl + K)";
    b.innerHTML = `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg><span>Ir a…</span><kbd>${/Mac|iPhone|iPad/.test(navigator.platform || "") ? "⌘" : "Ctrl"} K</kbd>`;
    b.addEventListener("click", () => L.abrirPaleta());
    h.insertBefore(b, document.getElementById("btnRecargar"));
  }
  boton();
  // Los estilos de «Hoy», la paleta y el asistente se cargan desde aquí (así index.html no gana otra línea en su cabecera).
  { const l = document.createElement("link"); l.rel = "stylesheet"; l.href = "oficina-f2.css?v=1"; document.head.appendChild(l); }

  // ---------- Clientes: todo lo de una cuenta a la mano ----------
  // En el celular: arriba, un menú para saltar a una cuenta (antes había que bajar por todas las tarjetas), y «Nuevo cliente»
  // queda plegado en una línea hasta que se toca (ocupaba la primera pantalla entera).
  const pintarClientesAntes = pintarClientes;
  pintarClientes = async function () { await pintarClientesAntes(); try { salto(); } catch (e) { console.error(e); } };
  function salto() {
    const cuerpo = $("#cuerpo"); if (tab !== "cli" || PC() || !cuerpo.querySelector(".card.cli") || document.getElementById("f2Salto")) return;
    const hoy = new Date().toISOString().slice(0, 10), nota = (c) => (c.estado !== "activa" ? " · suspendida" : c.pagado_hasta && c.pagado_hasta < hoy ? " · pago vencido" : c.etapa === "alta" ? " · en alta" : c.etapa === "prueba" ? " · en prueba" : "");
    cuerpo.insertAdjacentHTML("afterbegin", `<label id="f2Salto">Ir a <select aria-label="Ir a una cuenta"><option value="">una cuenta… (${cuentas().length})</option>${cuentas().map((c) => `<option value="${esc(c.id)}">${esc(c.nombre + nota(c))}</option>`).join("")}</select></label>`);
  }
  document.addEventListener("change", (e) => { const s = e.target.closest("#f2Salto select"); if (s && s.value) { const id = s.value; s.value = ""; L.ir("cta", { cuenta: id }); } });
  document.addEventListener("click", async (e) => {
    const m = e.target.closest("#cuerpo > .card.nuevo > .marca"); if (m && !PC()) { m.parentNode.classList.toggle("f2-abierta"); return; }
    // (Computadora) En la pestaña «Enlaces» están ahora TODOS los enlaces de la cuenta: los del panel (los de siempre), el de
    // abrir su cuenta y el de alta. El de la cuenta se saca aquí con la misma acción de «Plan y pagos» (cuenta-cliente · acceso):
    // lo toca Matías y se muestra una sola vez, aquí mismo.
    const ac = e.target.closest("#cuerpo [data-f2-acceso]");
    if (ac) {
      const id = ac.dataset.f2Acceso, res = ac.closest(".f2-otros").querySelector("[data-f2-acceso-res]"); ac.disabled = true;
      try { const r = await cta({ accion: "acceso", empresa_id: id }); res.innerHTML = `<div class="enlace-alta"><b>Enlace personal de su cuenta</b> (se muestra una sola vez)<br>${esc(r.enlace)}<div class="enlaces"><button data-copiar="${esc(r.enlace)}">Copiar enlace</button></div></div>`; }
      catch (x) { toast("No se pudo: " + x.message); }
      ac.disabled = false; return;
    }
    const al = e.target.closest("#cuerpo [data-f2-alta]"); if (al) L.ir("cta_alta", { cuenta: al.dataset.f2Alta });
  });
  function otrosEnlaces() {
    const el = document.querySelector("#cuerpo [data-esc-enlaces]"); if (!el || !el.querySelector("h3") || el.querySelector(".f2-otros")) return;
    const id = el.dataset.escEnlaces, c = cuentas().find((y) => y.id === id); if (!c) return;
    const conAlta = !!document.querySelector(`#cuerpo [data-enlace="${css(id)}"]`);
    el.insertAdjacentHTML("beforeend", `<div class="f2-otros"><h3 class="esc-h">Los otros enlaces de esta cuenta</h3>
      <div class="acciones"><button type="button" class="btn" data-f2-acceso="${esc(id)}">Enlace para abrir su cuenta</button>${conAlta ? `<button type="button" class="btn" data-f2-alta="${esc(id)}">${c.etapa === "alta" ? "Nuevo enlace de alta" : "Enlace para revisar el alta"} (en Resumen)</button>` : ""}</div>
      <div data-f2-acceso-res></div><div class="esc-nota">El de la cuenta abre Mi cuenta sin correo; al sacarlo aparece en la lista de arriba y se muestra una sola vez.</div></div>`);
  }
  new MutationObserver(() => { if (PC() && tab === "cli") otrosEnlaces(); }).observe(document.getElementById("cuerpo"), { childList: true, subtree: true });
})();

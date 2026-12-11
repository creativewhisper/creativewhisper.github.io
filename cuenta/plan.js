/* Mi cuenta → Plan y consumo (MC1 · 10-dic-2026, pedido de Matías del 9-dic: «necesita mejor diseño»).
   Lo que el cliente quiere saber en 5 segundos: qué plan tiene, cuánto le queda (créditos, piezas, reels en video, respuestas
   por voz y espacio), cuándo se renueva y cuánto paga. Medidores sin párrafos; el historial, los planes y las facturas, plegados.
   Empresas y suscripción se ven distintas: en Empresas no hay autoservicio de pago (el plan es a medida y lo maneja el equipo).
   No inventa precios ni planes: todo sale de «plan» (cuenta-cliente: cli_planes, cli_plan_de, cli_creditos_mes, cli_almacenamiento).
   Los minutos de voz no se miden: se cuentan las respuestas por voz (cli_creditos_mes.por_tipo.respuesta_voz).
   Se carga antes de cuenta.js y usa sus funciones (api, llamados, botonesPlan, pagoTransferencia, abrirPaddle…) al abrir la pestaña.
   Los bloques nuevos van en español y en inglés aquí mismo (data-nt) y de usted si la cuenta lo pide; lo de antes (tablas,
   planes, pagos) sigue pasando por el diccionario de cuenta/en.js. */
"use strict";
const TP = {
  es: { tuPlan: "Tu plan", prueba: "Prueba gratuita", aMedida: "A medida", activo: "Activo", gracia: "Pago pendiente", termina: "Termina", pruebaFin: "Prueba terminada", diasPrueba: (n) => (n === 1 ? "Queda 1 día" : `Quedan ${n} días`),
    pagas: "Pagas", gratis: "Sin costo", alMes: (n) => `US$ ${n} al mes + IVA`, acordado: "Acordado con el equipo", seRenueva: "Se renueva", vigente: "Vigente hasta", terminaEl: "Termina el", creditosNuevos: "Créditos nuevos",
    creditos: "Créditos", quedanDe: (t) => `quedan de ${t} este mes`, usadosSinTope: "usados este mes · sin tope", espacio: "Espacio", de: (t) => `de ${t}`, sinTope: "usados · sin tope",
    piezas: "Piezas", piezasMas: "piezas más con tus créditos", piezasMes: "piezas este mes · sin tope", llevas: (n) => `llevas ${n} este mes`,
    reels: "Reels en video", reelsQuedan: (t) => `quedan de ${t} este mes`, reelsSinTope: "este mes · sin tope",
    voz: "Respuestas por voz", vozMas: "respuestas por voz más", vozMes: "este mes · sin tope", vozNo: "No incluidas en tu plan",
    verPlan: "Ver mi plan", mejorar: "Mejorar plan", extra: "Pedir créditos extra", hablar: "Hablar con el equipo", facturas: "Facturas",
    extraMsg: (e) => `Hola. Soy de ${e}. Quiero créditos extra este mes en Digital Whisper.`, hablarMsg: (e) => `Hola. Soy de ${e}. Quiero revisar mi plan Empresas de Digital Whisper.`,
    historial: "Historial de este mes", creditosMes: (n) => `${n} créditos`, planes: "Planes", planesTope: "Lo que incluye tu plan y los demás planes", elige: "Elige tu plan", pagos: "Pagos y facturas", nPagos: (n) => (n === 1 ? "1 pago" : `${n} pagos`), sinPagos: "sin pagos todavía",
    empresasNota: "Tu plan es a medida: el equipo de Creative Whisper lo maneja contigo." },
  en: { tuPlan: "Your plan", prueba: "Free trial", aMedida: "Custom", activo: "Active", gracia: "Payment pending", termina: "Ends", pruebaFin: "Trial ended", diasPrueba: (n) => (n === 1 ? "1 day left" : `${n} days left`),
    pagas: "You pay", gratis: "Free", alMes: (n) => `US$${n}/month + VAT`, acordado: "Agreed with the team", seRenueva: "Renews", vigente: "Valid until", terminaEl: "Ends on", creditosNuevos: "New credits",
    creditos: "Credits", quedanDe: (t) => `left of ${t} this month`, usadosSinTope: "used this month · no cap", espacio: "Storage", de: (t) => `of ${t}`, sinTope: "used · no cap",
    piezas: "Pieces", piezasMas: "more pieces with your credits", piezasMes: "pieces this month · no cap", llevas: (n) => `${n} so far this month`,
    reels: "Video reels", reelsQuedan: (t) => `left of ${t} this month`, reelsSinTope: "this month · no cap",
    voz: "Voice replies", vozMas: "more voice replies", vozMes: "this month · no cap", vozNo: "Not included in your plan",
    verPlan: "See my plan", mejorar: "Upgrade", extra: "Ask for extra credits", hablar: "Talk to the team", facturas: "Invoices",
    extraMsg: (e) => `Hi. I'm from ${e}. I'd like extra credits this month on Digital Whisper.`, hablarMsg: (e) => `Hi. I'm from ${e}. I'd like to review my Digital Whisper Empresas plan.`,
    historial: "This month's history", creditosMes: (n) => `${n} credits`, planes: "Plans", planesTope: "What your plan includes and the other plans", elige: "Choose your plan", pagos: "Payments and invoices", nPagos: (n) => (n === 1 ? "1 payment" : `${n} payments`), sinPagos: "no payments yet",
    empresasNota: "Your plan is custom: the Creative Whisper team manages it with you." },
};
let TP_UD = null;
const LP = () => { if (CWIdioma.idioma === "en") return TP.en; if (!window.Usted?.activo) return TP.es;
  if (!TP_UD) { TP_UD = {}; for (const [k, v] of Object.entries(TP.es)) TP_UD[k] = typeof v === "function" ? (...a) => Usted.de(v(...a)) : Usted.de(v);
    TP_UD.empresasNota = "Su plan es a medida: el equipo de Creative Whisper lo maneja con usted."; TP_UD.piezasMas = "piezas más con sus créditos"; TP_UD.vozNo = "No incluidas en su plan"; TP_UD.tuPlan = "Su plan"; TP_UD.pagas = "Paga"; }
  return TP_UD; };
const fechaCorta = (f) => { try { return new Date(String(f).length === 10 ? f + "T12:00:00" : f).toLocaleDateString(CWIdioma.loc(), { day: "numeric", month: "short", timeZone: "America/Guayaquil" }); } catch (e) { return String(f); } };

// Un medidor: el número grande es lo que queda (o lo usado, si no hay tope), con su barra.
function medidor(clave, titulo, grande, sub, pct, nivel, extra = "") {
  return `<div class="pl2-m ${nivel ? "n-" + esc(nivel) : ""}" data-medidor="${clave}"><span class="pl2-mt">${esc(titulo)}</span><b class="pl2-mg">${esc(grande)}</b><span class="pl2-ms">${esc(sub)}</span>
    ${pct == null ? "" : `<span class="pl2-bar" role="meter" aria-label="${esc(titulo)}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(pct)}"><i style="width:${Math.max(2, Math.min(100, pct))}%"></i></span>`}${extra}</div>`;
}
const nivelDe = (pctUsado) => (pctUsado >= 100 ? "tope" : pctUsado >= 80 ? "cerca" : "ok");

async function vPlan() {
  const s = $('section[data-v="plan"]');
  s.innerHTML = `<div class="tarjeta"><span class="cargando"></span>Calculando tu consumo…</div>`;
  let r; try { r = await api("plan"); } catch (x) { s.innerHTML = `${noCargo(x)}`; return; }
  const L = LP(), en = CWIdioma.idioma === "en";
  const c = r.consumo || {}, p = r.plan, a = r.almacenamiento || {}, dias = c.por_dia || [], max = Math.max(1, ...dias.map((d) => Number(d.creditos))), hoy = dias.length - 1;
  const peso = Object.fromEntries((r.tarifa || []).map((t) => [t.tipo, Number(t.creditos)]));
  const cant = (tipo) => Number((c.por_tipo || []).find((t) => t.tipo === tipo)?.cantidad || 0);
  const porCanal = Object.entries(c.por_canal || {}).sort((x, y) => y[1] - x[1]);
  const lector = D.usuario.rol === "lector", tope = planTope(r), prueba = enPrueba(p), lim = p?.limites || {};
  const empresas = p?.plan === "empresas" || (!!p && p.precio_mes_usd == null && !p.gratis && !prueba && tope);   // a medida: sin autoservicio de pago
  const ficha = (r.planes || []).find((x) => x.clave === p?.plan);
  const precio = p?.precio_mes_usd ?? ficha?.precio_mes_usd;
  const estado = !p ? "" : p.estado === "gracia" ? `<div class="c12 aviso mal" style="margin:0">No pudimos cobrar tu plan. Tienes hasta el ${esc(fecha(p.gracia_hasta))}; después pasa al plan gratis (no se borra nada).</div>` : p.cancelar_al_final ? `<div class="c12 aviso info" style="margin:0">Tu plan termina el ${esc(fecha(p.periodo_hasta))} y pasas al plan gratis. <a href="#" id="seguir">Quiero seguir con mi plan</a></div>` : p.plan_pedido ? (r.transferencia?.pendiente ? "" : `<div class="c12 aviso ok" style="margin:0">Pediste mejorar tu plan: el equipo te escribe hoy para activarlo.</div>`) : "";

  // Cabecera: el plan, su estado y tres datos (cuánto paga, cuándo se renueva, cuándo llegan créditos nuevos).
  const pastilla = !p ? "" : p.prueba_vencida ? `<span class="pastilla error">${esc(L.pruebaFin)}</span>` : prueba ? `<span class="pastilla pendiente">${esc(L.diasPrueba(Number(p.prueba_dias)))}</span>` : p.estado === "gracia" ? `<span class="pastilla error">${esc(L.gracia)}</span>` : `<span class="pastilla conectado">${esc(L.activo)}</span>`;
  const datos = [];
  if (p) datos.push([L.pagas, prueba || p.gratis ? L.gratis : precio != null ? L.alMes(num(precio)) : L.acordado, ""]);
  if (prueba && p.prueba_hasta) datos.push([L.termina, fecha(p.prueba_hasta), ""]);
  else if (p?.cancelar_al_final && p.periodo_hasta) datos.push([L.terminaEl, fecha(p.periodo_hasta), ""]);
  else if (p && (p.proximo_cobro || p.periodo_hasta)) datos.push([empresas ? L.vigente : L.seRenueva, fecha(p.proximo_cobro || p.periodo_hasta), p.metodo?.ultimos4 ? `${p.metodo.marca || "Tarjeta"} •••• ${p.metodo.ultimos4}` : ""]);
  if (c.reinicia) datos.push([L.creditosNuevos, fecha(c.reinicia), ""]);
  const nombre = prueba ? L.prueba : p?.nombre || r.plan_etiqueta || L.aMedida;

  // Medidores: lo que queda de cada cosa (o lo usado, si no tiene tope).
  const med = [];
  const conTope = c.total != null, restan = Number(c.restantes ?? (Number(c.total) - Number(c.usados))) || 0;
  med.push(conTope ? medidor("creditos", L.creditos, num(Math.max(0, restan)), L.quedanDe(num(c.total)), Number(c.total) > 0 ? Number(c.usados) / Number(c.total) * 100 : 100, nivelDe(Number(c.total) > 0 ? Number(c.usados) / Number(c.total) * 100 : 100))
    : medidor("creditos", L.creditos, num(c.usados), L.usadosSinTope, null, ""));
  const hechas = cant("pieza") + cant("historia") + cant("reel_voz");
  med.push(conTope ? medidor("piezas", L.piezas, num(Math.max(0, Math.floor(restan / (peso.pieza || 3)))), L.piezasMas, null, "", `<span class="pl2-ms">${esc(L.llevas(num(hechas)))}</span>`) : medidor("piezas", L.piezas, num(hechas), L.piezasMes, null, ""));
  if (lim.reels_video_mes != null) { const usados = cant("reel_video"), total = Number(lim.reels_video_mes);
    med.push(lim.reels_video_sin_tope ? medidor("reels", L.reels, num(usados), L.reelsSinTope, null, "") : medidor("reels", L.reels, num(Math.max(0, total - usados)), L.reelsQuedan(num(total)), total > 0 ? usados / total * 100 : 100, nivelDe(total > 0 ? usados / total * 100 : 100))); }
  if (lim.voz === false) med.push(`<div class="pl2-m apagado" data-medidor="voz"><span class="pl2-mt">${esc(L.voz)}</span><b class="pl2-mg">—</b><span class="pl2-ms">${esc(L.vozNo)}</span></div>`);
  else if (p) med.push(conTope ? medidor("voz", L.voz, num(Math.max(0, Math.floor(restan / (peso.respuesta_voz || 3)))), L.vozMas, null, "", `<span class="pl2-ms">${esc(L.llevas(num(cant("respuesta_voz"))))}</span>`) : medidor("voz", L.voz, num(cant("respuesta_voz")), L.vozMes, null, ""));
  med.push(a.limite_bytes == null ? medidor("espacio", L.espacio, mb(a.bytes || 0), L.sinTope, null, "") : medidor("espacio", L.espacio, mb(a.bytes || 0), L.de(mb(a.limite_bytes)), Number(a.limite_bytes) > 0 ? Number(a.bytes || 0) / Number(a.limite_bytes) * 100 : 100, nivelDe(Number(a.limite_bytes) > 0 ? Number(a.bytes || 0) / Number(a.limite_bytes) * 100 : 100)));

  // Acciones a la mano.
  const wa = (t) => `https://wa.me/593969235680?text=${encodeURIComponent(t)}`;
  const acc = [];
  if (p) acc.push(`<button class="btn chico oscuro" type="button" data-pl-abrir="planes">${esc(L.verPlan)}</button>`);
  if (p && !lector && !tope && !empresas) acc.push(`<button class="btn chico pri" type="button" data-planes>${esc(p.prueba_vencida ? L.elige : L.mejorar)}</button>`);
  if (p && !lector && conTope && !prueba && !tope) acc.push(`<a class="btn chico" target="_blank" rel="noopener" href="${esc(wa(L.extraMsg(D.cuenta.nombre)))}">${esc(L.extra)}</a>`);
  if (empresas && !lector) acc.push(`<a class="btn chico" target="_blank" rel="noopener" href="${esc(wa(L.hablarMsg(D.cuenta.nombre)))}">${esc(L.hablar)}</a>`);
  if (p) acc.push(`<button class="btn chico" type="button" data-pl-abrir="planFacturas">${esc(L.facturas)}</button>`);

  const abrirPlanes = prueba || !!p?.prueba_vencida || !!ss.get("cw-cuenta-planes");
  const pagos = r.pagos || [];
  s.innerHTML = `<div class="rejilla pl2">
    ${llamados({ ...D, plan: p, consumo: c, almacenamiento: a }).join("")}${estado}
    <div class="tarjeta c12 pl2-hero ${empresas ? "empresas" : ""}" id="planHero">
      <div class="pl2-cab" data-nt><div class="pl2-nombre"><p class="et">${esc(p ? L.tuPlan : L.aMedida)}</p><h1${prueba || !(p?.nombre || r.plan_etiqueta) ? "" : " data-nt"}>${esc(nombre)}</h1>${pastilla}</div>
        ${datos.length ? `<dl class="pl2-datos">${datos.map(([k, v, x]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd>${x ? `<small>${esc(x)}</small>` : ""}</div>`).join("")}</dl>` : ""}</div>
      ${empresas ? `<p class="ayuda pl2-nota" data-nt>${esc(L.empresasNota)}</p>` : ""}
      <div class="pl2-med" id="planMedidores" data-nt>${med.join("")}</div>
      ${ritmo(c).replace(/ ?<button[^>]*data-planes[^>]*>[^<]*<\/button>/, "")}
      ${acc.length ? `<div class="acciones pl2-acc" data-nt>${acc.join("")}</div>` : ""}
    </div>
    ${pagoTransferencia(r.transferencia)}
    <details class="tarjeta c12 pl2-det" id="planHistorial"><summary data-nt><span>${esc(L.historial)}</span><small>${esc(L.creditosMes(num(c.usados)))}</small></summary>
      <div class="pl2-hist"><div><h3>Este mes, día por día</h3>${dias.some((d) => Number(d.creditos) > 0) ? "" : `<p class="ayuda">Todavía no hay consumo este mes. Aquí vas a ver cuánto gasta tu asistente cada día.</p>`}<div class="dias" role="img" aria-label="Créditos por día">${dias.map((d, i) => `<i class="${i === hoy ? "hoy" : ""}" style="height:${Math.max(2, Math.round(Number(d.creditos) / max * 100))}%" title="${esc(fechaCorta(d.dia))}: ${num(d.creditos)}"></i>`).join("")}</div>
        ${c.total != null && c.proyeccion != null && Number(c.usados) > 0 ? `<p class="ayuda">A este ritmo cierras el mes en <b>${num(c.proyeccion)}</b> créditos${c.proyeccion > c.total ? ": no te va a alcanzar. Conviene mejorar tu plan." : "."}</p>` : ""}</div>
        <div><h3>En qué se fue</h3><table class="t"><tr><th>Qué</th><th class="n">Cuántas</th><th class="n">Créditos</th></tr>
          ${(c.por_tipo || []).filter((t) => Number(t.cantidad) > 0 || Number(t.creditos) > 0).map((t) => `<tr><td>${esc(NOMBRE_TIPO[t.tipo] || t.tipo)}</td><td class="n">${num(t.cantidad)}</td><td class="n">${num(t.creditos)}</td></tr>`).join("")}</table>
          <h3>Por canal</h3><table class="t">${porCanal.map(([k, v]) => `<tr><td>${esc(NOMBRE_CANAL[k] || k)}</td><td class="n">${num(v)}</td></tr>`).join("") || `<tr><td class="ayuda">Todavía sin respuestas este mes.</td></tr>`}</table>
          <p class="ayuda" style="margin-top:10px">1 crédito = 1 respuesta escrita de tu asistente. Una respuesta por voz gasta ${num(peso.respuesta_voz ?? 3)}, una pieza de contenido ${num(peso.pieza ?? 3)}, una historia ${num(peso.historia ?? 1)}, un reel con voz ${num(peso.reel_voz ?? 25)} y una tanda de ideas ${num(peso.ideas ?? 5)}. Escuchar y clasificar lo que te escriben no gasta.</p></div></div>
    </details>
    ${p ? `<details class="tarjeta c12 pl2-det" id="planes" ${abrirPlanes ? "open" : ""}><summary data-nt><span>${esc(prueba ? L.elige : tope ? L.planesTope : L.planes)}</span></summary>
      <p class="ayuda">${planTope(r) ? "Ya tienes el plan más completo. Si quieres cambiarlo, el equipo te ayuda." : (r.planes || []).length < (prueba ? 1 : 2) ? `Por ahora este es el plan disponible. Si necesitas más capacidad, cuéntale al equipo y te arman uno a tu medida: <a href="https://wa.me/593969235680" target="_blank" rel="noopener">escribir al equipo</a>.` : r.pagos_modo === "vivo" ? "Puedes cambiar cuando quieras. El cambio es inmediato." : r.paddle || r.transferencia?.activa ? "Elige tu plan y págalo aquí mismo." : "Elige el que te sirva: el equipo te escribe hoy para activarlo."}</p><div class="planes">${(r.planes || []).map((x) => `<div class="plan ${x.clave === p.plan ? "actual" : ""}" data-plan-tarjeta="${esc(x.clave)}"><b class="nombre" data-nt>${esc(x.nombre)}</b>
        <div class="precio">${x.gratis ? "Sin costo y sin tarjeta" : x.precio_mes_usd != null ? `US$ ${num(x.precio_mes_usd)} al mes + IVA` : x.precio_desde_usd != null ? (en ? `From US$${num(x.precio_desde_usd)}/month + setup` : `Desde US$ ${num(x.precio_desde_usd)} al mes + implementación`) : "Consulta con el equipo"}</div><ul>${(x.contratable === false ? ["Respuestas, canales y espacio a tu medida", "Varias sedes y marcas en una cuenta", "Acompañamiento del equipo de Creative Whisper"] : LIMITE(x.limites || {})).map((t) => `<li>✓ ${esc(t)}</li>`).join("")}</ul>
        ${x.clave === p.plan ? `<span class="pastilla conectado" style="margin:0">Tu plan</span>` : lector ? "" : x.contratable === false ? `<a class="btn chico" href="https://wa.me/593969235680?text=${encodeURIComponent((en ? "Hi, I would like to know more about the Empresas plan for " : "Hola, quiero conocer el plan Empresas para ") + (D.cuenta?.nombre || (en ? "my business" : "mi negocio")))}" target="_blank" rel="noopener">Hablemos</a>` : p.plan_pedido === x.clave && !(r.transferencia?.pendiente && p.estado !== "gracia" && x.clave === p.plan) ? `<span class="pastilla pendiente" style="margin:0">${r.transferencia?.pendiente ? "Pedido: falta tu pago" : "Pedido: el equipo te escribe hoy"}</span>` : botonesPlan(x, r, (r.planes || []).findIndex((y) => y.clave === x.clave) < (r.planes || []).findIndex((y) => y.clave === p.plan))}</div>`).join("")}</div>${notaLegalPlan(r)}<div id="planAviso"></div>
    </details>` : ""}
    ${p || pagos.length ? `<details class="tarjeta c12 pl2-det" id="planFacturas"><summary data-nt><span>${esc(L.pagos)}</span><small>${esc(pagos.length ? L.nPagos(pagos.length) : L.sinPagos)}</small></summary>
      <div class="pl2-fac"><div>${pagos.length ? `<table class="t"><tr><th>Fecha</th><th>Periodo</th><th class="n">Total</th><th>Factura</th></tr>${pagos.map((g) => `<tr><td>${esc(fechaCorta(g.confirmado || g.creado))}</td><td>${esc(fechaCorta(g.periodo_desde))} – ${esc(fechaCorta(g.periodo_hasta))}</td><td class="n">${g.estado === "aprobado" ? "US$ " + dinero(g.total_usd) : "No aprobado"}</td><td>${g.factura?.url ? `<a href="${esc(g.factura.url)}" target="_blank" rel="noopener">${esc(g.factura.numero || "Ver")}</a>` : esc(g.factura?.numero || (g.estado === "aprobado" ? (g.proveedor === "paddle" ? "Paddle (a tu correo)" : "En camino") : "—"))}</td></tr>`).join("")}</table>` : `<p class="ayuda">Todavía no hay pagos.</p>`}</div>
      ${p && D.usuario.rol === "dueno" && D.usuario.via === "sesion" ? `<div><h3>Datos para tu factura</h3><form id="fFac" autocomplete="off"><div class="fila"><div><label for="fRazon">Razón social</label><input id="fRazon" type="text" name="cw-razon" autocomplete="off" value="${esc(p.facturacion?.razon_social || "")}"></div><div><label for="fRuc">RUC o cédula</label><input id="fRuc" type="text" name="cw-ruc" inputmode="numeric" maxlength="13" autocomplete="off" value="${esc(p.facturacion?.ruc || "")}"></div></div>
        <label for="fCorreo2">Correo para la factura</label><input id="fCorreo2" type="email" name="cw-correo-factura" autocomplete="off" value="${esc(p.facturacion?.correo || D.usuario.correo || "")}"><label for="fDir">Dirección</label><input id="fDir" type="text" name="cw-dir-factura" autocomplete="off" value="${esc(p.facturacion?.direccion || "")}">
        <div class="aviso" id="facAviso" hidden></div><div class="acciones"><button class="btn" type="submit">Guardar</button></div></form></div>` : ""}</div>
    </details>` : ""}
  </div>`;
  if (ss.get("cw-cuenta-planes")) { ss.set("cw-cuenta-planes", null); $("#planes")?.scrollIntoView({ block: "start" }); }
  for (const b of $$("[data-pl-abrir]")) b.onclick = () => { const d = document.getElementById(b.dataset.plAbrir); if (!d) return; d.open = true; d.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth" }); d.querySelector("summary")?.focus({ preventScroll: true }); };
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
      if (x.pedido) { D = await api("inicio").catch(() => D); pintarMarco(); ss.set("cw-cuenta-planes", "1"); await vPlan(); $("#planAviso").innerHTML = `<div class="aviso ok" id="planPedido"><b>¡Recibido! El equipo te escribe hoy para activar tu plan.</b> Mientras tanto todo sigue funcionando.</div>`; $("#planAviso").scrollIntoView({ block: "center" }); return; }
      av.innerHTML = `<div class="aviso ok">${x.pedido ? "¡Recibido! El equipo te escribe hoy para activar tu plan." : x.cancelar_al_final ? `Listo: sigues con tu plan hasta el ${esc(fecha(x.hasta))} y después pasas al plan gratis. No se borra nada.` : "Ya tienes ese plan."}</div>`; }
    catch (x) { fin(); av.innerHTML = `<div class="aviso mal">${esc(CWError.texto(x))}</div>`; }
  };
  if ($("#fFac")) $("#fFac").onsubmit = async (e) => { e.preventDefault(); const av = $("#facAviso"); try { await api("facturacion_guardar", { razon_social: $("#fRazon").value, ruc: $("#fRuc").value, correo: $("#fCorreo2").value, direccion: $("#fDir").value }); av.className = "aviso ok"; av.textContent = "Guardado."; } catch (x) { av.className = "aviso mal"; av.textContent = CWError.texto(x); } av.hidden = false; };
}

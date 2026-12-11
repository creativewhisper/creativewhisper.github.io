// Oficina CW · «Hoy»: el inicio con lo que pide una decisión (F2 · 11-dic-2026, pedido de Matías del 9-dic).
//
// Una sola pantalla, un solo desplazamiento: lo que hoy está repartido entre Para ti, WhatsApp, Clientes → El producto,
// Clientes → Salud del servicio, Comentarios, Biblioteca → Competencia y Salud. Cada fila es una línea y un botón que lleva
// al lugar exacto (lugares.js). Aquí no se decide ni se cambia nada: solo se lee con las mismas funciones de siempre
// (sesión de admin) y se lleva. Si no hay nada, lo dice en una línea.
//
// La pestaña se agrega por código con data-f2-tab (no data-tab), para no cambiar la lista de secciones que ya existe.
// Otros módulos pueden sumar su bloque con OfiHoy.bloque(fn): fn() devuelve { titulo, filas: [{ color, t, s, boton, ir }] } o null.
// (Ahí va, cuando se retome, «Pagos a proveedores» de G1.)
(function () {
  "use strict";
  const L = window.OfiLugares; if (!L) return;   // sin lugares.js no hay a dónde llevar: la Oficina abre como siempre
  const H = (window.OfiHoy = { datos: null, extras: [], cargando: null });
  const INICIO = "cw-ofi-inicio";   // «hoy» (por defecto) o «para»: en qué pantalla abre la Oficina
  H.inicio = () => (leer(INICIO, "hoy") === "para" ? "para" : "hoy");
  H.bloque = (fn) => { H.extras.push(fn); };
  const seguro = (p) => Promise.resolve(p).then((x) => x, () => null);
  const hoyISO = () => new Date().toISOString().slice(0, 10);
  const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;

  // ---------- La pestaña ----------
  function boton() {
    const nav = document.querySelector("#vApp nav"); if (!nav || nav.querySelector("[data-f2-tab]")) return;
    const b = document.createElement("button"); b.type = "button"; b.dataset.f2Tab = "hoy"; b.textContent = "Hoy";
    nav.insertBefore(b, nav.querySelector("button[data-tab]"));
    b.addEventListener("click", () => irA("hoy"));
  }
  const activo = (si) => document.querySelector("#vApp nav [data-f2-tab]")?.classList.toggle("activo", si);

  // ---------- Los datos: lo mismo que ya leen las otras pestañas, en paralelo y sin que una falla tumbe a las demás ----------
  async function cargar() {
    const [, wa, avisos, cu, sa, pagos, sols, dw] = await Promise.all([
      seguro(cargarPara()),
      seguro(cargarChatsWa()),
      seguro(sb.from("avisos").select("telefono,motivo,creado_en").eq("resuelto", false).order("creado_en", { ascending: false })),
      seguro(llamarPanel({ accion: "cuentas" })),
      seguro(llamarOp({ accion: "salud" })),
      seguro(cta({ accion: "pagos_por_revisar" })),
      seguro(cta({ accion: "solicitudes" })),
      seguro(llamarOp({ accion: "salud_dw", dias: 14 })),
    ]);
    if (Array.isArray(cu?.cuentas)) cuentasCli = cu.cuentas;
    if (sa?.cuentas) saludTodo = sa;
    if (wa?.filas) L.chats = wa.filas;
    contador();
    const d = { wa, avisos: Array.isArray(avisos?.data) ? avisos.data : [], salud: sa, pagos: Array.isArray(pagos?.pagos) ? pagos.pagos : [],
      sols: (Array.isArray(sols?.solicitudes) ? sols.solicitudes : []).filter((x) => x.estado === "pendiente"), dw, competencia: null, extras: [] };
    H.datos = d;
    // Lo que tarda o es opcional llega después y solo repinta su bloque.
    seguro(competencia()).then((c) => { if (c && H.datos === d) { d.competencia = c; if (tab === "hoy") pintar(); } });
    Promise.all(H.extras.map((fn) => seguro(Promise.resolve().then(fn)))).then((xs) => { if (H.datos === d) { d.extras = xs.filter((x) => x && Array.isArray(x.filas) && x.filas.length); if (d.extras.length && tab === "hoy") pintar(); } });
    return d;
  }
  // El cierre de Competencia de la cuenta que abre Biblioteca → Competencia (la guardada o Álvarez Barba). Solo lectura.
  async function competencia() {
    const cs = typeof cuentasCli !== "undefined" ? cuentasCli : [], g = leer("cw-co-cuenta", "");
    const c = cs.find((x) => x.id === g) || cs.find((x) => x.slug === "alvarez-barba"); if (!c) return null;
    const r = await llamarPanel({ accion: "competencia_admin_ver", empresa_id: c.id });
    if (!r || !r.activo || !r.mes || !Array.isArray(r.competidores)) return null;
    const reales = r.competidores.filter((x) => !x.ejemplo);
    return { cuenta: c, mes: r.mes, cerrada: r.revision?.estado === "cerrada", revisados: reales.filter((x) => x.revisado).length, total: reales.length, puede: !!r.puede_cerrar, corriendo: r.trabajo?.estado === "corriendo" };
  }

  // ---------- Los bloques ----------
  const MES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
  function bloques(d) {
    const B = [], cs = typeof cuentasCli !== "undefined" ? cuentasCli : [];
    // 1 · Lo que el equipo espera de Matías (Para ti): primero lo de hoy.
    const solEnPara = new Set(pend.map((t) => t.tarjeta?.solicitud?.id).filter(Boolean));
    const deHoy = pend.filter((t) => t.tarjeta?.urgencia === "hoy"), resto = pend.filter((t) => t.tarjeta?.urgencia !== "hoy");
    // Una decisión simple (sin respuesta que mandar, comprobante, guía, archivo ni solicitud) se aprueba aquí con el mismo toque
    // que en su tarjeta. Las demás se abren: necesitan leerse o escribir algo.
    const simple = (t) => { const k = t.tarjeta || {}; return !(k.aviso || k.ig || k.pago || k.envio || k.rotulo || k.ajuste || k.solicitud || k.produccion); };
    const filaT = (t) => { const k = t.tarjeta?.tipo === "decision" ? t.tarjeta : null, m = marcaDe(t), pide = /^(Te necesito:|Para avanzar #)/.test(t.asunto) || k?.recomendacion === "hacer";
      return { color: m.color, etq: k?.urgencia === "hoy" ? "Hoy" : "", t: k?.resumen || t.asunto, s: `${m.nombre} · ${NOMBRES[t.de_agente] ?? t.de_agente}`, ir: () => L.irTarjeta(t.id),
        ...(simple(t) && !pide ? { boton: "Aprobar", hacer: (b) => aprobarAqui(t, b) } : { boton: "Abrir" }) }; };   // lo que pide un dato («Te necesito: …») se abre para escribirlo
    const vistas = [...deHoy, ...resto].slice(0, Math.max(4, deHoy.length));
    const para = { k: "para", titulo: "Te necesitan", cuenta: pend.length ? `${pend.length}${deHoy.length ? ` · ${deHoy.length} para hoy` : ""}` : "", filas: vistas.map(filaT),
      mas: pend.length > vistas.length ? { t: `Ver las ${pend.length} en Para ti`, ir: () => L.ir("para") } : null };
    // (N1) Los comentarios nuevos que los clientes le dejaron al asistente de Digital Whisper, si esa parte ya está publicada.
    const N1 = window.OfiN1;
    if (N1?.comNuevos) para.filas.push({ color: "var(--torote)", t: `${plural(N1.comNuevos, "comentario nuevo", "comentarios nuevos")} de clientes${N1.comErrores ? ` (${plural(N1.comErrores, "error", "errores")})` : ""}`, s: "Dudas, errores e ideas que anotó su asistente", boton: "Ver", ir: () => { if (N1.filtro) N1.filtro.estado = "nuevo"; return L.ir("com"); } });
    if (para.filas.length) B.push(para);
    // 2 · WhatsApp: los chats que el bot le pasó.
    const porTel = new Map(); for (const a of d.avisos) if (!porTel.has(a.telefono)) porTel.set(a.telefono, a);
    const chats = [...porTel.values()];
    if (chats.length) B.push({ k: "wa", titulo: "WhatsApp te necesita", cuenta: String(chats.length), filas: chats.slice(0, 5).map((a) => { const ch = d.wa?.filas?.find((x) => x.telefono === a.telefono), [marca, color] = marcaWa(ch?.marca); return { color, t: a.motivo || "El bot te pasó este chat", s: `${telVisible(a.telefono)} · ${marca}`, boton: "Abrir chat", ir: () => L.irChatWa(a.telefono) }; }),
      mas: chats.length > 5 ? { t: `Ver los ${chats.length} en WhatsApp`, ir: () => L.ir("wa") } : null });
    // 3 · Clientes: dinero primero, después lo que está fallando.
    const F = [], hoy = hoyISO(), saludDe = new Map((d.salud?.cuentas || []).map((x) => [x.empresa_id, x]));
    for (const g of d.pagos) F.push({ color: "var(--bataka)", etq: "Pago", t: `${g.cuenta}: ${usd(g.total)} por revisar`, s: `Plan ${g.plan}${g.comprobante ? " · ya subió el comprobante" : " · todavía sin comprobante"}`, boton: "Revisar", ir: () => L.ir("prod_pagos") });
    for (const s of d.sols) if (!solEnPara.has(s.id)) F.push({ color: "var(--bataka)", etq: "Prueba", t: `${s.negocio || s.nombre || "Alguien"} pide una prueba gratuita`, s: [s.vertical, s.correo].filter(Boolean).join(" · "), boton: "Decidir", ir: () => L.ir("prod_solicitudes") });
    for (const c of cs) {
      const s = saludDe.get(c.id), rojas = (s?.alertas || []).filter((a) => a.nivel === "alerta");
      if (rojas.length) F.push({ color: "var(--torote)", etq: plural(rojas.length, "alerta", "alertas"), t: `${c.nombre}: ${rojas[0].titulo}`, s: rojas.length > 1 ? `y ${rojas.length - 1} más · ${rojas[0].detalle || ""}` : rojas[0].detalle || "", boton: "Ver", ir: () => L.ir("cta_salud", { cuenta: c.id }) });
      else if (c.estado === "activa" && c.pagado_hasta && c.pagado_hasta < hoy) F.push({ color: "var(--torote)", etq: "Vencida", t: `${c.nombre}: la membresía venció el ${fechaCorta(c.pagado_hasta)}`, s: c.suspension_automatica ? "Se suspende sola a los 3 días de gracia" : "No se suspende sola", boton: "Ver", ir: () => L.ir("cta_pagado", { cuenta: c.id }) });
    }
    const suspendidas = cs.filter((c) => c.estado !== "activa"), avisosN = cs.filter((c) => { const s = saludDe.get(c.id); return s && s.nivel === "aviso"; }).length;
    if (F.length || suspendidas.length || avisosN) B.push({ k: "cli", titulo: "Clientes", cuenta: F.length ? String(F.length) : "", filas: F.slice(0, 8),
      nota: [suspendidas.length ? `${plural(suspendidas.length, "cuenta suspendida", "cuentas suspendidas")}: ${suspendidas.map((c) => c.nombre).slice(0, 3).join(", ")}` : "", avisosN ? `${plural(avisosN, "cuenta", "cuentas")} con avisos (no urgen)` : ""].filter(Boolean).join(" · "),
      mas: { t: "Ver todas las cuentas", ir: () => L.ir("cli") } });
    // 4 · El servicio: lo que la revisión diaria encontró.
    const av = Array.isArray(d.dw?.avisos) ? d.dw.avisos : [], plat = (d.salud?.plataforma?.alertas || []).filter((a) => a.nivel === "alerta");
    const S = [...plat.map((a) => ({ color: "var(--torote)", etq: "Plataforma", t: a.titulo, s: a.detalle || "", boton: "Ver", ir: () => L.ir("servicio") })),
      ...av.map((a) => ({ color: a.nivel === "alerta" ? "var(--torote)" : "var(--bataka)", etq: a.nivel === "alerta" ? "Alerta" : "Aviso", t: a.titulo, s: a.detalle || "", boton: "Ver", ir: () => L.ir(/higgsfield|claude|tope|gasto/i.test(a.clave || a.titulo) ? "salud_gasto" : "salud") }))];
    if (S.length) B.push({ k: "dw", titulo: "Digital Whisper", cuenta: String(S.length), filas: S.slice(0, 5) });
    // 5 · Lo del mes: el cierre de Competencia mientras siga abierto.
    const co = d.competencia;
    if (co && !co.cerrada) { const [y, m] = co.mes.split("-").map(Number);
      B.push({ k: "mes", titulo: "Este mes", cuenta: "", filas: [{ color: "var(--porthos)", etq: co.puede ? "Listo" : "", t: `Competencia de ${MES[m - 1]} · ${co.cuenta.nombre}: ${co.corriendo ? "se está cerrando" : co.puede ? "lista para cerrar" : `${co.revisados} de ${co.total} competidores revisados`}`, s: co.puede ? "Al cerrar se publica en Studio" : "Falta revisar para poder cerrar", boton: co.puede ? "Ir al cierre" : "Seguir", ir: () => { guardar("cw-co-cuenta", co.cuenta.id); return L.ir(co.puede ? "bib_cierre" : "bib_competencia"); } }] }); }
    for (const x of d.extras) B.push({ k: "extra", titulo: String(x.titulo || ""), cuenta: "", filas: x.filas.slice(0, 6) });
    return B;
  }

  function pintar() {
    const d = H.datos, c = $("#cuerpo"); if (!d || tab !== "hoy") return;
    const B = bloques(d), filas = B.flatMap((b) => b.filas); H.filas = filas;
    const fecha = new Date().toLocaleDateString("es-EC", { timeZone: "America/Guayaquil", weekday: "long", day: "numeric", month: "long" });
    let i = 0;
    c.innerHTML = `<div id="f2Hoy"><p class="f2-hoy-cab"><b>${esc(fecha.charAt(0).toUpperCase() + fecha.slice(1))}</b><span>${filas.length ? `${plural(filas.length, "cosa pide", "cosas piden")} tu decisión` : "Nada pide tu decisión"}</span></p>
      ${filas.length ? `<div class="f2-hoy-cols">${B.map((b) => `<section class="f2-blq" data-f2-blq="${b.k}"><h2>${esc(b.titulo)}${b.cuenta ? ` <span>${esc(b.cuenta)}</span>` : ""}</h2>
        ${b.filas.map((f) => `<div class="f2-fila" style="--color:${esc(f.color || "var(--cw-2)")}"><button type="button" class="f2-fila-tx" data-f2-ver="${i}"${f.hacer ? ` title="Abrir para ver el detalle"` : ""}><b>${f.etq ? `<i>${esc(f.etq)}</i>` : ""}${esc(f.t)}</b>${f.s ? `<span>${esc(f.s)}${f.hacer ? " · ver detalle ›" : ""}</span>` : ""}</button><button type="button" class="btn${f.hacer ? " pri" : ""}" data-f2-fila="${i++}">${esc(f.boton || "Abrir")}</button></div>`).join("")}
        ${b.nota ? `<p class="f2-nota">${esc(b.nota)}</p>` : ""}${b.mas ? `<button type="button" class="f2-mas" data-f2-mas="${B.indexOf(b)}">${esc(b.mas.t)} →</button>` : ""}</section>`).join("")}</div>`
        : `<div class="vacio"><b>Todo al día</b>Nadie espera nada de ti ahora. Para ir a cualquier lugar: <kbd>Ctrl</kbd> + <kbd>K</kbd> o la lupa de arriba.</div>`}
      </div>`;
    H.mas = B.map((b) => b.mas);
  }
  document.addEventListener("click", (e) => {
    if (tab !== "hoy") return;
    const v = e.target.closest("#f2Hoy [data-f2-ver]"); if (v) { H.filas?.[Number(v.dataset.f2Ver)]?.ir?.(); return; }
    const f = e.target.closest("#f2Hoy [data-f2-fila]"); if (f) { const x = H.filas?.[Number(f.dataset.f2Fila)]; if (x?.hacer) x.hacer(f); else x?.ir?.(); return; }
    const m = e.target.closest("#f2Hoy [data-f2-mas]"); if (m) H.mas?.[Number(m.dataset.f2Mas)]?.ir?.();
  });

  // Aprobar (o rechazar) una tarjeta sin abrirla: las dos mismas llamadas del botón de la tarjeta (decidir, en index.html).
  // La usan «Hoy» (el toque de Matías) y el asistente (después de su confirmación y de anotarlo).
  H.decidir = async function (id, estado) {
    const { error } = await sb.from("tablero_agentes").update({ estado }).eq("id", id); if (error) throw new Error(error.message);
    let aviso = "";
    if (estado === "aprobado") { try { const r = await llamarOficina({ accion: "ejecutar_aprobado", id, comentario: "" }); if (r.error) aviso = "Pero el equipo no pudo seguir: " + r.error; else if (r.trabajan?.length) aviso = r.trabajan.map((a) => NOMBRES[a] ?? a).join(", ") + " sigue con eso"; } catch (e) { aviso = "Quedó guardado, pero no pude avisar al equipo: " + e.message; } }
    pend = pend.filter((t) => t.id !== id); contador();
    return aviso;
  };
  async function aprobarAqui(t, boton) {
    boton.disabled = true;
    try { const aviso = await H.decidir(t.id, "aprobado"); toast(aviso ? "Listo · " + aviso : "Listo"); if (tab === "hoy") pintar(); }
    catch (e) { toast("No se pudo guardar: " + e.message); boton.disabled = false; }
  }

  // ---------- Navegación: «hoy» es una pestaña más; lo demás sigue por el irA de siempre ----------
  const irAntes = irA;
  irA = async function (t) {
    if (t !== "hoy") { activo(false); return irAntes(t); }
    tab = "hoy";
    document.querySelectorAll("#vApp nav button[data-tab]").forEach((b) => b.classList.remove("activo")); activo(true);
    for (const id of ["pieChat", "atajos", "filaAgentes"]) document.getElementById(id)?.classList.add("oculto");
    $("#titulo").textContent = "Hoy";
    if (!H.datos) $("#cuerpo").innerHTML = `<div class="vacio">Cargando…</div>`; else pintar();
    const yo = (H.cargando = cargar());
    try { await yo; } catch (e) { if (tab === "hoy") $("#cuerpo").innerHTML = `<div class="vacio">No pude cargar: ${esc(e.message)}</div>`; return; }
    if (tab === "hoy" && H.cargando === yo) pintar();
  };
  H.abrir = () => irA("hoy");
  H.resumen = () => (H.datos ? bloques(H.datos) : []);
  H.cargar = cargar;
  // Al volver a la ventana, «Hoy» se pone al día (las demás pestañas ya lo hacen en index.html).
  document.addEventListener("visibilitychange", () => { if (!document.hidden && tab === "hoy" && !$("#vApp").classList.contains("oculto")) irA("hoy"); });
  boton();
})();

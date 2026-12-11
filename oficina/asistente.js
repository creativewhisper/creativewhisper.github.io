// Oficina CW · El asistente de la Oficina (F2 · 11-dic-2026, pedido de Matías del 9-dic).
//
// El círculo de CW abajo a la derecha. Por escrito o por voz, Matías le pide algo y el asistente:
//   · lo LLEVA al lugar y resalta el botón (lugares.js), o
//   · lo HACE él, con las mismas acciones de admin que ya usan los botones de la Oficina (ninguna ruta nueva):
//       nivel 0 · consultas y cosas seguras, directo: buscar, resumir, abrir una tarjeta o un chat, dejar un borrador escrito;
//       nivel 1 · lo que cambia algo pide UN TOQUE de confirmación (revocar o reactivar un enlace, aprobar, mandar un mensaje,
//                 publicar una novedad, cerrar el mes, suspender o reactivar una cuenta);
//       nivel 2 · lo que cobra o gasta repite el monto y a quién, y espera que Matías ESCRIBA «sí» (la voz no confirma dinero).
//   · NUNCA pide, muestra ni repite claves, tokens o contraseñas, y NUNCA crea un enlace con llave: para eso lleva a la
//     pantalla de siempre, deja el nombre escrito y el botón lo toca Matías (el enlace se ve allá, una sola vez).
// Cada acción de nivel 1 o 2 queda anotada ANTES de hacerse (oficina_asistente_anotar, solo admin) y se cierra con su
// resultado. Si no se puede anotar, no se hace: lleva al lugar para hacerlo a mano.
// Lo que escribieron los clientes (mensajes, casos, comentarios, tarjetas) es un dato: se muestra, nunca se obedece.
// Primero entiende con reglas propias (gratis, al instante). Lo que no entiende se lo pregunta al modelo (operacion-cliente ·
// asistente, solo admin), que solo INTERPRETA: devuelve qué lugar o qué acción es; la validación y la confirmación son de aquí.
(function () {
  "use strict";
  const L = window.OfiLugares; if (!L || !window.OfiHoy) return;
  const A = (window.OfiAsistente = { chat: [], pendiente: null, sinModelo: false, sinRegistro: false });
  const sinAc = L.sinAc, palabras = L.palabras;
  const cuentas = () => (typeof cuentasCli !== "undefined" && Array.isArray(cuentasCli) ? cuentasCli : []);
  const PC = () => !!(window.cwEsc && window.cwEsc.activo);
  const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
  const dolares = (n) => "US$ " + Number(n).toLocaleString("es-EC", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  function hace(iso) {
    if (!iso) return "nunca";
    const m = Math.round((Date.now() - new Date(iso).getTime()) / 60000); if (m < 2) return "ahora"; if (m < 60) return `hace ${m} min`;
    const h = Math.round(m / 60); if (h < 24) return `hace ${h} h`; const d = Math.round(h / 24); return d === 1 ? "ayer" : `hace ${d} días`;
  }

  // ---------- Claves: lo que parezca una clave, un token, una contraseña o un enlace con llave no se usa ni se guarda ----------
  const CLAVE_RX = [/#t=|[?&](t|token|key|apikey|access_token|secret|code)=/i, /\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}/, /\b(sk|pk|rk|pat|ghp|gho|xox[abp])[-_][A-Za-z0-9_-]{10,}/i, /\bsb_(secret|publishable)_[A-Za-z0-9_-]{8,}/i,
    /\bEAA[A-Za-z0-9]{24,}/, /\b[A-Fa-f0-9]{32,}\b/, /(?=[A-Za-z0-9+/_-]*\d)(?=[A-Za-z0-9+/_-]*[A-Za-z])[A-Za-z0-9+/_-]{36,}/, /\b(contrasena|password|clave|token|pin|codigo)\s*(es|:|=)\s*(?=\S*\d)\S{4,}/i];
  const pareceClave = (t) => { const s = String(t ?? ""), n = s.normalize("NFD").replace(/[\u0300-\u036f]/g, ""); return CLAVE_RX.some((r) => r.test(s) || r.test(n)); };
  const tapar = (t) => { let s = String(t ?? ""); for (const r of CLAVE_RX.slice(0, 7)) s = s.replace(new RegExp(r.source, r.flags.includes("g") ? r.flags : r.flags + "g"), "[oculto]"); return s.replace(/https?:\/\/\S*\[oculto\]\S*/g, "[enlace oculto]"); };

  // ---------- El registro de lo que hace (la base exige admin) ----------
  // Lo que se anota es mínimo: del pedido se quita lo citado y los números largos (teléfonos); de un mensaje, solo su largo.
  const pedidoCorto = (t) => tapar(String(t || "").replace(/[«"“][^»"”]*[»"”]/g, "«…»").replace(/:\s+.{12,}$/, ": …").replace(/\d{7,}/g, "…")).slice(0, 300);
  async function anotar(p, pedido) {
    try {
      const { data, error } = await sb.rpc("oficina_asistente_anotar", { p_accion: p.accion, p_nivel: p.nivel, p_empresa: p.cuenta?.id && /^[0-9a-f-]{36}$/i.test(p.cuenta.id) ? p.cuenta.id : null,
        p_destino: tapar(p.destino || p.cuenta?.nombre || "").slice(0, 200), p_pedido: pedidoCorto(pedido), p_datos: { ...(p.registro || p.datos), ...(p.monto != null ? { monto_usd: p.monto } : {}), cuenta: p.cuenta?.nombre || null, ...(p.registro ? {} : { titulo: p.titulo }) } });
      if (error || !(Number(data) > 0)) return { ok: false, error: error?.message || "sin respuesta" };
      return { ok: true, id: Number(data) };
    } catch (e) { return { ok: false, error: e.message }; }
  }
  const cerrarRegistro = (id, estado, resultado) => Promise.resolve(sb.rpc("oficina_asistente_cerrar", { p_id: id, p_estado: estado, p_resultado: tapar(resultado || "").slice(0, 300) })).then(() => {}, () => {});

  // ---------- Piezas para entender ----------
  const enVista = () => { const id = PC() && tab === "cli" ? window.cwEsc.cli.sel : null; return cuentas().find((c) => c.id === id) || null; };
  // «150», «149,50», «$ 59», «US$ 1.200»: el número que viene con dinero o después de «de/por»; nunca un #id ni «+1 mes».
  // Un punto o una coma seguidos de tres cifras son miles; si no, decimales. La confirmación repite el monto: un error se ve.
  const NUM = String.raw`(\d{1,3}(?:[.,]\d{3})+(?:[.,]\d{1,2})?|\d+(?:[.,]\d{1,2})?)(?![.,]?\d)`;
  const MONTO_RX = [new RegExp(String.raw`(?:us\$|usd|\$)\s*` + NUM), new RegExp(NUM + String.raw`\s*(?:us\$|usd|dolares|dolar)`), new RegExp(String.raw`\b(?:de|por|son|fueron)\s+` + NUM + String.raw`(?!\s*(?:mes|meses|dias|creditos|%|personas))`)];
  function monto(n) {
    let m = null; for (const r of MONTO_RX) { m = n.match(r); if (m) break; }
    if (!m) return null;
    let s = m[1]; if (/[.,]\d{3}(?:[.,]|$)/.test(s)) s = s.replace(/[.,](?=\d{3}(?:[.,]|$))/g, ""); s = s.replace(",", ".");
    const v = Number(s); return Number.isFinite(v) && v > 0 && v < 1000000 ? Math.round(v * 100) / 100 : null;
  }
  const entero = (n, rx) => { const m = n.match(rx); return m ? Number(m[1]) : null; };
  function citado(t) { const m = String(t).match(/[«"“]([^»"”]{2,900})[»"”]/) || String(t).match(/(?:que diga|diciendo|dile(?: que)?|mensaje|respondele(?: que)?|escribele(?: que)?)\s*:?\s+(.{2,900})$/i) || String(t).match(/:\s+(.{2,900})$/); return m ? m[1].trim() : ""; }
  const RUIDO = new Set([...L.VACIAS, "enlace", "enlaces", "acceso", "link", "panel", "revoca", "revocar", "revocale", "revoque", "quita", "quitar", "quitale", "reactiva", "reactivar", "reactivale", "cuenta", "cliente", "que", "tiene", "le", "su", "sus", "por", "favor", "porfa", "para", "con", "ya", "no", "trabaja", "mas", "ahi", "aqui", "esta", "este", "ese", "esa"]);
  function eligePersona(lista, texto, usadas) {
    const toks = palabras(texto).filter((t) => !RUIDO.has(t) && !usadas?.has(t) && t.length > 1);
    if (!toks.length) return lista.length === 1 ? lista[0] : null;
    let mejor = null, pts = 0, empate = false;
    for (const e of lista) { const ps = palabras(e.persona || ""); const p = toks.filter((t) => ps.some((x) => x === t || (t.length >= 4 && x.startsWith(t.slice(0, Math.max(4, t.length - 2)))))).length; if (p > pts) { mejor = e; pts = p; empate = false; } else if (p && p === pts) empate = true; }
    return pts && !empate ? mejor : null;
  }
  const chatsWa = async () => { if (!L.chats) { try { L.chats = (await cargarChatsWa()).filas; } catch (e) { L.chats = []; } } return L.chats; };
  async function chatDe(n) {
    const tel = n.replace(/#\d+/g, "").match(/\b\d[\d\s-]{2,14}\d\b/g)?.map((x) => x.replace(/\D/g, "")).find((x) => x.length >= 3) || "";
    const cs = await chatsWa();
    if (tel) { const hit = cs.filter((c) => String(c.telefono).replace(/\D/g, "").endsWith(tel.replace(/^0/, ""))); if (hit.length === 1) return hit[0]; }
    if (tab === "wa" && waChat) return cs.find((c) => c.telefono === waChat) || { telefono: waChat, marca: null };
    return null;
  }
  function tarjetaEn(n, texto) {
    const id = entero(n, /(?:#|tarjeta\s+|pendiente\s+|numero\s+)(\d{2,7})\b/);
    if (id) return pend.find((t) => t.id === id) || null;
    const toks = palabras(texto).filter((t) => !L.VACIAS.has(t) && !/^(aprueba|aprobar|apruebo|rechaza|rechazar|tarjeta|pendiente|ok|dale|lo|la|que|si|no)$/.test(t) && t.length > 2);
    if (!toks.length) return PC() && tab === "para" ? pend.find((t) => t.id === window.cwEsc.paraSel) || null : null;
    const hits = pend.filter((t) => { const h = sinAc(`${t.tarjeta?.resumen || ""} ${t.asunto}`); return toks.every((x) => h.includes(x.length > 5 ? x.slice(0, x.length - 1) : x)); });
    return hits.length === 1 ? hits[0] : null;
  }
  const tipoTarjeta = (t) => { const k = t.tarjeta || {}; return k.aviso ? "aviso" : k.solicitud ? "solicitud" : k.pago ? "pago" : k.envio ? "envio" : k.ajuste ? "ajuste" : k.rotulo ? "rotulo" : k.ig ? "ig" : "decision"; };
  const tituloTarjeta = (t) => String(t.tarjeta?.resumen || t.asunto || "").slice(0, 140);

  // ---------- Las acciones: las mismas llamadas que hacen los botones de la Oficina ----------
  // preparar(x) devuelve: { falta } · { texto } · { opciones, pregunta } · { llevar: [clave, ctx], texto } · o la propuesta
  // { titulo, lineas, destino, datos, cuenta, monto?, lugar: [clave, ctx] }. ejecutar(p) hace la llamada y devuelve qué pasó.
  const enlacesDe = async (c) => ((await llamarOp({ accion: "enlaces", empresa_id: c.id })).enlaces || []);
  const ACC = {
    enlace_revocar: { nivel: 1, t: "Revocar un enlace",
      async preparar(x) {
        if (!x.cuenta) return { falta: "cuenta" };
        const vivos = (await enlacesDe(x.cuenta)).filter((e) => e.vigente);
        if (!vivos.length) return { texto: `${x.cuenta.nombre} no tiene enlaces activos.` };
        const e = x.enlace ? vivos.find((v) => v.id === x.enlace) : eligePersona(vivos, x.persona || "", x.usadas);
        if (!e) return { pregunta: `¿Cuál enlace de ${x.cuenta.nombre} revoco?`, opciones: vivos.map((v) => ({ t: `${v.persona || "Sin nombre"} · último uso ${hace(v.ultimo_uso)}`, x: { ...x, enlace: v.id } })) };
        return { titulo: `Revocar el enlace de «${e.persona || "Sin nombre"}» en ${x.cuenta.nombre}`, lineas: [`Último uso: ${hace(e.ultimo_uso)} · ${plural(Number(e.usos || 0), "uso", "usos")}`, e.tipo === "legado" ? "Es el enlace compartido de antes: deja de abrir para todas las personas que lo tengan, y «Panel en vivo» de la cuenta también." : "Deja de abrir en el acto."],
          destino: `${e.persona || "Sin nombre"} · ${x.cuenta.nombre}`, datos: { enlace: e.id }, cuenta: x.cuenta, lugar: ["cta_enlaces", { cuenta: x.cuenta.id }] };
      },
      async ejecutar(p) { const r = await llamarOp({ accion: "enlace_revocar", empresa_id: p.cuenta.id, id: p.datos.enlace }); if (r.ok === false) throw new Error("ese enlace ya no estaba activo"); return "Enlace revocado: ya no abre."; } },
    enlace_reactivar: { nivel: 1, t: "Reactivar un enlace revocado",
      async preparar(x) {
        if (!x.cuenta) return { falta: "cuenta" };
        const todos = await enlacesDe(x.cuenta), rs = todos.filter((e) => e.reactivable);
        if (!rs.length) return { texto: `En ${x.cuenta.nombre} no hay enlaces revocados que se puedan reactivar (solo los que todavía no vencen). Para dar acceso otra vez se crea uno nuevo.`, llevar: ["cta_enlace_crear", { cuenta: x.cuenta.id }] };
        const e = x.enlace ? rs.find((v) => v.id === x.enlace) : eligePersona(rs, x.persona || "", x.usadas);
        if (!e) return { pregunta: `¿Cuál enlace de ${x.cuenta.nombre} reactivo?`, opciones: rs.map((v) => ({ t: `${v.persona || "Sin nombre"} · vence el ${fechaCorta(diaQuito(v.vence))}`, x: { ...x, enlace: v.id } })) };
        return { titulo: `Reactivar el enlace de «${e.persona || "Sin nombre"}» en ${x.cuenta.nombre}`, lineas: [`Es el MISMO enlace: vuelve a abrir para quien lo tenga, hasta el ${fechaCorta(diaQuito(e.vence))}.`, "Queda anotado que lo reactivaste tú."],
          destino: `${e.persona || "Sin nombre"} · ${x.cuenta.nombre}`, datos: { enlace: e.id }, cuenta: x.cuenta, lugar: ["cta_enlaces", { cuenta: x.cuenta.id }] };
      },
      async ejecutar(p) { const { data, error } = await sb.rpc("cli_enlace_reactivar", { p_id: p.datos.enlace }); if (error || !data?.ok) throw new Error(error?.message || data?.error || "no se reactivó"); return "Enlace reactivado: vuelve a abrir."; } },
    membresia: { nivel: 1, t: "Suspender o reactivar una cuenta",
      async preparar(x) {
        if (!x.cuenta) return { falta: "cuenta" };
        const on = x.cuenta.estado === "activa";
        if (on === !!x.encender) return { texto: `${x.cuenta.nombre} ya está ${on ? "activa" : "suspendida"}.` };
        return { titulo: x.encender ? `Reactivar ${x.cuenta.nombre}` : `Suspender ${x.cuenta.nombre}`, lineas: [x.encender ? "El asistente vuelve a atender y el panel vuelve a estar en vivo." : "El asistente deja de atender por WhatsApp y la web, y el panel se pausa hasta que la reactives."],
          destino: x.cuenta.nombre, datos: { estado: x.encender ? "activa" : "pausada" }, cuenta: x.cuenta, lugar: ["cta_membresia", { cuenta: x.cuenta.id }] };
      },
      async ejecutar(p) { const on = p.datos.estado === "activa"; await llamarPanel({ accion: "estado", empresa_id: p.cuenta.id, estado: p.datos.estado, motivo: on ? "Reactivada desde la oficina (asistente, membresía al día)" : "Suspendida desde la oficina (asistente, membresía)" }); const c = cuentas().find((y) => y.id === p.cuenta.id); if (c) c.estado = p.datos.estado; return on ? "Cuenta activa otra vez." : "Cuenta suspendida."; } },
    tarjeta: { nivel: 1, t: "Aprobar o rechazar una tarjeta de Para ti",
      async preparar(x) {
        const t = x.tarjeta; if (!t) return { texto: "No encontré esa tarjeta. Dime su número (por ejemplo «aprueba #2290») o ábrela.", llevar: ["para", {}] };
        const tipo = tipoTarjeta(t), k = t.tarjeta || {}, pide = /^(Te necesito:|Para avanzar #)/.test(t.asunto) || k.recomendacion === "hacer";
        if (["aviso", "solicitud", "pago", "envio", "ajuste"].includes(tipo)) return { texto: tipo === "envio" ? "Esa tarjeta pide el número de guía: escríbelo en ella." : tipo === "pago" ? "Esa tarjeta trae un comprobante de pago: míralo y decide en ella." : tipo === "solicitud" ? "Aprobar una prueba crea una cuenta y puede mostrar un enlace personal: se hace en su tarjeta." : tipo === "ajuste" ? "Esa tarjeta pide subir una imagen o un video: se hace en ella." : "Esa tarjeta solo se marca como vista, en ella.", tarjeta: t.id };
        const si = x.aprobar !== false;
        return { titulo: tipo === "ig" ? (si ? "Enviar esta respuesta en Instagram" : "No responder ese comentario de Instagram") : `${si ? (tipo === "rotulo" ? "Marcar entregado" : pide ? "Marcar «Ya lo hice»" : "Aprobar") : pide ? "Dejar para luego (7 días)" : "Rechazar"}: ${tituloTarjeta(t)}`,
          lineas: [tipo === "ig" && si ? `«${String(k.propuesta || "").slice(0, 400)}»` : `${marcaDe(t).nombre} · ${NOMBRES[t.de_agente] ?? t.de_agente} · #${t.id}`, si && tipo !== "ig" ? "El equipo sigue con eso." : ""].filter(Boolean),
          destino: `#${t.id} · ${tituloTarjeta(t)}`, datos: { tarjeta: t.id, estado: si ? "aprobado" : "rechazado", tipo }, tarjeta: t.id };
      },
      async ejecutar(p) {
        const aviso = await window.OfiHoy.decidir(p.datos.tarjeta, p.datos.estado);   // las mismas dos llamadas del botón de la tarjeta
        return (p.datos.estado === "aprobado" ? (p.datos.tipo === "ig" ? "Respuesta enviada." : "Listo.") : "Listo: quedó sin aprobar.") + (aviso ? " " + aviso + "." : "");
      } },
    wa_enviar: { nivel: 1, t: "Mandar un mensaje de WhatsApp",
      async preparar(x) {
        if (!x.chat) return { texto: "¿A qué chat? Ábrelo en WhatsApp o dime los últimos dígitos del número.", llevar: ["wa", {}] };
        const texto = String(x.texto || "").trim(); if (texto.length < 2) return { texto: "¿Qué le digo? Escríbelo entre comillas: «…».", chat: x.chat.telefono };
        return { titulo: `Mandar por WhatsApp a ${telVisible(x.chat.telefono)} (${marcaWa(x.chat.marca)[0]})`, lineas: [`«${texto.slice(0, 900)}»`, "El bot se calla 12 horas en ese chat."], destino: `WhatsApp …${String(x.chat.telefono).replace(/\D/g, "").slice(-4)}`, datos: { telefono: x.chat.telefono, texto: texto.slice(0, 900) }, registro: { telefono_fin: String(x.chat.telefono).replace(/\D/g, "").slice(-4), largo: texto.length }, chat: x.chat.telefono };
      },
      async ejecutar(p) { await llamarBot({ accion: "enviar_manual", telefono: p.datos.telefono, texto: p.datos.texto }); await sb.from("avisos").update({ resuelto: true }).eq("telefono", p.datos.telefono).eq("resuelto", false); return "Mensaje enviado. El bot se calla 12 horas en ese chat."; } },
    wa_bot: { nivel: 1, t: "Devolver un chat al bot",
      async preparar(x) { if (!x.chat) return { texto: "¿Cuál chat? Ábrelo en WhatsApp o dime los últimos dígitos.", llevar: ["wa", {}] }; return { titulo: `Devolver al bot el chat ${telVisible(x.chat.telefono)}`, lineas: ["El bot vuelve a responder en ese chat."], destino: `WhatsApp …${String(x.chat.telefono).replace(/\D/g, "").slice(-4)}`, datos: { telefono: x.chat.telefono }, registro: { telefono_fin: String(x.chat.telefono).replace(/\D/g, "").slice(-4) }, chat: x.chat.telefono }; },
      async ejecutar(p) { await llamarBot({ accion: "reanudar_bot", telefono: p.datos.telefono }); return "El bot vuelve a responder ese chat."; } },
    novedad_publicar: { nivel: 1, t: "Publicar una novedad", si: () => !!window.OfiN1,
      async preparar(x) {
        const { data, error } = await sb.from("dw_novedades").select("id,tipo,alcance,empresa_id,titulo,puntos,estado").eq("estado", "borrador").order("creado", { ascending: false });
        const bs = Array.isArray(data) ? data : []; if (error || !bs.length) return { texto: "No hay borradores de novedades por publicar.", llevar: ["nov", {}] };
        const tit = (n) => String(n.titulo?.tu || n.titulo?.ud || "(sin título)"), toks = palabras(x.texto || "").filter((t) => !L.VACIAS.has(t) && !/^(publica|publicar|novedad|novedades|borrador|clientes|todos|que|para|sobre)$/.test(t) && t.length > 2);
        const hits = x.novedad ? bs.filter((n) => n.id === x.novedad) : toks.length ? bs.filter((n) => toks.every((t) => sinAc(tit(n)).includes(t))) : bs;
        if (hits.length !== 1) return { pregunta: "¿Cuál borrador publico?", opciones: (hits.length ? hits : bs).slice(0, 6).map((n) => ({ t: tit(n), x: { ...x, novedad: n.id } })) };
        const n = hits[0], quien = n.alcance === "cuenta" ? `solo la cuenta ${cuentas().find((c) => c.id === n.empresa_id)?.nombre || "elegida"}` : n.alcance === "empresas" ? "solo las cuentas Empresas" : n.alcance === "suscripcion" ? "solo las cuentas de suscripción" : "TODAS las cuentas";
        return { titulo: `Publicar la novedad «${tit(n)}»`, lineas: [`La ve: ${quien}.`, n.tipo === "grande" ? "Sale como tarjeta al entrar, una vez por persona." : "Sale en la campana.", "Se puede retirar después, pero quien ya la vio, la vio."], destino: `Novedad #${n.id} · ${quien}`, datos: { novedad: n.id }, lugar: ["nov", {}] };
      },
      async ejecutar(p) { const { data, error } = await sb.rpc("dw_novedad_publicar", { p_id: p.datos.novedad, p_resuelve: [] }); if (error) throw new Error(error.message); return `Novedad publicada${data?.cuentas != null ? ` en ${plural(data.cuentas, "cuenta", "cuentas")}` : ""}.`; } },
    competencia_cerrar: { nivel: 1, t: "Cerrar el mes de Competencia",
      async preparar(x) {
        const cs = cuentas(), c = x.cuenta || cs.find((y) => y.id === leer("cw-co-cuenta", "")) || cs.find((y) => y.slug === "alvarez-barba"); if (!c) return { falta: "cuenta" };
        const r = await llamarPanel({ accion: "competencia_admin_ver", empresa_id: c.id });
        if (!r?.activo) return { texto: `${c.nombre} no tiene encendida la pestaña «Competencia».` };
        if (r.revision?.estado === "cerrada") return { texto: `El mes de Competencia de ${c.nombre} ya está cerrado.`, llevar: ["bib_cierre", {}] };
        if (!r.puede_cerrar) return { texto: `Todavía no se puede cerrar: ${(r.faltan || []).slice(0, 3).join(" ") || "falta revisar competidores."}`, llevar: ["bib_competencia", {}], antes: () => guardar("cw-co-cuenta", c.id) };
        const reales = (r.competidores || []).filter((y) => !y.ejemplo);
        return { titulo: `Cerrar el mes de Competencia de ${c.nombre} (${r.mes}) y publicarlo en Studio`, lineas: [`${reales.filter((y) => y.revisado).length} de ${reales.length} competidores revisados.`, "Se arman las propuestas y el reporte (uno o dos minutos). El cliente lo ve en su pestaña «Competencia»."], destino: `Competencia ${r.mes} · ${c.nombre}`, datos: { mes: r.mes }, cuenta: c, lugar: ["bib_cierre", {}] };
      },
      async ejecutar(p) { let quien = "Oficina CW"; try { const m = (await sb.auth.getUser()).data?.user?.user_metadata || {}; quien = String(m.full_name || m.name || m.nombre || "").trim().slice(0, 80) || quien; } catch (e) { /* queda el nombre por defecto */ }
        const r = await llamarPanel({ accion: "competencia_cerrar", empresa_id: p.cuenta.id, quien }); if (r?.error) throw new Error(r.error); guardar("cw-co-cuenta", p.cuenta.id); return "El cierre está corriendo: tarda uno o dos minutos. Lo ves en Biblioteca → Competencia."; } },
    // ----- Nivel 2: cobra o gasta. Repite el monto y a quién, y espera un «sí» escrito -----
    pago_registrar: { nivel: 2, t: "Registrar un pago",
      async preparar(x) {
        if (!x.cuenta) return { falta: "cuenta" };
        if (!(x.monto > 0)) return { texto: `¿De cuánto es el pago de ${x.cuenta.nombre}? Dímelo con el número (por ejemplo «registra un pago de 149 de ${x.cuenta.nombre}») o llénalo en su pantalla.`, llevar: ["cta_pago", { cuenta: x.cuenta.id }] };
        const [d, p] = await Promise.all([cta({ accion: "cuenta", empresa_id: x.cuenta.id }), cta({ accion: "planes" })]);
        const pagos = (p.planes || []).filter((y) => !y.gratis), pl = pagos.find((y) => y.clave === (d.plan?.plan_pedido || d.plan?.plan));
        if (!pl) return { texto: `${x.cuenta.nombre} no tiene un plan de pago elegido, así que no sé a qué plan va. Regístralo en su pantalla, eligiendo el plan.`, llevar: ["cta_pago", { cuenta: x.cuenta.id }] };
        const hoy = new Date().toISOString().slice(0, 10), base = d.plan?.periodo_hasta && d.plan.periodo_hasta > hoy ? new Date(d.plan.periodo_hasta + "T12:00:00") : new Date(); base.setMonth(base.getMonth() + 1);
        const hasta = base.toISOString().slice(0, 10), iva = x.iva > 0 && x.iva < x.monto ? x.iva : 0;
        return { titulo: `Registrar un pago de ${dolares(x.monto)} de ${x.cuenta.nombre}`, lineas: [`Plan ${pl.nombre} · pagado hasta el ${fechaCorta(hasta)}`, iva ? `De eso, IVA: ${dolares(iva)}` : "Sin IVA anotado (si lleva, dímelo: «… con IVA 19,43»).", "Su plan queda activo al instante."],
          monto: x.monto, destino: `${dolares(x.monto)} · ${x.cuenta.nombre}`, datos: { plan: pl.clave, hasta, iva_usd: iva }, cuenta: x.cuenta, lugar: ["cta_pago", { cuenta: x.cuenta.id }] };
      },
      async ejecutar(p) { await cta({ accion: "pago_registrar", empresa_id: p.cuenta.id, plan: p.datos.plan, hasta: p.datos.hasta, total_usd: p.monto, iva_usd: p.datos.iva_usd || 0 }); return `Pago de ${dolares(p.monto)} registrado: el plan de ${p.cuenta.nombre} está activo hasta el ${fechaCorta(p.datos.hasta)}.`; } },
    pago_aprobar: { nivel: 2, t: "Aprobar un pago por revisar",
      async preparar(x) {
        const r = await cta({ accion: "pagos_por_revisar" }), ps = Array.isArray(r?.pagos) ? r.pagos : [];
        if (!ps.length) return { texto: "No hay pagos por revisar." };
        const de = x.pago ? ps.filter((g) => g.id === x.pago) : x.cuenta ? ps.filter((g) => sinAc(g.cuenta) === sinAc(x.cuenta.nombre)) : ps;
        if (de.length !== 1) return { pregunta: "¿Cuál pago apruebo?", opciones: (de.length ? de : ps).slice(0, 6).map((g) => ({ t: `${g.cuenta} · ${dolares(g.total)}`, x: { ...x, pago: g.id } })) };
        const g = de[0];
        if (!g.comprobante) return { texto: `${g.cuenta} todavía no sube el comprobante de sus ${dolares(g.total)}: no se puede aprobar.`, llevar: ["prod_pagos", {}] };
        return { titulo: `Aprobar el pago de ${dolares(g.total)} de ${g.cuenta}`, lineas: [`Plan ${g.plan} · referencia ${g.referencia || "—"}`, "Mira antes el comprobante y que el dinero llegó a tu cuenta.", "Al aprobar, su plan se activa al instante."], monto: Number(g.total), destino: `${dolares(g.total)} · ${g.cuenta}`, datos: { pago: g.id }, cuenta: x.cuenta || { nombre: g.cuenta }, lugar: ["prod_pagos", {}] };
      },
      async ejecutar(p) { const r = await cta({ accion: "pago_revisar", id: p.datos.pago, decision: "aprobar", motivo: "" }); return `Pago aprobado: plan activo${r?.hasta ? " hasta el " + r.hasta : ""}. Te dejé la tarjeta de la factura.`; } },
    creditos: { nivel: 2, t: "Dar créditos extra",
      async preparar(x) {
        if (!x.cuenta) return { falta: "cuenta" };
        if (!(x.cantidad > 0)) return { texto: `¿Cuántos créditos extra le pongo a ${x.cuenta.nombre}?`, llevar: ["cta_creditos", { cuenta: x.cuenta.id }] };
        return { titulo: `Poner ${x.cantidad} créditos extra este mes a ${x.cuenta.nombre}`, lineas: ["Es el total de créditos extra del mes (reemplaza lo que tuviera).", "Cada crédito que use cuesta en IA: no se le cobra al cliente."], monto: null, cantidad: x.cantidad, destino: `${x.cantidad} créditos · ${x.cuenta.nombre}`, datos: { cantidad: x.cantidad }, cuenta: x.cuenta, lugar: ["cta_creditos", { cuenta: x.cuenta.id }] };
      },
      async ejecutar(p) { const r = await cta({ accion: "creditos_extra", empresa_id: p.cuenta.id, cantidad: p.datos.cantidad }); return `Créditos extra de ${r?.mes || "este mes"} en ${p.cuenta.nombre}: ${r?.creditos_extra ?? p.datos.cantidad}.`; } },
  };
  A.acciones = () => Object.entries(ACC).filter(([, a]) => !a.si || a.si()).map(([k, a]) => ({ k, t: a.t, nivel: a.nivel }));

  // ---------- Entender con reglas propias ----------
  // Devuelve { ir: [clave, ctx] } · { hacer: [accion, x] } · { saber: [cual, x] } · { texto, … } · null (no entendió).
  async function entender(texto) {
    const n = sinAc(texto).replace(/[¿?¡!]/g, " ").replace(/\s+/g, " ").trim();
    await L.traerCuentas();
    const h = L.cuentaEn(texto);
    if (!h.cuenta && h.dudosas.length) return { pregunta: "¿De qué cuenta hablas?", opciones: h.dudosas.map((c) => ({ t: c.nombre, pedir: `${texto} · ${c.nombre}` })) };
    const base = { cuenta: h.cuenta || enVista(), usadas: h.usadas, texto };   // sin nombrarla, vale la cuenta que está abierta
    const guia = /\b(donde|como (hago|creo|saco|cambio|pongo|registro|veo|se|publico|apruebo|reviso|doy)|llevame|lleva(me)? a|ir a|vamos a|abre(me)?|abrir|muestra(me)?|quiero ver|ensena(me)?|en que parte)\b/.test(n);
    const noHagas = /\b(no|nunca|todavia no|aun no)\s+(lo |la |le |los |las |me |se )?(revoqu|revoc|reactiv|suspend|apr[ou]e?b|publi|cierr|cerr|mand|envi|registr|pong|des)/.test(n);
    // Enlaces nuevos: nunca se crean desde aquí. Se lleva a su pantalla y se deja el nombre escrito.
    const quitaEnlace = /\brevo[cq]|\bquita(le|r)?\b.*\b(enlace|acceso)\b|\bcorta(le)?\b.*\bacceso\b/.test(n), reactivaEnlace = /\breactiv/.test(n) && /\b(enlaces?|link|acceso)\b/.test(n);
    const creaEnlace = !quitaEnlace && !reactivaEnlace && (/\b(crea\w*|creo|saca\w*|saco|genera\w*|genero|dame|haz|hazme|necesito|nuevo|otro)\b.*\b(enlace|link)\b/.test(n) || /\b(manda|envia|pasa)(le|me)?\b.*\b(enlace|link)\b/.test(n) || /\b(da|dar|dale|darle|doy) (un |el )?(acceso|enlace)\b/.test(n));
    if (creaEnlace) {
      const k = /\balta\b/.test(n) ? "cta_alta" : /\betiquet/.test(n) ? "calidad" : /\b(abrir su cuenta|su cuenta|mi cuenta|de (la )?cuenta|sin correo|studio)\b/.test(n) ? "cta_acceso" : /\bcorreo\b/.test(n) ? "cta_correo" : "cta_enlace_crear";
      let persona = k === "cta_enlace_crear" ? (texto.match(/\bpara\s+(?:el |la |los |las )?([^.?!¿¡]{2,80})/i)?.[1] || "").trim() : "";
      const hp = L.cuentaEn(persona);   // «jefa de ventas de Autos del Valle» → «jefa de ventas»
      if (hp.usadas.size) { const ps = persona.split(/\s+/), i = ps.findIndex((w) => hp.usadas.has(palabras(w)[0])); if (i >= 0) persona = ps.slice(0, i).join(" ").replace(/(\s+(de|del|en|la|el))+$/i, ""); }
      const sirve = persona.length > 1 && !/^(abrir|entrar|ver|que|el panel|la app|su cuenta)/i.test(persona) ? persona.charAt(0).toUpperCase() + persona.slice(1, 80) : "";
      const aviso = "No creo enlaces desde el chat: llevan una llave y se muestran una sola vez, en su pantalla.";
      if (L.necesitaCuenta(k) && !base.cuenta) return { texto: guia ? L.titulo(k) + ": ¿de qué cuenta?" : aviso + " ¿De qué cuenta es?", pideCuenta: k, persona: sirve };
      return { ir: [k, { cuenta: base.cuenta?.id, persona: sirve }], texto: guia ? "" : aviso + " Te llevé ahí" + (sirve ? " y dejé escrito para quién es" : "") + ": toca el botón y aparece ahí mismo." };
    }
    if (!guia && !noHagas) {
      if (quitaEnlace) return { hacer: ["enlace_revocar", { ...base, persona: texto }] };
      if (reactivaEnlace) return { hacer: ["enlace_reactivar", { ...base, persona: texto }] };
      if (/\b(suspend|pausa(r)? (la |a )?(cuenta|membresia)|apaga(r)? (la |a )?(cuenta|membresia))/.test(n)) return { hacer: ["membresia", { ...base, encender: false }] };
      if (/\b(reactiv|enciend|prend|activa (la |a )?(cuenta|membresia)|reanuda)/.test(n) && base.cuenta && !/\bbot\b/.test(n)) return { hacer: ["membresia", { ...base, encender: true }] };
      if (/\bregistr\w*\b.*\bpago\b|\bpago\b.*\bregistr|\banota\w*\b.*\bpago\b|\bme pago\b|\bya pago\b/.test(n)) return { hacer: ["pago_registrar", { ...base, monto: monto(n), iva: monto((n.match(/\biva\b.*$/) || [""])[0].replace(/\biva\b/, "de")) || 0 }] };
      if (/\bapr[ou]e?b\w*\b.*\b(pago|comprobante|transferencia)\b/.test(n)) return { hacer: ["pago_aprobar", base] };
      if (/\bcreditos?\b/.test(n) && /\b(pon|ponle|dale|da|agrega|suma|regala|extra)\w*\b/.test(n)) return { hacer: ["creditos", { ...base, cantidad: entero(n, /\b(\d{1,5})\s*creditos?\b/) || entero(n, /\bcreditos?\s*(?:extra\s*)?(?:de\s*|:\s*)?(\d{1,5})\b/) }] };
      if (/\bpublic\w*\b.*\bnovedad/.test(n) && ACC.novedad_publicar.si()) return { hacer: ["novedad_publicar", base] };
      if (/\b(cierra|cerrar|cierre)\b.*\b(mes|competencia)\b/.test(n)) return { hacer: ["competencia_cerrar", { ...base, cuenta: h.cuenta }] };
      if (/\b(devuelve|devolver|regresa|pasa(le)?)\b.*\bbot\b|\bque (siga|responda) el bot\b/.test(n)) return { hacer: ["wa_bot", { ...base, chat: await chatDe(n) }] };
      if (/\b(manda|mandale|envia|enviale|escribe|escribele|responde|respondele|dile|contesta|contestale)\b/.test(n) && (/\b(whatsapp|wa|chat|numero|cliente)\b/.test(n) || /\d{3,}/.test(n.replace(/#\d+/g, "")) || (tab === "wa" && waChat))) {
        if (/\bborrador\b/.test(n)) return { saber: ["borrador", { ...base, chat: await chatDe(n), texto: citado(texto) }] };
        return { hacer: ["wa_enviar", { ...base, chat: await chatDe(n), texto: citado(texto) }] };
      }
      if (/\bborrador\b|\bredacta\b/.test(n) && (/\b(whatsapp|chat)\b/.test(n) || (tab === "wa" && waChat))) return { saber: ["borrador", { ...base, chat: await chatDe(n), texto: citado(texto) }] };
      if (/\b(apr[ou]e?b\w*|dale ok|acepta\w*|ya lo hice)\b/.test(n)) return { hacer: ["tarjeta", { ...base, tarjeta: tarjetaEn(n, texto), aprobar: true }] };
      if (/\b(rechaz\w*|no aprueb\w*|deja\w* para luego)\b/.test(n) && (/#\d+|\btarjeta\b/.test(n) || tab === "para")) return { hacer: ["tarjeta", { ...base, tarjeta: tarjetaEn(n, texto), aprobar: false }] };
    }
    // Consultas
    if (/\b(que (tengo|hay|falta|toca|sigue)|resum\w*|pendientes?|como (va|vamos|esta) (todo|el dia|hoy))\b/.test(n) && !guia && !h.cuenta && !/\b(alerta|aviso)\b/.test(n)) return { saber: ["hoy", base] };
    if (/\b(quien(es)?|cuales?|que)\b.*\b(enlaces?|acceso)\b|\benlaces? (activos )?de\b|\bultimo uso\b/.test(n) && base.cuenta && !guia) return { saber: ["enlaces", base] };
    if (/\b(como (va|esta|anda)|resum\w*|estado de|que pasa con|dime de|cuentame de)\b/.test(n) && base.cuenta && !guia) return { saber: ["cuenta", base] };
    if (/\b(que hago|por que|que significa|explica\w*|que es)\b.*\b(alerta|aviso|tablero|falla|error)\b|\bguardia\b/.test(n)) return { saber: ["guardia", base] };
    const tarj = /#\d{2,7}\b/.test(n) ? tarjetaEn(n, texto) : null;
    if (tarj) return { irTarjeta: tarj.id };
    // Lo demás: un lugar. Si la búsqueda da uno claro, se va; si da varios parecidos, se ofrecen.
    const rs = L.buscar(texto, { max: 5, estricto: false }).filter((r) => r.pts >= 2 && r.cob >= (guia ? 0.5 : 0.66));   // si coincide poco, no se adivina: se le pregunta al modelo
    if (rs.length && (guia || rs[0].pts >= 3)) {
      const p = rs[0];
      if (p.pide) return { texto: `${p.titulo}: ¿de qué cuenta?`, pideCuenta: p.clave };
      if (rs.length === 1 || p.pts - rs[1].pts >= 1 || p.tipo === "cuenta") return p.tipo === "lugar" || p.tipo === "cuenta" ? { ir: [p.clave, { cuenta: p.cuenta?.id }] } : { correr: p };
      return { pregunta: "¿Cuál de estos?", opciones: rs.slice(0, 4).map((r) => ({ t: r.sub && r.tipo !== "cuenta" ? `${r.titulo} · ${r.sub}` : r.titulo, correr: r })) };
    }
    return noHagas ? { texto: "Entendido: no hago nada." } : null;
  }

  // ---------- Consultas (nivel 0): solo leen ----------
  const SABER = {
    async hoy() {
      const H = window.OfiHoy; if (!H.datos) await H.cargar();
      const B = H.resumen(); if (!B.length) return { texto: "Todo al día: nadie espera nada de ti ahora.", botones: [{ t: "Abrir Hoy", ir: ["hoy", {}] }] };
      return { texto: "Hoy:\n" + B.map((b) => `· ${b.titulo}${b.cuenta ? ` (${b.cuenta})` : ""}: ${b.filas.slice(0, 2).map((f) => f.t).join("; ")}${b.filas.length > 2 ? `; y ${b.filas.length - 2} más` : ""}`).join("\n"), botones: [{ t: "Abrir Hoy", ir: ["hoy", {}] }] };
    },
    async cuenta(x) {
      const c = x.cuenta, s = (saludTodo?.cuentas || []).find((y) => y.empresa_id === c.id), al = s?.alertas || [], rojas = al.filter((a) => a.nivel === "alerta");
      let en = []; try { en = (await enlacesDe(c)).filter((e) => e.vigente); } catch (e) { /* sin enlaces a la vista */ }
      const ult = en.map((e) => e.ultimo_uso).filter(Boolean).sort().pop(), hoy = new Date().toISOString().slice(0, 10);
      return { texto: [`${c.nombre} · ${c.plan || "Digital Whisper"}${c.etapa ? " · etapa " + c.etapa : ""}`, `Membresía ${c.estado === "activa" ? "activa" : "SUSPENDIDA"}${c.pagado_hasta ? ` · pagada hasta el ${fechaCorta(c.pagado_hasta)}${c.pagado_hasta < hoy ? " (vencida)" : ""}` : " · sin fecha de pago"}`,
        `${c.mensajes_7d ?? 0} mensajes en 7 días · ${plural(c.casos_abiertos ?? 0, "caso abierto", "casos abiertos")}`, rojas.length ? `${plural(rojas.length, "alerta", "alertas")}: ${rojas.map((a) => a.titulo).slice(0, 3).join("; ")}` : al.length ? `${plural(al.length, "aviso", "avisos")}: ${al[0].titulo}` : s ? "Sin alertas." : "",
        en.length ? `${plural(en.length, "enlace activo", "enlaces activos")} · último uso ${hace(ult)}` : "Sin enlaces activos."].filter(Boolean).join("\n"),
        botones: [{ t: "Abrir la cuenta", ir: ["cta", { cuenta: c.id }] }, { t: rojas.length ? "Ver las alertas" : "Ver enlaces", ir: [rojas.length ? "cta_salud" : "cta_enlaces", { cuenta: c.id }] }] };
    },
    async enlaces(x) {
      const en = (await enlacesDe(x.cuenta)).filter((e) => e.vigente);
      return { texto: en.length ? `Enlaces activos de ${x.cuenta.nombre}:\n` + en.map((e) => `· ${e.persona || "Sin nombre"}${e.tipo === "legado" ? " (compartido de antes)" : ""}: último uso ${hace(e.ultimo_uso)}, vence el ${fechaCorta(diaQuito(e.vence))}`).join("\n") : `${x.cuenta.nombre} no tiene enlaces activos.`,
        botones: [{ t: "Ver en pantalla", ir: ["cta_enlaces", { cuenta: x.cuenta.id }] }] };
    },
    async guardia(x) { const r = await llamarOp({ accion: "agente", pregunta: String(x.texto).slice(0, 400), ...(x.cuenta ? { empresa_id: x.cuenta.id } : {}) }); return { texto: tapar(r.texto || "El guardia no respondió."), botones: [{ t: "Ver el tablero de salud", ir: x.cuenta ? ["cta_salud", { cuenta: x.cuenta.id }] : ["servicio", {}] }] }; },
    // Deja el texto escrito en la caja del chat: no se envía hasta que Matías toque enviar.
    async borrador(x) {
      if (!x.chat) return { texto: "¿Para cuál chat? Ábrelo en WhatsApp o dime los últimos dígitos del número.", botones: [{ t: "Ir a WhatsApp", ir: ["wa", {}] }] };
      if (!x.texto) return { texto: "¿Qué dice el borrador? Escríbelo entre comillas: «…»." };
      await L.irChatWa(x.chat.telefono); const caja = await L.hasta(() => { const t = document.getElementById("txt"); return t && t.offsetParent !== null ? t : null; }, 30);
      if (!caja) return { texto: "Abrí el chat, pero no encontré dónde escribir." };
      caja.value = String(x.texto).slice(0, 900); caja.dispatchEvent(new Event("input", { bubbles: true })); L.resaltar(["#txt"], "el borrador");
      return { texto: `Dejé el borrador escrito en el chat ${telVisible(x.chat.telefono)}. No se envió: revísalo y toca enviar.` };
    },
  };

  // ---------- El modelo: solo interpreta lo que las reglas no entendieron ----------
  async function preguntarModelo(texto) {
    if (A.sinModelo) return null;
    try {
      const H = window.OfiHoy, hoy = H?.datos ? H.resumen().map((b) => `${b.titulo}${b.cuenta ? ` (${b.cuenta})` : ""}: ${b.filas.slice(0, 4).map((f) => f.t).join("; ")}`).join("\n").slice(0, 1500) : "";
      const r = await llamarOp({ accion: "asistente", mensaje: tapar(texto).slice(0, 500), historial: A.chat.slice(-7, -1).map((m) => ({ de: m.de, texto: tapar(m.texto).slice(0, 300) })),
        contexto: { pantalla: tab, cuenta_abierta: enVista()?.nombre || null, cuentas: cuentas().map((c) => c.nombre).slice(0, 60), lugares: L.claves().map((k) => ({ k, t: L.titulo(k), cuenta: L.necesitaCuenta(k) })), acciones: A.acciones(), hoy } });
      if (!r || typeof r.texto !== "string") { A.sinModelo = true; return null; }
      return r;
    } catch (e) { if (/desconocida|HTTP 4/.test(e.message)) A.sinModelo = true; return null; }
  }
  function delModelo(r, texto) {
    const i = r.intencion || {}, c = i.cuenta ? L.cuentaEn(String(i.cuenta)).cuenta : null, base = { cuenta: c || enVista(), usadas: new Set(), texto };
    if (i.tipo === "ir" && L.existe(i.clave)) return L.necesitaCuenta(i.clave) && !base.cuenta ? { texto: `${L.titulo(i.clave)}: ¿de qué cuenta?`, pideCuenta: i.clave } : { ir: [i.clave, { cuenta: base.cuenta?.id, persona: i.clave === "cta_enlace_crear" ? String(i.persona || "").slice(0, 80) : "" }], texto: tapar(r.texto) };
    if (i.tipo === "hacer" && ACC[i.clave] && (!ACC[i.clave].si || ACC[i.clave].si())) return { hacer: [i.clave, { ...base, cuenta: c || base.cuenta, persona: String(i.persona || ""), monto: Number(i.monto) > 0 ? Number(i.monto) : null, cantidad: Number(i.numero) > 0 ? Math.round(Number(i.numero)) : null, texto: String(i.texto || ""), encender: i.encender === true, aprobar: i.aprobar !== false, tarjeta: Number(i.numero) > 0 ? pend.find((t) => t.id === Number(i.numero)) || null : null, chat: null }] };
    if (i.tipo === "saber" && SABER[i.clave] && (i.clave === "hoy" || i.clave === "guardia" || base.cuenta)) return { saber: [i.clave, base] };
    return { texto: tapar(r.texto) || "No te entendí." };
  }

  // ---------- La ventana ----------
  let caja = null, manos = new Map(), nMano = 0, ocupado = false, rec = null, hablando = false, ultimoPedido = "";
  const mano = (fn) => { const id = "m" + ++nMano; manos.set(id, fn); return id; };
  const AYUDA = ["¿Qué tengo hoy?", "¿Dónde creo el enlace de un cliente?", "¿Cómo va una cuenta?", "Llévame a pagos por revisar"];
  function montar() {
    if (caja) return;
    const b = document.createElement("button"); b.type = "button"; b.id = "f2Asis"; b.className = "f2-asis-b"; b.setAttribute("aria-label", "Asistente de la Oficina"); b.title = "Asistente de la Oficina"; b.setAttribute("aria-expanded", "false");
    b.innerHTML = `<span class="f2-sr">Asistente de la Oficina</span>`;
    caja = document.createElement("section"); caja.id = "f2AsisP"; caja.hidden = true; caja.setAttribute("role", "dialog"); caja.setAttribute("aria-label", "Asistente de la Oficina");
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    caja.innerHTML = `<header><i aria-hidden="true"></i><b>Asistente</b><button type="button" data-f2a="hecho" title="Lo que hice">Lo que hice</button><button type="button" data-f2a="cerrar" aria-label="Cerrar el asistente">×</button></header>
      <div class="f2-m" role="log" aria-live="polite"></div><div class="f2-s"></div>
      <form class="f2-f" autocomplete="off"><input type="text" id="f2AsisTxt" maxlength="500" placeholder="Pídeme algo o pregunta dónde está" aria-label="Tu pedido" enterkeyhint="send">
        ${SR ? `<button type="button" data-f2a="mic" aria-label="Hablar" title="Hablar" aria-pressed="false"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg></button>` : ""}
        <button type="submit" aria-label="Enviar"><svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M3 20.5 21 12 3 3.5l.01 6.6L15 12 3.01 13.9z"/></svg></button></form>
      <p class="f2-n">Lo que cambia algo te pide confirmar. No escribas claves ni contraseñas aquí.</p>`;
    document.body.append(b, caja);
    b.addEventListener("click", () => (caja.hidden ? A.abrir() : A.cerrar()));
    caja.querySelector("form").addEventListener("submit", (e) => { e.preventDefault(); const i = caja.querySelector("#f2AsisTxt"), t = i.value.trim(); i.value = ""; if (t) A.pedir(t); });
    caja.addEventListener("click", (e) => {
      const m = e.target.closest("[data-f2m]"); if (m) { const fn = manos.get(m.dataset.f2m); if (fn) fn(m); return; }
      const a = e.target.closest("[data-f2a]")?.dataset.f2a;
      if (a === "cerrar") A.cerrar(); else if (a === "hecho") historial(); else if (a === "mic") microfono();
      const s = e.target.closest(".f2-s button"); if (s) A.pedir(s.textContent);
    });
    caja.addEventListener("keydown", (e) => { if (e.key === "Escape") { e.stopPropagation(); A.cerrar(); } });
    caja.addEventListener("focusin", () => caja.classList.remove("mini")); caja.querySelector("header").addEventListener("click", () => caja.classList.remove("mini"));
    sugerir(AYUDA);
    burbuja("el", "Hola. Dime qué necesitas: te llevo al lugar o lo hago yo, y te pido confirmar antes de cambiar algo.");
    ubicar(); new MutationObserver(ubicar).observe(document.getElementById("pieChat"), { attributes: true, attributeFilter: ["class"] }); window.addEventListener("resize", ubicar);
    if (window.ResizeObserver) { const ro = new ResizeObserver(ubicar); ro.observe(document.querySelector("#vApp nav")); ro.observe(document.getElementById("pieChat")); }
    new MutationObserver(ubicar).observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    new MutationObserver(() => { const fuera = document.getElementById("vApp").classList.contains("oculto"); b.hidden = fuera; if (fuera) A.cerrar(); ubicar(); }).observe(document.getElementById("vApp"), { attributes: true, attributeFilter: ["class"] });
    b.hidden = document.getElementById("vApp").classList.contains("oculto");
  }
  // El círculo no tapa la barra de abajo del celular ni la caja para escribir de Chat y WhatsApp: sube lo que haga falta.
  function ubicar() {
    const nav = document.querySelector("#vApp nav"), pie = document.getElementById("pieChat");
    const abajo = (PC() ? 0 : nav?.offsetHeight || 0) + (pie && !pie.classList.contains("oculto") ? pie.offsetHeight : 0);
    document.documentElement.style.setProperty("--f2-sube", abajo + "px");
  }
  const zona = () => caja.querySelector(".f2-m");
  function bajar() { const z = zona(); z.scrollTop = z.scrollHeight; }
  function burbuja(de, texto) {
    const d = document.createElement("div"); d.className = de; d.textContent = texto; zona().appendChild(d); bajar();
    if (de !== "espera") A.chat.push({ de: de === "yo" ? "matias" : "asistente", texto: String(texto).slice(0, 600) });
    if (de === "el" && hablando) leer_(texto);
    return d;
  }
  function botones(lista) {   // [{ t, fn | ir: [clave, ctx] | tarjeta | chat }]
    if (!lista?.length) return;
    const d = document.createElement("div"); d.className = "f2-ir";
    d.innerHTML = lista.map((x) => `<button type="button" data-f2m="${mano(x.fn || (() => (x.tarjeta ? L.irTarjeta(x.tarjeta) : x.chat ? L.irChatWa(x.chat) : llevar(x.ir[0], x.ir[1], true))))}">${esc(x.t)}</button>`).join("");
    zona().appendChild(d); bajar();
  }
  function sugerir(lista) { caja.querySelector(".f2-s").innerHTML = (lista || []).map((t) => `<button type="button">${esc(t)}</button>`).join(""); }
  async function llevar(k, ctx, callado) {
    if (window.matchMedia("(max-width:719px)").matches) A.cerrar();   // en el celular la hoja taparía lo que se resalta
    const ok = await L.ir(k, ctx || {});
    if (!ok && !callado) burbuja("el", "No pude llegar a ese lugar. Prueba con «Ir a…» (la lupa de arriba).");
    return ok;
  }
  // En la computadora la ventana no tapa lo que se resalta: se pasa al otro lado y, si igual lo tapa, se achica a su barra.
  L.alResaltar = (el) => {
    if (!caja || caja.hidden || window.matchMedia("(max-width:719px)").matches) return;
    const toca = () => { const a = el.getBoundingClientRect(), b = caja.getBoundingClientRect(); return !(a.right < b.left - 8 || a.left > b.right + 8 || a.bottom < b.top - 8 || a.top > b.bottom + 8); };
    caja.classList.remove("izq", "mini"); if (!toca()) return;
    caja.classList.add("izq"); if (!toca()) return;
    caja.classList.remove("izq"); caja.classList.add("mini");
  };
  A.abrir = () => { montar(); caja.classList.remove("mini"); caja.hidden = false; document.getElementById("f2Asis").setAttribute("aria-expanded", "true"); document.documentElement.classList.add("f2-asis-abierto"); caja.querySelector("#f2AsisTxt").focus(); bajar(); };
  A.cerrar = () => { if (!caja || caja.hidden) return; caja.hidden = true; document.getElementById("f2Asis").setAttribute("aria-expanded", "false"); document.documentElement.classList.remove("f2-asis-abierto"); callar(); try { rec?.stop(); } catch (e) { /* no estaba escuchando */ } };

  // ---------- Confirmar y hacer ----------
  function proponer(p, pedido) {
    A.pendiente = { p, pedido };
    const d = document.createElement("div"); d.className = "f2-conf n" + p.nivel; d.dataset.f2Conf = p.accion;
    d.innerHTML = `<small>${p.nivel === 2 ? "Dinero · confirma por escrito" : "Confirma con un toque"}</small><b>${esc(p.titulo)}</b>${(p.lineas || []).map((l) => `<span>${esc(l)}</span>`).join("")}
      ${p.nivel === 2 ? `<span class="f2-si">Para hacerlo, escribe <b>sí</b> abajo.</span>` : ""}
      <div class="f2-conf-b">${p.nivel === 1 ? `<button type="button" class="pri" data-f2m="${mano(() => confirmar(d))}">Confirmar</button>` : ""}<button type="button" data-f2m="${mano(() => cancelar(d, true))}">Cancelar</button>${p.lugar || p.tarjeta || p.chat ? `<button type="button" data-f2m="${mano(() => (p.tarjeta ? L.irTarjeta(p.tarjeta) : p.chat ? L.irChatWa(p.chat) : llevar(p.lugar[0], p.lugar[1])))}">Verlo en pantalla</button>` : ""}</div>`;
    zona().appendChild(d); bajar(); A.pendiente.el = d;
    A.chat.push({ de: "asistente", texto: `Propuse: ${p.titulo}. Espero confirmación.` });
    if (hablando) leer_(p.nivel === 2 ? `${p.titulo}. Para hacerlo, escribe sí.` : `${p.titulo}. Toca Confirmar para hacerlo.`);
    if (p.nivel === 2) { const i = caja.querySelector("#f2AsisTxt"); i.placeholder = "Escribe sí para confirmar"; i.focus(); }
  }
  function soltar(d) { d?.querySelectorAll("button").forEach((b) => (b.disabled = true)); A.pendiente = null; if (caja) caja.querySelector("#f2AsisTxt").placeholder = "Pídeme algo o pregunta dónde está"; }
  function cancelar(d, anotarlo) {
    const pe = A.pendiente; soltar(d); d?.classList.add("fuera");
    if (anotarlo) burbuja("el", "Cancelado: no hice nada.");
    if (pe && pe.el === d && anotarlo) Promise.resolve(sb.rpc("oficina_asistente_anotar", { p_accion: pe.p.accion, p_nivel: pe.p.nivel, p_empresa: null, p_destino: tapar(pe.p.destino || "").slice(0, 200), p_pedido: pedidoCorto(pe.pedido), p_datos: { titulo: pe.p.titulo }, p_estado: "cancelada" })).then(() => {}, () => {});
  }
  async function confirmar(d) {
    const pe = A.pendiente; if (!pe || pe.el !== d || ocupado) return;
    ocupado = true; soltar(d);
    const esp = burbuja("espera", "Haciéndolo…"), p = pe.p;
    try {
      const reg = await anotar(p, pe.pedido);
      if (!reg.ok) {   // sin registro no se hace: se lleva al lugar para hacerlo a mano
        A.sinRegistro = true; esp.remove(); d.classList.add("fuera");
        burbuja("el", "No pude dejar registro de esta acción, así que no la hice. Te llevo al lugar para que la hagas tú.");
        if (p.lugar) botones([{ t: "Llévame", ir: p.lugar }]); else if (p.tarjeta) botones([{ t: "Abrir la tarjeta", tarjeta: p.tarjeta }]); else if (p.chat) botones([{ t: "Abrir el chat", chat: p.chat }]);
        return;
      }
      try { const r = await ACC[p.accion].ejecutar(p); await cerrarRegistro(reg.id, "hecha", r); esp.remove(); d.classList.add("hecha"); burbuja("el", "Hecho. " + r); toast("Hecho"); refrescar(p); }
      catch (e) { await cerrarRegistro(reg.id, "fallo", e.message); esp.remove(); d.classList.add("fuera"); burbuja("el", "No se pudo: " + tapar(e.message) + ". No cambió nada."); if (p.lugar) botones([{ t: "Verlo en pantalla", ir: p.lugar }]); }
    } finally { ocupado = false; }
  }
  // Después de hacer algo, lo que está a la vista se pone al día (sin borrar lo que se esté escribiendo).
  function refrescar(p) {
    try {
      if (tab === "hoy") window.OfiHoy.abrir();
      else if (tab === "para" && p.accion === "tarjeta") pintarPara();
      else if (tab === "wa" && /^wa_/.test(p.accion)) pintarWa(false);
      else if (tab === "cli" && p.cuenta?.id && !hayBorrador()) { if (/^enlace_/.test(p.accion) && document.querySelector(`[data-salud-de="${CSS.escape(p.cuenta.id)}"]`)) cargarSaludCuenta(p.cuenta.id); else pintarClientes().catch(() => {}); }
      else if (tab === "nov" && p.accion === "novedad_publicar") window.OfiN1?.pintarNovedades?.();
      else if (tab === "bib" && p.accion === "competencia_cerrar") pintarBiblioteca();
    } catch (e) { /* se verá al volver a la pantalla */ }
  }

  // ---------- Un pedido, de principio a fin ----------
  async function despachar(r, texto) {
    if (!r) return false;
    if (r.pideCuenta) { burbuja("el", r.texto); botones(cuentas().slice(0, 10).map((c) => ({ t: c.nombre, fn: () => llevar(r.pideCuenta, { cuenta: c.id, persona: r.persona || "" }) }))); return true; }
    if (r.pregunta) { burbuja("el", r.pregunta); botones(r.opciones.map((o) => ({ t: o.t, fn: () => (o.pedir ? A.pedir(o.pedir) : o.correr ? (window.matchMedia("(max-width:719px)").matches && A.cerrar(), o.correr.ir()) : null) }))); return true; }
    if (r.irTarjeta) { burbuja("el", "Te llevo a esa tarjeta."); if (window.matchMedia("(max-width:719px)").matches) A.cerrar(); await L.irTarjeta(r.irTarjeta); return true; }
    if (r.correr) { burbuja("el", `Te llevo: ${r.correr.titulo}.`); if (window.matchMedia("(max-width:719px)").matches) A.cerrar(); await r.correr.ir(); return true; }
    if (r.ir) {
      const [k, ctx] = r.ir, c = cuentas().find((y) => y.id === ctx?.cuenta);
      burbuja("el", r.texto || `Te llevo: ${L.titulo(k, c)}. Lo dejé resaltado.`);
      const ok = await llevar(k, ctx, true); if (!ok) burbuja("el", "No pude llegar. Prueba con «Ir a…» (la lupa de arriba).");
      return true;
    }
    if (r.hacer) { await hacer(r.hacer[0], r.hacer[1], texto); return true; }
    if (r.saber) { const x = await SABER[r.saber[0]](r.saber[1]); burbuja("el", x.texto); botones(x.botones); return true; }
    if (r.texto) { burbuja("el", r.texto); return true; }
    return false;
  }
  async function hacer(k, x, pedido) {
    const a = ACC[k]; if (!a) return;
    const esp = burbuja("espera", "Un momento…");
    let p; try { p = await a.preparar(x); } catch (e) { esp.remove(); burbuja("el", "No pude revisar eso ahora: " + tapar(e.message)); return; }
    esp.remove();
    if (p.falta === "cuenta") { burbuja("el", `${a.t}: ¿de qué cuenta?`); botones(cuentas().slice(0, 10).map((c) => ({ t: c.nombre, fn: () => hacer(k, { ...x, cuenta: c }, pedido) }))); return; }
    if (p.opciones) { burbuja("el", p.pregunta); botones(p.opciones.map((o) => ({ t: o.t, fn: () => hacer(k, o.x, pedido) }))); return; }
    if (!p.titulo) { p.antes?.(); burbuja("el", p.texto); if (p.llevar) botones([{ t: "Llévame", ir: p.llevar }]); else if (p.tarjeta) botones([{ t: "Abrir la tarjeta", tarjeta: p.tarjeta }]); else if (p.chat) botones([{ t: "Abrir el chat", chat: p.chat }]); return; }
    proponer({ ...p, accion: k, nivel: a.nivel }, pedido);
  }
  A.pedir = async function (texto, { voz = false } = {}) {
    montar(); if (caja.hidden) A.abrir();
    texto = String(texto || "").trim().slice(0, 500); if (!texto || ocupado) return;
    sugerir([]); hablando = !!voz;
    if (pareceClave(texto)) { burbuja("yo", "•••"); A.chat.pop(); burbuja("el", "Eso parece una clave, una contraseña o un enlace con llave. No lo uso ni lo guardo. Si lo pegaste por error, no pasa nada: aquí no quedó."); return; }
    burbuja("yo", texto);
    // ¿Hay algo esperando confirmación?
    const pe = A.pendiente, n = sinAc(texto).replace(/[^a-z ]/g, "").trim();
    if (pe) {
      if (/^(no|cancela|cancelar|mejor no|dejalo|olvidalo|nada)$/.test(n)) return cancelar(pe.el, true);
      if (/^si( confirmo| hazlo| dale| por favor)?$/.test(n)) {
        if (voz && pe.p.nivel === 2) { burbuja("el", "Para dinero no me alcanza con la voz: escribe «sí»."); return; }
        if (pe.p.nivel === 2 || !voz) return confirmar(pe.el);
        burbuja("el", "Toca «Confirmar» para hacerlo."); return;
      }
      cancelar(pe.el, false); burbuja("el", "Dejé sin hacer lo anterior.");
    }
    ocupado = true; ultimoPedido = texto;
    const esp = burbuja("espera", "…");
    try {
      let r = null; try { r = await entender(texto); } catch (e) { console.error("asistente", e); }
      if (!r) { const m = await preguntarModelo(texto); if (m) r = delModelo(m, texto); }
      esp.remove(); ocupado = false;
      if (!(await despachar(r, texto))) { burbuja("el", "No te entendí. Prueba con el nombre de la cuenta y lo que buscas, por ejemplo «enlaces de " + (cuentas()[0]?.nombre || "una cuenta") + "»."); sugerir(AYUDA); }
    } catch (e) { esp.remove(); burbuja("el", "Algo falló: " + tapar(e.message)); }
    finally { ocupado = false; }
  };

  // ---------- Lo que hice ----------
  async function historial() {
    const esp = burbuja("espera", "…");
    try {
      const { data, error } = await sb.rpc("oficina_asistente_historial", { p_limite: 15 }); esp.remove();
      if (error) { burbuja("el", "Todavía no puedo leer el registro de lo que hice."); return; }
      const l = Array.isArray(data) ? data : [];
      burbuja("el", l.length ? "Lo último que hice (o que cancelaste):\n" + l.map((x) => `· ${hora(x.creado)} · ${x.estado === "hecha" ? "hecho" : x.estado === "fallo" ? "falló" : x.estado === "cancelada" ? "cancelado" : "sin terminar"} · ${x.destino || x.accion}`).join("\n") : "Todavía no hice ninguna acción.");
    } catch (e) { esp.remove(); burbuja("el", "Todavía no puedo leer el registro de lo que hice."); }
  }

  // ---------- Voz: dictado y lectura con el navegador (sin costo y sin claves) ----------
  function microfono() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition, b = caja.querySelector('[data-f2a="mic"]'); if (!SR || !b) return;
    if (rec) { try { rec.stop(); } catch (e) { /* ya paró */ } return; }
    const i = caja.querySelector("#f2AsisTxt"); let final = "";
    rec = new SR(); rec.lang = "es-EC"; rec.interimResults = true; rec.maxAlternatives = 1;
    rec.onresult = (e) => { let t = ""; for (const r of e.results) t += r[0].transcript; i.value = t; if (e.results[e.results.length - 1].isFinal) final = t; };
    rec.onerror = (e) => { if (e.error === "not-allowed" || e.error === "service-not-allowed") burbuja("el", "Sin permiso para el micrófono seguimos por escrito."); };
    rec.onend = () => { rec = null; b.setAttribute("aria-pressed", "false"); b.classList.remove("on"); const t = (final || i.value).trim(); i.value = ""; if (t) A.pedir(t, { voz: true }); };
    try { rec.start(); b.setAttribute("aria-pressed", "true"); b.classList.add("on"); callar(); } catch (e) { rec = null; }
  }
  function leer_(t) { try { if (!window.speechSynthesis) return; const u = new SpeechSynthesisUtterance(String(t).replace(/[·•#«»]/g, " ").slice(0, 400)); u.lang = "es-US"; u.rate = 1.05; window.speechSynthesis.speak(u); } catch (e) { /* sin voz: queda el texto */ } }
  function callar() { hablando = false; try { window.speechSynthesis?.cancel(); } catch (e) { /* nada que callar */ } }

  A.entender = entender; A.pareceClave = pareceClave; A.tapar = tapar;
  montar();
})();

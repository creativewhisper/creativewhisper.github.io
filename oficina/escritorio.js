// Oficina CW · versión de computadora (pantallas de 1100 px o más).
//
// index.html carga este archivo SOLO en pantallas anchas; el celular no lo descarga y sigue exactamente igual.
// No repite las acciones de la oficina: las reacomoda. La barra lateral es la misma <nav>; el detalle vive en #cuerpo, donde
// ya escuchan todos los botones de hoy (membresía, pagos, enlaces, Telnyx, créditos, contenido, salud, demo), así que cada
// acción llama a la misma función y pide la misma confirmación que en el celular. Lo nuevo es la zona #escLista (la lista de
// Para ti y de WhatsApp, y la tabla de cuentas) y la pestaña «Enlaces» del detalle.
//
// Seguridad: ningún enlace con clave se escribe en la página ni se genera solo. «Panel en vivo» y «Activar alertas» se abren
// desde la memoria al tocarlos (data-abrir, en index.html): su dirección lleva una clave y en un href se vería al pasar el cursor.
(function () {
  "use strict";
  const MQ = window.matchMedia("(min-width:1100px)");
  const E = window.cwEsc = {
    activo: false, volviendo: false, q: "", paraSel: null,
    cli: { sel: null, tab: "resumen", sub: "cuentas", orden: "urgencia", sentido: 1, filtros: { etapa: "", plan: "", alertas: "" }, estados: new Map(), salud: new Map(), plan: new Map(), enlaces: new Map(), enlacesEn: 0, planEn: 0 },
  };
  const html = document.documentElement, app = () => document.getElementById("vApp"), lista = () => document.getElementById("escLista");
  const ETAPAS = { alta: "Alta", prueba: "Prueba", activa: "Activa" };
  const TABS = [["resumen", "Resumen"], ["plan", "Plan y pagos"], ["contenido", "Contenido"], ["salud", "Salud y uso"], ["enlaces", "Enlaces"]];
  const SUBS = [["cuentas", "Cuentas"], ["producto", "El producto"], ["ia", "Conexiones de IA"], ["salud", "Salud del servicio"]];
  const hoyISO = () => new Date().toISOString().slice(0, 10);
  // En la tabla, la fecha va sin el año cuando es el de este año («28 dic»); la fecha completa queda en el título.
  const fechaBreve = (f) => { try { const d = new Date(f + "T12:00:00"); return d.toLocaleDateString("es-EC", d.getFullYear() === new Date().getFullYear() ? { day: "numeric", month: "short" } : { day: "numeric", month: "short", year: "numeric" }); } catch (e) { return f; } };
  const sinAcentos = (s) => String(s ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  // «hace 3 h», «ayer», «hace 12 días»: en una tabla se lee más rápido que la fecha completa (la fecha va en el título).
  function hace(iso) {
    if (!iso) return "nunca";
    const m = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
    if (m < 2) return "ahora"; if (m < 60) return `hace ${m} min`;
    const h = Math.round(m / 60); if (h < 24) return `hace ${h} h`;
    const d = Math.round(h / 24); if (d === 1) return "ayer"; if (d < 31) return `hace ${d} d`;
    const me = Math.round(d / 30); return me < 12 ? `hace ${me} ${me === 1 ? "mes" : "meses"}` : "hace más de un año";
  }

  // ---------- Encender y apagar (al cruzar los 1100 px) ----------
  function activar() {
    if (E.activo) return;
    E.activo = true; html.classList.add("esc");
    const nav = document.querySelector("#vApp nav");
    nav.insertAdjacentHTML("afterbegin", `<div class="esc-solo esc-marca"><b>Oficina CW</b><span>Creative Whisper</span></div>
      <label class="esc-solo esc-busca"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg>
      <input id="escBuscar" type="search" placeholder="Buscar" aria-label="Buscar en esta sección" autocomplete="off"><kbd aria-hidden="true">/</kbd></label>`);
    nav.setAttribute("aria-label", "Secciones");
    document.querySelector("#vApp main").insertAdjacentHTML("beforebegin", `<section id="escLista" aria-label="Lista"></section>`);
    document.querySelector("#vApp header h1").insertAdjacentHTML("afterend", `<div id="escBarra"></div>`);
    document.getElementById("escBuscar").addEventListener("input", (e) => { E.q = e.target.value.trim(); filtrar(); });
    document.getElementById("escBuscar").addEventListener("keydown", (e) => { if (e.key === "Escape") { e.target.value = ""; E.q = ""; filtrar(); e.target.blur(); } });
    lista().addEventListener("click", clicLista);
    lista().addEventListener("change", cambioLista);
    lista().addEventListener("keydown", teclaLista);
    document.getElementById("escBarra").addEventListener("click", clicBarra);
  }
  function desactivar() {
    if (!E.activo) return;
    E.activo = false; html.classList.remove("esc");
    document.querySelectorAll(".esc-solo, #escLista, #escBarra").forEach((x) => x.remove());
    const a = app(); [...a.classList].filter((c) => c.startsWith("esc-")).forEach((c) => a.classList.remove(c));
  }
  function seccion(t) {
    const a = app(); [...a.classList].filter((c) => c.startsWith("esc-")).forEach((c) => a.classList.remove(c));
    a.classList.add("esc-s-" + t);
    const conLista = t === "para" || t === "wa" || (t === "cli" && E.cli.sub === "cuentas");
    a.classList.toggle("esc-con-lista", conLista);
    a.classList.toggle("esc-con-detalle", t === "cli" && conLista && !!E.cli.sel);
    if (!conLista) lista().innerHTML = "";
    lista().setAttribute("aria-label", t === "cli" ? "Cuentas" : t === "wa" ? "Conversaciones" : "Pendientes");
    barra(t);
  }
  function barra(t) {
    const b = document.getElementById("escBarra"); if (!b) return;
    if (t === "cli") b.innerHTML = `<div class="esc-seg" role="group" aria-label="Clientes">${SUBS.map(([k, n]) => `<button type="button" data-esc-sub="${k}" aria-pressed="${E.cli.sub === k}">${n}</button>`).join("")}</div>
      <div class="esc-fin"><button type="button" class="esc-btn" data-esc-nuevo>Nuevo cliente</button></div>`;
    else if (t === "para") { const hoy = pend.filter((x) => x.tarjeta?.urgencia === "hoy").length; b.innerHTML = `<span class="esc-info">${pend.length ? `${pend.length} ${pend.length === 1 ? "pendiente" : "pendientes"}${hoy ? ` · ${hoy} para hoy` : ""}` : "Nada pendiente"}</span>`; }
    else b.innerHTML = "";
  }

  // ---------- Buscador de la barra lateral: filtra la lista de la sección abierta ----------
  function filtrar() {
    if (!E.activo) return;
    if (tab === "cli") { if (E.cli.sub === "cuentas") tabla(); return; }
    const q = sinAcentos(E.q);
    lista()?.querySelectorAll("[data-esc-texto]").forEach((x) => { if (q && !x.dataset.escTexto.includes(q)) x.setAttribute("data-esc-fuera", ""); else x.removeAttribute("data-esc-fuera"); });
  }

  // ---------- Para ti: lista a la izquierda, la tarjeta elegida a la derecha ----------
  const o = { irA, pintarPara, pintarWa, pintarClientes, pintarSaludCuenta };
  pintarPara = function () {
    o.pintarPara();   // pinta todas las tarjetas en #cuerpo, con los botones de siempre
    if (!E.activo || tab !== "para") return;
    const cuerpo = $("#cuerpo");
    if (!pend.some((t) => t.id === E.paraSel)) E.paraSel = pend[0]?.id ?? null;
    const terminado = [...cuerpo.querySelectorAll(":scope > .seccion, :scope > .hecho")];
    lista().innerHTML = `<div class="esc-lista-tit">Te necesitan</div>` + (pend.map((t) => {
      const k = t.tarjeta?.tipo === "decision" ? t.tarjeta : null, m = marcaDe(t), titulo = k?.resumen || t.asunto, quien = NOMBRES[t.de_agente] ?? t.de_agente;
      return `<button type="button" class="esc-item" data-esc-para="${t.id}" data-esc-texto="${esc(sinAcentos(`${m.nombre} ${titulo} ${quien} ${t.id}`))}" style="--color:${m.color}">
        <span class="esc-item-m">${esc(m.nombre)}${k?.urgencia === "hoy" ? "<i>Hoy</i>" : ""}<time title="${esc(hora(t.creado_en))}">${esc(hace(t.creado_en))}</time></span>
        <span class="esc-item-t">${esc(titulo)}</span><span class="esc-item-s">${esc(quien)} · #${t.id}</span></button>`;
    }).join("") || `<div class="esc-nada">Nada pendiente: el equipo no necesita nada de ti ahora.</div>`) + `<div class="esc-term"></div>`;
    lista().querySelector(".esc-term").append(...terminado);
    const com = cuerpo.querySelector(":scope > .com-para"); if (com) lista().prepend(com);   // (N1) comentarios nuevos de clientes: arriba de la lista
    cuerpo.querySelectorAll(":scope > .card").forEach((c) => c.querySelector("details")?.setAttribute("open", ""));
    elegirPara(E.paraSel);
    barra("para"); filtrar();
  };
  function elegirPara(id) {
    E.paraSel = id;
    $("#cuerpo").querySelectorAll(":scope > .card").forEach((c) => c.classList.toggle("esc-sel", Number(c.dataset.id) === id));
    lista().querySelectorAll("[data-esc-para]").forEach((b) => { const s = Number(b.dataset.escPara) === id; b.classList.toggle("esc-sel", s); b.setAttribute("aria-current", s ? "true" : "false"); });
    $("#cuerpo").scrollTop = 0;
  }

  // ---------- WhatsApp: conversaciones a la izquierda, el chat elegido a la derecha ----------
  pintarWa = async function (abajo = true) {
    if (!E.activo) return o.pintarWa(abajo);
    const { filas, ultimo, necesita } = await cargarChatsWa();
    if (tab !== "wa") return;
    if (!waChat && filas.length) waChat = filas[0].telefono;
    const conFoco = !!document.activeElement?.closest?.("#escLista [data-esc-tel]");
    lista().innerHTML = `<div class="esc-lista-tit">Conversaciones</div>` + (filas.map((x) => {
      const [nombre, color] = marcaWa(x.marca), u = ultimo[x.telefono], quien = u.direccion === "entrante" ? "" : u.direccion === "manual" ? "Tú: " : "Bot: ", sel = x.telefono === waChat;
      return `<button type="button" class="fila${sel ? " esc-sel" : ""}" data-esc-tel="${esc(x.telefono)}" aria-current="${sel}" data-esc-texto="${esc(sinAcentos(`${telVisible(x.telefono)} ${x.telefono} ${nombre} ${u.texto ?? ""}`))}" style="--color:${color}"><div class="izq">
        <div class="n">${esc(telVisible(x.telefono))}${necesita.has(x.telefono) ? `<span class="etq nec">Te necesita</span>` : ""}${enPausa(x) ? `<span class="etq tu">Lo llevas tú</span>` : ""}</div>
        <div class="u">${esc(nombre)} · ${esc(quien + (u.texto ?? ""))}</div></div><div class="der">${esc(horaCorta(u.creado_en))}</div></button>`;
    }).join("") || `<div class="esc-nada">Todavía no hay chats.</div>`);
    $("#pieChat").classList.toggle("oculto", !waChat);
    if (waChat) await pintarConversacion(abajo);
    else $("#cuerpo").innerHTML = `<div class="vacio"><b>Todavía no hay chats</b>Aquí verás las conversaciones del WhatsApp de las marcas.</div>`;
    filtrar();
    if (conFoco) lista().querySelector("[data-esc-tel].esc-sel")?.focus();
  };

  // ---------- Clientes: tabla de cuentas con filtros y detalle al lado ----------
  pintarClientes = async function () {
    if (!E.activo) return o.pintarClientes();
    const soloTabla = E.volviendo;
    const pedirPlan = Date.now() - E.cli.planEn > 300000;
    const [{ cuentas }, estados, salud, consumo] = await Promise.all([llamarPanel({ accion: "cuentas" }), llamarAlta({ accion: "estados" }).catch(() => ({ cuentas: [] })),
      llamarOp({ accion: "salud" }).catch(() => null), pedirPlan ? cta({ accion: "consumo_oficina" }).catch(() => null) : null]);
    cuentasCli = cuentas || [];
    E.cli.estados = new Map((estados.cuentas || []).map((x) => [x.empresa_id, x]));
    if (salud) { saludTodo = salud; E.cli.salud = new Map((salud.cuentas || []).map((x) => [x.empresa_id, x])); }
    if (consumo) { E.cli.planEn = Date.now(); E.cli.plan = new Map((consumo.cuentas || []).map((x) => [x.empresa_id, x])); }
    if (tab !== "cli") return;
    if (E.cli.sub !== "cuentas") { if (!soloTabla || !$("#cuerpo > .card")) subpagina(); return; }
    if (E.cli.sel && E.cli.sel !== "nuevo" && !cuentasCli.some((c) => c.id === E.cli.sel)) E.cli.sel = null;
    tabla();
    if (!soloTabla || !$("#cuerpo .esc-det")) detalle();
    enlacesDeTodas();
  };
  const planDe = (c) => E.cli.plan.get(c.id)?.plan || c.plan || "Digital Whisper";
  const alertasDe = (c) => { const s = E.cli.salud.get(c.id), al = s?.alertas || [], rojas = al.filter((a) => a.nivel === "alerta").length; return { nivel: s?.nivel || (rojas ? "alerta" : al.length ? "aviso" : "ok"), rojas, avisos: al.length - rojas, hay: !!s }; };
  const vencida = (c) => !!c.pagado_hasta && c.pagado_hasta < hoyISO();
  const ultimoUso = (c) => { const l = E.cli.enlaces.get(c.id); if (!l) return undefined; const v = l.filter((x) => x.vigente); return { activos: v.length, ultimo: v.map((x) => x.ultimo_uso).filter(Boolean).sort().pop() || null }; };
  // Lo más urgente primero: alertas rojas; luego pago vencido o cuenta suspendida; luego avisos; después, más casos abiertos.
  function urgencia(c) { const a = alertasDe(c); return [a.rojas ? 0 : (vencida(c) || c.estado !== "activa") ? 1 : a.avisos ? 2 : 3, -a.rojas, -(c.casos_abiertos || 0), -(c.mensajes_7d || 0)]; }
  const ORDENES = {
    urgencia: (x, y) => { const a = urgencia(x), b = urgencia(y); for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] - b[i]; return x.nombre.localeCompare(y.nombre, "es"); },
    nombre: (x, y) => x.nombre.localeCompare(y.nombre, "es"), plan: (x, y) => planDe(x).localeCompare(planDe(y), "es"),
    etapa: (x, y) => String(x.etapa || "").localeCompare(String(y.etapa || "")), pagado: (x, y) => String(x.pagado_hasta || "9999").localeCompare(String(y.pagado_hasta || "9999")),
    mensajes: (x, y) => (y.mensajes_7d || 0) - (x.mensajes_7d || 0), casos: (x, y) => (y.casos_abiertos || 0) - (x.casos_abiertos || 0),
    alertas: (x, y) => { const a = alertasDe(x), b = alertasDe(y); return (b.rojas - a.rojas) || (b.avisos - a.avisos); },
    enlace: (x, y) => String(ultimoUso(y)?.ultimo || "").localeCompare(String(ultimoUso(x)?.ultimo || "")),
  };
  function pasa(c) {
    const f = E.cli.filtros, a = alertasDe(c), q = sinAcentos(E.q);
    if (f.etapa && (c.etapa || "") !== f.etapa) return false;
    if (f.plan && planDe(c) !== f.plan) return false;
    if (f.alertas === "alerta" && !a.rojas) return false;
    if (f.alertas === "aviso" && !(a.avisos && !a.rojas)) return false;
    if (f.alertas === "vencida" && !vencida(c)) return false;
    if (f.alertas === "suspendida" && c.estado === "activa") return false;
    if (f.alertas === "ok" && (a.rojas || a.avisos)) return false;
    if (q && !sinAcentos(`${c.nombre} ${planDe(c)} ${c.vertical || ""} ${c.asistente || ""} ${ETAPAS[c.etapa] || ""}`).includes(q)) return false;
    return true;
  }
  const celdaEnlace = (c) => { const u = ultimoUso(c); if (u === undefined) return `<span class="esc-tenue">…</span>`; if (!u.activos) return `<span class="esc-tenue" title="Esta cuenta no tiene enlaces activos">ninguno</span>`; return `<span title="${u.ultimo ? esc(fechaHora(u.ultimo)) : "Nadie lo ha abierto todavía"}">${esc(hace(u.ultimo))}</span><span class="esc-chico">${u.activos} ${u.activos === 1 ? "activo" : "activos"}</span>`; };
  function tabla() {
    const el = lista(); if (!el || tab !== "cli" || E.cli.sub !== "cuentas") return;
    const f = E.cli.filtros, planes = [...new Set(cuentasCli.map(planDe))].sort((a, b) => a.localeCompare(b, "es"));
    const filas = cuentasCli.filter(pasa).sort((x, y) => E.cli.sentido * ORDENES[E.cli.orden](x, y));
    const conAlerta = cuentasCli.filter((c) => alertasDe(c).rojas).length, hayFiltro = f.etapa || f.plan || f.alertas || E.q;
    const filtro = (id, nombre, clave, ops) => `<label class="esc-filtro${f[clave] ? " con" : ""}">${nombre}<select id="${id}" data-esc-filtro="${clave}">${ops.map(([v, n]) => `<option value="${esc(v)}"${f[clave] === v ? " selected" : ""}>${esc(n)}</option>`).join("")}</select></label>`;
    const th = (k, n, cls = "") => `<th scope="col"${cls ? ` class="${cls}"` : ""}${E.cli.orden === k ? ` aria-sort="${E.cli.sentido === 1 ? "ascending" : "descending"}"` : ""}><button type="button" data-esc-orden="${k}" title="Ordenar por esta columna">${n}${E.cli.orden === k ? (E.cli.sentido === 1 ? " ↑" : " ↓") : ""}</button></th>`;
    const foco = document.activeElement?.closest?.("#escLista tr[data-esc-cuenta]")?.dataset.escCuenta, selFoco = document.activeElement?.id;
    const txt = (c, a) => `${c.nombre}: plan ${planDe(c)}${c.etapa ? ", etapa " + (ETAPAS[c.etapa] || c.etapa).toLowerCase() : ""}${c.estado === "activa" ? "" : ", membresía suspendida"}${a.rojas ? `, ${a.rojas} ${a.rojas === 1 ? "alerta" : "alertas"}` : ""}. Abrir el detalle`;
    el.innerHTML = `<div class="esc-filtros">
        ${filtro("escFiltroEtapa", "Etapa", "etapa", [["", "Todas"], ["alta", "Alta"], ["prueba", "Prueba"], ["activa", "Activa"]])}
        ${filtro("escFiltroPlan", "Plan", "plan", [["", "Todos"], ...planes.map((p) => [p, p])])}
        ${filtro("escFiltroAlertas", "Alertas", "alertas", [["", "Todas"], ["alerta", "Con alertas"], ["aviso", "Solo avisos"], ["vencida", "Pago vencido"], ["suspendida", "Suspendidas"], ["ok", "Sin alertas"]])}
        ${hayFiltro ? `<button type="button" class="esc-limpiar" data-esc-limpiar>Quitar filtros</button>` : ""}
        <span class="esc-cuantas">${filas.length === cuentasCli.length ? `${filas.length} cuentas` : `${filas.length} de ${cuentasCli.length} cuentas`}${conAlerta ? ` · ${conAlerta} con alertas` : ""} · ${E.cli.orden === "urgencia" ? "lo más urgente primero" : `<button type="button" class="esc-limpiar" data-esc-orden="urgencia">Volver a lo más urgente</button>`}</span></div>
      <table class="esc-tabla"><thead><tr>${th("nombre", "Cuenta")}${th("plan", "Plan")}${th("etapa", "Etapa")}${th("pagado", `Pagado<span class="esc-largo"> hasta</span>`)}${th("mensajes", "Msj. 7 d", "n")}${th("casos", "Casos", "n")}${th("alertas", "Alertas")}${th("enlace", `Enlace<span class="esc-largo">: último uso</span>`)}</tr></thead>
      <tbody>${filas.map((c) => {
        const a = alertasDe(c), on = c.estado === "activa", v = vencida(c), sel = E.cli.sel === c.id;
        return `<tr data-esc-cuenta="${esc(c.id)}" class="${sel ? "esc-sel" : ""}">
          <td><button type="button" class="esc-nom" aria-label="${esc(txt(c, a))}" aria-expanded="${sel}"><i class="${on ? "" : "off"}"></i><span>${esc(c.nombre)}</span>${on ? "" : ` <span class="esc-pill susp">Suspendida</span>`}</button><span class="esc-bajo">${esc([String(c.vertical || "").replace(/_/g, " "), c.modo_demo ? "modo demo" : ""].filter(Boolean).join(" · "))}</span></td>
          <td>${esc(planDe(c))}</td>
          <td>${c.etapa ? `<span class="esc-pill ${esc(c.etapa)}">${esc(ETAPAS[c.etapa] || c.etapa)}</span>` : `<span class="esc-tenue">—</span>`}</td>
          <td>${c.pagado_hasta ? `<span class="${v ? "esc-venc" : ""}" title="${esc(fechaCorta(c.pagado_hasta))}">${esc(fechaBreve(c.pagado_hasta))}</span>${v ? `<span class="esc-chico esc-venc">vencida</span>` : ""}` : `<span class="esc-tenue">sin fecha</span>`}</td>
          <td class="n">${c.mensajes_7d || `<span class="esc-tenue">0</span>`}</td><td class="n">${c.casos_abiertos ? `<b>${c.casos_abiertos}</b>` : `<span class="esc-tenue">0</span>`}</td>
          <td>${a.hay ? chipSalud(a.nivel, a.nivel === "alerta" ? a.rojas : a.avisos) : `<span class="esc-tenue">…</span>`}</td>
          <td data-esc-uso="${esc(c.id)}">${celdaEnlace(c)}</td></tr>`;
      }).join("") || `<tr><td colspan="8" class="esc-tenue" style="padding:28px 10px;cursor:default">${cuentasCli.length ? "Ninguna cuenta con esos filtros." : "Sin clientes todavía. Las cuentas de Digital Whisper aparecen aquí."}</td></tr>`}</tbody></table>`;
    if (foco) el.querySelector(`tr[data-esc-cuenta="${CSS.escape(foco)}"] .esc-nom`)?.focus(); else if (selFoco && /^escFiltro/.test(selFoco)) document.getElementById(selFoco)?.focus();
  }
  // El último uso del enlace sale de la misma función que hoy usa «Salud y uso» (una lectura por cuenta; nunca trae la clave).
  async function enlacesDeTodas() {
    if (Date.now() - E.cli.enlacesEn < 60000) return;
    E.cli.enlacesEn = Date.now();
    await Promise.all(cuentasCli.map(async (c) => {
      try { const r = await llamarOp({ accion: "enlaces", empresa_id: c.id }); E.cli.enlaces.set(c.id, r.enlaces || []); } catch (x) { E.cli.enlaces.set(c.id, E.cli.enlaces.get(c.id) || []); }
      const td = lista()?.querySelector(`[data-esc-uso="${CSS.escape(c.id)}"]`); if (td) td.innerHTML = celdaEnlace(c);
    }));
  }

  function elegirCuenta(id) {
    E.cli.sel = id;
    app().classList.toggle("esc-con-detalle", !!id);
    lista().querySelectorAll("tr[data-esc-cuenta]").forEach((r) => { const s = r.dataset.escCuenta === id; r.classList.toggle("esc-sel", s); r.querySelector(".esc-nom")?.setAttribute("aria-expanded", s); });
    $("#cuerpo").innerHTML = ""; detalle(); $("#cuerpo").scrollTop = 0;
  }
  const cerrar = `<button type="button" class="esc-cerrar" data-esc-cerrar aria-label="Cerrar el detalle"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button>`;
  function cabecera(c) {
    const on = c.estado === "activa", a = alertasDe(c);
    return `<div class="esc-det-cab"><div><h2>${esc(c.nombre)}</h2>
      <div class="sub">${esc([planDe(c), String(c.vertical || "").replace(/_/g, " "), c.asistente ? "asistente " + c.asistente : "", c.modo_demo ? "modo demo" : ""].filter(Boolean).join(" · "))}</div>
      <div class="esc-chips"><span class="estado ${on ? "on" : "off"}">${on ? "Membresía activa" : "Membresía suspendida"}</span>${c.etapa ? `<span class="esc-pill ${esc(c.etapa)}">Etapa: ${esc(String(ETAPAS[c.etapa] || c.etapa).toLowerCase())}</span>` : ""}<span data-salud-chip="${esc(c.id)}">${a.hay ? chipSalud(a.nivel, a.nivel === "alerta" ? a.rojas : a.avisos) : ""}</span></div></div>${cerrar}</div>`;
  }
  function resumen(c) {
    const on = c.estado === "activa", v = vencida(c), est = E.cli.estados.get(c.id);
    return `<div class="datos3"><div><b>${c.mensajes_7d}</b><span>mensajes reales 7 d</span></div><div><b>${c.casos_abiertos}</b><span>casos abiertos</span></div><div><b>${c.contactos_alerta}</b><span>reciben alertas</span></div></div>
      <button class="interruptor ${on ? "on" : ""}" data-sw="${esc(c.id)}" data-on="${on ? 1 : 0}"><span class="pista"></span><span class="tx">
        <b>${on ? "Membresía activa" : "Membresía suspendida"}</b>
        <span>${on ? "El asistente atiende por WhatsApp y la web, y el panel está en vivo. Toca para suspender." : "El asistente no responde y el panel está en pausa. Toca para reactivar."}</span></span></button>
      <div class="sub" style="margin-top:6px">${c.estado_motivo ? esc(c.estado_motivo) + " · " : ""}${c.estado_cambiado_en ? esc(hora(c.estado_cambiado_en)) : ""}</div>
      <div class="esc-campos">
        ${c.etapa ? `<label>Etapa de la cuenta<select data-etapa="${esc(c.id)}">${[["alta", "Alta (se está configurando)"], ["prueba", "Prueba"], ["activa", "Activa (cliente en servicio)"]].map(([k, n]) => `<option value="${k}" ${c.etapa === k ? "selected" : ""}>${n}</option>`).join("")}</select></label>` : ""}
        <div><label for="escFecha">Pagado hasta${v ? ' <span class="etq nec">vencida</span>' : ""}</label><div class="esc-junto"><input id="escFecha" type="date" value="${esc(c.pagado_hasta || "")}" data-fecha="${esc(c.id)}"><button class="btn" data-mes="${esc(c.id)}">+1 mes</button></div></div>
      </div>
      <label class="chk"><input type="checkbox" data-auto="${esc(c.id)}" ${c.suspension_automatica ? "checked" : ""}> Suspender sola si vence (3 días de gracia)</label>
      <h3 class="esc-h">Canales y alta</h3>${listaEstado(est) || `<div class="sub">Sin datos del alta.</div>`}
      ${c.etapa === "alta" || est?.alta ? `<div class="acciones"><button class="btn" data-enlace="${esc(c.id)}">${c.etapa === "alta" ? "Nuevo enlace de alta" : "Enlace para revisar el alta"}</button></div><div data-enlace-de="${esc(c.id)}"></div>` : ""}
      <h3 class="esc-h">Abrir</h3>
      <div class="enlaces"><button type="button" data-abrir="panel" data-id="${esc(c.id)}">Panel en vivo</button>
        ${c.web ? `<a href="${url(c.web)}" target="_blank" rel="noopener">Web con IA</a>` : ""}${c.wa_demo ? `<a href="${url(c.wa_demo)}" target="_blank" rel="noopener">WhatsApp (demo)</a>` : ""}
        ${c.wa_visitante ? `<a href="${url(c.wa_visitante)}" target="_blank" rel="noopener">Probar WhatsApp</a>` : ""}${c.wa_alertas ? `<button type="button" data-abrir="wa_alertas" data-id="${esc(c.id)}">Activar alertas</button>` : ""}</div>
      ${c.modo_demo ? `<h3 class="esc-h">Preparar la demo</h3><div class="sub">Histórico de ejemplo: ${c.historico_demo} mensajes. «Borrar pruebas» deja solo el ejemplo; «Nuevo histórico» lo vuelve a generar hasta hoy (borra también las pruebas).</div>
        <div class="acciones"><button class="btn" data-limpiar="${esc(c.id)}">Borrar pruebas</button><button class="btn" data-demo="${esc(c.id)}">Nuevo histórico</button></div>` : ""}`;
  }
  function detalle() {
    const cuerpo = $("#cuerpo"), s = E.cli.sel;
    app().classList.toggle("esc-con-detalle", !!s);
    if (s === "nuevo") { cuerpo.innerHTML = `<div class="esc-det"><div class="esc-det-fijo"><div class="esc-det-cab" style="padding-bottom:14px"><div><h2>Nuevo cliente</h2></div>${cerrar}</div></div>${tarjetaNuevo()}</div>`; cuerpo.querySelector("#ncNombre")?.focus(); return; }
    const c = cuentasCli.find((x) => x.id === s);
    if (!c) { cuerpo.innerHTML = ""; return; }
    const conContenido = c.etapa && c.etapa !== "alta", previo = cuerpo.querySelector(`.esc-det[data-esc-de="${CSS.escape(c.id)}"]`);
    if (previo) {   // después de una acción: se pone al día la cabecera y el resumen; las demás pestañas se quedan como están
      const alta = previo.querySelector("[data-enlace-de]"), guardado = alta ? [...alta.childNodes] : [];
      previo.querySelector(".esc-det-cab").outerHTML = cabecera(c);
      previo.querySelector('[data-esc-panel="resumen"]').innerHTML = resumen(c);
      previo.querySelector("[data-enlace-de]")?.append(...guardado);
      return;
    }
    cuerpo.innerHTML = `<div class="esc-det" data-esc-de="${esc(c.id)}"><div class="esc-det-fijo">${cabecera(c)}
        <div class="esc-tabs" role="tablist" aria-label="Detalle de la cuenta">${TABS.filter(([k]) => k !== "contenido" || conContenido).map(([k, n]) => `<button type="button" role="tab" id="escTab-${k}" data-esc-tab="${k}" aria-selected="false" aria-controls="escPanel-${k}">${n}</button>`).join("")}</div></div>
      <div role="tabpanel" id="escPanel-resumen" data-esc-panel="resumen" aria-labelledby="escTab-resumen">${resumen(c)}</div>
      <div role="tabpanel" id="escPanel-plan" data-esc-panel="plan" aria-labelledby="escTab-plan" hidden><div data-plan-de="${esc(c.id)}" class="sub">Cargando…</div></div>
      ${conContenido ? `<div role="tabpanel" id="escPanel-contenido" data-esc-panel="contenido" aria-labelledby="escTab-contenido" hidden><div data-contenido-de="${esc(c.id)}" class="sub">Cargando…</div></div>` : ""}
      <div role="tabpanel" id="escPanel-salud" data-esc-panel="salud" aria-labelledby="escTab-salud" hidden><div data-salud-de="${esc(c.id)}" class="sub">Cargando…</div></div>
      <div role="tabpanel" id="escPanel-enlaces" data-esc-panel="enlaces" aria-labelledby="escTab-enlaces" hidden><div data-esc-enlaces="${esc(c.id)}" class="sub">Cargando…</div></div></div>`;
    abrirTab(conContenido || E.cli.tab !== "contenido" ? E.cli.tab : "resumen");
  }
  function abrirTab(t) {
    const d = $("#cuerpo .esc-det"), id = E.cli.sel; if (!d) return;
    E.cli.tab = t;
    d.querySelectorAll("[data-esc-tab]").forEach((b) => { const s = b.dataset.escTab === t; b.setAttribute("aria-selected", s); b.tabIndex = s ? 0 : -1; });
    d.querySelectorAll("[data-esc-panel]").forEach((p) => { p.hidden = p.dataset.escPanel !== t; });
    const p = d.querySelector(`[data-esc-panel="${t}"]`); if (!p) return;
    // Cada pestaña llama, la primera vez que se abre, a la misma función que su desplegable del celular.
    if (t === "plan" && !p.dataset.cargado) { p.dataset.cargado = "1"; pintarPlanCuenta(id); }
    if (t === "contenido" && !p.dataset.cargado) { p.dataset.cargado = "1"; pintarContenidoCuenta(id); }
    if ((t === "salud" || t === "enlaces") && !d.dataset.saludCargada) { d.dataset.saludCargada = "1"; cargarSaludCuenta(id); }
  }
  // «Salud y uso» se pinta con las mismas secciones del celular, menos la de enlaces, que va en la pestaña «Enlaces» como tabla.
  pintarSaludCuenta = function (id, c, u, en, sin) {
    if (!E.activo) return o.pintarSaludCuenta(id, c, u, en, sin);
    o.pintarSaludCuenta(id, c, u, en, ["enlaces"]);
    E.cli.enlaces.set(id, en.enlaces || []);
    const s = E.cli.salud.get(id); if (s) { s.nivel = c.nivel; s.alertas = c.alertas; }
    pintarEnlaces(id, en);
    const cu = cuentasCli.find((x) => x.id === id), td = lista()?.querySelector(`[data-esc-uso="${CSS.escape(id)}"]`); if (cu && td) td.innerHTML = celdaEnlace(cu);
  };
  // (N1 · 9-dic, pedido de Matías) Los revocados que todavía no vencen se pueden reactivar (el mismo enlace vuelve a abrir).
  // Solo el admin (cli_enlace_reactivar), con confirmación; queda anotado quién y cuándo. El botón lo atiende novedades-oficina.js.
  function reactivables(id, viejos, dia) {
    const rs = viejos.filter((x) => x.reactivable); if (!rs.length) return "";
    return `<h3 class="esc-h">Revocados que todavía no vencen</h3><table class="esc-tabla esc-enl"><tbody>${rs.map((x) => `<tr><td><b>${esc(x.persona || "Sin nombre")}</b><span class="esc-chico">revocado el ${dia(x.revocado)} · vence el ${dia(x.vence)}</span></td>
      <td><span class="esc-chico">${Number(x.usos || 0)} ${Number(x.usos) === 1 ? "uso" : "usos"} · último ${esc(hace(x.ultimo_uso))}</span></td>
      <td><div class="esc-acc"><button type="button" class="btn esc-mini" data-enl-reactivar="${Number(x.id)}" data-id="${esc(id)}" data-persona="${esc(x.persona || "Sin nombre")}" data-vence="${esc(dia(x.vence))}">Reactivar</button></div></td></tr>`).join("")}</tbody></table>`;
  }
  function pintarEnlaces(id, en) {
    const el = document.querySelector(`[data-esc-enlaces="${CSS.escape(id)}"]`); if (!el) return;
    const todos = en.enlaces || [], activos = todos.filter((x) => x.vigente), viejos = todos.filter((x) => !x.vigente);
    const dia = (f) => (f ? esc(fechaCorta(diaQuito(f))) : "—");
    el.innerHTML = `<div>Quién puede abrir el panel o la cuenta con un enlace personal. Aquí se ve quién lo tiene y cuándo lo usó; el enlace mismo no se vuelve a mostrar.</div>
      ${activos.length ? `<table class="esc-tabla esc-enl"><thead><tr><th scope="col">Persona</th><th scope="col">Último uso</th><th scope="col">Vence</th><th scope="col"><span style="position:absolute;clip:rect(0 0 0 0)">Acción</span></th></tr></thead><tbody>
        ${activos.map((x) => `<tr><td><b>${esc(x.persona || "Sin nombre")}</b>${x.tipo === "legado" && !/compartido de antes/i.test(x.persona || "") ? '<br><span class="etq tu">compartido de antes</span>' : ""}<span class="esc-chico"${x.creado_por ? ` title="Lo creó ${esc(x.creado_por)}"` : ""}>creado el ${dia(x.creado)}</span></td>
          <td><span title="${esc(fechaHora(x.ultimo_uso))}">${esc(hace(x.ultimo_uso))}</span><span class="esc-chico">${Number(x.usos || 0)} ${Number(x.usos) === 1 ? "uso" : "usos"}</span></td><td>${dia(x.vence)}</td>
          <td><div class="esc-acc">${x.tipo === "legado" ? `<button class="btn esc-mini" data-salud-accion="gracia" data-id="${esc(id)}">+30 días</button>` : ""}<button type="button" class="btn esc-peligro" data-esc-revocar="${x.id}" data-id="${esc(id)}" data-tipo="${esc(x.tipo || "")}" data-persona="${esc(x.persona || "Sin nombre")}">Revocar</button></div></td></tr>`).join("")}</tbody></table>`
        : `<div class="esc-nota">Ningún enlace activo en esta cuenta.</div>`}
      ${reactivables(id, viejos, dia)}
      ${viejos.filter((x) => !x.reactivable).length ? `<details style="margin-top:12px"><summary>Revocados o vencidos (${viejos.filter((x) => !x.reactivable).length})</summary>${viejos.filter((x) => !x.reactivable).slice(0, 12).map((x) => `<div style="margin-top:6px">${esc(x.persona || "Sin nombre")} · ${x.revocado ? "revocado el " + dia(x.revocado) : "venció el " + dia(x.vence)} · último uso ${esc(hace(x.ultimo_uso))}</div>`).join("")}</details>` : ""}
      <h3 class="esc-h">Dar un enlace nuevo</h3>
      <div class="fila2" style="margin-top:0"><input class="salud-in" maxlength="80" placeholder="Nombre o cargo de la persona" aria-label="Nombre o cargo de la persona" data-enlace-persona="${esc(id)}"><button class="btn" style="flex:0 0 auto" data-salud-accion="enlace" data-id="${esc(id)}">Crear enlace</button></div>
      <div data-enlace-nuevo="${esc(id)}"></div>
      <div class="esc-nota">Cada enlace es de una persona, vence a los ${en.ajustes?.dias ?? 90} días y se renueva solo mientras lo use. Al crearlo se muestra una sola vez. El «Enlace para abrir su cuenta» (sin correo) está en «Plan y pagos».</div>`;
  }
  function subpagina() {
    const cuerpo = $("#cuerpo"), s = E.cli.sub;
    cuerpo.innerHTML = s === "producto" ? tarjetaProducto() : s === "ia" ? tarjetaIA() : tarjetaSalud();
    const d = cuerpo.querySelector("details[data-producto], details[data-ia]"); if (d) d.open = true;   // dispara la misma carga que «Abrir» en el celular
    if (s === "salud") { if (saludTodo) pintarSaludTodo(); cargarSaludTodo(); }
  }

  // ---------- Clics y teclado de lo nuevo (lo demás lo atienden los manejadores de index.html) ----------
  function clicLista(e) {
    const p = e.target.closest("[data-esc-para]"); if (p) return elegirPara(Number(p.dataset.escPara));
    const w = e.target.closest("[data-esc-tel]"); if (w) { waChat = w.dataset.escTel; return irA("wa"); }
    const or = e.target.closest("[data-esc-orden]"); if (or) { const k = or.dataset.escOrden; if (E.cli.orden === k && k !== "urgencia") E.cli.sentido *= -1; else { E.cli.orden = k; E.cli.sentido = 1; } return tabla(); }
    if (e.target.closest("[data-esc-limpiar]")) { E.cli.filtros = { etapa: "", plan: "", alertas: "" }; E.q = ""; const b = document.getElementById("escBuscar"); if (b) b.value = ""; return tabla(); }
    const f = e.target.closest("tr[data-esc-cuenta]"); if (f) elegirCuenta(f.dataset.escCuenta);
  }
  function cambioLista(e) { const s = e.target.closest("[data-esc-filtro]"); if (s) { E.cli.filtros[s.dataset.escFiltro] = s.value; tabla(); } }
  // En la tabla y en las listas, las flechas pasan de una fila a la siguiente; Enter o espacio la abren (son botones).
  function teclaLista(e) {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    const b = e.target.closest?.(".esc-nom, .esc-item, .fila"); if (!b) return;
    const todos = [...lista().querySelectorAll(".esc-nom, .esc-item, .fila")].filter((x) => x.offsetParent !== null), i = todos.indexOf(b) + (e.key === "ArrowDown" ? 1 : -1);
    if (todos[i]) { e.preventDefault(); todos[i].focus(); }
  }
  function cerrarDetalle() { const id = E.cli.sel; if (!id) return; elegirCuenta(null); lista().querySelector(`tr[data-esc-cuenta="${CSS.escape(String(id))}"] .esc-nom`)?.focus(); }
  function clicBarra(e) {
    const s = e.target.closest("[data-esc-sub]"); if (s) { E.cli.sub = s.dataset.escSub; if (E.cli.sel === "nuevo") E.cli.sel = null; return irA("cli"); }
    if (e.target.closest("[data-esc-nuevo]")) { E.cli.sub = "cuentas"; E.cli.sel = "nuevo"; return irA("cli"); }
  }
  document.addEventListener("click", async (e) => {
    if (!E.activo) return;
    const t = e.target.closest("#cuerpo [data-esc-tab]"); if (t) return abrirTab(t.dataset.escTab);
    if (e.target.closest("#cuerpo [data-esc-cerrar]")) return cerrarDetalle();
    if (e.target.closest("#cuerpo [data-pc-accion]")) E.cli.planEn = 0;   // un pago o un cambio de plan: el plan de la tabla se vuelve a pedir
    const rv = e.target.closest("#cuerpo [data-esc-revocar]");
    if (rv) {   // cambia un acceso: siempre con confirmación, y en la computadora dice de quién es el enlace
      const id = rv.dataset.id, c = cuentasCli.find((x) => x.id === id), donde = c ? ` en ${c.nombre}` : "";
      // El «enlace compartido de antes» es uno solo para toda la cuenta (el que se repartía antes de los enlaces personales).
      const pregunta = rv.dataset.tipo === "legado"
        ? `¿Revocar el enlace compartido de antes${donde}? Deja de abrir en el acto para todas las personas que lo tengan, y «Panel en vivo» de esta cuenta también deja de abrir. Para volver a dar acceso se crea un enlace personal.`
        : `¿Revocar el enlace de «${rv.dataset.persona}»${donde}? Deja de abrir en el acto.`;
      if (!confirm(pregunta)) return;
      rv.disabled = true;
      // Solo ese enlace de esa cuenta: la función recibe los dos identificadores y la base revoca la fila que coincide con ambos.
      try {
        const r = await llamarOp({ accion: "enlace_revocar", empresa_id: id, id: Number(rv.dataset.escRevocar) });
        if (r.ok === false) throw new Error("ese enlace ya no estaba activo");
        toast("Enlace revocado"); await cargarSaludCuenta(id);
      } catch (x) { toast("No se pudo revocar: " + x.message); rv.disabled = false; }
    }
  });
  // La etapa y la fecha se guardan al cambiarlas (como hoy); la tabla se pone al día sin esperar otra carga.
  document.addEventListener("change", (e) => {
    if (!E.activo || tab !== "cli") return;
    const et = e.target.closest("#cuerpo select[data-etapa]"), f = e.target.closest("#cuerpo input[data-fecha]"), c = cuentasCli.find((x) => x.id === (et?.dataset.etapa || f?.dataset.fecha));
    if (!c) return;
    if (et) c.etapa = et.value; if (f) c.pagado_hasta = f.value || null;
    tabla();
  });
  document.addEventListener("keydown", (e) => {
    if (!E.activo) return;
    const campo = /^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName || "");
    const pest = e.target.closest?.("#cuerpo [data-esc-tab]");
    if (pest && ["ArrowRight", "ArrowLeft", "Home", "End"].includes(e.key)) {   // pestañas: flechas, Inicio y Fin
      const ps = [...pest.parentNode.querySelectorAll("[data-esc-tab]")], i = ps.indexOf(pest), n = e.key === "Home" ? 0 : e.key === "End" ? ps.length - 1 : (i + (e.key === "ArrowRight" ? 1 : -1) + ps.length) % ps.length;
      e.preventDefault(); abrirTab(ps[n].dataset.escTab); return ps[n].focus();
    }
    if (e.key === "Escape" && !campo && tab === "cli" && E.cli.sub === "cuentas" && E.cli.sel && !document.querySelector(".cw-mfa")) { e.preventDefault(); return cerrarDetalle(); }
    if (e.key !== "/" || e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || "")) return;
    e.preventDefault(); document.getElementById("escBuscar")?.focus();
  });
  window.addEventListener("visibilitychange", () => { if (!document.hidden) { E.volviendo = true; setTimeout(() => { E.volviendo = false; }, 0); } }, true);

  // ---------- Navegación ----------
  irA = async function (t) {
    if (!E.activo) return o.irA(t);
    const b = document.getElementById("escBuscar");
    if (t !== tab) { E.q = ""; if (b) b.value = ""; lista().innerHTML = ""; }
    seccion(t);
    await o.irA(t);
    if (b) { b.placeholder = t === "cli" ? "Buscar cuenta" : t === "wa" ? "Buscar chat" : "Buscar"; b.disabled = !(t === "cli" || t === "wa" || t === "para"); }
    if (t === "para") barra("para");
  };
  MQ.addEventListener("change", (e) => { if (e.matches) activar(); else desactivar(); if (!app().classList.contains("oculto")) irA(tab); });
  if (MQ.matches) { activar(); if (!app().classList.contains("oculto")) irA(tab); }
})();

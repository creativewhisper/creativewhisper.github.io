// Oficina CW · Novedades y Comentarios de clientes (N1 · 9-dic-2026, pedido de Matías).
//
// Novedades: borradores (grande o menor; título, puntos, imagen y destino; a quién va; versión de tú, de usted y en inglés),
// «Ver como cliente» a 1366 y a 390, «Publicar» y «Retirar» (solo con la sesión de admin: dw_novedad_publicar / dw_novedad_retirar
// lo exigen en la base) y los números de cada una (cuántas personas la vieron y cuántas tocaron el botón).
// Comentarios: lo que el asistente anotó para el equipo (dudas, errores y consejos), con filtros y estado; los errores primero.
// También: la tarjeta de «Para ti» cuando entran comentarios nuevos y el botón «Reactivar» de los enlaces revocados.
//
// Usa lo de index.html (sb, $, esc, toast, tab, irA, cargarSaludCuenta, cuentasCli). Lo que escribieron los clientes se muestra
// escapado y es un dato: nada de aquí lo ejecuta.
(function () {
  "use strict";
  const N = window.OfiN1 = { lista: [], num: new Map(), sel: null, empresas: null, abiertos: [], filtro: { tipo: "", cuenta: "", estado: "abiertos" }, comNuevos: 0, comErrores: 0, resolver: new Set() };
  const DESTINOS = [["", "—"], ["inicio", "Inicio"], ["aprobar", "Aprobar"], ["crear", "Crear un post"], ["mercado", "Mercado"], ["ads", "Ads"], ["competencia", "Competencia"], ["produccion", "Producción (solo Empresas)"], ["semana", "Tu semana"], ["marca", "Tu marca"], ["canales", "Canales"], ["estado", "Estado"], ["asistente", "Abrir el asistente"], ["marcas", "Cambiar de marca"]];
  const REQ = [["", "todas las cuentas"], ["competencia", "con Competencia"], ["mercado", "con Mercado"], ["ads", "con Ads"], ["tema", "con color por marca"], ["produccion", "con Producción"]];
  const ALC = { todas: "Todas las cuentas", empresas: "Solo Empresas", suscripcion: "Solo suscripción", cuenta: "Una cuenta" };
  const fecha = (f) => (f ? new Date(f).toLocaleString("es-EC", { timeZone: "America/Guayaquil", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "—");
  const tx = (j, k) => (j && typeof j === "object" ? String(j[k] ?? "") : "");
  const opciones = (lista, v) => lista.map(([k, n]) => `<option value="${esc(k)}"${k === (v ?? "") ? " selected" : ""}>${esc(n)}</option>`).join("");

  async function empresas() {
    if (N.empresas) return N.empresas;
    const { data } = await sb.from("empresas").select("id,nombre,slug,config").eq("tipo", "cliente").order("nombre");
    N.empresas = (Array.isArray(data) ? data : []).map((e) => ({ id: e.id, nombre: e.nombre, slug: e.slug, ud: e.config?.trato === "usted" }));
    return N.empresas;
  }
  const nombreDe = (id) => N.empresas?.find((e) => e.id === id)?.nombre ?? "—";

  // ================= Novedades =================
  async function cargar() {
    const [{ data, error }, nums] = await Promise.all([sb.from("dw_novedades").select("*").order("estado").order("creado", { ascending: false }), sb.rpc("dw_novedades_numeros"), empresas()]);
    if (error) throw error;
    N.lista = Array.isArray(data) ? data : []; N.num = new Map((Array.isArray(nums.data) ? nums.data : []).map((x) => [Number(x.novedad_id), x]));
  }
  const ORDEN = { borrador: 0, publicada: 1, retirada: 2 };
  function fila(n) {
    const m = N.num.get(n.id) || {}, pub = n.estado !== "borrador";
    return `<div class="card nv-of" data-nv-id="${n.id}" style="--color:${n.estado === "publicada" ? "#3EA398" : n.estado === "retirada" ? "#6B6259" : "#F5A300"}">
      <div class="marca">${n.tipo === "grande" ? "Grande · tarjeta al entrar" : "Menor · campana"} · <span class="nv-est nv-${n.estado}">${n.estado === "borrador" ? "Borrador (sin publicar)" : n.estado === "publicada" ? "Publicada" : "Retirada"}</span></div>
      <div class="tit">${esc(tx(n.titulo, "tu") || "(sin título)")}</div>
      <div class="sub">${esc(ALC[n.alcance] || n.alcance)}${n.alcance === "cuenta" ? ` · ${esc(nombreDe(n.empresa_id))}` : ""}${n.destino ? ` · lleva a ${esc((DESTINOS.find((d) => d[0] === n.destino) || [])[1] || n.destino)}` : ""}${n.tipo === "grande" ? ` · ${(n.puntos || []).length} puntos` : ` · «${esc(tx(n.linea, "tu"))}»`}</div>
      ${pub ? `<div class="nv-num"><span><b>${Number(m.vieron || 0)}</b> la vieron</span><span><b>${Number(m.tocaron || 0)}</b> tocaron ${n.tipo === "grande" ? "«Ver la novedad»" : "el aviso"}</span>${n.tipo === "grande" ? `<span><b>${Number(m.despues || 0)}</b> «Después»</span>` : ""}<span><b>${Number(m.cuentas || 0)}</b> cuentas</span></div>
        <div class="sub">Publicada ${esc(fecha(n.publicada_en))}${n.publicada_por ? ` por ${esc(n.publicada_por)}` : ""}${n.retirada_en ? ` · retirada ${esc(fecha(n.retirada_en))}` : ""}</div>` : ""}
      ${n.nota ? `<details><summary>Nota interna</summary><div class="largo">${esc(n.nota)}</div></details>` : ""}
      <div class="acciones">${n.estado === "borrador" ? `<button class="btn pri" data-nv-acc="editar">Editar</button>` : ""}<button class="btn" data-nv-acc="ver">Ver como cliente</button>
        ${n.estado === "borrador" ? `<button class="btn" data-nv-acc="publicar">Publicar</button><button class="btn" data-nv-acc="borrar">Borrar</button>` : n.estado === "publicada" ? `<button class="btn" data-nv-acc="retirar">Retirar</button>` : ""}</div>
    </div>`;
  }
  async function pintarNovedades() {
    await cargar(); if (tab !== "nov") return;
    if (N.sel) return editor();
    const l = [...N.lista].sort((a, b) => (ORDEN[a.estado] - ORDEN[b.estado]) || String(b.creado).localeCompare(String(a.creado)));
    $("#cuerpo").innerHTML = `<div class="nv-cab"><p>Lo nuevo de Digital Whisper para los clientes. Las <b>grandes</b> salen como tarjeta al entrar (Studio, panel de escucha y Mi cuenta), una vez por persona; las <b>menores</b>, en la campana. Nada sale hasta que tú tocas «Publicar».</p>
      <button class="btn pri" data-nv-acc="nueva" type="button">Nueva novedad</button></div>
      ${l.map(fila).join("") || `<div class="vacio"><b>Sin novedades</b>Crea la primera con «Nueva novedad».</div>`}`;
  }

  // ---------- El editor de un borrador ----------
  const vacia = () => ({ id: null, tipo: "grande", alcance: "todas", empresa_id: null, titulo: {}, puntos: [], linea: {}, boton: {}, destino: "", imagen: "", nota: "" });
  async function editor() {
    const n = N.sel === "nueva" ? (N.borrador ||= vacia()) : N.lista.find((x) => x.id === N.sel);
    if (!n) { N.sel = null; return pintarNovedades(); }
    const emps = await empresas();
    if (!N.abiertos.length) { const { data } = await sb.from("dw_comentarios").select("id,tipo,texto,empresa_id").neq("estado", "resuelto").order("creado", { ascending: false }).limit(40); N.abiertos = Array.isArray(data) ? data : []; }
    const pts = [...(n.puntos || [])]; while (pts.length < 6) pts.push({});
    const tri = (pref, j, ph) => `<div class="nv-tri"><label>De tú<input data-f="${pref}.tu" maxlength="220" value="${esc(tx(j, "tu"))}" placeholder="${esc(ph)}"></label><label>De usted<input data-f="${pref}.ud" maxlength="220" value="${esc(tx(j, "ud"))}"></label><label>En inglés (opcional)<input data-f="${pref}.en" maxlength="220" value="${esc(tx(j, "en"))}"></label></div>`;
    $("#cuerpo").innerHTML = `<div class="card nv-ed" style="--color:#F5A300">
      <div class="marca">${n.id ? `Borrador #${n.id}` : "Novedad nueva"} · sin publicar</div>
      <div class="nv-g"><label>Tipo<select data-f="tipo">${opciones([["grande", "Grande: tarjeta al entrar"], ["menor", "Menor: una línea en la campana"]], n.tipo)}</select></label>
        <label>A quién va<select data-f="alcance">${opciones(Object.entries(ALC), n.alcance)}</select></label>
        <label data-solo-cuenta ${n.alcance === "cuenta" ? "" : "hidden"}>Cuenta<select data-f="empresa_id">${opciones([["", "Elige…"], ...emps.map((e) => [e.id, e.nombre + (e.ud ? " (usted)" : "")])], n.empresa_id || "")}</select></label>
        <label>El botón lleva a<select data-f="destino">${opciones(DESTINOS, n.destino || "")}</select></label>
        <label>Imagen (opcional)<input data-f="imagen" maxlength="120" value="${esc(n.imagen || "")}" placeholder="/assets/novedades/archivo.webp"></label></div>
      <h4>Título</h4>${tri("titulo", n.titulo, "Lo nuevo de esta semana")}
      <div data-solo-grande ${n.tipo === "grande" ? "" : "hidden"}>
        <h4>Puntos <small>(2 o 3 se ven; hasta 6, el resto detrás de «Ver más». Cada cuenta ve solo los que le aplican.)</small></h4>
        ${pts.map((p, i) => `<div class="nv-pto"><b>${i + 1}</b>${tri(`p${i}`, p, "Lo que ahora puede hacer")}<div class="nv-g"><label>Solo para<select data-f="p${i}.solo">${opciones([["", "todas"], ["empresas", "Empresas"], ["suscripcion", "suscripción"]], p.solo || "")}</select></label><label>Se muestra en cuentas<select data-f="p${i}.requiere">${opciones(REQ, p.requiere || "")}</select></label><label>Su pantalla<select data-f="p${i}.ir">${opciones(DESTINOS, p.ir || "")}</select></label></div></div>`).join("")}
        <h4>Botón <small>(vacío = «Ver la novedad»)</small></h4>${tri("boton", n.boton, "Ver la novedad")}
      </div>
      <h4 data-tit-linea>${n.tipo === "grande" ? "Línea en la campana si tocan «Después»" : "La línea de la campana"}</h4>${tri("linea", n.linea, "Toca para ver lo nuevo")}
      <h4>Nota interna (no la ve el cliente)</h4><textarea class="com" data-f="nota" rows="2" maxlength="600">${esc(n.nota || "")}</textarea>
      ${N.abiertos.length ? `<details class="nv-resp"><summary>Al publicar, marcar como resueltos los comentarios que responde (${N.resolver.size})</summary>${N.abiertos.map((c) => `<label class="nv-chk"><input type="checkbox" data-resuelve="${c.id}"${N.resolver.has(c.id) ? " checked" : ""}> <span class="nv-tipo t-${esc(c.tipo)}">${esc(c.tipo)}</span> ${esc(nombreDe(c.empresa_id))}: ${esc(String(c.texto).slice(0, 140))}</label>`).join("")}</details>` : ""}
      <div class="acciones"><button class="btn pri" data-nv-acc="guardar">Guardar borrador</button><button class="btn" data-nv-acc="ver">Ver como cliente</button><button class="btn" data-nv-acc="volver">Volver</button></div>
      <div class="aviso" id="nvMsg" role="status"></div></div>`;
  }
  function leerForm() {
    const c = $("#cuerpo"), v = (k) => c.querySelector(`[data-f="${k}"]`)?.value.trim() ?? "";
    const tri = (p) => { const o = {}; for (const k of ["tu", "ud", "en"]) { const x = v(`${p}.${k}`); if (x) o[k] = x; } return o; };
    const tipo = v("tipo");
    const puntos = tipo === "grande" ? [0, 1, 2, 3, 4, 5].map((i) => ({ ...tri(`p${i}`), ...(v(`p${i}.solo`) ? { solo: v(`p${i}.solo`) } : {}), ...(v(`p${i}.requiere`) ? { requiere: v(`p${i}.requiere`) } : {}), ...(v(`p${i}.ir`) ? { ir: v(`p${i}.ir`) } : {}) })).filter((p) => p.tu || p.ud) : [];
    const alcance = v("alcance");
    return { tipo, alcance, empresa_id: alcance === "cuenta" ? v("empresa_id") || null : null, titulo: tri("titulo"), puntos, linea: tri("linea"), boton: tipo === "grande" ? tri("boton") : {}, destino: v("destino") || null, imagen: v("imagen") || null, nota: v("nota") || null };
  }
  function problemas(n, publicar) {
    const f = [];
    if (!n.titulo.tu || !n.titulo.ud) f.push("el título de tú y de usted");
    if (n.alcance === "cuenta" && !n.empresa_id) f.push("la cuenta");
    if (n.imagen && !/^\/assets\/novedades\/[a-z0-9._-]{1,80}\.(webp|png|jpg|svg)$/.test(n.imagen)) f.push("una imagen de /assets/novedades/ (sin enlaces de afuera)");
    if (n.tipo === "menor" && (!n.linea.tu || !n.linea.ud)) f.push("la línea de tú y de usted");
    if (n.tipo === "grande" && publicar && n.puntos.length < 2) f.push("al menos 2 puntos");
    if (n.tipo === "grande" && n.puntos.some((p) => !p.tu || !p.ud)) f.push("cada punto de tú y de usted");
    if (n.alcance === "suscripcion" && n.destino === "produccion") f.push("otro destino: Producción es solo de Empresas");
    return f;
  }
  async function guardar() {
    const n = leerForm(), f = problemas(n, false), m = $("#nvMsg");
    if (f.length) { m.className = "aviso mal"; m.textContent = "Falta " + f.join(", ") + "."; return false; }
    const r = N.sel === "nueva" ? await sb.from("dw_novedades").insert({ ...n, creado_por: (await sb.auth.getUser()).data?.user?.email ?? null }).select("id").single() : await sb.from("dw_novedades").update(n).eq("id", N.sel).select("id").single();
    if (r.error) { m.className = "aviso mal"; m.textContent = "No se pudo guardar: " + r.error.message; return false; }
    N.sel = r.data.id; N.borrador = null; toast("Borrador guardado (sin publicar)"); await cargar(); await editor(); return true;
  }

  // ---------- Ver como cliente: la tarjeta (o la campana) a 1366 y a 390, de tú, de usted o en inglés, Empresas o suscripción ----------
  function comoCliente(n, k, emp) {
    const t = (j) => tx(j, k) || tx(j, "tu");
    return { id: n.id || 0, titulo: t(n.titulo), trato: k, boton: t(n.boton) || null, destino: n.destino, imagen: n.imagen,
      puntos: (n.puntos || []).filter((p) => !p.solo || (p.solo === "empresas" ? emp : !emp)).map((p) => ({ texto: t(p), ir: p.ir || null })).filter((p) => p.texto) };
  }
  function documento(n, k, emp) {
    const v = comoCliente(n, k, emp);
    const cuerpo = n.tipo === "grande" ? Novedades.html(v, { puede: () => true })
      : `<div class="cp" style="position:fixed;top:12px;right:16px"><div class="cp-p" role="dialog" style="position:static"><div class="cp-h"><b>${k === "en" ? "Notifications" : "Avisos"}</b></div><ul class="cp-l"><li><button type="button" class="cp-a nuevo n-info"><span class="cp-ai">${Campana.ico("estrella")}</span><span class="cp-at"><b>${esc(v.titulo)}</b><span class="cp-ax">${esc(tx(n.linea, k) || tx(n.linea, "tu"))}</span><small>ahora · <em>${k === "en" ? "New" : "Nuevo"}</em></small></span></button></li></ul>${Novedades.pie(k, "nv-pie cp-pie")}</div></div>`;
    return `<!doctype html><html lang="${k === "en" ? "en" : "es"}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
      <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Big+Shoulders+Display:wght@800&family=Hanken+Grotesk:wght@400;500;600;700&family=IBM+Plex+Mono:wght@500;700&display=swap">
      <link rel="stylesheet" href="/assets/campana.css?v=2"><link rel="stylesheet" href="/assets/novedades.css?v=2">
      <style>body{margin:0;background:#F4F1EC;font-family:"Hanken Grotesk",system-ui,sans-serif}.cab{height:60px;background:#fff;border-bottom:1px solid #E7E1D6;display:flex;align-items:center;gap:10px;padding:0 20px;font:800 20px "Big Shoulders Display",sans-serif;text-transform:uppercase}
      .fondo{padding:24px;display:grid;gap:14px;max-width:900px}.fondo i{display:block;height:120px;background:#fff;border-radius:16px}.ae{position:fixed;right:16px;bottom:16px;width:60px;height:60px;border-radius:50%;border:3px solid #fff;box-shadow:0 0 0 1.5px #0A0908;background:conic-gradient(#F5A300 0 20%,#E32636 0 40%,#FFD7BD 0 60%,#3EA398 0 80%,#0A0908 0 100%)}</style></head>
      <body><div class="cab">Digital Whisper <span style="color:#F5A300">Studio</span></div><div class="fondo"><i></i><i></i><i></i></div>${cuerpo}<span class="ae" title="Asistente"></span></body></html>`;
  }
  function vistaPrevia(n) {
    const caja = document.createElement("div"); caja.className = "nv-prev"; caja.setAttribute("role", "dialog"); caja.setAttribute("aria-label", "Ver como cliente");
    const ESTADO = { k: "ud", emp: true };
    const pintar = () => {
      const d = documento(n, ESTADO.k, ESTADO.emp);
      caja.innerHTML = `<div class="nv-prev-in"><div class="nv-prev-cab"><b>Ver como cliente</b>
        <div class="nv-seg">${[["ud", "De usted"], ["tu", "De tú"], ["en", "Inglés"]].map(([k, t]) => `<button type="button" data-pv-k="${k}" aria-pressed="${ESTADO.k === k}">${t}</button>`).join("")}</div>
        <div class="nv-seg">${[[true, "Empresas"], [false, "Suscripción"]].map(([e, t]) => `<button type="button" data-pv-e="${e}" aria-pressed="${ESTADO.emp === e}">${t}</button>`).join("")}</div>
        <button type="button" class="btn" data-pv-cerrar>Cerrar</button></div>
        <p class="nv-prev-nota">Es la misma tarjeta que verá el cliente. En cada cuenta salen además solo los puntos de las pantallas que esa cuenta tiene (Competencia, Mercado, Ads, color de marca).</p>
        <div class="nv-marcos"><figure><figcaption>Computadora · 1366</figcaption><div class="nv-m pc"><iframe title="Vista a 1366" width="1366" height="800" sandbox="allow-same-origin"></iframe></div></figure>
        <figure><figcaption>Celular · 390</figcaption><div class="nv-m cel"><iframe title="Vista a 390" width="390" height="844" sandbox="allow-same-origin"></iframe></div></figure></div></div>`;
      caja.querySelectorAll("iframe").forEach((f) => (f.srcdoc = d));
    };
    caja.addEventListener("click", (e) => {
      const k = e.target.closest("[data-pv-k]"), em = e.target.closest("[data-pv-e]");
      if (k) { ESTADO.k = k.dataset.pvK; pintar(); } else if (em) { ESTADO.emp = em.dataset.pvE === "true"; pintar(); }
      else if (e.target.closest("[data-pv-cerrar]") || e.target === caja) caja.remove();
    });
    document.addEventListener("keydown", function f(e) { if (e.key === "Escape") { caja.remove(); document.removeEventListener("keydown", f); } });
    document.body.appendChild(caja); pintar(); caja.querySelector("[data-pv-cerrar]").focus();
  }

  async function accion(b) {
    const k = b.dataset.nvAcc, id = Number(b.closest("[data-nv-id]")?.dataset.nvId) || (typeof N.sel === "number" ? N.sel : null);
    const n = N.lista.find((x) => x.id === id);
    if (k === "nueva") { N.sel = "nueva"; N.borrador = vacia(); N.resolver.clear(); return editor(); }
    if (k === "editar") { N.sel = id; N.resolver.clear(); return editor(); }
    if (k === "volver") { N.sel = null; N.borrador = null; return pintarNovedades(); }
    if (k === "guardar") return guardar();
    if (k === "ver") return vistaPrevia(N.sel !== null && !b.closest("[data-nv-id]") ? { ...leerForm(), id: id || 0 } : n);
    if (k === "borrar") { if (!confirm(`¿Borrar el borrador «${tx(n?.titulo, "tu")}»? No se publicó nunca.`)) return; const { error } = await sb.from("dw_novedades").delete().eq("id", id); if (error) return toast("No se pudo borrar: " + error.message); toast("Borrador borrado"); return pintarNovedades(); }
    if (k === "publicar") {
      const f = problemas({ ...n, titulo: n.titulo || {}, linea: n.linea || {}, puntos: n.puntos || [] }, true);
      if (f.length) return toast("Antes de publicar falta " + f.join(", ") + ".");
      const res = [...N.resolver];
      const quien = n.alcance === "cuenta" ? `la cuenta ${nombreDe(n.empresa_id)}` : ALC[n.alcance].toLowerCase();
      if (!confirm(`¿Publicar «${tx(n.titulo, "tu")}»?\n\nLa ve: ${quien}.\n${n.tipo === "grande" ? "Sale como tarjeta al entrar, una vez por persona (si la cierran, queda en su campana)." : "Sale en la campana."}${res.length ? `\nMarca como resueltos ${res.length} comentarios.` : ""}\n\nSe puede retirar después, pero quien ya la vio, la vio.`)) return;
      b.disabled = true;
      const { data, error } = await sb.rpc("dw_novedad_publicar", { p_id: id, p_resuelve: res });
      if (error) { b.disabled = false; return toast("No se pudo publicar: " + error.message); }
      N.resolver.clear(); N.abiertos = []; toast(`Publicada${data?.cuentas != null ? ` · ${data.cuentas} cuentas` : ""}`); return pintarNovedades();
    }
    if (k === "retirar") {
      if (!confirm(`¿Retirar «${tx(n.titulo, "tu")}»? Deja de salir como tarjeta y se quita de las campanas. Los números quedan.`)) return;
      const { error } = await sb.rpc("dw_novedad_retirar", { p_id: id }); if (error) return toast("No se pudo retirar: " + error.message);
      toast("Retirada"); return pintarNovedades();
    }
  }

  // ================= Comentarios de clientes =================
  const TIPO_TX = { error: "Error", duda: "Duda", consejo: "Consejo" }, EST_TX = { nuevo: "Nuevo", revisando: "Revisando", resuelto: "Resuelto" };
  async function pintarComentarios() {
    await empresas();
    let q = sb.from("dw_comentarios").select("*").order("creado", { ascending: false }).limit(200);
    const f = N.filtro;
    if (f.tipo) q = q.eq("tipo", f.tipo); if (f.cuenta) q = q.eq("empresa_id", f.cuenta);
    if (f.estado === "abiertos") q = q.neq("estado", "resuelto"); else if (f.estado) q = q.eq("estado", f.estado);
    const { data, error } = await q; if (error) throw error; if (tab !== "com") return;
    const P = { error: 0, duda: 1, consejo: 2 }, l = (Array.isArray(data) ? data : []).sort((a, b) => (P[a.tipo] - P[b.tipo]) || String(b.creado).localeCompare(String(a.creado)));   // los errores primero
    const sel = (k, lista) => `<select data-com-f="${k}" aria-label="${k}">${opciones(lista, f[k])}</select>`;
    $("#cuerpo").innerHTML = `<div class="nv-cab"><p>Lo que los clientes le dijeron al asistente de Digital Whisper y él anotó para el equipo. Los <b>errores</b> van primero.</p>
      <div class="nv-filtros">${sel("tipo", [["", "Todos los tipos"], ["error", "Errores"], ["duda", "Dudas"], ["consejo", "Consejos"]])}${sel("cuenta", [["", "Todas las cuentas"], ...N.empresas.map((e) => [e.id, e.nombre])])}${sel("estado", [["abiertos", "Sin resolver"], ["nuevo", "Nuevos"], ["revisando", "Revisando"], ["resuelto", "Resueltos"], ["", "Todos"]])}</div></div>
      ${l.map((c) => `<div class="card com-c" data-com-id="${c.id}" style="--color:${c.tipo === "error" ? "#E3120B" : c.tipo === "duda" ? "#F5A300" : "#3EA398"}">
        <div class="marca"><span class="nv-tipo t-${esc(c.tipo)}">${esc(TIPO_TX[c.tipo] || c.tipo)}</span> ${esc(nombreDe(c.empresa_id))} · <span class="nv-est nv-${esc(c.estado)}">${esc(EST_TX[c.estado] || c.estado)}</span></div>
        <div class="tit">«${esc(c.texto)}»</div>
        <div class="sub">${esc(c.persona || "—")}${c.donde ? ` · en ${esc(c.donde)}` : ""} · ${esc(fecha(c.creado))}${c.novedad_id ? ` · resuelto con la novedad #${Number(c.novedad_id)}` : ""}</div>
        ${c.tipo === "error" && c.contexto && (c.contexto.respuesta || c.contexto.ultima_accion) ? `<details open><summary>Contexto técnico</summary><div class="largo">${esc([c.contexto.pantalla ? `Pantalla: ${c.contexto.pantalla}` : "", c.contexto.ultima_accion ? `Última acción que falló: ${c.contexto.ultima_accion.funcion || ""} · ${c.contexto.ultima_accion.accion || ""} · ${c.contexto.ultima_accion.estado || ""} · ${c.contexto.ultima_accion.respuesta || ""} · ${c.contexto.ultima_accion.hora || ""}` : "", c.contexto.respuesta ? `Respuesta: ${c.contexto.respuesta}` : "", `Hora: ${fecha(c.contexto.hora || c.creado)}`].filter(Boolean).join("\n"))}</div></details>` : ""}
        ${(c.conversacion || []).length ? `<details><summary>Ver la conversación (${c.conversacion.length} mensajes)</summary><div class="com-conv">${c.conversacion.map((m) => `<div class="${m.r === "asistente" ? "el" : "yo"}"><small>${m.r === "asistente" ? "Asistente" : "Cliente"}</small>${esc(m.t)}</div>`).join("")}</div></details>` : ""}
        ${c.nota ? `<div class="sub">Nota: ${esc(c.nota)}</div>` : ""}
        <div class="acciones">${["nuevo", "revisando", "resuelto"].filter((e) => e !== c.estado).map((e) => `<button class="btn${e === "resuelto" ? " pri" : ""}" data-com-est="${e}">${e === "nuevo" ? "Volver a nuevo" : e === "revisando" ? "Revisando" : "Resuelto"}</button>`).join("")}</div>
      </div>`).join("") || `<div class="vacio"><b>Nada por aquí</b>Cuando un cliente tenga una duda, un error o una idea, el asistente la anota y aparece aquí.</div>`}`;
  }
  // La tarjeta de «Para ti» y el número de la barra.
  async function contarComentarios() {
    const [{ count: n }, { count: e }] = await Promise.all([sb.from("dw_comentarios").select("id", { count: "exact", head: true }).eq("estado", "nuevo"), sb.from("dw_comentarios").select("id", { count: "exact", head: true }).eq("estado", "nuevo").eq("tipo", "error")]);
    N.comNuevos = n ?? 0; N.comErrores = e ?? 0;
    const b = document.getElementById("numCom"); if (b) { b.textContent = N.comNuevos || ""; b.classList.toggle("oculto", !N.comNuevos); }
  }
  const tarjetaPara = () => !N.comNuevos ? "" : `<div class="card com-para" style="--color:#E3120B"><div class="marca">Digital Whisper · comentarios de clientes</div>
    <div class="tit">${N.comNuevos === 1 ? "Entró 1 comentario nuevo" : `Entraron ${N.comNuevos} comentarios nuevos`}${N.comErrores ? ` (${N.comErrores} ${N.comErrores === 1 ? "error" : "errores"})` : ""}</div>
    <div class="sub">Dudas, errores e ideas que los clientes le contaron al asistente.</div><div class="acciones"><button class="btn pri" data-ir-com type="button">Ver comentarios</button></div></div>`;

  // ================= Clics =================
  document.addEventListener("click", async (e) => {
    const ic = e.target.closest("#cuerpo [data-ir-com], #escLista [data-ir-com]"); if (ic) { N.filtro.estado = "nuevo"; return irA("com"); }
    const rea = e.target.closest("[data-enl-reactivar]");
    if (rea) {
      const id = rea.dataset.id, c = (typeof cuentasCli !== "undefined" ? cuentasCli : []).find((x) => x.id === id);
      if (!confirm(`¿Reactivar el enlace de «${rea.dataset.persona}»${c ? ` en ${c.nombre}` : ""}?\n\nEs el MISMO enlace: vuelve a abrir para quien lo tenga, hasta el ${rea.dataset.vence}. Queda anotado que lo reactivaste tú.`)) return;
      rea.disabled = true;
      const { data, error } = await sb.rpc("cli_enlace_reactivar", { p_id: Number(rea.dataset.enlReactivar) });
      if (error || !data?.ok) { rea.disabled = false; return toast("No se pudo reactivar: " + (error?.message || data?.error || "")); }
      toast("Enlace reactivado"); try { await cargarSaludCuenta(id); } catch (x) { /* se ve al volver */ }
      return;
    }
    if (tab === "nov") { const b = e.target.closest("#cuerpo [data-nv-acc]"); if (b) { try { await accion(b); } catch (x) { toast("No se pudo: " + x.message); } } return; }
    if (tab === "com") {
      const b = e.target.closest("#cuerpo [data-com-est]"); if (!b) return;
      const id = Number(b.closest("[data-com-id]").dataset.comId); b.disabled = true;
      const { error } = await sb.from("dw_comentarios").update({ estado: b.dataset.comEst }).eq("id", id);
      if (error) { b.disabled = false; return toast("No se pudo: " + error.message); }
      toast(b.dataset.comEst === "resuelto" ? "Resuelto" : "Listo"); contarComentarios().catch(() => {}); return pintarComentarios();
    }
  });
  document.addEventListener("change", (e) => {
    if (tab === "com") { const s = e.target.closest("#cuerpo [data-com-f]"); if (s) { N.filtro[s.dataset.comF] = s.value; pintarComentarios().catch(() => {}); } }
    if (tab === "nov") {
      const r = e.target.closest("#cuerpo [data-resuelve]"); if (r) { const id = Number(r.dataset.resuelve); r.checked ? N.resolver.add(id) : N.resolver.delete(id); return; }
      const t = e.target.closest('#cuerpo [data-f="tipo"], #cuerpo [data-f="alcance"]');
      if (t) { const c = $("#cuerpo"); c.querySelector("[data-solo-cuenta]").hidden = c.querySelector('[data-f="alcance"]').value !== "cuenta"; const g = c.querySelector('[data-f="tipo"]').value === "grande"; c.querySelector("[data-solo-grande]").hidden = !g; c.querySelector("[data-tit-linea]").textContent = g ? "Línea en la campana si tocan «Después»" : "La línea de la campana"; }
    }
  });
  Object.assign(N, { pintarNovedades, pintarComentarios, contarComentarios, tarjetaPara, documento, comoCliente });
})();

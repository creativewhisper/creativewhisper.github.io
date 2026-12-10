/* Oficina → Biblioteca → Voz de captions (K1 · 10-dic-2026). Solo la sesión de admin.
   Habla con panel-cliente: voz_admin_ver, voz_admin_investigar (una marca), voz_admin_interruptor (config.contenido.voz_captions),
   voz_admin_rehacer (los pies «por revisar», solo el texto) y voz_admin_volver (el pie anterior). El trabajo lo hacen las acciones
   internas voz_* de mercado-cliente. «Aprender la voz» lee Instagram con la conexión que tenga la cuenta (hoy, el préstamo de
   Bataká que hace Matías). Nada se aprueba ni se publica desde aquí.
   Usa los ayudantes de oficina/index.html: $, esc, llamarPanel, leer, guardar, toast, sb. */
"use strict";
const VozCaptions = (() => {
  const S = { cuenta: null, cuentas: null, d: null, error: null, ocupado: "", hastaRehacer: null, abiertos: new Set(), quien: undefined };
  const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
  const fecha = (s) => { if (!s) return "—"; const d = new Date(s); return isNaN(d) ? "—" : `${d.getDate()} ${MESES[d.getMonth()]}, ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`; };
  const TRATO = { tu: "de tú", usted: "de usted", impersonal: "impersonal" };
  const api = (cuerpo) => llamarPanel({ empresa_id: S.cuenta, quien: S.quien || undefined, ...cuerpo });
  const parrafo = (t) => esc(t).replace(/\n/g, "<br>");

  async function quienSoy() {
    if (S.quien !== undefined) return;
    try { const { data } = await sb.auth.getUser(); const m = data?.user?.user_metadata || {}; S.quien = String(m.full_name || m.name || m.nombre || "").trim().slice(0, 80) || "Oficina CW"; } catch (x) { S.quien = "Oficina CW"; }
  }
  async function cargar() {
    await quienSoy();
    if (!S.cuentas) {
      try { const r = await llamarPanel({ accion: "cuentas" }); S.cuentas = (r.cuentas || []).map((c) => ({ id: c.id, nombre: c.nombre, slug: c.slug })); } catch (x) { S.cuentas = []; S.error = x.message; }
      const g = leer("cw-co-cuenta", ""), ab = S.cuentas.find((c) => c.slug === "alvarez-barba");
      S.cuenta = (S.cuentas.find((c) => c.id === g) || ab || S.cuentas[0] || {}).id || null;
    }
    if (!S.cuenta) return;
    try { S.d = await api({ accion: "voz_admin_ver" }); S.error = null; } catch (x) { S.d = null; S.error = x.message; }
  }

  // ---------- Pintar ----------
  const corriendo = (m) => !!m?.corrida?.inicio;
  function prueba(p) {
    if (!p) return `<span class="etq pend">Sin prueba a ciegas</span>`;
    if (p.error) return `<span class="etq pend">Prueba a ciegas: ${esc(p.error)}</span>`;
    return `<span class="etq ${p.pasa ? "ok" : "pend"}">Prueba a ciegas: el juez acertó ${esc(p.aciertos)} de ${esc(p.total)} (${esc(p.pct)} %; meta ≤ ${esc(p.meta_pct ?? 62)} %)</span>`;
  }
  function tarjetaMarca(nombre, x, usuario) {
    const v = x?.voz, c = x?.corrida, r = c?.resultado;
    const estado = corriendo(x) ? `<span class="etq pend">Aprendiendo desde las ${esc(fecha(c.inicio))}…</span>`
      : v ? `<span class="etq ok">Guía del ${esc(fecha(v.analizado))}</span>` : `<span class="etq pend">Sin guía</span>`;
    const error = !corriendo(x) && r && r.ok === false ? `<div class="vz-error" role="alert">La última vez no se pudo: ${esc(r.error || "error")}${(r.errores || []).length ? ` · ${esc(r.errores.slice(0, 3).join(" · "))}` : ""}</div>` : "";
    const sinCuenta = !usuario;
    const boton = sinCuenta ? `<div class="co-nota">Sin cuenta local de Instagram: sigue la regla general del estilo global.</div>`
      : `<button type="button" class="btn ${v ? "" : "pri"} vz-btn" data-vz-aprender="${esc(nombre)}" ${corriendo(x) || S.ocupado ? "disabled" : ""}>${v ? "Volver a aprender la voz" : "Aprender la voz de los captions"}</button>`;
    let cuerpo = "";
    if (v) {
      const n = v.numeros || {}, pub = n.publicaciones || {};
      cuerpo = `<div class="vz-resumen">${esc(v.resumen)}</div>
        <div class="vz-datos"><span><b>Trato</b> ${esc(TRATO[v.trato] || v.trato)}</span><span><b>Largo</b> ${esc(v.largo?.min)} a ${esc(v.largo?.max)} caracteres</span><span><b>Emojis</b> ${v.emojis?.max ? `hasta ${esc(v.emojis.max)} ${esc((v.emojis.cuales || []).join(" "))}` : "ninguno"}</span><span><b>Hashtags</b> ${esc((v.hashtags || []).join(" ") || "—")}</span></div>
        <div class="vz-datos"><span>Leídos: ${esc(pub.local ?? "?")} pies de @${esc(String(usuario).replace(/^@/, ""))}, ${esc(pub.global ?? 0)} de la cuenta global y ${esc(pub.categoria ?? "?")} de su categoría</span></div>
        <div style="margin-top:8px">${prueba(v.prueba)}</div>
        <details class="vz-mas" data-vz-det="${esc(nombre)}" ${S.abiertos.has(nombre) ? "open" : ""}><summary>Ver la guía, los ejemplos y la prueba</summary>
          <div class="vz-guia"><div><b>Gancho:</b> ${esc(v.estructura?.gancho)}</div><div><b>Cuerpo:</b> ${esc(v.estructura?.cuerpo)}</div><div><b>Llamado:</b> ${esc(v.estructura?.llamado)}</div>
          <div><b>Preguntas:</b> ${esc(v.preguntas)}</div><div><b>Usa:</b> ${esc((v.usa || []).join(", "))}</div><div><b>Evita:</b> ${esc((v.evita || []).join(", "))}</div></div>
          <div class="vz-sub">Ejemplos nuevos</div>${(v.ejemplos || []).map((e) => `<div class="vz-pie">${parrafo(e)}</div>`).join("")}
          ${v.prueba?.generados?.length ? `<div class="vz-sub">Los 4 pies generados de la prueba a ciegas (con su nota)</div>${v.prueba.generados.map((g) => `<div class="vz-pie">${parrafo(g.texto)}<div class="vz-nota">Nota ${esc(g.nota?.nota ?? "—")} / 10${(g.nota?.detalle || []).length ? ` · revisar: ${esc(g.nota.detalle.join(", "))}` : ""}</div></div>`).join("")}` : ""}
          ${v.prueba?.razon ? `<div class="co-nota">Lo que miró el juez: ${esc(v.prueba.razon)}</div>` : ""}
        </details>`;
    }
    return `<div class="card vz-marca" style="--color:var(--cw-2)"><div class="marca">${esc(nombre)} ${estado}</div>${cuerpo}${error}<div class="vz-acc">${boton}</div></div>`;
  }
  function tarjetaPiezas() {
    const d = S.d, p = d.piezas || { por_revisar: 0, rehechas: 0, por_rehacer: 0, lista: [] };
    const rehechas = (p.lista || []).filter((x) => x.rehecha);
    const lista = rehechas.length ? `<details class="vz-mas" data-vz-det="__piezas" ${S.abiertos.has("__piezas") ? "open" : ""}><summary>Antes y después (${rehechas.length})</summary>${rehechas.map((x) => `
      <div class="vz-ad"><div class="vz-ad-t">${esc(x.marca || "—")} · ${esc(x.titulo)} <span class="vz-nota">nota ${esc(x.nota_antes ?? "—")} → <b>${esc(x.nota_despues ?? "—")}</b></span></div>
        <div class="vz-dos"><div><div class="vz-sub">Antes</div><div class="vz-pie">${parrafo(x.antes?.texto)}<div class="vz-h">${esc((x.antes?.hashtags || []).join(" "))}</div></div></div>
        <div><div class="vz-sub">Ahora</div><div class="vz-pie">${parrafo(x.texto)}<div class="vz-h">${esc((x.hashtags || []).join(" "))}</div></div></div></div>
        ${(x.avisos || []).length ? `<div class="co-nota">Revisar: ${esc(x.avisos.join("; "))}</div>` : ""}</div>`).join("")}</details>` : "";
    return `<div class="card" style="--color:var(--cw-2)"><div class="marca">Rehacer los captions por revisar</div>
      <div class="sub" style="margin-top:4px">${esc(p.por_revisar)} piezas por revisar · ${esc(p.rehechas)} ya con la voz · ${esc(p.por_rehacer)} por rehacer (de marcas con guía). Solo cambia el texto y los hashtags; el pie anterior queda guardado y en Studio sigue «Volver a la versión anterior». No toca aprobadas ni publicadas. Hasta 40 por vez.</div>
      <div class="vz-acc"><button type="button" class="btn pri vz-btn" data-vz-rehacer ${!d.activa || !p.por_rehacer || S.ocupado ? "disabled" : ""}>Rehacer los captions por revisar</button>
      <button type="button" class="btn vz-btn" data-vz-volver ${!p.rehechas || S.ocupado ? "disabled" : ""}>Volver al pie anterior</button></div>
      ${!d.activa ? `<div class="co-nota">Primero encienda la voz de los captions.</div>` : ""}${S.ocupado === "rehacer" ? `<div class="co-nota" role="status">Rehaciendo en el servidor (unos 2 minutos)…</div>` : ""}${lista}</div>`;
  }
  function html() {
    const seg = `<div class="esc-seg co-seg-bib" role="group" aria-label="Biblioteca"><button type="button" data-bib-modo="industria" aria-pressed="false">Industria</button><button type="button" data-bib-modo="competencia" aria-pressed="false">Competencia</button><button type="button" data-bib-modo="voz" aria-pressed="true">Voz de captions</button></div>`;
    const sel = `<label class="co-sel">Cliente <select data-vz-cuenta>${(S.cuentas || []).map((c) => `<option value="${esc(c.id)}" ${c.id === S.cuenta ? "selected" : ""}>${esc(c.nombre)}</option>`).join("")}</select></label>`;
    if (!S.d) return `<div class="co-barra">${seg}${sel}</div><div class="card" style="--color:var(--cw-2)"><div class="sub">${S.error ? "No se pudo cargar: " + esc(S.error) : "Cargando…"}</div></div>`;
    const d = S.d, ic = d.interruptor;
    const interruptor = `<div class="card vz-int" style="--color:var(--cw-2)"><div class="marca">Voz de los captions <span class="etq ${d.activa ? "ok" : "pend"}">${d.activa ? "Encendida" : "Apagada"}</span></div>
      <div class="sub" style="margin-top:4px">Encendida, cada pie nuevo de ${esc(d.empresa?.nombre)} (piezas de la semana, Recrear, Crear un post, Competencia y Ads) sale con la voz de su marca: trato, largo, emojis, hashtags y palabras de su cuenta, sin datos inventados y sin copiar frases de otras cuentas. Apagada, todo queda como antes.${ic ? ` Último cambio: ${esc(ic.por)}, ${esc(fecha(ic.en))}.` : ""}</div>
      <div class="vz-acc"><button type="button" class="btn ${d.activa ? "" : "pri"} vz-btn" data-vz-interruptor="${d.activa ? "apagar" : "encender"}" ${S.ocupado ? "disabled" : ""}>${d.activa ? "Apagar la voz" : "Encender la voz"}</button></div></div>`;
    const marcas = Object.entries(d.marcas || {}).map(([m, x]) => tarjetaMarca(m, x, (d.usuarios || {})[m])).join("");
    return `<div class="co-barra">${seg}${sel}</div><div class="vz-pasos">1. Préstamo de Instagram → 2. «Aprender la voz» por marca → 3. revisar la guía y la prueba → 4. encender → 5. «Rehacer los captions».</div>
      <div class="vz-grid">${interruptor}${tarjetaPiezas()}</div><div class="co-grupo">Marcas</div><div class="vz-grid">${marcas}</div>`;
  }
  function pintar() { const el = $("#cuerpo"); if (!el || !el.querySelector("[data-vz-raiz]")) return; const y = el.scrollTop; el.innerHTML = `<div data-vz-raiz>${html()}</div>`; el.scrollTop = y; }
  async function mostrar() {
    $("#cuerpo").innerHTML = `<div data-vz-raiz>${html()}</div>`;
    await cargar(); pintar(); if (Object.values(S.d?.marcas || {}).some(corriendo)) seguir();
  }
  // Mientras algo corre en el servidor, se vuelve a preguntar cada 6 s (como mucho 8 minutos).
  // `S.hastaRehacer` dice cuándo terminó el rehacer; las corridas de «Aprender» se ven en cada marca.
  let siguiendo = 0, fin = 0;
  function seguir() {
    fin = Date.now() + 8 * 60_000; if (siguiendo) return;
    siguiendo = setInterval(async () => {
      if (!$("#cuerpo [data-vz-raiz]") || Date.now() > fin) { clearInterval(siguiendo); siguiendo = 0; S.ocupado = ""; S.hastaRehacer = null; return; }
      await cargar();
      if (S.ocupado === "rehacer" && (!S.hastaRehacer || S.hastaRehacer())) { S.ocupado = ""; S.hastaRehacer = null; }
      if (!S.ocupado && !Object.values(S.d?.marcas || {}).some(corriendo)) { clearInterval(siguiendo); siguiendo = 0; }
      pintar();
    }, 6000);
  }
  async function hacer(cuerpo, msg) {
    try { const r = await api(cuerpo); if (msg) toast(msg); return r; } catch (x) { alert(x.message); return null; }
  }
  document.addEventListener("change", (e) => {
    const c = e.target.closest("[data-vz-cuenta]"); if (!c) return;
    S.cuenta = c.value; guardar("cw-co-cuenta", c.value); S.d = null; pintar(); cargar().then(pintar);
  });
  document.addEventListener("toggle", (e) => { const d = e.target.closest?.("[data-vz-det]"); if (!d) return; if (d.open) S.abiertos.add(d.dataset.vzDet); else S.abiertos.delete(d.dataset.vzDet); }, true);
  document.addEventListener("click", async (e) => {
    if (!e.target.closest("[data-vz-raiz]")) return;
    const ap = e.target.closest("[data-vz-aprender]"), it = e.target.closest("[data-vz-interruptor]"), re = e.target.closest("[data-vz-rehacer]"), vo = e.target.closest("[data-vz-volver]");
    if (ap) {
      const m = ap.dataset.vzAprender;
      if (!confirm(`Aprender la voz de ${m}: lee sus pies en Instagram (necesita la conexión prestada), escribe la guía y hace la prueba a ciegas. Tarda uno o dos minutos y usa unos centavos de IA. ¿Seguir?`)) return;
      ap.disabled = true;
      if (await hacer({ accion: "voz_admin_investigar", marca: m }, `Aprendiendo la voz de ${m}…`)) { await cargar(); pintar(); seguir(); }
      else ap.disabled = false;
      return;
    }
    if (it) {
      const encender = it.dataset.vzInterruptor === "encender";
      if (!confirm(encender ? "Encender la voz de los captions: los pies nuevos salen con la voz de cada marca. ¿Seguir?" : "Apagar la voz de los captions: los pies nuevos vuelven a la regla general. ¿Seguir?")) return;
      S.ocupado = "interruptor"; pintar();
      await hacer({ accion: "voz_admin_interruptor", encender }, encender ? "Voz encendida" : "Voz apagada");
      S.ocupado = ""; await cargar(); pintar(); return;
    }
    if (re) {
      if (!confirm("Rehacer el texto de las piezas por revisar con la voz de su marca (hasta 40 por vez). El pie anterior queda guardado. ¿Seguir?")) return;
      S.ocupado = "rehacer"; pintar();
      const antes = S.d?.piezas?.rehechas ?? 0, t0 = Date.now();
      S.hastaRehacer = () => Date.now() - t0 > 150_000 || (S.d?.piezas?.por_rehacer ?? 0) === 0 || ((S.d?.piezas?.rehechas ?? 0) > antes && Date.now() - t0 > 100_000);
      if (await hacer({ accion: "voz_admin_rehacer" }, "Rehaciendo los captions…")) seguir();
      else { S.ocupado = ""; pintar(); }
      return;
    }
    if (vo) {
      if (!confirm("Volver al pie anterior en TODAS las piezas rehechas que siguen por revisar. ¿Seguir?")) return;
      S.ocupado = "volver"; pintar();
      const r = await hacer({ accion: "voz_admin_volver" });
      if (r) toast(`Volvieron ${(r.piezas || []).filter((x) => x.ok).length} piezas a su pie anterior`);
      S.ocupado = ""; await cargar(); pintar();
    }
  });
  return { mostrar };
})();

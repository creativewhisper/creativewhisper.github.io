/* Oficina → Biblioteca → Competencia (E5b · 10-dic-2026). La carga mensual de la pestaña «Competencia» de Studio.
   Diseño: encargo-fable/diseno-E5.md §5. Habla con panel-cliente (sesión de admin): competencia_admin_ver, competidor_guardar,
   competidor_quitar, competencia_leer, competencia_anuncio_guardar, competencia_anuncio_sigue, competencia_marcar,
   competencia_cerrar (con prueba: true no guarda) y competencia_reabrir.
   La app NO entra a la Biblioteca de Anuncios de Meta ni al Centro de Transparencia de Google: los botones son enlaces normales que
   abre la persona. La captura vive solo en este navegador mientras se lee; al guardar se descarta (el servidor tampoco la guarda).
   Usa los ayudantes de oficina/index.html: $, esc, llamarPanel, leer, guardar, leerCaptura, sb. */
"use strict";
const Competencia = (() => {
  const S = { cuenta: null, cuentas: null, d: null, sel: null, form: null, lectura: null, cap: null, capUrl: null, prueba: null, ocupado: false, error: null };
  const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
  const corto = (s) => { if (!s) return "—"; const [y, m, d] = String(s).slice(0, 10).split("-").map(Number); return `${d} ${MESES[m - 1].slice(0, 3)}`; };
  const nf = (n, d = 0) => Number(n).toLocaleString("es-EC", { minimumFractionDigits: d, maximumFractionDigits: d });
  const FMT = { imagen: "Imagen", video: "Video", carrusel: "Carrusel", texto: "Texto", otro: "Otro" };
  const LUG = { facebook: "Facebook", instagram: "Instagram", messenger: "Messenger", audience_network: "Audience Network", threads: "Threads", google_busqueda: "Búsqueda de Google", youtube: "YouTube", google_display: "Display de Google", google_maps: "Google Maps", google_shopping: "Google Shopping" };
  const LUG_META = ["facebook", "instagram", "messenger", "audience_network", "threads"], LUG_GOO = ["google_busqueda", "youtube", "google_display", "google_maps", "google_shopping"];
  const EJ = `<span class="etq ej">ejemplo</span>`;
  const api = (cuerpo) => llamarPanel({ empresa_id: S.cuenta, quien: S.quien || undefined, ...cuerpo });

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
    try { S.d = await api({ accion: "competencia_admin_ver" }); S.error = null; } catch (x) { S.d = null; S.error = x.message; }
  }

  // ---------- Pintar ----------
  // (C3 · 10-dic) Lo que hizo el cliente en Studio: pausado, o agregado por él (entra a la revisión de su mes).
  const delCliente = (c) => `${c.pausado ? ` <span class="etq pend">Pausado por el cliente</span>` : ""}${c.origen && c.origen !== "oficina" ? ` <span class="etq">Lo agregó ${c.origen === "asistente" ? "el asistente" : "el cliente"}</span>` : ""}${c.entra_desde && !c.en_revision && !c.pausado ? ` <span class="etq pend">Entra en ${MESES[Number(String(c.entra_desde).slice(5, 7)) - 1]}</span>` : ""}`;
  function estadoComp(c) {
    if (!c.ejemplo && (c.pausado || (c.entra_desde && !c.en_revision))) return delCliente(c).trim();
    if (c.ejemplo) return `${EJ} <span class="etq ok">Revisado</span>`;
    if (!c.revisado) return `<span class="etq pend">Sin revisar</span>`;
    if (c.por_confirmar) return `<span class="etq pend">Faltan ${c.por_confirmar} por confirmar</span>`;
    return (c.revisado.sin_anuncios ? `<span class="etq ok">Sin anuncios</span>` : `<span class="etq ok">Revisado</span>`) + delCliente(c);
  }
  // (C3) Quién agregó, pausó o quitó qué y cuándo (cli_competencia_cambios), lo último arriba.
  const ACC = { agregar: "agregó a", pausar: "pausó a", reanudar: "reanudó a", quitar: "quitó a", deshacer: "volvió a poner a", cambiar: "cambió a" };
  function cambiosCliente() {
    const xs = (S.d?.cambios_cliente || []).slice(0, 12); if (!xs.length) return "";
    return `<details class="co-cambios" open><summary>Cambios del cliente <span>${xs.length}</span></summary><ul>${xs.map((x) => `<li><span class="co-cf">${corto(x.creado)} ${String(x.creado || "").slice(11, 16)}</span><span><b>${esc(x.quien || "Alguien")}</b> ${ACC[x.accion] || x.accion} <b>${esc(x.nombre)}</b>${x.marca ? ` (${esc(x.marca)})` : ""}${x.accion === "cambiar" && x.detalle?.por ? ` por ${esc(x.detalle.por)}` : ""}${x.via === "asistente" ? " · con el asistente" : x.via === "oficina" ? " · desde la Oficina" : ""}${x.detalle?.ig?.length ? ` · @${esc(x.detalle.ig[0])}${x.detalle.ig_estado === "por_comprobar" ? " (por comprobar)" : ""}` : ""}</span></li>`).join("")}</ul></details>`;
  }
  function lineaComp(c) {
    const o = c.organico, partes = [];
    if (c.ig_usuarios.length) partes.push("@" + c.ig_usuarios.join(" · @") + (o?.medido ? ` · leída el ${corto(o.medido)}` : " · todavía sin leer en Mercado") + (o?.error ? " · Mercado no pudo leerla" : ""));
    if (c.ejemplo) partes.push(`${c.activos} anuncios inventados · no entra al reporte`);
    else {
      if (!c.meta_biblioteca && !c.google_transparencia) partes.push("faltan sus enlaces a las bibliotecas");
      else if (!c.meta_biblioteca) partes.push("falta su enlace en la Biblioteca de Anuncios");
      if (c.revisado) partes.push(`${c.activos} ${c.activos === 1 ? "anuncio activo" : "anuncios activos"}`);
    }
    return partes.join(" · ");
  }
  function columnaComp() {
    const d = S.d, cs = d.competidores || [];
    const grupos = d.marcas.map((m) => {
      const xs = cs.filter((c) => c.marca === m);
      return `<div class="co-grupo">${esc(m)}${xs.length ? `<button type="button" class="co-mas" data-co-nuevo="${esc(m)}">Agregar</button>` : ""}</div>` +
        (xs.length ? xs.map((c) => `<button type="button" class="fila co-fila ${S.sel === c.id ? "co-on" : ""}" style="--color:${c.ejemplo ? "var(--porthos)" : "var(--bataka)"}" data-co-sel="${c.id}" aria-pressed="${S.sel === c.id}"><div class="izq"><div class="n">${esc(c.nombre)} ${estadoComp(c)}</div><div class="u">${esc(lineaComp(c))}</div></div></button>`).join("")
          : `<div class="co-vacio">Por definir con su gerencia<button type="button" data-co-nuevo="${esc(m)}">Agregar</button></div>`);
    }).join("");
    const sinMarca = cs.filter((c) => !c.marca);
    return `<section><p class="co-paso"><i>1</i> Competidores</p>${grupos}${sinMarca.length ? `<div class="co-grupo">Toda la empresa</div>${sinMarca.map((c) => `<button type="button" class="fila co-fila ${S.sel === c.id ? "co-on" : ""}" data-co-sel="${c.id}"><div class="izq"><div class="n">${esc(c.nombre)} ${estadoComp(c)}</div><div class="u">${esc(lineaComp(c))}</div></div></button>`).join("")}` : ""}
      ${cambiosCliente()}
      <p class="co-nota">Mercado mira ${d.cuentas_mercado} de ${d.tope_cuentas} cuentas. Una cuenta de Instagram nueva queda también en «Cuentas que mira» de Mercado y se comprueba en su próxima lectura.</p></section>`;
  }
  function formComp() {
    const f = S.form, c = f.id ? S.d.competidores.find((x) => x.id === f.id) : null;
    return `<div class="card" style="--color:var(--cw-2)"><div class="marca">${c ? `Editar ${esc(c.nombre)}` : "Agregar un competidor"}</div>
      <form id="coFormComp" class="co-campos" autocomplete="off">
        <label>Nombre<input class="co-in" name="nombre" maxlength="80" required value="${esc(c?.nombre || "")}" placeholder="Ej.: la marca tal como la conoce la gerencia"></label>
        <label>Compite con<select class="co-in" name="marca">${S.d.marcas.map((m) => `<option ${m === (c?.marca ?? f.marca) ? "selected" : ""}>${esc(m)}</option>`).join("")}<option value="" ${c && !c.marca ? "selected" : ""}>Toda la empresa</option></select></label>
        <label class="todo">Cuentas de Instagram (hasta 4, separadas por coma)<input class="co-in" name="ig" maxlength="140" value="${esc((c?.ig_usuarios || []).join(", "))}" placeholder="usuario, otro.usuario"></label>
        <label class="todo">Su página en la Biblioteca de Anuncios de Meta<input class="co-in" name="meta" type="url" maxlength="320" value="${esc(c?.meta_biblioteca || "")}" placeholder="https://www.facebook.com/ads/library/?…&view_all_page_id=…"></label>
        <label class="todo">Su página en el Centro de Transparencia de Google<input class="co-in" name="goo" type="url" maxlength="320" value="${esc(c?.google_transparencia || "")}" placeholder="https://adstransparency.google.com/advertiser/…"></label>
        <label class="todo">Nota (opcional)<input class="co-in" name="nota" maxlength="300" value="${esc(c?.nota || "")}"></label>
        <div class="co-acc todo"><button class="btn pri" type="submit">Guardar</button><button class="btn" type="button" data-co-cancelar>Cancelar</button>${c ? `<button class="btn" type="button" data-co-quitar="${c.id}">Dejar de mirarlo</button>` : ""}</div>
      </form><div class="co-nota">Comprueba cada cuenta antes de agregarla: no se agregan nombres de memoria. Los enlaces se abren a mano; la app nunca entra a esas páginas.</div></div>`;
  }
  function tarjetaAnuncio(a) {
    const lug = (a.lugares || []).map((l) => LUG[l] || l).join(", ");
    const sub = `${a.fuente === "google" ? "Google" : "Meta"} · ${FMT[a.formato] || a.formato}${lug ? " · " + lug : ""} · activo desde el ${corto(a.activo_desde)} (${a.dias} días)${a.versiones ? ` · ${a.versiones} ${a.versiones === 1 ? "versión" : "versiones"}` : ""}`;
    const botones = a.ejemplo ? "" : a.estado === "ya_no_esta" ? `<span class="co-gris">Ya no estaba el ${corto(a.terminado)}</span><button type="button" class="co-b" data-co-sigue="${a.id}" data-v="1">Deshacer</button>`
      : `<button type="button" class="co-b ${a.estado === "activo" && !a.nuevo ? "on" : ""}" data-co-sigue="${a.id}" data-v="1">${a.nuevo ? "Nuevo este mes" : "Sigue activo"}</button><button type="button" class="co-b" data-co-sigue="${a.id}" data-v="0">Ya no está</button>`;
    return `<div class="co-sigue ${a.estado === "ya_no_esta" ? "co-fin" : ""}"><div class="t">«${esc(a.titular)}» ${a.ejemplo ? EJ : ""}${a.estado === "por_confirmar" ? ` <span class="etq pend">por confirmar</span>` : ""}<span>${esc(sub)}</span><span>${esc(a.mensaje)}${a.oferta && a.oferta !== "Ninguna" ? ` · Oferta: ${esc(a.oferta)}` : ""}${a.llamado ? ` · Llamado: ${esc(a.llamado)}` : ""}${a.enlace ? ` · <a href="${esc(a.enlace)}" target="_blank" rel="noopener noreferrer">Ver en la biblioteca ↗</a>` : ""}</span></div><div class="b">${botones}</div></div>`;
  }
  function formAnuncio(c) {
    const L = S.lectura, f = S.anuncio || (S.anuncio = { fuente: c.meta_biblioteca || !c.google_transparencia ? "meta" : "google" });
    const duda = (k) => L && (L.dudas || []).includes(k);
    const lugs = f.fuente === "google" ? LUG_GOO : LUG_META;
    const lect = !L ? "" : `<div class="co-lectura">
      <div class="co-cap">${S.capUrl ? `<img src="${S.capUrl}" alt="Captura del anuncio (solo en este navegador)">` : ""}<span>Solo en este navegador: no se guarda.</span></div>
      <div class="co-lec">
        <div class="marca" style="--color:var(--texto)">Lo que leyó la app · confirma o corrige</div>
        <label>Titular ${duda("titular") ? `<span class="co-ojo">No se lee bien: confírmalo</span>` : ""}<input class="co-in ${duda("titular") ? "ojo" : ""}" name="titular" maxlength="120" value="${esc(L.titular)}"></label>
        <label>Mensaje, en nuestras palabras ${duda("mensaje") ? `<span class="co-ojo">Confírmalo</span>` : ""}<textarea class="co-in multi ${duda("mensaje") ? "ojo" : ""}" name="mensaje" maxlength="240" rows="2">${esc(L.mensaje)}</textarea></label>
        <div class="dos"><label>Oferta<input class="co-in ${duda("oferta") ? "ojo" : ""}" name="oferta" maxlength="160" value="${esc(L.oferta)}"></label><label>Llamado<input class="co-in ${duda("llamado") ? "ojo" : ""}" name="llamado" maxlength="60" value="${esc(L.llamado)}"></label></div>
        <div class="dos"><label>Formato<select class="co-in ${duda("formato") ? "ojo" : ""}" name="formato">${Object.entries(FMT).map(([k, n]) => `<option value="${k}" ${L.formato === k ? "selected" : ""}>${n}</option>`).join("")}</select></label>
          <label>Producto (si se ve)<input class="co-in" name="producto" maxlength="80" value="${esc(L.producto || "")}"></label></div>
        <fieldset class="co-lug"><legend>Dónde corre ${duda("lugares") ? `<span class="co-ojo">Confírmalo</span>` : ""}</legend>${lugs.map((l) => `<label><input type="checkbox" name="lugar" value="${l}" ${(L.lugares || []).includes(l) ? "checked" : ""}> ${LUG[l]}</label>`).join("")}</fieldset>
        <div class="co-chk ${L.coincide ? "si" : "no"}"><i>${L.coincide ? "✓" : "!"}</i><span>${L.coincide ? "El anunciante de la captura coincide con el competidor elegido." : `Ojo: el anunciante de la captura (${esc(L.anunciante || "no se lee")}) no parece ser ${esc(c.nombre)}. Revísalo antes de guardar.`}</span></div>
        <div class="co-acc"><button type="button" class="btn pri" data-co-guardar-ad>Guardar el anuncio</button><button type="button" class="btn" data-co-descartar-ad>Descartar</button></div>
        <div class="co-nota">Se guarda el enlace, las fechas y esta lectura. La captura se descarta al guardar.</div>
      </div></div>`;
    return `<div class="card" style="--color:var(--cw-2)"><form id="coFormAd" autocomplete="off">
      <div class="co-campos">
        <label>Dónde lo viste<span class="co-seg" role="group">${[["meta", "Biblioteca de Meta"], ["google", "Transparencia de Google"]].map(([k, n]) => `<button type="button" data-co-fuente="${k}" aria-pressed="${f.fuente === k}" class="${f.fuente === k ? "on" : ""}">${n}</button>`).join("")}</span></label>
        <label>Activo desde (lo dice la biblioteca) ${L && duda("activo_desde") ? `<span class="co-ojo">No se lee en la captura: escríbelo</span>` : L?.activo_desde ? `<span class="co-ok">✓ leído en la captura</span>` : ""}<input class="co-in ${L && duda("activo_desde") ? "ojo" : ""}" type="date" name="desde" required max="${new Date().toISOString().slice(0, 10)}" value="${esc(f.desde || L?.activo_desde || "")}"></label>
        <label class="todo">Enlace del anuncio<input class="co-in" type="url" name="enlace" required maxlength="320" value="${esc(f.enlace || "")}" placeholder="${f.fuente === "google" ? "https://adstransparency.google.com/advertiser/…/creative/…" : "https://www.facebook.com/ads/library/?id=…"}"></label>
        <label>Captura (JPG, PNG o WebP, hasta 3 MB)<input class="co-in" type="file" name="captura" accept="image/png,image/jpeg,image/webp"></label>
        <label>Versiones (si la biblioteca lo dice) ${L && duda("versiones") ? `<span class="co-ojo">Confírmalo</span>` : ""}<input class="co-in ${L && duda("versiones") ? "ojo" : ""}" type="number" name="versiones" min="1" max="500" value="${esc(f.versiones ?? L?.versiones ?? "")}" placeholder="opcional"></label>
      </div>
      ${L ? "" : `<div class="co-acc"><button type="button" class="btn pri" data-co-leer>Leer la captura</button></div>`}
      ${lect}</form></div>`;
  }
  function columnaTrabajo() {
    const d = S.d;
    if (S.form) return `<section>${formComp()}</section>`;
    const c = d.competidores.find((x) => x.id === S.sel);
    if (!c) return `<section><div class="card" style="--color:var(--cw-2)"><div class="marca">Elige un competidor</div><div class="sub" style="margin-top:4px">A la izquierda, toca un competidor para revisar sus anuncios del mes. Cuando estén todos revisados, cierra el mes abajo.</div></div>${cierre()}</section>`;
    const enl = (u, t) => (u ? `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${t} ↗</a>` : `<span class="co-falta">${t}: falta el enlace</span>`);
    const viejos = c.anuncios || [];
    const revisado = c.revisado && !c.ejemplo;
    return `<section>
      <p class="co-paso"><i>2</i> Abrir sus bibliotecas y mirar</p>
      <div class="card" style="--color:${c.ejemplo ? "var(--porthos)" : "var(--bataka)"}">
        <div class="marca">${esc(c.nombre)} ${c.ejemplo ? EJ : ""}${c.ejemplo ? "" : `<button type="button" class="co-mas" data-co-editar="${c.id}">Editar</button>`}</div>
        <div class="sub" style="margin-top:4px">${c.marca ? `Compite con ${esc(c.marca)}.` : "Compite con toda la empresa."} Se revisa una vez al mes, en las dos bibliotecas públicas.${c.nota ? " " + esc(c.nota) : ""}</div>
        ${c.ejemplo ? `<div class="co-nota">Competidor inventado para mostrar la pantalla. Sus anuncios no son de ninguna marca real; no se le cargan anuncios y no entra al reporte.</div>` : `<div class="co-abrir">${enl(c.meta_biblioteca, "Abrir su página en la Biblioteca de Anuncios de Meta")}${enl(c.google_transparencia, "Abrir su página en el Centro de Transparencia de Google")}</div>
        <div class="co-nota">La app no entra a esas páginas ni les pide nada: las abres tú, miras qué anuncios están activos y cargas aquí lo que ves.</div>`}
      </div>
      ${viejos.length ? `<div class="card" style="--color:var(--cw-2)"><div class="marca">Sus anuncios este mes</div><div class="sub" style="margin-top:4px">Los del mes pasado no se cargan otra vez: solo di si siguen activos. Así se sabe cuánto tiempo lleva cada uno.</div>${viejos.map(tarjetaAnuncio).join("")}</div>` : ""}
      ${c.ejemplo ? "" : `<p class="co-paso" style="margin-top:20px"><i>3</i> Cargar un anuncio nuevo</p>${formAnuncio(c)}
      <div class="card" style="--color:var(--cw-2)"><div class="marca">¿Terminaste con ${esc(c.nombre)}?</div>
        ${revisado && c.revisado.sin_anuncios ? "" : `<div class="co-campos co-total"><label>Anuncios activos en total (lo que muestra la biblioteca arriba de los resultados)<input class="co-in" type="number" min="0" max="100000" name="total" id="coTotal" value="${c.total_activos ?? ""}" placeholder="p. ej. 110"></label>
          <label class="co-aprox"><input type="checkbox" id="coAprox" ${c.total_aprox || !revisado ? "checked" : ""}> Es aproximado (la biblioteca dice «~» o «más de»)</label></div>
          <div class="co-nota">Este total es la «cantidad» del índice. Los anuncios cargados en detalle (hasta 5) dan la constancia, las versiones y la lectura.</div>`}
        <div class="co-acc">${revisado ? `<span class="co-gris">Revisado el ${corto(c.revisado.cuando)}${c.revisado.sin_anuncios ? " · sin anuncios activos" : c.total_activos != null ? ` · ${c.total_aprox ? "~" : ""}${c.total_activos} activos en total` : ""}${c.revisado.por ? ` · ${esc(c.revisado.por)}` : ""}</span>${c.revisado.sin_anuncios ? "" : `<button type="button" class="btn" data-co-marcar="revisado">Guardar el total</button>`}<button type="button" class="btn" data-co-marcar="pendiente">Volver a «sin revisar»</button>`
          : `<button type="button" class="btn pri" data-co-marcar="revisado">Listo: revisado este mes</button><button type="button" class="btn" data-co-marcar="sin_anuncios">No tiene anuncios activos este mes</button>`}</div>
        <div class="co-nota">«Sin anuncios» cuenta como revisado: así se distingue «revisado y no hay» de «sin revisar». Un competidor sin revisar no tiene índice: no se le pone cero.</div></div>`}
      ${cierre()}</section>`;
  }
  function cierre() {
    const d = S.d, cs = d.competidores, cerrada = d.revision?.estado === "cerrada";
    const pres = (c) => (c.indice ? `<b>${c.indice.valor}</b> · ${c.indice.nivel}${c.indice.sin_lugares ? ` <span class="co-gris">(${c.indice.reescalado ? "sin dato de lugares ni versiones" : "sin dato de lugares"})</span>` : ""}` : "—");
    const ej = cs.find((c) => c.ejemplo && c.indice);
    // El cierre (y su prueba) corre en el servidor en segundo plano: aquí se ve su estado (d.trabajo) y se sigue hasta que termine.
    const T = d.trabajo, corriendo = T?.estado === "corriendo";
    const P = T?.tipo === "prueba" && T.estado === "lista" ? T.resultado : T?.estado === "error" ? { error: T.error } : null;
    return `<p class="co-paso" style="margin-top:20px"><i>4</i> Cerrar el mes</p>
      <div class="card" style="--color:var(--cw-2)">
        <div class="dw-scroll"><table class="dw-tabla"><thead><tr><th>Competidor</th><th class="n">Activos</th><th class="n">Nuevos</th><th class="n">Ya no están</th><th class="n">Presión <span class="co-est">estimación</span></th></tr></thead><tbody>
        ${cs.map((c) => `<tr><td>${esc(c.nombre)} ${c.ejemplo ? EJ : ""}</td>${c.revisado ? `<td class="n">${c.total_activos != null ? `${c.total_aprox ? "~" : ""}${c.total_activos} <span class="co-gris">(${c.activos} en detalle)</span>` : c.activos}</td><td class="n">${c.nuevos}</td><td class="n">${c.ya_no}</td>` : `<td class="n dw-gris" colspan="3">sin revisar</td>`}<td class="n">${pres(c)}</td></tr>`).join("")}</tbody></table></div>
        ${ej ? `<div class="co-nota">Presión del ejemplo: cantidad ${nf(ej.indice.partes.cantidad.puntos, 1)} de 40 (${ej.indice.partes.cantidad.n} anuncios) + constancia ${nf(ej.indice.partes.constancia.puntos, 1)} de 35 (mediana de ${ej.indice.partes.constancia.mediana} días) + despliegue ${nf(ej.indice.partes.despliegue.puntos, 1)} de 25 (${ej.indice.partes.despliegue.versiones} versiones, ${ej.indice.partes.despliegue.lugares} lugares).</div>` : ""}
        ${cerrada ? `<div class="co-chk si"><i>✓</i><span>Mes cerrado el ${corto(d.revision.cerrada_en)}${d.revision.cerrada_por ? ` por ${esc(d.revision.cerrada_por)}` : ""}. La pestaña «Competencia» del cliente ya muestra esta revisión.</span></div>`
          : d.faltan.length ? d.faltan.map((x) => `<div class="co-chk no"><i></i><span>${esc(x)}</span></div>`).join("") : `<div class="co-chk si"><i>✓</i><span>Todos los competidores están revisados.</span></div>`}
        ${corriendo ? `<div class="co-chk"><i class="co-gira"></i><span>${T.tipo === "prueba" ? "Armando las propuestas de prueba" : "Cerrando el mes"}: se redactan y pasan por la revisión de coherencia. Tarda uno o dos minutos; puedes seguir aquí.</span></div>` : ""}
        ${P ? `<div class="co-prueba">${P.error ? `<div class="co-chk no"><i></i><span>${esc(P.error)}</span></div>` : `<div class="co-chk ${P.propuestas.length ? "si" : "no"}"><i>${P.propuestas.length ? "✓" : ""}</i><span>Propuestas para el cliente: ${P.propuestas.length} pasaron la revisión de coherencia y ${P.no_pasaron.n} no${P.no_pasaron.n ? ` (${P.no_pasaron.lista.map((x) => esc(x.motivo || "")).filter(Boolean).slice(0, 2).join("; ")})` : ""}. Es una prueba (${corto(T.fin)}): no se guardó nada.</span></div>
          ${P.propuestas.map((p) => `<div class="co-sigue"><div class="t">${esc(p.marca)} · ${esc(p.formato)} · prioridad ${esc(p.prioridad || "—")}: <b>${esc(p.titulo)}</b><span>${esc(p.texto)}</span><span>Por qué: ${esc(p.por_que || p.senal?.resumen || "")}</span></div></div>`).join("")}`}</div>` : ""}
        <div class="co-acc">${cerrada ? `<button type="button" class="btn" data-co-reabrir>Reabrir el mes</button>`
          : `<button type="button" class="btn" data-co-prueba ${corriendo ? "disabled" : ""}>Ver las propuestas antes (sin guardar)</button><button type="button" class="btn pri" data-co-cerrar ${d.puede_cerrar && !corriendo ? "" : "disabled"}>Cerrar y publicar en Studio</button>`}</div>
        <div class="co-nota">Al cerrar se guarda la foto del mes, se arman las propuestas (pasan por la revisión de coherencia) y el reporte, y la pestaña «Competencia» del cliente se pone al día. No se envía nada fuera de la app. Lo marcado como ejemplo no entra al reporte.</div>
      </div>`;
  }
  function html() {
    const seg = `<div class="esc-seg co-seg-bib" role="group" aria-label="Biblioteca"><button type="button" data-bib-modo="industria" aria-pressed="false">Industria</button><button type="button" data-bib-modo="competencia" aria-pressed="true">Competencia</button><button type="button" data-bib-modo="voz" aria-pressed="false">Voz de captions</button></div>`;
    const sel = `<label class="co-sel">Cliente <select data-co-cuenta>${(S.cuentas || []).map((c) => `<option value="${esc(c.id)}" ${c.id === S.cuenta ? "selected" : ""}>${esc(c.nombre)}</option>`).join("")}</select></label>`;
    if (!S.d) return `<div class="co-barra">${seg}${sel}</div><div class="card" style="--color:var(--cw-2)"><div class="sub">${S.error ? "No se pudo cargar: " + esc(S.error) : "Cargando…"}</div></div>`;
    const d = S.d, reales = d.competidores.filter((c) => !c.ejemplo), rev = reales.filter((c) => c.revisado).length;
    const cargados = d.competidores.reduce((s, c) => s + (c.ejemplo ? 0 : (c.anuncios || []).filter((a) => a.nuevo).length), 0);
    const [y, m] = d.mes.split("-").map(Number);
    const barra = `<div class="co-barra">${seg}${sel}<span class="co-mes">Revisión de ${MESES[m - 1]} de ${y} · <b>${d.revision?.estado === "cerrada" ? "cerrada" : "abierta"}</b></span>
      <div class="co-prog"><span>${rev} de ${reales.length} competidores revisados · ${cargados} ${cargados === 1 ? "anuncio nuevo cargado" : "anuncios nuevos cargados"}</span><div class="medidor"><i style="width:${reales.length ? Math.round((rev / reales.length) * 100) : 0}%"></i></div></div></div>`;
    if (!d.activo) return barra + `<div class="card" style="--color:var(--cw-2)"><div class="marca">La pestaña «Competencia» no está encendida en esta cuenta</div><div class="sub" style="margin-top:4px">Hoy solo está encendida en Álvarez Barba.</div></div>`;
    return barra + `<div class="co-dos">${columnaComp()}${columnaTrabajo()}</div>`;
  }
  // Solo se pinta si la Biblioteca → Competencia sigue abierta (otra pestaña de la Oficina pudo tomar #cuerpo).
  function pintar() { const el = $("#cuerpo"); if (!el || !el.querySelector("[data-co-raiz]")) return; const y = el.scrollTop; el.innerHTML = `<div data-co-raiz>${html()}</div>`; el.scrollTop = y; }
  async function mostrar() {
    $("#cuerpo").innerHTML = `<div data-co-raiz>${html()}</div>`;
    await cargar(); pintar(); if (S.d?.trabajo?.estado === "corriendo") seguir();
  }
  function soltarCaptura() { if (S.capUrl) URL.revokeObjectURL(S.capUrl); S.capUrl = null; S.cap = null; S.lectura = null; S.anuncio = null; }
  async function hacer(cuerpo, ok) {
    try { const r = await api(cuerpo); if (ok) ok(r); await cargar(); pintar(); return r; } catch (x) { alert(x.message); return null; }
  }
  // Mientras el cierre corre en el servidor, se vuelve a preguntar cada 5 s (como mucho 6 minutos).
  let siguiendo = 0;
  function seguir() {
    if (siguiendo) return; const fin = Date.now() + 6 * 60_000;
    siguiendo = setInterval(async () => {
      if (!$("#cuerpo [data-co-raiz]") || Date.now() > fin) { clearInterval(siguiendo); siguiendo = 0; return; }
      await cargar(); pintar();
      if (S.d?.trabajo?.estado !== "corriendo") { clearInterval(siguiendo); siguiendo = 0; }
    }, 5000);
  }
  function leerFormAd() {
    const f = $("#coFormAd"); if (!f) return;
    S.anuncio = { ...S.anuncio, desde: f.desde.value, enlace: f.enlace.value.trim(), versiones: f.versiones.value ? Number(f.versiones.value) : null };
    if (S.lectura && f.titular) S.lectura = { ...S.lectura, titular: f.titular.value, mensaje: f.mensaje.value, oferta: f.oferta.value, llamado: f.llamado.value, formato: f.formato.value, producto: f.producto.value, lugares: [...f.querySelectorAll("[name=lugar]:checked")].map((x) => x.value) };
  }

  document.addEventListener("change", (e) => {
    const c = e.target.closest("[data-co-cuenta]"); if (c) { S.cuenta = c.value; guardar("cw-co-cuenta", c.value); S.d = null; S.sel = null; S.form = null; S.prueba = null; soltarCaptura(); pintar(); cargar().then(pintar); return; }
    if (e.target.matches("#coFormAd [name=captura]")) { const f = e.target.files[0]; if (!f) return; if (f.size > 3_000_000) { alert("La imagen pesa más de 3 MB."); e.target.value = ""; return; } leerFormAd(); if (S.capUrl) URL.revokeObjectURL(S.capUrl); S.cap = f; S.capUrl = URL.createObjectURL(f); }
  });
  document.addEventListener("submit", async (e) => {
    if (e.target.id !== "coFormComp") return; e.preventDefault();
    const f = e.target, cuerpo = { accion: "competidor_guardar", id: S.form.id || undefined, nombre: f.nombre.value, marca: f.marca.value, ig_usuarios: f.ig.value, meta_biblioteca: f.meta.value.trim(), google_transparencia: f.goo.value.trim(), nota: f.nota.value };
    await hacer(cuerpo, (r) => { S.form = null; S.sel = r.id; });
  });
  document.addEventListener("click", async (e) => {
    if (!e.target.closest("[data-co-raiz]")) return;
    const t = (s) => e.target.closest(s);
    let b;
    if ((b = t("[data-co-sel]"))) { S.sel = Number(b.dataset.coSel); S.form = null; S.prueba = null; soltarCaptura(); pintar(); return; }
    if ((b = t("[data-co-nuevo]"))) { S.form = { marca: b.dataset.coNuevo }; pintar(); return; }
    if ((b = t("[data-co-editar]"))) { S.form = { id: Number(b.dataset.coEditar) }; pintar(); return; }
    if (t("[data-co-cancelar]")) { S.form = null; pintar(); return; }
    if ((b = t("[data-co-quitar]"))) { if (!confirm("¿Dejar de mirar a este competidor? Sus anuncios cargados se conservan.")) return; await hacer({ accion: "competidor_quitar", id: Number(b.dataset.coQuitar) }, () => { S.form = null; S.sel = null; }); return; }
    if ((b = t("[data-co-fuente]"))) { leerFormAd(); S.anuncio.fuente = b.dataset.coFuente; pintar(); return; }
    if (t("[data-co-leer]")) {
      leerFormAd(); if (!S.cap) { alert("Sube la captura del anuncio."); return; }
      b = t("[data-co-leer]"); b.disabled = true; b.textContent = "Leyendo…";
      try { const r = await api({ accion: "competencia_leer", competidor_id: S.sel, fuente: S.anuncio.fuente, captura: await leerCaptura(S.cap) }); S.lectura = r.lectura; if (!S.anuncio.desde && r.lectura.activo_desde) S.anuncio.desde = r.lectura.activo_desde; if (!S.anuncio.versiones && r.lectura.versiones) S.anuncio.versiones = r.lectura.versiones; }
      catch (x) { alert(x.message); }
      pintar(); return;
    }
    if (t("[data-co-descartar-ad]")) { soltarCaptura(); pintar(); return; }
    if ((b = t("[data-co-guardar-ad]"))) {
      leerFormAd(); const L = S.lectura, A = S.anuncio;
      if (!A.enlace || !A.desde) { alert("Falta el enlace del anuncio o la fecha «activo desde»."); return; }
      if (!L.coincide && !confirm("El anunciante de la captura no parece ser este competidor. ¿Guardar igual?")) return;
      b.disabled = true;
      await hacer({ accion: "competencia_anuncio_guardar", competidor_id: S.sel, fuente: A.fuente, enlace: A.enlace, activo_desde: A.desde, versiones: A.versiones, formato: L.formato, lugares: L.lugares, lectura: { titular: L.titular, mensaje: L.mensaje, oferta: L.oferta, llamado: L.llamado, producto: L.producto, dudas: L.dudas }, lectura_modelo: "panel-cliente" }, () => soltarCaptura());
      return;
    }
    if ((b = t("[data-co-sigue]"))) { await hacer({ accion: "competencia_anuncio_sigue", id: Number(b.dataset.coSigue), sigue: b.dataset.v === "1" }); return; }
    if ((b = t("[data-co-marcar]"))) {
      const est = b.dataset.coMarcar, tot = $("#coTotal")?.value ?? "";
      if (est === "revisado" && tot === "") { alert("Escribe cuántos anuncios activos muestra la biblioteca en total."); $("#coTotal")?.focus(); return; }
      await hacer({ accion: "competencia_marcar", competidor_id: S.sel, estado: est, ...(est === "revisado" ? { total_activos: Number(tot), total_aprox: !!$("#coAprox")?.checked } : {}) }); return; }
    if (t("[data-co-prueba]")) { await hacer({ accion: "competencia_cerrar", prueba: true }); seguir(); return; }
    if (t("[data-co-cerrar]")) { if (!confirm("¿Cerrar la revisión del mes y publicarla en Studio? Se arman las propuestas y el reporte (tarda uno o dos minutos).")) return; await hacer({ accion: "competencia_cerrar" }); seguir(); return; }
    if (t("[data-co-reabrir]")) { if (!confirm("¿Reabrir el mes? El reporte de este mes se quita hasta volver a cerrarlo.")) return; await hacer({ accion: "competencia_reabrir" }); return; }
  });
  return { mostrar };
})();

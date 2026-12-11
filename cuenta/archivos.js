/* Mi cuenta → Archivos, ordenado por carpetas y por marca (A3 · 10-dic-2026, pedido de Matías del 9-dic 23:47:
   «que la pestaña de archivos se pueda organizar por carpetas o por marca, para que esté más organizado»).
   - Por marca, automático: menú «Marca ▾» con el logo y el color de cada marca (los mismos de Studio, B1). La marca elegida es
     la misma que la de Studio (se recuerda por persona en este navegador: dw-marca:<quien>). En «Todas», los archivos se
     agrupan por marca con su logo; los que no tienen marca van en «Sin marca», con «Asignar marca» a un toque.
   - Carpetas de la cuenta: crear, renombrar, cambiar de marca y borrar (los archivos vuelven a «Sin carpeta», con confirmación).
     Una carpeta es de una marca o general. Carpetas sugeridas (por tipo y por modelo) que se aceptan con un toque o se ocultan.
   - Mover: arrastrando a una carpeta (o a la miga «Sin carpeta») en la computadora, o eligiendo varios y «Mover a ▾»; en el
     celular, con presión larga sobre la foto y «Mover a». Mover o renombrar no cambia el archivo ni sus enlaces.
   - Vista: miniaturas grandes, poco texto, un solo desplazamiento (el de la página), migas «Marca › Carpeta» y buscar por nombre.
   - Al subir, el archivo queda en la carpeta abierta y con la marca elegida.
   - Si el asistente ordena algo (cuenta-cliente → ordenar_archivos), la página recibe «cw:cambio» y se pone al día.
   - (IMG1 · 11-dic, pedido de Matías del 11-dic 18:14) Las imágenes creadas por la IA van solas en «Creadas por la IA / <marca>»,
     separadas de las fotos reales: se ven, se descargan y se usan como pieza, pero nunca son referencia para crear otras. No se
     eligen, no se arrastran ni se mueven a una carpeta de fotos reales. Llegan del servidor como archivos con procedencia «ia» y
     en «creadas» (las de cli_imagenes_ia que no están en Archivos, solo lectura).
   Los textos van aquí mismo en español (de tú; de usted con assets/usted.js si la cuenta lo pide) y en inglés: la sección
   lleva data-nt y no pasa por el diccionario. Todo lo que viene del servidor pasa por esc(). */
"use strict";
window.CuentaArchivos = (() => {
  const EN = () => window.CWIdioma && CWIdioma.idioma === "en";
  const L = (es, en) => (EN() ? en : window.Usted && Usted.activo ? Usted.de(es) : es);
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const llano = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  const guarda = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { if (v) localStorage.setItem(k, v); else localStorage.removeItem(k); } catch (e) { /* sin almacenamiento */ } } };
  const SIN = "__sin__";   // filtro «Sin marca»
  const CW = { acento: "#F5A300", sobre_acento: "#0A0908", avatar: "#0A0908", sobre_avatar: "#FFFFFF" };
  const ICO = {
    carpeta: '<path d="M3 6.5A1.5 1.5 0 0 1 4.5 5h4.2l2 2.2h8.8A1.5 1.5 0 0 1 21 8.7V18a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 18z"/>',
    mas: '<path d="M12 5v14M5 12h14"/>', lupa: '<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/>', subir: '<path d="M12 16V4m0 0-4.5 4.5M12 4l4.5 4.5M4 16v3.5h16V16"/>',
    puntos: '<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>', flecha: '<path d="m6 9 6 6 6-6"/>', cerrar: '<path d="M6 6l12 12M18 6 6 18"/>',
    play: '<path d="M8 5.5v13l10.5-6.5z"/>', chispa: '<path d="M12 3.5l1.9 5.1 5.1 1.9-5.1 1.9L12 17.5l-1.9-5.1L5 10.5l5.1-1.9z"/><path d="M18.5 15.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z"/>', bajar: '<path d="M12 4v12m0 0-4.5-4.5M12 16l4.5-4.5M4 19.5h16"/>', check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>', idea: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2V16h5v-.1c0-.8.4-1.5 1-2A6 6 0 0 0 12 3z"/>',
  };
  const ico = (n, c = "") => `<svg class="ca-i ${c}" viewBox="0 0 24 24" aria-hidden="true" fill="${n === "play" || n === "puntos" ? "currentColor" : "none"}" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${ICO[n] || ""}</svg>`;

  let R = null, H = null, host = null;
  const S = { marca: "", carpeta: null, q: "", sel: new Set(), modoSel: false, aviso: "", abierto: null };
  let sugNo = new Set(), deshacer = null;

  // ---------- datos ----------
  const marcas = () => (R?.marcas || []).filter((m) => m && m.marca);
  const variasMarcas = () => marcas().length >= 2;
  const conCarpetas = () => R?.con_carpetas !== false;
  const puede = () => !!H?.puede;
  const datosMarca = (m) => marcas().find((x) => x.marca === m) || null;
  // (IMG1) Las reales (todo lo de siempre) y, aparte, las creadas por la IA.
  const IA = "ia";   // S.carpeta de «Creadas por la IA»
  const esIa = (f) => !!f && (f.ia === true || f.procedencia === "ia");
  const archivos = () => (R?.archivos || []).filter((f) => !esIa(f));
  const creadas = () => [...(R?.archivos || []).filter(esIa), ...(R?.creadas || [])];
  const carpetas = () => (R?.carpetas || []);
  const carpetaDe = (id) => carpetas().find((c) => c.id === Number(id)) || null;
  const deMarca = (f) => (S.marca === "" ? true : S.marca === SIN ? !f.marca : f.marca === S.marca);
  // Carpetas que se ven con la marca elegida: las de esa marca y las generales (en «Todas», todas; en «Sin marca», las generales).
  const carpetasVisibles = () => carpetas().filter((c) => S.marca === "" || !c.marca || c.marca === S.marca);
  const enCarpeta = (f, id) => Number(f.carpeta_id || 0) === Number(id || 0) || (!id && f.carpeta_id && !carpetaDe(f.carpeta_id));
  const claveMarca = () => "dw-marca:" + (R?.yo || "yo"), claveSug = () => "dw-arch-sug-no:" + (R?.yo || "yo");

  function colores(m) { const d = m && m !== SIN ? datosMarca(m) : null; return { ...CW, ...(d?.colores || {}) }; }
  function avatar(m, clase = "") {
    if (m === SIN) return `<span class="ca-av ${clase}" style="--av:#E6DCCD;--avtx:#6B6259" aria-hidden="true">–</span>`;
    const d = m ? datosMarca(m) : null, c = colores(m), letra = m ? (d?.inicial || m.slice(0, 1).toUpperCase()) : "·";
    if (!m) return `<span class="ca-av ca-todas ${clase}" aria-hidden="true">${marcas().slice(0, 4).map((x) => `<i style="background:${esc(colores(x.marca).avatar)}"></i>`).join("")}</span>`;
    return `<span class="ca-av ${clase}${d?.logo?.url ? " con-logo" : ""}" style="--av:${esc(c.avatar)};--avtx:${esc(c.sobre_avatar)}" aria-hidden="true" data-letra="${esc(letra)}">${d?.logo?.url ? `<img src="${esc(d.logo.url)}" alt="" decoding="async" class="${d.logo.ajuste === "cubrir" ? "cubrir" : ""}">` : esc(letra)}</span>`;
  }
  // Lo que responde el servidor de Archivos, también en inglés (la sección no pasa por el diccionario).
  const ERR_EN = { "Esa carpeta ya no existe.": "That folder no longer exists.", "Falta el nombre de la carpeta.": "The folder needs a name.", "Ya hay una carpeta con ese nombre.": "There is already a folder with that name.",
    "Esa marca no está en la cuenta.": "That brand is not in the account.", "Elige al menos un archivo.": "Choose at least one file.", "No se pudo mover.": "It could not be moved.", "No se pudo cambiar la marca.": "The brand could not be changed.",
    "No se pudo crear la carpeta.": "The folder could not be created.", "No se pudo cambiar la carpeta.": "The folder could not be changed.", "No se pudo borrar la carpeta.": "The folder could not be deleted.", "Esa sugerencia ya no aplica.": "That suggestion no longer applies." };
  function errTx(x) { const m = window.CWError ? CWError.texto(x) : String(x?.message || x || ""); if (!EN()) return L(m, m); return ERR_EN[m] || (window.CWIdioma?.t ? CWIdioma.t(m) : m); }
  const nombreMarca = (m) => (m === SIN ? L("Sin marca", "No brand") : m || L("Todas", "All"));

  // ---------- pintar ----------
  function pintar(seccion, r, h) {
    R = r; H = h;
    host = seccion.querySelector("#caRaiz");
    if (!host) { seccion.innerHTML = ""; host = document.createElement("div"); host.id = "caRaiz"; host.className = "ca"; host.setAttribute("data-nt", ""); seccion.appendChild(host); enganchar(); }
    sugNo = new Set((guarda.get(claveSug()) || "").split("|").filter(Boolean));
    // La marca elegida es la de Studio (misma clave). Si ya no existe, «Todas».
    if (!pintar.leida) { pintar.leida = true; const g = guarda.get(claveMarca()) || ""; S.marca = variasMarcas() && marcas().some((m) => m.marca === g) ? g : ""; }
    if (S.marca && S.marca !== SIN && !marcas().some((m) => m.marca === S.marca)) S.marca = "";
    if (S.carpeta === IA ? !creadas().length : S.carpeta && !carpetaDe(S.carpeta)) S.carpeta = null;
    const vivos = new Set(archivos().map((f) => f.id)); for (const id of [...S.sel]) if (!vivos.has(id)) S.sel.delete(id);
    render();
  }
  function render() {
    if (!host || !R) return;
    const c = colores(S.marca), a = R.almacenamiento || {};
    host.style.setProperty("--ca-ac", c.acento); host.style.setProperty("--ca-actx", c.sobre_acento);
    const drive = H.drive;
    host.innerHTML = `<div class="ca-cab"><div><h2>${L("Tus fotos y videos", "Your photos and videos")}</h2>
        <p class="ayuda">${a.limite_bytes == null ? L(`Usas ${H.mb(a.bytes || 0)}. Tu plan no tiene tope de espacio.`, `You use ${H.mb(a.bytes || 0)}. Your plan has no storage limit.`) : L(`${H.mb(a.bytes || 0)} de ${H.mb(a.limite_bytes)} usados`, `${H.mb(a.bytes || 0)} of ${H.mb(a.limite_bytes)} used`) + (a.externos ? L(` · ${a.externos} desde tu Drive`, ` · ${a.externos} from your Drive`) : "")}</p></div>
        ${a.limite_bytes != null ? `<div class="barra ${esc(a.nivel)}"><i style="width:${Math.min(100, a.pct || 0)}%"></i></div>` : ""}</div>
      <div class="ca-barra">
        ${variasMarcas() ? `<div class="ca-mq"><button type="button" class="ca-mq-b" id="caMarca" aria-haspopup="listbox" aria-expanded="false"><span class="ca-mq-l">${L("Marca", "Brand")}</span>${avatar(S.marca, "chico")}<b>${esc(nombreMarca(S.marca))}</b>${ico("flecha")}</button></div>` : ""}
        <label class="ca-buscar">${ico("lupa")}<input type="search" id="caBuscar" placeholder="${esc(L("Buscar por nombre", "Search by name"))}" aria-label="${esc(L("Buscar por nombre", "Search by name"))}" value="${esc(S.q)}" autocomplete="off"></label>
        ${puede() ? `<button type="button" class="btn pri chico" id="caSubir">${ico("subir")}<span>${L("Subir", "Upload")}</span></button>` : ""}
        ${puede() && conCarpetas() ? `<button type="button" class="btn chico" id="caNueva">${ico("mas")}<span>${L("Nueva carpeta", "New folder")}</span></button>` : ""}
        ${puede() && drive?.estado === "conectado" ? `<button type="button" class="btn chico" id="caDrive">${L("Elegir de mi Drive", "Choose from my Drive")}</button>` : puede() && drive?.modo === "boton" ? `<button type="button" class="btn chico" id="caDriveCx">${L("Conectar mi Drive", "Connect my Drive")}</button>` : ""}
        ${puede() && archivos().length ? `<button type="button" class="btn chico fantasma ca-elegir" id="caElegir" aria-pressed="${S.modoSel}">${S.modoSel ? L("Listo", "Done") : L("Elegir varios", "Select")}</button>` : ""}
      </div>
      ${migas()}
      <div id="caAviso" role="status" aria-live="polite">${S.aviso}</div>
      ${S.q ? vBusqueda() : S.carpeta === IA ? vCreadas() : S.carpeta ? vCarpeta() : vRaiz()}
      ${barraSel()}
      <input type="file" id="caArch" multiple hidden accept="image/jpeg,image/png,image/webp,video/mp4,video/quicktime,video/webm" aria-label="${esc(L("Elegir fotos o videos", "Choose photos or videos"))}">`;
    S.aviso = "";
    document.body.classList.toggle("ca-con-sel", S.sel.size > 0);
  }
  function migas() {
    if (S.q) return "";
    const ia = S.carpeta === IA, cs = S.carpeta && !ia ? carpetaDe(S.carpeta) : null;
    if (!cs && !ia && !variasMarcas()) return "";
    const raiz = `<button type="button" class="ca-miga" data-ir-raiz ${ia ? "" : 'data-soltar=""'} ${cs || ia ? "" : 'aria-current="page"'}>${variasMarcas() ? avatar(S.marca, "mini") + esc(nombreMarca(S.marca)) : L("Archivos", "Files")}</button>`;
    return `<nav class="ca-migas" aria-label="${esc(L("Dónde estás", "Where you are"))}">${raiz}${cs ? `<span class="ca-sep" aria-hidden="true">›</span><span class="ca-miga" aria-current="page">${ico("carpeta")}${esc(cs.nombre)}</span>` : ia ? `<span class="ca-sep" aria-hidden="true">›</span><span class="ca-miga" aria-current="page">${ico("chispa")}${L("Creadas por la IA", "Created by AI")}</span>` : ""}</nav>`;
  }
  // Raíz: sugerencias, carpetas y lo que está sin carpeta (en «Todas», por marca).
  function vRaiz() {
    const sueltos = archivos().filter((f) => enCarpeta(f, null) && deMarca(f));
    const cs = carpetasVisibles();
    const vacio = !archivos().length, ia = creadas().filter(deMarca);
    if (vacio && !ia.length) return `<div class="ca-vacio"><p>${L("Todavía no hay archivos.", "No files yet.")}</p>${puede() ? `<button class="btn pri" type="button" data-subir>${ico("subir")} ${L("Subir fotos o videos", "Upload photos or videos")}</button>` : ""}</div>`;
    return `${sugerenciasHtml()}${cs.length || ia.length ? `<div class="ca-carpetas" role="list">${cs.map(carpetaHtml).join("")}${ia.length ? carpetaIaHtml(ia) : ""}</div>` : ""}
      ${cs.length && sueltos.length ? `<h3 class="ca-sub" data-soltar="">${L("Sin carpeta", "Not in a folder")} <small>${sueltos.length}</small></h3>` : ""}
      ${grupos(sueltos, true)}
      ${!sueltos.length && S.marca ? `<p class="ayuda ca-nada">${L("No hay archivos sueltos de esta marca: están en sus carpetas.", "No loose files for this brand: they are in their folders.")}</p>` : ""}`;
  }
  function vCarpeta() {
    const c = carpetaDe(S.carpeta), fs = archivos().filter((f) => Number(f.carpeta_id) === c.id && (c.marca ? true : deMarca(f)));
    return `<div class="ca-ccab">${ico("carpeta", "grande")}<div><h3>${esc(c.nombre)}</h3><span class="ayuda">${c.marca ? esc(c.marca) : L("Carpeta general", "General folder")} · ${fs.length === 1 ? L("1 archivo", "1 file") : L(`${fs.length} archivos`, `${fs.length} files`)}</span></div>
      ${puede() ? `<span class="sp"></span><button type="button" class="btn chico" data-c-renombrar="${c.id}">${L("Renombrar", "Rename")}</button><button type="button" class="btn chico peligro" data-c-borrar="${c.id}">${L("Borrar carpeta", "Delete folder")}</button>` : ""}</div>
      ${fs.length ? grupos(fs, !c.marca) : `<div class="ca-vacio ca-vacio-c" data-soltar="${c.id}"><p>${L("Carpeta vacía.", "Empty folder.")} ${puede() ? L("Arrastra fotos aquí, usa «Mover a» o súbelas con «Subir».", "Drag photos here, use “Move to” or add them with “Upload”.") : ""}</p></div>`}`;
  }
  function vBusqueda() {
    const ps = llano(S.q).split(/\s+/).filter(Boolean);
    const da = (f) => deMarca(f) && ps.every((p) => llano(`${f.nombre || ""} ${f.titulo || ""}`).includes(p));
    const fs = archivos().filter(da), fi = creadas().filter(da);
    return `<p class="ayuda ca-res">${fs.length === 1 ? L("1 archivo", "1 file") : L(`${fs.length} archivos`, `${fs.length} files`)}${S.marca ? ` · ${esc(nombreMarca(S.marca))}` : ""}</p>${fs.length ? `<div class="ca-grid">${fs.map((f) => tarjeta(f, true)).join("")}</div>` : ""}
      ${fi.length ? `<h3 class="ca-sub">${ico("chispa")}${L("Creadas por la IA", "Created by AI")} <small>${fi.length}</small></h3><div class="ca-grid">${fi.map((f) => tarjetaIa(f, true)).join("")}</div>` : ""}`;
  }
  // En «Todas» (y en una carpeta general), los archivos van por marca, con su logo. Con una marca elegida, una sola cuadrícula.
  function grupos(fs, porMarca) {
    if (!fs.length) return "";
    if (!(porMarca && variasMarcas() && S.marca === "")) return `<div class="ca-grid">${fs.map((f) => tarjeta(f)).join("")}</div>${S.marca === SIN ? asignarTodos(fs) : ""}`;
    const orden = [...marcas().map((m) => m.marca), SIN];
    return orden.map((m) => { const de = fs.filter((f) => (m === SIN ? !f.marca || !datosMarca(f.marca) : f.marca === m)); if (!de.length) return "";
      return `<section class="ca-grupo" data-grupo="${esc(m)}"><h3 class="ca-gcab">${avatar(m)}<span>${esc(nombreMarca(m))}</span><small>${de.length}</small>${m !== SIN ? `<button type="button" class="ca-ver" data-ver-marca="${esc(m)}">${L("Ver solo esta marca", "Only this brand")} ›</button>` : ""}</h3>
        <div class="ca-grid">${de.map((f) => tarjeta(f)).join("")}</div>${m === SIN ? asignarTodos(de) : ""}</section>`; }).join("");
  }
  function asignarTodos(fs) {
    if (!puede() || !variasMarcas() || !fs.length) return "";
    return `<div class="ca-asig"><span>${fs.length === 1 ? L("Este archivo no tiene marca.", "This file has no brand.") : L(`Estos ${fs.length} archivos no tienen marca.`, `These ${fs.length} files have no brand.`)}</span><label class="ca-msel">${L("Asignar marca", "Set brand")} <select data-marca-ids="${fs.map((f) => f.id).join(",")}"><option value="">${L("Elegir…", "Choose…")}</option>${marcas().map((m) => `<option value="${esc(m.marca)}">${esc(m.marca)}</option>`).join("")}</select></label></div>`;
  }
  function carpetaHtml(c) {
    const fs = archivos().filter((f) => Number(f.carpeta_id) === c.id && (c.marca || S.marca === "" ? true : deMarca(f)));
    const portadas = fs.filter((f) => f.url && f.tipo !== "video").slice(0, 3);
    return `<div class="ca-carpeta" role="listitem" data-carpeta="${c.id}" data-soltar="${c.id}">
      <button type="button" class="ca-c-abrir" data-abrir-carpeta="${c.id}" aria-label="${esc(L(`Abrir la carpeta ${c.nombre}`, `Open folder ${c.nombre}`))}">
        <span class="ca-c-fotos n${portadas.length}">${portadas.map((f) => `<img src="${esc(f.url)}" alt="" loading="lazy" decoding="async">`).join("") || ico("carpeta", "grande")}</span>
        <span class="ca-c-pie">${ico("carpeta")}<b>${esc(c.nombre)}</b><small>${fs.length}</small></span>
        ${c.marca && S.marca === "" && variasMarcas() ? `<span class="ca-c-marca">${avatar(c.marca, "mini")}${esc(c.marca)}</span>` : ""}
      </button>
      ${puede() ? `<button type="button" class="ca-c-menu" data-c-menu="${c.id}" aria-haspopup="menu" aria-label="${esc(L(`Opciones de ${c.nombre}`, `Options for ${c.nombre}`))}">${ico("puntos")}</button>` : ""}</div>`;
  }
  // ---------- (IMG1) Creadas por la IA ----------
  const nombreIa = (m) => (m && m !== SIN ? `${L("Creadas por la IA", "Created by AI")} / ${m}` : L("Creadas por la IA", "Created by AI"));
  const AYUDA_IA = () => L("Las hizo la IA. Se ven, se descargan y se publican tal cual, pero nunca se usan como referencia para crear otras imágenes: así no se deforman.", "Made by AI. You can view, download and post them as they are, but they are never used as a reference to create other images, so nothing gets distorted.");
  function carpetaIaHtml(fs) {
    const portadas = fs.filter((f) => f.url).slice(0, 3);
    return `<div class="ca-carpeta ca-c-ia" role="listitem" data-carpeta-ia>
      <button type="button" class="ca-c-abrir" data-abrir-ia-carpeta aria-label="${esc(L(`Abrir ${nombreIa(S.marca)}`, `Open ${nombreIa(S.marca)}`))}">
        <span class="ca-c-fotos n${portadas.length}">${portadas.map((f) => `<img src="${esc(f.url)}" alt="" loading="lazy" decoding="async">`).join("") || ico("chispa", "grande")}</span>
        <span class="ca-c-pie">${ico("chispa")}<b>${esc(nombreIa(S.marca))}</b><small>${fs.length}</small></span>
      </button></div>`;
  }
  function vCreadas() {
    const fs = creadas().filter(deMarca);
    const cab = `<div class="ca-ccab ca-ia-cab">${ico("chispa", "grande")}<div><h3>${esc(nombreIa(S.marca))}</h3><span class="ayuda">${fs.length === 1 ? L("1 imagen", "1 image") : L(`${fs.length} imágenes`, `${fs.length} images`)}</span></div></div>
      <p class="ca-ia-ayuda">${AYUDA_IA()}</p>`;
    if (!fs.length) return cab + `<div class="ca-vacio"><p>${L("No hay imágenes creadas por la IA de esta marca.", "No AI-created images for this brand.")}</p></div>`;
    if (!(variasMarcas() && S.marca === "")) return cab + `<div class="ca-grid">${fs.map((f) => tarjetaIa(f)).join("")}</div>`;
    const orden = [...marcas().map((m) => m.marca), SIN];
    return cab + orden.map((m) => { const de = fs.filter((f) => (m === SIN ? !f.marca || !datosMarca(f.marca) : f.marca === m)); if (!de.length) return "";
      return `<section class="ca-grupo" data-grupo-ia="${esc(m)}"><h3 class="ca-gcab">${avatar(m)}<span>${esc(nombreIa(m === SIN ? "" : m))}${m === SIN ? ` · ${L("Sin marca", "No brand")}` : ""}</span><small>${de.length}</small>${m !== SIN ? `<button type="button" class="ca-ver" data-ver-marca="${esc(m)}">${L("Ver solo esta marca", "Only this brand")} ›</button>` : ""}</h3>
        <div class="ca-grid">${de.map((f) => tarjetaIa(f)).join("")}</div></section>`; }).join("");
  }
  function tarjetaIa(f, conMarca = false) {
    const n = f.nombre || f.titulo || L("Imagen con IA", "AI image");
    return `<div class="ca-f ca-ia" data-fia="${esc(String(f.id))}" title="${esc(n)}">
      <button type="button" class="ca-f-b" data-abrir-ia="${esc(String(f.id))}" aria-label="${esc(`${n} · ${L("creada por la IA", "created by AI")}`)}">${f.url ? `<img src="${esc(f.url)}" alt="" loading="lazy" decoding="async">` : `<span class="ca-sinimg">${ico("chispa")}</span>`}</button>
      <span class="ca-iab">${ico("chispa")}${L("IA", "AI")}</span>
      <span class="ca-f-pie">${esc(n)}${conMarca && variasMarcas() && f.marca && S.marca === "" ? `<small>${esc(f.marca)}</small>` : ""}</span></div>`;
  }
  // La hoja de una imagen creada por la IA: en grande, descargar y, si es de una pieza, abrirla en Studio. No se mueve ni se elige.
  function hojaIa(f) {
    const n = f.nombre || f.titulo || L("Imagen con IA", "AI image"), arch = `${String(n).replace(/[^\p{L}\p{N} _.-]+/gu, "").trim().slice(0, 60) || "imagen-ia"}.jpg`;
    const bajar = f.url ? `${f.url}${f.url.includes("?") ? "&" : "?"}download=${encodeURIComponent(arch)}` : "";
    H.dialogo(`<div class="ca-hoja" data-nt id="caHojaIa">${f.url ? `<img src="${esc(f.url)}" alt="">` : ""}
      <h2>${esc(n)}</h2><p class="ayuda">${[L("Creada por la IA", "Created by AI"), variasMarcas() ? (f.marca ? esc(f.marca) : L("Sin marca", "No brand")) : ""].filter(Boolean).join(" · ")}</p>
      <p class="ca-ia-ayuda">${AYUDA_IA()}</p>
      <div class="acciones">${bajar ? `<a class="btn pri" href="${esc(bajar)}" download="${esc(arch)}" data-ia-bajar>${ico("bajar")} ${L("Descargar", "Download")}</a>` : ""}${f.post_id ? `<a class="btn" href="../panel/#/aprobar?pz=${Number(f.post_id)}">${L("Ver la pieza en Studio", "See the piece in Studio")}</a>` : ""}<button class="btn" type="button" data-cerrar>${L("Cerrar", "Close")}</button></div></div>`);
  }
  function tarjeta(f, conLugar = false) {
    const sel = S.sel.has(f.id), car = f.carpeta_id ? carpetaDe(f.carpeta_id) : null;
    const img = f.tipo === "video" ? (f.url ? `<video src="${esc(f.url)}#t=0.5" muted playsinline preload="metadata" aria-hidden="true" tabindex="-1"></video>` : "") + `<span class="ca-play">${ico("play")}</span>` : f.url ? `<img src="${esc(f.url)}" alt="" loading="lazy" decoding="async">` : `<span class="ca-sinimg">${ico("carpeta")}</span>`;
    return `<div class="ca-f${sel ? " sel" : ""}${f.pendiente ? " pend" : ""}" data-f="${f.id}" ${puede() && !f.pendiente ? 'draggable="true"' : ""} title="${esc(f.nombre || f.titulo || "")}">
      <button type="button" class="ca-f-b" data-abrir="${f.id}" aria-label="${esc(f.nombre || f.titulo || L("Archivo", "File"))}${sel ? esc(L(" (elegido)", " (selected)")) : ""}">${img}</button>
      ${f.en_uso ? `<span class="ca-uso" title="${esc(L("Está en una pieza que todavía no se publica", "It is in a piece not published yet"))}">${L("En uso", "In use")}</span>` : ""}${f.origen && f.origen !== "cw" ? `<span class="ca-dr">Drive</span>` : ""}
      ${puede() && !f.pendiente ? `<label class="ca-chk"><input type="checkbox" data-sel="${f.id}" ${sel ? "checked" : ""} aria-label="${esc(L("Elegir este archivo", "Select this file"))}"></label>` : ""}
      <span class="ca-f-pie">${esc(f.pendiente ? L("Subiendo…", "Uploading…") : f.nombre || f.titulo || "")}${conLugar ? `<small>${car ? esc(car.nombre) : L("Sin carpeta", "No folder")}${variasMarcas() && f.marca && S.marca === "" ? ` · ${esc(f.marca)}` : ""}</small>` : ""}</span></div>`;
  }
  function sugerenciasHtml() {
    if (!puede() || !conCarpetas() || S.marca === SIN) return "";
    const ss = (R.sugerencias || []).filter((s) => (S.marca === "" ? (!s.marca || s.clave.startsWith("modelo:")) : s.marca === S.marca) && !sugNo.has(s.clave + "@" + (s.marca || ""))).slice(0, 6);
    if (!ss.length) return "";
    return `<div class="ca-sug" aria-label="${esc(L("Carpetas sugeridas", "Suggested folders"))}"><span class="ca-sug-t">${ico("idea")}${L("Carpetas sugeridas", "Suggested folders")}</span>
      ${ss.map((s) => `<span class="ca-sug-c"><button type="button" class="ca-sug-si" data-sug="${esc(s.clave)}" data-sug-marca="${esc(s.marca || "")}" title="${esc(L(`Crear la carpeta «${s.nombre}» con sus ${s.n} archivos`, `Create the folder «${s.nombre}» with its ${s.n} files`))}">${ico("mas")}${esc(s.nombre)}${s.marca && S.marca === "" && variasMarcas() ? ` <em>${esc(s.marca)}</em>` : ""} <small>${s.n}</small></button><button type="button" class="ca-sug-no" data-sug-no="${esc(s.clave + "@" + (s.marca || ""))}" aria-label="${esc(L(`Ocultar la sugerencia ${s.nombre}`, `Hide suggestion ${s.nombre}`))}">${ico("cerrar")}</button></span>`).join("")}</div>`;
  }
  function barraSel() {
    if (!S.sel.size) return "";
    const n = S.sel.size;
    return `<div class="ca-sel" role="region" aria-label="${esc(L("Archivos elegidos", "Selected files"))}"><b>${n === 1 ? L("1 elegido", "1 selected") : L(`${n} elegidos`, `${n} selected`)}</b>
      ${conCarpetas() ? `<button type="button" class="btn chico pri" data-mover-sel aria-haspopup="menu">${L("Mover a", "Move to")} ${ico("flecha")}</button>` : ""}
      ${variasMarcas() ? `<button type="button" class="btn chico" data-marca-sel aria-haspopup="menu">${L("Marca", "Brand")} ${ico("flecha")}</button>` : ""}
      <button type="button" class="btn chico fantasma" data-sel-todo>${L("Elegir todos", "Select all")}</button><button type="button" class="btn chico peligro" data-borrar-sel>${L(`Borrar ${n}`, `Delete ${n}`)}</button><span class="sp"></span><button type="button" class="btn chico fantasma" data-sel-nada>${L("Cancelar", "Cancel")}</button></div>`;
  }

  // ---------- menús (una lista que se abre junto al botón; no es una caja con su propio desplazamiento) ----------
  function menu(boton, items, etiqueta) {
    cerrarMenu();
    const m = document.createElement("div"); m.className = "ca-menu"; m.setAttribute("role", "menu"); m.setAttribute("aria-label", etiqueta || "");
    m.innerHTML = items.map((it, i) => it.sep ? `<hr>` : `<button type="button" role="menuitem" data-i="${i}" class="${it.peligro ? "peligro" : ""}${it.on ? " on" : ""}">${it.html || esc(it.texto)}</button>`).join("");
    host.appendChild(m);
    const b = boton.getBoundingClientRect(), hb = host.getBoundingClientRect();
    m.style.top = `${b.bottom - hb.top + 6}px`; m.style.left = `${Math.max(0, Math.min(b.left - hb.left, hb.width - m.offsetWidth))}px`;
    m.onclick = (e) => { const x = e.target.closest("[data-i]"); if (!x) return; const it = items[Number(x.dataset.i)]; cerrarMenu(); it.hacer(); };
    boton.setAttribute("aria-expanded", "true"); menu.boton = boton;
    m.querySelector("[data-i]")?.focus();
  }
  function cerrarMenu() { host?.querySelectorAll(".ca-menu").forEach((x) => x.remove()); menu.boton?.setAttribute("aria-expanded", "false"); menu.boton = null; }
  function destinos(ids, alElegir) {
    const marcasIds = new Set(archivos().filter((f) => ids.includes(f.id)).map((f) => f.marca || ""));
    const una = marcasIds.size === 1 ? [...marcasIds][0] : "";
    const cs = carpetas().filter((c) => !c.marca || !una || c.marca === una || S.marca === "").sort((a, b) => (a.marca || "").localeCompare(b.marca || "") || a.nombre.localeCompare(b.nombre));
    return [{ html: `${ico("carpeta")}<span>${L("Sin carpeta", "No folder")}</span>`, hacer: () => alElegir(null) },
      ...cs.map((c) => ({ html: `${ico("carpeta")}<span>${esc(c.nombre)}</span>${c.marca && variasMarcas() ? `<small>${esc(c.marca)}</small>` : ""}`, hacer: () => alElegir(c.id) })),
      { sep: true }, { html: `${ico("mas")}<span>${L("Nueva carpeta…", "New folder…")}</span>`, hacer: () => dialogoCarpeta(null, ids) }];
  }
  const opcionesMarca = (alElegir) => [...marcas().map((m) => ({ html: `${avatar(m.marca, "mini")}<span>${esc(m.marca)}</span>`, hacer: () => alElegir(m.marca) })), { sep: true }, { html: `${avatar(SIN, "mini")}<span>${L("Sin marca", "No brand")}</span>`, hacer: () => alElegir("") }];

  // ---------- acciones ----------
  async function llamar(accion, datos, ok) {
    try { const j = await H.api(accion, datos); if (ok) S.aviso = `<div class="aviso ok">${esc(typeof ok === "function" ? ok(j) : ok)}</div>`; await recargar(); return j; }
    catch (x) { const a = host.querySelector("#caAviso"); if (a) a.innerHTML = `<div class="aviso mal" role="alert">${esc(errTx(x))}</div>`; return null; }
  }
  async function recargar() { await H.recargar(); }
  const cuantos = (n) => (n === 1 ? L("1 archivo", "1 file") : L(`${n} archivos`, `${n} files`));
  async function mover(ids, carpeta) {
    if (!ids.length) return;
    const c = carpeta ? carpetaDe(carpeta) : null;
    S.sel.clear();
    await llamar("archivos_mover", { ids, carpeta_id: carpeta }, (j) => L(`${cuantos(j.movidos ?? ids.length)} en «${c ? c.nombre : "Sin carpeta"}».`, `${cuantos(j.movidos ?? ids.length)} in «${c ? c.nombre : "No folder"}».`));
  }
  async function ponerMarca(ids, marca) {
    if (!ids.length) return;
    S.sel.clear();
    await llamar("archivos_marca", { ids, marca: marca || null }, (j) => L(`${cuantos(j.cambiados ?? ids.length)} con la marca ${marca || "«sin marca»"}.`, `${cuantos(j.cambiados ?? ids.length)} set to ${marca || "no brand"}.`));
  }
  function dialogoCarpeta(c, moverIds) {
    const d = H.dialogo(`<form class="ca-dlg" data-nt id="caDlg"><h2>${c ? L("Cambiar la carpeta", "Edit folder") : L("Nueva carpeta", "New folder")}</h2>
      <label for="caNom">${L("Nombre", "Name")}</label><input type="text" id="caNom" maxlength="60" required value="${esc(c?.nombre || "")}" autocomplete="off" placeholder="${esc(L("Por ejemplo: iX3, Fotos de producto, Videos", "For example: iX3, Product photos, Videos"))}">
      ${variasMarcas() ? `<label for="caCm">${L("Es de", "Belongs to")}</label><select id="caCm"><option value="">${L("Todas las marcas (general)", "All brands (general)")}</option>${marcas().map((m) => `<option value="${esc(m.marca)}" ${(c ? c.marca === m.marca : S.marca === m.marca) ? "selected" : ""}>${esc(m.marca)}</option>`).join("")}</select>` : ""}
      ${moverIds?.length ? `<p class="ayuda">${L(`Se mueven ahí ${cuantos(moverIds.length)}.`, `${cuantos(moverIds.length)} will move there.`)}</p>` : ""}
      <div class="aviso mal" id="caDlgErr" hidden></div>
      <div class="acciones"><button class="btn" type="button" data-cerrar>${L("Cancelar", "Cancel")}</button><button class="btn pri" type="submit">${c ? L("Guardar", "Save") : L("Crear", "Create")}</button></div></form>`);
    const f = d.querySelector("#caDlg"); setTimeout(() => f.querySelector("#caNom")?.focus(), 30);
    f.onsubmit = async (e) => { e.preventDefault(); const nombre = f.querySelector("#caNom").value.trim(), marca = f.querySelector("#caCm")?.value ?? null; if (!nombre) return;
      const btn = f.querySelector("[type=submit]"); btn.disabled = true;
      try {
        if (c) { await H.api("carpeta_cambiar", { id: c.id, nombre, ...(variasMarcas() ? { marca: marca || null } : {}) }); S.aviso = `<div class="aviso ok">${esc(L(`Carpeta «${nombre}» guardada.`, `Folder «${nombre}» saved.`))}</div>`; }
        else { const j = await H.api("carpeta_crear", { nombre, marca: marca || null }); const id = j.carpeta?.id;
          if (moverIds?.length && id) { await H.api("archivos_mover", { ids: moverIds, carpeta_id: id }); S.sel.clear(); }
          S.aviso = `<div class="aviso ok">${esc(moverIds?.length ? L(`Carpeta «${nombre}» creada con ${cuantos(moverIds.length)}.`, `Folder «${nombre}» created with ${cuantos(moverIds.length)}.`) : L(`Carpeta «${nombre}» creada.`, `Folder «${nombre}» created.`))}</div>`; }
        H.cerrar(); await recargar();
      } catch (x) { btn.disabled = false; const er = f.querySelector("#caDlgErr"); er.hidden = false; er.textContent = errTx(x); } };
  }
  async function borrarCarpeta(c) {
    const n = c.n ?? archivos().filter((f) => Number(f.carpeta_id) === c.id).length;
    const ok = await H.confirmar(L(`¿Borrar la carpeta «${c.nombre}»?`, `Delete the folder «${c.nombre}»?`),
      n ? L(`Sus ${cuantos(n)} no se borran: vuelven a «Sin carpeta».`, `Its ${cuantos(n)} are not deleted: they go back to “No folder”.`) : L("Está vacía. No se borra ningún archivo.", "It is empty. No file is deleted."),
      L("Borrar carpeta", "Delete folder"), L("Cancelar", "Cancel"));
    if (!ok) return;
    if (S.carpeta === c.id) S.carpeta = null;
    await llamar("carpeta_borrar", { id: c.id }, L(`Carpeta «${c.nombre}» borrada. Sus archivos están en «Sin carpeta».`, `Folder «${c.nombre}» deleted. Its files are in “No folder”.`));
  }
  async function aceptarSugerencia(clave, marca) {
    const j = await llamar("carpeta_sugerida", { clave, marca: marca || null });
    if (!j?.carpeta) return;
    deshacer = j.carpeta.id;
    const a = host.querySelector("#caAviso");
    if (a) a.innerHTML = `<div class="aviso ok">${esc(L(`Carpeta «${j.carpeta.nombre}» creada con ${cuantos(j.movidos || 0)}.`, `Folder «${j.carpeta.nombre}» created with ${cuantos(j.movidos || 0)}.`))} <button type="button" class="btn chico" data-deshacer="${j.carpeta.id}">${L("Deshacer", "Undo")}</button></div>`;
  }
  // Hoja de un archivo (toque, clic o presión larga en el celular): la foto en grande, «Mover a», la marca y «Elegir varios».
  function hoja(f) {
    const car = f.carpeta_id ? carpetaDe(f.carpeta_id) : null;
    const d = H.dialogo(`<div class="ca-hoja" data-nt id="caHoja">${f.tipo === "video" ? (f.url ? `<video src="${esc(f.url)}" controls playsinline preload="metadata"></video>` : "") : f.url ? `<img src="${esc(f.url)}" alt="">` : ""}
      <h2>${esc(f.nombre || f.titulo || "")}</h2><p class="ayuda">${[variasMarcas() ? (f.marca ? esc(f.marca) : L("Sin marca", "No brand")) : "", car ? esc(car.nombre) : conCarpetas() ? L("Sin carpeta", "No folder") : ""].filter(Boolean).join(" · ")}</p>
      ${puede() ? `<div class="ca-hoja-a">${conCarpetas() ? `<button type="button" class="btn pri" data-h-mover>${ico("carpeta")} ${L("Mover a", "Move to")}</button>` : ""}${variasMarcas() ? `<button type="button" class="btn" data-h-marca>${L("Marca", "Brand")} ${ico("flecha")}</button>` : ""}<button type="button" class="btn" data-h-varios>${L("Elegir varios", "Select several")}</button></div>
      <div class="ca-hoja-l" id="caHojaL" hidden></div>` : ""}
      <div class="acciones">${f.url && f.origen === "cw" ? `<a class="btn" href="${esc(f.url)}" target="_blank" rel="noopener">${L("Abrir original", "Open original")}</a>` : f.externo ? `<a class="btn" href="${esc(f.externo)}" target="_blank" rel="noopener">${L("Abrir en Drive", "Open in Drive")}</a>` : ""}<button class="btn" type="button" data-cerrar>${L("Cerrar", "Close")}</button></div></div>`);
    const lista = d.querySelector("#caHojaL");
    const mostrar = (items) => { lista.hidden = false; lista.innerHTML = items.map((it, i) => it.sep ? "<hr>" : `<button type="button" data-hi="${i}">${it.html}</button>`).join(""); lista.onclick = (e) => { const b = e.target.closest("[data-hi]"); if (!b) return; const it = items[Number(b.dataset.hi)]; H.cerrar(); it.hacer(); }; lista.querySelector("button")?.focus(); };
    d.querySelector("[data-h-mover]")?.addEventListener("click", () => mostrar(destinos([f.id], (c) => mover([f.id], c))));
    d.querySelector("[data-h-marca]")?.addEventListener("click", () => mostrar(opcionesMarca((m) => ponerMarca([f.id], m))));
    d.querySelector("[data-h-varios]")?.addEventListener("click", () => { H.cerrar(); S.modoSel = true; S.sel.add(f.id); render(); });
  }
  const leerIds = (s) => String(s || "").split(",").map(Number).filter(Boolean);

  // ---------- subir (queda en la carpeta abierta y con la marca elegida) ----------
  async function subir(lista) {
    if (!lista.length || !puede()) return;
    const destino = { ...(S.carpeta ? { carpeta_id: S.carpeta } : {}), ...(S.marca && S.marca !== SIN && !(S.carpeta && carpetaDe(S.carpeta)?.marca) ? { marca: S.marca } : {}) };
    const av = () => host.querySelector("#caAviso"); let ok = 0; const mal = [];
    for (const [i, f] of lista.entries()) {
      if (av()) av().innerHTML = `<div class="aviso info"><span class="cargando"></span>${esc(L(`Subiendo ${i + 1} de ${lista.length}: ${f.name}`, `Uploading ${i + 1} of ${lista.length}: ${f.name}`))}</div>`;
      try {
        if (f.type.startsWith("image/")) { const a = await CWImagenes.archivo(f); await H.api("archivo_subir", { nombre: f.name, datos: a.datos, tipo: a.tipo, ...destino }); }
        else if (f.type.startsWith("video/")) {
          const u = await H.api("archivo_url", { nombre: f.name, mime: f.type, bytes: f.size, ...destino });
          const up = await H.sb.storage.from(u.bucket).uploadToSignedUrl(u.ruta, u.token, f, { contentType: f.type });
          if (up.error) { await H.api("archivo_borrar", { id: u.id }).catch(() => {}); throw new Error(L("La subida se interrumpió. Inténtalo otra vez.", "The upload was interrupted. Try again.")); }
          await H.api("archivo_confirmar", { id: u.id });
        } else throw new Error(L("Ese tipo de archivo no se puede subir.", "That file type can't be uploaded."));
        ok++;
      } catch (x) { mal.push(`${f.name}: ${errTx(x)}`); if (x.status === 402) break; }
    }
    const donde = S.carpeta ? carpetaDe(S.carpeta)?.nombre : "";
    S.aviso = (ok ? `<div class="aviso ok">${esc(L(`${ok === 1 ? "1 archivo guardado" : `${ok} archivos guardados`}${donde ? ` en «${donde}»` : ""}.`, `${ok} file(s) saved${donde ? ` in «${donde}»` : ""}.`))}</div>` : "") + (mal.length ? `<div class="aviso mal">${mal.map(esc).join("<br>")}</div>` : "");
    await recargar();
  }

  // ---------- eventos (una vez; todo por delegación en #caRaiz) ----------
  function enganchar() {
    host.addEventListener("click", async (e) => {
      const t = e.target;
      if (!t.closest(".ca-menu") && !t.closest("[aria-haspopup=menu],[aria-haspopup=listbox]")) cerrarMenu();
      let b;
      if ((b = t.closest("#caMarca"))) { if (menu.boton === b) return cerrarMenu(); return menu(b, [{ html: `${avatar("", "mini")}<span>${L("Todas", "All")}</span>`, on: !S.marca, hacer: () => elegirMarca("") }, ...marcas().map((m) => ({ html: `${avatar(m.marca, "mini")}<span>${esc(m.marca)}</span>`, on: S.marca === m.marca, hacer: () => elegirMarca(m.marca) })), ...(archivos().some((f) => !f.marca) ? [{ sep: true }, { html: `${avatar(SIN, "mini")}<span>${L("Sin marca", "No brand")}</span>`, on: S.marca === SIN, hacer: () => elegirMarca(SIN) }] : [])], L("Marca", "Brand")); }
      if (t.closest("#caSubir") || t.closest("[data-subir]")) return host.querySelector("#caArch").click();
      if (t.closest("#caNueva")) return dialogoCarpeta(null, S.sel.size ? [...S.sel] : null);
      if (t.closest("#caDrive")) return H.elegirEnDrive?.(t.closest("#caDrive"));
      if (t.closest("#caDriveCx")) return H.irConexiones?.();
      if (t.closest("#caElegir")) { S.modoSel = !S.modoSel; if (!S.modoSel) S.sel.clear(); return render(); }
      if (t.closest("[data-ir-raiz]")) { S.carpeta = null; return render(); }
      if (t.closest("[data-abrir-ia-carpeta]")) { S.carpeta = IA; S.q = ""; S.sel.clear(); render(); host.scrollIntoView({ block: "start" }); return; }
      if ((b = t.closest("[data-abrir-ia]"))) { const f = creadas().find((x) => String(x.id) === b.dataset.abrirIa); return f ? hojaIa(f) : undefined; }
      if ((b = t.closest("[data-abrir-carpeta]"))) { S.carpeta = Number(b.dataset.abrirCarpeta); S.q = ""; render(); host.scrollIntoView({ block: "start" }); return; }
      if ((b = t.closest("[data-ver-marca]"))) return elegirMarca(b.dataset.verMarca);
      if ((b = t.closest("[data-c-menu]"))) { const c = carpetaDe(b.dataset.cMenu); return menu(b, [{ texto: L("Abrir", "Open"), hacer: () => { S.carpeta = c.id; render(); } }, { texto: L("Renombrar o cambiar de marca", "Rename or change brand"), hacer: () => dialogoCarpeta(c) }, { sep: true }, { texto: L("Borrar carpeta", "Delete folder"), peligro: true, hacer: () => borrarCarpeta(c) }], c.nombre); }
      if ((b = t.closest("[data-c-renombrar]"))) return dialogoCarpeta(carpetaDe(b.dataset.cRenombrar));
      if ((b = t.closest("[data-c-borrar]"))) return borrarCarpeta(carpetaDe(b.dataset.cBorrar));
      if ((b = t.closest("[data-sug]"))) return aceptarSugerencia(b.dataset.sug, b.dataset.sugMarca);
      if ((b = t.closest("[data-sug-no]"))) { sugNo.add(b.dataset.sugNo); guarda.set(claveSug(), [...sugNo].join("|")); return render(); }
      if ((b = t.closest("[data-deshacer]"))) { const c = carpetaDe(b.dataset.deshacer); return llamar("carpeta_borrar", { id: Number(b.dataset.deshacer) }, L(`Listo: se deshizo la carpeta${c ? ` «${c.nombre}»` : ""}.`, `Done: the folder${c ? ` «${c.nombre}»` : ""} was undone.`)); }
      if (t.closest("[data-mover-sel]")) return menu(t.closest("[data-mover-sel]"), destinos([...S.sel], (c) => mover([...S.sel], c)), L("Mover a", "Move to"));
      if (t.closest("[data-marca-sel]")) return menu(t.closest("[data-marca-sel]"), opcionesMarca((m) => ponerMarca([...S.sel], m)), L("Marca", "Brand"));
      if (t.closest("[data-borrar-sel]")) { const ids = [...S.sel].sort((a, b) => a - b); return H.borrar(ids); }
      if (t.closest("[data-sel-todo]")) { host.querySelectorAll(".ca-f[data-f]:not(.pend)").forEach((x) => S.sel.add(Number(x.dataset.f))); return render(); }
      if (t.closest("[data-sel-nada]")) { S.sel.clear(); S.modoSel = false; return render(); }
      if (t.closest(".ca-chk")) return;
      if ((b = t.closest("[data-abrir]"))) { if (largo.hecho) { largo.hecho = false; return; } const f = archivos().find((x) => x.id === Number(b.dataset.abrir)); if (!f) return;
        if ((S.modoSel || S.sel.size) && puede() && !f.pendiente) { S.sel.has(f.id) ? S.sel.delete(f.id) : S.sel.add(f.id); return render(); }
        return hoja(f); }
    });
    host.addEventListener("change", (e) => {
      const c = e.target.closest("[data-sel]"); if (c) { const id = Number(c.dataset.sel); c.checked ? S.sel.add(id) : S.sel.delete(id); return render(); }
      const m = e.target.closest("[data-marca-ids]"); if (m && m.value) return ponerMarca(leerIds(m.dataset.marcaIds), m.value);
      if (e.target.id === "caArch") { const fs = [...e.target.files]; e.target.value = ""; subir(fs); }
    });
    let tq = 0;
    host.addEventListener("input", (e) => { if (e.target.id !== "caBuscar") return; clearTimeout(tq); const v = e.target.value; tq = setTimeout(() => { S.q = v.trim(); const pos = e.target.selectionStart; render(); const i = host.querySelector("#caBuscar"); i.focus(); try { i.setSelectionRange(pos, pos); } catch (x) { /* */ } }, 180); });
    host.addEventListener("keydown", (e) => { if (e.key === "Escape") { cerrarMenu(); if (S.q && e.target.id === "caBuscar") { S.q = ""; render(); host.querySelector("#caBuscar").focus(); } } });
    document.addEventListener("click", (e) => { if (host && !host.contains(e.target)) cerrarMenu(); });

    // Arrastrar y soltar (computadora): un archivo (o los elegidos, si se arrastra uno de ellos) a una carpeta o a «Sin carpeta».
    // Soltar fotos o videos desde la computadora sube ahí mismo.
    let arrastrando = null;
    host.addEventListener("dragstart", (e) => { const f = e.target.closest?.(".ca-f[data-f]"); if (!f) return; const id = Number(f.dataset.f);
      arrastrando = S.sel.has(id) ? [...S.sel] : [id]; e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", arrastrando.join(",")); host.classList.add("ca-arrastra"); });
    host.addEventListener("dragend", () => { arrastrando = null; host.classList.remove("ca-arrastra"); host.querySelectorAll(".ca-sobre").forEach((x) => x.classList.remove("ca-sobre")); });
    const destinoDe = (e) => e.target.closest?.("[data-soltar]");
    host.addEventListener("dragover", (e) => { const d = destinoDe(e), archivosPC = [...(e.dataTransfer?.types || [])].includes("Files");
      if ((arrastrando && d) || (archivosPC && puede())) { e.preventDefault(); e.dataTransfer.dropEffect = arrastrando ? "move" : "copy"; host.querySelectorAll(".ca-sobre").forEach((x) => x !== d && x.classList.remove("ca-sobre")); d?.classList.add("ca-sobre"); } });
    host.addEventListener("dragleave", (e) => { const d = destinoDe(e); if (d && !d.contains(e.relatedTarget)) d.classList.remove("ca-sobre"); });
    host.addEventListener("drop", (e) => { const d = destinoDe(e);
      if (arrastrando) { e.preventDefault(); if (d) { const ids = arrastrando; arrastrando = null; host.classList.remove("ca-arrastra"); const c = d.dataset.soltar; mover(ids, c ? Number(c) : null); } return; }
      if (e.dataTransfer?.files?.length && puede()) { e.preventDefault(); subir([...e.dataTransfer.files]); } });

    // Presión larga (celular): abre la hoja del archivo con «Mover a». También clic derecho en la computadora.
    const largo = { t: 0, x: 0, y: 0, hecho: false };
    host.addEventListener("pointerdown", (e) => { if (e.pointerType === "mouse") return; const b = e.target.closest?.("[data-abrir]"); if (!b) return; largo.x = e.clientX; largo.y = e.clientY; largo.hecho = false;
      clearTimeout(largo.t); largo.t = setTimeout(() => { largo.hecho = true; const f = archivos().find((x) => x.id === Number(b.dataset.abrir)); if (f) { if (navigator.vibrate) try { navigator.vibrate(15); } catch (x) { /* */ } hoja(f); setTimeout(() => document.querySelector("#caHoja [data-h-mover]")?.click(), 0); } }, 480); });
    const soltar = () => clearTimeout(largo.t);
    host.addEventListener("pointerup", soltar); host.addEventListener("pointercancel", soltar);
    host.addEventListener("pointermove", (e) => { if (Math.abs(e.clientX - largo.x) + Math.abs(e.clientY - largo.y) > 12) clearTimeout(largo.t); });
    host.addEventListener("contextmenu", (e) => { const b = e.target.closest?.("[data-abrir]"); if (!b || !puede()) return; e.preventDefault(); if (largo.hecho) return; const f = archivos().find((x) => x.id === Number(b.dataset.abrir)); if (f) hoja(f); });

    // El asistente ordenó algo (cuenta-cliente → ordenar_archivos): se pone al día si la pestaña está a la vista.
    window.addEventListener("cw:cambio", (e) => { if (e.detail === "archivos" && host?.isConnected && !host.closest("section[hidden]")) recargar(); });
  }
  function elegirMarca(m) { S.marca = m; S.carpeta = S.carpeta === IA ? IA : null; S.sel.clear(); if (m !== SIN) guarda.set(claveMarca(), m); else guarda.set(claveMarca(), ""); render(); }

  return { pintar, estado: () => ({ marca: S.marca, carpeta: S.carpeta, sel: [...S.sel] }) };
})();

/* «Sus competidores» de Studio → Competencia. C3 (10-dic-2026), pedido de Matías del 9-dic (23:41): «Que en la pestaña de
   competidores puedan añadir competidores o gestionar la lista, como un menú a la derecha que se pueda ampliar o minimizar».
   · En la computadora: una columna a la derecha, fija con la página (sin desplazamiento propio). Se minimiza a una franja de avatares
     y se vuelve a ampliar; el estado se recuerda en este navegador. Con muchos competidores se pliega por marca.
   · En el celular (y en pantallas medianas): un botón arriba abre la misma lista en una hoja desde abajo.
   · Cada competidor: avatar, nombre y cuenta, anuncios activos y presión (estimación). Pausar o quitar, con confirmación y «Deshacer».
   · «Agregar competidor»: nombre, Instagram, marca y, si quiere, Facebook o web. La cuenta se comprueba con la vía oficial; si Mercado
     está lleno, se elige a quién reemplaza (nada se quita solo). Empresas: entra a la revisión del mes siguiente. Suscripción: solo lo
     orgánico, y puede subir capturas de anuncios.
   Usa los ayudantes de app.js (panel, t, esc, toast, ocupado, puede, EN) y Competencia (datos y recargar). Textos de usted si la
   cuenta lo pide. Colores del tema por marca de B1 (--marca-ac, --marca-actx, --marca-ac-o, --marca-fondo) con respaldo de CW. */
"use strict";
const Competidores = (() => {
  let G = null, C = null;
  const K_MIN = "cw-cxc-min";
  const UD = () => C?.trato === "usted";
  const tt = (tu, ud, en) => t(UD() ? ud : tu, en);
  const nf = (n) => (n == null ? "—" : Number(n).toLocaleString(EN() ? "en-US" : "es-EC"));
  const ico = (k) => Piezas.ico(k);
  const svg = (d) => `<svg class="pz-i" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
  const I = { pausa: svg("M7 5h3v14H7zM14 5h3v14h-3z"), seguir: svg("M8 5v14l11-7z"), plegar: svg("M15.4 7.4 14 6l-6 6 6 6 1.4-1.4L10.8 12z"), ampliar: svg("M8.6 16.6 10 18l6-6-6-6-1.4 1.4 4.6 4.6z"), puntos: svg("M6 10.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zm6 0a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zm6 0a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3z"), deshacer: svg("M12.5 8c-2.6 0-5 1-6.9 2.6L2 7v9h9l-3.6-3.6A8 8 0 0 1 20.1 16l2.3-.8A10.5 10.5 0 0 0 12.5 8z") };
  const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
  const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const mesDe = (s) => { const m = Number(String(s || "").slice(5, 7)); return m ? (EN() ? MONTHS[m - 1] : MESES[m - 1]) : ""; };
  const leerMin = () => { try { return localStorage.getItem(K_MIN) === "1"; } catch (e) { return false; } };
  const ponerMin = (v) => { try { localStorage.setItem(K_MIN, v ? "1" : "0"); } catch (e) { /* sin almacenamiento: queda como está en esta visita */ } };
  const marcaAct = () => (typeof Marcas !== "undefined" && Marcas.varias() ? Marcas.valor() : "");
  const marcas = () => (C?.marcas || []);
  const visibles = () => { const m = marcaAct(); return (G?.lista || []).filter((c) => !m || c.marca === m); };
  const inicial = (n) => esc(String(n || "·").trim().slice(0, 1).toUpperCase());
  const avatar = (c, cls = "") => `<span class="cxc-av ${cls} ${c.pausado ? "pausa" : ""}" aria-hidden="true">${/^https:\/\/|^http:\/\/base\.local\//.test(String(c.avatar || "")) ? `<img src="${esc(c.avatar)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer">` : `<i>${inicial(c.nombre)}</i>`}</span>`;

  // ---------- La lista ----------
  function estado(c) {
    if (c.pausado) return `<span class="cxc-tag">${t("Pausado", "Paused")}</span>`;
    if (c.entra_desde && !c.en_revision && G?.empresas) return `<span class="cxc-tag nuevo" title="${t("Entra a la revisión de anuncios de ese mes", "Joins that month's ad review")}">${t(`Desde ${mesDe(c.entra_desde)}`, `From ${mesDe(c.entra_desde)}`)}</span>`;
    if (c.ig === "por_comprobar" && c.usuario) return `<span class="cxc-tag" title="${t("Se comprueba en la próxima lectura de Instagram", "Checked in the next Instagram reading")}">${t("Por comprobar", "To check")}</span>`;
    if (c.ig === "error") return `<span class="cxc-tag mal" title="${esc(c.ig_error || "")}">${t("No se pudo leer", "Could not read")}</span>`;
    return "";
  }
  function fila(c) {
    const ads = c.anuncios != null ? `<span class="cxc-n" title="${t("Anuncios activos", "Active ads")}">${ico("megafono")}${c.anuncios_aprox ? "~" : ""}${nf(c.anuncios)}</span>` : "";
    const pr = c.indice && c.indice.valor > 0 ? `<span class="cxc-n pr ${esc(c.indice.nivel)}" title="${t(`Presión publicitaria ${c.indice.valor} · ${c.indice.nivel} (estimación)`, `Ad pressure ${c.indice.valor} · ${c.indice.nivel} (estimate)`)}">${c.indice.valor}</span>` : "";
    return `<li class="cxc-f ${c.pausado ? "pausa" : ""}" data-cxc-id="${c.id}">
      <button type="button" class="cxc-ir" data-cxc-ir="${c.id}" title="${t("Ver su detalle", "See its detail")}">${avatar(c)}<span class="cxc-q"><b>${esc(c.nombre)}</b><span>${c.usuario ? `@${esc(c.usuario)}` : t("sin Instagram", "no Instagram")}</span></span></button>
      <span class="cxc-d">${estado(c)}${ads}${pr}</span>
      ${puede() ? `<button type="button" class="cxc-mas" data-cxc-menu="${c.id}" aria-haspopup="menu" aria-expanded="false" aria-label="${t(`Opciones de ${esc(c.nombre)}`, `${esc(c.nombre)} options`)}">${I.puntos}</button>` : ""}</li>`;
  }
  function listaHtml() {
    const vs = visibles(), m = marcaAct();
    if (!vs.length) return `<p class="cxc-vacio">${m ? t(`Sin competidores de ${esc(m)} todavía.`, `No ${esc(m)} competitors yet.`) : t("Sin competidores todavía.", "No competitors yet.")}</p>`;
    if (m || marcas().length < 2) return `<ul class="cxc-l">${vs.map(fila).join("")}</ul>`;
    // «Todas» con varias marcas: plegado por marca (sin desplazamiento propio). Con pocos, todo abierto.
    const ms = [...new Set(vs.map((c) => c.marca || ""))], abiertos = vs.length <= 7;
    return ms.map((mk) => { const cs = vs.filter((c) => (c.marca || "") === mk);
      return `<details class="cxc-g" ${abiertos ? "open" : ""}><summary><b>${esc(mk || t("General", "General"))}</b><span class="cxc-pila">${cs.slice(0, 4).map((c) => avatar(c, "mini")).join("")}</span><span class="cxc-cnt">${cs.length}</span></summary><ul class="cxc-l">${cs.map(fila).join("")}</ul></details>`; }).join("");
  }
  const tope = () => (G ? `<span class="cxc-tope ${G.cuentas >= G.tope ? "lleno" : ""}" title="${t("Cuentas de Instagram que lee Mercado", "Instagram accounts Mercado reads")}">${ico("instagram")}${G.cuentas}/${G.tope}</span>` : "");
  const titulo = () => tt("Tus competidores", "Sus competidores", "Your competitors");
  function cuerpoPanel() {
    return `<div class="cxc-cab"><h2>${titulo()}</h2><span class="cxc-cnt">${visibles().length}</span>${tope()}</div>
      ${puede() ? `<button type="button" class="btn chico pri cxc-agregar" data-cxc-agregar>${ico("mas")} ${t("Agregar competidor", "Add competitor")}</button>` : ""}
      ${listaHtml()}`;
  }
  // La columna de la derecha (computadora). Minimizada: una franja de avatares con «+» y «ampliar».
  function aside() {
    const vs = visibles();
    return `<aside class="cxc-panel" aria-label="${titulo()}">
      <div class="cxc-ancho">${cuerpoPanel()}</div>
      <div class="cxc-franja">${puede() ? `<button type="button" class="cxc-fb pri" data-cxc-agregar title="${t("Agregar competidor", "Add competitor")}" aria-label="${t("Agregar competidor", "Add competitor")}">${ico("mas")}</button>` : ""}
        ${vs.slice(0, 12).map((c) => `<button type="button" class="cxc-fb" data-cxc-ir="${c.id}" title="${esc(c.nombre)}${c.pausado ? ` · ${t("pausado", "paused")}` : ""}">${avatar(c, "mini")}</button>`).join("")}${vs.length > 12 ? `<span class="cxc-cnt">+${vs.length - 12}</span>` : ""}</div>
      <button type="button" class="cxc-pliegue" data-cxc-plegar aria-expanded="${leerMin() ? "false" : "true"}" aria-label="${leerMin() ? t("Ampliar la lista", "Expand the list") : t("Minimizar la lista", "Minimize the list")}" title="${leerMin() ? t("Ampliar", "Expand") : t("Minimizar", "Minimize")}">${leerMin() ? I.plegar : I.ampliar}</button></aside>`;
  }
  // Envuelve la pestaña: el contenido a la izquierda y la columna a la derecha.
  function envolver(datos, cuerpo) {
    C = datos; G = datos?.gestion || null;
    if (!G) return cuerpo;
    return `<div class="cxc-lay ${leerMin() ? "min" : ""}"><div class="cxc-main">${cuerpo}</div>${aside()}</div>`;
  }
  // El botón de arriba (celular y pantallas medianas): abre la hoja.
  const botonMovil = () => (G ? `<button type="button" class="btn chico cxc-abrir" data-cxc-hoja>${ico("gente")} ${titulo()} <b>${visibles().length}</b></button>` : "");

  // ---------- Hoja desde abajo (celular) ----------
  function abrirHoja() {
    let d = $("#cxcHoja");
    if (!d) { d = document.createElement("dialog"); d.id = "cxcHoja"; d.className = "cxc-hoja"; document.body.appendChild(d);
      d.addEventListener("click", (e) => { if (e.target === d || e.target.closest("[data-cxc-cerrar]")) d.close(); }); }
    d.setAttribute("aria-label", titulo());
    d.innerHTML = `<div class="cxc-hoja-m" aria-hidden="true"></div><button type="button" class="cxc-x" data-cxc-cerrar aria-label="${t("Cerrar", "Close")}">✕</button>${cuerpoPanel()}`;
    enlazarEn(d);
    if (!d.open) d.showModal();
  }
  const refrescarHoja = () => { const d = $("#cxcHoja"); if (d?.open) { d.innerHTML = `<div class="cxc-hoja-m" aria-hidden="true"></div><button type="button" class="cxc-x" data-cxc-cerrar aria-label="${t("Cerrar", "Close")}">✕</button>${cuerpoPanel()}`; enlazarEn(d); } };

  // ---------- Menú de un competidor ----------
  function cerrarMenus() { $$(".cxc-menu").forEach((m) => m.remove()); $$("[data-cxc-menu][aria-expanded=true]").forEach((b) => b.setAttribute("aria-expanded", "false")); }
  function abrirMenu(b) {
    const id = Number(b.dataset.cxcMenu), c = (G?.lista || []).find((x) => x.id === id); if (!c) return;
    const ya = b.getAttribute("aria-expanded") === "true"; cerrarMenus(); if (ya) return;
    const m = document.createElement("div"); m.className = "cxc-menu"; m.setAttribute("role", "menu");
    m.innerHTML = `${c.pausado ? `<button type="button" role="menuitem" data-cxc-hacer="reanudar">${I.seguir} ${t("Reanudar", "Resume")}</button>` : `<button type="button" role="menuitem" data-cxc-hacer="pausar">${I.pausa} ${t("Pausar", "Pause")}</button>`}
      ${!G.empresas ? `<button type="button" role="menuitem" data-cxc-hacer="captura">${ico("subir")} ${t("Subir captura de un anuncio", "Upload an ad screenshot")}</button>` : ""}
      ${c.usuario ? `<a role="menuitem" href="https://www.instagram.com/${encodeURIComponent(c.usuario)}/" target="_blank" rel="noopener noreferrer">${ico("instagram")} ${t("Ver en Instagram", "View on Instagram")}</a>` : ""}
      <button type="button" role="menuitem" class="mal" data-cxc-hacer="quitar">${ico("basura")} ${t("Quitar", "Remove")}</button>`;
    b.setAttribute("aria-expanded", "true"); b.parentNode.appendChild(m);
    m.querySelectorAll("[data-cxc-hacer]").forEach((x) => (x.onclick = () => { cerrarMenus(); const h = x.dataset.cxcHacer; if (h === "captura") captura(c); else hacer(c, h, b); }));
    m.querySelector("button")?.focus();
  }
  document.addEventListener("click", (e) => { if (!e.target.closest(".cxc-menu, [data-cxc-menu]")) cerrarMenus(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") cerrarMenus(); });

  // Un aviso abajo, con «Deshacer» si se puede (8 segundos). Con la hoja abierta va dentro de ella: lo de afuera no se puede tocar.
  function avisar(texto, deshacer = null) {
    $$(".toast").forEach((x) => x.remove());
    const d = document.createElement("div"); d.className = "toast cxc-toast"; d.setAttribute("role", "status");
    d.innerHTML = `<span>${esc(texto)}</span>${deshacer ? `<button type="button" class="cxc-dh">${I.deshacer} ${t("Deshacer", "Undo")}</button>` : ""}`;
    (document.querySelector("dialog.cxc-hoja[open]") || document.body).appendChild(d); const fin = setTimeout(() => d.remove(), deshacer ? 8000 : 4200);
    if (deshacer) d.querySelector("button").onclick = async () => { clearTimeout(fin); d.remove(); await deshacer(); };
  }
  async function recargar() { if (typeof Competencia !== "undefined" && Competencia.recargar) await Competencia.recargar(); refrescarHoja(); }
  async function hacer(c, h, b) {
    if (h === "quitar") {
      const v = await window.preguntar({ titulo: t(`¿Quitar a ${c.nombre}?`, `Remove ${c.nombre}?`),
        cuerpo: `<p>${tt("Deja de entrar a la revisión y al reporte. Los meses cerrados no cambian.", "Deja de entrar a la revisión y al reporte. Los meses cerrados no cambian.", "It leaves the review and the report. Closed months do not change.")}</p>`,
        botones: [{ texto: t("Cancelar", "Cancel"), valor: "cancelar" }, { texto: t("Quitar", "Remove"), valor: "si", pri: true }] });
      if (v !== "si") return;
    }
    const fin = b ? ocupado(b, "") : () => {};
    try { await panel({ accion: "competencia_competidor", id: c.id, hacer: h }); }
    catch (x) { fin(); avisar(CWError.texto(x)); return; }
    fin(); await recargar();
    const txt = { pausar: t(`${c.nombre}: en pausa.`, `${c.nombre}: paused.`), reanudar: t(`${c.nombre}: de vuelta.`, `${c.nombre}: back.`), quitar: t(`${c.nombre}: quitado.`, `${c.nombre}: removed.`) }[h];
    const contra = { pausar: "reanudar", reanudar: "pausar", quitar: "deshacer" }[h];
    avisar(txt, async () => { try { await panel({ accion: "competencia_competidor", id: c.id, hacer: contra }); await recargar(); avisar(t("Listo: se deshizo.", "Done: undone.")); } catch (x) { avisar(CWError.texto(x)); } });
  }

  // ---------- Agregar ----------
  function dialogo(id) {
    let d = $("#" + id);
    if (!d) { d = document.createElement("dialog"); d.id = id; d.className = "cxc-dlg"; document.body.appendChild(d);
      d.addEventListener("click", (e) => { if (e.target === d || e.target.closest("[data-cxc-cerrar]")) d.close(); }); }
    return d;
  }
  function agregar(previo = {}) {
    const d = dialogo("cxcAgregar"), ms = marcas(), m0 = previo.marca || marcaAct() || (ms.length === 1 ? ms[0] : "");
    d.setAttribute("aria-label", t("Agregar competidor", "Add competitor"));
    d.innerHTML = `<form class="cxc-form" novalidate><div class="cxc-dlg-c"><h3>${t("Agregar competidor", "Add competitor")}</h3><button type="button" class="cxc-x" data-cxc-cerrar aria-label="${t("Cerrar", "Close")}">✕</button></div>
      <label><span>${t("Nombre", "Name")}</span><input class="campo" name="nombre" maxlength="80" autocomplete="off" required value="${esc(previo.nombre || "")}" placeholder="${t("Ej.: Audi", "E.g. Audi")}"></label>
      <label><span>Instagram</span><span class="cxc-arroba"><i>@</i><input class="campo" name="instagram" maxlength="60" autocomplete="off" autocapitalize="off" spellcheck="false" required value="${esc(previo.instagram || "")}" placeholder="audi_ecuador"></span></label>
      ${ms.length > 1 ? `<label><span>${t("Compite con", "Competes with")}</span><select class="campo" name="marca" required><option value="">${t("Marca ▾", "Brand ▾")}</option>${ms.map((x) => `<option ${x === m0 ? "selected" : ""}>${esc(x)}</option>`).join("")}</select></label>` : ""}
      <details class="cxc-opc" ${previo.facebook || previo.web ? "open" : ""}><summary>${t("Facebook o web (opcional)", "Facebook or website (optional)")}</summary>
        <label><span>Facebook</span><input class="campo" name="facebook" maxlength="200" inputmode="url" autocomplete="off" value="${esc(previo.facebook || "")}" placeholder="facebook.com/…"></label>
        <label><span>Web</span><input class="campo" name="web" maxlength="200" inputmode="url" autocomplete="off" value="${esc(previo.web || "")}" placeholder="marca.com"></label></details>
      <p class="cxc-nota">${G?.empresas ? tt(`Comprobamos la cuenta en Instagram. Entra a la revisión de anuncios de ${mesDe(G.proximo_mes)}.`, `Comprobamos la cuenta en Instagram. Entra a la revisión de anuncios de ${mesDe(G.proximo_mes)}.`, `We check the account on Instagram. It joins the ${mesDe(G.proximo_mes)} ad review.`) : t("Comprobamos la cuenta en Instagram. Sus publicaciones se leen en la próxima lectura.", "We check the account on Instagram. Its posts are read in the next reading.")}</p>
      <p class="cxc-err" role="alert" hidden></p>
      <div class="cxc-dlg-b"><button type="button" class="btn chico fantasma" data-cxc-cerrar>${t("Cancelar", "Cancel")}</button><button type="submit" class="btn chico pri">${t("Agregar", "Add")}</button></div></form>`;
    const f = d.querySelector("form"), err = d.querySelector(".cxc-err");
    f.onsubmit = async (e) => {
      e.preventDefault(); err.hidden = true;
      const x = Object.fromEntries(new FormData(f).entries());
      if (!String(x.nombre || "").trim() || !String(x.instagram || "").trim() || (ms.length > 1 && !x.marca)) { err.textContent = tt("Completa el nombre, la cuenta y la marca.", "Complete el nombre, la cuenta y la marca.", "Fill in the name, account and brand."); err.hidden = false; return; }
      await enviar(d, x, f.querySelector("[type=submit]"), err);
    };
    if (!d.open) d.showModal();
    f.querySelector(previo.nombre ? "[name=instagram]" : "[name=nombre]")?.focus();
  }
  async function enviar(d, x, b, err, cambiar = null) {
    const fin = ocupado(b, t("Comprobando…", "Checking…"));
    let r;
    try { r = await panel({ accion: "competencia_agregar", nombre: x.nombre, instagram: x.instagram, marca: x.marca || undefined, facebook: x.facebook || undefined, web: x.web || undefined, ...(cambiar ? { cambiar_por: cambiar } : {}) }); }
    catch (e2) {
      fin(); const j = e2?.datos || {};
      if (e2?.status === 409 && j.lleno) return lleno(d, x, j);
      if (err) { err.textContent = j.error || CWError.texto(e2); err.hidden = false; } else avisar(j.error || CWError.texto(e2));
      return;
    }
    fin(); d.close(); await recargar();
    avisar(r.empresas ? t(`${x.nombre} agregado. Entra a la revisión de ${mesDe(r.entra_desde)}.`, `${x.nombre} added. Joins the ${mesDe(r.entra_desde)} review.`)
      : r.ig_estado === "comprobada" ? t(`${x.nombre} agregado.`, `${x.nombre} added.`) : t(`${x.nombre} agregado. La cuenta se comprueba en la próxima lectura.`, `${x.nombre} added. The account is checked in the next reading.`));
  }
  // Mercado lleno: se elige a quién reemplaza. Nada se quita sin que lo elijan.
  function lleno(d, x, j) {
    const cs = j.cambiables || [];
    d.innerHTML = `<form class="cxc-form"><div class="cxc-dlg-c"><h3>${t("Mercado está lleno", "Mercado is full")}</h3><button type="button" class="cxc-x" data-cxc-cerrar aria-label="${t("Cerrar", "Close")}">✕</button></div>
      <p class="cxc-lleno">${ico("instagram")} <b>${j.cuentas}/${j.tope}</b> ${tt(`¿A quién reemplaza ${esc(x.nombre)}?`, `¿A quién reemplaza ${esc(x.nombre)}?`, `Who does ${esc(x.nombre)} replace?`)}</p>
      ${cs.length ? `<fieldset class="cxc-cambio"><legend class="sr">${t("Elegir a quién reemplaza", "Choose who to replace")}</legend>${cs.map((c) => { const g = (G?.lista || []).find((y) => y.id === c.id) || c; return `<label>${`<input type="radio" name="cambiar" value="${c.id}">`}${avatar(g, "mini")}<b>${esc(c.nombre)}</b><span>${esc(c.marca || "")}</span></label>`; }).join("")}</fieldset>`
        : `<p class="cxc-nota">${tt("Ningún competidor libera un lugar. Quita una cuenta en Mercado primero.", "Ningún competidor libera un lugar. Quite una cuenta en Mercado primero.", "No competitor frees a slot. Remove an account in Mercado first.")}</p>`}
      <p class="cxc-err" role="alert" hidden></p>
      <div class="cxc-dlg-b"><button type="button" class="btn chico fantasma" data-cxc-cerrar>${t("Cancelar", "Cancel")}</button>${cs.length ? `<button type="submit" class="btn chico pri" disabled>${t("Cambiar y agregar", "Replace and add")}</button>` : ""}</div></form>`;
    const f = d.querySelector("form"), ok = f.querySelector("[type=submit]"), err = d.querySelector(".cxc-err");
    f.querySelectorAll("input[name=cambiar]").forEach((i) => (i.onchange = () => { if (ok) ok.disabled = false; }));
    f.onsubmit = async (e) => { e.preventDefault(); const v = f.querySelector("input[name=cambiar]:checked")?.value; if (!v) return; await enviar(d, x, ok, err, Number(v)); };
  }

  // ---------- Suscripción: subir la captura de un anuncio ----------
  function captura(c) {
    const d = dialogo("cxcCaptura");
    d.setAttribute("aria-label", t("Subir captura de un anuncio", "Upload an ad screenshot"));
    d.innerHTML = `<form class="cxc-form" novalidate><div class="cxc-dlg-c"><h3>${t(`Un anuncio de ${esc(c.nombre)}`, `An ad by ${esc(c.nombre)}`)}</h3><button type="button" class="cxc-x" data-cxc-cerrar aria-label="${t("Cerrar", "Close")}">✕</button></div>
      <label><span>${t("Captura (JPG, PNG o WebP)", "Screenshot (JPG, PNG or WebP)")}</span><input class="campo" type="file" name="img" accept="image/jpeg,image/png,image/webp" required></label>
      <label><span>${t("Enlace del anuncio en la Biblioteca de Meta", "Ad link in the Meta Ad Library")}</span><input class="campo" name="enlace" inputmode="url" placeholder="https://www.facebook.com/ads/library/?id=…" required></label>
      <div class="cxc-leido" hidden></div><p class="cxc-err" role="alert" hidden></p>
      <div class="cxc-dlg-b"><button type="button" class="btn chico fantasma" data-cxc-cerrar>${t("Cancelar", "Cancel")}</button><button type="submit" class="btn chico pri">${t("Leer la captura", "Read the screenshot")}</button></div></form>`;
    const f = d.querySelector("form"), err = d.querySelector(".cxc-err"), out = d.querySelector(".cxc-leido"), b = f.querySelector("[type=submit]");
    let L = null;
    f.onsubmit = async (e) => {
      e.preventDefault(); err.hidden = true;
      const enlace = f.enlace.value.trim();
      if (!/^https:\/\/www\.facebook\.com\/ads\/library\/\?/.test(enlace)) { err.textContent = tt("Pega el enlace del anuncio en la Biblioteca de Meta.", "Pegue el enlace del anuncio en la Biblioteca de Meta.", "Paste the ad link from the Meta Ad Library."); err.hidden = false; return; }
      if (L) {   // guardar lo leído (revisado por la persona)
        const fin = ocupado(b, "");
        try { await panel({ accion: "competencia_captura_guardar", competidor_id: c.id, fuente: "meta", enlace, activo_desde: f.desde.value, formato: L.formato, versiones: L.versiones, lugares: L.lugares, lectura: { ...L, titular: f.titular.value, mensaje: f.mensaje.value } }); }
        catch (x) { fin(); err.textContent = x?.datos?.error || CWError.texto(x); err.hidden = false; return; }
        fin(); d.close(); await recargar(); avisar(t("Anuncio guardado.", "Ad saved.")); return;
      }
      const file = f.img.files?.[0];
      if (!file || file.size > 3e6 || !/^image\/(jpeg|png|webp)$/.test(file.type)) { err.textContent = t("Una imagen JPG, PNG o WebP de hasta 3 MB.", "A JPG, PNG or WebP image up to 3 MB."); err.hidden = false; return; }
      const b64 = await new Promise((ok) => { const r = new FileReader(); r.onload = () => ok(String(r.result)); r.readAsDataURL(file); });
      const fin = ocupado(b, t("Leyendo…", "Reading…"));
      try { L = (await panel({ accion: "competencia_captura_leer", competidor_id: c.id, captura: b64 })).lectura; }
      catch (x) { fin(); err.textContent = x?.datos?.error || CWError.texto(x); err.hidden = false; return; }
      fin();
      out.innerHTML = `<label><span>${t("Titular", "Headline")}</span><input class="campo" name="titular" maxlength="120" value="${esc(L.titular || "")}"></label>
        <label><span>${t("Mensaje", "Message")}</span><textarea class="campo" name="mensaje" rows="2" maxlength="240">${esc(L.mensaje || "")}</textarea></label>
        <label><span>${t("Activo desde", "Running since")}</span><input class="campo" type="date" name="desde" value="${esc(L.activo_desde || "")}" required></label>
        ${L.coincide === false ? `<p class="cxc-err">${t(`El anunciante parece otro: ${esc(L.anunciante)}.`, `The advertiser looks different: ${esc(L.anunciante)}.`)}</p>` : ""}`;
      out.hidden = false; b.textContent = t("Guardar", "Save");
    };
    if (!d.open) d.showModal();
  }

  // ---------- Enlazar ----------
  function enlazarEn(raiz) {
    raiz.querySelectorAll("[data-cxc-agregar]").forEach((b) => (b.onclick = () => agregar()));
    raiz.querySelectorAll("[data-cxc-menu]").forEach((b) => (b.onclick = (e) => { e.stopPropagation(); abrirMenu(b); }));
    raiz.querySelectorAll("[data-cxc-ir]").forEach((b) => (b.onclick = () => { $("#cxcHoja")?.open && $("#cxcHoja").close(); if (typeof Competencia !== "undefined" && Competencia.irA) Competencia.irA(Number(b.dataset.cxcIr)); }));
  }
  function enlazar() {
    const lay = $(".cxc-lay"); if (!lay) return;
    enlazarEn(lay);
    $$("[data-cxc-hoja]").forEach((b) => (b.onclick = abrirHoja));
    $$("[data-cxc-plegar]").forEach((b) => (b.onclick = () => { const v = !lay.classList.contains("min"); lay.classList.toggle("min", v); ponerMin(v);
      b.setAttribute("aria-expanded", v ? "false" : "true"); b.setAttribute("aria-label", v ? t("Ampliar la lista", "Expand the list") : t("Minimizar la lista", "Minimize the list")); b.title = v ? t("Ampliar", "Expand") : t("Minimizar", "Minimize"); b.innerHTML = v ? I.plegar : I.ampliar; }));
    $$(".cxc-av img").forEach((im) => { im.onerror = () => { const p = im.parentNode; im.remove(); p.insertAdjacentHTML("afterbegin", `<i>·</i>`); }; });
  }
  // Para el detalle por competidor (competencia.js): el menú «⋯» del mismo competidor.
  const menuDe = (id) => (puede() && (G?.lista || []).some((c) => c.id === id) ? `<span class="cxc-solo"><button type="button" class="cxc-mas" data-cxc-menu="${id}" aria-haspopup="menu" aria-expanded="false" aria-label="${t("Opciones", "Options")}">${I.puntos}</button></span>` : "");
  const enLista = (id) => (G?.lista || []).find((c) => c.id === id) || null;
  return { envolver, botonMovil, enlazar, enlazarEn, menuDe, enLista, avatar, agregar };
})();

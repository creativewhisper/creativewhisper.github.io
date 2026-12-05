/* «Ads» de Studio (Fase 7 · 4-dic-2026, puntos 19 a 21). Por marca: el presupuesto del mes (lo pone la persona dueña), lo
   aprobado, lo que queda, los activos y los resultados. Los ads por aprobar salen de lo que dice la gente y del Mercado, con su
   porqué, su público, el texto revisado y un monto dentro del tope. Aprobar NO lanza nada: deja el ad «listo para lanzar».
   Lanzar está apagado y dice qué falta. Lo gastado y los resultados dicen «Sin conectar» hasta que Meta apruebe: no se inventan.
   El tope lo cuida el servidor (y la base); aquí solo se avisa antes. Usa los ayudantes de app.js (panel, marco, t, esc, toast). */
"use strict";
const Ads = (() => {
  let A = null, abierto = null, resaltar = null;
  const usd = (n) => (n == null ? "—" : "US$ " + Number(n).toLocaleString(EN() ? "en-US" : "es-EC", { minimumFractionDigits: Number(n) % 1 ? 2 : 0, maximumFractionDigits: 2 }));
  const ORIGEN = () => ({ sentimiento: [t("Tu gente", "Your people"), "gente"], mercado: [t("Mercado", "Market"), "mercado"], crear: [t("Tu pedido", "Your request"), "tuyo"] });
  const marcaAct = () => (typeof Marcas !== "undefined" && Marcas.varias() ? Marcas.valor() : null);   // null = no hay filtro
  const deMarca = (lista, k = (x) => x.marca) => { const m = marcaAct(); return m ? lista.filter((x) => (k(x) || "") === m) : lista; };
  const nombreMarca = (m) => (m ? m : (typeof Marcas !== "undefined" && Marcas.varias() ? t("Toda la empresa", "Whole company") : t("Tu cuenta", "Your account")));

  async function cargar() { try { A = await panel({ accion: "ads_ver" }); } catch (x) { A = { error: CWError.texto(x) }; } }
  // Lo que «Crear un post» necesita saber: cuánto queda del mes en una marca.
  async function restante(marca) { if (!A) await cargar(); const fs = A?.por_marca || [], f = fs.find((x) => x.marca === (marca || "")) || (fs.length === 1 ? fs[0] : null); return A?.listo_db ? { tope: f?.tope ?? null, restante: f?.restante ?? null } : { tope: null, restante: null, todavia: true }; }

  function vista() {
    const cab = `<div class="cab"><div><span class="mono">${t("Tu presupuesto, tus reglas", "Your budget, your rules")}</span><h1>Ads</h1></div></div>
      <p class="pill ok ad-seg">${Piezas.ico("check")} ${t("Ningún ad se lanza ni gasta sin tu aprobación. El tope del mes no se puede pasar.", "No ad launches or spends without your approval. The monthly cap can't be exceeded.")}</p>`;
    if (!A || A.error) return marco("ads", cab + `<div class="aviso mal" role="alert">${esc(A?.error || t("No se pudo cargar.", "It could not be loaded."))}</div>`);
    if (!A.listo_db) return marco("ads", cab + `<div class="vacio"><b>${t("Ads todavía no está listo en tu cuenta", "Ads isn't ready on your account yet")}</b><br>${t("Creative Whisper lo está terminando. Mientras tanto no se propone ni se gasta nada.", "Creative Whisper is finishing it. Meanwhile nothing is proposed or spent.")}</div>`);
    const filas = deMarca(A.por_marca || []), ads = deMarca(A.ads || []);
    const por = ads.filter((a) => a.estado === "por_aprobar"), listos = ads.filter((a) => a.estado === "listo"), activos = ads.filter((a) => a.estado === "lanzado");
    return marco("ads", cab + vPresupuestos(filas) + `
      <div class="ad-sec"><div class="ad-sec-t"><h2>${t("Por aprobar", "To approve")}${por.length ? ` <span class="cnt">${por.length}</span>` : ""}</h2>${A.puedo?.editar ? `<button class="btn chico" type="button" id="adsProponer">${Piezas.ico("chispa")} ${t("Proponer ads", "Suggest ads")}</button>` : ""}</div>
        <p class="ayuda">${t("Salen de piezas que ya aprobaste y que nacieron de lo que dice tu gente o del Mercado. Aprobar no gasta nada: el ad queda listo para lanzar.", "They come from pieces you already approved, born from what your people say or from the Market. Approving spends nothing: the ad becomes ready to launch.")}</p>
        ${por.length ? `<div class="ad-lista">${por.map(vAd).join("")}</div>` : `<div class="vacio">${t("No hay ads por aprobar. Toca «Proponer ads» para que armemos algunos con lo que ya funcionó.", "No ads to approve. Tap “Suggest ads” and we'll build a few from what already worked.")}</div>`}</div>
      <div class="ad-sec"><h2>${t("Listos para lanzar", "Ready to launch")}</h2>${vLanzar()}
        ${listos.length ? `<div class="ad-lista">${listos.map(vAd).join("")}</div>` : `<div class="vacio">${t("Cuando apruebes un ad, queda aquí. No sale hasta que lo lances tú.", "When you approve an ad, it waits here. It doesn't go out until you launch it.")}</div>`}</div>
      <div class="ad-sec"><h2>${t("Activos", "Active")}</h2>${activos.length ? `<div class="ad-lista">${activos.map(vAd).join("")}</div>` : `<div class="vacio">${t("Ningún ad activo. Cuando lances uno, aquí verás cuánto gastó y qué logró.", "No active ads. Once you launch one, you'll see here what it spent and achieved.")}</div>`}</div>`);
  }

  function vPresupuestos(filas) {
    const yo = !!A.puedo?.presupuesto;
    return `<div class="tarjeta ad-pres" id="adsPres"><h2>${t("Presupuesto del mes", "This month's budget")}</h2>
      <p class="ayuda">${yo ? t("Pon cuánto puedes invertir al mes. Ningún ad puede pasar ese tope.", "Set how much you can invest per month. No ad can go over that cap.") : t("Lo pone la persona dueña de la cuenta.", "The account owner sets it.")}</p>
      <div class="ad-marcas">${filas.map((f) => {
        const pct = f.uso_pct ?? 0, alto = pct >= 80;
        return `<div class="ad-m" data-ads-marca="${esc(f.marca)}"><div class="ad-m-c"><b>${esc(nombreMarca(f.marca))}</b>${f.tope ? `<span class="mono">${usd(f.tope)} ${t("al mes", "a month")}</span>` : `<span class="pill pend">${t("Sin presupuesto", "No budget")}</span>`}</div>
          ${yo ? `<form class="ad-tope" data-ads-tope="${esc(f.marca)}"><label><span class="ayuda">${t("Presupuesto del mes (US$)", "Monthly budget (US$)")}</span><input class="campo" type="number" inputmode="decimal" min="0" max="100000" step="1" value="${f.tope ?? ""}" placeholder="${t("Ej.: 150", "E.g.: 150")}" aria-label="${esc(t(`Presupuesto del mes de ${nombreMarca(f.marca)}`, `Monthly budget for ${nombreMarca(f.marca)}`))}"></label><button class="btn chico" type="submit">${t("Guardar", "Save")}</button></form>` : ""}
          ${f.tope ? `<div class="ad-barra ${alto ? "alto" : ""}" role="progressbar" aria-label="${t("Aprobado del presupuesto", "Approved of the budget")}" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"><i style="width:${pct}%"></i></div>
          <p class="ad-num">${t("Aprobado", "Approved")} <b>${usd(f.comprometido)}</b> · ${t("Queda", "Left")} <b>${usd(f.restante)}</b>${alto ? ` · <span class="ad-alto">${t(`vas en el ${pct} %`, `you're at ${pct}%`)}</span>` : ""}</p>` : ""}
          <dl class="ad-kpi"><div><dt>${t("Gastado", "Spent")}</dt><dd>${f.gastado_usd == null ? `<span class="sin">${t("Sin conectar", "Not connected")}</span>` : usd(f.gastado_usd)}</dd></div>
            <div><dt>${t("Activos", "Active")}</dt><dd>${f.activos}</dd></div><div><dt>${t("Por aprobar", "To approve")}</dt><dd>${f.por_aprobar}</dd></div>
            <div><dt>${t("Resultados", "Results")}</dt><dd>${f.resultados ? esc(f.resultados) : `<span class="sin">${t("Sin conectar", "Not connected")}</span>`}</dd></div></dl></div>`; }).join("") || `<div class="vacio">${t("No hay marcas que mostrar.", "No brands to show.")}</div>`}</div>
      <p class="ayuda ad-con">${Piezas.ico("enchufe")} ${esc(A.conexion?.motivo || "")} ${t("Lo gastado y los resultados aparecen cuando se conecte. No inventamos números.", "Spend and results show up once connected. We don't make up numbers.")}</p></div>`;
  }

  function vLanzar() {
    const f = A.lanzar?.falta || [];
    return f.length ? `<div class="aviso info ad-falta"><b>${t("Lanzar está apagado. Falta:", "Launching is off. Still needed:")}</b><ul>${f.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div>` : "";
  }

  const marcarConf = (tx) => esc(tx || "").replace(/\[confirmar[^\]]*\]/gi, (m) => `<mark class="conf">${m}</mark>`);
  function vAd(a) {
    const [on, ok] = ORIGEN()[a.origen] || ["", "marca"], ed = abierto === a.id, puedeEd = A.puedo?.editar && ["por_aprobar", "listo"].includes(a.estado);
    const p = a.publico || {};
    const botones = a.estado === "por_aprobar" ? `${A.puedo?.aprobar ? `<button class="btn chico pri" type="button" data-ad-aprobar="${a.id}">${Piezas.ico("check")} ${t("Aprobar", "Approve")}</button>` : `<span class="ayuda">${t("Lo aprueba la persona dueña de la cuenta.", "The account owner approves it.")}</span>`}`
      : a.estado === "listo" ? `<button class="btn chico pri" type="button" data-ad-lanzar="${a.id}" ${(A.lanzar?.falta || []).length ? `disabled aria-disabled="true" title="${esc(t("Lanzar está apagado: mira qué falta arriba.", "Launching is off: see what's missing above."))}"` : ""}>${Piezas.ico("megafono")} ${t("Lanzar", "Launch")}</button>` : "";
    return `<article class="tarjeta ad ${resaltar === a.id ? "dw-aqui" : ""}" id="ad-${a.id}" data-ad="${a.id}">
      ${a.imagen ? `<img class="ad-img" src="${esc(a.imagen)}" alt="" loading="lazy">` : `<div class="ad-img sin" aria-hidden="true">${Piezas.ico("megafono")}</div>`}
      <div class="ad-c"><div class="ad-tags"><span class="pz-or pz-or-${ok}">${Piezas.ico(ok)}${esc(on)}</span>${typeof Marcas !== "undefined" ? Marcas.etiqueta(a.marca) : ""}${a.estado === "listo" ? `<span class="pill ok">${t("Listo para lanzar", "Ready to launch")}</span>` : ""}</div>
        <h3>${esc(a.titulo)}</h3>
        ${a.por_que ? `<p class="ad-pq"><b>${t("Por qué", "Why")}:</b> ${esc(a.por_que)}</p>` : ""}
        <p><b>${t("Público sugerido", "Suggested audience")}:</b> ${esc(p.texto || "")}${p.edad ? ` <span class="ayuda">(${esc(p.edad)})</span>` : ""}</p>
        ${ed ? vEditar(a) : `<div class="ad-tx">${marcarConf(a.texto)}</div>
        ${(a.confirmar || []).length ? `<p class="aviso info">${t("Antes de aprobar, confirma lo marcado en amarillo.", "Before approving, confirm what's highlighted in yellow.")}</p>` : ""}
        <p class="ad-mon">${Piezas.ico("reloj")} <b>${usd(a.presupuesto_usd)}</b> ${t(`en ${a.dias} días`, `over ${a.dias} days`)}</p>
        <div class="ad-b">${botones}${puedeEd ? `<button class="btn chico" type="button" data-ad-editar="${a.id}">${t("Editar", "Edit")}</button><button class="btn chico fantasma" type="button" data-ad-descartar="${a.id}">${t("Descartar", "Discard")}</button>` : ""}</div>`}
      </div></article>`;
  }
  function vEditar(a) {
    const f = (A.por_marca || []).find((x) => x.marca === (a.marca || "")) || {}, max = f.tope != null ? (f.restante ?? 0) + (a.estado === "listo" ? Number(a.presupuesto_usd) : 0) : null;
    return `<form class="ad-ed" data-ad-form="${a.id}">
      <label>${t("Texto del ad", "Ad copy")}<textarea class="campo" name="texto" rows="5" maxlength="2200">${esc(a.texto)}</textarea></label>
      <label>${t("Público", "Audience")}<input class="campo" name="publico" maxlength="300" value="${esc(a.publico?.texto || "")}"></label>
      <div class="ad-ed-f"><label>${t("Presupuesto (US$)", "Budget (US$)")}<input class="campo" name="monto" type="number" inputmode="decimal" min="1" step="1" value="${Number(a.presupuesto_usd)}"></label>
        <label>${t("Días", "Days")}<select class="campo" name="dias">${[3, 5, 7, 14, 30].map((d) => `<option value="${d}" ${d === a.dias ? "selected" : ""}>${d}</option>`).join("")}</select></label></div>
      ${max != null ? `<p class="ayuda">${t(`Hasta ${usd(max)} (lo que queda del mes).`, `Up to ${usd(max)} (what's left this month).`)}</p>` : ""}
      ${a.estado === "listo" ? `<p class="ayuda">${t("Si lo cambias, vuelve a «Por aprobar».", "If you change it, it goes back to “To approve”.")}</p>` : ""}
      <div class="ad-b"><button class="btn chico pri" type="submit">${t("Guardar", "Save")}</button><button class="btn chico fantasma" type="button" data-ad-cerrar>${t("Cancelar", "Cancel")}</button></div></form>`;
  }

  const repintar = () => { if ((location.hash || "").startsWith("#/ads")) pintar(); };
  async function hacer(b, cuerpo, ok) { const fin = ocupado(b, ""); try { const r = await panel(cuerpo); await cargar(); abierto = null; if (ok) toast(typeof ok === "function" ? ok(r) : ok); repintar(); return r; } catch (x) { fin(); toast(CWError.texto(x)); return null; } }
  function enlazar() {
    if (resaltar) { const el = $("#ad-" + resaltar); if (el) el.scrollIntoView({ block: "center", behavior: "smooth" }); resaltar = null; }
    $$("[data-ads-tope]").forEach((f) => (f.onsubmit = (e) => { e.preventDefault(); const v = f.querySelector("input").value; hacer(f.querySelector("button"), { accion: "ads_presupuesto", marca: f.dataset.adsTope, mensual_usd: v }, t("Listo: presupuesto guardado.", "Done: budget saved.")); }));
    const pr = $("#adsProponer"); if (pr) pr.onclick = () => hacer(pr, { accion: "ads_proponer", ...(marcaAct() != null ? { marca: marcaAct() } : {}) }, (r) =>
      r.creados ? t(`Listo: ${r.creados} ${r.creados === 1 ? "ad por aprobar" : "ads por aprobar"}.`, `Done: ${r.creados} ${r.creados === 1 ? "ad" : "ads"} to approve.`)
        : r.motivo === "sin_tope" ? t("Primero pon el presupuesto del mes.", "Set the monthly budget first.")
        : r.motivo === "sin_resto" ? t("Ya no queda presupuesto este mes.", "There's no budget left this month.")
        : t("Todavía no hay piezas aprobadas que convenga pautar. Aprueba algunas y vuelve a intentar.", "No approved pieces worth promoting yet. Approve some and try again."));
    $$("[data-ad-aprobar]").forEach((b) => (b.onclick = () => hacer(b, { accion: "ad_aprobar", id: Number(b.dataset.adAprobar) }, t("Aprobado: listo para lanzar. No se gastó nada.", "Approved: ready to launch. Nothing was spent."))));
    $$("[data-ad-descartar]").forEach((b) => (b.onclick = () => hacer(b, { accion: "ad_descartar", id: Number(b.dataset.adDescartar) }, t("Descartado.", "Discarded."))));
    $$("[data-ad-editar]").forEach((b) => (b.onclick = () => { abierto = Number(b.dataset.adEditar); repintar(); }));
    $$("[data-ad-cerrar]").forEach((b) => (b.onclick = () => { abierto = null; repintar(); }));
    $$("[data-ad-form]").forEach((f) => (f.onsubmit = (e) => { e.preventDefault(); const id = Number(f.dataset.adForm), a = (A.ads || []).find((x) => x.id === id) || {}, c = { accion: "ad_editar", id };
      const tx = f.texto.value.trim(), pu = f.publico.value.trim(), mo = Number(f.monto.value), di = Number(f.dias.value);
      if (tx !== a.texto) c.texto = tx; if (pu !== (a.publico?.texto || "")) c.publico = pu; if (mo !== Number(a.presupuesto_usd)) c.presupuesto_usd = mo; if (di !== a.dias) c.dias = di;
      if (Object.keys(c).length === 2) { abierto = null; return repintar(); }
      hacer(f.querySelector("button[type=submit]"), c, (r) => (r.volvio ? t("Guardado. Volvió a «Por aprobar».", "Saved. It went back to “To approve”.") : t("Guardado.", "Saved."))); }));
    // Lanzar: aunque el botón se habilite algún día, pide escribir el monto en ese momento. Hoy el servidor responde qué falta.
    $$("[data-ad-lanzar]").forEach((b) => (b.onclick = async () => { const a = (A.ads || []).find((x) => x.id === Number(b.dataset.adLanzar)); if (!a) return;
      const v = await window.preguntar({ titulo: t("Lanzar este ad", "Launch this ad"), cuerpo: `<p>${t(`Se gastarán hasta ${usd(a.presupuesto_usd)} en ${a.dias} días.`, `Up to ${usd(a.presupuesto_usd)} will be spent over ${a.dias} days.`)}</p><label>${t("Escribe el monto para confirmar", "Type the amount to confirm")}<input class="campo" id="adConfirmo" type="number" inputmode="decimal"></label>`,
        botones: [{ texto: t("Cancelar", "Cancel"), valor: "cancelar" }, { texto: t("Lanzar", "Launch"), valor: "si", pri: true }] });
      if (v !== "si") return; try { await panel({ accion: "ad_lanzar", id: a.id, confirmo: $("#adConfirmo")?.value }); } catch (x) { toast(CWError.texto(x)); } }));
  }
  // Un aviso de la campana trae el ad: se resalta al llegar.
  const ir = (id) => { resaltar = Number(id) || null; if (resaltar && !(A?.ads || []).some((x) => x.id === resaltar)) A = null; };
  // Se creó o cambió algo desde otra pantalla (p. ej. un post pedido como ad): lo guardado ya no vale, se vuelve a pedir al entrar.
  const viejo = () => { A = null; };
  return { cargar, vista, enlazar, restante, ir, viejo, datos: () => (A && !A.error ? A : null) };
})();

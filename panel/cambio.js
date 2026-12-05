/* «Pedir cambio» automático en Studio (4-dic-2026, revisión de Matías). Antes el cambio iba a una tarjeta del equipo y la
   persona esperaba sin plazo. Ahora mercado-cliente lo resuelve:
     · de texto  → se reescribe al momento (lo dudoso queda como «[confirmar…]»);
     · de imagen → dice el costo ANTES; al confirmar, la rehace sobre la escena anterior y pasa por el control de calidad;
     · de una lámina → solo esa;
     · si no se puede solo → una pregunta de una línea, o pasa al equipo como antes (revisar_posts → ajustar).
   La persona ve el antes y el después y puede volver a la versión anterior. Usa los ayudantes de app.js y Crear.mc. */
"use strict";
const Cambio = (() => {
  const E = {};   // por pieza: { vista, cargada, pregunta, borrador, lamina, sondeo }
  const de = (id) => (E[id] = E[id] || {});
  const mc = (c) => Crear.mc(c);
  const fecha = (iso) => { try { return new Date(iso).toLocaleString(CWIdioma.idioma === "en" ? "en-US" : "es-EC", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "America/Guayaquil" }); } catch (x) { return ""; } };

  // Lo que se ve en el detalle de la pieza: cómo va el cambio, o el antes y el después con «Volver a la versión anterior».
  function html(p) {
    const s = de(p.id), v = s.vista;
    if (!v) return "";
    if (v.en_curso) return `<div class="aviso info cb-curso" role="status"><span class="cargando"></span>${t(`Estamos rehaciendo la imagen${(p.slides || []).length > 1 ? ` (lámina ${v.en_curso.lamina})` : ""}. Tarda un par de minutos y pasa por el control de calidad. Puedes cerrar: te queda aquí en «Aprobar».`, `We are redoing the image${(p.slides || []).length > 1 ? ` (slide ${v.en_curso.lamina})` : ""}. It takes a couple of minutes and goes through the quality check. You can close this: it stays here in “Approve”.`)}</div>`;
    let out = "";
    if (v.ultimo?.fallo) out += `<div class="aviso mal cb-fallo">${t("La imagen nueva no pasó el control de calidad. Tu pieza quedó como estaba y no se cobró.", "The new image did not pass the quality check. Your piece stayed as it was and nothing was charged.")}${v.ultimo.motivo ? ` <span class="ayuda">${esc(v.ultimo.motivo)}</span>` : ""}${v.revision?.url ? ` <a href="${esc(v.revision.url)}" target="_blank" rel="noopener noreferrer">${t("Ver la imagen", "See the image")}</a>` : ""}</div>`;
    if (v.antes) {
      const txCambio = (v.antes.texto || "") !== (v.despues?.texto ?? p.texto ?? ""), a = v.antes.slides || [], d = v.despues?.slides || p.slides || [];
      const dif = a.map((u, i) => i).filter((i) => (a[i] || "").split("?")[0] !== (d[i] || "").split("?")[0]);
      out += `<div class="cb-ad" id="cbAntesDespues"><div class="cb-ad-t"><b>${v.ultimo?.tipo === "volver" ? t("Volviste a la versión anterior", "You went back to the previous version") : t("Cambio hecho", "Change done")}</b>${v.antes.pedido && v.ultimo?.tipo !== "volver" ? `<span class="ayuda">«${esc(v.antes.pedido)}»</span>` : ""}</div>
        <div class="cb-cols"><div><span class="mono">${t("Antes", "Before")}</span>${dif.map((i) => `<img src="${esc(a[i] || "")}" alt="${t("Imagen de antes", "Image before")}" loading="lazy" decoding="async">`).join("")}${txCambio ? `<p>${marcarConfirmar(v.antes.texto)}</p>` : ""}</div>
          <div><span class="mono">${t("Ahora", "Now")}</span>${dif.map((i) => `<img src="${esc(d[i] || "")}" alt="${t("Imagen de ahora", "Image now")}" loading="lazy" decoding="async">`).join("")}${txCambio ? `<p>${marcarConfirmar(v.despues?.texto ?? p.texto)}</p>` : ""}</div></div>
        ${v.puede_volver && puede() ? `<button class="btn chico" type="button" id="cbVolver">${v.ultimo?.tipo === "volver" ? t("Deshacer: quedarme con el cambio", "Undo: keep the change") : t("Volver a la versión anterior", "Go back to the previous version")}</button>` : ""}</div>`;
    }
    return out;
  }
  const bloque = (p) => `<div id="pzCambio" data-post="${Number(p.id)}">${html(p)}</div>`;
  function repintar(p) { const c = $("#pzCambio"); if (!c || Number(c.dataset.post) !== p.id) return; c.innerHTML = html(p); enlazar(p); }
  function enlazar(p) {
    const b = $("#cbVolver"); if (!b) return;
    b.onclick = async () => { const fin = ocupado(b, "");
      try { const v = await mc({ accion: "cambio_volver", post: p.id, quien: quien() }); de(p.id).vista = v; de(p.id).cargada = v.version; await cargarPosts(); toast(t("Listo. Revísala y apruébala cuando quieras.", "Done. Review and approve it whenever you like.")); pintar(); }
      catch (x) { fin(); toast(CWError.texto(x)); } };
  }
  // Al abrir la pieza: ¿tiene un cambio en curso o una versión anterior?
  async function cargar(p) {
    const s = de(p.id); enlazar(p);
    if (s.cargada === p.version || !["por_revisar", "ajuste", "aprobado"].includes(p.estado)) return;
    s.cargada = p.version;
    try { s.vista = await mc({ accion: "cambio_estado", post: p.id }); } catch (x) { return; }
    repintar(p); if (s.vista?.en_curso) sondear(p);
  }
  // Mientras se rehace la imagen se consulta cada 5 s (5 minutos como mucho). Al terminar se recargan las piezas.
  async function sondear(p) {
    const s = de(p.id); if (s.sondeo) return; s.sondeo = true;
    for (let i = 0; i < 60; i++) {
      await new Promise((ok) => setTimeout(ok, 5000));
      let v; try { v = await mc({ accion: "cambio_estado", post: p.id }); } catch (x) { continue; }
      s.vista = v;
      if (!v.en_curso) { s.sondeo = false; await cargarPosts().catch(() => {}); toast(v.ultimo?.fallo ? t("La imagen nueva no pasó el control. Tu pieza quedó como estaba.", "The new image did not pass the check. Your piece stayed as it was.") : t("Listo: la imagen nueva ya está en tu pieza.", "Done: the new image is in your piece.")); if ((location.hash || "").indexOf("#/aprobar") === 0) pintar(); return; }
    }
    s.sondeo = false;
  }
  // Pasa al equipo, como antes (la tarjeta de siempre). También es la salida si el servicio automático no responde.
  const alEquipo = (p, tx, lamina, motivo) => revisar({ ajustar: { id: p.id, comentario: tx, ...(lamina ? { slide: lamina - 1 } : {}) } }, motivo ? t(`Lo pasamos a nuestro equipo: ${motivo}`, `We passed it to our team: ${motivo}`) : t("Lo pasamos a nuestro equipo. Vuelve a ti corregida.", "We passed it to our team. It comes back to you fixed."));
  async function pedir(p, tx, lamina, boton) {
    const s = de(p.id), fin = ocupado(boton, t("Viendo cómo hacerlo…", "Working out how…"));
    let r;
    try { r = await mc({ accion: "cambio", post: p.id, comentario: tx, ...(lamina ? { lamina } : {}), quien: quien() }); }
    catch (x) { fin(); if (x.status === 409 || x.status === 400) return toast(CWError.texto(x)); return alEquipo(p, tx, lamina); }
    fin();
    if (r.pregunta) { s.pregunta = r.pregunta; s.borrador = tx; return editor(p); }
    s.pregunta = null; s.borrador = "";
    if (r.hecho) { s.vista = { antes: { ...r.antes, pedido: tx }, despues: r.despues, puede_volver: true, ultimo: { tipo: "texto" } }; s.cargada = r.version; await cargarPosts(); toast((r.confirmar || []).length ? t("Texto cambiado. Queda un dato por confirmar.", "Text changed. One detail still needs confirming.") : t("Listo: cambiamos el texto. Revísalo y apruébalo.", "Done: we changed the text. Review and approve it.")); return pintar(); }
    if (r.confirmar) {
      const v = await window.preguntar({ titulo: t("Rehacer la imagen", "Redo the image"), cuerpo: `<p>${r.resumen ? `${esc(r.resumen)} ` : ""}${t(`Rehacer ${r.laminas > 1 ? `la lámina ${r.lamina}` : "la imagen"} usa <b>${Number(r.creditos)} créditos</b>${r.restantes != null ? ` (te quedan ${Number(r.restantes)})` : ""}.`, `Redoing ${r.laminas > 1 ? `slide ${r.lamina}` : "the image"} uses <b>${Number(r.creditos)} credits</b>${r.restantes != null ? ` (${Number(r.restantes)} left)` : ""}.`)}</p><p class="ayuda">${t("Pasa por el control de calidad. Si no pasa, tu pieza queda como está y no se cobra. Después puedes volver a la versión anterior.", "It goes through the quality check. If it does not pass, your piece stays as it is and nothing is charged. You can go back to the previous version afterwards.")}</p>`,
        botones: [{ texto: t("Cancelar", "Cancel"), valor: "cancelar" }, { texto: t("Rehacer la imagen", "Redo the image"), valor: "si", pri: true }] });
      if (v !== "si") return;
      try { const k = await mc({ accion: "cambio", post: p.id, comentario: tx, confirmar: true, plan: r.plan, quien: quien() });
        if (k.equipo) return alEquipo(p, tx, r.lamina, k.motivo);
        s.vista = { en_curso: { imagen: k.imagen, lamina: k.lamina } }; window.refrescarCreditos?.(); await cargarPosts(); pintar(); sondear(p); }
      catch (x) { toast(x.json?.limite ? t("No te alcanzan los créditos para rehacer la imagen. Mejora tu plan en Mi cuenta.", "You do not have enough credits to redo the image. Upgrade your plan in My account.") : CWError.texto(x)); }
      return;
    }
    return alEquipo(p, tx, lamina, r.motivo);
  }
  // El formulario «¿Qué cambiamos?» dentro de la pieza abierta.
  function editor(p, texto) {
    const caja = $("#pzEditor"); if (!caja) return;
    const s = de(p.id), n = (p.slides || []).length;
    if (texto != null) s.borrador = texto;
    caja.innerHTML = `<form class="pz-ed" id="fEdCambio"><label for="edCambio"><b>${s.pregunta ? esc(s.pregunta) : t("¿Qué cambiamos?", "What should change?")}</b></label>
      <textarea class="campo" id="edCambio" rows="3" maxlength="800" placeholder="${t("Por ejemplo: la foto más clara, otro título, sin precio…", "For example: a brighter photo, another title, no price…")}">${esc(s.borrador || "")}</textarea>
      ${n > 1 && !p.video ? `<label class="cb-lam">${t("¿Dónde?", "Where?")} <select id="edLamina"><option value="0">${t("Toda la pieza o el texto", "The whole piece or the text")}</option>${p.slides.map((u, i) => `<option value="${i + 1}" ${s.lamina === i + 1 ? "selected" : ""}>${t("Lámina", "Slide")} ${i + 1}</option>`).join("")}</select></label>` : ""}
      <p class="ayuda">${s.pregunta ? t("Agrega ese detalle a tu pedido y envíalo otra vez.", "Add that detail to your request and send it again.") : t("El texto se cambia al momento. Si es la imagen, te decimos el costo antes de rehacerla.", "Text changes right away. If it is the image, we tell you the cost before redoing it.")}</p>
      <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn pri chico" type="submit">${t("Pedir el cambio", "Request the change")}</button><button class="btn chico" type="button" data-cerrar>${t("Cancelar", "Cancel")}</button></div></form>`;
    $("#edCambio").focus();
    caja.querySelector("[data-cerrar]").onclick = () => { s.pregunta = null; s.borrador = ""; caja.innerHTML = ""; };
    $("#fEdCambio").onsubmit = (e) => { e.preventDefault(); const tx = $("#edCambio").value.trim(), lam = Number($("#edLamina")?.value || 0);
      if (tx.length < 3) return toast(t("Cuéntanos qué hay que cambiar.", "Tell us what to change."));
      s.lamina = lam; pedir(p, tx, lam, e.target.querySelector('button[type="submit"]')); };
  }
  // Al abrir «Aprobar»: si hay piezas «en ajuste», se cierran los cambios de imagen que ya terminaron.
  async function alEntrar(posts) {
    if (!(posts || []).some((p) => p.estado === "ajuste")) return false;
    try { const r = await mc({ accion: "cambios" }); return (r.cambios || []).some((c) => !c.en_curso); } catch (x) { return false; }
  }
  return { bloque, cargar, pedir, editor, alEntrar };
})();

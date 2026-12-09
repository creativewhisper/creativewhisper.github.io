/* Trabajo en equipo en la pieza abierta en grande (Fase 5, 4-dic-2026): quién propone y quién aprueba, y los comentarios de cada pieza.
   Roles que ya existen: lector (solo ve), administrador (propone) y dueño (aprueba). El servidor decide; esto solo lo explica y lo muestra.
   Todo lo que llega del servidor se escribe escapado. */
const Equipo = (() => {
  "use strict";
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const en = () => (window.CWIdioma && window.CWIdioma.idioma === "en");
  const t = (es, e) => (en() ? e : window.Usted && Usted.activo ? Usted.de(es) : es);   // (8-dic · N15) de usted si la cuenta lo pide (assets/usted.js)
  const ico = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="${d}"/></svg>`;
  const I = { usuario: "M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM4 21a8 8 0 0 1 16 0", check: "M20 6 9 17l-5-5" };
  const fecha = (iso) => { try { return new Date(iso).toLocaleString(en() ? "en-US" : "es-EC", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "America/Guayaquil" }); } catch (e) { return ""; } };
  // ¿Quien mira aprueba, o propone? (`yo` viene del servidor: posts → yo)
  const aprueba = (yo) => !yo || yo.puede_aprobar !== false;
  const lee = (yo) => !!yo && yo.puede_editar === false;
  // La palabra del botón: «Aprobar» o «Proponer» (y sus variantes).
  const verbo = (yo, es, e) => (aprueba(yo) ? t(es, e) : t(es.replace("Aprobar", "Proponer").replace("aprobar", "proponer").replace("Aprobada", "Propuesta"), e.replace("Approve", "Propose").replace("approve", "propose")));
  // Lo que se pega dentro de la pieza abierta: cabecera de propuesta + comentarios (se llena con cargar()).
  function html(p, yo) {
    const prop = p.propuesta
      ? `<div class="eq-prop" role="status">${ico(I.usuario)}<span>${aprueba(yo)
        // (8-dic · N15) La nota la escribió una persona: no pasa por el convertidor de usted, solo el texto de la página.
        ? (en() ? `<b>${esc(p.propuesta.quien)}</b> proposes approving it${p.propuesta.nota ? `: “${esc(p.propuesta.nota)}”` : ""}. Review it and approve it if it looks good.`
          : `<b>${esc(p.propuesta.quien)}</b> ${t("propone aprobarla", "")}${p.propuesta.nota ? `: «${esc(p.propuesta.nota)}»` : ""}. ${t("Revísala y apruébala si está bien.", "")}`)
        : t(`Propuesta por <b>${esc(p.propuesta.quien)}</b>. Falta que la apruebe quien administra la cuenta.`, `Proposed by <b>${esc(p.propuesta.quien)}</b>. It still needs approval from whoever manages the account.`)}</span></div>`
      : (!aprueba(yo) && !lee(yo) && ["por_revisar", "ajuste"].includes(p.estado) ? `<div class="eq-quien">${t("Tú propones y quien administra la cuenta aprueba. Cuando le des «Proponer», le avisamos.", "You propose and the account owner approves. When you tap “Propose”, we let them know.")}</div>` : "");
    return `<section class="eq" data-eq="${Number(p.id)}" aria-label="${t("Equipo y comentarios", "Team and comments")}">${prop}<h4>${t("Comentarios", "Comments")} <span data-eq-n>${p.comentarios ? `(${Number(p.comentarios)})` : ""}</span></h4><ul class="eq-l" data-eq-l><li class="eq-v">${t("Cargando…", "Loading…")}</li></ul>
      ${lee(yo) ? `<p class="eq-v">${t("Tu acceso es de lectura: puedes leer los comentarios, no escribir.", "You have read-only access: you can read comments, not write them.")}</p>`
        : `<form class="eq-f" data-eq-f><label class="sr" for="eqT${Number(p.id)}" style="position:absolute;left:-9999px">${t("Escribe un comentario", "Write a comment")}</label><textarea id="eqT${Number(p.id)}" rows="2" maxlength="1000" placeholder="${t("Escribe un comentario para tu equipo…", "Write a comment for your team…")}"></textarea><button type="submit">${t("Comentar", "Comment")}</button></form><p class="eq-e" data-eq-e role="alert" hidden></p>`}</section>`;
  }
  const lista = (r, el) => {
    const cs = r.comentarios || [], l = el.querySelector("[data-eq-l]"); if (!l) return;
    l.innerHTML = cs.length ? cs.map((c) => `<li class="eq-c ${c.mio ? "mio" : ""} ${c.tipo === "propuesta" ? "prop" : ""}"><b>${esc(c.autor)}</b><small>${esc(fecha(c.creado))}</small><p>${c.tipo === "propuesta" ? `${esc(t("Propuso aprobarla.", "Proposed approving it."))} ${esc(c.texto || "")}` : esc(c.texto)}</p></li>`).join("")
      : `<li class="eq-v">${t("Todavía no hay comentarios. Deja uno para tu equipo.", "No comments yet. Leave one for your team.")}</li>`;
    const n = el.querySelector("[data-eq-n]"); if (n) n.textContent = cs.filter((c) => c.tipo === "comentario").length ? `(${cs.filter((c) => c.tipo === "comentario").length})` : "";
    l.scrollTop = l.scrollHeight;
  };
  // llamar(cuerpo) habla con panel-cliente con el enlace de la persona.
  async function cargar(raiz, p, llamar, alCambiar) {
    const el = raiz.querySelector(`[data-eq="${Number(p.id)}"]`); if (!el) return;
    try { lista(await llamar({ accion: "comentarios", post: p.id }), el); } catch (e) { const l = el.querySelector("[data-eq-l]"); if (l) l.innerHTML = `<li class="eq-v">${t("No pudimos traer los comentarios.", "We couldn't load the comments.")}</li>`; }
    const f = el.querySelector("[data-eq-f]"); if (!f || f.dataset.listo) return; f.dataset.listo = "1";
    f.addEventListener("submit", async (ev) => {
      ev.preventDefault(); const ta = f.querySelector("textarea"), b = f.querySelector("button"), er = el.querySelector("[data-eq-e]"), tx = ta.value.trim(); if (!tx) { ta.focus(); return; }
      b.disabled = true; er.hidden = true;
      try { const r = await llamar({ accion: "comentar", post: p.id, texto: tx }); ta.value = ""; lista(r, el); if (typeof alCambiar === "function") alCambiar(r); }
      catch (e) { er.textContent = CWError.texto(e, t("No se pudo guardar el comentario.", "The comment could not be saved.")); er.hidden = false; }
      finally { b.disabled = false; }
    });
  }
  return { html, cargar, aprueba, lee, verbo, esc };
})();
window.Equipo = Equipo;

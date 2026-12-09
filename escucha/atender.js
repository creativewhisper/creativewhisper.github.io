// «Para atender» (8-dic-2026): lo que el asistente (el Concierge) pasa a una persona (cli_casos.tipo = 'traspaso') no es una queja.
// Va aparte de «Quejas y casos» y de sus totales, aparece dentro de su familia (la del mensaje que lo originó) y tiene su bandeja:
// «Lo atiendo yo» (queda en proceso con su nombre), «Aprobar y que el asistente llame al área» (el mismo camino de aprobar de siempre: crea la
// tarea y avisa al área) y «Marcar resuelto». Sirve para cualquier cuenta: no depende de la vertical.
const esTr = (c) => c && c.tipo === "traspaso";
const enmascara = (t) => String(t || "").replace(/(?:\+?\d[\s().-]?){7,}/g, (m) => m.replace(/\d(?=(?:\D*\d){2})/g, "•"));

// La familia del caso = la del mensaje que lo originó: el que el caso trae (mi) o, si no, los de su misma conversación (z).
// Nunca «queja»: un traspaso no se cuenta como queja aunque el mensaje tenga gravedad.
function famDeCaso(c) {
  if (c._fam) return c._fam;
  const ms = c.mi && S.msgs.get(c.mi) ? [S.msgs.get(c.mi)] : [...S.msgs.values()].filter((m) => m.z === c.z && m._ts <= c._ts + 36e5).sort((a, b) => b._ts - a._ts);
  let f = null;
  if (ms.some((m) => m.ic)) f = "compra";
  else for (const m of ms) { const x = famDe(m); if (x && x !== "queja") { f = x; break; } }
  return (c._fam = f || "interes");
}
function pasaT(c, r) {
  const enP = c._ts >= r.a && c._ts < r.b;
  if (!enP && c.estado === "resuelto" && !(c.resuelto_en && Date.parse(c.resuelto_en) >= r.a)) return false;
  if (F.marca.size && !F.marca.has(marcaCaso(c))) return false;
  if (F.canal.size && !F.canal.has(c.canal)) return false;
  if (F.estado.size && !F.estado.has(c.estado)) return false;
  if (F.fam.size && !F.fam.has(famDeCaso(c))) return false;
  if (F.q && !c._x.includes(F.q)) return false;
  return true;
}
const traspasosF = (r = rangos()) => [...S.casos.values()].filter((c) => esTr(c) && pasaT(c, r));
const textoPara = () => `Para atender · lo pasó ${S.cuenta?.asistente || "el asistente"}`;

function tarjetaTr(c) {
  const f = FAM[famDeCaso(c)] || FAM.interes, puede = typeof escPuede === "function" ? escPuede() : true;
  const area = AREA[c.area]?.n || c.area, t = c.estado === "resuelto" && c.resuelto_en ? `resuelto en ${durTxt((Date.parse(c.resuelto_en) - c._ts) / 6e4)}` : hace(c._ts);
  const acc = !puede ? "" : c.estado === "abierto"
    ? `<button class="btn btn-verde" data-at="tomar" data-id="${c.id}">${ico("persona")} Lo atiendo yo</button><button class="btn btn-lima" data-at="aprobar" data-id="${c.id}">${ico("check")} Aprobar: ${esc(S.cuenta?.asistente || "el asistente")} llama a ${esc(area)}</button>`
    : c.estado === "en_proceso" ? `<button class="btn btn-verde" data-at="resolver" data-id="${c.id}">Marcar resuelto</button>` : `<button class="btn btn-claro" data-at="reabrir" data-id="${c.id}">Reabrir</button>`;
  const det = enmascara(String(c.detalle || "").split("\n")[0]).slice(0, 170);
  return `<div class="tarjeta tr ${c.estado}${typeof nuevosCasos !== "undefined" && nuevosCasos.has(c.id) ? " nuevo" : ""}" data-caso="${c.id}">
    <div class="ar"><span class="tag para">${ico("persona")} ${esc(textoPara())}</span><span class="cod">${esc(c.codigo)}</span></div>
    <div class="r">${esc(c.resumen || "(sin resumen)")}</div>
    ${det ? `<div class="det">${esc(det)}</div>` : ""}
    <div class="m"><span class="tag tr-fam" style="--c:${f.c}">${ico(f.i)} ${esc(f.n)}</span>${(MZ.size || c.marca) && marcaCaso(c) !== SIN_MARCA ? `<span class="tag marca">${esc(marcaCaso(c))}</span>` : ""}<span>${esc(CANAL[c.canal]?.n ?? c.canal)}</span><span>${esc(t)}</span>${(c.atiende || c.at)?.nombre ? `<span class="tag atiende">${ico("persona")} ${esc((c.atiende || c.at).nombre)}</span>` : ""}${c.demo ? `<span class="tag ejemplo">ejemplo</span>` : ""}</div>
    ${acc ? `<div class="acc">${acc}</div>` : ""}</div>`;
}

function pintarAtender(r) {
  const cs = traspasosF(r), n = (e) => cs.filter((c) => c.estado === e);
  const ab = n("abierto"), pr = n("en_proceso"), re = n("resuelto").sort((a, b) => Date.parse(b.resuelto_en || 0) - Date.parse(a.resuelto_en || 0));
  const res = re.filter((c) => c.resuelto_en).map((c) => (Date.parse(c.resuelto_en) - c._ts) / 6e4).sort((a, b) => a - b);
  $("#resAtender").innerHTML = [["Sin tomar", fmt(ab.length)], ["En proceso", fmt(pr.length)], ["Resueltos en el periodo", fmt(re.length)], ["Tiempo para cerrarlos", res.length ? durTxt(res[Math.floor(res.length / 2)]) : "—"]]
    .map(([e, v]) => `<div class="caja"><div class="et">${e}</div><div class="v num">${v}</div></div>`).join("");
  const cols = [["Sin tomar", ab, "var(--rojo)", "Nadie lo ha tomado todavía."], ["En proceso", pr, "var(--ambar)", "Nada en proceso."], ["Resueltos", re.slice(0, 10), "var(--lima)", "Sin resueltos en este periodo."]];
  $("#atenderCols").innerHTML = cols.map(([nom, l, col, vacio]) => `<div class="col ver"><h3><span class="pt" style="background:${col}"></span>${nom}<span class="n">${l.length}</span></h3>${l.map(tarjetaTr).join("") || `<div class="vacio" style="padding:8px 6px">${vacio}</div>`}</div>`).join("");
}
// Cuántos hay por atender (sin resolver), para la pestaña, el resumen y la campana.
const nParaAtender = (r = rangos()) => traspasosF(r).filter((c) => c.estado !== "resuelto").length;
// En una familia: los que pasó el asistente y siguen sin resolver o se resolvieron en el periodo.
const traspasosDeFamilia = (k, r = rangos()) => traspasosF(r).filter((c) => famDeCaso(c) === k).sort((a, b) => (a.estado === "resuelto") - (b.estado === "resuelto") || b._ts - a._ts);

async function accionAtender(a, id, boton) {
  const c = S.casos.get(Number(id)); if (!c) return;
  if (a === "aprobar") return aprobarCaso(c.id, boton);
  if (a === "resolver") return cambiarEstado(c.id, "resuelto", boton);
  if (a === "reabrir") return cambiarEstado(c.id, "abierto", boton);
  if (a === "tomar") {
    boton.disabled = true;
    try {
      const x = await llamar({ accion: "caso_atender", caso: c.id });
      c.at = { nombre: x.atiende?.nombre, como: "manual" }; c.atiende = x.atiende; c.estado = "en_proceso"; c.en_proceso_en = new Date().toISOString();
      prepC(c); toastTxt(`Listo: lo atiende ${x.atiende?.nombre || "tu equipo"}.`); pintar();
    } catch (e) { toastTxt(CWError.texto(e, "No se pudo tomar. Inténtalo otra vez.")); boton.disabled = false; }
  }
}
document.addEventListener("click", (e) => {
  const b = e.target.closest("button[data-at]"); if (!b) return;
  e.stopPropagation(); e.preventDefault(); accionAtender(b.dataset.at, b.dataset.id, b);
}, true);

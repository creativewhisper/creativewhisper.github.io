// Panel de sentimiento que actúa (4-dic-2026, Fase 3).
//   · «Hacer contenido con esto»: una pregunta frecuente → post que responde; un elogio → prueba social (sin datos
//     personales y con permiso); una queja repetida → aclaración. Con su porqué y su costo antes. Va a «Aprobar».
//   · «Enseñarle esto al bot»: una respuesta para la próxima vez (lección).
//   · Pestaña «Aprende»: cómo avanzan las conversaciones (interés o neutra → intención de compra → promotor), qué respondió
//     el asistente en las que avanzaron, dónde se queda la gente, lo que ya aprendió y el modo automático.
// Solo define funciones: usa el estado y las utilidades de la página y de sentimiento.js.
"use strict";

const TIPO_PIEZA = {
  pregunta: { n: "Post que responde", i: "pregunta", d: "Responde la pregunta con los datos de tu base. Si falta un dato, queda marcado para que lo completes." },
  elogio: { n: "Prueba social", i: "corazon", d: "Cuenta lo que tus clientes valoran, con nuestras palabras. No se nombra a nadie ni se copia su comentario." },
  queja: { n: "Aclaración", i: "megafono", d: "Explica en positivo cómo funciona o qué mejoró. Nunca expone la queja ni culpa a nadie." },
};
const listaCanales = (ms) => { const c = [...new Set(ms.map((m) => CANAL[m.c]?.n ?? m.c))]; return c.length > 1 ? c.slice(0, -1).join(", ") + " y " + c[c.length - 1] : c[0] || ""; };
const rangoFechas = (ms) => { const t = ms.map((m) => m._ts), a = fechaDia(Math.min(...t)), b = fechaDia(Math.max(...t)); return a === b ? `el ${a}` : `entre el ${a} y el ${b}`; };
const personasDe = (ms) => new Set(ms.map((m) => m.z)).size;
// La idea de pieza que sale de un grupo de mensajes, con su porqué (las cifras son las de los mensajes reales).
function ideaDe(tipo, ms, extra = {}) {
  const p = personasDe(ms), n = ms.length, donde = listaCanales(ms), cuando = rangoFechas(ms);
  const quien = (uno, varios) => (p === 1 ? `1 persona ${uno}` : `${fmt(p)} personas ${varios}`);
  const porque = tipo === "pregunta" ? `${quien("preguntó", "preguntaron")} «${extra.pregunta}» por ${donde}, ${cuando}.`
    : tipo === "elogio" ? `${quien("te felicitó", "te felicitaron")} por ${donde}, ${cuando}. Lo que ya gusta convence a quien todavía duda.`
    : `${quien("se quejó", "se quejaron")} de «${extra.tema}» por ${donde}, ${cuando}. Aclararlo a tiempo evita que se repita.`;
  return { tipo, ms, ids: ms.map((m) => m.i).slice(0, 30), n, personas: p, porque, pregunta: extra.pregunta || null, tema: extra.tema || null,
    titulo: tipo === "pregunta" ? `Responder «${extra.pregunta}»` : tipo === "elogio" ? "Mostrar lo que les gusta de ti" : `Aclarar «${cap(extra.tema)}»` };
}
const agrupar = (ms, f) => Object.entries(ms.reduce((o, m) => { const k = f(m); if (k) (o[k] ??= []).push(m); return o; }, {})).sort((a, b) => b[1].length - a[1].length);
// (dic-2026, E3) Con la revisión de coherencia de la cuenta, las propuestas llegan del servidor (S.sent.propuestas) ya evaluadas:
// solo las que tienen una señal real, de la más a la menos urgente (volumen y gravedad), cada una con su porqué y su prioridad.
// Se muestran las primeras 4 que todavía no tienen pieza, con como mucho 2 del mismo tipo. Sin esa lista, como siempre.
const PRIO_TXT = { alta: "Prioridad alta", media: "Prioridad media", baja: "Prioridad baja" };
function ideasEvaluadas(r) {
  const ps = S.sent?.propuestas; if (!Array.isArray(ps)) return null;
  const porId = new Map(msgsF(null, r).map((m) => [Number(m.i), m])), cuenta = {}, out = [];
  for (const x of ps) {
    if (x.ya || !["pregunta", "elogio", "queja"].includes(x.tipo) || (cuenta[x.tipo] || 0) >= 2) continue;
    if (out.length >= 4) break;
    cuenta[x.tipo] = (cuenta[x.tipo] || 0) + 1;
    out.push({ tipo: x.tipo, ms: (x.ids || []).map((i) => porId.get(Number(i))).filter(Boolean), ids: (x.ids || []).slice(0, 30), n: Number(x.n) || 0, personas: Number(x.personas) || 0, porque: x.por_que || "", pregunta: x.pregunta || null, tema: x.tema || null,
      marca: x.marca || null, prioridad: PRIO_TXT[x.prioridad] ? x.prioridad : null, evaluada: true,
      titulo: x.tipo === "pregunta" ? `Responder «${x.pregunta}»` : x.tipo === "elogio" ? `Mostrar lo que valoran${x.marca ? ` de ${x.marca}` : ""}` : `Aclarar «${cap(String(x.tema || "").replace(/^quejas?\s+(?:de la|del|de|sobre)\s+/i, ""))}»${x.marca ? ` · ${x.marca}` : ""}` });
  }
  return out;
}
function ideasDeContenido(r) {
  const ev = ideasEvaluadas(r); if (ev) return ev;
  const ms = msgsF(null, r).filter((m) => m.k), out = [];
  for (const [q, l] of agrupar(ms.filter((m) => ["interes", "compra"].includes(famDe(m))), (m) => m.q).filter((x) => x[1].length >= 2).slice(0, 2)) out.push(ideaDe("pregunta", l, { pregunta: q }));
  const elogios = ms.filter((m) => m.k === "felicitacion" && (m.x || "").length > 12);
  if (elogios.length) out.push(ideaDe("elogio", elogios.sort((a, b) => b._ts - a._ts).slice(0, 8)));
  for (const [t, l] of agrupar(ms.filter((m) => famDe(m) === "queja"), (m) => m.m && m.m !== "saludo u otro" ? m.m : null).filter((x) => x[1].length >= 2).slice(0, 1)) out.push(ideaDe("queja", l, { tema: t }));
  return out;
}
// Lo que se guarda mientras la persona decide (para no meter textos largos en atributos).
// La hoja y la pestaña «Aprende» guardan aquí su acción; la caja de ideas de Resumen se repinta cada pocos segundos y usa
// su propia lista (IDEAS), para no pisar los números de una hoja que está abierta.
const ACC = new Map(); let accN = 0, IDEAS = [];
const guardarAcc = (x) => { ACC.set(++accN, x); if (ACC.size > 400) ACC.delete(ACC.keys().next().value); return accN; };
function pintarIdeas() {
  const caja = $("#ideasBox"); if (!caja || tab !== "resumen") return;
  const ideas = (IDEAS = ideasDeContenido(rangos())), costo = S.sent?.pieza?.creditos ?? 3;
  caja.innerHTML = `<div class="caja" style="margin-top:14px"><h2><span class="ic">${ico("chispa")}</span>De lo que dicen a contenido <span class="d">nada se publica sin tu aprobación</span></h2>
    ${autoHtml()}
    ${ideas.length ? `<p class="f-ayuda">${ideas[0].evaluada ? "Piezas que puedes preparar ahora mismo, de la más a la menos urgente. Cada una dice por qué." : "Piezas que puedes preparar ahora mismo. Cada una dice por qué."}</p>${ideas.map((x) => `<div class="idea" data-tipo="${x.tipo}"${x.prioridad ? ` data-prio="${x.prioridad}"` : ""}><span class="ic">${ico(TIPO_PIEZA[x.tipo].i)}</span><div><b>${esc(x.titulo)}</b>${x.prioridad ? `<span class="idea-prio ${x.prioridad}">${PRIO_TXT[x.prioridad]}</span>` : ""}<small>${esc(TIPO_PIEZA[x.tipo].n)} · ${x.evaluada ? "<i>Por qué:</i> " : ""}${esc(x.porque)}</small></div>
      <button class="btn btn-claro" data-idea="${ideas.indexOf(x)}">${ico("chispa")} Preparar pieza · ${fmt(costo)} créditos</button></div>`).join("")}`
    : `<div class="vacio">Cuando una pregunta o una queja se repita, o alguien te felicite, aquí aparece la pieza lista para preparar.</div>`}${fueraHtml()}</div>`;
}
// (E3) Lo que la revisión de coherencia dejó fuera, con su motivo (plegado: es para quien quiera saber por qué no aparece).
function fueraHtml() {
  const f = S.sent?.propuestas_fuera; if (!Array.isArray(f) || !f.length) return "";
  return `<details class="idea-fuera"><summary>${f.length === 1 ? "1 señal no se propone" : `${fmt(f.length)} señales no se proponen`}: no pasaron la revisión de coherencia</summary>${f.slice(0, 6).map((x) => `<p><b>${esc(x.tipo === "pregunta" ? `«${x.pregunta}»` : x.tipo === "elogio" ? "Elogios" : `«${cap(x.tema || "")}»`)}${x.marca ? ` · ${esc(x.marca)}` : ""}</b> ${esc(x.motivo || "")}</p>`).join("")}</details>`;
}
// (7-dic) «Que decida qué se genera»: el modo automático. Encendido, cada hora (de 8:00 a 20:00) arma solo la mejor de estas
// propuestas que todavía no tiene pieza, hasta el máximo por día, y la deja en Aprobar con su porqué. Encenderlo pide un
// segundo toque. Quien solo lee lo ve, pero no lo cambia (el servidor también lo impide).
function autoHtml() {
  const a = S.sent?.auto; if (!a) return "";
  const n = Number(a.max_dia) || 3, hoy = Number(a.hoy) || 0;
  return `<div class="auto-cont${a.activo ? " on" : ""}" id="autoCont"><div><b>Que decida qué se genera</b>
      <small>${a.activo ? `Encendido: arma solo hasta ${fmt(n)} ${n === 1 ? "pieza" : "piezas"} al día con lo que más se repite (preguntas, elogios y quejas que piden aclaración) y las deja en Aprobar con su porqué. Hoy: ${fmt(hoy)} de ${fmt(n)}.` : "Apagado: tú eliges qué preparar. Encendido, arma solo las mejores propuestas de aquí abajo, con su porqué, y las deja en Aprobar."} Nada se publica sin tu aprobación.</small></div>
    <label class="auto-max">Por día <select id="autoMax" aria-label="Máximo de piezas por día">${[1, 2, 3, 4, 5, 6].map((x) => `<option value="${x}" ${x === n ? "selected" : ""}>${x}</option>`).join("")}</select></label>
    <button class="btn ${a.activo ? "btn-claro" : "btn-verde"}" id="autoBtn" type="button" aria-pressed="${a.activo}">${a.activo ? "Apagar" : "Encender"}</button></div>`;
}
async function cambiarAuto(b, cuerpo) {
  if (cuerpo.activo === true && !b.dataset.seguro) { b.dataset.seguro = "1"; b.textContent = "¿Encender? Toca otra vez"; return; }
  b.disabled = true;
  try { const r = await llamar({ accion: "contenido_auto", ...cuerpo, quien: typeof quienAprueba === "function" ? quienAprueba(false) : "" }); if (S.sent) S.sent.auto = r.auto; toastTxt(r.auto?.activo ? "Modo automático encendido" : "Modo automático apagado"); pintarIdeas(); }
  catch (e) { toastTxt(CWError.texto(e, "No se pudo cambiar. Inténtalo otra vez.")); b.disabled = false; }
}
// Los dos botones con que termina cada familia (los pide la hoja de la familia, en sentimiento.js).
function accionesFamilia(k, f) {
  const ms = f.ms, asis = S.cuenta?.asistente || "tu asistente";
  if (!ms.length) return "";
  let idea = null, leccion = null;
  if (k === "interes" || k === "compra") { const [g] = agrupar(ms, (m) => m.q); if (g) { idea = ideaDe("pregunta", g[1], { pregunta: g[0] }); leccion = { cuando: `pregunten «${g[0]}»`, ids: idea.ids, familia: k, tema: g[1][0].m, origen: "familia" }; }
    else leccion = { cuando: k === "compra" ? "quieran comprar o pregunten cómo hacer un pedido" : "pregunten algo que todavía no sabe responder", ids: ms.slice(0, 12).map((m) => m.i), familia: k, origen: "familia" }; }
  else if (k === "promotor") { const l = ms.filter((m) => (m.x || "").length > 12).sort((a, b) => b._ts - a._ts).slice(0, 8); if (l.length) idea = ideaDe("elogio", l); }
  else if (k === "queja") { const [g] = agrupar(ms, (m) => m.m && m.m !== "saludo u otro" ? m.m : "lo que pasó"); if (g) { idea = ideaDe("queja", g[1], { tema: g[0] }); leccion = { cuando: `se quejen de «${g[0]}»`, ids: idea.ids, familia: k, tema: g[0], origen: "familia" }; } }
  else leccion = { cuando: "saluden sin decir qué necesitan", ids: ms.slice(0, 12).map((m) => m.i), familia: k, origen: "familia" };
  return `${idea ? `<button class="btn btn-verde" data-pieza="${guardarAcc({ idea, vuelve: k })}">${ico("chispa")} Hacer contenido con esto</button>` : ""}${leccion ? `<button class="btn btn-lima" data-ensenar="${guardarAcc({ leccion, vuelve: k })}">${ico("aprende")} Enseñarle esto a ${esc(asis)}</button>` : ""}`;
}

// ---------- Hoja «Preparar una pieza» ----------
function abrirPieza(a) {
  const x = a.idea, t = TIPO_PIEZA[x.tipo], costo = S.sent?.pieza?.creditos ?? 3, rest = S.sent?.pieza?.restantes;
  HOJA.tipo = "pieza"; HOJA.acc = a; HOJA.fmt = "";
  const sinSaldo = rest != null && Number(rest) < costo;
  abrirHoja(`${cabHoja(`${ico(t.i)} ${esc(t.n)}`, "Preparar una pieza con esto", esc(x.titulo))}
    <div class="lat-cuerpo">
      ${a.vuelve ? `<button class="lnk" data-fam="${a.vuelve}">← Volver a la familia</button>` : ""}
      <div class="h-bloque"><h4>Por qué esta pieza</h4><p class="p-pq">${esc(x.porque)}</p>${x.prioridad ? `<p class="p-prio"><span class="idea-prio ${x.prioridad}">${PRIO_TXT[x.prioridad]}</span> por el volumen y la urgencia de los mensajes.</p>` : ""}
        <details class="p-ms${x.ms.length ? "" : " oculto"}"><summary>Ver ${x.n === 1 ? "el mensaje" : `los ${fmt(x.n)} mensajes`} de donde sale</summary>${x.ms.slice(0, 8).map((m) => `<div class="p-m"><b>${esc(canalTxt(m))} · ${esc(fechaHora(m._ts))}</b>${esc(m.x)}</div>`).join("")}</details></div>
      <div class="h-bloque"><h4>Qué vamos a hacer</h4><p class="p-pq">${esc(t.d)}</p>
        ${x.tipo === "elogio" ? `<label class="p-chk"><input type="checkbox" id="pzPermiso"><span><b>Tengo permiso de quien lo escribió</b> para usar su comentario.<small>Sin marcarlo, la pieza queda con un aviso y no se puede aprobar hasta que lo confirmes.</small></span></label>` : ""}
        <div class="p-fmt" role="group" aria-label="Formato"><h4>Formato</h4><div class="p-fmt-ops">${[["", "Sugerido"], ["post", "Post"], ["carrusel", "Carrusel"], ["historia", "Historia"]].map(([k, n]) => `<button type="button" class="p-fmt-b" data-pzfmt="${k}" aria-pressed="${k === "" ? "true" : "false"}">${n}</button>`).join("")}<button type="button" class="p-fmt-b oculto" data-pzfmt="reel_video" aria-pressed="false">Reel en video</button></div><small id="pzFmtNota">Se elige post o carrusel, el que mejor lo cuente.</small></div>
        <ul class="p-lista">${x.evaluada ? `<li>${ico("check")} <span><b>Revisión de coherencia:</b> antes de mostrarla se comprueba que responda a esta señal, que vaya con el sentimiento y con la marca, que no invente datos y que no exponga a nadie. Si no pasa, se rehace una vez o no se prepara, y no se cobra.</span></li>` : ""}<li>${ico("check")} <span>Pasa por la revisión de texto: no inventa precios ni promesas y escribe bien tu marca.</span></li><li>${ico("check")} <span>Va a <b>Contenido → por aprobar</b>. Nada se publica sin tu aprobación.</span></li><li>${ico("check")} <span>La imagen se arma con tu plantilla en uno o dos minutos.</span></li></ul></div>
      <div class="p-costo${sinSaldo ? " no" : ""}">${ico("info")} <span>Cuesta <b id="pzCosto">${fmt(costo)} créditos</b>.${rest != null ? ` Te quedan ${fmt(rest)} este mes.` : ""}${sinSaldo ? " No te alcanzan: mejora tu plan en Mi cuenta." : ""}</span></div>
      <div class="p-err oculto" id="pzErr"></div>
      <div class="h-acc"><button class="btn btn-verde" id="pzOk"${sinSaldo ? " disabled" : ""}>${ico("chispa")} Preparar la pieza</button><button class="btn btn-claro" data-cerrar-hoja>Ahora no</button></div>
    </div>`);
  reelInfo().then((ri) => { if (ri && HOJA.tipo === "pieza") document.querySelector('[data-pzfmt="reel_video"]')?.classList.remove("oculto"); });
}
// «Reel en video»: solo si la cuenta lo tiene encendido, su plan lo permite y dio permiso para usar sus fotos.
let REEL_INFO;
async function reelInfo() {
  if (REEL_INFO === undefined) { try { const r = await llamar({ accion: "reel_video_info" }); REEL_INFO = r && r.encendido && r.permitido && r.permiso_fotos ? r : null; } catch (e) { REEL_INFO = null; } }
  return REEL_INFO;
}
const NOTA_FMT = { post: "Una sola imagen para el feed.", carrusel: "Portada y 3 o 4 láminas, cada una con su imagen.", historia: "Vertical (9:16), solo para Historias de Instagram." };
function elegirFormato(pf) {
  HOJA.fmt = pf.dataset.pzfmt; document.querySelectorAll("[data-pzfmt]").forEach((b) => b.setAttribute("aria-pressed", String(b === pf)));
  const reel = HOJA.fmt === "reel_video", n = $("#pzFmtNota"), c = $("#pzCosto");
  if (n) n.textContent = reel ? "Un video vertical de 2 o 3 tomas con el producto real y el cierre de la marca. Solo se cobra si pasa el control de calidad. Tarda unos minutos: se sigue en Studio → Crear un post y avisamos en la campana." : NOTA_FMT[HOJA.fmt] || "Se elige post o carrusel, el que mejor lo cuente.";
  if (c) c.textContent = `${fmt(reel ? (REEL_INFO?.creditos ?? 0) : (S.sent?.pieza?.creditos ?? 3))} créditos`;
}
async function prepararPieza() {
  const a = HOJA.acc, x = a?.idea, b = $("#pzOk"); if (!x || !b || b.disabled) return;
  // (M2 · 9-dic, regla de Matías 23:27) Antes de preparar, la hoja de Studio (../panel/detalle.js): «¿Desea agregar algún detalle?» (va a
  // contenido_desde como dato) y, en las cuentas Empresas, «Agendar una producción» con el insight como referencia.
  let detalle = "";
  if (window.HojaDetalle) {
    const v = await HojaDetalle.abrir({ titulo: "Hacer contenido con esto", img: "", sub: x.titulo || "", produccion: typeof produccionCS === "function" && produccionCS(),
      cuerpo: `<p>${esc(x.porque || "")}</p>`, crear: "Preparar la pieza" });
    if (!v) return;
    if (v.accion === "produccion") { if (typeof cerrarHoja === "function") cerrarHoja(); return void agendarDesdeCS({ enlace: "", que: `Una producción sobre «${x.titulo}»${x.pregunta ? ` (lo que preguntan: ${x.pregunta})` : ""}`, detalle: v.detalle }); }
    detalle = v.detalle;
  }
  b.disabled = true; b.innerHTML = `${ico("actualizar", "gira")} Escribiendo la pieza…`; $("#pzErr").classList.add("oculto");
  try {
    const r = await llamar({ accion: "contenido_desde", tipo: x.tipo, ids: x.ids, pregunta: x.pregunta, tema: x.tema, permiso: !!$("#pzPermiso")?.checked, ...(HOJA.fmt ? { formato: HOJA.fmt } : {}), ...(detalle ? { detalle } : {}), desde: "panel", quien: typeof quienAprueba === "function" ? quienAprueba(false) : "" });
    if (r.reel_video) {
      HOJA.tipo = "pieza-lista";
      abrirHoja(`${cabHoja(`${ico("check")} En marcha`, "El reel se está armando", esc(x.titulo))}
        <div class="lat-cuerpo"><p class="c-nota">Tarda unos minutos. Se sigue en Studio → Crear un post y avisamos en la campana cuando esté. Solo se cobra si pasa el control de calidad. Nada se publica sin aprobación.</p>
          <div class="h-acc"><button class="btn btn-claro" data-cerrar-hoja>Seguir aquí</button></div></div>`);
      return;
    }
    HOJA.tipo = "pieza-lista";
    abrirHoja(`${cabHoja(`${ico("check")} Lista`, "Tu pieza está por aprobar", esc(r.titulo || x.titulo))}
      <div class="lat-cuerpo"><div class="h-bloque"><h4>Por qué</h4><p class="p-pq">${esc(r.por_que || x.porque)}</p>${r.coherencia ? `<p class="p-coh">${ico("check")} <span>Revisión de coherencia: cumple ${fmt(r.coherencia.cumple)} de ${fmt(r.coherencia.de)} puntos${r.coherencia.rehecha ? " (se reescribió una vez para cumplirlos)" : ""}.${PRIO_TXT[r.coherencia.prioridad] ? ` ${PRIO_TXT[r.coherencia.prioridad]}.` : ""}</span></p>` : ""}</div>
        ${(r.confirmar || []).length ? `<p class="c-aviso">${ico("aviso")} <span><b>Falta confirmar:</b> ${esc(r.confirmar.join(", "))}. Corrige el texto antes de aprobarla.</span></p>` : ""}
        <p class="c-nota">Usó ${fmt(r.creditos ?? 3)} créditos. La imagen aparece en uno o dos minutos. Puedes cambiarle el día, pedir un cambio o descartarla. Nada se publica sin tu aprobación.</p>
        <div class="h-acc"><button class="btn btn-verde" data-ir-contenido>${ico("ojo")} Verla en Contenido</button><button class="btn btn-claro" data-cerrar-hoja>Seguir aquí</button></div></div>`);
    cargarSentimiento();
    if (typeof cargarPosts === "function" && typeof contenidoListo !== "undefined" && contenidoListo) cargarPosts(true);
  } catch (e) { const er = $("#pzErr"); if (er) { er.textContent = CWError.texto(e, "No se pudo preparar la pieza. Inténtalo otra vez.") + (e?.json?.descartada ? " No se cobró ningún crédito." : ""); er.classList.remove("oculto"); } if ($("#pzOk")) { $("#pzOk").disabled = false; $("#pzOk").innerHTML = `${ico("chispa")} Preparar la pieza`; } }
}

// ---------- Hoja «Enseñarle esto al bot» ----------
function abrirLeccion(a) {
  const l = a.leccion, asis = S.cuenta?.asistente || "tu asistente";
  HOJA.tipo = "leccion"; HOJA.acc = a;
  const ejemplos = (l.ids || []).map((i) => S.msgs.get(i)).filter(Boolean).slice(0, 4);
  abrirHoja(`${cabHoja(`${ico("aprende")} Lección`, `Enseñarle esto a ${esc(asis)}`, "Lo usa desde la próxima conversación")}
    <div class="lat-cuerpo">
      ${a.vuelve ? `<button class="lnk" data-fam="${a.vuelve}">← Volver a la familia</button>` : ""}
      ${ejemplos.length ? `<div class="h-bloque"><h4>De dónde sale</h4>${ejemplos.map((m) => `<div class="p-m"><b>${esc(canalTxt(m))} · ${esc(fechaHora(m._ts))}</b>${esc(m.x)}</div>`).join("")}</div>` : ""}
      <form class="h-bloque lec" id="lecForm"><h4>La lección</h4>
        <label for="lecCuando">Cuando…</label><input id="lecCuando" maxlength="280" value="${esc(l.cuando || "")}" placeholder="pregunten si hacen envíos">
        <label for="lecResp">…${esc(asis)} debe responder</label><textarea id="lecResp" rows="5" maxlength="680" placeholder="Escribe la respuesta como se la dirías a un cliente.">${esc(l.respuesta || "")}</textarea>
        <button type="button" class="lnk" id="lecSugerir">${ico("chispa")} Sugerir una respuesta con lo que ya sabe</button>
        <p class="c-nota" id="lecNota">Escribe solo datos ciertos: ${esc(asis)} los va a repetir. Puedes quitar la lección cuando quieras, en «Aprende».</p>
        <div class="p-err oculto" id="lecErr"></div>
        <div class="h-acc"><button class="btn btn-verde" type="submit" id="lecOk">${ico("aprende")} Enseñárselo</button><button class="btn btn-claro" type="button" data-cerrar-hoja>Ahora no</button></div></form>
    </div>`);
}
async function sugerirLeccion() {
  const b = $("#lecSugerir"), l = HOJA.acc?.leccion; if (!b || b.disabled) return;
  const cuando = $("#lecCuando").value.trim(); if (cuando.length < 3) { $("#lecCuando").focus(); return; }
  b.disabled = true; b.innerHTML = `${ico("actualizar", "gira")} Pensando…`;
  try { const r = await llamar({ accion: "leccion_sugerir", cuando, ids: l?.ids || [] });
    if (r.respuesta) { $("#lecResp").value = r.respuesta; $("#lecNota").innerHTML = /\[confirmar/i.test(r.respuesta) ? `${ico("aviso")} Hay un dato que no está en tu base: reemplaza cada <b>[confirmar: …]</b> por el dato correcto antes de enseñárselo.` : "Es una sugerencia hecha con tu base. Léela y corrígela antes de enseñársela."; } }
  catch (e) { $("#lecErr").textContent = CWError.texto(e, "No se pudo sugerir ahora. Escríbela tú."); $("#lecErr").classList.remove("oculto"); }
  b.disabled = false; b.innerHTML = `${ico("chispa")} Sugerir otra vez`;
}
async function guardarLeccion() {
  const a = HOJA.acc, l = a?.leccion, b = $("#lecOk"); if (!l || b.disabled) return;
  const cuando = $("#lecCuando").value.trim(), respuesta = $("#lecResp").value.trim(), er = $("#lecErr");
  const falla = (t, foco) => { er.textContent = t; er.classList.remove("oculto"); if (foco) $(foco).focus(); };
  if (cuando.length < 3) return falla("Cuéntale en qué situación: «Cuando pregunten por…».", "#lecCuando");
  if (respuesta.length < 3) return falla("Escribe lo que debe responder.", "#lecResp");
  if (/\[confirmar/i.test(respuesta)) return falla("Todavía hay un dato «[confirmar: …]». Reemplázalo por el dato correcto.", "#lecResp");
  b.disabled = true; er.classList.add("oculto");
  try {
    const r = await llamar({ accion: "leccion_guardar", cuando, respuesta, ids: l.ids || [], familia: l.familia || null, tema: l.tema || null, origen: l.origen || "panel", desde: "panel", quien: typeof quienAprueba === "function" ? quienAprueba(false) : "" });
    const asis = S.cuenta?.asistente || "tu asistente";
    HOJA.tipo = "leccion-lista";
    abrirHoja(`${cabHoja(`${ico("check")} Aprendido`, `${esc(asis)} ya lo sabe`, "")}
      <div class="lat-cuerpo"><div class="h-bloque"><h4>La lección</h4><p class="p-pq"><b>Cuando</b> ${esc(cuando.replace(/^cuando\s+/i, ""))}<br><b>responde:</b> ${esc(respuesta)}</p></div>
        <p class="c-nota">${r.asistente_propio ? "Quedó guardada en la base de tu marca. El asistente de WhatsApp de esta marca se actualiza con el equipo de Creative Whisper." : `Quedó en su base de conocimiento: la usa desde la próxima conversación.`} La ves y la quitas en «Aprende».</p>
        <div class="h-acc"><button class="btn btn-verde" data-ir-aprende>${ico("aprende")} Ver lo que ha aprendido</button><button class="btn btn-claro" data-cerrar-hoja>Listo</button></div></div>`);
    if (APR.datos) cargarAprende(true);
  } catch (e) { b.disabled = false; falla(CWError.texto(e, "No se pudo guardar. Inténtalo otra vez.")); }
}

// ---------- Pestaña «Aprende» ----------
const APR = { datos: null, cargando: false, error: false };
async function abrirAprende() { pintarAprende(); if (!APR.datos || Date.now() - (APR.t || 0) > 60e3) await cargarAprende(); }
async function cargarAprende(silencio) {
  if (APR.cargando) return; APR.cargando = true; APR.error = false; if (!silencio) pintarAprende();
  try { APR.datos = await llamar({ accion: "aprendizaje", demo: S.demo }); APR.t = Date.now(); } catch (e) { APR.error = true; }
  APR.cargando = false; pintarAprende();
}
const pct = (a, b) => (b ? Math.round(a / b * 100) : 0);
function pasoHtml(p, asis) {
  const cli = p.rol === "cliente", d = cli && p.f ? FAM[p.f] : null;
  return `<div class="av-p ${cli ? "cli" : p.rol === "cuenta" ? "cta" : "bot"}"><span class="av-q"${d ? ` style="--c:${d.c}"` : ""}>${cli ? `${ico(d?.i || "persona")} Cliente${d ? ` · ${esc(d.n)}` : ""}` : p.rol === "cuenta" ? `${ico("persona")} Tu cuenta` : `${ico("robot")} ${esc(asis)}`}</span><p>${esc(p.x)}</p><small>${esc(fechaHora(Date.parse(p.t)))}</small></div>`;
}
function avanceHtml(a, i, asis) {
  const ps = (a.pasos || []).slice(-9), TIT = { compra: "Pasó de interés a intención de compra", promotor: "Pasó de querer comprar a promotor", recuperada: "Una queja que terminó bien" };
  // «Qué funcionó»: la última respuesta (del asistente o de la cuenta) antes de que la persona avanzara.
  let k = -1; for (let j = ps.length - 1; j > 0; j--) if (ps[j].rol === "cliente" && ps[j - 1].rol !== "cliente") { k = j - 1; break; }
  const antes = k > 0 ? [...ps.slice(0, k)].reverse().find((p) => p.rol === "cliente") : null;
  const ens = k >= 0 && ps[k].rol === "asistente" && antes ? guardarAcc({ leccion: { cuando: `escriban algo como «${(antes.x || "").slice(0, 90)}»`, respuesta: (ps[k].x || "").slice(0, 600), ids: ps.filter((p) => p.i).map((p) => p.i), origen: "conversacion" } }) : null;
  return `<article class="avance" data-tipo="${a.tipo}"><header><b>${ico(a.tipo === "compra" ? "carrito" : "corazon")} ${TIT[a.tipo] || "Avanzó"}</b><span>${esc(CANAL[a.canal]?.n ?? a.canal)}${a.demo ? " · ejemplo" : ""}</span></header>
    <div class="av-pasos">${ps.map((p, j) => (j === k ? `<div class="av-ok">${ico("check")} Esto funcionó: después de esta respuesta, la persona avanzó.</div>` : "") + pasoHtml(p, asis)).join("")}</div>
    ${ens != null ? `<button class="btn btn-claro" data-ensenar="${ens}">${ico("aprende")} Que responda así siempre</button>` : ""}</article>`;
}
function modoAutoHtml() {
  const p = S.piloto, asis = S.cuenta?.asistente || "tu asistente";
  if (!p) return `<div class="vacio">El modo automático se activa cuando la cuenta tiene quejas y casos.</div>`;
  const okN = p.comparadas >= 10, okP = (p.pct ?? 0) >= 80, listo = okN && okP;
  const paso = (ok, t, d) => `<li class="${ok ? "ok" : "falta"}">${ico(ok ? "check" : "reloj")}<span><b>${t}</b><small>${d}</small></span></li>`;
  const DEC = { aprobar: "aprobaste", descartar: "no enviaste a nadie", resolver: "lo resolviste", bloquear: "bloqueaste", cancelar: "cancelaste", no_puedo: "no pudo", pasar: "lo pasó" };
  return `<div class="auto ${p.activo ? "on" : ""}">
    <div class="auto-est"><b>${p.activo ? `${ico("robot")} ${esc(asis)} está a cargo` : listo ? `${ico("check")} Listo para activarse` : `${ico("reloj")} Todavía aprendiendo`}</b>
      <span>${p.activo ? `Decide los casos nuevos desde el ${esc(fechaDia(Date.parse(p.desde || Date.now())))}.${p.piloto_hoy ? ` Hoy decidió ${p.piloto_hoy}.` : ""}` : "Hoy tú decides cada caso. Mientras tanto, él dice en silencio qué habría hecho y se compara contigo."}</span>
      <button class="btn ${p.activo ? "btn-claro" : "btn-verde"}" id="btnPiloto2">${p.activo ? `${ico("persona")} Retomar el control` : `${ico("robot")} Poner a ${esc(asis)} a cargo`}</button></div>
    <div class="auto-col"><h4>Qué falta para activarlo</h4><ul class="auto-pasos">
      ${paso(okN, "10 decisiones tuyas para comparar", `Llevas ${fmt(p.comparadas || 0)}. Cada vez que apruebas un caso o decides no enviar a nadie, cuenta una.`)}
      ${paso(okP, "Coincidir contigo en 8 de cada 10", p.comparadas ? `Va en ${p.pct} %: coincidió en ${fmt(p.coincide)} de ${fmt(p.comparadas)}.` : "Todavía no hay decisiones para comparar.")}
      ${paso((p.con_motivo || 0) >= 3, "Tus motivos", `${fmt(p.con_motivo || 0)} de tus ${fmt(p.decisiones || 0)} decisiones llevan motivo. El motivo le enseña el porqué, no solo el qué.`)}</ul>
      ${!listo && !p.activo ? `<p class="c-nota">Puedes ponerlo a cargo antes, pero lo recomendado es esperar a que cumpla los dos primeros.</p>` : ""}</div>
    <div class="auto-col"><h4>Cuánto coincide contigo</h4>
      <div class="auto-pct"><b class="num">${p.comparadas ? p.pct + " %" : "—"}</b><div class="bb"><i style="width:${p.comparadas ? p.pct : 0}%"></i><em style="left:80%"></em></div><small>La raya marca el 80 % recomendado.</small></div>
      ${(p.ultimas || []).filter((u) => u.rol !== "piloto").slice(0, 5).map((u) => `<div class="auto-dec"><span class="tag ${u.coincide === true ? "ok" : u.coincide === false ? "aj" : ""}">${u.coincide === true ? "Coincidió" : u.coincide === false ? "No coincidió" : "Sin comparar"}</span><div><b>${esc(u.resumen || "Caso")}</b><small>Tú ${esc(DEC[u.decision] || u.decision)}${u.motivo ? ` · «${esc(u.motivo)}»` : ""} · ${esc(fechaDia(Date.parse(u.creado)))}</small></div></div>`).join("") || `<div class="vacio">Aquí verás tus últimas decisiones y si él habría hecho lo mismo.</div>`}</div>
    <div class="auto-col"><h4>Qué hace solo cuando está a cargo</h4><ul class="p-lista">
      <li>${ico("check")} <span><b>Aprueba el caso y llama al responsable</b> del área, si está seguro (7 de cada 10 o más).</span></li>
      <li>${ico("check")} <span><b>Seguridad urgente:</b> la aprueba siempre, sin esperar.</span></li>
      <li>${ico("check")} <span><b>Te avisa</b> de cada decisión que toma.</span></li></ul>
      <h4 style="margin-top:12px">Qué no hace solo</h4><ul class="p-lista no">
      <li>${ico("cerrar")} <span><b>No descarta una queja:</b> si cree que no hay que enviar a nadie, te lo propone y tú confirmas.</span></li>
      <li>${ico("cerrar")} <span><b>Si duda o el tema es sensible,</b> te pregunta. También si el mensaje parece querer darle órdenes.</span></li>
      <li>${ico("cerrar")} <span><b>No publica contenido</b> ni responde con datos que no están en tu base.</span></li></ul></div></div>`;
}
function pintarAprende() {
  const el = $("#tAprende"); if (!el || tab !== "aprende") return;
  const d = APR.datos, asis = S.cuenta?.asistente || "tu asistente";
  if (!d) { el.innerHTML = `<div class="caja"><div class="vacio">${APR.error ? `No se pudo cargar. <button class="lnk" data-apr-recargar>Reintentar</button>` : "Leyendo las conversaciones…"}</div></div>`; return; }
  const e = d.embudo || {}, g = d.gustos, hayResp = (d.con_respuestas || 0) > 0;
  const flecha = (a, b, t) => `<div class="emb-f">${ico("flecha")}<b>${fmt(a)} de ${fmt(b)}</b><small>${t}${b ? ` (${pct(a, b)} %)` : ""}</small></div>`;
  el.innerHTML = `
    <div id="entrenarBox"></div>
    <div class="caja apr-cab"><h2><span class="ic">${ico("aprende")}</span>Cómo aprende ${esc(asis)} de cada conversación <span class="d">últimos 60 días · ${fmt(d.conversaciones || 0)} conversaciones</span></h2>
      <p class="f-ayuda">La meta: que quien llega con una duda termine queriendo comprar, y que quien compra termine recomendándote. Aquí ves cuántas conversaciones avanzaron, qué se respondió en ellas y qué le falta saber.</p>
      <div class="embudo">
        <div class="emb-p" style="--c:${FAM.interes.c}"><span>${ico("pregunta")} Interés o neutra</span><b class="num">${fmt(e.base || 0)}</b><small>conversaciones que empezaron con una duda o un saludo</small></div>
        ${flecha(e.a_compra || 0, e.base || 0, "pasaron a querer comprar")}
        <div class="emb-p" style="--c:${FAM.compra.c}"><span>${ico("carrito")} Intención de compra</span><b class="num">${fmt(e.compra || 0)}</b><small>conversaciones con intención de compra</small></div>
        ${flecha(e.a_promotor || 0, e.compra || 0, "terminaron felicitando")}
        <div class="emb-p" style="--c:${FAM.promotor.c}"><span>${ico("corazon")} Promotor</span><b class="num">${fmt(e.promotor || 0)}</b><small>conversaciones que felicitan o recomiendan</small></div>
      </div>
      <p class="c-nota">${ico("megafono")} Quejas que terminaron bien: <b>${fmt(e.recuperadas || 0)} de ${fmt(e.quejas || 0)}</b>. Cada persona cuenta una vez, aunque escriba muchos mensajes.</p></div>
    <div class="apr-dos">
      <div class="caja"><h2><span class="ic">${ico("check")}</span>Qué hizo y qué funcionó</h2>
        ${(d.avances || []).length ? (d.avances || []).map((a, i) => avanceHtml(a, i, asis)).join("") : `<div class="vacio">Todavía ninguna conversación avanzó de una familia a la siguiente en estos 60 días. Cuando pase, aquí verás la conversación y la respuesta que la movió.</div>`}
        ${!hayResp && (d.avances || []).length ? `<p class="c-nota">En estas conversaciones no hay respuestas guardadas (por ejemplo, comentarios que nadie contestó).</p>` : ""}</div>
      <div class="caja"><h2><span class="ic">${ico("lupa")}</span>Dónde se queda la gente</h2>
        <p class="f-ayuda">Preguntas de conversaciones que no llegaron a intención de compra. Una buena respuesta aquí es la que más mueve.</p>
        ${(d.no_avanzo || []).map((x) => { const ms = (x.ids || []).map((i) => S.msgs.get(i)).filter(Boolean);
          const idea = ms.length ? guardarAcc({ idea: ideaDe("pregunta", ms, { pregunta: x.pregunta }) }) : null, lec = guardarAcc({ leccion: { cuando: `pregunten «${x.pregunta}»`, ids: x.ids || [], familia: "interes", tema: x.tema, origen: "pregunta" } });
          return `<div class="noav"><div><b>«${esc(x.pregunta)}»</b><small>${plural(x.personas, "persona", "personas")} · ${plural(x.n, "mensaje", "mensajes")}${x.tema ? ` · ${esc(cap(x.tema))}` : ""}</small></div>
            <div class="noav-acc"><button class="btn btn-lima" data-ensenar="${lec}">${ico("aprende")} Enseñarle esto</button>${idea != null ? `<button class="btn btn-claro" data-pieza="${idea}">${ico("chispa")} Hacer contenido</button>` : ""}</div></div>`; }).join("") || `<div class="vacio">No hay preguntas sin avanzar en este periodo.</div>`}</div>
    </div>
    <div class="caja"><h2><span class="ic">${ico("libro")}</span>Lo que ya aprendió <span class="d">${plural((d.lecciones || []).length, "lección", "lecciones")}</span></h2>
      <div class="apr-tres">
        <div><h4>${ico("aprende")} Lo que tú le enseñaste</h4>
          ${(d.lecciones || []).map((l) => `<div class="lec-f" data-leccion="${l.id}"><p><b>Cuando</b> ${esc(l.cuando)}<br><b>responde:</b> ${esc(l.respuesta)}</p><small>${esc(fechaDia(Date.parse(l.creado)))}${l.por ? ` · ${esc(l.por)}` : ""}${l.n ? ` · salió de ${plural(l.n, "mensaje", "mensajes")}` : ""} · <button class="lnk" data-lec-quitar="${l.id}">Quitar</button></small></div>`).join("")
            || `<div class="vacio">Todavía no le has enseñado nada. Toca una familia en Resumen y elige «Enseñarle esto».</div>`}
          ${d.asistente_propio && (d.lecciones || []).length ? `<p class="c-nota">El asistente de WhatsApp de esta marca se actualiza con el equipo de Creative Whisper.</p>` : ""}</div>
        <div><h4>${ico("chispa")} De lo que apruebas en Contenido</h4>
          ${g && ((g.le_gusta || []).length || (g.evita || []).length) ? `${(g.le_gusta || []).slice(0, 4).map((t) => `<p class="gus si">${ico("check")} <span>${esc(t)}</span></p>`).join("")}${(g.evita || []).slice(0, 3).map((t) => `<p class="gus no">${ico("cerrar")} <span>${esc(t)}</span></p>`).join("")}<small class="c-nota">Sale de ${fmt(g.basado_en || 0)} decisiones tuyas (aprobar, pedir cambio o no aprobar). Lo usa al preparar el contenido.</small>`
            : `<div class="vacio">Cuando apruebes o pidas cambios en varias piezas, aquí verás qué aprendió de tu gusto.</div>`}</div>
        <div><h4>${ico("megafono")} De cómo decides las quejas</h4>
          ${S.piloto?.comparadas ? `<p class="gus si">${ico("check")} <span>Coincide contigo en <b>${fmt(S.piloto.coincide)} de ${fmt(S.piloto.comparadas)}</b> decisiones (${S.piloto.pct} %).</span></p><small class="c-nota">${fmt(S.piloto.con_motivo || 0)} llevan tu motivo. Abajo está el detalle.</small>` : `<div class="vacio">Cada vez que apruebas un caso o decides no enviar a nadie, aprende. Todavía no hay decisiones para comparar.</div>`}</div>
      </div></div>
    <div class="caja" id="modoAuto"><h2><span class="ic">${ico("robot")}</span>Modo automático para quejas y temas sensibles</h2>${modoAutoHtml()}</div>`;
  if (typeof pintarEntrenar === "function") { pintarEntrenar(); if (!ENT.d && !ENT.cargando) cargarEntrenar(true); }
  const b = $("#btnPiloto2");
  if (b) b.onclick = async () => { const p = S.piloto, activo = !p.activo;
    if (activo && !b.dataset.seguro) { b.dataset.seguro = "1"; b.textContent = `¿Seguro? ${asis} decidirá los casos nuevos. Toca otra vez`; return; }
    b.disabled = true;
    try { S.piloto = await app({ accion: "piloto", activo }); pintarPiloto(); pintarAprende(); toastTxt(activo ? `${asis} quedó a cargo` : "Retomaste el control"); }
    catch (e) { toastTxt(CWError.texto(e, "No se pudo cambiar. Inténtalo otra vez.")); b.disabled = false; } };
}
async function quitarLeccion(id, b) {
  if (!b.dataset.seguro) { b.dataset.seguro = "1"; b.textContent = "¿Quitarla? Toca otra vez"; return; }
  b.disabled = true;
  try { await llamar({ accion: "leccion_archivar", id }); toastTxt("Lección quitada"); await cargarAprende(true); } catch (e) { toastTxt(CWError.texto(e, "No se pudo quitar. Inténtalo otra vez.")); b.disabled = false; }
}

document.addEventListener("click", (e) => {
  const t = e.target;
  const id = t.closest("[data-idea]"); if (id && IDEAS[id.dataset.idea]) { e.stopPropagation(); abrirPieza({ idea: IDEAS[id.dataset.idea] }); return; }
  const pz = t.closest("[data-pieza]"); if (pz && ACC.has(Number(pz.dataset.pieza))) { e.stopPropagation(); abrirPieza(ACC.get(Number(pz.dataset.pieza))); return; }
  const en = t.closest("[data-ensenar]"); if (en && ACC.has(Number(en.dataset.ensenar))) { e.stopPropagation(); abrirLeccion(ACC.get(Number(en.dataset.ensenar))); return; }
  const pf = t.closest("[data-pzfmt]"); if (pf && HOJA.tipo === "pieza") { elegirFormato(pf); return; }
  if (t.closest("#pzOk")) { prepararPieza(); return; }
  const ab = t.closest("#autoBtn"); if (ab) { cambiarAuto(ab, { activo: !S.sent?.auto?.activo, max_dia: Number($("#autoMax")?.value) || 3 }); return; }
  if (t.closest("#lecSugerir")) { sugerirLeccion(); return; }
  if (t.closest("[data-ir-contenido]")) { cerrarHoja(); irA("contenido"); return; }
  if (t.closest("[data-ir-aprende]")) { cerrarHoja(); irA("aprende"); return; }
  if (t.closest("[data-apr-recargar]")) { cargarAprende(); return; }
  const q = t.closest("[data-lec-quitar]"); if (q) { quitarLeccion(Number(q.dataset.lecQuitar), q); return; }
}, true);
document.addEventListener("submit", (e) => { if (e.target.id === "lecForm") { e.preventDefault(); guardarLeccion(); } }, true);
document.addEventListener("change", (e) => { if (e.target.id === "autoMax" && S.sent?.auto) cambiarAuto(e.target, { max_dia: Number(e.target.value) || 3 }); }, true);

/* Oficina · Acuerdo de confidencialidad de las demos (10-dic-2026 · T1). Archivo aparte para no tocar pintarClientes ni pintarPara:
   se engancha mirando #cuerpo.
   - Clientes → una cuenta en modo demo (la que tiene «Preparar la demo»): un bloque «Acuerdo de la demo» con
       · el texto publicado en /acuerdo-demo/ (versión y huella SHA-256 del texto en español y en inglés): «Aprobar el texto»
         y, ya aprobado, «Ya lo revisó el abogado» (la página deja de decir «borrador para revisión de abogado»);
       · el interruptor «Pedir el acuerdo al entrar» (la base no deja encenderlo sin texto aprobado y sin dominios);
       · los dominios (o correos completos) permitidos;
       · quién entró: correo, fecha, enlace (número y persona) y versión.
   - Para ti: las tarjetas «Entró a la demo de …» (tarjeta.aviso = 'acuerdo_demo') llevan un solo botón «Visto», que las cierra
     sin pedir trabajo a ningún agente.
   Todo va por la base con la sesión de la oficina (funciones demo_acuerdo_*, que exigen es_admin()). Lo que escribieron los
   visitantes (correo, navegador) se muestra escapado: son datos. */
(() => {
  "use strict";
  if (typeof sb === "undefined" || typeof esc !== "function") return;
  try { NOMBRES.acuerdo_demo = "Acuerdo de la demo"; } catch (e) { /* sin nombres */ }
  const cuerpo = document.getElementById("cuerpo"); if (!cuerpo) return;
  const aviso = (m) => { try { toast(m); } catch (e) { alert(m); } };
  const cuando = (f) => { if (!f) return "—"; try { return new Date(f).toLocaleString("es-EC", { timeZone: "America/Guayaquil", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }); } catch (e) { return String(f); } };
  const navegador = (a) => { const s = String(a || ""); const n = /Edg\//.test(s) ? "Edge" : /OPR\//.test(s) ? "Opera" : /Chrome\//.test(s) ? "Chrome" : /Firefox\//.test(s) ? "Firefox" : /Safari\//.test(s) ? "Safari" : "";
    const so = /iPhone|iPad/.test(s) ? "iPhone/iPad" : /Android/.test(s) ? "Android" : /Windows/.test(s) ? "Windows" : /Mac OS X/.test(s) ? "Mac" : /Linux/.test(s) ? "Linux" : ""; return [n, so].filter(Boolean).join(" · ") || "—"; };

  async function huella(texto) {
    const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(texto));
    return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
  }
  // El texto publicado: el contenido de #acuerdo con los espacios juntados. Si cambia una palabra, cambia la huella.
  async function textoPublicado() {
    const leer = async (ruta) => {
      const r = await fetch(new URL(ruta, location.href).href, { cache: "no-cache", credentials: "omit" });
      if (!r.ok) throw new Error(`${ruta}: HTTP ${r.status}`);
      const a = new DOMParser().parseFromString(await r.text(), "text/html").getElementById("acuerdo");
      if (!a) throw new Error(`${ruta}: sin el texto del acuerdo`);
      return { version: Number(a.dataset.version) || 0, huella: await huella(a.textContent.replace(/\s+/g, " ").trim()) };
    };
    const [es, en] = await Promise.all([leer("../acuerdo-demo/"), leer("../acuerdo-demo/en/")]);
    return { es, en, version: es.version === en.version ? es.version : 0 };
  }
  const llamar = async (fn, args) => { const { data, error } = await sb.rpc(fn, args); if (error) throw new Error(error.message || String(error)); return data; };

  function bloque(id) {
    return `<details data-acuerdo-demo="${esc(id)}" style="margin:10px 0"><summary style="cursor:pointer;font-weight:700">Acuerdo de la demo <span class="sub" data-ad-chip="${esc(id)}"></span></summary><div data-ad-de="${esc(id)}" class="sub" style="margin-top:8px">Cargando…</div></details>`;
  }
  async function pintar(id) {
    const el = cuerpo.querySelector(`[data-ad-de="${CSS.escape(id)}"]`); if (!el) return;
    el.textContent = "Cargando…";
    let d, pub = null, errPub = "";
    try { d = await llamar("demo_acuerdo_oficina", { p_empresa: id }); }
    catch (x) { el.textContent = /demo_acuerdo_oficina|function|404|schema cache/i.test(x.message) ? "El acuerdo todavía no está instalado en la base (falta aplicar la migración T1)." : "No se pudo cargar: " + x.message; return; }
    try { pub = await textoPublicado(); } catch (x) { errPub = x.message; }
    const textos = d.textos || [], vig = textos[0] || null;
    const apr = pub && pub.version ? textos.find((t) => t.version === pub.version) : null;
    const igual = apr && apr.huella_es === pub.es.huella && apr.huella_en === pub.en.huella;
    const chip = cuerpo.querySelector(`[data-ad-chip="${CSS.escape(id)}"]`); if (chip) chip.textContent = d.acuerdo ? "· se pide al entrar" : "· apagado";
    const textoHtml = !pub ? `<div>No pude leer el texto publicado: ${esc(errPub)}</div>`
      : !pub.version ? `<div><b>El texto en español y el de inglés tienen versiones distintas.</b> Iguálelas antes de aprobar.</div>`
      : apr && !igual ? `<div><b>El texto publicado (v${pub.version}) cambió desde que lo aprobó.</b> Publique el cambio con un número de versión nuevo y apruébelo otra vez.</div>`
      : apr ? `<div>Texto v${apr.version}: aprobado por ${esc(apr.aprobado_por)} el ${esc(cuando(apr.aprobado_en))} · ${apr.revision_legal ? `revisado por abogado (${esc(cuando(apr.revision_legal_en))})` : "<b>borrador para revisión de abogado</b>"}</div>`
      : `<div>Texto publicado: v${pub.version} · <b>sin aprobar</b>${vig ? ` (la vigente sigue siendo la v${vig.version})` : ""}.</div>`;
    const puedeEncender = !!vig && (d.dominios || []).length > 0 && d.modo_demo;
    const filas = (d.aceptaciones || []).map((a) => `<tr><td>${esc(a.correo)}</td><td>${esc(cuando(a.creado))}</td><td>#${esc(a.enlace_id ?? "—")}${a.persona ? " · " + esc(a.persona) : ""}</td><td>v${esc(a.version)}</td><td>${esc(navegador(a.agente))}</td></tr>`).join("");
    el.innerHTML = `${textoHtml}
      <div class="acciones">
        <a class="btn" href="../acuerdo-demo/" target="_blank" rel="noopener">Leer el texto</a>
        ${pub && pub.version && !apr ? `<button class="btn" data-ad="aprobar" data-id="${esc(id)}" data-v="${pub.version}" data-es="${esc(pub.es.huella)}" data-en="${esc(pub.en.huella)}">Aprobar el texto v${pub.version}</button>` : ""}
        ${apr && igual && !apr.revision_legal ? `<button class="btn" data-ad="legal" data-id="${esc(id)}" data-v="${apr.version}">Ya lo revisó el abogado</button>` : ""}
      </div>
      <label class="chk" style="margin-top:10px"><input type="checkbox" data-ad="interruptor" data-id="${esc(id)}" ${d.acuerdo ? "checked" : ""} ${!d.acuerdo && !puedeEncender ? "disabled" : ""}> <b>Pedir el acuerdo al entrar</b></label>
      <div class="sub">${d.acuerdo ? "Encendido: quien abre un enlace de esta cuenta escribe el correo de su empresa y acepta antes de ver nada." : !vig ? "Apagado. Para encenderlo, primero apruebe el texto." : !(d.dominios || []).length ? "Apagado. Para encenderlo, primero agregue los dominios permitidos." : "Apagado."}</div>
      <div class="fila2" style="margin-top:10px;flex-wrap:wrap"><input class="salud-in" style="flex:1 1 260px" maxlength="900" data-ad-dominios="${esc(id)}" value="${esc((d.dominios || []).join(", "))}" placeholder="empresa.com, otra.com o persona@correo.com" aria-label="Dominios o correos permitidos"><button class="btn" style="flex:0 0 auto" data-ad="dominios" data-id="${esc(id)}">Guardar dominios</button></div>
      <div class="sub">Dominios (o correos completos) con los que se puede entrar, separados por comas. Un correo de otro dominio ve «Use el correo de su empresa».</div>
      <div style="margin-top:12px"><b>Quién entró</b> ${d.total ? `(${d.total})` : ""}</div>
      ${filas ? `<div style="overflow-x:auto"><table class="salud-tabla"><tr><th style="text-align:left">Correo</th><th style="text-align:left">Fecha</th><th style="text-align:left">Enlace</th><th style="text-align:left">Versión</th><th style="text-align:left">Navegador</th></tr>${filas}</table></div>` : `<div>Nadie todavía.</div>`}`;
  }

  // Engancha el bloque en cada cuenta en modo demo (la que tiene el botón «Borrar pruebas»), en el celular y en la computadora.
  function enganchar() {
    for (const b of cuerpo.querySelectorAll("button[data-limpiar]")) {
      const id = b.dataset.limpiar, cont = b.closest(".card.cli") || b.closest(".esc-det") || b.parentElement;
      if (!id || !cont || cont.querySelector(`[data-acuerdo-demo="${CSS.escape(id)}"]`)) continue;
      const ancla = b.closest("details") || b.closest(".acciones") || b;
      ancla.insertAdjacentHTML("afterend", bloque(id));
    }
    // Para ti: las tarjetas de aviso del acuerdo llevan solo «Visto».
    let lista = []; try { lista = pend; } catch (e) { lista = []; }
    for (const card of cuerpo.querySelectorAll(".card[data-id]:not([data-ad-tarjeta])")) {
      const t = (lista || []).find((x) => x.id === Number(card.dataset.id));
      if (!t || t.tarjeta?.aviso !== "acuerdo_demo") continue;
      card.dataset.adTarjeta = "1";
      card.querySelector("textarea.com")?.setAttribute("hidden", "");
      const acc = card.querySelector(".acciones"); if (acc) acc.innerHTML = `<button class="btn pri" data-ad-visto="${t.id}">Visto</button>`;
    }
  }
  let pendiente = false;
  new MutationObserver(() => { if (pendiente) return; pendiente = true; queueMicrotask(() => { pendiente = false; enganchar(); }); }).observe(cuerpo, { childList: true, subtree: true });
  enganchar();

  document.addEventListener("toggle", (e) => { const d = e.target; if (d instanceof HTMLDetailsElement && d.open && d.dataset.acuerdoDemo) pintar(d.dataset.acuerdoDemo); }, true);

  cuerpo.addEventListener("click", async (e) => {
    const v = e.target.closest("button[data-ad-visto]");
    if (v) {
      e.stopPropagation(); v.disabled = true; const id = Number(v.dataset.adVisto);
      const { error } = await sb.from("tablero_agentes").update({ estado: "hecho" }).eq("id", id);
      if (error) { aviso("No se pudo guardar: " + error.message); v.disabled = false; return; }
      try { pend = pend.filter((x) => x.id !== id); pintarPara(); contador(); } catch (x) { v.closest(".card")?.remove(); }
      return;
    }
    const b = e.target.closest("button[data-ad]"); if (!b) return;
    e.stopPropagation(); const id = b.dataset.id, a = b.dataset.ad; b.disabled = true;
    try {
      if (a === "aprobar") {
        if (!confirm(`¿Aprueba el texto v${b.dataset.v} del acuerdo de la demo, tal como está publicado en creativewhisper.net/acuerdo-demo/ (español e inglés)? La página seguirá diciendo «borrador para revisión de abogado» hasta que marque que lo revisó.`)) return;
        await llamar("demo_acuerdo_texto_aprobar", { p_version: Number(b.dataset.v), p_huella_es: b.dataset.es, p_huella_en: b.dataset.en }); aviso("Texto aprobado");
      }
      if (a === "legal") { if (!confirm("¿El abogado ya revisó esta versión? La página dejará de decir «borrador para revisión de abogado».")) return; await llamar("demo_acuerdo_texto_revision_legal", { p_version: Number(b.dataset.v) }); aviso("Marcado como revisado"); }
      if (a === "dominios") {
        const lista = (cuerpo.querySelector(`[data-ad-dominios="${CSS.escape(id)}"]`)?.value || "").split(/[,;\s]+/).map((x) => x.trim()).filter(Boolean);
        await llamar("demo_acuerdo_ajustes", { p_empresa: id, p_dominios: lista }); aviso("Dominios guardados");
      }
      await pintar(id);
    } catch (x) { aviso("No se pudo: " + x.message); }
    finally { b.disabled = false; }
  }, true);
  cuerpo.addEventListener("change", async (e) => {
    const c = e.target.closest("input[data-ad='interruptor']"); if (!c) return;
    e.stopPropagation(); const id = c.dataset.id;
    if (c.checked && !confirm("Desde ahora, quien abra un enlace de esta cuenta tendrá que escribir el correo de su empresa y aceptar el acuerdo antes de ver la demo. ¿Encender?")) { c.checked = false; return; }
    try { await llamar("demo_acuerdo_ajustes", { p_empresa: id, p_acuerdo: c.checked }); aviso(c.checked ? "Se pide el acuerdo al entrar" : "Acuerdo apagado"); }
    catch (x) { aviso("No se pudo: " + x.message); c.checked = !c.checked; }
    pintar(id);
  }, true);
})();

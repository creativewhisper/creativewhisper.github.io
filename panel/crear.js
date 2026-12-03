/* «Crear un post» de Studio (2-dic-2026, pedido de Matías). La persona escribe qué quiere publicar y sube sus fotos o un
   video, y elige cómo se arma:
     · Con su material tal cual: su foto (post), sus fotos (carrusel, hasta 10) o su video (reel). El texto lo escribe la IA
       con el tono y los datos de la marca.
     · Imagen nueva con su producto real: sus fotos solo orientan el estilo (solo si la cuenta tiene esa función).
   Los archivos se suben a «Archivos» de la cuenta con las mismas llamadas de siempre (archivo_subir / archivo_url); el post
   lo arma mercado-cliente y queda en «Aprobar»: nada se publica sin aprobación. Usa los ayudantes de app.js. */
"use strict";
const Crear = (() => {
  const API_C = () => SUPABASE_URL + "/functions/v1/mercado-cliente";
  let OP = null, sel = [], desc = "", modo = "propio", producto = null, subiendo = false, armando = null, aviso = null;
  async function mc(cuerpo, otra = true) {
    if (!panelTok) panelTok = D.inicio?.panel?.token || (await api("panel_token")).token;
    const r = await fetch(API_C(), { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ token: panelTok, idioma: CWIdioma.idioma, ...cuerpo }) }); const j = await r.json().catch(() => ({}));
    if (r.status === 401 && otra) { panelTok = null; return mc(cuerpo, false); }
    if (!r.ok) throw Object.assign(new Error(j.error || t("No se pudo completar.", "It could not be completed.")), { status: r.status, json: j });
    return j;
  }
  async function cargar() { try { OP = await mc({ accion: "crear_opciones" }); window.ponerCreditos?.(OP.creditos); } catch (x) { OP = { ia: false, productos: [], max_fotos: 10, error: x.message }; } if (!producto) producto = OP.productos?.[0]?.id ?? null; }
  const hayVideo = () => sel.some((x) => x.video);

  // La portada de un video: un cuadro del segundo 0,5 (o del inicio), en JPEG.
  function portadaDe(f) {
    return new Promise((ok, mal) => {
      const v = document.createElement("video"), u = URL.createObjectURL(f); let hecho = false;
      const fin = (e) => { if (hecho) return; hecho = true; URL.revokeObjectURL(u); e ? mal(e) : null; };
      v.muted = true; v.playsInline = true; v.preload = "auto"; v.src = u;
      v.onloadeddata = () => { try { v.currentTime = Math.min(0.5, (v.duration || 1) / 2); } catch (e) { fin(e); } };
      v.onseeked = () => { try { const k = Math.min(1, 1080 / (v.videoWidth || 1080)), c = document.createElement("canvas"); c.width = Math.round((v.videoWidth || 1080) * k); c.height = Math.round((v.videoHeight || 1920) * k);
        c.getContext("2d").drawImage(v, 0, 0, c.width, c.height); c.toBlob((b) => { fin(); b ? ok(new File([b], "portada.jpg", { type: "image/jpeg" })) : mal(new Error("sin portada")); }, "image/jpeg", 0.88); } catch (e) { fin(e); } };
      v.onerror = () => fin(new Error(t("No se pudo leer el video.", "The video could not be read.")));
      setTimeout(() => fin(new Error(t("El video tardó demasiado en abrir.", "The video took too long to open."))), 20000);
    });
  }
  async function subirFoto(f) { const a = await CWImagenes.archivo(f); const r = await api("archivo_subir", { nombre: f.name, datos: a.datos, tipo: "foto" }); return { id: r.id, vista: a.datos }; }
  async function subirVideo(f) {
    const u = await api("archivo_url", { nombre: f.name, mime: f.type, bytes: f.size });
    const up = await sb.storage.from(u.bucket).uploadToSignedUrl(u.ruta, u.token, f, { contentType: f.type });
    if (up.error) { await api("archivo_borrar", { id: u.id }).catch(() => {}); throw new Error(t("La subida se interrumpió. Inténtalo otra vez.", "The upload was interrupted. Please try again.")); }
    await api("archivo_confirmar", { id: u.id }); return u.id;
  }
  async function agregar(lista) {
    const fs = [...lista]; if (!fs.length) return;
    const vids = fs.filter((f) => /^video\//.test(f.type)), fotos = fs.filter((f) => /^image\/(jpeg|png|webp)$/.test(f.type));
    if (fs.length !== vids.length + fotos.length) toast(t("Solo fotos JPG, PNG o WebP, o un video MP4, MOV o WebM.", "Only JPG, PNG or WebP photos, or an MP4, MOV or WebM video."));
    if (vids.length && (vids.length > 1 || fotos.length || sel.length)) return toast(t("Un post lleva fotos o un solo video. Quita lo que tienes para usar un video.", "A post has photos or a single video. Remove what you have to use a video."));
    if (hayVideo() && fotos.length) return toast(t("Ya tienes un video: quítalo para usar fotos.", "You already have a video: remove it to use photos."));
    const max = OP?.max_fotos || 10; if (sel.length + fotos.length > max) return toast(t(`Hasta ${max} fotos por post.`, `Up to ${max} photos per post.`));
    subiendo = true; guarda(); pintar();
    try {
      if (vids.length) {
        const f = vids[0], cap = await portadaDe(f), [vid, por] = await Promise.all([subirVideo(f), subirFoto(cap)]);
        sel.push({ id: vid, video: true, portada: por.id, vista: por.vista, nombre: f.name });
      } else for (const f of fotos) { const r = await subirFoto(f); sel.push({ id: r.id, vista: r.vista, nombre: f.name }); guarda(); pintar(); }
    } catch (x) { toast(x.json?.limite ? x.message : x.message || t("No se pudo subir.", "Upload failed.")); }
    subiendo = false; pintar();
  }
  const guarda = () => { if ($("#crDesc")) desc = $("#crDesc").value; const m = $('input[name="crModo"]:checked'); if (m) modo = m.value; if ($("#crProd")) producto = Number($("#crProd").value) || null; };

  function vista() {
    if (!puede()) return marco("crear", `<div class="cab"><div><h1>${t("Crear un post", "Create a post")}</h1></div></div><div class="vacio">${t("Tu acceso es solo de lectura. Pídele a quien administra la cuenta que cree el post.", "Your access is read-only. Ask whoever manages the account to create the post.")}</div>`);
    const ia = !!OP?.ia, tar = OP?.tarifa || {}, credIA = Number(tar.pieza || 3) + Number(tar.imagen_ia || 2);
    // Créditos (2-dic): la imagen nueva dice su costo y, si no alcanza, el botón lleva a «Mejorar plan».
    const al = window.alcanza ? window.alcanza(credIA) : { ok: true, restantes: null }, iaSinCred = ia && !al.ok;
    const fichas = sel.map((x, i) => `<figure class="cr-f">${x.vista ? `<img src="${esc(x.vista)}" alt="">` : ""}${x.video ? `<span class="cr-v" aria-hidden="true">▶</span>` : ""}<button type="button" data-quitar="${i}" aria-label="${t("Quitar", "Remove")}">×</button></figure>`).join("");
    const armandoTx = armando ? `<div class="aviso info"><span class="cargando"></span>${t("Armando tu imagen con tu producto. Puede tardar un par de minutos; puedes seguir en otra pantalla, la verás en «Aprobar».", "Building your image with your product. It can take a couple of minutes; you can keep working elsewhere, you'll see it in “Approve”.")}</div>` : "";
    return marco("crear", `<div class="cab"><div><span class="mono">${t("Tú dices qué, nosotros lo armamos", "You say what, we build it")}</span><h1>${t("Crear un post", "Create a post")}</h1></div></div>
      ${armandoTx}${aviso ? `<div class="aviso ${aviso.ok ? "ok" : "mal"}">${esc(aviso.texto)}${aviso.revision ? vRevisionCr(aviso) : ""}</div>` : ""}
      <div class="tarjeta cr">
        <label for="crDesc"><b>${t("¿Qué quieres publicar?", "What do you want to post?")}</b></label>
        <textarea id="crDesc" rows="4" maxlength="1200" placeholder="${t("Ej.: Este viernes lanzamos el sabor maracuyá. Algo fresco, que invite a probarlo.", "E.g.: This Friday we launch the passion fruit flavour. Something fresh that invites people to try it.")}">${esc(desc)}</textarea>
        <div class="cr-tit"><b>${t("Tus fotos o tu video", "Your photos or video")}</b><span class="ayuda">${t("Hasta 10 fotos, o un video.", "Up to 10 photos, or one video.")}</span></div>
        <div class="cr-medios">${fichas}<button type="button" class="cr-mas" id="crElegir" ${subiendo || armando ? "disabled" : ""}>${subiendo ? `<span class="cargando"></span>${t("Subiendo…", "Uploading…")}` : `＋ ${t("Fotos o video", "Photos or video")}`}</button></div>
        <input type="file" id="crArchivos" accept="image/jpeg,image/png,image/webp,video/mp4,video/quicktime,video/webm" multiple hidden>
        <fieldset class="cr-modo"><legend><b>${t("¿Cómo lo armamos?", "How should we build it?")}</b></legend>
          <label class="${modo === "propio" ? "on" : ""}"><input type="radio" name="crModo" value="propio" ${modo === "propio" ? "checked" : ""}><span><b>${t("Con mi material tal cual", "With my own material as is")}</b><small>${t("Tu foto, tus fotos en carrusel o tu video como reel, con el texto en el tono de tu marca.", "Your photo, your photos as a carousel or your video as a reel, with the caption in your brand's tone.")}</small></span></label>
          <label class="${modo === "ia" ? "on" : ""} ${ia ? "" : "no"}"><input type="radio" name="crModo" value="ia" ${modo === "ia" ? "checked" : ""} ${ia ? "" : "disabled"}><span><b>${t("Imagen nueva con mi producto", "New image with my product")}</b><small>${ia ? t(`Hacemos una imagen nueva con tu producto real; tus fotos solo guían el estilo. Usa ${credIA} créditos${al.restantes != null ? ` (te quedan ${al.restantes})` : ""}.`, `We make a new image with your real product; your photos only guide the style. Uses ${credIA} credits${al.restantes != null ? ` (${al.restantes} left)` : ""}.`) : t("Tu plan todavía no incluye imágenes nuevas con tu producto.", "Your plan does not include new images with your product yet.")}</small></span></label>
        </fieldset>
        ${modo === "ia" && ia ? (OP.productos || []).length ? `<label for="crProd">${t("Producto", "Product")}</label><select id="crProd">${OP.productos.map((p) => `<option value="${Number(p.id)}" ${Number(p.id) === producto ? "selected" : ""}>${esc(p.nombre || t("Producto", "Product"))}</option>`).join("")}</select>` : `<p class="aviso info">${t("Primero sube tu producto con fondo transparente en «Tu marca».", "First upload your product with a transparent background in “Your brand”.")} <a href="#/marca">${t("Ir a Tu marca", "Go to Your brand")}</a></p>` : ""}
        <div class="acciones" style="margin-top:16px">${modo === "ia" && iaSinCred ? `<a class="btn pri" href="../cuenta/#plan">⬆ ${t("Mejorar plan para crear con imagen nueva", "Upgrade to create with a new image")}</a><span class="ayuda">${t(`Usa ${credIA} créditos y te quedan ${al.restantes}.`, `Uses ${credIA} credits and you have ${al.restantes} left.`)}</span>` : `<button class="btn pri" id="crCrear" type="button" ${subiendo || armando ? "disabled" : ""}>${t("Crear el post", "Create the post")}${modo === "ia" && ia ? ` · ${credIA} ${t("créditos", "credits")}` : ""}</button>`}</div>
        <p class="ayuda">${t("Queda en «Aprobar»: nada se publica sin que lo apruebes.", "It goes to “Approve”: nothing is published until you approve it.")}</p>
      </div>${vPorRevisar()}`);
  }
  function pintar() { if ((location.hash || "").indexOf("#/crear") !== 0) return; const a = $("#app"); if (!a) return; if (window.ponerHtml) window.ponerHtml(a, vista(), true); else a.innerHTML = vista(); enlazar(); }
  // Lo que no pasó el control (3-dic): la imagen, por qué, qué hacer para que salga mejor, y la persona decide si va igual.
  const NOTA_CR = () => ({ forma: t("Forma", "Shape"), etiqueta: t("Etiqueta", "Label"), logo: "Logo", color: "Color", escena: t("Escena", "Scene"), integracion: t("Integración", "Blending") });
  function vRevisionCr(a) {
    const r = a.revision, n = Object.entries(r.notas || {});
    return `<div class="cr-rev">${r.url ? `<a href="${esc(r.url)}" target="_blank" rel="noopener noreferrer"><img src="${esc(r.url)}" alt="${esc(t("La imagen que no pasó", "The image that did not pass"))}"></a>` : ""}<div>
      <b>${t("Por qué no pasó", "Why it did not pass")}</b>${r.motivo ? `<p>${esc(r.motivo)}</p>` : ""}${n.length ? `<p class="mono">${n.map(([k, v]) => `${esc(NOTA_CR()[k] || k)} ${Number(v)}/10`).join(" · ")}</p>` : ""}
      ${(r.consejos || []).length ? `<b>${t("Para que salga mejor", "To get a better result")}</b><ul>${r.consejos.map((c) => `<li>${esc(c)}</li>`).join("")}</ul>` : ""}
      ${a.revisable && puede() ? `<div class="cr-rev-b"><button class="btn chico pri" type="button" data-cr-usar="${Number(a.imagen)}">${t("Usarla igual", "Use it anyway")}</button><button class="btn chico" type="button" data-cr-quitar="${Number(a.imagen)}">${t("Descartar", "Discard")}</button></div><p class="ayuda">${t("Si la usas, pasa a «Aprobar» y se cobra como cualquier imagen. Igual no se publica sin tu aprobación.", "If you use it, it goes to Approve and is charged like any image. It is still not published without your approval.")}</p>` : ""}</div></div>`;
  }
  // (3-dic) Lo que el control no aprobó en los últimos 7 días queda aquí, con su imagen y su motivo: no se pierde al recargar.
  function vPorRevisar() {
    const l = (OP?.por_revisar || []).filter((x) => x.id !== aviso?.imagen);
    if (!l.length) return "";
    return `<div class="tarjeta" style="margin-top:14px"><h3 style="font-size:22px">${t("Lo que no pasó el control de calidad", "What did not pass the quality check")}</h3><p class="ayuda">${t("Mírala, lee por qué y decide si va igual. Nada se cobra hasta que la uses.", "Look at it, read why and decide if it goes anyway. Nothing is charged until you use it.")}</p>
      ${l.map((x) => `<div class="cr-pr">${x.titulo || x.descripcion ? `<b>${esc(x.titulo || "")}</b>${x.descripcion ? ` <span class="ayuda">«${esc(x.descripcion)}»</span>` : ""}` : ""}${vRevisionCr({ revision: x.revision, revisable: true, imagen: x.id })}</div>`).join("")}</div>`;
  }
  async function esperar(id) {
    armando = id; pintar();
    for (let i = 0; i < 60 && armando === id; i++) {
      await new Promise((ok) => setTimeout(ok, 5000));
      let r; try { r = await mc({ accion: "crear_estado", imagen: id }); } catch (x) { continue; }
      if (r.estado === "en_cola") { armando = null; sel = []; desc = ""; D.posts = null; toast(t("Tu post está listo en «Aprobar».", "Your post is ready in “Approve”.")); if ((location.hash || "").indexOf("#/crear") === 0) { pzSel = r.post; ir("#/aprobar"); } return; }
      if (r.estado === "descartada" || r.estado === "error") { armando = null; aviso = { ok: false, texto: r.motivo || t("No se pudo hacer la imagen.", "The image could not be made."), revision: r.revision || null, revisable: !!r.revisable, imagen: r.imagen || id }; pintar(); return; }
    }
    if (armando === id) { armando = null; aviso = { ok: true, texto: t("Sigue armándose. La verás en «Aprobar» cuando esté lista.", "Still building. You'll see it in “Approve” when it's ready.") }; pintar(); }
  }
  function enlazar() {
    const fuera = (id) => { if (OP?.por_revisar) OP.por_revisar = OP.por_revisar.filter((x) => x.id !== id); if (aviso?.imagen === id) aviso = null; };
    $$("[data-cr-usar]").forEach((bu) => (bu.onclick = async () => { const id = Number(bu.dataset.crUsar); bu.disabled = true; try { const r = await mc({ accion: "revisar_descartada", id, decision: "usar" }); window.ponerCreditos?.(r.creditos); fuera(id); esperar(id); } catch (x) { bu.disabled = false; toast(x.message); } }));
    $$("[data-cr-quitar]").forEach((bq) => (bq.onclick = async () => { const id = Number(bq.dataset.crQuitar); try { await mc({ accion: "revisar_descartada", id, decision: "descartar" }); } catch (x) { /* ya no se podía revisar */ } fuera(id); toast(t("Descartada.", "Discarded.")); pintar(); }));
    if (!$("#crCrear")) return;
    $("#crDesc").oninput = () => { desc = $("#crDesc").value; };
    $("#crElegir").onclick = () => $("#crArchivos").click();
    $("#crArchivos").onchange = (e) => { const fs = e.target.files; agregar(fs).finally(() => { e.target.value = ""; }); };
    $$('input[name="crModo"]').forEach((r) => (r.onchange = () => { guarda(); aviso = null; pintar(); }));
    $$("[data-quitar]").forEach((b) => (b.onclick = () => { guarda(); const x = sel.splice(Number(b.dataset.quitar), 1)[0]; if (x) { api("archivo_borrar", { id: x.id }).catch(() => {}); if (x.portada) api("archivo_borrar", { id: x.portada }).catch(() => {}); } pintar(); }));
    $("#crCrear").onclick = async () => {
      guarda(); aviso = null;
      if (desc.replace(/\s/g, "").length < 8) { aviso = { ok: false, texto: t("Cuéntanos un poco más de lo que quieres publicar.", "Tell us a bit more about what you want to post.") }; return pintar(); }
      if (modo === "propio" && !sel.length) { aviso = { ok: false, texto: t("Sube al menos una foto o un video, o elige «Imagen nueva con mi producto».", "Upload at least one photo or a video, or choose “New image with my product”.") }; return pintar(); }
      // La imagen nueva necesita ver la foto del producto: si la cuenta no dio el permiso, se pide aquí (antes de gastar).
      if (modo === "ia" && OP?.permiso_fotos === false) {
        const v = await window.preguntar({ titulo: t("Permite usar la foto de tu producto", "Allow using your product photo"), cuerpo: `<p>${t("Para una imagen nueva con tu producto, la IA necesita ver la foto recortada de tu producto. Se la enviamos a nuestro proveedor de imágenes (Higgsfield), que puede usarla para mejorar sus modelos. Puedes apagarlo cuando quieras en Tu marca.", "For a new image with your product, the AI needs to see the cut-out photo of your product. We send it to our image provider (Higgsfield), which may use it to improve its models. You can turn it off anytime in Your brand.")}</p>`,
          botones: [{ texto: t("Ahora no", "Not now"), valor: "cancelar" }, { texto: t("Permitir y seguir", "Allow and continue"), valor: "si", pri: true }] });
        if (v !== "si") return;
        try { await api("fotos_permiso", { permitir: true }); OP.permiso_fotos = true; } catch (x) { aviso = { ok: false, texto: x.message }; return pintar(); }
      }
      const medios = sel.flatMap((x) => (x.video ? [x.id, x.portada] : [x.id]));
      const fin = ocupado($("#crCrear"), modo === "ia" ? t("Empezando…", "Starting…") : t("Escribiendo el texto…", "Writing the caption…"));
      try {
        const r = await mc({ accion: "crear_post", descripcion: desc, modo, medios, producto });
        if (r.imagen) { sel = []; desc = ""; window.refrescarCreditos?.(); esperar(r.imagen); return; }
        sel = []; desc = ""; D.posts = null; pzSel = r.post || null; toast(t("Listo: tu post quedó en «Aprobar».", "Done: your post is in “Approve”.")); ir("#/aprobar");
      } catch (x) { fin(); aviso = { ok: false, texto: x.message }; pintar(); }
    };
  }
  return { cargar, vista, enlazar };
})();

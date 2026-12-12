/* «Crear un post» de Studio (2-dic-2026, pedido de Matías). La persona escribe qué quiere publicar y sube sus fotos o un
   video, y elige cómo se arma:
     · Con su material tal cual: su foto (post), sus fotos (carrusel, hasta 10) o su video (reel). El texto lo escribe la IA
       con el tono y los datos de la marca.
     · Imagen nueva con su producto real: sus fotos solo orientan el estilo (solo si la cuenta tiene esa función).
   Los archivos se suben a «Archivos» de la cuenta con las mismas llamadas de siempre (archivo_subir / archivo_url); el post
   lo arma mercado-cliente y queda en «Aprobar»: nada se publica sin aprobación. Usa los ayudantes de app.js.
   (4-dic-2026, revisión de Matías) La imagen nueva sale por la ruta «escena» si la cuenta dio permiso para usar la foto de
   su producto: una galería para elegir la foto de referencia (hasta 2 ángulos, con nombres para personas, y subir otra ahí
   mismo), y el paso opcional «Ver cómo la vamos a pedir» para leer y ajustar la escena antes de gastar. También puede ir
   como historia. Sin permiso sigue la ruta de antes y una línea dice qué se gana al permitirlo.
   (8-dic-2026, N3) «Crear con lo archivado»: además de subir, se eligen fotos y videos que ya están en Archivos (de la marca
   elegida). Lo elegido de Archivos nunca se borra al quitarlo de aquí. Una sola foto, o un video (su portada), puede llevar el
   texto de la marca encima (la plantilla «foto completa»): la pieza se arma en unos segundos y queda en «Aprobar». Un video va
   como reel tal cual; el video con IA lo enciende la fase de reels (OP.video.ia.disponible). */
"use strict";
// (8-dic · N7) El traductor de Studio (t, de app.js), tomado cuando se usa: app.js carga después de este archivo.
const tCrearBase = (es, en) => t(es, en);
const Crear = (() => {
  // (8-dic · N7, pedido de Matías) De usted si la cuenta lo pide (config.trato = 'usted', como Álvarez Barba), igual que Ads; las
  // cuentas de tú siguen igual. El trato llega en ads_ver (panel-cliente); mientras no se sabe, tú. Solo cambia el español.
  let UD = false;
  const LET = "A-Za-zÁÉÍÓÚÜÑáéíóúüñ";
  const USTED = [["Tú dices qué", "Usted dice qué"], ["Pídele", "Pídale"], ["Cuéntanos", "Cuéntenos"], ["cuéntanos", "cuéntenos"], ["Mírala", "Mírela"], ["úsala", "úsela"], ["Créalo", "Créelo"], ["créalo", "créelo"],
    ["súbelos", "súbalos"], ["elígelos", "elíjalos"], ["quítalo", "quítelo"], ["Inténtalo", "Inténtelo"], ["Sube", "Suba"], ["sube", "suba"], ["Elige", "Elija"], ["elige", "elija"], ["Toca", "Toque"], ["Quita", "Quite"],
    ["Cambia", "Cambie"], ["Escribe", "Escriba"], ["lee por qué y decide", "lea por qué y decida"], ["Permite usar", "Permita usar"], ["pon", "ponga"], ["Puedes", "Puede"], ["puedes", "puede"], ["quieres", "quiere"],
    ["tienes", "tiene"], ["permites", "permite"], ["usas", "usa"], ["uses", "use"], ["apruebes", "apruebe"], ["dejes", "deje"], ["eliges", "elige"], ["verás", "verá"], ["Lo ves", "Lo ve"], ["quieras", "quiera"],
    ["tu", "su"], ["Tu", "Su"], ["tus", "sus"], ["Tus", "Sus"], ["te", "le"], ["Te", "Le"]].map(([a, b]) => [new RegExp(`(^|[^${LET}])${a}(?![${LET}])`, "g"), b]);
  const usted = (s) => USTED.reduce((x, [re, b]) => x.replace(re, (m, antes) => antes + b), String(s));
  const t = (es, en) => tCrearBase(UD ? usted(es) : es, en);
  const conocerTrato = async () => {
    if (OP?.trato) { UD = OP.trato === "usted"; return; }
    if (typeof Ads === "undefined") return;
    if (!Ads.datos()) await Ads.cargar();
    UD = Ads.datos()?.trato === "usted";
  };
  const API_C = () => SUPABASE_URL + "/functions/v1/mercado-cliente";
  let OP = null, sel = [], desc = "", modo = "propio", prods = [], formato = "post", nOp = 1, escena = null, escenaCarga = false, subiendoProd = false, subiendo = false, armando = null, aviso = null;
  // (N3) El selector de Archivos (abierto o no) y si la foto o la portada del video lleva el texto de la marca encima.
  let archAbierto = false, conTexto = true, archCarga = null;
  // (A3 · 10-dic) Las mismas carpetas de Mi cuenta → Archivos: se filtra por carpeta («Todas», cada carpeta, «Sin carpeta»).
  // El mapa (carpetas y en cuál está cada archivo) se pide una vez al abrir; sin carpetas no se ve nada nuevo.
  let CARP = null, archCarp = "";
  const cargarCarpetas = () => { if (CARP || typeof api !== "function") return; CARP = { carpetas: [], medios: {} }; api("archivo_carpetas").then((r) => { CARP = { carpetas: r.carpetas || [], medios: r.medios || {} }; if (archAbierto) pintar(); }).catch(() => {}); };
  // (Fase 6) La marca del post nuevo: por defecto, la del filtro de arriba. null = todavía no la tocó en esta pantalla.
  let marcaCr = null, marcaPend = "";
  // (Fase 7) ¿Ad u orgánico? Si es ad, el monto y los días, dentro de lo que queda del mes de la marca (el servidor lo vuelve a revisar).
  let uso = "organico", adMonto = "", adDias = 7, adInfo = null, adPend = null;
  const verAdInfo = async () => { adInfo = { cargando: true }; try { adInfo = typeof Ads !== "undefined" ? await Ads.restante(marcaEl()) : { todavia: true }; } catch (x) { adInfo = { todavia: true }; } pintar(); };
  const marcaEl = () => (marcaCr !== null ? marcaCr : (window.Marcas ? Marcas.valor() : ""));
  const CAMPOS = () => [["lugar", t("Lugar", "Place")], ["luz", t("Luz", "Light")], ["encuadre", t("Encuadre", "Framing")], ["quien", t("Quién aparece", "Who appears")], ["producto", t("Cómo está el producto", "How the product appears")], ["frase", t("Frase encima (opcional)", "Phrase on top (optional)")], ["evitar", t("Que no aparezca", "Must not appear")]];
  async function mc(cuerpo, otra = true) {
    if (!panelTok) panelTok = D.inicio?.panel?.token || (await api("panel_token")).token;
    const r = await fetch(API_C(), { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ token: panelTok, idioma: CWIdioma.idioma, ...cuerpo }) }); const j = await r.json().catch(() => ({}));
    if (r.status === 401 && otra) { panelTok = null; return mc(cuerpo, false); }
    if (!r.ok) throw Object.assign(new Error(j.error || t("No se pudo completar.", "It could not be completed.")), { status: r.status, json: j });
    return j;
  }
  async function cargar() { try { const pd = sessionStorage.getItem("cw-crear-pedido"); if (pd) { sessionStorage.removeItem("cw-crear-pedido"); prellenar(pd); } } catch (x) { /* sin almacenamiento: (Fase 4) el pedido que deja «Reels con alcance» de Mi cuenta */ }
    try { OP = await mc({ accion: "crear_opciones", marca: marcaEl() || null }); window.ponerCreditos?.(OP.creditos); } catch (x) { OP = { ia: false, productos: [], max_fotos: 10, error: CWError.texto(x) }; }
    try { await conocerTrato(); } catch (x) { /* sin el dato, de tú */ }
    const hay = new Set((OP.productos || []).map((p) => Number(p.id))); prods = prods.filter((id) => hay.has(id)); if (!prods.length && OP.productos?.[0]) prods = [Number(OP.productos[0].id)]; }
  const conEscena = () => OP?.ruta === "escena";
  // Una foto de producto nueva, ahí mismo: un PNG sin fondo entra tal cual; a una foto con fondo se le quita y se muestra antes de guardarla.
  // (8-dic) Con la ruta «escena» la foto entra tal cual (un auto, un perfume en su ambiente): la IA la usa de referencia y no
  // hace falta quitarle el fondo.
  async function subirProducto(f) {
    if (!f || !/^image\/(jpeg|png|webp)$/.test(f.type)) return toast(t("Sube una foto JPG, PNG o WebP de tu producto.", "Upload a JPG, PNG or WebP photo of your product."));
    subiendoProd = true; guarda(); pintar(); let nuevo = null;
    try {
      const a = await CWImagenes.archivo(f);
      if (a.tipo === "recorte") nuevo = (await api("archivo_subir", { nombre: f.name, datos: a.datos, tipo: "recorte" })).id;
      else if (conEscena()) nuevo = (await api("archivo_subir", { nombre: f.name, datos: a.datos, tipo: "foto" })).id;
      else {
        const sub = await api("archivo_subir", { nombre: f.name, datos: a.datos, tipo: "foto" }), r = await api("quitar_fondo", { id: sub.id });
        const v = await window.preguntar({ titulo: t("Así queda tu producto sin fondo", "Your product without the background"), cuerpo: `<p style="text-align:center"><img src="${esc(r.vista)}" alt="" style="max-height:240px;max-width:100%" decoding="async"></p><p class="ayuda">${t("Si se ve bien recortado, úsala. Si no, sube otra foto con fondo liso y buena luz.", "If the cut-out looks right, use it. If not, upload another photo with a plain background and good light.")}</p>`,
          botones: [{ texto: t("Descartar", "Discard"), valor: "no" }, { texto: t("Usar esta foto", "Use this photo"), valor: "si", pri: true }] });
        if (v === "si") nuevo = (await api("quitar_fondo", { id: sub.id, guardar: true })).id; else api("archivo_borrar", { id: sub.id }).catch(() => {});
      }
      if (nuevo) { await cargar(); prods = [Number(nuevo), ...prods.filter((x) => x !== Number(nuevo))].slice(0, OP.max_refs || 2); toast(t("Lista: ya puedes usarla.", "Ready: you can use it now.")); }
    } catch (x) { toast(x.json?.motivo === "apagado" ? t("Sube tu producto como PNG con fondo transparente.", "Upload your product as a PNG with a transparent background.") : CWError.texto(x, t("No se pudo subir.", "Upload failed."))); }
    subiendoProd = false; pintar();
  }
  // «Ver cómo la vamos a pedir»: la escena completa, para leerla y ajustarla antes de gastar. Es opcional y no usa créditos.
  async function verEscena() {
    guarda();
    if (desc.replace(/\s/g, "").length < 8) { aviso = { ok: false, texto: t("Primero cuéntanos qué quieres publicar.", "First tell us what you want to post.") }; return pintar(); }
    aviso = null; escenaCarga = true; pintar();
    try { const r = await mc({ accion: "crear_escena", descripcion: desc, medios: sel.filter((x) => !x.video).map((x) => x.id), productos: prods, formato, marca: marcaEl() || null, ...(escena ? { escena } : {}) }); escena = r.escena || null; }
    catch (x) { aviso = { ok: false, texto: CWError.texto(x) }; }
    escenaCarga = false; pintar();
  }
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
  // (N3) La portada de un video que ya está en Archivos: se baja el video (con su enlace firmado) y se le saca el cuadro aquí.
  async function portadaDeUrl(url) { const r = await fetch(url); if (!r.ok) throw new Error(t("No se pudo leer el video.", "The video could not be read.")); return portadaDe(await r.blob()); }
  // Elegir (o quitar) algo de Archivos. Las mismas reglas que al subir: fotos (hasta 10) o un solo video.
  async function elegirArchivo(id) {
    const a = (OP?.archivos || []).find((x) => Number(x.id) === Number(id)); if (!a || subiendo || archCarga) return;
    guarda();
    const ya = sel.findIndex((x) => x.archivo && Number(x.id) === Number(a.id));
    if (ya >= 0) { const x = sel.splice(ya, 1)[0]; if (x.portada && !x.portadaArchivo) api("archivo_borrar", { id: x.portada }).catch(() => {}); return pintar(); }
    if (a.tipo === "video") {
      if (sel.length) return toast(t("Un post lleva fotos o un solo video. Quita lo que tienes para usar un video.", "A post has photos or a single video. Remove what you have to use a video."));
      if (a.portada?.id) { sel.push({ id: Number(a.id), video: true, archivo: true, portada: Number(a.portada.id), portadaArchivo: true, vista: a.portada.url, nombre: a.nombre }); archAbierto = false; return pintar(); }
      archCarga = Number(a.id); pintar();
      try { const por = await subirFoto(await portadaDeUrl(a.url)); sel.push({ id: Number(a.id), video: true, archivo: true, portada: por.id, vista: por.vista, nombre: a.nombre }); archAbierto = false; }
      catch (x) { toast(CWError.texto(x, t("No se pudo preparar el video.", "The video could not be prepared."))); }
      archCarga = null; return pintar();
    }
    if (hayVideo()) return toast(t("Ya tienes un video: quítalo para usar fotos.", "You already have a video: remove it to use photos."));
    const max = OP?.max_fotos || 10; if (sel.length + 1 > max) return toast(t(`Hasta ${max} fotos por post.`, `Up to ${max} photos per post.`));
    sel.push({ id: Number(a.id), archivo: true, vista: a.url, nombre: a.nombre, ...(a.ia ? { ia: true } : {}) }); pintar();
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
    } catch (x) { toast(x.json?.limite ? CWError.texto(x) : CWError.texto(x, t("No se pudo subir.", "Upload failed."))); }
    subiendo = false; pintar();
  }
  const guarda = () => { if ($("#crAdMonto")) adMonto = $("#crAdMonto").value; if ($("#crAdDias")) adDias = Number($("#crAdDias").value) || 7; if ($("#crDesc")) desc = $("#crDesc").value; if ($("#crConTexto")) conTexto = $("#crConTexto").checked; const m = $('input[name="crModo"]:checked'); if (m) modo = m.value; if (escena) $$("[data-esc]").forEach((i) => { escena[i.dataset.esc] = i.value; }); };

  function vista() {
    if (!puede()) return marco("crear", `<div class="cab"><div><h1>${t("Crear un post", "Create a post")}</h1></div></div><div class="vacio">${t("Tu acceso es solo de lectura. Pídele a quien administra la cuenta que cree el post.", "Your access is read-only. Ask whoever manages the account to create the post.")}</div>`);
    const ia = !!OP?.ia, tar = OP?.tarifa || {}, credUna = Number(tar.pieza || 3) + Number(tar.imagen_ia || 2), maxOp = Math.max(1, Math.min(3, Number(OP?.max_opciones) || 1));
    if (nOp > maxOp) nOp = maxOp;
    const credIA = credUna * (modo === "ia" ? nOp : 1);
    // Créditos (2-dic): la imagen nueva dice su costo y, si no alcanza, el botón lleva a «Mejorar plan».
    const al = window.alcanza ? window.alcanza(credIA) : { ok: true, restantes: null }, iaSinCred = ia && !al.ok;
    const fichas = sel.map((x, i) => `<figure class="cr-f">${x.vista ? `<img src="${esc(x.vista)}" alt="" decoding="async">` : ""}${x.video ? `<span class="cr-v" aria-hidden="true">${Piezas.ico("play")}</span>` : ""}<button type="button" data-quitar="${i}" aria-label="${t("Quitar", "Remove")}">×</button></figure>`).join("");
    const armandoTx = armando && String(armando).startsWith("p") ? `<div class="aviso info"><span class="cargando"></span>${t("Armando tu pieza con el texto de la marca. Son unos segundos.", "Building your piece with the brand's text. Just a few seconds.")}</div>` : armando ? `<div class="aviso info"><span class="cargando"></span>${t("Armando tu imagen con tu producto. Puede tardar un par de minutos; puedes seguir en otra pantalla, la verás en «Aprobar».", "Building your image with your product. It can take a couple of minutes; you can keep working elsewhere, you'll see it in “Approve”.")}</div>` : "";
    return marco("crear", `<div class="cab"><div><span class="mono">${t("Tú dices qué, nosotros lo armamos", "You say what, we build it")}</span><h1>${t("Crear un post", "Create a post")}</h1></div></div>
      ${armandoTx}${aviso ? `<div class="aviso ${aviso.ok ? "ok" : "mal"}">${esc(aviso.texto)}${aviso.revision ? vRevisionCr(aviso) : ""}</div>` : ""}
      <div class="tarjeta cr">
        <label for="crDesc"><b>${t("¿Qué quieres publicar?", "What do you want to post?")}</b></label>
        <textarea id="crDesc" rows="4" maxlength="1200" placeholder="${t("Ej.: Este viernes lanzamos el sabor maracuyá. Algo fresco, que invite a probarlo.", "E.g.: This Friday we launch the passion fruit flavour. Something fresh that invites people to try it.")}">${esc(desc)}</textarea>
        <div class="cr-tit"><b>${t("Tus fotos o tu video", "Your photos or video")}</b><span class="ayuda">${t("Hasta 10 fotos, o un video.", "Up to 10 photos, or one video.")}</span></div>
        <div class="cr-medios">${fichas}<button type="button" class="cr-mas" id="crElegir" ${subiendo || armando ? "disabled" : ""}>${subiendo ? `<span class="cargando"></span>${t("Subiendo…", "Uploading…")}` : `＋ ${t("Subir fotos o video", "Upload photos or video")}`}</button>${(OP?.archivos || []).length ? `<button type="button" class="cr-mas cr-arch-b ${archAbierto ? "on" : ""}" id="crArch" aria-expanded="${archAbierto}" ${subiendo || armando ? "disabled" : ""}>${Piezas.ico("imagen")}${t("Elegir de Archivos", "Choose from Files")}</button>` : ""}</div>
        ${vArchivos()}
        <input type="file" id="crArchivos" accept="image/jpeg,image/png,image/webp,video/mp4,video/quicktime,video/webm" multiple hidden>
        <fieldset class="cr-modo"><legend><b>${t("¿Cómo lo armamos?", "How should we build it?")}</b></legend>
          <label class="${modo === "propio" ? "on" : ""}"><input type="radio" name="crModo" value="propio" ${modo === "propio" ? "checked" : ""}><span><b>${t("Con mi material tal cual", "With my own material as is")}</b><small>${t("Tu foto, tus fotos en carrusel o tu video como reel (súbelos o elígelos de Archivos), con el texto en el tono de tu marca.", "Your photo, your photos as a carousel or your video as a reel (upload them or pick them from Files), with the caption in your brand's tone.")}</small></span></label>
          <label class="${modo === "ia" ? "on" : ""} ${ia ? "" : "no"}"><input type="radio" name="crModo" value="ia" ${modo === "ia" ? "checked" : ""} ${ia ? "" : "disabled"}><span><b>${t("Imagen nueva con mi producto", "New image with my product")}</b><small>${ia ? t(`Hacemos una imagen nueva con tu producto real; tus fotos solo guían el estilo. Usa ${credUna} créditos por opción${al.restantes != null ? ` (te quedan ${al.restantes})` : ""}.`, `We make a new image with your real product; your photos only guide the style. Uses ${credUna} credits per option${al.restantes != null ? ` (${al.restantes} left)` : ""}.`) : t("Tu plan todavía no incluye imágenes nuevas con tu producto.", "Your plan does not include new images with your product yet.")}</small></span></label>
        </fieldset>
        ${modo === "propio" && (sel.length === 1 || hayVideo()) ? `<label class="cr-texto"><input type="checkbox" id="crConTexto" ${conTexto ? "checked" : ""}><span><b>${t("Con el texto de la marca encima", "With the brand's text on top")}</b><small>${hayVideo() ? t("El video va tal cual, como reel; su portada lleva el titular con las letras de la marca.", "The video goes as is, as a reel; its cover carries the headline in the brand's type.") : t("La foto completa y, encima, el titular con las letras de la marca. Sin marcar, la foto va tal cual.", "The full photo with the headline on top in the brand's type. Unticked, the photo goes as is.")}</small></span></label>` : ""}
        ${modo === "propio" && hayVideo() && OP?.video?.ia?.disponible ? `<p class="ayuda" id="crVideoIa">${t("También puedes pedir un video nuevo con IA a partir de este desde «Mercado».", "You can also request a new AI video from this one in “Market”.")}</p>` : ""}
        ${modo === "ia" && sel.some((x) => x.ia) ? `<p class="aviso info" id="crIaRef">${t("Las imágenes creadas por la IA no se usan como referencia para una imagen nueva (se puede deformar): se usan solo tus fotos reales. Para publicar una creada por la IA, elige «Con mi material tal cual».", "Images created by AI are never used as a reference for a new image (it can get distorted): only your real photos are used. To post an AI-created image, choose “With my own material as is”.")}</p>` : ""}
        ${modo === "ia" && ia ? vGaleria() + vPermiso() + vEscena() + vOpciones(credUna, maxOp) : ""}
        ${modo === "ia" && ia ? `<p class="ayuda">${t(`Si una imagen no pasa el control de calidad, la pedimos otra vez: cada intento extra que tampoco pase usa ${Number(tar.imagen_ia || 2)} créditos. Lo que falla por el proveedor no se cobra.`, `If an image doesn't pass the quality check, we request it again: each extra attempt that also fails uses ${Number(tar.imagen_ia || 2)} credits. Provider failures are not charged.`)}</p>` : ""}
        ${window.Marcas && Marcas.varias() ? `<div class="cr-tit"><b>${t("¿De qué marca es?", "Which brand is it for?")}</b></div>
        <div class="chips cr-mk" role="group" aria-label="${t("De qué marca es", "Which brand it is for")}">${[["", t("Toda la empresa", "Whole company")], ...Marcas.lista().map((m) => [m, m])].map(([k, n]) => `<button type="button" data-crmarca="${esc(k)}" aria-pressed="${marcaEl() === k}" class="${marcaEl() === k ? "on" : ""}">${esc(n)}</button>`).join("")}</div>` : ""}
        <div class="cr-tit"><b>${t("¿Dónde va?", "Where does it go?")}</b></div>
        <div class="chips cr-fmt" role="group" aria-label="${t("Dónde va", "Where it goes")}">${[["post", t("Publicación", "Post")], ["historia", t("Historia", "Story")], ...(modo === "ia" && OP?.reel_video?.encendido ? [["reel_video", t("Reel en video", "Video reel")]] : [])].map(([k, n]) => `<button type="button" data-fmt="${k}" aria-pressed="${formato === k}" class="${formato === k ? "on" : ""}" ${(k === "historia" && modo === "propio" && (sel.length > 1 || hayVideo())) || (k === "reel_video" && !OP.reel_video.permitido) ? "disabled" : ""}>${n}${k === "reel_video" && !OP.reel_video.permitido ? ` · ${t("Disponible en el plan Completo", "Available on the Complete plan")}` : ""}</button>`).join("")}</div>
        ${formato === "reel_video" && modo === "ia" ? `<p class="ayuda">${t(`Un reel de 2 o 3 tomas con tu producto real y el cierre de tu marca · ${Number(OP.reel_video.creditos || 63)} créditos, solo si pasa el control de calidad. `, `A 2 or 3 shot reel with your real product and your brand's closing · ${Number(OP.reel_video.creditos || 63)} credits, only if it passes the quality check. `)}${OP.reel_video.sin_tope ? t("Sin tope de reels en video este mes.", "No cap on video reels this month.") : OP.reel_video.tope != null ? t(`Te quedan ${Number(OP.reel_video.quedan)} de ${Number(OP.reel_video.tope)} este mes.`, `${Number(OP.reel_video.quedan)} of ${Number(OP.reel_video.tope)} left this month.`) : ""}</p>` : ""}
        <div id="crReels"></div>
        ${vUso()}
        ${formato === "historia" ? `<p class="ayuda">${modo === "ia" ? t("Sale vertical, lista para Historias.", "It comes out vertical, ready for Stories.") : t("Una sola foto, mejor si es vertical.", "A single photo, ideally vertical.")}</p>` : ""}
        <div class="acciones" style="margin-top:16px">${modo === "ia" && iaSinCred ? `<a class="btn pri" href="../cuenta/#plan">${Piezas.ico("subir")} ${t("Mejorar plan para crear con imagen nueva", "Upgrade to create with a new image")}</a><span class="ayuda">${t(`Usa ${credIA} créditos y te quedan ${al.restantes}.`, `Uses ${credIA} credits and you have ${al.restantes} left.`)}</span>` : `<button class="btn pri" id="crCrear" type="button" ${subiendo || armando ? "disabled" : ""}>${modo === "ia" && formato === "reel_video" ? `${t("Hacer el reel en video", "Make the video reel")} · ${Number(OP?.reel_video?.creditos || 63)} ${t("créditos", "credits")}` : `${modo === "ia" && ia && nOp > 1 ? t(`Crear ${nOp} opciones`, `Create ${nOp} options`) : t("Crear el post", "Create the post")}${modo === "ia" && ia ? ` · ${credIA} ${t("créditos", "credits")}` : ""}`}</button>`}</div>
        <p class="ayuda">${t("Queda en «Aprobar»: nada se publica sin que lo apruebes.", "It goes to “Approve”: nothing is published until you approve it.")}</p>
      </div>${vPorRevisar()}`);
  }
  // (N3) Lo que ya está en Archivos (de la marca elegida): fotos y videos que se tocan para sumarlos al post.
  function vArchivos() {
    const todos = OP?.archivos || []; if (!archAbierto || !todos.length) return "";
    const m = marcaEl();
    // (A3) Carpetas con algo de lo que se puede elegir aquí (de esta marca).
    const carpDe = (a) => Number(CARP?.medios?.[a.id] || 0), cs = (CARP?.carpetas || []).filter((c) => todos.some((a) => carpDe(a) === c.id));
    if (archCarp && archCarp !== "0" && !cs.some((c) => String(c.id) === archCarp)) archCarp = "";
    const as = !archCarp ? todos : todos.filter((a) => (archCarp === "0" ? !carpDe(a) : String(carpDe(a)) === archCarp));
    const chips = cs.length ? `<div class="cr-arch-c" role="group" aria-label="${t("Carpetas", "Folders")}">${[["", t("Todas", "All")], ...cs.map((c) => [String(c.id), c.nombre]), ...(todos.some((a) => !carpDe(a)) ? [["0", t("Sin carpeta", "No folder")]] : [])].map(([v, n]) => `<button type="button" class="chip-c" data-arch-carp="${esc(v)}" aria-pressed="${archCarp === v}">${esc(n)}</button>`).join("")}</div>` : "";
    return `<div class="cr-arch" id="crArchivos2" role="group" aria-label="${t("Tus Archivos", "Your Files")}"><div class="cr-arch-t"><b>${t("Tus Archivos", "Your Files")}${m ? ` · ${esc(m)}` : ""}</b><span class="ayuda">${t("Toca para sumar o quitar. Lo de Archivos no se borra.", "Tap to add or remove. Nothing in Files is deleted.")}</span><button type="button" class="btn chico" id="crArchCerrar">${t("Listo", "Done")}</button></div>${chips}
      <div class="cr-gal">${as.map((a) => { const i = sel.findIndex((x) => x.archivo && Number(x.id) === Number(a.id)), v = a.tipo === "video", img = v ? a.portada?.url : a.url, carga = archCarga === Number(a.id);
        return `<button type="button" class="cr-p cr-a ${i >= 0 ? "on" : ""}" data-arch="${Number(a.id)}" aria-pressed="${i >= 0}" title="${esc(a.nombre || "")}" ${archCarga && !carga ? "disabled" : ""}>${img ? `<img src="${esc(img)}" alt="" loading="lazy" decoding="async">` : `<span class="cr-p-sin cr-a-v" aria-hidden="true"></span>`}${v ? `<span class="cr-a-play" aria-hidden="true">${carga ? `<span class="cargando"></span>` : Piezas.ico("play")}</span>` : ""}${a.ia ? `<span class="cr-ia" title="${esc(t("Creada por la IA: va tal cual, nunca como referencia de una imagen nueva", "Created by AI: used as is, never as a reference for a new image"))}">${t("IA", "AI")}</span>` : ""}<span class="cr-p-n">${v ? `${t("Video", "Video")} · ` : ""}${esc(a.nombre || "")}</span>${i >= 0 ? `<i aria-hidden="true">${v ? "✓" : i + 1}</i>` : ""}</button>`; }).join("")}</div></div>`;
  }
  // (Fase 7 · punto 21) «¿Para qué es?»: orgánico (se publica en tus redes) o ad (se paga para llegar a más gente).
  function vUso() {
    if (typeof Ads === "undefined") return "";
    const i = adInfo || {}, max = i.restante;
    const detalle = uso !== "ad" ? "" : i.cargando ? `<p class="ayuda"><span class="cargando"></span></p>`
      : i.todavia ? `<p class="aviso info">${t("Ads todavía no está listo en tu cuenta. Por ahora créalo como orgánico.", "Ads isn't ready on your account yet. For now, create it as organic.")}</p>`
      : !i.tope ? `<p class="aviso info">${t("Primero pon el presupuesto del mes en Ads.", "First set the monthly budget in Ads.")} <a class="btn chico" href="#/ads">${t("Ir a Ads", "Go to Ads")}</a></p>`
      : `<div class="cr-ad"><label>${t("Presupuesto (US$)", "Budget (US$)")}<input class="campo" id="crAdMonto" type="number" inputmode="decimal" min="1" max="${Number(max) || 0}" step="1" value="${esc(adMonto)}" placeholder="${t("Ej.: 20", "E.g.: 20")}"></label>
          <label>${t("Días", "Days")}<select class="campo" id="crAdDias">${[3, 5, 7, 14, 30].map((d) => `<option value="${d}" ${d === adDias ? "selected" : ""}>${d}</option>`).join("")}</select></label></div>
        <p class="ayuda">${t(`Quedan US$ ${max} de US$ ${i.tope} este mes. Crearlo no gasta nada: el ad queda por aprobar en «Ads».`, `US$ ${max} of US$ ${i.tope} left this month. Creating it spends nothing: the ad waits for approval in “Ads”.`)}</p>`;
    return `<div class="cr-tit"><b>${t("¿Para qué es?", "What is it for?")}</b></div>
      <div class="chips cr-uso" role="group" aria-label="${t("Para qué es", "What it is for")}">${[["organico", t("Orgánico", "Organic"), t("se publica en tus redes", "posted on your networks")], ["ad", "Ad", t("se paga para llegar a más gente", "paid to reach more people")]].map(([k, n, d]) => `<button type="button" data-uso="${k}" aria-pressed="${uso === k}" class="${uso === k ? "on" : ""}" title="${esc(d)}">${n}</button>`).join("")}</div>
      <p class="ayuda">${uso === "ad" ? t("Se paga para que llegue a más gente. Nunca se lanza sin tu aprobación.", "Paid to reach more people. It never launches without your approval.") : t("Se publica en tus redes, sin pagar.", "Posted on your networks, without paying.")}</p>${detalle}`;
  }
  // (4-dic) La galería «Foto de producto de referencia»: miniaturas que se tocan, hasta 2 (dos ángulos, mismo precio) y subir otra ahí mismo.
  function vGaleria() {
    const ps = OP.productos || [], max = OP.max_refs || 2;
    return `<div class="cr-tit"><b>${t("Foto de producto de referencia", "Product reference photo")}</b><span class="ayuda">${ps.length ? (conEscena() ? t(`Toca la que va en la imagen. Puedes elegir ${max} ángulos del mismo producto: cuesta lo mismo.`, `Tap the one for the image. You can pick ${max} angles of the same product: same cost.`) : t("Toca la que va en la imagen.", "Tap the one for the image.")) : (conEscena() ? t("Sube una foto de tu producto (sirve una foto normal, con su fondo) para empezar.", "Upload a photo of your product (a normal photo with its background works) to start.") : t("Sube una foto de tu producto para empezar.", "Upload a photo of your product to start."))}</span></div>
      <div class="cr-gal" role="group" aria-label="${t("Foto de producto de referencia", "Product reference photo")}">${ps.map((p) => { const i = prods.indexOf(Number(p.id)); return `<button type="button" class="cr-p ${i >= 0 ? "on" : ""}" data-prod="${Number(p.id)}" aria-pressed="${i >= 0}" title="${esc(p.nombre || "")}">${p.url ? `<img src="${esc(p.url)}" alt="" loading="lazy" decoding="async">` : `<span class="cr-p-sin" aria-hidden="true"></span>`}<span class="cr-p-n">${esc(p.nombre || t("Producto", "Product"))}</span>${i >= 0 && prods.length > 1 ? `<i aria-hidden="true">${i + 1}</i>` : ""}</button>`; }).join("")}
        <button type="button" class="cr-p mas" id="crProdMas" ${subiendoProd || armando ? "disabled" : ""}>${subiendoProd ? `<span class="cargando"></span>` : `<span class="cr-p-mas" aria-hidden="true">＋</span>`}<span class="cr-p-n">${subiendoProd ? t("Subiendo…", "Uploading…") : t("Subir otra foto", "Upload another")}</span></button></div>
      <input type="file" id="crProdArch" accept="image/png,image/webp,image/jpeg" hidden>`;
  }
  // (Fase 4 · mejora 6) 2 o 3 opciones del mismo post, con el costo claro antes. Cada opción es una imagen; eliges una en «Aprobar».
  function vOpciones(credUna, maxOp) {
    if (maxOp < 2) return "";
    const r = window.alcanza ? window.alcanza(0).restantes : null;
    return `<div class="cr-tit"><b>${t("¿Cuántas opciones?", "How many options?")}</b><span class="ayuda">${t("Te llegan todas a «Aprobar» y eliges la que más te guste.", "They all arrive in “Approve” and you pick the one you like best.")}</span></div>
      <div class="chips cr-op" role="group" aria-label="${t("Cuántas opciones", "How many options")}">${[1, 2, 3].filter((n) => n <= maxOp).map((n) => { const c = n * credUna, no = r != null && c > r; return `<button type="button" data-nop="${n}" aria-pressed="${nOp === n}" class="${nOp === n ? "on" : ""}" ${no ? `disabled title="${t("No te alcanzan los créditos", "Not enough credits")}"` : ""}>${n === 1 ? t("1 opción", "1 option") : t(`${n} opciones`, `${n} options`)} · ${c} ${t("créditos", "credits")}</button>`; }).join("")}</div>
      <p class="ayuda" id="crOpCosto">${nOp > 1 ? t(`${nOp} opciones × ${credUna} créditos = ${nOp * credUna} créditos${r != null ? `. Te quedan ${r}` : ""}. Solo se cobra lo que pasa el control de calidad.`, `${nOp} options × ${credUna} credits = ${nOp * credUna} credits${r != null ? `. You have ${r} left` : ""}. Only what passes the quality check is charged.`) : t(`Una opción: ${credUna} créditos.`, `One option: ${credUna} credits.`)}</p>`;
  }
  // Sin permiso sigue la ruta de antes; una línea dice qué se gana al permitirlo.
  function vPermiso() {
    if (conEscena() || OP.permiso_fotos !== false) return "";
    return `<p class="aviso info cr-perm" id="crPermLinea"><span>${t("Si permites usar la foto de tu producto, sale como una foto real (no pegada) y puedes ajustar la escena antes de gastar.", "If you allow using your product photo, it comes out like a real photo (not pasted on) and you can adjust the scene before spending.")}</span> <button type="button" class="btn chico" id="crPermitir">${t("Permitir", "Allow")}</button></p>`;
  }
  function vEscena() {
    if (!conEscena() || !prods.length) return "";
    if (!escena) return `<div class="cr-esc"><button type="button" class="btn chico" id="crVerEsc" ${escenaCarga || armando ? "disabled" : ""}>${escenaCarga ? `<span class="cargando"></span>${t("Armando la escena…", "Building the scene…")}` : t("Ver cómo la vamos a pedir", "See how we will request it")}</button><span class="ayuda">${t("Opcional. No gasta créditos.", "Optional. Uses no credits.")}</span></div>`;
    return `<div class="cr-esc abierta" id="crEscena"><b>${t("Así la vamos a pedir", "This is how we will request it")}</b><p class="ayuda">${t("Cambia lo que quieras. Lo que dejes igual, se pide así.", "Change anything you like. Whatever you leave is requested as is.")}</p>
      <div class="cr-esc-c">${CAMPOS().map(([k, n]) => `<label>${n}<input class="campo" type="text" data-esc="${k}" maxlength="${k === "frase" ? 60 : 200}" value="${esc(escena[k] || "")}"></label>`).join("")}</div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px"><button type="button" class="btn chico" id="crVerEsc" ${escenaCarga ? "disabled" : ""}>${escenaCarga ? `<span class="cargando"></span>${t("Armando…", "Building…")}` : t("Completarla con mis cambios", "Complete it with my changes")}</button><button type="button" class="btn chico" id="crEscQuitar">${t("Dejar que la armen por mí", "Let them build it for me")}</button></div></div>`;
  }
  function pintar() { if ((location.hash || "").indexOf("#/crear") !== 0) return; setTimeout(() => { const h = $("#crReels"); if (h && OP?.reel_video?.encendido && typeof Mercado !== "undefined" && Mercado.montarReels) Mercado.montarReels(h, OP.reel_video).catch(() => {}); }, 0); const a = $("#app"); if (!a) return; if (window.ponerHtml) window.ponerHtml(a, vista(), true); else a.innerHTML = vista(); enlazar(); }
  // Lo que no pasó el control (3-dic): la imagen, por qué, qué hacer para que salga mejor, y la persona decide si va igual.
  const NOTA_CR = () => ({ forma: t("Forma", "Shape"), etiqueta: t("Etiqueta", "Label"), logo: "Logo", color: "Color", escena: t("Escena", "Scene"), integracion: t("Integración", "Blending") });
  function vRevisionCr(a) {
    const r = a.revision, n = Object.entries(r.notas || {});
    return `<div class="cr-rev">${r.url ? `<a href="${esc(r.url)}" target="_blank" rel="noopener noreferrer" aria-label="${esc(t("Ver la imagen en grande", "See the image full size"))}"><img src="${esc(r.url)}" alt="${esc(t("La imagen que no pasó", "The image that did not pass"))}" loading="lazy" decoding="async"></a>` : ""}<div>
      <b>${t("Por qué no pasó", "Why it did not pass")}</b>${r.motivo ? `<p>${esc(r.motivo)}</p>` : ""}${n.length ? `<p class="mono">${n.map(([k, v]) => `${esc(NOTA_CR()[k] || k)} ${Number(v)}/10`).join(" · ")}</p>` : ""}
      ${(r.consejos || []).length ? `<b>${t("Para que salga mejor", "To get a better result")}</b><ul>${r.consejos.map((c) => `<li>${esc(c)}</li>`).join("")}</ul>` : ""}
      ${a.revisable && puede() ? `<div class="cr-rev-b"><button class="btn chico pri" type="button" data-cr-usar="${Number(a.imagen)}">${t("Usarla igual", "Use it anyway")}</button><button class="btn chico" type="button" data-cr-quitar="${Number(a.imagen)}">${t("Descartar", "Discard")}</button></div><p class="ayuda">${t("Si la usas, pasa a «Aprobar» y se cobra como cualquier imagen. Igual no se publica sin tu aprobación.", "If you use it, it goes to Approve and is charged like any image. It is still not published without your approval.")}</p>` : ""}</div></div>`;
  }
  // (3-dic) Lo que el control no aprobó en los últimos 7 días queda aquí, con su imagen y su motivo: no se pierde al recargar.
  function vPorRevisar() {
    const l = (OP?.por_revisar || []).filter((x) => x.id !== aviso?.imagen);
    if (!l.length) return "";
    return `<div class="tarjeta" style="margin-top:14px"><h2 style="font-size:22px">${t("Lo que no pasó el control de calidad", "What did not pass the quality check")}</h2><p class="ayuda">${t("Mírala, lee por qué y decide si va igual. Nada se cobra hasta que la uses.", "Look at it, read why and decide if it goes anyway. Nothing is charged until you use it.")}</p>
      ${l.map((x) => `<div class="cr-pr">${x.titulo || x.descripcion ? `<b>${esc(x.titulo || "")}</b>${x.descripcion ? ` <span class="ayuda">«${esc(x.descripcion)}»</span>` : ""}` : ""}${vRevisionCr({ revision: x.revision, revisable: true, imagen: x.id })}</div>`).join("")}</div>`;
  }
  // La pieza ya existe: si se pidió como ad, queda marcada «Ad» y su ad por aprobar en «Ads». Si no cabe, sigue orgánica y se dice.
  async function comoAd(postId) {
    const p = adPend; adPend = null; if (!p || !postId) return null;
    try { await panel({ accion: "ad_desde_post", post_id: Number(postId), ...p }); uso = "organico"; adMonto = ""; if (typeof Ads !== "undefined") Ads.viejo(); return true; }
    catch (x) { toast(t("El post quedó como orgánico: ", "The post stayed organic: ") + CWError.texto(x)); return false; }
  }
  async function esperar(id) {
    armando = id; pintar();
    for (let i = 0; i < 60 && armando === id; i++) {
      await new Promise((ok) => setTimeout(ok, 5000));
      let r; try { r = await mc({ accion: "crear_estado", imagen: id }); } catch (x) { continue; }
      if (r.estado === "en_cola") { if (adPend) await window.marcarNueva?.(r.post, marcaPend); else window.marcarNueva?.(r.post, marcaPend); const comoAdOk = await comoAd(r.post); armando = null; sel = []; desc = ""; D.posts = null; if (comoAdOk !== false) toast(comoAdOk ? t("Tu post está listo en «Aprobar» y su ad, por aprobar en «Ads».", "Your post is ready in “Approve” and its ad awaits approval in “Ads”.") : t("Tu post está listo en «Aprobar».", "Your post is ready in “Approve”.")); if ((location.hash || "").indexOf("#/crear") === 0) { pzSel = r.post; ir("#/aprobar"); } return; }
      if (r.estado === "descartada" || r.estado === "error") { armando = null; aviso = { ok: false, texto: r.motivo || t("No se pudo hacer la imagen.", "The image could not be made."), revision: r.revision || null, revisable: !!r.revisable, imagen: r.imagen || id }; pintar(); return; }
    }
    if (armando === id) { armando = null; aviso = { ok: true, texto: t("Sigue armándose. La verás en «Aprobar» cuando esté lista.", "Still building. You'll see it in “Approve” when it's ready.") }; pintar(); }
  }
  // (N3) La pieza con el texto de la marca encima se arma en unos segundos: se espera aquí y se abre en «Aprobar».
  async function esperarPost(id) {
    armando = "p" + id; pintar(); let estado = "armando";
    for (let i = 0; i < 24 && armando === "p" + id && estado === "armando"; i++) {
      await new Promise((ok) => setTimeout(ok, 2500));
      try { estado = (await mc({ accion: "crear_estado", post: id })).estado || "armando"; } catch (x) { /* se vuelve a preguntar */ }
    }
    if (armando !== "p" + id) return estado; armando = null; return estado;
  }
  // (8-dic noche, N9) «Reel en video» con IA: guion (sin gasto), costo antes y, al confirmar, el mismo camino que «Recrear como
  // video» (cuadros con tu producto → video → unir → control). La tarjeta del reel y sus botones son los de Mercado.
  async function crearReel() {
    const R = OP.reel_video || {}, costo = Number(R.creditos || 63), al = window.alcanza ? window.alcanza(costo) : { ok: true, restantes: null };
    if (!al.ok) { aviso = { ok: false, texto: t(`El reel en video usa ${costo} créditos y te quedan ${al.restantes}.`, `The video reel uses ${costo} credits and you have ${al.restantes} left.`) }; return pintar(); }
    const fin = ocupado($("#crCrear"), t("Armando el guion…", "Writing the script…"));
    let r; try { r = await mc({ accion: "reel_plan", descripcion: desc, productos: prods, producto: prods[0] ?? null, marca: marcaEl() || null, quien: quien() }); }
    catch (x) { fin(); aviso = { ok: false, texto: CWError.texto(x) }; return pintar(); }
    fin();
    const v = await window.preguntar({ titulo: t("Reel en video", "Video reel"), cuerpo: `<ol class="mk-tomas">${(r.plan?.tomas || []).map((x) => `<li>${t("Toma", "Shot")} ${Number(x.n)} · 5 s${x.frase ? ` · «${esc(x.frase)}»` : ""}</li>`).join("")}<li>${t("Cierre de tu marca", "Your brand's closing")}${r.plan?.cierre ? ` · «${esc(r.plan.cierre)}»` : ""}</li></ol>
      <p class="ayuda"><b>${t(`Reel en video · ${costo} créditos`, `Video reel · ${costo} credits`)}</b>. ${t("Solo se cobra si pasa el control de calidad. Tarda unos minutos; te avisamos en la campana. Nada se publica sin tu aprobación.", "Charged only if it passes the quality check. It takes a few minutes; we'll let you know in the notifications. Nothing is published without your approval.")}</p>`,
      botones: [{ texto: t("Cancelar", "Cancel"), valor: "cancelar" }, { texto: t(`Hacer el video · ${costo} créditos`, `Make the video · ${costo} credits`), valor: "si", pri: true }] });
    if (v !== "si") return;
    try { await mc({ accion: "reel_empezar", id: r.id, quien: quien() }); } catch (x) { aviso = { ok: false, texto: CWError.texto(x) }; return pintar(); }
    desc = ""; aviso = { ok: true, texto: t("Estamos haciendo tu reel en video. Lo ves aquí abajo; te avisamos en la campana.", "We're making your video reel. You'll see it below; we'll let you know in the notifications.") };
    pintar();
  }
  function enlazar() {
    const fuera = (id) => { if (OP?.por_revisar) OP.por_revisar = OP.por_revisar.filter((x) => x.id !== id); if (aviso?.imagen === id) aviso = null; };
    $$("[data-cr-usar]").forEach((bu) => (bu.onclick = async () => { const id = Number(bu.dataset.crUsar); bu.disabled = true; try { const r = await mc({ accion: "revisar_descartada", id, decision: "usar" }); window.ponerCreditos?.(r.creditos); fuera(id); esperar(id); } catch (x) { bu.disabled = false; toast(CWError.texto(x)); } }));
    $$("[data-cr-quitar]").forEach((bq) => (bq.onclick = async () => { const id = Number(bq.dataset.crQuitar); try { await mc({ accion: "revisar_descartada", id, decision: "descartar" }); } catch (x) { /* ya no se podía revisar */ } fuera(id); toast(t("Descartada.", "Discarded.")); pintar(); }));
    if (!$("#crCrear")) return;
    $("#crDesc").oninput = () => { desc = $("#crDesc").value; };
    $("#crElegir").onclick = () => $("#crArchivos").click();
    const ba = $("#crArch"); if (ba) ba.onclick = () => { guarda(); archAbierto = !archAbierto; if (archAbierto) cargarCarpetas(); pintar(); };
    $$("[data-arch-carp]").forEach((b) => (b.onclick = () => { guarda(); archCarp = b.dataset.archCarp; pintar(); }));
    const bc = $("#crArchCerrar"); if (bc) bc.onclick = () => { guarda(); archAbierto = false; pintar(); };
    $$("[data-arch]").forEach((b) => (b.onclick = () => elegirArchivo(Number(b.dataset.arch))));
    const ct = $("#crConTexto"); if (ct) ct.onchange = () => { conTexto = ct.checked; };
    $("#crArchivos").onchange = (e) => { const fs = e.target.files; agregar(fs).finally(() => { e.target.value = ""; }); };
    $$('input[name="crModo"]').forEach((r) => (r.onchange = () => { guarda(); aviso = null; pintar(); }));
    $$("[data-prod]").forEach((bp) => (bp.onclick = () => { guarda(); const id = Number(bp.dataset.prod), i = prods.indexOf(id), max = conEscena() ? OP.max_refs || 2 : 1;
      if (i >= 0) { if (prods.length > 1) prods.splice(i, 1); } else if (max === 1) prods = [id]; else if (prods.length >= max) prods = [prods[prods.length - 1], id]; else prods.push(id);
      pintar(); }));
    const pm = $("#crProdMas"); if (pm) pm.onclick = () => $("#crProdArch").click();
    const pa = $("#crProdArch"); if (pa) pa.onchange = (e) => { const f = e.target.files[0]; e.target.value = ""; if (f) subirProducto(f); };
    $$("[data-fmt]").forEach((bf) => (bf.onclick = () => { guarda(); formato = bf.dataset.fmt; pintar(); }));
    // (8-dic) Al cambiar de marca, la galería muestra las fotos de esa marca (se vuelven a pedir las opciones).
    $$("[data-crmarca]").forEach((bm) => (bm.onclick = async () => { guarda(); const antes = marcaEl(); marcaCr = bm.dataset.crmarca; if (marcaEl() !== antes) { escena = null; pintar(); await cargar(); } if (uso === "ad") verAdInfo(); else pintar(); }));
    $$("[data-uso]").forEach((bu) => (bu.onclick = () => { guarda(); uso = bu.dataset.uso; if (uso === "ad") verAdInfo(); else pintar(); }));
    $$("[data-nop]").forEach((bo) => (bo.onclick = () => { guarda(); nOp = Number(bo.dataset.nop) || 1; pintar(); }));
    const ve = $("#crVerEsc"); if (ve) ve.onclick = verEscena;
    const eq = $("#crEscQuitar"); if (eq) eq.onclick = () => { guarda(); escena = null; pintar(); };
    const pe = $("#crPermitir"); if (pe) pe.onclick = async () => { guarda();
      const v = await window.preguntar({ titulo: t("Permite usar la foto de tu producto", "Allow using your product photo"), cuerpo: `<p>${t("Para que la imagen salga como una foto real con tu producto, la IA necesita ver la foto recortada de tu producto. Se la enviamos a nuestro proveedor de imágenes (Higgsfield), que puede usarla para mejorar sus modelos. Puedes apagarlo cuando quieras en Tu marca.", "For the image to come out like a real photo with your product, the AI needs to see the cut-out photo of your product. We send it to our image provider (Higgsfield), which may use it to improve its models. You can turn it off anytime in Your brand.")}</p>`,
        botones: [{ texto: t("Ahora no", "Not now"), valor: "cancelar" }, { texto: t("Permitir", "Allow"), valor: "si", pri: true }] });
      if (v !== "si") return;
      try { await api("fotos_permiso", { permitir: true }); await cargar(); toast(t("Listo: tus imágenes nuevas salen como fotos reales.", "Done: your new images come out like real photos.")); } catch (x) { aviso = { ok: false, texto: CWError.texto(x) }; }
      pintar(); };
    $$("[data-quitar]").forEach((b) => (b.onclick = () => { guarda(); const x = sel.splice(Number(b.dataset.quitar), 1)[0]; if (x) { if (!x.archivo) api("archivo_borrar", { id: x.id }).catch(() => {}); if (x.portada && !x.portadaArchivo) api("archivo_borrar", { id: x.portada }).catch(() => {}); } pintar(); }));
    $("#crCrear").onclick = async () => {
      guarda(); aviso = null;
      if (desc.replace(/\s/g, "").length < 8) { aviso = { ok: false, texto: t("Cuéntanos un poco más de lo que quieres publicar.", "Tell us a bit more about what you want to post.") }; return pintar(); }
      if (modo === "propio" && !sel.length) { aviso = { ok: false, texto: (OP?.archivos || []).length ? t("Sube o elige de Archivos al menos una foto o un video, o elige «Imagen nueva con mi producto».", "Upload or pick from Files at least one photo or a video, or choose “New image with my product”.") : t("Sube al menos una foto o un video, o elige «Imagen nueva con mi producto».", "Upload at least one photo or a video, or choose “New image with my product”.") }; return pintar(); }
      if (modo === "ia" && !prods.length) { aviso = { ok: false, texto: t("Elige o sube la foto de tu producto.", "Choose or upload your product photo.") }; return pintar(); }
      if (uso === "ad") { const i = adInfo || {}, mo = Number(String(adMonto).replace(",", "."));
        if (i.todavia) { aviso = { ok: false, texto: t("Ads todavía no está listo en tu cuenta. Créalo como orgánico por ahora.", "Ads isn't ready on your account yet. Create it as organic for now.") }; return pintar(); }
        if (!i.tope) { aviso = { ok: false, texto: t("Para crearlo como ad, primero pon el presupuesto del mes en «Ads». O créalo como orgánico.", "To create it as an ad, first set the monthly budget in “Ads”. Or create it as organic.") }; return pintar(); }
        if (!(mo >= 1) || mo > Number(i.restante)) { aviso = { ok: false, texto: t(`Escribe un presupuesto entre US$ 1 y US$ ${i.restante} (lo que queda del mes).`, `Enter a budget between US$ 1 and US$ ${i.restante} (what's left this month).`) }; return pintar(); }
        adPend = { presupuesto_usd: mo, dias: adDias }; } else adPend = null;
      if (modo === "ia" && formato === "reel_video") return void crearReel();
      const medios = sel.flatMap((x) => (x.video ? [x.id, x.portada] : [x.id]));
      const fin = ocupado($("#crCrear"), modo === "ia" ? t("Empezando…", "Starting…") : t("Escribiendo el texto…", "Writing the caption…"));
      try {
        marcaPend = marcaEl();
        const r = await mc({ accion: "crear_post", descripcion: desc, modo, medios, producto: prods[0] ?? null, productos: prods, formato, marca: marcaPend || null, ...(modo === "propio" ? { plantilla: conTexto } : {}), ...(modo === "ia" && escena && conEscena() ? { escena } : {}), ...(modo === "ia" && nOp > 1 ? { opciones: nOp } : {}) });
        if (r.imagen) { sel = []; desc = ""; escena = null; window.refrescarCreditos?.(); if (r.aviso) toast(r.aviso); else if ((r.imagenes || []).length > 1) toast(t(`Armando ${r.imagenes.length} opciones. Te llegan a «Aprobar».`, `Building ${r.imagenes.length} options. They arrive in “Approve”.`)); nOp = 1; esperar(r.imagen); return; }
        // (N3) Con el texto de la marca encima, la pieza termina de armarse en unos segundos.
        let lenta = false; if (r.estado === "preparando") { const e2 = await esperarPost(r.post); lenta = e2 !== "en_cola"; }
        if (adPend) await window.marcarNueva?.(r.post, marcaPend); else window.marcarNueva?.(r.post, marcaPend); const comoAdOk = await comoAd(r.post);
        if (lenta) { sel = []; desc = ""; escena = null; archAbierto = false; D.posts = null; aviso = { ok: true, texto: t("Tu post se está terminando de armar. Lo verás en «Aprobar» en un momento.", "Your post is still being built. You'll see it in “Approve” shortly.") }; return pintar(); }
        sel = []; desc = ""; escena = null; archAbierto = false; D.posts = null; pzSel = r.post || null; if (comoAdOk !== false) toast(comoAdOk ? t("Listo: tu post quedó en «Aprobar» y su ad, por aprobar en «Ads». No se gastó nada.", "Done: your post is in “Approve” and its ad awaits approval in “Ads”. Nothing was spent.") : t("Listo: tu post quedó en «Aprobar».", "Done: your post is in “Approve”.")); ir("#/aprobar");
      } catch (x) { fin(); aviso = { ok: false, texto: CWError.texto(x) }; pintar(); }
    };
  }
  // Mejora 4 (4-dic · Fase 2): «Haz más de esto» en el Inicio deja escrito el pedido.
  const prellenar = (texto) => { desc = String(texto || "").slice(0, 1200); escena = null; };
  return { cargar, vista, enlazar, mc, prellenar, esperarPost };
})();

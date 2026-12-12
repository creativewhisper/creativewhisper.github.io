/* Agente conversacional de las páginas del servicio «Digital Whisper» (antes «Susurro digital») (la página pública, el alta y la cuenta).
   Uso:  AgenteEscucha({ api, accion, idioma: "es" | "en", datos: () => ({...}), cabeceras: () => ({...}), titulo, saludo, sugerencias: [], boton })
   Habla con la función cuenta-cliente (acciones agente_publico y agente) o con alta-cliente (asistente). Todo lo que llega se pinta como texto, nunca como HTML.
   Fase 7 (opcionales; sin ellos se comporta como siempre):
     fijo: true        en computadora (1180 px o más) queda ABIERTO como panel lateral fijo y la página le hace sitio; se puede plegar
                       y lo recuerda. En celular sigue siendo una burbuja que se expande como hoja inferior y no tapa los botones.
     filtro(texto)     si devuelve un texto, el mensaje NO se envía ni se guarda y se muestra ese aviso (para claves pegadas por error).
     voz: { pedir }    agrega «Hablar con el agente»: pide el micrófono con un aviso claro, conversa por voz (ElevenLabs) y, si se
                       niega el permiso o la voz no está disponible, sigue por escrito. pedir() devuelve { token | signed_url, instrucciones, saludo, idioma } o { error }.
   N4 (8-dic-2026) · el asistente de la cuenta también prepara un post o un ad. La respuesta puede traer:
     tarea             la propuesta en curso (qué va a preparar y su costo): se guarda en memoria y vuelve en el mensaje siguiente.
     tarjetas[]        { tipo: "foto" | "pieza" | "ad", titulo, detalle, etiqueta, miniatura, botones: [{ texto, ir: "#/aprobar?pz=12" }] }
                       se pintan debajo de la respuesta; el botón abre esa pantalla de Studio (opción abrir(ruta) para cambiar cómo).
   Devuelve { abrir, preguntar, decir(texto), cerrar, quitar }. */
(function () {
  "use strict";
  window.AgenteEscucha = function (o) {
    // (N1 · 9-dic) unaVez: datos que viajan solo en el próximo mensaje (p. ej. { modo: "idea" } al abrir desde el pie de una novedad).
    var unaVez = null;
    var chat = [], abierto = false, tarea = null, EN = String(o.idioma || "").toLowerCase().indexOf("en") === 0;
    var L = EN ? { boton: "Questions? Ask me", titulo: "Assistant", cerrar: "Close", ph: "Type your question", tu: "Your question", enviar: "Send", nota: "Automated assistant. Do not type passwords, codes or card details here.", saludo: "Hi. How can I help?", falla: "I could not answer just now. Please try again in a moment.", red: "I could not answer just now. Check your connection and try again.",
        hablar: "Talk to the agent", colgar: "End the call", permiso: "To talk by voice, your browser will ask for permission to use your microphone. It is only used while this conversation is open.", sinMic: "Without the microphone we will keep going in writing. Type your question below.", sinVoz: "Voice is not available right now. Let's keep going in writing.", conectando: "Connecting…", escucho: "I'm listening. Speak whenever you like.", fin: "The call ended. You can keep typing here.", plegar: "Hide", tarda: "On it… this can take up to a minute." }
      : { boton: "¿Dudas? Pregúntame", titulo: "Asistente", cerrar: "Cerrar", ph: "Escribe tu pregunta", tu: "Tu pregunta", enviar: "Enviar", nota: "Asistente automático. No escribas aquí contraseñas, códigos ni datos de tarjetas.", saludo: "Hola. ¿En qué te ayudo?", falla: "No pude responder ahora. Inténtalo en un momento.", red: "No pude responder ahora. Revisa tu conexión e inténtalo otra vez.",
        hablar: "Hablar con el agente", colgar: "Terminar la llamada", permiso: "Para hablar por voz, tu navegador te va a pedir permiso para usar el micrófono. Solo se usa mientras esta conversación esté abierta.", sinMic: "Sin el micrófono seguimos por escrito. Escribe tu pregunta abajo.", sinVoz: "La voz no está disponible ahora. Sigamos por escrito.", conectando: "Conectando…", escucho: "Te escucho. Habla cuando quieras.", fin: "La llamada terminó. Puedes seguir escribiendo aquí.", plegar: "Ocultar", tarda: "Estoy en eso… puede tardar hasta un minuto." };
    var css = document.createElement("style");
    // (B1 · 9-dic-2026, pedido de Matías) El botón del asistente es un círculo con los colores de CW (naranja, rojo, durazno, verde y
    // negro), sin texto, robot ni logo, como la burbuja de la maqueta de la app simple (v4): borde blanco de 3 px y un anillo fino
    // negro para que se distinga sobre fondos claros y oscuros. Al pasar el cursor crece y el degradado gira 72°; con «reducir
    // movimiento», nada se mueve. Su texto («¿Te ayudo?») queda como su nombre (aria-label y title) y en un span oculto.
    css.textContent = ".ae-b{position:fixed;right:max(16px,env(safe-area-inset-right,0px));bottom:max(16px,env(safe-area-inset-bottom,0px));z-index:70;width:60px;height:60px;padding:0;border-radius:50%;border:3px solid #fff;cursor:pointer;background:#0A0908;overflow:hidden;display:block;box-shadow:0 0 0 1.5px #0A0908,0 14px 30px -12px rgba(10,9,8,.6);transition:transform .25s cubic-bezier(.2,.7,.2,1),box-shadow .25s}"
      + ".ae-b::before{content:'';position:absolute;inset:-2px;border-radius:50%;background:conic-gradient(from 0deg,#F5A300 0 20%,#E32636 0 40%,#FFD7BD 0 60%,#3EA398 0 80%,#0A0908 0 100%);transition:transform .7s cubic-bezier(.2,.7,.2,1)}"
      + ".ae-b:hover{transform:scale(1.06);box-shadow:0 0 0 1.5px #0A0908,0 18px 34px -12px rgba(10,9,8,.65)}.ae-b:hover::before{transform:rotate(72deg)}.ae-b:active{transform:scale(.94)}"
      + ".ae-b:focus-visible{outline:3px solid #F5A300;outline-offset:3px}.ae-b[hidden]{display:none}"
      + ".ae-b .ae-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);clip-path:inset(50%);white-space:nowrap}"
      + "@media (prefers-reduced-motion:reduce){.ae-b,.ae-b::before{transition:none}.ae-b:hover,.ae-b:active,.ae-b:hover::before{transform:none}}"
      + "@media (max-width:719px){.ae-b{width:56px;height:56px}}"
      + ".ae-p{position:fixed;right:max(16px,env(safe-area-inset-right,0px));bottom:max(16px,env(safe-area-inset-bottom,0px));z-index:71;width:min(400px,calc(100vw - 32px));height:min(580px,calc(100dvh - 32px));background:#14120F;color:#ECE6DB;border:1px solid rgba(236,230,219,.16);border-radius:20px;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 30px 80px -20px rgba(0,0,0,.8);font:400 15px/1.45 'Hanken Grotesk',system-ui,sans-serif}"
      + ".ae-p[hidden]{display:none}.ae-h{display:flex;align-items:center;gap:10px;padding:14px 16px;border-bottom:1px solid rgba(236,230,219,.12)}.ae-h b{flex:1;font:800 20px/1 'Big Shoulders Display','Arial Narrow',Impact,sans-serif;text-transform:uppercase;letter-spacing:.02em}"
      + ".ae-h i{width:22px;height:8px;background:#3EA398;transform:skewX(-11deg)}.ae-h button{background:none;border:0;color:inherit;font-size:24px;line-height:1;cursor:pointer;padding:4px 8px;min-width:44px;min-height:44px}"
      + ".ae-m{flex:1;overflow:auto;padding:14px;display:flex;flex-direction:column;gap:8px}.ae-m div{max-width:86%;padding:9px 13px;border-radius:14px;white-space:pre-wrap;overflow-wrap:anywhere}"
      + ".ae-m .yo{align-self:flex-end;background:#ECE6DB;color:#0A0908}.ae-m .el{align-self:flex-start;background:#1E1B17;border:1px solid rgba(236,230,219,.12)}"
      + ".ae-s{display:flex;flex-wrap:wrap;gap:6px;padding:0 14px 10px}.ae-s button{border:1px solid rgba(236,230,219,.26);background:none;color:inherit;border-radius:999px;padding:6px 12px;font:inherit;font-size:13px;cursor:pointer}.ae-s button:hover{border-color:#F5A300;color:#F5A300}"
      + ".ae-f{display:flex;gap:8px;padding:12px;border-top:1px solid rgba(236,230,219,.12)}.ae-f input{flex:1;min-width:0;background:#0A0908;border:1px solid rgba(236,230,219,.26);border-radius:12px;color:inherit;padding:11px 12px;font:inherit;font-size:16px;outline:none}.ae-f input:focus{border-color:#F5A300}"
      + ".ae-f button{border:0;border-radius:12px;background:#F5A300;color:#0A0908;font:inherit;font-weight:700;padding:0 16px;cursor:pointer}.ae-n{font-size:11.5px;color:#A39A8D;padding:0 14px 10px}";
    // En la cuenta del cliente el botón va a la izquierda: a la derecha queda libre para probar el chat de su propia web.
    css.textContent += ".ae-b{bottom:calc(max(16px,env(safe-area-inset-bottom,0px)) + var(--ae-sube,0px))}"
      + ".ae-v{display:flex;gap:8px;align-items:center;padding:10px 14px 0}.ae-v button{flex:1;display:flex;align-items:center;justify-content:center;gap:8px;border:1px solid rgba(236,230,219,.3);background:#1E1B17;color:#ECE6DB;border-radius:12px;padding:10px 12px;font:inherit;font-weight:600;cursor:pointer}.ae-v button:hover{border-color:#F5A300}.ae-v button.on{background:#E3120B;border-color:#E3120B;color:#fff}.ae-v svg{width:18px;height:18px;flex:none}"
      + ".ae-m .el.av{background:#22302E;border-color:rgba(62,163,152,.5)}"
      + "@media (max-width:719px){.ae-p{left:0;right:0;bottom:0;width:100%;height:min(76dvh,620px);border-radius:20px 20px 0 0;border-width:1px 0 0}.ae-s button{min-height:44px}.ae-f button{min-height:44px}}"
      + "@media (min-width:1180px){.ae-p.ae-fijo{top:0;bottom:0;right:0;left:auto;width:380px;height:100dvh;border-radius:0;border-width:0 0 0 1px;box-shadow:none}.ae-p.ae-fijo.ae-izq{left:0;right:auto;border-width:0 1px 0 0}"
      + "html.ae-lado body{padding-right:380px}html.ae-lado.ae-lado-izq body{padding-right:0;padding-left:380px}}";
    // (N4, 8-dic) Tarjetas de lo que el asistente preparó: la foto propuesta, la pieza por revisar o el ad por aprobar, con su botón.
    css.textContent += ".ae-m .ae-tj{flex:none;align-self:flex-start;width:min(100%,330px);max-width:100%;padding:0;background:#1E1B17;border:1px solid rgba(236,230,219,.2);border-radius:14px;overflow:hidden;white-space:normal;display:grid;grid-template-columns:auto minmax(0,1fr);align-items:center}"
      + ".ae-m .ae-tj div{max-width:none;padding:0;border-radius:0;white-space:normal}"
      + ".ae-tj img{display:block;width:104px;height:130px;object-fit:cover;background:#0A0908;margin:10px 0 10px 10px;border-radius:8px}.ae-tj.foto img{width:64px;height:64px;margin:8px 0 8px 8px}"
      + ".ae-m .ae-tj .ae-tc{grid-column:2;padding:10px 12px;display:flex;flex-direction:column;gap:5px;min-width:0}.ae-tj b{font-weight:700;line-height:1.25;overflow-wrap:anywhere}.ae-tj small{font-size:12.5px;line-height:1.35;color:#A39A8D;overflow-wrap:anywhere}"
      + ".ae-tj em{align-self:flex-start;font:600 11px/1 'IBM Plex Mono',ui-monospace,monospace;font-style:normal;text-transform:uppercase;letter-spacing:.06em;color:#0A0908;background:#F5A300;border-radius:999px;padding:4px 8px}"
      + ".ae-m .ae-tj .ae-tb{grid-column:1/-1;display:flex;flex-direction:column;gap:6px;padding:0 10px 10px}.ae-tj button{border:0;border-radius:10px;background:#ECE6DB;color:#0A0908;font:700 14px/1.2 'Hanken Grotesk',system-ui,sans-serif;padding:11px 12px;min-height:44px;cursor:pointer;text-align:center}.ae-tj button:hover{background:#F5A300}.ae-tj button+button{background:none;color:#ECE6DB;border:1px solid rgba(236,230,219,.3)}.ae-tj button+button:hover{background:none;border-color:#F5A300;color:#F5A300}.ae-tj button:focus-visible{outline:2px solid #F5A300;outline-offset:2px}";
    if (o.izquierda) css.textContent += ".ae-b,.ae-p{right:auto;left:max(16px,env(safe-area-inset-left,0px))}";
    document.head.appendChild(css);
    var b = document.createElement("button"); b.type = "button"; b.className = "ae-b"; b.id = "aeAbrir";
    var bt = document.createElement("span"); bt.className = "ae-sr"; bt.textContent = o.boton || L.boton; b.appendChild(bt); b.setAttribute("aria-label", o.boton || L.boton); b.title = o.boton || L.boton;
    var p = document.createElement("div"); p.className = "ae-p"; p.hidden = true; p.setAttribute("role", "dialog"); p.setAttribute("aria-label", o.titulo || L.titulo);
    var h = document.createElement("div"); h.className = "ae-h"; h.appendChild(document.createElement("i"));
    var t = document.createElement("b"); t.textContent = o.titulo || L.titulo; h.appendChild(t);
    var x = document.createElement("button"); x.type = "button"; x.setAttribute("aria-label", L.cerrar); x.textContent = "×"; h.appendChild(x);
    var m = document.createElement("div"); m.className = "ae-m"; m.id = "aeMensajes";
    var s = document.createElement("div"); s.className = "ae-s";
    var FIJO = !!o.fijo, ancho = function () { return window.matchMedia && matchMedia("(min-width:1180px)").matches; };
    var guarda = { get: function () { try { return localStorage.getItem("cw-agente-plegado"); } catch (e) { return null; } }, set: function (v) { try { localStorage.setItem("cw-agente-plegado", v); } catch (e) { /* sin almacenamiento */ } } };
    if (FIJO) { b.classList.add("ae-mini"); b.setAttribute("aria-label", o.boton || L.boton); p.classList.add("ae-fijo"); if (o.izquierda) p.classList.add("ae-izq"); x.setAttribute("aria-label", L.plegar); }
    var vz = null, bv = null, conv = null, conectando = false;
    var MIC = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0"/><path d="M12 18v3"/></svg>';
    if (o.voz && o.voz.pedir) { vz = document.createElement("div"); vz.className = "ae-v"; bv = document.createElement("button"); bv.type = "button"; bv.id = "aeVoz"; bv.innerHTML = MIC + "<span></span>"; bv.lastChild.textContent = L.hablar; vz.appendChild(bv); }
    var f = document.createElement("form"); f.className = "ae-f"; f.autocomplete = "off";
    var i = document.createElement("input"); i.type = "text"; i.maxLength = 1200; i.placeholder = L.ph; i.setAttribute("aria-label", L.tu); i.id = "aeTexto"; i.autocomplete = "off";
    var e = document.createElement("button"); e.type = "submit"; e.textContent = L.enviar;
    var n = document.createElement("div"); n.className = "ae-n"; n.textContent = o.nota || L.nota;
    f.appendChild(i); f.appendChild(e); p.appendChild(h); if (vz) p.appendChild(vz); p.appendChild(m); p.appendChild(s); p.appendChild(f); p.appendChild(n);
    document.body.appendChild(b); document.body.appendChild(p);
    // (B1 · 10-dic, Matías 00:11) El botón se mueve con presión larga y recuerda dónde quedó (assets/arrastrable.js, si la página
    // lo carga). Por defecto va abajo a la derecha (11-dic, Matías), encima de la barra de abajo (o.barra). Dentro del chat, «Volver el botón a
    // su lugar» cuando se movió.
    var mover = window.CWArrastrable ? CWArrastrable.hacer(b, { clave: o.clave || (location.pathname.split("/")[1] || "inicio"), barra: o.barra, techo: o.techo }) : null;
    var vuelve = document.createElement("button"); vuelve.type = "button"; vuelve.className = "ae-vuelve"; vuelve.hidden = true;
    vuelve.textContent = EN ? "Put the chat button back in its place" : "Volver el botón del chat a su lugar";
    vuelve.onclick = function () { if (mover) mover.devolver(); vuelve.hidden = true; };
    css.textContent += ".ae-vuelve{background:none;border:0;color:#A39A8D;font:inherit;font-size:12px;text-decoration:underline;cursor:pointer;padding:0 14px 10px;text-align:left;min-height:32px}.ae-vuelve[hidden]{display:none}";
    p.appendChild(vuelve);
    function burbuja(clase, texto) { var d = document.createElement("div"); d.className = clase; d.textContent = texto; m.appendChild(d); m.scrollTop = 1e9; return d; }
    function sugerir() { s.textContent = ""; (o.sugerencias || []).forEach(function (q) { var c = document.createElement("button"); c.type = "button"; c.textContent = q; c.onclick = function () { enviar(q); }; s.appendChild(c); }); }
    function lado() { var on = FIJO && abierto && ancho(); document.documentElement.classList.toggle("ae-lado", on); document.documentElement.classList.toggle("ae-lado-izq", on && !!o.izquierda); document.documentElement.style.setProperty("--ae-ancho", on ? "380px" : "0px"); }
    function abrir(v, sinFoco) { abierto = v; p.hidden = !v; b.hidden = v; lado(); vuelve.hidden = !(v && mover && mover.movido()); if (v) { if (!m.childNodes.length) { burbuja("el", o.saludo || L.saludo); sugerir(); } if (!sinFoco) i.focus(); } else if (conv || conectando) colgar(); }
    // ----- Voz: «Hablar con el agente» -----
    function estadoVoz(on) { if (!bv) return; bv.classList.toggle("on", on); bv.lastChild.textContent = on ? L.colgar : L.hablar; }
    function colgar() { conectando = false; var c = conv; conv = null; estadoVoz(false); try { if (c) c.endSession(); } catch (e) { /* ya terminó */ } }
    async function hablar() {
      if (conv || conectando) { colgar(); burbuja("el av", L.fin); return; }
      conectando = true; estadoVoz(true); s.textContent = "";
      burbuja("el av", L.permiso);
      try { var st = await navigator.mediaDevices.getUserMedia({ audio: true }); st.getTracks().forEach(function (t) { t.stop(); }); }
      catch (err) { conectando = false; estadoVoz(false); burbuja("el av", L.sinMic); i.focus(); return; }
      var aviso = burbuja("el av", L.conectando);
      try {
        var cred = await o.voz.pedir();
        if (!cred || (!cred.token && !cred.signed_url)) throw new Error((cred && cred.error) || L.sinVoz);
        var mod = await import(o.voz.sdk || "https://cdn.jsdelivr.net/npm/@elevenlabs/client@1.30.0/+esm");
        var op = { overrides: { agent: { prompt: { prompt: cred.instrucciones || "" }, firstMessage: cred.saludo || "", language: cred.idioma || (EN ? "en" : "es") } },
          onConnect: function () { aviso.textContent = L.escucho; }, onDisconnect: function () { if (conv) { conv = null; estadoVoz(false); burbuja("el av", L.fin); } },
          onError: function () { /* se avisa al desconectar */ },
          onMessage: function (x) { var t = String((x && x.message) || "").trim(); if (!t) return; var mio = x.role === "user" || x.source === "user"; if (mio && o.filtro && o.filtro(t)) return; burbuja(mio ? "yo" : "el", t); } };
        var c = cred.token ? await mod.Conversation.startSession(Object.assign({ conversationToken: cred.token, connectionType: "webrtc" }, op)).catch(function (e2) { if (!cred.signed_url) throw e2; return mod.Conversation.startSession(Object.assign({ signedUrl: cred.signed_url, connectionType: "websocket" }, op)); })
          : await mod.Conversation.startSession(Object.assign({ signedUrl: cred.signed_url, connectionType: "websocket" }, op));
        if (!conectando) { try { c.endSession(); } catch (e3) { /* nada */ } return; }
        conv = c; conectando = false;
      } catch (err) { conectando = false; conv = null; estadoVoz(false); aviso.textContent = (err && err.message && err.message.length < 160 && !/fetch|import|module|undefined|null/i.test(err.message)) ? err.message : L.sinVoz; i.focus(); }
    }
    if (bv) bv.onclick = hablar;
    window.addEventListener("pagehide", function () { try { if (conv) conv.endSession(); } catch (e) { /* nada */ } });
    // (N4) Abre en Studio lo que el asistente preparó («#/aprobar?pz=12», «#/ads»). Solo rutas de Studio; nunca una dirección de fuera.
    function abrirEnStudio(ruta) {
      if (!/^#\/[a-z]+(\?pz=\d+)?$/.test(String(ruta))) return;
      if (o.abrir) { o.abrir(ruta); return; }
      if (/\/panel\/?$/.test(location.pathname)) { if (location.hash === ruta) window.dispatchEvent(new Event("hashchange")); else location.hash = ruta; }
      else location.href = (/\/(cuenta|escucha)\/?$/.test(location.pathname) ? "../" : "/") + "panel/" + ruta;
    }
    // Todo se pinta como texto; la miniatura solo si es una dirección https.
    function tarjeta(t) {
      if (!t || !t.titulo) return;
      var tipo = t.tipo === "ad" ? "ad" : t.tipo === "foto" ? "foto" : "pieza";
      var c = document.createElement("div"); c.className = "ae-tj " + tipo; c.setAttribute("data-tarjeta", tipo);
      if (typeof t.miniatura === "string" && /^https:\/\//.test(t.miniatura)) { var im = document.createElement("img"); im.alt = ""; im.loading = "lazy"; im.decoding = "async"; im.onerror = function () { im.remove(); }; im.src = t.miniatura; c.appendChild(im); }
      var k = document.createElement("div"); k.className = "ae-tc";
      if (t.etiqueta) { var et = document.createElement("em"); et.textContent = String(t.etiqueta).slice(0, 30); k.appendChild(et); }
      var ti = document.createElement("b"); ti.textContent = String(t.titulo).slice(0, 140); k.appendChild(ti);
      if (t.detalle) { var de = document.createElement("small"); de.textContent = String(t.detalle).slice(0, 200); k.appendChild(de); }
      // (A3 · 10-dic) Un botón también puede «decir» algo en el chat (la confirmación de un toque: «Sí, hazlo»). Solo texto corto.
      var bs = (Array.isArray(t.botones) ? t.botones : []).filter(function (x) { return x && x.texto && (/^#\/[a-z]+(\?pz=\d+)?$/.test(String(x.ir)) || (typeof x.decir === "string" && x.decir.length > 0 && x.decir.length <= 40)); }).slice(0, 2);
      var z = null; if (bs.length) { z = document.createElement("div"); z.className = "ae-tb"; bs.forEach(function (x) { var q = document.createElement("button"); q.type = "button"; q.textContent = String(x.texto).slice(0, 40);
        if (x.decir && !x.ir) { q.setAttribute("data-decir", ""); q.onclick = function () { z.querySelectorAll("button").forEach(function (y) { y.disabled = true; }); enviar(String(x.decir)); }; }
        else { q.setAttribute("data-abrir", x.ir); q.onclick = function () { if (!(FIJO && ancho())) abrir(false); abrirEnStudio(x.ir); }; }
        z.appendChild(q); }); }
      c.appendChild(k); if (bs.length) c.appendChild(z); m.appendChild(c);
    }
    async function enviar(texto) {
      texto = String(texto || "").trim(); if (!texto) return;
      // Una clave pegada por error no se envía, no se guarda en la conversación y ni siquiera se muestra.
      var bloqueo = o.filtro ? o.filtro(texto) : null;
      if (bloqueo) { s.textContent = ""; burbuja("yo", "••••••••"); burbuja("el", bloqueo); return; }
      if (conv) { burbuja("yo", texto); try { conv.sendUserMessage(texto); } catch (e) { /* la llamada terminó */ } return; }
      s.textContent = ""; chat.push({ rol: "usuario", texto: texto }); burbuja("yo", texto);
      var espera = burbuja("el", "…");
      // (N4) Preparar una pieza tarda: a los 7 segundos se dice, para que no parezca que se colgó.
      var lento = setTimeout(function () { if (espera.textContent === "…") espera.textContent = L.tarda; }, 7000);
      try {
        var r = await fetch(o.api, { method: "POST", headers: Object.assign({ "content-type": "application/json" }, o.cabeceras ? o.cabeceras() : {}), body: JSON.stringify(Object.assign({ accion: o.accion, idioma: EN ? "en" : "es", mensajes: chat.slice(-10) }, unaVez || {}, window.Llevar ? { llevar: 1 } : {}, tarea ? { tarea: tarea } : {}, o.datos ? o.datos() : {})) });
        unaVez = null;
        var j = await r.json().catch(function () { return {}; });
        clearTimeout(lento);
        // (N4) La propuesta en curso (qué se va a preparar y su costo) vuelve en el mensaje siguiente: el «sí» crea eso y nada más.
        if (r.ok && "tarea" in j) tarea = j.tarea || null;
        var resp = j.texto || (EN ? null : j.error) || L.falla;
        // (Fase 6) Si la respuesta trae un lugar exacto, debajo va un botón que abre esa pantalla y resalta el control.
        var pt = window.Llevar && j.texto ? window.Llevar.partir(resp) : { texto: resp, botones: [] };
        resp = pt.texto || resp;
        espera.textContent = resp; if (j.texto && r.ok) chat.push({ rol: "asistente", texto: resp });
        if (pt.botones.length) { var z = document.createElement("div"); z.className = "ae-ir"; pt.botones.forEach(function (bt) { var q = document.createElement("button"); q.type = "button"; q.textContent = bt.texto; q.setAttribute("data-llevar-a", bt.clave); q.onclick = function () { if (!(FIJO && ancho())) abrir(false); window.Llevar.ir(bt.clave, bt.texto); }; z.appendChild(q); }); m.appendChild(z); }
        // (A3 · 10-dic) El asistente cambió algo de la cuenta (p. ej. ordenó Archivos): la página se pone al día.
        if (r.ok && typeof j.cambio === "string") { try { window.dispatchEvent(new CustomEvent("cw:cambio", { detail: j.cambio })); } catch (e) { /* */ } }
        var conTarjeta = r.ok && Array.isArray(j.tarjetas) && j.tarjetas.length;
        if (conTarjeta) j.tarjetas.slice(0, 3).forEach(tarjeta);
      } catch (err) { clearTimeout(lento); espera.textContent = L.red; }
      // Con tarjeta, la respuesta queda arriba y la tarjeta debajo, a la vista; sin tarjeta, al final como siempre.
      if (conTarjeta) m.scrollTop = Math.max(0, espera.offsetTop - m.offsetTop - 8); else m.scrollTop = 1e9;
    }
    b.onclick = function () { abrir(true); if (FIJO) guarda.set("no"); }; x.onclick = function () { abrir(false); if (FIJO) guarda.set("si"); };
    // (B1 · 10-dic, Matías 00:26) Ya no se abre solo al lado al cargar la página: el círculo se ve siempre, en todas las páginas, y
    // el chat se abre al tocarlo (en una pantalla ancha se acomoda al lado, como antes).
    if (FIJO) window.addEventListener("resize", lado);
    f.onsubmit = function (ev) { ev.preventDefault(); var v = i.value; i.value = ""; enviar(v); };
    document.addEventListener("keydown", function (ev) { if (ev.key === "Escape" && abierto && !(FIJO && ancho())) abrir(false); });
    return { abrir: function () { abrir(true); }, cerrar: function () { abrir(false); },
      // (N1) Abre el chat listo para dejar una idea: dice el saludo dado y el próximo mensaje va con { modo: "idea" } (se anota como consejo).
      idea: function (saludo) { unaVez = { modo: "idea" }; abrir(true); burbuja("el", String(saludo || "")); }, preguntar: function (q) { abrir(true); enviar(q); }, decir: function (t) { if (!m.childNodes.length) { burbuja("el", o.saludo || L.saludo); } burbuja("el", String(t)); }, hablar: hablar,
      // quitar(): retira este agente de la página (para cambiarlo por otro, por ejemplo al entrar a la cuenta).
      quitar: function () { try { abrir(false); } catch (e) {} b.remove(); p.remove(); css.remove(); } };
  };
})();

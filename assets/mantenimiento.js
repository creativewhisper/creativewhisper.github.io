/* Pantalla de mantenimiento por enlace (9-dic-2026 · N18).
   Algunos enlaces (los de assets/mantenimiento.json, que guarda SOLO el SHA-256 de su clave, nunca la clave) muestran
   «Estamos haciendo mantenimiento…» a toda la ventana en vez de abrir la cuenta. Va de primero en Studio (/panel/),
   el panel de escucha (/escucha/) y Mi cuenta (/cuenta/), con data-pagina="panel|escucha|cuenta".
   - Toma la misma clave que va a usar la página (igual precedencia que su código). Sin clave no hace nada.
   - Con clave, ninguna llamada sale hasta comparar su SHA-256 (crypto.subtle, igual que
     encode(sha256(convert_to(token,'UTF8')),'hex') en cli_cuenta_por_enlace) con la lista. Si está, no sale ninguna y
     se pinta solo la pantalla de mantenimiento: nada de la cuenta llega ni se ve.
   - Si una llamada a las funciones responde que el enlace no vale (401, 403 o 404), se compara la clave que llevaba:
     si está en la lista, sale el mantenimiento en lugar del error.
   Si la lista no carga (sin red), la página sigue como siempre. No guarda ni envía nada. */
(() => {
  "use strict";
  const yo = document.currentScript, pagina = (yo && yo.dataset.pagina) || "";
  const URL_LISTA = new URL("mantenimiento.json", yo && yo.src ? yo.src : location.href).href.split("?")[0];
  const leer = (k) => { try { return sessionStorage.getItem(k); } catch (e) { return null; } };
  const hash = location.hash || "";
  let clave = null;
  if (pagina === "cuenta") clave = (hash.match(/[#&]t=([a-f0-9]{16,64})/i) || [])[1] || leer("cw-cuenta-token");
  else if (pagina === "panel") clave = leer("cw-cuenta-token");
  else if (pagina === "escucha") clave = (hash.match(/t=([a-f0-9]+)/i) || [])[1] || leer("cw-panel-token");

  const fetchOriginal = window.fetch.bind(window);
  const NUNCA = () => new Promise(() => {});
  let enMant = false, lista = null;

  // La lista se pide una vez; cuando el servidor dice que un enlace no vale se vuelve a pedir (pudo cambiar con la página abierta).
  const cargarLista = (otra) => (!otra && lista) || (lista = Promise.race([
    fetchOriginal(URL_LISTA, { cache: "no-cache", credentials: "omit" })
      .then((r) => (r.ok ? r.json() : null)).then((j) => new Set(((j && j.hashes) || []).map((h) => String(h).toLowerCase())))
      .catch(() => new Set()),
    new Promise((ok) => setTimeout(() => ok(new Set()), 3000)),
  ]));
  async function sha256(texto) {
    if (!(window.crypto && crypto.subtle && window.TextEncoder)) return "";
    const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(texto));
    return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
  }
  async function enLista(c, otra) {
    if (!c) return false;
    try { const [s, h] = await Promise.all([cargarLista(otra), sha256(String(c))]); return !!h && s.has(h); } catch (e) { return false; }
  }

  const CSS = `html.cw-mant,html.cw-mant body{margin:0;min-height:100%;background:#F6F4F0!important;overflow:hidden!important}
html.cw-mant body>:not(#cwMant){display:none!important}
html.cw-mant-espera body{visibility:hidden}
#cwMant{position:fixed;inset:0;z-index:2147483647;display:flex;flex-direction:column;background:#F6F4F0;color:#1A1917;font-family:"Hanken Grotesk",system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;-webkit-font-smoothing:antialiased}
#cwMant *{box-sizing:border-box;font-family:"Hanken Grotesk",system-ui,-apple-system,"Segoe UI",Roboto,sans-serif!important;text-transform:none!important;font-style:normal!important;text-shadow:none!important}
#cwMant .mm-marca{padding:28px 32px;font-weight:700;font-size:15px;letter-spacing:.02em;color:#1A1917}
#cwMant main{flex:1;display:flex;align-items:center;justify-content:center;padding:24px 24px 15vh}
#cwMant .mm-caja{max-width:620px;text-align:center}
#cwMant .mm-raya{width:40px;height:3px;border-radius:2px;background:#1A1917;margin:0 auto 28px;opacity:.85}
#cwMant h1{color:#1A1917!important;margin:0 0 14px;font-size:clamp(26px,3.4vw,38px);line-height:1.2;font-weight:700;letter-spacing:-.01em;text-wrap:balance}
#cwMant p{color:#5C5852!important;margin:0;font-size:clamp(17px,1.6vw,19px);line-height:1.5;color:#5C5852}
@media (max-width:480px){#cwMant .mm-marca{padding:20px 20px}#cwMant main{padding:16px 20px 12vh}}`;
  const estilo = document.createElement("style");
  estilo.id = "cwMantEstilo"; estilo.textContent = CSS;
  (document.head || document.documentElement).appendChild(estilo);

  function pintar() {
    if (!document.body) { document.addEventListener("DOMContentLoaded", pintar, { once: true }); return; }
    if (document.getElementById("cwMant")) return;
    const d = document.createElement("div");
    d.id = "cwMant";
    d.innerHTML = `<div class="mm-marca">Digital Whisper</div><main><div class="mm-caja"><div class="mm-raya" aria-hidden="true"></div><h1>Estamos haciendo mantenimiento para mejorar su experiencia</h1><p>Volveremos pronto.</p></div></main>`;
    document.body.appendChild(d);
    // Lo que la página ya tenía pintado (si la cuenta ya estaba abierta) se quita, no solo se esconde.
    const limpiar = () => { for (const e of [...document.body.children]) if (e !== d) e.remove(); };
    limpiar();
    try { new MutationObserver(limpiar).observe(document.body, { childList: true }); } catch (e) { /* queda escondido por el estilo */ }
  }
  function activar() {
    if (enMant) return;
    enMant = true;
    const h = document.documentElement;
    h.classList.add("cw-mant"); h.classList.remove("cw-mant-espera"); h.lang = "es";
    document.title = "Mantenimiento · Digital Whisper";
    // Como la página: la clave queda en la pestaña (al recargar sigue el mantenimiento) y sale de la dirección.
    const k = pagina === "escucha" ? "cw-panel-token" : pagina === "cuenta" ? "cw-cuenta-token" : null;
    if (k && clave) try { sessionStorage.setItem(k, clave); } catch (e) { /* sin almacenamiento */ }
    try { if (/[#&]t=/.test(location.hash)) history.replaceState(null, "", location.pathname + location.search); } catch (e) { /* se queda la dirección */ }
    try { window.WebSocket = function () { throw new Error("mantenimiento"); }; } catch (e) { /* sin WebSocket */ }
    pintar();
    // Si el código de la página vuelve a poner el título, se deja el de mantenimiento.
    try { new MutationObserver(() => { if (document.title !== "Mantenimiento · Digital Whisper") document.title = "Mantenimiento · Digital Whisper"; }).observe(document.querySelector("title") || h, { childList: true, subtree: true, characterData: true }); } catch (e) { /* no hace falta */ }
  }

  // ¿Es una llamada a nuestras funciones? Solo esas se revisan cuando responden que el enlace no vale.
  const esFuncion = (u) => /\.supabase\.co\/functions\/v1\//.test(u);
  const claveDe = (init) => {
    try { const b = init && typeof init.body === "string" ? JSON.parse(init.body) : null; return b ? [b.t, b.token, b.tp].filter((x) => typeof x === "string" && x) : []; } catch (e) { return []; }
  };
  async function revisar(r, url, init) {
    if (enMant) return NUNCA();
    if (![401, 403, 404].includes(r.status) || !esFuncion(url)) return r;
    for (const c of claveDe(init)) if (await enLista(c, true)) { activar(); return NUNCA(); }
    return r;
  }
  let espera = null;
  window.fetch = function (input, init) {
    if (enMant) return NUNCA();
    const url = typeof input === "string" ? input : (input && input.url) || String(input);
    const ir = () => (enMant ? NUNCA() : fetchOriginal(input, init).then((r) => revisar(r, url, init)));
    return espera ? espera.then(ir) : ir();
  };

  if (!clave) return;
  // Con clave: la página no se ve ni llama a nada hasta saber si este enlace está en mantenimiento.
  document.documentElement.classList.add("cw-mant-espera");
  espera = enLista(clave).then((si) => {
    if (si) activar();
    document.documentElement.classList.remove("cw-mant-espera");
    espera = null;
  });
})();

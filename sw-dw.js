/* Service worker de Digital Whisper (Studio y Mi cuenta). Fase 5, 4-dic-2026.
   Prudente a propósito: la red manda. Páginas, JS y CSS se piden siempre a la red (así nunca se ve una versión vieja
   después de un deploy); el caché solo se usa si no hay conexión. No toca nada de otros sitios ni lo que no sea GET
   (ni las llamadas al servidor). Las imágenes y fuentes propias se sirven rápido y se refrescan solas.
   También recibe los avisos del celular (Web Push) y abre el lugar exacto al tocarlos. */
const VERSION = "dw-sw-1";
const CACHE = `${VERSION}-fallback`;
const IMG = `${VERSION}-img`;
const FUERA_DE_LINEA = `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#0A0908"><title>Sin conexión · Digital Whisper</title><style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#0A0908;color:#FAF8F4;font:16px/1.5 system-ui,sans-serif;text-align:center;padding:24px}h1{font-size:28px;margin:0 0 8px}p{margin:0 0 20px;color:#CDBFA6}button{background:#F5A300;color:#0A0908;border:0;border-radius:999px;padding:12px 22px;font:700 16px system-ui;cursor:pointer}</style></head><body><main><h1>Sin conexión</h1><p>No tienes internet en este momento. Cuando vuelva, tus avisos y tu contenido siguen donde los dejaste.</p><button onclick="location.reload()">Reintentar</button></main></body></html>`;

self.addEventListener("install", () => { self.skipWaiting(); });
self.addEventListener("activate", (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith("dw-sw-") && ![CACHE, IMG].includes(k)) await caches.delete(k);
    await self.clients.claim();
  })());
});

const mismoSitio = (u) => u.origin === self.location.origin;
const esActivo = (req, u) => req.destination === "script" || req.destination === "style" || /\.(?:js|css|mjs)$/i.test(u.pathname);
const esMedio = (req, u) => ["image", "font"].includes(req.destination) || /\.(?:png|jpe?g|webp|svg|ico|woff2?)$/i.test(u.pathname);

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const u = new URL(req.url);
  if (!mismoSitio(u)) return;                         // el servidor, los mapas, las fuentes de Google: no se tocan
  if (/^\/(?:api|bosco)\//.test(u.pathname)) return;  // y el otro PWA (Bosco) va por su cuenta
  if (req.mode === "navigate") { e.respondWith(redPrimero(req, true)); return; }
  if (esActivo(req, u)) { e.respondWith(redPrimero(req, false, u.searchParams.has("v"))); return; }
  if (esMedio(req, u)) { e.respondWith(rapidoYFresco(req)); return; }
});

// Red primero. Sin «?v=» se pide saltándose el caché del navegador para no mostrar nada viejo; con «?v=» la versión ya es única.
async function redPrimero(req, pagina, conVersion) {
  try {
    const r = await fetch(pagina ? new Request(req.url, { cache: "no-cache", credentials: "same-origin", redirect: req.redirect }) : conVersion ? req : new Request(req, { cache: "no-cache" }));
    if (r && r.ok && r.type === "basic") { const c = await caches.open(CACHE); c.put(req, r.clone()).catch(() => {}); }
    return r;
  } catch (x) {
    const c = await caches.open(CACHE); const g = await c.match(req, { ignoreSearch: false });
    if (g) return g;
    if (pagina) return new Response(FUERA_DE_LINEA, { status: 503, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } });
    return Response.error();
  }
}
async function rapidoYFresco(req) {
  const c = await caches.open(IMG), g = await c.match(req);
  const red = fetch(req).then((r) => { if (r && r.ok && r.type === "basic") c.put(req, r.clone()).catch(() => {}); return r; }).catch(() => null);
  return g || (await red) || Response.error();
}

// ---------- Avisos al celular ----------
self.addEventListener("push", (e) => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch (x) { d = { titulo: "Digital Whisper", cuerpo: e.data ? e.data.text() : "" }; }
  e.waitUntil((async () => {
    const cs = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const c of cs) c.postMessage({ cw: "avisos" });                    // si la app está abierta, se actualiza la campana
    if (cs.some((c) => c.visibilityState === "visible")) return;              // y no se molesta con una notificación encima
    const url = typeof d.url === "string" && d.url.startsWith("/") && !d.url.startsWith("//") ? d.url : "/panel/";
    await self.registration.showNotification(String(d.titulo || "Digital Whisper").slice(0, 120), {
      body: String(d.cuerpo || "").slice(0, 180), tag: String(d.tag || "dw"), renotify: false, data: { url },
      icon: "/assets/pwa/icono-192.png", badge: "/assets/pwa/insignia-96.png",
    });
  })());
});
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const destino = new URL((e.notification.data && e.notification.data.url) || "/panel/", self.location.origin);
  if (destino.origin !== self.location.origin) return;
  e.waitUntil((async () => {
    const cs = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const c of cs) {
      if (new URL(c.url).origin !== destino.origin) continue;
      try { await c.focus(); if ("navigate" in c) await c.navigate(destino.href); return; } catch (x) { /* se abre una nueva */ }
    }
    await self.clients.openWindow(destino.href);
  })());
});

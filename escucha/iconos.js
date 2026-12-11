// Íconos propios del panel (4-dic-2026, Fase 3). Reemplazan a los emojis en la navegación, los títulos y los botones:
// un emoji se dibuja distinto en cada sistema (en Windows varios salen como un cuadro); estos se ven igual en todos.
// Trazo simple sobre una rejilla de 24, con el color del texto que los rodea (currentColor).
//   ico("check")                 → el SVG como texto, para armar HTML
//   <svg class="i"><use href="#i-check"/></svg>  → lo mismo, escrito a mano en la página
"use strict";
const ICONOS = {
  check: '<path d="M4.5 12.5l5 5 10-11"/>',
  cerrar: '<path d="M6 6l12 12M18 6L6 18"/>',
  chispa: '<path d="M11 3l1.9 5.1L18 10l-5.1 1.9L11 17l-1.9-5.1L4 10l5.1-1.9z"/><path d="M18.5 15.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z"/>',
  chat: '<path d="M4 5.5h16v10.5H10l-4.5 3.5V16H4z"/>',
  celular: '<rect x="7" y="2.5" width="10" height="19" rx="2.2"/><path d="M11 18.2h2"/>',
  actualizar: '<path d="M19.5 12a7.5 7.5 0 1 1-2.3-5.4"/><path d="M19.8 3.8v4.4h-4.4"/>',
  grafica: '<path d="M4 4v16h16"/><path d="M7.5 15l3.5-4 3 2.5 4.5-6"/>',
  barras: '<path d="M4 20h16"/><path d="M7 20v-6M12 20V6M17 20v-9"/>',
  etiqueta: '<path d="M3.5 12.2V4.5h7.7l9.3 9.3-7.7 7.7z"/><circle cx="8" cy="9" r="1.3"/>',
  herramienta: '<path d="M14.5 5.2a4.3 4.3 0 0 0-5.3 5.5L3.8 16l2.9 3 5.4-5.3a4.3 4.3 0 0 0 5.5-5.3l-2.7 2.6-2.5-.6-.6-2.5z"/>',
  reloj: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.2V12l3.2 2"/>',
  pregunta: '<circle cx="12" cy="12" r="8.5"/><path d="M9.6 9.6a2.5 2.5 0 1 1 3.6 2.2c-.8.5-1.2 1-1.2 1.9"/><path d="M12 16.6v.1"/>',
  estrella: '<path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8-5.2-2.8-5.2 2.8 1-5.8-4.3-4.1 5.9-.8z"/>',
  pulso: '<path d="M3 12h4l2.5-6 4 12 2.5-6h5"/>',
  libro: '<path d="M12 6.2C10 4.8 7.4 4.5 4 5v13c3.4-.5 6-.2 8 1.2 2-1.4 4.6-1.7 8-1.2V5c-3.4-.5-6-.2-8 1.2z"/><path d="M12 6.2v13"/>',
  bandera: '<path d="M5.5 21V4"/><path d="M5.5 4.5h11l-2.2 4 2.2 4h-11"/>',
  carrito: '<path d="M3 4.5h2.6l2.2 10.5h10l1.9-7.5H7"/><circle cx="9.2" cy="19" r="1.4"/><circle cx="16.8" cy="19" r="1.4"/>',
  corazon: '<path d="M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.3 4.3 4.3 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z"/>',
  megafono: '<path d="M4 10v4h3l8 4.5v-13L7 10z"/><path d="M18 9.5a4 4 0 0 1 0 5"/>',
  campana: '<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 1.5h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>',   // MC1: la campana de avisos (Quién atiende)
  alerta: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5v5.5M12 16.3v.1"/>',
  aviso: '<path d="M12 4l9 15.5H3z"/><path d="M12 10v4.5M12 17.2v.1"/>',
  robot: '<rect x="5" y="8" width="14" height="10.5" rx="2.5"/><path d="M12 8V4.5"/><circle cx="12" cy="3.7" r=".9"/><path d="M9.3 12.5v1.5M14.7 12.5v1.5M2.8 12.5v3M21.2 12.5v3"/>',
  persona: '<circle cx="12" cy="8" r="3.7"/><path d="M4.5 20.5c.9-4 3.8-6 7.5-6s6.6 2 7.5 6"/>',
  personas: '<circle cx="9" cy="8.5" r="3.2"/><path d="M2.8 19.5c.7-3.3 3.1-5 6.2-5s5.5 1.7 6.2 5"/><path d="M15.5 5.6a3.2 3.2 0 0 1 0 5.8M17.5 14.8c2 .6 3.3 2.1 3.8 4.7"/>',
  subir: '<path d="M12 16V4.5M7.5 9L12 4.5 16.5 9"/><path d="M4.5 15.5v4h15v-4"/>',
  bajar: '<path d="M12 4.5V16M7.5 11.5L12 16l4.5-4.5"/><path d="M4.5 15.5v4h15v-4"/>',
  video: '<rect x="3.5" y="6.5" width="12.5" height="11" rx="2"/><path d="M16 10.5l4.5-2.5v8L16 13.5"/>',
  editar: '<path d="M4.5 19.5l.8-4L16 4.8l3.2 3.2L8.5 18.7z"/><path d="M13.5 7.3l3.2 3.2"/>',
  calendario: '<rect x="4" y="5.5" width="16" height="14.5" rx="2"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3"/>',
  camara: '<path d="M4 8h3.2l1.6-2.5h6.4L16.8 8H20v11H4z"/><circle cx="12" cy="13.2" r="3.2"/>',
  carpeta: '<path d="M3.5 6h6l2 2.5h9V19h-17z"/>',
  reserva: '<path d="M6.5 4h11v16.5L12 16.8l-5.5 3.7z"/>',
  candado: '<rect x="5.5" y="10.5" width="13" height="9.5" rx="2"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/>',
  pausa: '<path d="M9 5.5v13M15 5.5v13"/>',
  enviar: '<path d="M4 12l16-7.5-5.5 15.5-3-6.5z"/><path d="M11.5 13.5L20 4.5"/>',
  pin: '<path d="M12 21s6.5-6.2 6.5-11a6.5 6.5 0 0 0-13 0c0 4.8 6.5 11 6.5 11z"/><circle cx="12" cy="10" r="2.3"/>',
  ojo: '<path d="M2.5 12S6 5.8 12 5.8 21.5 12 21.5 12 18 18.2 12 18.2 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/>',
  repetir: '<path d="M4.5 11a7 7 0 0 1 12-4.3L19 9"/><path d="M19.3 4.8V9h-4.2"/><path d="M19.5 13a7 7 0 0 1-12 4.3L5 15"/><path d="M4.7 19.2V15h4.2"/>',
  idea: '<path d="M8.5 14.5a6 6 0 1 1 7 0c-.7.6-1 1.3-1 2.3h-5c0-1-.3-1.7-1-2.3z"/><path d="M9.8 20h4.4"/>',
  telefono: '<path d="M5 4.5h3.5l1.5 4-2 1.5a11 11 0 0 0 6 6l1.5-2 4 1.5V19a1.5 1.5 0 0 1-1.5 1.5C10.5 20.5 3.5 13.5 3.5 6A1.5 1.5 0 0 1 5 4.5z"/>',
  prohibido: '<circle cx="12" cy="12" r="8.5"/><path d="M6 6l12 12"/>',
  frasco: '<path d="M9.5 3.5h5M10.5 3.5v6L5 19a1.3 1.3 0 0 0 1.2 1.8h11.6A1.3 1.3 0 0 0 19 19l-5.5-9.5v-6"/><path d="M7.8 15h8.4"/>',
  paleta: '<path d="M12 3.5a8.5 8.5 0 1 0 0 17c1.5 0 2-.9 1.5-2-.6-1.4.3-2.5 1.8-2.5H17a3.5 3.5 0 0 0 3.5-3.5c0-5-3.8-9-8.5-9z"/><circle cx="8" cy="10.5" r="1"/><circle cx="12" cy="7.8" r="1"/><circle cx="16" cy="10.5" r="1"/>',
  escudo: '<path d="M12 3.5l7.5 3v5.5c0 4.5-3.2 7.6-7.5 9-4.3-1.4-7.5-4.5-7.5-9V6.5z"/>',
  brillo: '<path d="M5 20l9-9"/><path d="M14 11l3-3 3 3-3 3z"/><path d="M5.5 6.5v3M4 8h3M9.5 3.5v2M8.5 4.5h2"/>',
  ajustes: '<circle cx="12" cy="12" r="3"/><path d="M12 3.5v2.3M12 18.2v2.3M3.5 12h2.3M18.2 12h2.3M6 6l1.6 1.6M16.4 16.4L18 18M18 6l-1.6 1.6M7.6 16.4L6 18"/>',
  volumen: '<path d="M4 10v4h3.5l5 4V6l-5 4z"/><path d="M16 9a4.5 4.5 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11"/>',
  flecha: '<path d="M4.5 12h15M13.5 6l6 6-6 6"/>',
  aprende: '<path d="M2.5 9.5L12 5l9.5 4.5L12 14z"/><path d="M6.5 11.8V16c1.5 1.5 3.3 2.2 5.5 2.2s4-.7 5.5-2.2v-4.2"/><path d="M21.5 9.5V15"/>',
  embudo: '<path d="M3.5 5h17l-6.5 8v6l-4-2v-4z"/>',
  neutro: '<circle cx="12" cy="12" r="8.5"/><path d="M8.5 12h7"/>',
  lupa: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L20.5 20.5"/>',
  pulgar: '<path d="M8 11l3.5-7c1.5 0 2.5 1 2.5 2.5V10h4a2 2 0 0 1 2 2.3l-1 6a2 2 0 0 1-2 1.7H8z"/><path d="M8 11H4.5v9H8"/>',
  info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5M12 7.6v.1"/>',
  mas: '<path d="M12 5v14M5 12h14"/>',
  abrir: '<path d="M13.5 4.5h6v6M19.5 4.5L11 13"/><path d="M18 14v5.5H4.5V6H10"/>',
  nota: '<path d="M6 3.5h9l3.5 3.5v13.5H6z"/><path d="M9 11h6M9 14.5h6M9 7.5h3"/>',
  redes: '<circle cx="6" cy="12" r="2.5"/><circle cx="17.5" cy="5.5" r="2.5"/><circle cx="17.5" cy="18.5" r="2.5"/><path d="M8.2 10.8l7-4M8.2 13.2l7 4"/>',
  musica: '<path d="M9 17.5V5.5l10-2v12"/><circle cx="6.5" cy="17.5" r="2.5"/><circle cx="16.5" cy="15.5" r="2.5"/>',
  marcador: '<path d="M6.5 4h11v16.5L12 16.8l-5.5 3.7z"/>',
  caja: '<path d="M3.5 8L12 3.5 20.5 8v8.5L12 21l-8.5-4.5z"/><path d="M3.5 8L12 12.5 20.5 8M12 12.5V21"/>',
  // (Fase 9 · 5-dic) Los de Mi cuenta y el alta, donde quedaban emojis: los canales, las claves y los archivos.
  instagram: '<rect x="3.5" y="3.5" width="17" height="17" rx="4.5"/><circle cx="12" cy="12" r="4"/><path d="M17 7h.01"/>',
  facebook: '<path d="M14.5 21v-7.5h2.6l.5-3.5h-3.1V8c0-1 .5-1.6 1.7-1.6h1.6V3.3c-.6-.1-1.5-.2-2.5-.2-2.5 0-4.3 1.5-4.3 4.4V10H8.3v3.5H11V21"/>',
  globo: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.4 2.5 3.6 5.3 3.6 8.5s-1.2 6-3.6 8.5c-2.4-2.5-3.6-5.3-3.6-8.5s1.2-6 3.6-8.5z"/>',
  enchufe: '<path d="M9 3.5V8M15 3.5V8M6.5 8h11v3a5.5 5.5 0 0 1-11 0zM12 16.5v4"/>',
  llave: '<circle cx="8" cy="15.5" r="4"/><path d="M11 12.5L19.5 4M16 7.5l2.5 2.5M19.5 4L21 5.5"/>',
  enlace: '<path d="M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1"/><path d="M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1"/>',
  imagen: '<rect x="3.5" y="5" width="17" height="14" rx="2"/><path d="M3.5 15.5L8 11l4 4 2.5-2.5 6 6"/><circle cx="15.5" cy="9.5" r="1.2"/>',
};
(() => {
  const s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  s.setAttribute("aria-hidden", "true"); s.style.cssText = "position:absolute;width:0;height:0;overflow:hidden";
  s.innerHTML = Object.entries(ICONOS).map(([k, d]) => `<symbol id="i-${k}" viewBox="0 0 24 24">${d}</symbol>`).join("");
  (document.body || document.documentElement).prepend(s);
})();
function ico(n, clase = "") { return `<svg class="i${clase ? " " + clase : ""}" aria-hidden="true"><use href="#i-${ICONOS[n] ? n : "info"}"/></svg>`; }
// Las áreas y algunos avisos llegan de la configuración de la cuenta con un emoji: se cambia por su ícono si se conoce;
// si no, se deja el texto tal cual (escapado).
const EMOJI_A_ICONO = { "⚙️": "ajustes", "⚙": "ajustes", "🧹": "brillo", "🛡️": "escudo", "🛡": "escudo", "🗂️": "carpeta", "🗂": "carpeta", "🛒": "carrito", "🛠️": "herramienta", "🔧": "herramienta", "💬": "chat", "⭐": "estrella",
  "📦": "caja", "🚚": "caja", "💳": "nota", "🧾": "nota", "📍": "pin", "🎙": "mic", "🎙️": "mic", "📞": "telefono", "☎": "telefono", "👤": "persona", "👥": "personas", "🏷️": "etiqueta", "📣": "megafono", "🕒": "reloj", "📅": "calendario", "🍽️": "caja", "☕": "caja", "🚗": "caja", "🔑": "candado", "🧑‍💼": "persona", "💼": "carpeta" };
function icoDe(emoji) {
  const k = String(emoji ?? "").trim();
  if (EMOJI_A_ICONO[k]) return ico(EMOJI_A_ICONO[k]);
  return k && !/[<>&"']/.test(k) && k.length <= 4 ? k : ico("etiqueta");
}

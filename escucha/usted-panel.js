/* El panel de escucha de usted (N17 · 9-dic-2026, para la demo de Álvarez Barba; sirve para cualquier cuenta).
   Si la cuenta pide usted (config.trato = 'usted', llega con la cuenta como cuenta.trato), los textos de la página pasan por
   assets/usted.js: «¿Te ayudo con el panel?» → «¿Le ayudo con el panel?». Las cuentas de tú no cambian.
   Lo que NUNCA cambia: lo que llegó como dato (los mensajes de los clientes, los resúmenes y notas de los casos, el texto, los
   títulos y los hashtags de las piezas, lo que enseñó una persona, las respuestas del asistente). Dos defensas:
     1) los contenedores de contenido no se tocan (CONTENIDO_PANEL, además de los de usted.js);
     2) cada texto que llega del servidor (JSON) se anota; un texto de la página que es uno de esos datos (o una línea o un trozo
        largo de uno) no se convierte, y en un texto que mezcla la interfaz con un dato solo se convierte la parte de la interfaz. */
(function () {
  "use strict";
  var DATOS = new Set(), unido = "\u0001", cache = new Map(), MIN = 4, LARGO = 12;
  var limpio = function (s) { return String(s).replace(/\s+/g, " ").trim(); };
  function anotar(s) {
    var x = limpio(s); if (x.length < MIN || DATOS.has(x)) return;
    DATOS.add(x); unido += x + "\u0001"; cache.clear();
    // Cada línea y cada frase con formato (*negrita*) también: la página las pinta por separado.
    if (/[\n*_~]/.test(s)) String(s).split(/\n+|[*_~]+/).forEach(function (l) { var y = limpio(l); if (y.length >= MIN && !DATOS.has(y)) { DATOS.add(y); unido += y + "\u0001"; } });
  }
  function juntar(v, prof) {
    if (v == null || prof > 9) return;
    if (typeof v === "string") return anotar(v);
    if (Array.isArray(v)) { for (var i = 0; i < v.length; i++) juntar(v[i], prof + 1); return; }
    if (typeof v === "object") for (var k in v) if (Object.prototype.hasOwnProperty.call(v, k)) juntar(v[k], prof + 1);
  }
  // Todo lo que la página recibe del servidor pasa por Response.json(): ahí se anota (también antes de saber si la cuenta es de usted).
  try {
    var json0 = Response.prototype.json;
    Response.prototype.json = function () { return json0.call(this).then(function (j) { try { juntar(j, 0); } catch (e) {} return j; }); };
  } catch (e) { /* sin Response: no hay nada que anotar */ }

  var nucleo = function (s) { return limpio(s).replace(/^[\s«“"'(¿¡•·:-]+|[\s»”"')….,;:!?]+$/g, ""); };
  // ¿Este texto es un dato (o parte de uno)?
  function esDato(t) {
    var c = nucleo(t); if (c.length < MIN) return false;
    if (DATOS.has(c) || DATOS.has(limpio(t))) return true;
    return c.length >= LARGO && unido.indexOf(c) >= 0;
  }
  // Frases del panel que usted.js no conoce (revisadas una por una contra los textos de escucha/, la campana y las piezas). Van antes
  // del convertidor general; todas son de tú sin duda en su frase.
  var FRASES = [
    ["Tómalo con «", "Tómelo con «"], ["Tú los revisas aquí", "Usted los revisa aquí"], ["los revisas aquí", "los revisa aquí"], ["Toma fotos de", "Tome fotos de"], ["agenda un día de producción", "agende un día de producción"],
    ["Escríbeme o háblame", "Escríbame o hábleme"], ["toca una marca para filtrar", "toque una marca para filtrar"], ["Crea tu enlace personal", "Cree su enlace personal"], ["Vuelve a la lista", "Vuelva a la lista"],
    ["Pide un enlace nuevo", "Pida un enlace nuevo"], ["Escanea e instala", "Escanee e instale"], ["Escanea como", "Escanee como"], ["Escríbele", "Escríbale"], ["mándale una foto o llámalo", "mándele una foto o llámelo"],
    ["Deja una queja", "Deje una queja"], ["Empieza con una nota", "Empiece con una nota"], ["y mira cómo responde", "y mire cómo responde"], ["lo que le enseñaste", "lo que le enseñó"],
    ["Léela y corrígela", "Léala y corríjala"], ["Léela y", "Léala y"], ["Reemplázalo por", "Reemplácelo por"], ["Conéctala en Mi cuenta", "Conéctela en Mi cuenta"], ["Vuelve a conectar la página", "Vuelva a conectar la página"],
    ["No pongas nombres", "No ponga nombres"], ["toca Compartir", "toque Compartir"], ["Después activa los avisos", "Después active los avisos"], ["toca el micrófono", "toque el micrófono"], ["o no envías a nadie", "o no envía a nadie"],
    ["como si fueras un cliente", "como si fuera un cliente"], ["Prueba a ", "Pruebe a "],
    ["Retomaste el control", "Retomó el control"],
    ["y que quien compra termine recomendándote", "y que quien compra termine recomendándolos"],   // (D1) «Cómo aprende … de cada conversación»   // (D1 · 10-dic) el aviso del piloto automático al retomar el control desde el panel
  ];
  function frases(t) { for (var i = 0; i < FRASES.length; i++) if (t.indexOf(FRASES[i][0]) >= 0) t = t.split(FRASES[i][0]).join(FRASES[i][1]); return t; }
  var dePanel = function (t) { return typeof t === "string" && window.Usted ? Usted.de(frases(t)) : t; };
  // Convierte solo lo que no es dato. Los datos que aparecen dentro del texto quedan tal cual.
  function convertir(o) {
    if (cache.has(o)) return cache.get(o);
    var r = o;
    if (window.Usted && dePanel(o) !== o && !esDato(o)) {
      var marca = new Array(o.length + 1).join("0").split(""), hay = false;
      DATOS.forEach(function (d) { if (d.length < 8 || d.indexOf(" ") < 0) return;   // una sola palabra («cliente», «Taller») no se protege dentro de una frase
        var i = o.indexOf(d); while (i >= 0) { hay = true; for (var k = i; k < i + d.length; k++) marca[k] = "1"; i = o.indexOf(d, i + d.length); } });
      if (!hay) r = dePanel(o);
      else { r = ""; var i0 = 0; for (var i = 1; i <= o.length; i++) if (i === o.length || marca[i] !== marca[i0]) { var seg = o.slice(i0, i); r += marca[i0] === "1" ? seg : dePanel(seg); i0 = i; } }
    }
    if (cache.size > 4000) cache.clear();
    cache.set(o, r);
    return r;
  }
  // Los contenedores de contenido del panel (además de los de usted.js): mensajes, citas, preguntas de los clientes, conversación
  // del caso, resúmenes y detalles de casos, piezas y su vista previa, la lectura de la semana, lo enseñado y los dos chats.
  var CONTENIDO_PANEL = ".msg .t,.cita,#preguntas span,#conv,.g-b,#entChat .bu,.ent-cuerpo p,.tarjeta .r,.tarjeta .det,.kanban .r,#lateral .res,#reporte,#csReporte,#tel,#csVisor,#csLista .txt,.gancho,.txt,.cs-pq,.cs-nota,.cs-aj,.p-pq,.h-que,.pz-t,#piezas,#historial,#lectura";
  var puesto = false;
  window.UstedPanel = {
    // cuenta: la que llega con «datos» o «panel». Devuelve true si la página quedó de usted.
    poner: function (cuenta) {
      if (!window.Usted) return false;
      var ud = cuenta && cuenta.trato === "usted";
      if (ud && !puesto) { puesto = true; if (Usted.excluir) Usted.excluir(CONTENIDO_PANEL); Usted.vigilar(function () { return true; }, convertir); }
      Usted.poner(ud ? "usted" : "tu");
      return ud;
    },
    // Un texto fijo que la página pone dentro de un contenedor de contenido (el saludo del asistente, «Tú» en la prueba).
    de: function (t) { return window.Usted && Usted.activo ? dePanel(t) : t; },
    convertirFijo: dePanel,
    esDato: esDato,
  };
})();

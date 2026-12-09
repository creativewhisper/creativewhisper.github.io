/* Trato de usted en Studio y Mi cuenta (N15 · 8-dic-2026, para la demo de Álvarez Barba; sirve para cualquier cuenta).
   Las páginas se escriben de tú. Si la cuenta pide usted (config.trato = 'usted', llega en «inicio» como cuenta.trato), los textos
   en español pasan por este convertidor: «Toca tu pieza» → «Toque su pieza». Las cuentas de tú y el inglés no cambian.
   Cómo se usa:
     · Studio: el `t` de app.js (y el de piezas, marcas y equipo) llama a Usted.de(texto) cuando Usted.activo.
     · Mi cuenta (se escribe en español sin `t`): Usted.vigilar(conoce) convierte en la página solo los textos que el diccionario de
       la interfaz reconoce (cuenta/en.js, vía CWIdioma.conoce). Lo que escribe la persona o sus clientes (mensajes, piezas, nombres)
       no está en el diccionario y no se toca.
   Reglas: palabras completas y frases revisadas una por una contra los textos de Studio y Mi cuenta. Es idempotente: un texto que
   ya está de usted (Ads, «Crear un post», Producción) no cambia. Por eso no hay reglas para formas que también son de usted o de
   tercera persona («elige», «usa», «pasa», «sigue», «queda», «vuelve»…): esas van solo en frases donde son de tú sin duda. */
(function () {
  "use strict";
  var LET = "A-Za-zÁÉÍÓÚÜÑáéíóúüñ";
  // tú → usted. Una clave en minúscula vale también con mayúscula inicial («Puedes» → «Puede»).
  var PAL = {
    // pronombres y posesivos
    "tu": "su", "tus": "sus", "te": "le", "ti": "usted", "tú": "usted", "contigo": "con usted", "tuyo": "suyo", "tuya": "suya", "tuyos": "suyos", "tuyas": "suyas",
    // presente
    "puedes": "puede", "quieres": "quiere", "tienes": "tiene", "ves": "ve", "vas": "va", "sabes": "sabe", "haces": "hace", "eliges": "elige", "afinas": "afina", "alcanzas": "alcanza",
    "apruebas": "aprueba", "atiendes": "atiende", "borras": "borra", "cambias": "cambia", "confirmas": "confirma", "dejas": "deja", "descartas": "descarta", "entras": "entra",
    "hablas": "habla", "miras": "mira", "pegas": "pega", "pides": "pide", "propones": "propone", "publicas": "publica", "quedas": "queda", "recreas": "recrea", "subes": "sube",
    "vendes": "vende", "vuelves": "vuelve", "sueles": "suele", "sigues": "sigue", "prefieres": "prefiere", "usas": "usa", "necesitas": "necesita", "llevas": "lleva", "estás": "está",
    "eres": "es", "has": "ha", "escribes": "escribe", "tocas": "toca", "conectas": "conecta", "buscas": "busca", "das": "da", "empiezas": "empieza", "terminas": "termina",
    "recibes": "recibe", "guardas": "guarda", "creas": "crea", "pagas": "paga", "agregas": "agrega", "decides": "decide", "cuentas con": "cuenta con",
    // subjuntivo
    "apruebes": "apruebe", "conectes": "conecte", "digas": "diga", "elijas": "elija", "estés": "esté", "lances": "lance", "quieras": "quiera", "respondas": "responda", "revises": "revise",
    "que toques": "que toque", "uses": "use", "dejes": "deje", "prefieras": "prefiera", "necesites": "necesite", "cambies": "cambie", "subas": "suba", "pegues": "pegue", "tengas": "tenga",
    "puedas": "pueda", "veas": "vea", "vuelvas": "vuelva", "borres": "borre", "guardes": "guarde", "pidas": "pida", "sepas": "sepa", "hagas": "haga", "hayas": "haya", "escribas": "escriba",
    "elimines": "elimine", "confirmes": "confirme", "agregues": "agregue", "termines": "termine", "empieces": "empiece", "decidas": "decida", "actives": "active", "enciendas": "encienda",
    // pretérito y futuro
    "pediste": "pidió", "volviste": "volvió", "aprobaste": "aprobó", "creaste": "creó", "pegaste": "pegó", "propusiste": "propuso", "revisaste": "revisó", "usaste": "usó", "viste": "vio",
    "elegiste": "eligió", "cambiaste": "cambió", "escribiste": "escribió", "dijiste": "dijo", "hiciste": "hizo", "conectaste": "conectó", "guardaste": "guardó", "descartaste": "descartó",
    "tocaste": "tocó", "pusiste": "puso", "subiste": "subió", "diste": "dio", "pagaste": "pagó", "empezaste": "empezó", "terminaste": "terminó", "agregaste": "agregó",
    "verás": "verá", "podrás": "podrá", "tendrás": "tendrá", "recibirás": "recibirá", "sabrás": "sabrá", "quedarás": "quedará", "necesitarás": "necesitará", "pagarás": "pagará",
    // infinitivo o gerundio + te
    "ayudarte": "ayudarle", "avisarte": "avisarle", "llevarte": "llevarle", "escribirte": "escribirle", "mostrarte": "mostrarle", "darte": "darle", "decirte": "decirle", "recordarte": "recordarle",
    "contarte": "contarle", "preguntarte": "preguntarle", "mandarte": "mandarle", "enviarte": "enviarle", "responderte": "responderle", "atenderte": "atenderle", "guiarte": "guiarle",
    "ayudándote": "ayudándole", "llevándote": "llevándole",
    // imperativo (con mayúscula: al inicio de una frase o en un botón; en minúscula son ambiguos y van en FRASES)
    "Abre un chat": "Abra un chat", "Agrega": "Agregue", "Arrastra": "Arrastre", "Conecta": "Conecte", "Corrige": "Corrija", "Desliza": "Deslice", "Elige": "Elija", "Escribe": "Escriba",
    "Guarda": "Guarde", "Haz": "Haga", "Ingresa": "Ingrese", "Investiga": "Investigue", "Mantén": "Mantenga", "Pega": "Pegue", "Pon": "Ponga", "Revisa": "Revise", "Sube": "Suba",
    "Toca": "Toque", "Trae": "Traiga", "Mira": "Mire", "Comparte": "Comparta", "Empieza por uno": "Empiece por uno", "Studio, ingresa con": "Studio, ingrese con", "pregúntame": "pregúnteme", "Escoge": "Escoja",
    "Cambia cada": "Cambie cada", "Termina tu": "Termine su", "Copia esta": "Copie esta", "Deja uno": "Deje uno", "Arma una": "Arme una", "Toma una": "Tome una", "Aprueba algunas": "Apruebe algunas",
    "Mejora tu": "Mejore su", "Ten en cuenta": "Tenga en cuenta",
    "Fíjate": "Fíjese", "Asegúrate": "Asegúrese", "Espera": "Espere", "Vuelve cuando": "Vuelva cuando", "Vuelve en un rato": "Vuelva en un rato", "Ve a": "Vaya a",
    // imperativo con pronombre
    "conéctalo": "conéctelo", "créalo": "créelo", "cuéntanos": "cuéntenos", "inténtalo": "inténtelo", "mírala": "mírela", "míralas": "mírelas", "míralo": "mírelo", "pregúntale": "pregúntele",
    "pégalo": "péguelo", "pídele": "pídale", "revísala": "revísela", "revísalo": "revíselo", "tócalos": "tóquelos", "tócala": "tóquela", "tócalo": "tóquelo", "agrégala": "agréguela",
    "agrégalo": "agréguelo", "apruébala": "apruébela", "apruébalo": "apruébelo", "apruébalas": "apruébelas", "bórralo": "bórrelo", "bórrala": "bórrela", "corrígelo": "corríjalo",
    "corrígela": "corríjala", "elígelos": "elíjalos", "elígela": "elíjala", "envíalo": "envíelo", "investígalo": "investíguelo", "muévelas": "muévalas", "muévela": "muévala",
    "quítalo": "quítelo", "quítala": "quítela", "respóndelo": "respóndalo", "súbela": "súbala", "súbelos": "súbalos", "úsala": "úsela", "úsalo": "úselo", "avísanos": "avísenos",
    "escríbenos": "escríbanos", "dinos": "díganos", "pídenos": "pídanos", "dile": "dígale", "ponle": "póngale", "guárdala": "guárdela", "guárdalo": "guárdelo", "descárgala": "descárguela",
    "descárgalo": "descárguelo", "cámbialo": "cámbielo", "cámbiala": "cámbiela", "ábrelo": "ábralo", "ábrela": "ábrala", "cópiala": "cópiela", "cópialo": "cópielo", "pruébalo": "pruébelo",
    "revísalas": "revíselas", "revísalos": "revíselos", "tócalas": "tóquelas", "dale": "dele", "hazlo": "hágalo", "ponlo": "póngalo", "ponla": "póngala", "súbelo": "súbalo", "súbelas": "súbalas",
    // tú + te: el «se» de usted
    "te lo": "se lo", "te la": "se la", "te los": "se los", "te las": "se las",
    // imperativo en minúscula, solo en frases donde es de tú sin duda (revisadas contra los textos; una frase genérica como
    // «y elige» no sirve: «y eliges» de tú pasa a «y elige» de usted y no se puede volver a tocar)
    "y elige qué": "y elija qué", "y elige «": "y elija «", "o elige «": "o elija «", "o elige más": "o elija más", "o elige de": "o elija de", "elige uno desde": "elija uno desde",
    "elige las que podemos": "elija las que podemos", "elige la otra": "elija la otra", "pon el dato": "ponga el dato", "Primero pon": "Primero ponga", "o crea una": "o cree una",
    "baja una cantidad o mejora": "baje una cantidad o mejore",
    "o crea el": "o cree el", "y crea la que": "y cree la que", "o espera a": "o espere a", "o sube una": "o suba una", "o sube el": "o suba el", "o sube la": "o suba la",
    "guarda las que": "guarde las que", "y vuelve a intentar": "y vuelva a intentar", "(toca uno": "(toque uno", ": toca «": ": toque «", "confirma y toca": "confirme y toque",
    "no marcas esto": "no marca esto", "y marcas los": "y marca los", "le des": "le dé", "revisa el usuario": "revise el usuario", "mira qué falta": "mire qué falta",
    "toca «Agregar": "toque «Agregar",
    // Mi cuenta (textos de cuenta/en.js), revisados uno por uno
    "olvidaste": "olvidó", "olvidas": "olvida", "ingresas": "ingresa", "pasas": "pasa", "compartas": "comparta", "repitas": "repita", "llegaste": "llegó", "entraste": "entró",
    "cierras": "cierra", "cuéntale": "cuéntele", "págalo": "páguelo", "súbenos": "súbanos", "conéctalos": "conéctelos", "pégala": "péguela", "revócala": "revóquela",
    "escríbela": "escríbala", "créala": "créela", "enlázala": "enlácela", "Conexiones de IA y crea otra": "Conexiones de IA y cree otra", "quitarte a ti mismo": "quitarse a usted mismo", "Para esto entra con": "Para esto entre con", "y entra a tu cuenta": "y entre a su cuenta", "crea tu contraseña": "cree su contraseña", "Cambia tu contraseña": "Cambie su contraseña",
    "escribe el nombre de tu cuenta": "escriba el nombre de su cuenta", "Antes, descarga tus datos": "Antes, descargue sus datos",
    "Abre el selector, entra a la carpeta y elige las fotos": "Abra el selector, entre a la carpeta y elija las fotos", "Usa al menos": "Use al menos", "Usa como máximo": "Use como máximo",
    "Combina mayúsculas": "Combine mayúsculas", "Evita palabras": "Evite palabras", "o ingresa con": "o ingrese con", "contraseña, ingresa con": "contraseña, ingrese con",
    "Para esto ingresa con": "Para esto ingrese con", "Sal e ingresa": "Salga e ingrese", "olvidas, ingresa con": "olvida, ingrese con", "Solicita tu": "Solicite su", "solicita tu prueba": "solicite su prueba",
    "escribe tu correo arriba": "escriba su correo arriba", "— elige un plan": "— elija un plan", "Libera espacio o mejora tu": "Libere espacio o mejore su", "Sube o conecta": "Suba o conecte",
    "Escanea este código": "Escanee este código", "y toca «Instalar»": "y toque «Instalar»", "y vuelve a conectar": "y vuelva a conectar", "sube tus fotos en Archivos": "suba sus fotos en Archivos",
    ", toca «Invitar personas», escribe": ", toque «Invitar personas», escriba", "): entra a": "): entre a", "no lo des": "no lo dé",
    "entra con tu Facebook, elige tu negocio": "entre con su Facebook, elija su negocio", "Al terminar vuelve aquí": "Al terminar vuelva aquí", "termina el pago": "termine el pago",
    "descripción escribe la referencia": "descripción escriba la referencia", "paga el total": "pague el total", "te equivocaste de archivo, sube otro": "se equivocó de archivo, suba otro",
    "Ingresas con tu correo": "Usted ingresa con su correo", "aceptas": "acepta", "Completa tu": "Complete su",
    // «Crear un post» (las mismas decisiones de N7 en panel/crear.js) y los consejos del control de calidad (mercado-cliente)
    "Si no, sube otra": "Si no, suba otra", "Quita lo que tienes": "Quite lo que tiene", "Tú dices qué": "Usted dice qué", "Si permites usar": "Si permite usar",
    "Cambia lo que quieras": "Cambie lo que quiera", "lee por qué y decide": "lea por qué y decida", "Permite usar la foto": "Permita usar la foto", "primero pon el presupuesto": "primero ponga el presupuesto",
    "mírala tú y decide": "mírela usted y decida", "Describe mejor": "Describa mejor", "o sube una foto": "o suba una foto", "pide la escena": "pida la escena", "Completa tus": "Complete sus", "Entra a tu": "Entre a su", "Entra con tu": "Entre con su", "Termina de configurar": "Termine de configurar", "Genera otra": "Genere otra",
  };
  var cap = function (s) { return s.charAt(0).toUpperCase() + s.slice(1); };
  var M = Object.create(null);
  Object.keys(PAL).forEach(function (k) { M[k] = PAL[k]; if (k.charAt(0) === k.charAt(0).toLowerCase() && !(cap(k) in PAL)) M[cap(k)] = cap(PAL[k]); });
  // Idempotente: si lo que sale de una regla es a su vez una clave («Eliges» → «Elige», que es imperativo), esa regla no se usa.
  Object.keys(M).forEach(function (k) { if (M[k] in M) delete M[k]; });
  var esc = function (s) { return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); };
  var claves = Object.keys(M).sort(function (a, b) { return b.length - a.length; });
  // Palabras completas: una clave que empieza o termina con letra no se toma de dentro de otra palabra («tu» no cambia en «tubo»).
  var LETRA = new RegExp("[" + LET + "]");
  var RE = new RegExp("([^" + LET + "])?(" + claves.map(function (k) { return esc(k) + (LETRA.test(k.charAt(k.length - 1)) ? "(?![" + LET + "])" : ""); }).join("|") + ")", "g");
  // Una sola pasada: lo que ya se cambió no se vuelve a cambiar («eliges» → «elige» no pasa después a «elija»).
  // Solo textos: una lista u otro valor (p. ej. los nombres de los días que pasan por `t`) vuelve tal cual.
  function de(texto) {
    if (typeof texto !== "string") return texto;
    return texto.replace(RE, function (m, antes, k, pos, s) {
      if (antes === undefined && pos > 0 && LETRA.test(k.charAt(0)) && LETRA.test(s.charAt(pos - 1))) return m;   // a mitad de una palabra
      return (antes || "") + M[k];
    });
  }

  var activo = false, vigila = null, conoce = null, obs = null, convertir = de;
  // Nunca se toca lo que no es la interfaz: el texto, los títulos y los hashtags de las piezas (lo que se publica tiene la voz de la
  // marca, no el usted de la cuenta), los mensajes del chat, lo que se escribe y las muestras. Además, solo se convierte lo que el
  // diccionario de la interfaz conoce (CWIdioma.conoce).
  var CONTENIDO = "script,style,code,textarea,[data-nt],[data-contenido],[data-pz],.pz-t-tit,.pz-t-m,.pz-redes,.pz-r-caja,.pz-r-cap,.pz-msgs,.pz-insp,.pz-reel,.mu,.cap,.grid3,#pzTexto,.ae-m";
  var fuera = function (el) { return !el || !!(el.closest && el.closest(CONTENIDO)); };
  // (9-dic · N17) Una página puede sumar sus propios contenedores de contenido (el panel de escucha: mensajes, casos, piezas).
  var excluir = function (sel) { if (sel) CONTENIDO += "," + sel; };
  var ATR = ["placeholder", "aria-label", "title", "alt"];
  var norm = function (x) { return String(x).replace(/\s+/g, " ").trim(); };
  function nodo(n) {
    var o = n.nodeValue; if (!o || !/[A-Za-zÁÉÍÓÚáéíóúÑñ]/.test(o) || n.__ud === o || fuera(n.parentElement)) return;
    if (!conoce(norm(o))) return;
    var v = convertir(o); if (v === o) return;
    n.__tu = o; n.__ud = v; n.nodeValue = v;
  }
  function atributos(el) {
    if (fuera(el)) return;
    for (var i = 0; i < ATR.length; i++) { var a = ATR[i], o = el.getAttribute && el.getAttribute(a); if (!o) continue; el.__udA = el.__udA || {};
      if (el.__udA[a] && el.__udA[a].ud === o) continue; if (!conoce(norm(o))) continue; var v = convertir(o); if (v === o) continue; el.__udA[a] = { tu: o, ud: v }; el.setAttribute(a, v); }
  }
  function recorrer(raiz) {
    if (!activo || !conoce || !raiz) return;
    if (raiz.nodeType === 3) return nodo(raiz);
    if (raiz.nodeType !== 1 && raiz.nodeType !== 9) return;
    if (raiz.nodeType === 1) atributos(raiz);
    var w = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, null), n;
    while ((n = w.nextNode())) { if (n.nodeType === 3) nodo(n); else atributos(n); }
  }
  function deshacer() {
    var w = document.createTreeWalker(document.documentElement, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, null), n;
    while ((n = w.nextNode())) {
      if (n.nodeType === 3) { if (n.__tu != null && n.nodeValue === n.__ud) n.nodeValue = n.__tu; n.__tu = n.__ud = undefined; }
      else if (n.__udA) { for (var a in n.__udA) if (n.getAttribute(a) === n.__udA[a].ud) n.setAttribute(a, n.__udA[a].tu); n.__udA = undefined; }
    }
  }
  var es = function () { return !window.CWIdioma || CWIdioma.idioma !== "en"; };
  function aplicarDom() {
    if (!conoce) return;
    if (activo && es()) {
      recorrer(document.documentElement);
      if (!obs && typeof MutationObserver !== "undefined") {
        obs = new MutationObserver(function (ms) { if (!activo || !es()) return; for (var i = 0; i < ms.length; i++) { var m = ms[i];
          if (m.type === "characterData") nodo(m.target); else if (m.type === "attributes") atributos(m.target); else for (var j = 0; j < m.addedNodes.length; j++) recorrer(m.addedNodes[j]); } });
        obs.observe(document.documentElement, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATR });
      }
    } else deshacer();
  }
  var api = {
    de: de,
    excluir: excluir,
    get activo() { return activo; },
    // trato: «usted» o cualquier otra cosa (tú). Devuelve true si cambió.
    poner: function (trato) { var a = trato === "usted"; if (a === activo) return false; activo = a; aplicarDom(); return true; },
    // Mi cuenta: convierte en la página los textos que conoce el diccionario de la interfaz.
    // (9-dic · N17) El panel de escucha pasa su propio convertidor (protege lo que llegó como dato: mensajes, casos, piezas).
    vigilar: function (fn, conv) { conoce = fn; if (typeof conv === "function") convertir = conv; aplicarDom(); if (window.CWIdioma && CWIdioma.alCambiar && !vigila) { vigila = true; CWIdioma.alCambiar(function () { aplicarDom(); }); } },
    // Los textos fijos del asistente (el campo y la nota); sus mensajes no se tocan.
    asistente: function () { if (!activo || !es()) return; var p = document.querySelector(".ae-f input"); if (p && p.placeholder) p.placeholder = de(p.placeholder);
      var n = document.querySelector(".ae-n"); if (n) n.textContent = de(n.textContent); var e = document.querySelector(".ae-f input[aria-label]"); if (e) e.setAttribute("aria-label", de(e.getAttribute("aria-label"))); },
  };
  window.Usted = api;
})();

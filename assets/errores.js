/* Errores a la vista del cliente (Fase 9 · 5-dic-2026, revisión de Matías: «que todo tenga sentido para el cliente»).
   Ningún error técnico debe llegarle a una persona. Lo que el servidor dice en palabras simples pasa tal cual; lo técnico
   (un fallo del código, una respuesta incompleta, la red caída, un mensaje del proveedor en inglés) se cambia por un
   mensaje humano, y el detalle queda en la consola para quien da soporte.
     CWError.texto(x)            → el mensaje para mostrar (x es un error o un texto)
     CWError.texto(x, respaldo)  → igual, pero si era técnico se muestra `respaldo`
     CWError.tecnico(x)          → true si el mensaje no se debe mostrar
   Lo usan Studio, Mi cuenta y el panel de escucha. No guarda ni envía nada. */
"use strict";
window.CWError = (() => {
  const EN = () => !!(window.CWIdioma && window.CWIdioma.idioma === "en");
  const RED = /failed to fetch|networkerror|network error|load failed|fetch failed|network request failed|err_internet|err_network|err_connection|err_name_not_resolved|the internet connection appears/i;
  const TEC = /cannot (read|set|access|convert)|undefined|is not (a function|defined|iterable|an object|a constructor|valid json)|unexpected (token|end|identifier)|\bnull\b|\bNaN\b|\[object |\b(syntax|type|reference|range|eval|uri)error\b|aborted|aborterror|\btimeout\b|timed out|stack|exception|violates|constraint|duplicate key|relation "|column "|\bpgrst|sqlstate|\bjwt\b|internal server error|bad gateway|service unavailable|gateway time|^http \d|^\d{3}$|<html|<!doctype|invalid input syntax|permission denied for|function .* does not exist/i;
  const mensaje = (x) => (typeof x === "string" ? x : String((x && x.message) ?? "")).trim();
  const deCodigo = (x) => !!x && typeof x === "object" && (x instanceof TypeError || x instanceof ReferenceError || x instanceof SyntaxError || x instanceof RangeError || (typeof DOMException !== "undefined" && x instanceof DOMException));
  const sinRed = (x) => RED.test(mensaje(x)) || (typeof navigator !== "undefined" && navigator.onLine === false);
  const tecnico = (x) => { const m = mensaje(x); return !m || sinRed(x) || deCodigo(x) || TEC.test(m); };
  function texto(x, respaldo) {
    if (!tecnico(x)) return mensaje(x);
    try { if (x && typeof x === "object" && !x.__visto) { x.__visto = true; console.warn("[Digital Whisper] detalle para soporte:", x); } } catch (e) { /* un error que no se deja marcar */ }
    if (sinRed(x)) return EN() ? "We could not connect. Check your internet and try again." : "No pudimos conectar. Revisa tu internet e inténtalo otra vez.";
    return respaldo || (EN() ? "Something did not load properly. Please try again." : "Algo no cargó bien. Inténtalo otra vez.");
  }
  return { texto, tecnico, sinRed };
})();

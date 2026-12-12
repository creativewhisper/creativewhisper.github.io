// Oficina CW · «Hoy» → «Piezas que se pasaron de su fecha» (V1 · 11-dic-2026, pedido de Matías: «¿Qué pasa con los posts que pasan
// del día de publicación sin ser aprobados?»). Por cuenta: cuántas piezas se pasaron de su fecha sin aprobar (no salen solas ni tarde:
// el cliente elige fecha nueva, «Publicar ya» o descartar) y cuántas de MAÑANA siguen sin aprobar. Solo lee lo que ya trae
// panel-cliente → «cuentas» (vencidas, sin_aprobar_manana). Aquí no se mueve, aprueba ni descarta nada.
(function () {
  "use strict";
  const H = window.OfiHoy, L = window.OfiLugares; if (!H || !L) return;
  const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
  H.bloque(() => {
    const cs = (typeof cuentasCli !== "undefined" ? cuentasCli : []).filter((c) => c.estado === "activa" && (Number(c.vencidas) > 0 || Number(c.sin_aprobar_manana) > 0));
    if (!cs.length) return null;
    cs.sort((a, b) => (Number(b.vencidas) || 0) - (Number(a.vencidas) || 0));
    return { titulo: "Piezas que se pasaron de su fecha", filas: cs.map((c) => {
      const v = Number(c.vencidas) || 0, m = Number(c.sin_aprobar_manana) || 0;
      return { color: v ? "var(--torote)" : "var(--bataka)", etq: v ? "Vencidas" : "Mañana",
        t: v ? `${c.nombre}: ${plural(v, "pieza se pasó", "piezas se pasaron")} de su fecha sin aprobar` : `${c.nombre}: ${plural(m, "pieza de mañana sin aprobar", "piezas de mañana sin aprobar")}`,
        s: [v ? "No salen solas ni tarde: la cuenta elige fecha nueva, «Publicar ya» o descartar" : "", m && v ? plural(m, "pieza de mañana sin aprobar", "piezas de mañana sin aprobar") : "", c.modo_demo ? "demo" : ""].filter(Boolean).join(" · "),
        boton: "Ver", ir: () => L.ir("cta_contenido", { cuenta: c.id }) };
    }) };
  });
})();

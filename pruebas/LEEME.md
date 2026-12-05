# Pruebas automáticas de creativewhisper.net

Recorren la web como una persona (Playwright, Chromium) en computadora y en celular, en español y en inglés.
No envían formularios, no aceptan nada real y no usan claves.

## Qué revisan

| Archivo | Qué comprueba |
|---|---|
| `web.spec.mjs` | Cada página abre, está en su idioma, no deja errores en la consola, no se desborda, sus imágenes cargan y tienen `alt`, sus enlaces internos y anclas existen, accesibilidad básica (axe), contraste en las páginas del producto, redirecciones, sitemap y robots. También que no se vea el nombre anterior del servicio. |
| `contenido-fase4.spec.mjs` | Revisión del 4-dic · Fase 4: «Aprobar» (Studio) y «Contenido» (Mi cuenta) como tablero de piezas grandes, por día, tipo y estado; de dónde salió cada una (tu gente, tu mercado, tu pedido, tu marca) con etiqueta y filtro; «Por qué se hizo» con los mensajes y su conversación o la publicación del Mercado; cómo se ve en Instagram, TikTok y Facebook («más» y lo que tapa la interfaz); calendario para arrastrar con la mejor hora; 2 o 3 opciones con el costo antes; «Quedarme con esta»; reels con alcance; las mismas acciones en las dos pantallas y ninguna ventana del navegador. Respuestas simuladas. |
| `diaria.spec.mjs` | Revisión del 4-dic · Fase 2 (mejora 1): la prueba diaria del sitio real. Las páginas y las funciones responden sin sesión (4xx rápido, nunca 5xx); «Mi cuenta» pide correo y contraseña; y el recorrido créditos → crear un post → aprobarlo, con respuestas simuladas (nada se crea, se aprueba ni se cobra). La corre la Action cada mañana contra creativewhisper.net; a las 07:51 la oficina lee el resultado y, si falló, deja una tarjeta (Oficina → Salud). |
| `cookies.spec.mjs` | El aviso de cookies aparece, el píxel de Meta no se pide antes del permiso, «Rechazar» se respeta y «Aceptar» lo carga. Las páginas del cliente no cargan el píxel. |
| `idioma.spec.mjs` | El botón ES/EN lleva a la página equivalente y no rebota. En cuenta, panel, alta y API no quedan textos en español en la versión en inglés. |
| `dw.spec.mjs` | Digital Whisper: las 5 mascotas se dibujan y se mueven, el formulario avisa lo que falta sin enviar nada, y la página no tiene precios ni nombres de proveedores. |
| `cliente.spec.mjs` | Cuenta, panel y alta sin haber entrado: dicen qué hacer, tienen ayuda y no dejan errores. |
| `privacidad-cuenta.spec.mjs` | Fase 11.6b: `/privacidad/{cuenta}` (la política de cada empresa, que en GitHub Pages pasa por `404.html`) se pinta como texto sin HTML de afuera, con el aviso de borrador legal, las versiones y el inglés. La respuesta de la base se simula en la prueba. |
| `politicas-estaticas.spec.mjs` | Fase 11.6c: las páginas estáticas de `/privacidad/{cuenta}` (las escribe `.github/politicas/generar.mjs`, que tiene sus propias pruebas en `generar.test.mjs`) responden 200, no piden nada a la base, no tienen scripts en línea y sus enlaces a versiones e inglés existen. `/privacidad` (la política de CW) sigue igual. |
| `mercado.spec.mjs` | Fase 11B · 8a: la pantalla «Mercado» del panel. Están «Investigar el mercado» y «Recrear con mi marca», el ranking de 7, 14 y 30 días ordenado por tamaño de cuenta, el cruce con la escucha, la lista configurable y el asistente de la página. Lo que viene de otras cuentas se escribe como texto (sin HTML) y los enlaces solo van a Instagram. Lo recreado queda por aprobar. En inglés no quedan textos en español. Una cuenta sin el módulo no ve la pantalla. Las respuestas del servidor se simulan. |
| `resultados-creditos.spec.mjs` | Revisión del 4-dic · Fase 2 (mejoras 9 y 4): «A este ritmo te alcanzan hasta el…» con «Mejorar plan» resaltado en Studio y en Mi cuenta (y «para todo el mes» si alcanzan; en inglés también); «Lo que funcionó» en el Inicio de Studio con el veredicto contra el promedio de la cuenta, «Haz más de esto», lo que funcionó menos y «Crear uno parecido» que abre «Crear un post» con el pedido escrito. Las respuestas del servidor se simulan. |
| `referencias.spec.mjs` | Fase 11B · 8b: «Recrear algo que me gustó» e «Ideas del día» en la pantalla «Mercado». Un enlace de Instagram o TikTok sin captura pide la captura y no envía nada; la página nunca pide nada a una red social; la captura se manda una sola vez, achicada y en JPG; el análisis y los motivos se escriben como texto; las ideas se deslizan y se guardan, se pasan o se crean; desde la 8c las ideas no se generan solas al abrir: el botón dice su costo («Ideas del día · 2 créditos») y, sin cupo, se muestra el límite (402); en inglés no quedan textos en español; sin el permiso de la cuenta no aparece nada, y quien solo lee no puede crear. Las respuestas del servidor se simulan. |
| `entrar.spec.mjs` | El enlace «Entrar» («Log in» en inglés) está en la barra superior de las páginas públicas principales (CW y Digital Whisper), se ve en computadora y en celular sin abrir el menú, queda dentro de la pantalla y lleva a `/cuenta/` en el idioma de la página, que sin sesión muestra la vista para entrar. |
| `ancho.spec.mjs` | En una computadora de 1920 px, `/cuenta/` y `/panel/` usan el ancho (el contenedor principal mide más de 1300 px), el panel de gerencia que va dentro de `/cuenta/` pone los indicadores de 4 en 4 (o 6 en fila) y su barra de filtros no se corta. A 390 px nada se sale de la pantalla. Las respuestas del servidor se simulan. |
| `crear-escena.spec.mjs` | Revisión del 4-dic · Fase 1: «Crear un post» con imagen nueva. Con permiso de fotos sale por la ruta escena; la galería «Foto de producto de referencia» muestra miniaturas con nombres para personas, deja elegir hasta 2 y subir otra ahí mismo; «Ver cómo la vamos a pedir» muestra la escena, se ajusta y viaja con el pedido sin gastar antes; sin permiso sigue la ruta de antes y una línea dice qué se gana. Las respuestas del servidor se simulan. |
| `pedir-cambio.spec.mjs` | Revisión del 4-dic · Fase 1: «Pedir cambio» automático en «Aprobar» de Studio y en la pestaña Contenido de Mi cuenta. El texto se cambia al momento y se ve el antes y el después; se puede volver a la versión anterior; la imagen avisa el costo antes y, al confirmar, se rehace solo esa lámina; si se cancela no se gasta; una duda se pregunta en una línea; lo que no se puede hacer solo va al equipo como antes. Las respuestas del servidor se simulan. |
| `archivos-lote.spec.mjs` | Revisión del 4-dic · Fase 1: archivos en lote en «Tu marca» (Studio) y en «Archivos» (Mi cuenta). Casillas, «Seleccionar todo», contador, una sola confirmación que dice cuántos se borran y avisa si alguno está en una pieza que todavía no se publica, una sola llamada al servidor y nombres para personas en lugar de nombres de archivo. Las respuestas del servidor se simulan. |
| `salud-oficina.spec.mjs` | Revisión del 4-dic · Fase 2 (mejoras 2 y 3): pestaña «Salud» de la oficina. Avisos al 80 % de cualquier tope, prueba diaria y sondeo de funciones, gasto diario en Higgsfield y Claude, errores por función, imágenes que rechaza el control por ruta, y costo y margen por cliente y por plan (con cambio de mes). Sin scroll de lado en el celular. Las respuestas del servidor se simulan. |
| `escucha-tuteo-iconos.spec.mjs` | Revisión del 4-dic · Fase 3: el panel de escucha tutea en todas sus pestañas (también el detalle de un caso y su guía), usa íconos propios en SVG en lugar de emojis en la navegación, los títulos, los indicadores y los botones (las áreas que llegan con un emoji se cambian por su ícono) y muestra un solo asistente por pantalla: suelto enseña su botón; dentro de Mi cuenta no, y avisa a la página de afuera cuando su guía se abre. Las respuestas del servidor se simulan (`sentimiento-datos.mjs`). |
| `sentimiento.spec.mjs` | Revisión del 4-dic · Fase 3: el panel de sentimiento se entiende. Las cinco familias con su cuenta; al tocar una se ven los mensajes exactos con canal y fecha, cómo cambia en el tiempo y por canal, y se puede filtrar todo el panel por ella; la conversación exacta de cualquier mensaje, con la respuesta de la propia cuenta como contexto (no cuenta como cliente), también en el detalle de un caso; «¿Cómo se calcula?» con el promedio, cuántos mensajes hay detrás, el aviso de muestra chica y la regla de las familias; «Actualizar» pide los comentarios nuevos y recarga; «Traer comentarios anteriores» por red dice qué encontró y Facebook queda listo y apagado; con la hoja abierta nada se sale de la pantalla. Las respuestas del servidor se simulan. |
| `aprende.spec.mjs` | Revisión del 4-dic · Fase 3: el panel de sentimiento actúa. «De lo que dicen a contenido»: una pregunta frecuente → post que responde, un elogio → prueba social (pide el permiso; sin él la pieza queda por confirmar) y una queja repetida → aclaración; cada pieza dice por qué y cuánto cuesta antes de gastar, y va a «Aprobar»; sin créditos no se prepara nada. Cada familia termina en «Hacer contenido con esto» o «Enseñarle esto». La lección se puede sugerir con la base, no se guarda con un «[confirmar», y se ve y se quita en «Aprende». La pestaña «Aprende»: interés o neutra → intención de compra → promotor, qué respondió el asistente y qué funcionó, dónde se queda la gente y lo que ya aprendió. El modo automático: qué falta para activarlo, cuánto coincide y qué hace solo; encenderlo pide un segundo toque. Las respuestas del servidor se simulan. |
| `agentes.spec.mjs` | Cada página interactiva tiene su agente y se abre. Con `CON_AGENTES=1` le hace una pregunta a cada tipo de agente (gasta respuestas de IA). |

## Cómo correrlas

```
cd pruebas
npm install
npx playwright install chromium     # solo la primera vez

npm test                 # prueba ESTA copia del repo (levanta un servidor local)
npm run vivo             # prueba lo publicado en creativewhisper.net
npm run agentes          # además pregunta a los agentes (solo contra lo publicado)
npx playwright test dw   # un solo archivo
npx playwright show-report informe   # ver el informe con capturas de lo que falló
```

En GitHub corren solas (Action «Pruebas de la web»): en cada PR, después de cada cambio en `main` y cada mañana.

## Lo que saben y dejan pasar (anotado en `claude/encargo-fable/resultado-fase-11-1.md`)

- `cotizacion-generica.html` tiene `<li>` fuera de lista: no se toca sin avisar.
- En las páginas oscuras con animación no se mide el contraste: depende del momento de la animación.
- Contra la copia local los agentes de la web principal no responden (el servidor solo acepta el dominio real): por eso la pregunta a los agentes es solo contra lo publicado.

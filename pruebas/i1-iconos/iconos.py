"""I1 · Opciones del ícono de Digital Whisper (10-dic-2026). Genera SVG a mano (sin IA) con los colores de CW.
Uso: python3 iconos.py <carpeta-salida>  → <opcion>-full.svg (a sangre, para máscara), <opcion>-any.svg (cuadro redondeado)."""
import math, sys, os
N, R, D, V, K, B = "#F5A300", "#E32636", "#FFD7BD", "#3EA398", "#0A0908", "#CDBFA6"
STOPS = [N, R, D, V, K]

def hx(c): return tuple(int(c[i:i+2], 16) for i in (1, 3, 5))
def mezcla(a, b, t): a, b = hx(a), hx(b); return "#%02x%02x%02x" % tuple(round(a[i] + (b[i] - a[i]) * t) for i in range(3))
def cuña(cx, cy, r, a0, a1, color):
    p = lambda a: (cx + r * math.sin(math.radians(a)), cy - r * math.cos(math.radians(a)))
    (x0, y0), (x1, y1) = p(a0), p(a1)
    return f'<path d="M{cx:.1f},{cy:.1f}L{x0:.2f},{y0:.2f}A{r},{r} 0 {1 if a1 - a0 > 180 else 0} 1 {x1:.2f},{y1:.2f}Z" fill="{color}" stroke="{color}" stroke-width="0.6"/>'
def conico(cx, cy, r, giro=0, suave=False, colores=STOPS):
    n = len(colores)
    if not suave: return "".join(cuña(cx, cy, r, giro + i * 360 / n, giro + (i + 1) * 360 / n, c) for i, c in enumerate(colores))
    out, pasos = [], 240
    for k in range(pasos):
        f = k / pasos * n; i = int(f); c = mezcla(colores[i % n], colores[(i + 1) % n], f - i)
        out.append(cuña(cx, cy, r, giro + k * 360 / pasos, giro + (k + 1.02) * 360 / pasos, c))
    return "".join(out)
def burbuja(cx, cy, r, giro=0, suave=False, colores=STOPS, borde=None):
    b = borde or r * 0.075
    return (f'<circle cx="{cx}" cy="{cy}" r="{r + b + r*0.03}" fill="{K}"/>'          # anillo negro fino
            f'<circle cx="{cx}" cy="{cy}" r="{r + b}" fill="#fff"/>'                 # borde blanco
            + conico(cx, cy, r, giro, suave, colores) +
            f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="url(#brillo)"/>')
DEFS = f'''<defs>
<radialGradient id="brillo" cx="0.32" cy="0.26" r="0.75"><stop offset="0" stop-color="#fff" stop-opacity=".42"/><stop offset=".45" stop-color="#fff" stop-opacity=".06"/><stop offset="1" stop-color="#000" stop-opacity=".18"/></radialGradient>
<radialGradient id="noche" cx="0.5" cy="0.38" r="0.8"><stop offset="0" stop-color="#2A2622"/><stop offset="1" stop-color="{K}"/></radialGradient>
<linearGradient id="durazno" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFE7D6"/><stop offset=".55" stop-color="{D}"/><stop offset="1" stop-color="#F7B98A"/></linearGradient>
<radialGradient id="halo"><stop offset=".55" stop-color="#F5A300" stop-opacity=".55"/><stop offset="1" stop-color="#E32636" stop-opacity="0"/></radialGradient>
<radialGradient id="sombra"><stop offset=".6" stop-color="#000" stop-opacity=".45"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
</defs>'''

# Cada opción: (fondo, motivo). El motivo cabe en la zona segura (círculo de radio 410 alrededor del centro).
def op_a():   # «Burbuja»: el círculo del asistente, grande y brillante, sobre negro.
    return '<rect width="1024" height="1024" fill="url(#noche)"/>', (
        '<circle cx="512" cy="512" r="430" fill="url(#halo)"/><ellipse cx="512" cy="560" rx="350" ry="330" fill="url(#sombra)"/>' + burbuja(512, 512, 290, giro=-18))
def op_b():   # «Susurro»: la burbuja que habla: ondas de voz que salen hacia arriba a la derecha, sobre durazno.
    cx, cy = 420, 610
    arcos = "".join(f'<path d="M{cx + r*math.sin(math.radians(a0)):.1f},{cy - r*math.cos(math.radians(a0)):.1f}A{r},{r} 0 0 1 {cx + r*math.sin(math.radians(a1)):.1f},{cy - r*math.cos(math.radians(a1)):.1f}" fill="none" stroke="{c}" stroke-width="46" stroke-linecap="round"/>'
                    for r, c, a0, a1 in [(268, K, 8, 82), (352, R, 12, 78), (436, N, 16, 74)])
    return '<rect width="1024" height="1024" fill="url(#durazno)"/>', arcos + burbuja(cx, cy, 190, giro=-18)
def op_c():   # «Flor»: cinco pétalos de los colores de CW que se cruzan, con el centro blanco y el anillo negro.
    pet = "".join(f'<circle cx="{512 + 150*math.sin(math.radians(a)):.1f}" cy="{512 - 150*math.cos(math.radians(a)):.1f}" r="190" fill="{c}" fill-opacity=".9"/>'
                  for a, c in zip(range(0, 360, 72), [N, R, D, V, B]))
    return '<rect width="1024" height="1024" fill="url(#noche)"/>', (pet + f'<circle cx="512" cy="512" r="104" fill="{K}"/><circle cx="512" cy="512" r="92" fill="#fff"/>'
                                                                    + conico(512, 512, 66, -18) + '<circle cx="512" cy="512" r="66" fill="url(#brillo)"/>')
OPCIONES = {"a-burbuja": op_a, "b-susurro": op_b, "c-flor": op_c}

def svg(cuerpo): return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="1024" height="1024">{DEFS}{cuerpo}</svg>'
def full(f, escala=1.0):   # a sangre; escala < 1 deja el motivo dentro de la zona segura de la máscara
    fondo, motivo = f(); return svg(fondo + f'<g transform="translate(512 512) scale({escala}) translate(-512 -512)">{motivo}</g>')
def any_(f):               # cuadro redondeado con margen (Dock de Mac, Windows, pestaña)
    fondo, motivo = f()
    return svg(f'<clipPath id="cuadro"><rect x="80" y="80" width="864" height="864" rx="196"/></clipPath>'
               f'<rect x="80" y="96" width="864" height="864" rx="196" fill="#000" fill-opacity=".22"/>'
               f'<g clip-path="url(#cuadro)"><g transform="translate(80 80) scale(.84375)">{fondo}{motivo}</g></g>')
if __name__ == "__main__":
    out = sys.argv[1]; os.makedirs(out, exist_ok=True)
    for k, f in OPCIONES.items():
        open(f"{out}/{k}-full.svg", "w").write(full(f, 0.86))
        open(f"{out}/{k}-any.svg", "w").write(any_(f))

# ---------- La elegida (Matías, 10-dic 00:25): A «Burbuja». Todos los tamaños. ----------
def favicon():   # a 16 y 32 px: sin halo ni brillo, el círculo llena el cuadro y el borde blanco es más grueso (más contraste)
    m = f'<rect x="0" y="0" width="1024" height="1024" rx="230" fill="{K}"/>'
    m += f'<circle cx="512" cy="512" r="452" fill="#fff"/>' + conico(512, 512, 380, -18)
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="1024" height="1024">{m}</svg>'
def elegida(out):
    f = op_a
    open(f"{out}/any.svg", "w").write(any_(f))
    open(f"{out}/maskable.svg", "w").write(full(f, 1.0))     # círculo + anillo ≈ radio 330 < 410: la máscara redonda no lo corta
    open(f"{out}/full.svg", "w").write(full(f, 1.08))        # iPhone y tiendas: a sangre, el sistema pone su máscara
    open(f"{out}/favicon.svg", "w").write(favicon())

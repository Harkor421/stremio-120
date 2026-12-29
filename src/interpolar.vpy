# Interpolación de movimiento para Stremio 120 (mpv + VapourSynth).
# mpv entrega: video_in, container_fps, display_fps.
# Motor: mpv-apple-memc (Metal, en la gráfica). Si no carga, MVTools (procesador).
import os
import vapoursynth as vs

core = vs.core
clip = video_in
AQUI = os.path.dirname(os.path.abspath(globals().get("__file__") or os.path.expanduser("~/.config/stremio-120/x")))

OBJETIVO = 120          # cuadros por segundo de la pantalla
MOTOR = os.environ.get("STREMIO120_MOTOR", "metal")   # metal o mvtools

fps = container_fps or 0
# Fracciones exactas para los ritmos habituales (23,976 → 24000/1001, etc.)
if abs(fps * 1001 - round(fps * 1001 / 1000) * 1000) < 1 and abs(fps - round(fps)) > 0.001:
    num, den = round(fps * 1001 / 1000) * 1000, 1001
else:
    num, den = round(fps * 1000), 1000

# Múltiplo exacto cuando lo hay (24 → 120, 30 → 120, 60 → 120); si no (25, 50), a 120 justos.
factor = OBJETIVO / fps if fps else 0
if factor and abs(factor - round(factor)) < 0.01:
    sal_num, sal_den = num * round(factor), den
else:
    sal_num, sal_den = OBJETIVO, 1


def con_metal(c):
    """Motor por Metal: cualquier resolución, 8 y 10 bit."""
    if not hasattr(core, "applememc"):
        core.std.LoadPlugin(path=os.path.join(AQUI, "libvs_apple_memc.dylib"))
    if c.format.id not in (vs.YUV420P8, vs.YUV420P10):
        c = core.resize.Bilinear(c, format=vs.YUV420P10)
    return core.applememc.Interpolate(c, num=sal_num, den=sal_den, backend="metal")


def con_mvtools(c):
    """Respaldo por procesador. El 4K no le da en tiempo real: se reduce antes."""
    ancho = int(os.environ.get("STREMIO120_MAX_ANCHO", "1920"))
    bloque = int(os.environ.get("STREMIO120_BLOQUE", "32"))
    if c.width > ancho:
        alto = round(c.height * ancho / c.width / 4) * 4
        c = core.resize.Bicubic(c, ancho, alto, filter_param_a=0, filter_param_b=0.5)
    sup = core.mv.Super(c, pel=1, hpad=bloque, vpad=bloque, sharp=1, rfilter=2)
    args = dict(blksize=bloque, overlap=bloque // 2, search=3, searchparam=2, truemotion=True, chroma=True)
    atras = core.mv.Analyse(sup, isb=True, **args)
    adelante = core.mv.Analyse(sup, isb=False, **args)
    return core.mv.FlowFPS(c, sup, atras, adelante, num=sal_num, den=sal_den, mask=2)


# Solo se interpola lo que hace falta: nada por encima de 60 fps.
if fps and 14 < fps < 61 and clip.format.color_family == vs.YUV:
    clip = core.std.AssumeFPS(clip, fpsnum=num, fpsden=den)
    hecho = None
    if MOTOR == "metal":
        try:
            hecho = con_metal(clip)
        except Exception:
            hecho = None
    clip = hecho if hecho is not None else con_mvtools(clip)

clip.set_output()

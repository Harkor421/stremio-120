# Interpolación de movimiento para Stremio (mpv + VapourSynth + MVTools).
# mpv entrega: video_in, container_fps, display_fps.
import os
import vapoursynth as vs

core = vs.core
clip = video_in

OBJETIVO = 120          # cuadros por segundo de la pantalla
MAX_ANCHO = int(os.environ.get("STREMIO120_MAX_ANCHO", "1920"))
BLOQUE = int(os.environ.get("STREMIO120_BLOQUE", "32"))
MODO = os.environ.get("STREMIO120_MODO", "flow")   # flow (mejor) o block (más ligero)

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

# Solo se interpola lo que hace falta: nada por encima de 60 fps.
if fps and 14 < fps < 61 and clip.format.color_family == vs.YUV:
    # El 4K no da a 120 en tiempo real: se reduce antes de interpolar.
    if clip.width > MAX_ANCHO:
        alto = round(clip.height * MAX_ANCHO / clip.width / 4) * 4
        clip = core.resize.Bicubic(clip, MAX_ANCHO, alto, filter_param_a=0, filter_param_b=0.5)
    clip = core.std.AssumeFPS(clip, fpsnum=num, fpsden=den)
    sup = core.mv.Super(clip, pel=1, hpad=BLOQUE, vpad=BLOQUE, sharp=1, rfilter=2)
    args = dict(blksize=BLOQUE, overlap=BLOQUE // 2, search=3, searchparam=2, truemotion=True, chroma=True)
    atras = core.mv.Analyse(sup, isb=True, **args)
    adelante = core.mv.Analyse(sup, isb=False, **args)
    if MODO == "block":
        clip = core.mv.BlockFPS(clip, sup, atras, adelante, num=sal_num, den=sal_den, mode=3)
    else:
        clip = core.mv.FlowFPS(clip, sup, atras, adelante, num=sal_num, den=sal_den, mask=2)

clip.set_output()

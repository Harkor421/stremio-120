# Stremio 120

Stremio para Mac interpolado a 120 fps, sin modificar la app. No es oficial ni tiene relación con Stremio.

[English](README.md)

![Reproductor de Stremio con la etiqueta azul 120fps en la barra de controles](docs/player-120fps.png)

Al abrir «Stremio 120» se abre tu Stremio de siempre, con tu sesión, y además:

- **120 fps.** Lo que elijas se interpola en tiempo real (24, 25, 30, 50 y 60 fps pasan a 120).
- **Etiqueta en el reproductor.** En la barra de controles sale «120fps» en azul. Un clic apaga la interpolación (pasa a «24fps» en gris) y otro la enciende.
- **Enlaces ordenados.** La lista sale por semillas, con el último enlace usado arriba y botones All, 4K, 1080p, 720p y SD.

Si abres Stremio normal, todo sigue como antes.

## Requisitos

- Mac con Apple Silicon y pantalla de 120 Hz
- Stremio 5 en `/Applications/Stremio.app`
- Homebrew con mpv, VapourSynth y MVTools:

```bash
brew install mpv vapoursynth-mvtools
```

## Instalar

```bash
git clone https://github.com/Harkor421/stremio-120.git
cd stremio-120
./instalar.sh
```

Crea `/Applications/Stremio 120.app` y copia los archivos a `~/.config/stremio-120`. Para quitarlo: `./desinstalar.sh`.

## Cómo funciona

| Archivo | Qué hace |
|---|---|
| `src/lanzador.zsh` | Abre Stremio con el libmpv de Homebrew (`DYLD_LIBRARY_PATH`), que sí trae VapourSynth. Si falta algo, abre Stremio normal. |
| `src/interpolar.vpy` | Interpolación con MVTools. Lo que pase de 1920 de ancho se reduce antes, porque el 4K nativo no da en tiempo real. |
| `src/gancho.js` | Se carga en el servidor local de Stremio y sirve en `localhost:11470/s120/` la interfaz oficial con los dos scripts de abajo. También enciende y apaga el filtro hablando con mpv. |
| `src/enlaces.js` | Ordena la lista de enlaces y pone los botones de calidad. |
| `src/fps.js` | La etiqueta de fps del reproductor. |

El `mpv.conf` que genera el instalador se registra en Stremio (Ajustes, Dispositivo, configuración de mpv).

## Límites

- Medido en un MacBook Pro M5 Pro: 1080p a 119,88 fps sin cuadros caídos. El 4K se ve a 120 pero con detalle de 1080p.
- Por AirPlay la imagen llega a 60 fps como mucho.
- Depende de detalles internos de Stremio 5.1; una actualización puede romperlo. En ese caso el lanzador abre Stremio normal o la etiqueta no aparece.

## Licencia

[MIT](LICENSE)

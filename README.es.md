# Stremio 120

Stremio para Mac interpolado a 120 fps, sin modificar la app. No es oficial ni tiene relación con Stremio.

[English](README.md)

![Reproductor de Stremio con la etiqueta azul 120fps en la barra de controles](docs/player-120fps.png)

Al abrir «Stremio 120» se abre tu Stremio de siempre, con tu sesión, y además:

- **120 fps.** Lo que elijas se interpola en tiempo real (24, 25, 30, 50 y 60 fps pasan a 120).
- **Etiqueta en el reproductor.** En la barra de controles sale «120fps» en azul. Un clic apaga la interpolación (pasa a «24fps» en gris) y otro la enciende.
- **Audio completo.** Las pistas 5.1 y 7.1 llegan enteras a macOS en vez de que el reproductor las baje a estéreo, así los AirPods y los altavoces del Mac reciben toda la mezcla.
- **Enlaces ordenados.** La lista sale por calidad (primero los archivos de más bitrate entre los que tienen semillas suficientes para ir fluidos) o, con un clic, por semillas. El último enlace usado queda arriba y hay botones All, 4K, 1080p, 720p y SD.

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

Los cuadros los crea la gráfica con [mpv-apple-memc](https://github.com/kailiu42/mpv-apple-memc) (Metal, MIT, de Kai Liu), que el instalador compila en tu Mac. Si no compila o no carga, entra MVTools por procesador.

| Archivo | Qué hace |
|---|---|
| `src/lanzador.zsh` | Abre Stremio con el libmpv de Homebrew (`DYLD_LIBRARY_PATH`), que sí trae VapourSynth. Si falta algo, abre Stremio normal. |
| `src/interpolar.vpy` | El script de interpolación. Usa el motor por Metal, o MVTools de respaldo (que reduce antes lo que pase de 1920 de ancho). |
| `terceros/mpv-apple-memc/` | Copia sin cambios del código del motor por Metal, fijada a un commit. |
| `src/gancho.js` | Se carga en el servidor local de Stremio y sirve en `localhost:11470/s120/` la interfaz oficial con los dos scripts de abajo. También enciende y apaga el filtro hablando con mpv. |
| `src/enlaces.js` | Ordena la lista de enlaces y pone los botones de resolución y de orden. |
| `src/fps.js` | La etiqueta de fps del reproductor. |

El `mpv.conf` que genera el instalador se registra en Stremio (Ajustes, Dispositivo, configuración de mpv).

## Límites

- Probado en una sola máquina: MacBook Pro M5 Pro con Stremio 5.1.33.
- Con el respaldo de MVTools, el 4K se interpola con detalle de 1080p.
- Por AirPlay la imagen llega a 60 fps como mucho.
- Depende de detalles internos de Stremio 5.1; una actualización puede romperlo. En ese caso el lanzador abre Stremio normal o la etiqueta no aparece.

## Comparación de motores

De 24 a 119,88 fps en el M5 Pro, como velocidad bruta sin dibujar en pantalla (hacen falta 120 para tiempo real), y calidad como PSNR de los cuadros reconstruidos frente a los reales al quitar 3 de cada 4 cuadros de un video a 60 fps:

| Motor | 1080p | 4K nativo | Conducción | Persona | Animación |
|---|---|---|---|---|---|
| mpv-apple-memc (Metal) | 770 fps | 370 fps | 30,4 dB | 31,8 dB | 30,2 dB |
| MVTools (procesador) | 230–300 fps | 45 fps | 27,1 dB | 28,2 dB | 23,4 dB |

## Licencia

[MIT](LICENSE). El motor incluido en `terceros/mpv-apple-memc` conserva su propia licencia MIT.

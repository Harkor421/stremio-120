#!/bin/zsh
# Abre el Stremio de siempre con dos añadidos, sin modificar /Applications/Stremio.app:
#  - un libmpv (Homebrew) que interpola a 120 fps
#  - la lista de enlaces ordenada por semillas y con selector de calidad
# Archivos en ~/.config/stremio-120. Si falta algo, abre Stremio normal.
DIR=$HOME/.config/stremio-120
APP=/Applications/Stremio.app
ID=com.westbridge.stremio5-mac
VSS=( /opt/homebrew/opt/vapoursynth/libexec/lib/python3*/site-packages/vapoursynth/libvsscript.dylib(N) )

if [[ ! -e $DIR/lib/libmpv.2.dylib || -z $VSS[1] || ! -f $DIR/mpv.conf ]]; then open -a $APP; exit 0; fi

defaults write $ID mpvConfig -string $DIR/mpv.conf

pid=$(pgrep -x Stremio)
if [[ -n $pid ]]; then
  # Ya está abierto a 120: solo traerlo al frente.
  if ps eww -p $pid | grep -q "DYLD_LIBRARY_PATH=$DIR/lib"; then open -a $APP; exit 0; fi
  osascript -e "tell application id \"$ID\" to quit" 2>/dev/null
  for i in {1..50}; do pgrep -x Stremio >/dev/null || break; sleep 0.2; done
fi

lista=()
if [[ -f $DIR/gancho.js && -f $DIR/enlaces.js ]]; then
  lista=(--env NODE_OPTIONS=--require=$DIR/gancho.js --args --webui-url=http://localhost:11470/s120/)
fi
open -a $APP --env DYLD_LIBRARY_PATH=$DIR/lib --env VSSCRIPT_PATH=$VSS[1] $lista

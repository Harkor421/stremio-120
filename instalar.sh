#!/bin/zsh
# Instala «Stremio 120» junto a tu Stremio, sin modificarlo.
set -e
AQUI=${0:A:h}
DIR=$HOME/.config/stremio-120
APP="/Applications/Stremio 120.app"
STREMIO=/Applications/Stremio.app
BREW=/opt/homebrew

[[ -d $STREMIO ]] || { print "Falta $STREMIO (Stremio 5 para Mac)."; exit 1 }
codesign -d --entitlements - $STREMIO 2>/dev/null | grep -q allow-dyld-environment-variables \
  || { print "Esta versión de Stremio no deja cargar otro libmpv."; exit 1 }

VSS=( $BREW/opt/vapoursynth/libexec/lib/python3*/site-packages/vapoursynth/libvsscript.dylib(N) )
MVT=( $BREW/opt/vapoursynth-mvtools/lib/python3*/site-packages/vapoursynth/plugins/mvtools.dylib(N) )
if [[ ! -e $BREW/lib/libmpv.2.dylib || -z $VSS[1] || -z $MVT[1] ]]; then
  print "Falta mpv con VapourSynth o MVTools. Instálalos y vuelve a correr esto:"
  print "  brew install mpv vapoursynth-mvtools"
  exit 1
fi

mkdir -p $DIR/lib
chmod 700 $DIR
cp $AQUI/src/interpolar.vpy $AQUI/src/gancho.js $AQUI/src/enlaces.js $AQUI/src/fps.js $DIR/
ln -sfn $BREW/lib/libmpv.2.dylib $DIR/lib/libmpv.2.dylib

# Motor por Metal (terceros/mpv-apple-memc). Si no compila, Stremio 120 usa MVTools.
INC=( $BREW/opt/vapoursynth/libexec/lib/python3*/site-packages/vapoursynth/include(N) )
MEMC=$AQUI/terceros/mpv-apple-memc/src
TMP=$DIR/.motor.$$.dylib
if [[ -n $INC[1] ]] && clang++ -O3 -std=c++17 -fobjc-arc -fPIC -I$MEMC -I$INC[1] \
     $MEMC/plugin.mm $MEMC/backend_metal.mm $MEMC/backend_llfi.mm -shared \
     -framework Foundation -framework Metal -framework CoreVideo -framework CoreMedia -weak_framework VideoToolbox \
     -o $TMP 2>/dev/null && codesign --force --sign - -i vs_apple_memc $TMP 2>/dev/null; then
  mv -f $TMP $DIR/libvs_apple_memc.dylib
  print "Motor: Metal."
else
  rm -f $TMP $DIR/libvs_apple_memc.dylib
  print "Motor: MVTools (el de Metal no compiló; necesita las Command Line Tools de Xcode)."
fi
cat > $DIR/mpv.conf <<CONF
# Stremio 120: interpolación de movimiento. Solo actúa al abrir con «Stremio 120».
input-ipc-server=$DIR/mpv.sock
vf=@s120:vapoursynth=file=$DIR/interpolar.vpy:buffered-frames=8:concurrent-frames=16
CONF

mkdir -p "$APP/Contents/MacOS" "$APP/Contents/Resources"
cp $AQUI/src/lanzador.zsh "$APP/Contents/MacOS/stremio120"
chmod +x "$APP/Contents/MacOS/stremio120"
cp $STREMIO/Contents/Resources/stremio-dock.icns "$APP/Contents/Resources/icono.icns" 2>/dev/null || true
cat > "$APP/Contents/Info.plist" <<'PLIST'
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
<key>CFBundleName</key><string>Stremio 120</string>
<key>CFBundleDisplayName</key><string>Stremio 120</string>
<key>CFBundleIdentifier</key><string>local.stremio120</string>
<key>CFBundleExecutable</key><string>stremio120</string>
<key>CFBundleIconFile</key><string>icono</string>
<key>CFBundlePackageType</key><string>APPL</string>
<key>CFBundleShortVersionString</key><string>1.1</string>
<key>LSUIElement</key><true/>
</dict></plist>
PLIST

print "Listo. Abre «Stremio 120» desde Aplicaciones."

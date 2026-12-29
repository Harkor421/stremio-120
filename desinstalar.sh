#!/bin/zsh
# Quita «Stremio 120». Tu Stremio y lo instalado con Homebrew se quedan como están.
rm -rf "/Applications/Stremio 120.app" $HOME/.config/stremio-120
defaults delete com.westbridge.stremio5-mac mpvConfig 2>/dev/null
print "Quitado."

# Stremio 120

**Watch Stremio at 120 fps on a Mac.** Real-time motion interpolation for the Stremio 5 desktop app on Apple Silicon, without modifying the app.

[Español](README.es.md)

![Stremio player with the blue 120fps tag in the control bar](docs/player-120fps.png)

Unofficial. Not affiliated with Stremio.

## What you get

Open **Stremio 120** instead of Stremio. It is your normal Stremio, with your account and add-ons, plus:

- **120 fps playback.** 24, 25, 30, 50 and 60 fps video is interpolated to 120 in real time.
- **A tag in the player.** The control bar shows a blue `120fps` tag. Click it to turn interpolation off (it shows the source rate, like `24fps`, in grey) and click again to turn it back on.
- **Full surround audio.** 5.1 and 7.1 tracks go to macOS untouched instead of being downmixed to stereo by the player, so AirPods and the Mac's speakers get the whole mix.
- **A friendlier stream list.** Streams are sorted by quality (the highest-bitrate files first, among those with enough seeders to play smoothly), or by seeders with one click. The last one you used stays on top, and `All / 4K / 1080p / 720p / SD` buttons filter by resolution.

Opening the regular Stremio still gives you the stock app.

## Requirements

- Apple Silicon Mac with a 120 Hz display
- [Stremio 5](https://www.stremio.com/downloads) in `/Applications/Stremio.app`
- [Homebrew](https://brew.sh) with mpv, VapourSynth and MVTools:

```bash
brew install mpv vapoursynth-mvtools
```

## Install

```bash
git clone https://github.com/Harkor421/stremio-120.git
cd stremio-120
./instalar.sh
```

This creates `/Applications/Stremio 120.app` and copies the files to `~/.config/stremio-120`. To remove it, run `./desinstalar.sh`.

## How it works

Stremio's built-in player is mpv, but the copy inside the app is built without VapourSynth, so it cannot interpolate. The launcher starts the same Stremio app with Homebrew's libmpv instead, and adds a filter that creates the in-between frames.

The frames are made on the GPU by [mpv-apple-memc](https://github.com/kailiu42/mpv-apple-memc) (Metal, MIT, by Kai Liu), which the installer compiles on your Mac. If it cannot be built or loaded, MVTools on the CPU takes over.

| File | What it does |
|---|---|
| `src/lanzador.zsh` | Starts Stremio with Homebrew's libmpv (`DYLD_LIBRARY_PATH`). If anything is missing it starts plain Stremio. |
| `src/interpolar.vpy` | The interpolation script. Uses the Metal engine, or MVTools `FlowFPS` as a fallback (which downscales video wider than 1920 px first). |
| `terceros/mpv-apple-memc/` | Unmodified copy of the Metal engine's source, pinned to one commit. |
| `src/gancho.js` | Loaded into Stremio's local server. Serves the official web UI at `localhost:11470/s120/` with the two scripts below added, and switches the filter on and off by talking to mpv. |
| `src/enlaces.js` | Sorts the stream list and adds the resolution and order buttons. |
| `src/fps.js` | The fps tag in the player. |

The installer writes an `mpv.conf` and registers it in Stremio (Settings, Device, mpv configuration). Code comments are in Spanish.

## Limits

- Tested on one machine only: a MacBook Pro M5 Pro with Stremio 5.1.33.
- Interpolated frames are estimates. Fast or complex motion can show brief halos.
- With the MVTools fallback, 4K is interpolated at 1080p detail and playback uses 3 to 5 CPU cores.
- It relies on Stremio 5.1 internals, so an update can break it. When that happens the launcher falls back to plain Stremio or the tag does not appear.

## Engine benchmark

24 to 119.88 fps on the M5 Pro, as raw throughput without display (120 fps is needed for real time), and quality as PSNR of rebuilt frames against the real ones when 3 of every 4 frames of 60 fps footage are removed:

| Engine | 1080p | Native 4K | Driving | Talking head | Animation |
|---|---|---|---|---|---|
| mpv-apple-memc (Metal) | 770 fps | 370 fps | 30.4 dB | 31.8 dB | 30.2 dB |
| MVTools (CPU) | 230–300 fps | 45 fps | 27.1 dB | 28.2 dB | 23.4 dB |

## License

[MIT](LICENSE). The bundled engine in `terceros/mpv-apple-memc` keeps its own MIT license.

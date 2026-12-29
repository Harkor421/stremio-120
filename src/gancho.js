// Lo carga el servidor local de Stremio solo cuando se abre con «Stremio 120»
// (NODE_OPTIONS=--require). Sirve en /s120/ la interfaz oficial con los scripts de
// esta carpeta añadidos. La dirección normal de la interfaz no se toca.
const http = require('http');
const https = require('https');
const net = require('net');
const fs = require('fs');
const path = require('path');

const MIA = '/s120/';
const OFICIAL = '/proxy/d=' + encodeURIComponent('https://web.stremio.com') + '/';
const SCRIPTS = ['enlaces', 'fps'];   // se sirven como s120-<nombre>.js
const ETIQUETAS = SCRIPTS.map((n) => `<script defer src="s120-${n}.js"></script>`).join('');
const ZOCALO = path.join(__dirname, 'mpv.sock');   // el mpv de Stremio (input-ipc-server en mpv.conf)
const FILTRO = `@s120:vapoursynth=file=${path.join(__dirname, 'interpolar.vpy')}:buffered-frames=8:concurrent-frames=16`;
const emitir = http.Server.prototype.emit;

function interfaz(res, alFallar) {
  const pet = https.get('https://web.stremio.com/', { headers: { 'accept-encoding': 'identity' }, timeout: 15000 }, (r) => {
    if (r.statusCode !== 200) { r.resume(); return alFallar(); }
    const trozos = [];
    r.on('data', (t) => trozos.push(t));
    r.on('error', alFallar);
    r.on('end', () => {
      const html = Buffer.concat(trozos).toString('utf8');
      if (!html.includes('</body>')) return alFallar();
      const cuerpo = Buffer.from(html.replace('</body>', ETIQUETAS + '</body>'));
      res.writeHead(200, {
        'content-type': 'text/html; charset=UTF-8',
        'content-length': cuerpo.length,
        'cache-control': 'no-store',
        'x-content-type-options': 'nosniff',
      });
      res.end(cuerpo);
    });
  });
  pet.on('timeout', () => pet.destroy(new Error('tiempo')));
  pet.on('error', alFallar);
}

// Manda órdenes al mpv de Stremio y devuelve sus respuestas (null si no contesta).
function mpv(ordenes) {
  return new Promise((listo) => {
    const z = net.connect(ZOCALO);
    const resp = new Array(ordenes.length);
    let quedan = ordenes.length;
    let resto = '';
    const fin = (v) => { z.destroy(); listo(v); };
    z.setTimeout(1500, () => fin(null));
    z.on('error', () => fin(null));
    z.on('connect', () => ordenes.forEach((o, i) => z.write(JSON.stringify({ command: o, request_id: i + 1 }) + '\n')));
    z.on('data', (d) => {
      resto += d;
      let n;
      while ((n = resto.indexOf('\n')) >= 0) {
        let j = null;
        try { j = JSON.parse(resto.slice(0, n)); } catch (e) { /* línea suelta */ }
        resto = resto.slice(n + 1);
        if (!j || !j.request_id || resp[j.request_id - 1] !== undefined) continue;
        resp[j.request_id - 1] = j.error === 'success' ? (j.data === undefined ? true : j.data) : null;
        if (--quedan === 0) fin(resp);
      }
    });
  });
}

// Audio: que mpv entregue todos los canales (5.1, 7.1) a macOS en vez de bajarlos él a
// estéreo; así los AirPods y los altavoces del Mac reciben el sonido completo. Se le dice
// al arrancar, cuando el zócalo de mpv ya responde. Si esa salida falla, mpv usa la de siempre.
(function audio(intentos) {
  mpv([['set_property', 'ao', 'avfoundation,coreaudio'], ['ao-reload']]).then((r) => {
    if (!r && intentos > 0) setTimeout(() => audio(intentos - 1), 1000);
  });
})(90);

// GET: cómo va la interpolación. POST: la enciende o la apaga.
async function fps(cambiar) {
  const leer = [['get_property', 'vf'], ['get_property', 'container-fps'], ['get_property', 'estimated-vf-fps']];
  let r = await mpv(leer);
  if (!r) return { disponible: false };
  const puesta = (vf) => Array.isArray(vf) && vf.some((f) => f.label === 's120' && f.enabled !== false);
  if (cambiar) {
    await mpv([puesta(r[0]) ? ['vf', 'remove', '@s120'] : ['vf', 'add', FILTRO]]);
    r = await mpv(leer);
    if (!r) return { disponible: false };
  }
  return { disponible: true, activa: puesta(r[0]), origen: r[1], salida: r[2] };
}

function json(res, dato) {
  const cuerpo = Buffer.from(JSON.stringify(dato));
  res.writeHead(200, { 'content-type': 'application/json', 'content-length': cuerpo.length, 'cache-control': 'no-store' });
  res.end(cuerpo);
}

http.Server.prototype.emit = function (evento, req, res) {
  const args = arguments;
  const seguir = () => emitir.apply(this, args);
  try {
    if (evento === 'request' && req && typeof req.url === 'string' && req.url.startsWith(MIA)) {
      const resto = req.url.slice(MIA.length);
      const ruta = resto.split('?')[0];
      const script = /^s120-([a-z]+)\.js$/.exec(ruta);
      if (script && SCRIPTS.includes(script[1])) {
        const js = fs.readFileSync(path.join(__dirname, script[1] + '.js'));
        res.writeHead(200, { 'content-type': 'application/javascript; charset=utf-8', 'content-length': js.length, 'cache-control': 'no-store' });
        res.end(js);
        return true;
      }
      if (ruta === 's120-fps' && (req.method === 'GET' || req.method === 'POST')) {
        req.resume();
        fps(req.method === 'POST').then((d) => json(res, d), () => json(res, { disponible: false }));
        return true;
      }
      if (ruta === 'service-worker.js') { // sin caché propia: la página se pide siempre al servidor
        res.writeHead(404); res.end();
        return true;
      }
      // Todo lo demás lo sirve Stremio como siempre, desde la interfaz oficial.
      req.url = OFICIAL + resto;
      if (req.method === 'GET' && (ruta === '' || ruta === 'index.html')) {
        let hecho = false;
        interfaz(res, () => { if (!hecho) { hecho = true; seguir(); } });
        return true;
      }
    }
  } catch (e) { /* sigue el camino normal */ }
  return seguir();
};

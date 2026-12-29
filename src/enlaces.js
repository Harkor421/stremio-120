// Stremio 120 · lista de enlaces: mejor calidad primero (o más semillas) y un selector de resolución.
// Solo reordena y oculta filas con CSS; no cambia los datos ni el resto de la interfaz.
(function () {
  'use strict';
  const CLAVE = 's120-calidad';
  const CALIDADES = ['4K', '1080p', '720p', 'SD'];
  const leidos = new WeakMap();
  const CLAVE_ORDEN = 's120-orden';
  const MIN_SEMILLAS = 10;   // por debajo de esto un torrent suele ir a tirones
  let elegida = localStorage.getItem(CLAVE) || 'All';
  let orden = localStorage.getItem(CLAVE_ORDEN) === 'Seeds' ? 'Seeds' : 'Quality';
  let pendiente = false;
  let ficha = '';        // título abierto
  let subirHasta = 0;    // mientras cargan los enlaces de un título, la lista se queda arriba
  addEventListener('wheel', () => { subirHasta = 0; }, { passive: true, capture: true });

  const estilo = document.createElement('style');
  estilo.textContent = `
    .s120-barra { flex: none; display: flex; gap: .35rem; padding: 0 1rem .75rem; overflow-x: auto; scrollbar-width: none; }
    .s120-barra::-webkit-scrollbar { display: none; }
    .s120-chip { flex: none; appearance: none; border: 0; cursor: pointer; font: inherit; font-size: .9rem; font-weight: 500;
      line-height: 1; padding: .55rem .65rem; border-radius: 2rem; color: var(--primary-foreground-color, #fff);
      background: var(--overlay-color, rgba(255, 255, 255, .08)); opacity: .7; transition: opacity .1s, background-color .1s; }
    .s120-chip:hover { opacity: 1; }
    .s120-chip.s120-activa { opacity: 1; background: var(--secondary-accent-color, rgba(255, 255, 255, .22)); }
    .s120-chip.s120-orden { margin-left: auto; background: none; box-shadow: inset 0 0 0 1px rgba(255, 255, 255, .28); }
  `;
  document.head.appendChild(estilo);

  function leer(a) {
    const href = a.getAttribute('href');
    const previo = leidos.get(a);
    if (previo && previo.href === href) return previo;
    const parte = (sel) => { const e = a.querySelector(sel); return e ? (e.title || e.textContent || '') : ''; };
    const nombre = parte('[class*="name-"]');
    const desc = parte('[class*="description-"]');
    const calidadDe = (t) => /\b(2160p|4k|uhd)\b/i.test(t) ? '4K' : /\b1080[pi]\b/i.test(t) ? '1080p' : /\b720p\b/i.test(t) ? '720p' : null;
    const sala = /\b(cam|hdcam|telesync|telecine|hd-?ts|screener|scr)\b/i.test(nombre);   // grabado en cine: va a SD
    const s = desc.match(/👤\s*(\d+)/) || desc.match(/\bseed(?:er)?s?\s*:?\s*(\d+)/i);
    // Tamaño en GB. A igual título, más tamaño es más bitrate; HEVC y AV1 rinden más por GB.
    const t = desc.match(/💾\s*([\d.]+)\s*(GB|MB)/i) || desc.match(/\b([\d.]+)\s*(GB|MB)\b/i);
    const gb = t ? Number(t[1]) / (/mb/i.test(t[2]) ? 1024 : 1) : null;
    const eficiente = /\b(x265|h\.?265|hevc|av1)\b/i.test(nombre + ' ' + desc);
    const dato = { href, calidad: sala ? 'SD' : calidadDe(nombre) || calidadDe(desc) || 'SD', semillas: s ? Number(s[1]) : null, conDatos: /\d/.test(nombre + desc),
      sala, peso: gb === null ? null : gb * (eficiente ? 1.6 : 1) };
    leidos.set(a, dato);
    return dato;
  }

  function poner(el, prop, valor) {
    if (el.style[prop] !== valor) el.style[prop] = valor;
  }

  // Orden «Quality»: primero los que tienen semillas de sobra, y entre ellos el de más bitrate.
  // Orden «Seeds»: solo por semillas. El último enlace usado va siempre arriba.
  function comparar(x, y) {
    const a = x.d, b = y.d;
    if (a.ultimo !== b.ultimo) return b.ultimo - a.ultimo;
    if (orden === 'Quality') {
      const fa = a.semillas === null || a.semillas >= MIN_SEMILLAS;
      const fb = b.semillas === null || b.semillas >= MIN_SEMILLAS;
      if (fa !== fb) return fb - fa;
      if (fa) {
        if (a.sala !== b.sala) return a.sala - b.sala;
        const d = (b.peso ?? -1) - (a.peso ?? -1);
        if (d) return d;
      }
    }
    return (b.semillas ?? -1) - (a.semillas ?? -1) || x.i - y.i;
  }

  function barra(panel, cuerpo, opciones, activa, conOrden) {
    let b = panel.querySelector(':scope > .s120-barra');
    if (opciones.length < 3) opciones = [];   // con una sola resolución no hay nada que elegir
    const firma = opciones.join('|') + '>' + activa + '>' + (conOrden ? orden : '');
    if (!opciones.length && !conOrden) { if (b) b.remove(); return; }
    if (b && b.dataset.firma === firma && b.nextElementSibling === cuerpo) return;
    if (!b) { b = document.createElement('div'); b.className = 's120-barra'; }
    b.dataset.firma = firma;
    b.textContent = '';
    for (const o of opciones) {
      const boton = document.createElement('button');
      boton.type = 'button';
      boton.className = 's120-chip' + (o === activa ? ' s120-activa' : '');
      boton.textContent = o;
      boton.addEventListener('click', () => {
        elegida = o;
        localStorage.setItem(CLAVE, o);
        cuerpo.scrollTop = 0;
        aplicar();
      });
      b.appendChild(boton);
    }
    if (conOrden) {   // un clic cambia entre los dos órdenes
      const boton = document.createElement('button');
      boton.type = 'button';
      boton.className = 's120-chip s120-orden';
      boton.textContent = orden;
      boton.addEventListener('click', () => {
        orden = orden === 'Quality' ? 'Seeds' : 'Quality';
        localStorage.setItem(CLAVE_ORDEN, orden);
        cuerpo.scrollTop = 0;
        aplicar();
      });
      b.appendChild(boton);
    }
    if (b.nextElementSibling !== cuerpo) panel.insertBefore(b, cuerpo);
  }

  function aplicar() {
    pendiente = false;
    const panel = document.querySelector('section[class*="streams-"]');
    if (!panel) return;
    const cuerpo = panel.querySelector(':scope > [class*="body-"]');
    const enlaces = cuerpo ? [...cuerpo.querySelectorAll('a[class*="stream-"]')] : [];
    if (!enlaces.length) { const b = panel.querySelector(':scope > .s120-barra'); if (b) b.remove(); return; }

    if (ficha !== location.hash) { ficha = location.hash; subirHasta = Date.now() + 2500; }
    const datos = enlaces.map(leer);
    // El enlace que usó la última vez va primero.
    enlaces.forEach((a, i) => { datos[i].ultimo = /(^|\s)last-used-/.test(a.className); });
    const hay = CALIDADES.filter((c) => datos.some((d) => d.calidad === c && d.conDatos));
    const activa = hay.includes(elegida) ? elegida : 'All';
    barra(panel, cuerpo, ['All', ...hay], activa, datos.some((d) => d.semillas !== null || d.peso !== null));

    const grupos = new Map();
    enlaces.forEach((a, i) => {
      const g = a.parentElement;
      if (!grupos.has(g)) grupos.set(g, []);
      grupos.get(g).push({ a, d: datos[i], i });
    });
    for (const [g, filas] of grupos) {
      let visibles = 0;
      [...filas].sort(comparar).forEach((x, pos) => {
        const ver = activa === 'All' || (x.d.calidad === activa && x.d.conDatos);
        poner(x.a, 'order', String(pos + 1));
        poner(x.a, 'display', ver ? '' : 'none');
        if (ver) visibles++;
      });
      if (/(^|\s)group-/.test(g.className)) poner(g, 'display', visibles ? '' : 'none');
    }
    if (Date.now() < subirHasta && cuerpo.scrollTop) cuerpo.scrollTop = 0;
  }

  new MutationObserver(() => {
    if (pendiente) return;
    pendiente = true;
    requestAnimationFrame(aplicar);
  }).observe(document.body, { childList: true, subtree: true });
})();

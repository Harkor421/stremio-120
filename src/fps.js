// Stremio 120 · etiqueta en la barra del reproductor: muestra los fps que salen
// y, al hacer clic, enciende o apaga la interpolación.
(function () {
  'use strict';
  let boton = null;
  let ocupada = false;

  const estilo = document.createElement('style');
  estilo.textContent = `
    .s120-fps { flex: none; appearance: none; border: 0; cursor: pointer; font: inherit; font-size: .95rem; font-weight: 600;
      line-height: 1; height: 2.1rem; padding: 0 .85rem; margin-right: .5rem; border-radius: 2rem; white-space: nowrap;
      color: #fff; background: rgba(255, 255, 255, .12); opacity: .7; transition: opacity .1s, background-color .15s; }
    .s120-fps:hover { opacity: 1; }
    .s120-fps.s120-azul { opacity: 1; background: #2f7bff; }
  `;
  document.head.appendChild(estilo);

  async function pedir(metodo) {
    try {
      const r = await fetch('s120-fps', { method: metodo, cache: 'no-store' });
      return r.ok ? await r.json() : null;
    } catch (e) { return null; }
  }

  function pintar(e, recienCambiada) {
    if (!boton) return;
    if (!e || !e.disponible || !e.origen) { boton.style.display = 'none'; return; }
    // Recién cambiada, mpv aún no ha medido la salida nueva.
    const salida = recienCambiada ? (e.activa ? 120 : e.origen) : (e.salida || e.origen);
    boton.textContent = Math.round(salida) + 'fps';
    boton.classList.toggle('s120-azul', !!e.activa && salida > e.origen * 1.5);
    boton.style.display = '';
  }

  async function mirar() {
    const fila = document.querySelector('[class*="control-bar-buttons-container"]');
    if (!fila) { if (boton) { boton.remove(); boton = null; } return; }
    if (!boton) {
      boton = document.createElement('button');
      boton.type = 'button';
      boton.className = 's120-fps';
      boton.style.display = 'none';
      boton.addEventListener('click', async (ev) => {
        ev.stopPropagation();
        if (ocupada) return;
        ocupada = true;
        pintar(await pedir('POST'), true);
        setTimeout(() => { ocupada = false; }, 3000);   // mpv tarda un par de segundos en medir la salida nueva
      });
    }
    // A la derecha, justo antes de los iconos (después del hueco que separa los dos grupos).
    const hueco = fila.querySelector(':scope > [class*="spacing-"]');
    if (boton.parentElement !== fila || (hueco && boton.previousElementSibling !== hueco)) {
      fila.insertBefore(boton, hueco ? hueco.nextSibling : null);
    }
    if (!ocupada) pintar(await pedir('GET'), false);
  }

  setInterval(mirar, 1500);
})();

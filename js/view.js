(function (global) {
  'use strict';

  function formatTimer(seconds) {
    const safe = Math.max(0, Math.floor(seconds));
    const mins = String(Math.floor(safe / 60)).padStart(2, '0');
    const secs = String(safe % 60).padStart(2, '0');
    return `${mins}:${secs}`;
  }

  function createGameView(doc) {
    const timerEl = doc.getElementById('hud-timer');
    const phaseEl = doc.getElementById('hud-phase');
    const keysEl = doc.getElementById('hud-keys');
    const killsEl = doc.getElementById('hud-kills');
    const hpEl = doc.getElementById('hud-hp');
    const statusEl = doc.getElementById('status-log');
    const overlayEl = doc.getElementById('overlay-panel');
    const overlayTitleEl = doc.getElementById('overlay-title');
    const overlayMsgEl = doc.getElementById('overlay-message');
    const canvas = doc.getElementById('game-canvas');
    const ctx = canvas && typeof canvas.getContext === 'function' ? canvas.getContext('2d') : null;

    function render(snap) {
      if (timerEl) timerEl.textContent = formatTimer(snap.remainingSeconds);
      if (phaseEl) {
        phaseEl.textContent = snap.phase === 'house'
          ? 'Casa'
          : snap.phase === 'santa_arrived'
            ? 'Santa OK'
            : 'Calle';
      }
      if (keysEl) keysEl.textContent = `${snap.keysFound}/${snap.keysRequired}`;
      if (killsEl) killsEl.textContent = `${snap.kills}/${snap.killsRequired}`;
      if (hpEl) hpEl.textContent = String(snap.hp);
      if (statusEl) statusEl.textContent = snap.lastMessage;

      if (overlayEl) {
        const showOverlay = snap.status !== 'running';
        overlayEl.classList.toggle('hidden', !showOverlay);
        if (showOverlay && overlayTitleEl && overlayMsgEl) {
          overlayTitleEl.textContent = snap.status === 'won'
            ? '¡Santa Claus llegó!'
            : snap.status === 'lost'
              ? 'Misión fallida'
              : 'Operación Nochebuena';
          overlayMsgEl.textContent = snap.lastMessage;
        }
      }

      if (!ctx) return;

      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = snap.phase === 'house' ? '#1c1917' : '#0b192c';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      if (snap.phase === 'house') {
        // Puerta principal
        ctx.fillStyle = snap.keysFound >= snap.keysRequired ? '#22c55e' : '#b91c1c';
        ctx.fillRect(360, 12, 80, 32);

        // Muebles / puntos de búsqueda
        for (let i = 0; i < snap.spots.length; i += 1) {
          const spot = snap.spots[i];
          ctx.fillStyle = spot.checked ? '#475569' : '#d97706';
          ctx.beginPath();
          ctx.arc(spot.x, spot.y, 14, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        // Enemigos
        for (let i = 0; i < snap.enemies.length; i += 1) {
          const e = snap.enemies[i];
          ctx.fillStyle = e.type === 'vampire' ? '#e11d48' : '#65a30d';
          ctx.beginPath();
          ctx.arc(e.x, e.y, e.radius, 0, Math.PI * 2);
          ctx.fill();
        }

        // Proyectiles
        ctx.fillStyle = '#facc15';
        for (let i = 0; i < snap.projectiles.length; i += 1) {
          const p = snap.projectiles[i];
          ctx.fillRect(p.x - 3, p.y - 3, 6, 6);
        }
      }

      // Jugador
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(snap.player.x, snap.player.y, 14, 0, Math.PI * 2);
      ctx.fill();
    }

    return Object.freeze({ render, formatTimer });
  }

  global.GameView = Object.freeze({ createGameView });
})(window);
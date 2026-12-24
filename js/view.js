(function (global) {
  'use strict';

  function formatTimer(seconds) {
    const clamped = Math.max(0, Math.ceil(Number(seconds) || 0));
    const mins = Math.floor(clamped / 60);
    const secs = clamped % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }

  function drawPatioClocks(ctx, clocks) {
    if (!Array.isArray(clocks)) return;
    for (const clock of clocks) {
      if (!clock.active) continue;

      ctx.save();
      ctx.translate(clock.x, clock.y);

      // Aro y esfera
      ctx.beginPath();
      ctx.arc(0, 0, 16, 0, Math.PI * 2);
      ctx.fillStyle = '#fff8e7';
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#c62828';
      ctx.stroke();

      // Manecillas
      ctx.strokeStyle = '#1b1b1b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -10);
      ctx.moveTo(0, 0);
      ctx.lineTo(7, 2);
      ctx.stroke();

      ctx.restore();
    }
  }

  function drawHumanPlayer(ctx, p, timeSec, tripleShotActive) {
    const bob = Math.sin(timeSec * 10) * (p.moving ? 2.2 : 0.4);
    const stride = p.moving ? Math.sin(timeSec * 12) * 5 : 0;

    ctx.save();
    ctx.translate(p.x, p.y);

    if (tripleShotActive) {
      ctx.beginPath();
      ctx.arc(0, 4, 23, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.8)';
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }

    // Sombra
    ctx.fillStyle = 'rgba(0, 0, 0, 0.38)';
    ctx.beginPath();
    ctx.ellipse(0, 15, 13, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Piernas
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-5, 5);
    ctx.lineTo(-5 - stride, 15);
    ctx.moveTo(5, 5);
    ctx.lineTo(5 + stride, 15);
    ctx.stroke();

    // Torso navideño
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.roundRect(-10, -7 + bob, 20, 15, 5);
    ctx.fill();

    // Brazo + arma
    ctx.save();
    ctx.rotate(p.aimAngle || 0);
    ctx.fillStyle = '#334155';
    ctx.fillRect(4, -2.5 + bob * 0.5, 15, 5);
    ctx.restore();

    // Cabeza humana
    ctx.fillStyle = '#f1c27d';
    ctx.beginPath();
    ctx.arc(0, -14 + bob, 8.5, 0, Math.PI * 2);
    ctx.fill();

    // Gorro de Santa
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.moveTo(-9, -17 + bob);
    ctx.lineTo(9, -17 + bob);
    ctx.lineTo(2, -29 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(-10, -19 + bob, 20, 4);
    ctx.beginPath();
    ctx.arc(2, -29 + bob, 3.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawEnemySprite(ctx, enemy, timeSec) {
    const isVampire = enemy.kind === 'vampire';
    const step = Math.sin(timeSec * 9 + (enemy.phase || 0)) * 3.5;

    ctx.save();
    ctx.translate(enemy.x, enemy.y);

    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.beginPath();
    ctx.ellipse(0, 14, 12, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();

    if (isVampire) {
      ctx.fillStyle = '#4c0519';
      ctx.beginPath();
      ctx.moveTo(0, -12);
      ctx.lineTo(15, 13);
      ctx.lineTo(-15, 13);
      ctx.closePath();
      ctx.fill();
    }

    ctx.fillStyle = isVampire ? '#1e1b4b' : '#3f6212';
    ctx.beginPath();
    ctx.roundRect(-9, -6 + step * 0.3, 18, 17, 4);
    ctx.fill();

    ctx.strokeStyle = isVampire ? '#e2e8f0' : '#65a30d';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-8, -2);
    ctx.lineTo(-15, 4 + step * 0.4);
    ctx.moveTo(8, -2);
    ctx.lineTo(15, 4 - step * 0.4);
    ctx.stroke();

    ctx.fillStyle = isVampire ? '#e2e8f0' : '#84cc16';
    ctx.beginPath();
    ctx.arc(0, -13 + step * 0.3, 7.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = isVampire ? '#ef4444' : '#0f172a';
    ctx.fillRect(-4, -15 + step * 0.3, 2.5, 2.5);
    ctx.fillRect(1.5, -15 + step * 0.3, 2.5, 2.5);

    if (isVampire) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-3, -9 + step * 0.3, 1.8, 3);
      ctx.fillRect(1.5, -9 + step * 0.3, 1.8, 3);
    }

    ctx.restore();
  }

  function drawCryingSantaBanner(ctx, width, height, timeSec) {
    const tearOffset = (timeSec * 28) % 18;
    ctx.save();
    ctx.fillStyle = 'rgba(7, 13, 26, 0.88)';
    ctx.fillRect(0, 0, width, height);

    const cx = width / 2;
    const cy = height / 2 - 48;

    // Gorro y cara de Santa llorando
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.moveTo(cx - 38, cy - 18);
    ctx.lineTo(cx + 38, cy - 18);
    ctx.lineTo(cx + 12, cy - 68);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(cx - 42, cy - 24, 84, 12);

    ctx.fillStyle = '#f1c27d';
    ctx.beginPath();
    ctx.arc(cx, cy + 4, 32, 0, Math.PI * 2);
    ctx.fill();

    // Barba blanca
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.arc(cx, cy + 28, 30, 0, Math.PI);
    ctx.fill();

    // Ojos tristes + lágrimas
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(cx - 14, cy - 4, 6, 5);
    ctx.fillRect(cx + 8, cy - 4, 6, 5);

    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(cx - 13, cy + 2 + tearOffset * 0.4, 4, 10);
    ctx.fillRect(cx + 9, cy + 2 + tearOffset * 0.4, 4, 10);

    // Mensaje exacto
    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 18px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(
      'Por tu culpa no pude llegar a tiempo para entregarle los regalos a los niños',
      cx,
      height / 2 + 64
    );

    ctx.restore();
  }

  function createGameView(doc) {
    const d = doc || document;
    const timerEl = d.getElementById('hud-timer');
    const phaseEl = d.getElementById('hud-phase');
    const keysEl = d.getElementById('hud-keys');
    const killsEl = d.getElementById('hud-kills');
    const hpEl = d.getElementById('hud-hp');
    const hudJamBadge = d.getElementById('hud-jam-badge');
    const statusEl = d.getElementById('status-log');
    const overlayEl = d.getElementById('overlay-panel');
    const overlayTitleEl = d.getElementById('overlay-title');
    const overlayMsgEl = d.getElementById('overlay-message');
    const canvas = d.getElementById('game-canvas');
    const ctx = canvas && typeof canvas.getContext === 'function' ? canvas.getContext('2d') : null;

    function render(snapshot) {
      if (!snapshot) return;

      if (timerEl) timerEl.textContent = formatTimer(snapshot.remainingSeconds);
      if (phaseEl) phaseEl.textContent = snapshot.phase;
      if (keysEl) keysEl.textContent = `${snapshot.keysFound}/${snapshot.targetKeys}`;
      if (killsEl) killsEl.textContent = `${snapshot.kills}/${snapshot.targetKills}`;
      if (hpEl) hpEl.textContent = String(Math.round(snapshot.player.hp));
      if (hudJamBadge) {
        const jammed = Boolean(snapshot.shotJammed);
        hudJamBadge.hidden = !jammed;
        hudJamBadge.textContent = jammed ? 'ESCOPETA ATASCADA' : '';
      }
      if (statusEl) statusEl.textContent = snapshot.lastMessage || '';

      if (overlayEl) {
        const showOverlay = snapshot.status !== 'playing';
        overlayEl.classList.toggle('hidden', !showOverlay);
        if (overlayTitleEl) overlayTitleEl.textContent = snapshot.overlayTitle || '';
        if (overlayMsgEl) overlayMsgEl.textContent = snapshot.overlayMessage || '';
      }

      if (!ctx || !canvas) return;

      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      // Fondo según fase
      ctx.fillStyle = snapshot.phase === 'Patio' ? '#0b1d26' : '#1b1424';
      ctx.fillRect(0, 0, w, h);

      // Puntos de búsqueda en casa
      if (snapshot.phase === 'Casa') {
        for (const spot of snapshot.spots || []) {
          ctx.fillStyle = spot.searched ? '#334155' : '#f59e0b';
          ctx.beginPath();
          ctx.arc(spot.x, spot.y, 10, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#e2e8f0';
          ctx.font = '12px system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(spot.label, spot.x, spot.y - 16);
        }

        // Puerta de salida
        ctx.fillStyle = snapshot.doorOpen ? '#22c55e' : '#ef4444';
        ctx.fillRect(742, 224, 28, 72);
      } else if (snapshot.phase === 'Patio') {
        drawPatioClocks(ctx, snapshot.clocks);
      }

      // Enemigos
      for (const enemy of snapshot.enemies || []) {
        drawEnemySprite(ctx, enemy, snapshot.elapsed || 0);
      }

      // Proyectiles
      ctx.fillStyle = snapshot.tripleShotActive ? '#facc15' : '#38bdf8';
      for (const b of snapshot.projectiles || []) {
        ctx.beginPath();
        ctx.arc(b.x, b.y, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Jugador humano
      if (snapshot.player) {
        drawHumanPlayer(ctx, snapshot.player, snapshot.elapsed || 0, snapshot.tripleShotActive);
      }

      // Aviso discreto en canvas cuando la escopeta está atascada
      if (snapshot.phase === 'Patio' && snapshot.shotJammed) {
        ctx.save();
        ctx.fillStyle = 'rgba(185, 28, 28, 0.9)';
        ctx.fillRect(w / 2 - 110, 12, 220, 28);
        ctx.fillStyle = '#ffffff';
        ctx.font = '700 13px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('ESCOPETA ATASCADA', w / 2, 31);
        ctx.restore();
      }

      // Pantalla especial de Santa llorando por agotarse el tiempo
      if (snapshot.status === 'defeat' && snapshot.santaCrying) {
        drawCryingSantaBanner(ctx, w, h, snapshot.elapsed || 0);
      }
    }

    return { render, formatTimer };
  }

  global.GameView = Object.freeze({ createGameView, formatTimer });
})(typeof window !== 'undefined' ? window : globalThis);
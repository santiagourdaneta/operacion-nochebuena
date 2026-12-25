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

  function drawSantaSleighVictory(ctx, width, height, timeSec) {
    const travelX = ((timeSec * 140) % (width + 340)) - 170;
    const baseY = height * 0.42 + Math.sin(timeSec * 4) * 10;

    ctx.save();
    ctx.fillStyle = 'rgba(7, 19, 38, 0.82)';
    ctx.fillRect(0, 0, width, height);

    // Renos al frente
    for (let i = 0; i < 2; i += 1) {
      const rx = travelX + 155 + i * 56;
      const ry = baseY + 6 + Math.sin(timeSec * 11 + i) * 5;
      ctx.fillStyle = '#92400e';
      ctx.fillRect(rx - 14, ry - 6, 28, 12);
      ctx.beginPath();
      ctx.arc(rx + 15, ry - 8, 6, 0, Math.PI * 2);
      ctx.fill();
      if (i === 1) {
        ctx.fillStyle = '#ef4444'; // Rodolfo
        ctx.beginPath();
        ctx.arc(rx + 22, ry - 8, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = '#fef3c7';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(rx + 15, ry - 14);
      ctx.lineTo(rx + 10, ry - 24);
      ctx.moveTo(rx + 15, ry - 14);
      ctx.lineTo(rx + 22, ry - 23);
      ctx.stroke();
    }

    // Riendas
    ctx.strokeStyle = '#fde68a';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(travelX + 68, baseY - 2);
    ctx.lineTo(travelX + 210, baseY - 4);
    ctx.stroke();

    // Carroza / trineo de Santa
    ctx.fillStyle = '#b91c1c';
    ctx.beginPath();
    ctx.roundRect(travelX - 24, baseY - 16, 96, 34, 10);
    ctx.fill();
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Patines
    ctx.strokeStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.moveTo(travelX - 32, baseY + 24);
    ctx.lineTo(travelX + 82, baseY + 24);
    ctx.stroke();

    // Santa en el trineo
    ctx.fillStyle = '#f1c27d';
    ctx.beginPath();
    ctx.arc(travelX + 24, baseY - 26, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.moveTo(travelX + 12, baseY - 31);
    ctx.lineTo(travelX + 36, baseY - 31);
    ctx.lineTo(travelX + 26, baseY - 48);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#fef08a';
    ctx.font = '700 22px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('¡Nochebuena salvada! Santa llegó en su carroza', width / 2, height - 48);
    ctx.restore();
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
    const hudAlertBadge = d.getElementById('hud-alert-badge');
    const statusEl = d.getElementById('status-log');
    const overlayEl = d.getElementById('overlay-panel');
    const overlayTitleEl = d.getElementById('overlay-title');
    const overlayMsgEl = d.getElementById('overlay-message');
    const canvas = d.getElementById('game-canvas');
    const ctx = canvas && typeof canvas.getContext === 'function' ? canvas.getContext('2d') : null;

    function render(snapshot) {
      if (!snapshot) return;

      const jammed = snapshot.phase === 'Patio' && Boolean(snapshot.shotJammed);
      const badgeText = jammed ? 'ESCOPETA ATASCADA' : snapshot.alertBadge || '';

      if (hudAlertBadge) {
        hudAlertBadge.hidden = !badgeText;
        hudAlertBadge.textContent = badgeText;
      }

      if (timerEl) timerEl.textContent = formatTimer(snapshot.remainingSeconds);
      if (phaseEl) phaseEl.textContent = snapshot.phase;
      if (keysEl) keysEl.textContent = `${snapshot.keysFound}/${snapshot.targetKeys}`;
      if (killsEl) killsEl.textContent = `${snapshot.kills}/${snapshot.targetKills}`;
      if (hpEl) hpEl.textContent = String(Math.round(snapshot.player.hp));

      if (statusEl) statusEl.textContent = snapshot.lastMessage || '';

      if (overlayEl) {
        const showOverlay =
          snapshot.status === 'idle' ||
          snapshot.status === 'defeat' ||
          (snapshot.status === 'victory' && Boolean(snapshot.victoryOverlayReady));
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

      const doorReady = snapshot.keysFound >= snapshot.targetKeys;
      const blinkOn = doorReady ? Math.floor((snapshot.elapsed || 0) * 8) % 2 === 0 : true;
      if (snapshot.doorOpen) {
        ctx.fillStyle = '#22c55e';
      } else if (doorReady) {
        ctx.fillStyle = blinkOn ? '#facc15' : '#ef4444';
      } else {
        ctx.fillStyle = '#ef4444';
      }
      ctx.fillRect(742, 224, 28, 72);

      // Puntos de búsqueda y puerta de salida en casa
      // Puntos de búsqueda y puerta de salida en casa
      if (snapshot.phase === 'Casa') {
        const casaLeft = Math.max(0, Math.ceil(snapshot.homeBreachRemainingSeconds ?? 60));
        ctx.save();
        ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
        ctx.fillRect(12, 12, 275, 28);
        ctx.fillStyle = casaLeft <= 15 ? '#f87171' : '#fbbf24';
        ctx.font = '700 13px system-ui, sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(`Casa: ${casaLeft}s para 3 llaves y salir`, 20, 31);
        ctx.restore();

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

        const doorReady = snapshot.keysFound >= snapshot.targetKeys;
        const blinkOn = doorReady ? Math.floor((snapshot.elapsed || 0) * 8) % 2 === 0 : true;
        if (snapshot.doorOpen) {
          ctx.fillStyle = '#22c55e';
        } else if (doorReady) {
          ctx.fillStyle = blinkOn ? '#facc15' : '#ef4444';
        } else {
          ctx.fillStyle = '#ef4444';
        }
        ctx.fillRect(742, 224, 28, 72);
      } else if (snapshot.phase === 'Patio') {
        drawPatioClocks(ctx, snapshot.clocks);
      }

      if (badgeText) {
        ctx.save();
        const boxW = Math.min(w - 24, Math.max(220, badgeText.length * 8.5 + 32));
        ctx.fillStyle = 'rgba(30, 64, 175, 0.94)';
        ctx.fillRect(w / 2 - boxW / 2, 46, boxW, 30);
        ctx.fillStyle = '#ffffff';
        ctx.font = '700 12px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(badgeText, w / 2, 65);
        ctx.restore();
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

      if (snapshot.status === 'victory') {
        drawSantaSleighVictory(ctx, w, h, snapshot.elapsed || 0);
      } else if (snapshot.status === 'defeat' && snapshot.santaCrying) {
        drawCryingSantaBanner(ctx, w, h, snapshot.elapsed || 0);
      }
    }

    return { render, formatTimer };
  }

  global.GameView = Object.freeze({ createGameView, formatTimer });
})(typeof window !== 'undefined' ? window : globalThis);

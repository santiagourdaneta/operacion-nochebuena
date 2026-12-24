(function (global) {
  'use strict';

  function createGameController(doc, model, view, audio) {
    const d = doc || document;
    let rafId = 0;
    let lastTs = 0;
    let initialized = false;

    const heldKeys = new Set();
    let pointerFiring = false;
    let currentAimAngle = 0;
    let lastKills = 0;
    let lastStatus = model.getSnapshot().status;

    const canvas = d.getElementById('game-canvas');
    const btnStart = d.getElementById('btn-start');
    const btnRestart = d.getElementById('btn-restart');
    const btnInteract = d.getElementById('btn-interact');
    const btnMute = d.getElementById('btn-mute');
    const dirButtons = Array.from(d.querySelectorAll('[data-dir]'));

    function computeAimFromClient(clientX, clientY) {
      if (!canvas) return currentAimAngle;
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return currentAimAngle;
      const scaleX = canvas.width / rect.width;
      const scaleY = canvas.height / rect.height;
      const px = (clientX - rect.left) * scaleX;
      const py = (clientY - rect.top) * scaleY;
      const snap = model.getSnapshot();
      return Math.atan2(py - snap.player.y, px - snap.player.x);
    }

    function recomputeVector() {
      let dx = 0;
      let dy = 0;
      if (heldKeys.has('KeyW') || heldKeys.has('ArrowUp') || heldKeys.has('dir:up')) dy -= 1;
      if (heldKeys.has('KeyS') || heldKeys.has('ArrowDown') || heldKeys.has('dir:down')) dy += 1;
      if (heldKeys.has('KeyA') || heldKeys.has('ArrowLeft') || heldKeys.has('dir:left')) dx -= 1;
      if (heldKeys.has('KeyD') || heldKeys.has('ArrowRight') || heldKeys.has('dir:right')) dx += 1;

      if (typeof model.setMoveVector === 'function') {
        model.setMoveVector(dx, dy);
      }
    }

    function syncFiringState() {
      const firing = pointerFiring || heldKeys.has('Space');
      if (typeof model.setFiring === 'function') {
        model.setFiring(firing, currentAimAngle);
      }
    }

    function syncMuteButton() {
      if (!btnMute || !audio) return;
      const muted = typeof audio.isMuted === 'function' ? Boolean(audio.isMuted()) : false;
      btnMute.textContent = muted ? 'Audio: OFF' : 'Audio: ON';
      btnMute.setAttribute('aria-pressed', muted ? 'true' : 'false');
    }

    function triggerAudioEvents(prevKills, prevStatus, snap) {
      if (!audio) return;
      if (snap.kills > prevKills && typeof audio.playShot === 'function') {
        audio.playShot();
      }
      if (
        prevStatus !== 'victory' &&
        snap.status === 'victory' &&
        typeof audio.playVictory === 'function'
      ) {
        audio.playVictory();
      }
      if (
        prevStatus !== 'defeat' &&
        snap.status === 'defeat' &&
        typeof audio.playDefeat === 'function'
      ) {
        audio.playDefeat();
      }
    }

    function handleStart() {
      heldKeys.clear();
      pointerFiring = false;
      lastTs = 0;
      const snap = model.start();
      lastKills = snap.kills;
      lastStatus = snap.status;
      syncFiringState();
      view.render(snap);
    }

    function handleRestart() {
      heldKeys.clear();
      pointerFiring = false;
      lastTs = 0;
      const snap = model.reset();
      lastKills = snap.kills;
      lastStatus = snap.status;
      if (typeof model.setMoveVector === 'function') model.setMoveVector(0, 0);
      if (typeof model.setFiring === 'function') model.setFiring(false, 0);
      view.render(snap);
    }

    function handleInteract() {
      const res = model.interact();
      const snap = res && res.snapshot ? res.snapshot : model.getSnapshot();
      if (res && res.event === 'key_found' && audio && typeof audio.playKeyFound === 'function') {
        audio.playKeyFound();
      } else if (
        res &&
        res.event === 'door_unlock' &&
        audio &&
        typeof audio.playDoorUnlock === 'function'
      ) {
        audio.playDoorUnlock();
      }
      view.render(snap);
    }

    function handleMuteClick() {
      if (!audio || typeof audio.setMuted !== 'function') return;
      const current = typeof audio.isMuted === 'function' ? Boolean(audio.isMuted()) : false;
      audio.setMuted(!current);
      syncMuteButton();
    }

    function handleKeyDown(e) {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
      if (e.code === 'KeyE') {
        handleInteract();
        return;
      }
      heldKeys.add(e.code);
      recomputeVector();
      syncFiringState();
    }

    function handleKeyUp(e) {
      heldKeys.delete(e.code);
      recomputeVector();
      syncFiringState();
    }

    function handlePointerMove(e) {
      currentAimAngle = computeAimFromClient(e.clientX, e.clientY);
      syncFiringState();
    }

    function handlePointerDown(e) {
      currentAimAngle = computeAimFromClient(e.clientX, e.clientY);
      pointerFiring = true;
      syncFiringState();
    }

    function handlePointerUp() {
      pointerFiring = false;
      syncFiringState();
    }

    const dirHandlers = dirButtons.map((btn) => {
      const dir = btn.getAttribute('data-dir');
      const key = `dir:${dir}`;
      const onDown = (e) => {
        e.preventDefault();
        heldKeys.add(key);
        recomputeVector();
      };
      const onUp = () => {
        heldKeys.delete(key);
        recomputeVector();
      };
      return { btn, onDown, onUp };
    });

    function frame(ts) {
      if (!initialized) return;
      if (!lastTs) lastTs = ts;
      const dt = Math.min(0.25, (ts - lastTs) / 1000);
      lastTs = ts;

      const currentSnap = model.getSnapshot();
      if (currentSnap.status === 'playing') {
        const snap = model.update(dt);
        triggerAudioEvents(lastKills, lastStatus, snap);
        lastKills = snap.kills;
        lastStatus = snap.status;
        view.render(snap);
      }

      rafId = global.requestAnimationFrame(frame);
    }

    function init() {
      if (initialized) return;
      initialized = true;
      lastTs = 0;

      syncMuteButton();
      view.render(model.getSnapshot());

      d.addEventListener('keydown', handleKeyDown);
      d.addEventListener('keyup', handleKeyUp);
      d.addEventListener('pointerup', handlePointerUp);

      if (btnStart) btnStart.addEventListener('click', handleStart);
      if (btnRestart) btnRestart.addEventListener('click', handleRestart);
      if (btnInteract) btnInteract.addEventListener('click', handleInteract);
      if (btnMute) btnMute.addEventListener('click', handleMuteClick);

      if (canvas) {
        canvas.addEventListener('pointermove', handlePointerMove);
        canvas.addEventListener('pointerdown', handlePointerDown);
      }

      for (const item of dirHandlers) {
        item.btn.addEventListener('pointerdown', item.onDown);
        item.btn.addEventListener('pointerup', item.onUp);
        item.btn.addEventListener('pointerleave', item.onUp);
        item.btn.addEventListener('pointercancel', item.onUp);
      }

      rafId = global.requestAnimationFrame(frame);
    }

    function destroy() {
      initialized = false;
      if (rafId) {
        global.cancelAnimationFrame(rafId);
        rafId = 0;
      }
      lastTs = 0;
      heldKeys.clear();
      pointerFiring = false;

      d.removeEventListener('keydown', handleKeyDown);
      d.removeEventListener('keyup', handleKeyUp);
      d.removeEventListener('pointerup', handlePointerUp);

      if (btnStart) btnStart.removeEventListener('click', handleStart);
      if (btnRestart) btnRestart.removeEventListener('click', handleRestart);
      if (btnInteract) btnInteract.removeEventListener('click', handleInteract);
      if (btnMute) btnMute.removeEventListener('click', handleMuteClick);

      if (canvas) {
        canvas.removeEventListener('pointermove', handlePointerMove);
        canvas.removeEventListener('pointerdown', handlePointerDown);
      }

      for (const item of dirHandlers) {
        item.btn.removeEventListener('pointerdown', item.onDown);
        item.btn.removeEventListener('pointerup', item.onUp);
        item.btn.removeEventListener('pointerleave', item.onUp);
        item.btn.removeEventListener('pointercancel', item.onUp);
      }
    }

    return { init, destroy };
  }

  global.GameController = Object.freeze({ createGameController });

  if (typeof document !== 'undefined' && document.getElementById('game-canvas')) {
    const boot = () => {
      if (global.__operacionNochebuenaCtrl) return;
      if (!global.GameModel || !global.GameView || !global.CryptoRng) return;
      const audioEngine =
        global.GameAudio && typeof global.GameAudio.createAudioEngine === 'function'
          ? global.GameAudio.createAudioEngine()
          : null;
      const model = global.GameModel.createGameModel(global.CryptoRng);
      const view = global.GameView.createGameView(document);
      const ctrl = createGameController(document, model, view, audioEngine);
      global.__operacionNochebuenaCtrl = ctrl;
      ctrl.init();
    };

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', boot, { once: true });
    } else {
      boot();
    }
  }
})(typeof window !== 'undefined' ? window : globalThis);

(function (global) {
  'use strict';

  const NOOP_AUDIO = Object.freeze({
    playKeyFound() { return false; },
    playDoorUnlock() { return false; },
    playShot() { return false; },
    playVictory() { return false; },
    setMuted() {},
    isMuted() { return true; }
  });

  function createGameController(doc, model, view, audioEngine) {
    const audio = audioEngine && typeof audioEngine.playShot === 'function'
      ? audioEngine
      : NOOP_AUDIO;

    const keysPressed = new Set();
    const touchDirs = { up: false, down: false, left: false, right: false };
    const pointerBindings = [];

    let rafId = null;
    let lastFrameTime = 0;
    let prevKeys = 0;
    let prevDoorUnlocked = false;
    let prevProjectiles = 0;
    let prevStatus = 'idle';

    function syncMuteButton() {
          const btnMute = doc.getElementById('btn-mute');
          if (!btnMute) return;
          const muted = typeof audio.isMuted === 'function' ? audio.isMuted() : false;
          btnMute.textContent = muted ? 'Audio: OFF' : 'Audio: ON';
          btnMute.setAttribute('aria-pressed', muted ? 'true' : 'false');
        }

    function onToggleMute() {
          const current = typeof audio.isMuted === 'function' ? audio.isMuted() : false;
          audio.setMuted(!current);
          syncMuteButton();
        }

    function emitAudioDiff(snap) {
      if (snap.keysFound > prevKeys) audio.playKeyFound();
      if (snap.doorUnlocked && !prevDoorUnlocked) audio.playDoorUnlock();
      if (snap.projectiles.length > prevProjectiles) audio.playShot();
      if (snap.status === 'won' && prevStatus !== 'won') audio.playVictory();

      prevKeys = snap.keysFound;
      prevDoorUnlocked = snap.doorUnlocked;
      prevProjectiles = snap.projectiles.length;
      prevStatus = snap.status;
    }

    function syncSnapshot(snap) {
      emitAudioDiff(snap);
      view.render(snap);
    }

    function recomputeVector() {
      let dx = 0;
      let dy = 0;
      if (keysPressed.has('ArrowLeft') || keysPressed.has('KeyA') || touchDirs.left) dx -= 1;
      if (keysPressed.has('ArrowRight') || keysPressed.has('KeyD') || touchDirs.right) dx += 1;
      if (keysPressed.has('ArrowUp') || keysPressed.has('KeyW') || touchDirs.up) dy -= 1;
      if (keysPressed.has('ArrowDown') || keysPressed.has('KeyS') || touchDirs.down) dy += 1;
      model.setMoveVector(dx, dy);
    }

    function onInteract() {
      model.interact();
      syncSnapshot(model.getSnapshot());
    }

    function onKeyDown(e) {
      if (e.code === 'Space' || e.code === 'KeyE') {
        e.preventDefault();
        onInteract();
        return;
      }
      keysPressed.add(e.code);
      recomputeVector();
    }

    function onKeyUp(e) {
      keysPressed.delete(e.code);
      recomputeVector();
    }

    function startGame() {
      const snap = model.reset();
      prevKeys = 0;
      prevDoorUnlocked = false;
      prevProjectiles = 0;
      prevStatus = snap.status;
      view.render(snap);
    }

    function loop(now) {
      if (!lastFrameTime) lastFrameTime = now;
      const dt = (now - lastFrameTime) / 1000;
      lastFrameTime = now;
      const snap = model.update(dt);
      syncSnapshot(snap);
      rafId = global.requestAnimationFrame(loop);
    }

    function bindEvents() {
      doc.addEventListener('keydown', onKeyDown);
      doc.addEventListener('keyup', onKeyUp);

      const btnMute = doc.getElementById('btn-mute');
            if (btnMute) btnMute.addEventListener('click', onToggleMute);

      const btnStart = doc.getElementById('btn-start');
      const btnRestart = doc.getElementById('btn-restart');
      const btnInteract = doc.getElementById('btn-interact');

      if (btnStart) btnStart.addEventListener('click', startGame);
      if (btnRestart) btnRestart.addEventListener('click', startGame);
      if (btnInteract) btnInteract.addEventListener('click', onInteract);

      const dirButtons = doc.querySelectorAll('[data-dir]');
      dirButtons.forEach((btn) => {
        const dir = btn.getAttribute('data-dir');
        const setDir = (active) => {
          if (Object.prototype.hasOwnProperty.call(touchDirs, dir)) {
            touchDirs[dir] = active;
            recomputeVector();
          }
        };
        const onDown = () => setDir(true);
        const onUp = () => setDir(false);

        btn.addEventListener('pointerdown', onDown);
        btn.addEventListener('pointerup', onUp);
        btn.addEventListener('pointercancel', onUp);
        btn.addEventListener('pointerleave', onUp);

        pointerBindings.push({ btn, onDown, onUp });
      });
    }

    function init() {
      bindEvents();
      const snap = model.getSnapshot();
      syncMuteButton();
      prevKeys = snap.keysFound;
      prevDoorUnlocked = snap.doorUnlocked;
      prevProjectiles = snap.projectiles.length;
      prevStatus = snap.status;
      view.render(snap);
      rafId = global.requestAnimationFrame(loop);
    }

    function destroy() {
      if (rafId !== null && typeof global.cancelAnimationFrame === 'function') {
        global.cancelAnimationFrame(rafId);
        rafId = null;
      }
      doc.removeEventListener('keydown', onKeyDown);
      doc.removeEventListener('keyup', onKeyUp);

      const btnMute = doc.getElementById('btn-mute');
      if (btnMute) btnMute.removeEventListener('click', onToggleMute);

      const btnStart = doc.getElementById('btn-start');
      const btnRestart = doc.getElementById('btn-restart');
      const btnInteract = doc.getElementById('btn-interact');

      if (btnStart) btnStart.removeEventListener('click', startGame);
      if (btnRestart) btnRestart.removeEventListener('click', startGame);
      if (btnInteract) btnInteract.removeEventListener('click', onInteract);

      while (pointerBindings.length > 0) {
        const b = pointerBindings.pop();
        b.btn.removeEventListener('pointerdown', b.onDown);
        b.btn.removeEventListener('pointerup', b.onUp);
        b.btn.removeEventListener('pointercancel', b.onUp);
        b.btn.removeEventListener('pointerleave', b.onUp);
      }
    }

    return Object.freeze({ init, destroy, startGame });
  }

  global.GameController = Object.freeze({ createGameController });

  if (global.document && global.GameModel && global.GameView) {
    const startWhenReady = () => {
      const model = global.GameModel.createGameModel(global.CryptoRng);
      const view = global.GameView.createGameView(global.document);
      const audio = global.GameAudio
        ? global.GameAudio.createAudioEngine()
        : NOOP_AUDIO;
      const controller = createGameController(global.document, model, view, audio);
      controller.init();
      global.__gameApp = { model, view, controller, audio };
    };

    if (global.document.readyState === 'loading') {
      global.document.addEventListener('DOMContentLoaded', startWhenReady, { once: true });
    } else {
      startWhenReady();
    }
  }
})(window);
(function (global) {
  'use strict';

  /**
   * Crea un adaptador de audio sintético basado en Web Audio API.
   * Si AudioContext no está disponible o falla (p. ej., entornos headless),
   * degrada a un no-op seguro sin lanzar excepciones.
   */
  function createAudioEngine(audioCtxFactory) {
    const factory =
      typeof audioCtxFactory === 'function'
        ? audioCtxFactory
        : () => {
            const Ctor = global.AudioContext || global.webkitAudioContext;
            return Ctor ? new Ctor() : null;
          };

    let ctx = null;
    let muted = false;

    function ensureContext() {
      if (muted) return null;
      if (!ctx) {
        try {
          ctx = factory();
        } catch (_) {
          ctx = null;
          return null;
        }
      }
      if (ctx && ctx.state === 'suspended' && typeof ctx.resume === 'function') {
        ctx.resume().catch(() => {});
      }
      return ctx;
    }

    function playTone(freq, durationSec, type, gainPeak) {
      const audio = ensureContext();
      if (
        !audio ||
        typeof audio.createOscillator !== 'function' ||
        typeof audio.createGain !== 'function'
      ) {
        return false;
      }
      try {
        const now = audio.currentTime || 0;
        const osc = audio.createOscillator();
        const gain = audio.createGain();
        osc.type = type || 'sine';
        osc.frequency.setValueAtTime(freq, now);
        gain.gain.setValueAtTime(gainPeak || 0.08, now);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);
        osc.connect(gain);
        gain.connect(audio.destination);
        osc.start(now);
        osc.stop(now + durationSec);
        return true;
      } catch (_) {
        return false;
      }
    }

    function playKeyFound() {
      return playTone(880, 0.14, 'triangle', 0.1);
    }

    function playDoorUnlock() {
      return playTone(523.25, 0.25, 'square', 0.07);
    }

    function playShot() {
      return playTone(320, 0.06, 'sawtooth', 0.05);
    }

    function playVictory() {
      return playTone(659.25, 0.35, 'triangle', 0.12);
    }

    function setMuted(value) {
      muted = Boolean(value);
    }

    function isMuted() {
      return muted;
    }

    return Object.freeze({
      playKeyFound,
      playDoorUnlock,
      playShot,
      playVictory,
      setMuted,
      isMuted
    });
  }

  global.GameAudio = Object.freeze({ createAudioEngine });
})(window);

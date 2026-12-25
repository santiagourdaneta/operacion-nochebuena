(function (global) {
  'use strict';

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
    let musicPhase = null;
    let musicTimer = null;
    let musicStep = 0;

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
      return ctx;
    }

    async function unlock() {
      const audio = ensureContext();
      if (!audio) return null;
      if (audio.state === 'suspended' && typeof audio.resume === 'function') {
        try {
          await audio.resume();
        } catch (_) {
          return null;
        }
      }
      return audio.state === 'running' ? audio : null;
    }

    function playTone(freq, durationSec, type, gainPeak) {
      const audio = ensureContext();
      if (
        !audio ||
        audio.state !== 'running' ||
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

    function playSantaCryingSad() {
      const audio = ensureContext();
      if (
        !audio ||
        audio.state !== 'running' ||
        typeof audio.createOscillator !== 'function' ||
        typeof audio.createGain !== 'function'
      ) {
        return false;
      }

      try {
        const base = (audio.currentTime || 0) + 0.02;

        // 1. Descenso menor melancólico (G4 -> F#4 -> Eb4 -> D4)
        const notes = [
          { f: 392.0, t: 0.0, d: 0.34 },
          { f: 369.99, t: 0.32, d: 0.34 },
          { f: 311.13, t: 0.64, d: 0.42 },
          { f: 293.66, t: 1.04, d: 0.85 }
        ];

        for (const n of notes) {
          const osc = audio.createOscillator();
          const filter = audio.createBiquadFilter();
          const gain = audio.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(n.f, base + n.t);
          filter.type = 'lowpass';
          filter.frequency.setValueAtTime(950, base + n.t);
          gain.gain.setValueAtTime(0.0001, base + n.t);
          gain.gain.linearRampToValueAtTime(0.12, base + n.t + 0.04);
          gain.gain.exponentialRampToValueAtTime(0.0001, base + n.t + n.d);
          osc.connect(filter);
          filter.connect(gain);
          gain.connect(audio.destination);
          osc.start(base + n.t);
          osc.stop(base + n.t + n.d + 0.04);
        }

        // 2. Sollozos / quejidos (dos glissandos cortos con vibrato suave)
        const sobs = [
          { start: 0.22, fStart: 540, fEnd: 380, dur: 0.32 },
          { start: 0.92, fStart: 490, fEnd: 320, dur: 0.42 }
        ];

        for (const s of sobs) {
          const osc = audio.createOscillator();
          const lfo = audio.createOscillator();
          const lfoGain = audio.createGain();
          const mainGain = audio.createGain();

          osc.type = 'sine';
          osc.frequency.setValueAtTime(s.fStart, base + s.start);
          osc.frequency.exponentialRampToValueAtTime(s.fEnd, base + s.start + s.dur);

          lfo.type = 'sine';
          lfo.frequency.setValueAtTime(6.5, base + s.start);
          lfoGain.gain.setValueAtTime(14, base + s.start);

          mainGain.gain.setValueAtTime(0.0001, base + s.start);
          mainGain.gain.linearRampToValueAtTime(0.075, base + s.start + 0.05);
          mainGain.gain.exponentialRampToValueAtTime(0.0001, base + s.start + s.dur);

          lfo.connect(lfoGain);
          lfoGain.connect(osc.frequency);
          osc.connect(mainGain);
          mainGain.connect(audio.destination);

          lfo.start(base + s.start);
          osc.start(base + s.start);
          lfo.stop(base + s.start + s.dur + 0.03);
          osc.stop(base + s.start + s.dur + 0.03);
        }

        return true;
      } catch (_) {
        return false;
      }
    }

    function playHomeBreachHorror() {
      const audio = ensureContext();
      if (
        !audio ||
        audio.state !== 'running' ||
        typeof audio.createOscillator !== 'function' ||
        typeof audio.createGain !== 'function'
      ) {
        return false;
      }

      try {
        const now = (audio.currentTime || 0) + 0.02;

        // 1. Gruñidos de monstruos (diente de sierra grave con filtro pasabajos)
        for (const offset of [0, 0.28]) {
          const grunt = audio.createOscillator();
          const filter = audio.createBiquadFilter();
          const gain = audio.createGain();
          grunt.type = 'sawtooth';
          grunt.frequency.setValueAtTime(92, now + offset);
          grunt.frequency.linearRampToValueAtTime(54, now + offset + 0.34);
          filter.type = 'lowpass';
          filter.frequency.setValueAtTime(340, now + offset);
          gain.gain.setValueAtTime(0.001, now + offset);
          gain.gain.linearRampToValueAtTime(0.16, now + offset + 0.05);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.38);
          grunt.connect(filter);
          filter.connect(gain);
          gain.connect(audio.destination);
          grunt.start(now + offset);
          grunt.stop(now + offset + 0.4);
        }

        // 2. Grito humano agudo con caída de tono
        const scream = audio.createOscillator();
        const screamGain = audio.createGain();
        scream.type = 'triangle';
        scream.frequency.setValueAtTime(1180, now + 0.14);
        scream.frequency.exponentialRampToValueAtTime(410, now + 0.85);
        screamGain.gain.setValueAtTime(0.001, now + 0.14);
        screamGain.gain.linearRampToValueAtTime(0.14, now + 0.18);
        screamGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.88);
        scream.connect(screamGain);
        screamGain.connect(audio.destination);
        scream.start(now + 0.14);
        scream.stop(now + 0.9);

        // 3. Acorde disonante de terror (tritono + semitono)
        for (const freq of [233.08, 329.63, 349.23]) {
          const dread = audio.createOscillator();
          const dreadGain = audio.createGain();
          dread.type = 'sawtooth';
          dread.frequency.setValueAtTime(freq, now + 0.2);
          dreadGain.gain.setValueAtTime(0.045, now + 0.2);
          dreadGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.35);
          dread.connect(dreadGain);
          dreadGain.connect(audio.destination);
          dread.start(now + 0.2);
          dread.stop(now + 1.38);
        }

        return true;
      } catch (_) {
        return false;
      }
    }

    function playDefeatSad() {
      const notes = [392.0, 369.99, 349.23, 293.66]; // G4 -> F#4 -> F4 -> D4
      const durations = [0.24, 0.24, 0.28, 0.65];
      let ok = false;
      let acc = 0;

      for (let i = 0; i < notes.length; i += 1) {
        const audio = ensureContext();
        if (!audio || audio.state !== 'running') break;
        try {
          const now = (audio.currentTime || 0) + acc;
          const osc = audio.createOscillator();
          const gain = audio.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(notes[i], now);
          gain.gain.setValueAtTime(0.001, now);
          gain.gain.linearRampToValueAtTime(0.11, now + 0.03);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + durations[i]);
          osc.connect(gain);
          gain.connect(audio.destination);
          osc.start(now);
          osc.stop(now + durations[i] + 0.02);
          ok = true;
        } catch (_) {
          // Ignorar fallos de audio
        }
        acc += durations[i] * 0.85;
      }
      return ok;
    }

    function playVictoryCelebration() {
      // Campanas / motivo navideño alegre (C5 - E5 - G5 - C6 - G5 - C6)
      const melody = [
        { f: 523.25, t: 0.0, d: 0.16 },
        { f: 659.25, t: 0.15, d: 0.16 },
        { f: 783.99, t: 0.3, d: 0.18 },
        { f: 1046.5, t: 0.48, d: 0.28 },
        { f: 783.99, t: 0.74, d: 0.16 },
        { f: 1046.5, t: 0.9, d: 0.55 }
      ];
      const audio = ensureContext();
      if (!audio || audio.state !== 'running') return false;

      try {
        const base = (audio.currentTime || 0) + 0.02;
        for (const item of melody) {
          const osc = audio.createOscillator();
          const gain = audio.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(item.f, base + item.t);
          gain.gain.setValueAtTime(0.001, base + item.t);
          gain.gain.linearRampToValueAtTime(0.14, base + item.t + 0.02);
          gain.gain.exponentialRampToValueAtTime(0.0001, base + item.t + item.d);
          osc.connect(gain);
          gain.connect(audio.destination);
          osc.start(base + item.t);
          osc.stop(base + item.t + item.d + 0.03);
        }
        return true;
      } catch (_) {
        return false;
      }
    }

    async function playSiren() {
      const audio = await unlock();
      if (
        !audio ||
        typeof audio.createOscillator !== 'function' ||
        typeof audio.createGain !== 'function'
      ) {
        return false;
      }
      try {
        const now = (audio.currentTime || 0) + 0.02;
        const osc = audio.createOscillator();
        const gain = audio.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(520, now);
        osc.frequency.linearRampToValueAtTime(960, now + 0.25);
        osc.frequency.linearRampToValueAtTime(520, now + 0.5);
        osc.frequency.linearRampToValueAtTime(960, now + 0.75);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.2, now + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.92);
        osc.connect(gain);
        gain.connect(audio.destination);
        osc.start(now);
        osc.stop(now + 0.95);
        return true;
      } catch (_) {
        return false;
      }
    }

    function stopMusic() {
      musicPhase = null;
      musicStep = 0;
      if (musicTimer !== null) {
        global.clearInterval(musicTimer);
        musicTimer = null;
      }
    }

    function playMusicTick() {
      if (muted || !musicPhase) return;
      const audio = ensureContext();
      if (!audio || audio.state !== 'running') return;
      try {
        const now = audio.currentTime || 0;
        if (musicPhase === 'casa') {
          const padNotes = [110, 116.54, 155.56, 146.83];
          const osc = audio.createOscillator();
          const filter = audio.createBiquadFilter();
          const gain = audio.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(padNotes[musicStep % padNotes.length], now);
          filter.type = 'lowpass';
          filter.frequency.setValueAtTime(420, now);
          gain.gain.setValueAtTime(0.0001, now);
          gain.gain.linearRampToValueAtTime(0.06, now + 0.14);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.7);
          osc.connect(filter);
          filter.connect(gain);
          gain.connect(audio.destination);
          osc.start(now);
          osc.stop(now + 0.72);
        } else if (musicPhase === 'patio') {
          const bassNotes = [146.83, 155.56, 146.83, 185.0];
          const osc = audio.createOscillator();
          const gain = audio.createGain();
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(bassNotes[musicStep % bassNotes.length], now);
          gain.gain.setValueAtTime(0.05, now);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.13);
          osc.connect(gain);
          gain.connect(audio.destination);
          osc.start(now);
          osc.stop(now + 0.14);
        }
        musicStep += 1;
      } catch (_) {
        // Ignorar fallos de audio
      }
    }

    function setMusicPhase(phase) {
      const normalized = phase === 'Casa' ? 'casa' : phase === 'Patio' ? 'patio' : phase;
      if (normalized !== 'casa' && normalized !== 'patio') {
        stopMusic();
        return;
      }
      if (musicPhase === normalized && musicTimer !== null) return;
      stopMusic();
      musicPhase = normalized;
      const intervalMs = musicPhase === 'patio' ? 160 : 760;
      playMusicTick();
      musicTimer = global.setInterval(playMusicTick, intervalMs);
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
      if (muted) stopMusic();
    }

    function isMuted() {
      return muted;
    }

    return Object.freeze({
      unlock,
      setMusicPhase,
      stopMusic,
      playKeyFound,
      playDoorUnlock,
      playShot,
      playVictory,
      playSiren,
      setMuted,
      isMuted,
      playHomeBreachHorror,
      playDefeatSad,
      playVictoryCelebration,
      playSantaCryingSad
    });
  }

  global.GameAudio = Object.freeze({ createAudioEngine });
})(typeof window !== 'undefined' ? window : globalThis);

(function (global) {
  'use strict';

  const CONFIG = Object.freeze({
    width: 800,
    height: 520,
    totalSeconds: 600,
    keysRequired: 3,
    killsRequired: 150,
    maxActiveEnemies: 45,
    playerSpeed: 210,
    playerRadius: 14,
    maxDtSeconds: 0.05
  });

  const KEY_SPOTS = Object.freeze([
    { id: 'spot-1', label: 'Refrigerador', x: 140, y: 120 },
    { id: 'spot-2', label: 'Cama principal', x: 650, y: 110 },
    { id: 'spot-3', label: 'Sofá de sala', x: 390, y: 260 },
    { id: 'spot-4', label: 'Baño', x: 150, y: 400 },
    { id: 'spot-5', label: 'Estante sótano', x: 640, y: 410 },
    { id: 'spot-6', label: 'Chimenea', x: 400, y: 95 }
  ]);

  function clamp(val, min, max) {
    if (typeof val !== 'number' || Number.isNaN(val)) return min;
    return Math.max(min, Math.min(max, val));
  }

  function createGameModel(rng) {
    const rngAdapter = rng && typeof rng.shuffleCopy === 'function' && typeof rng.randomInt === 'function'
      ? rng
      : global.CryptoRng;

    const state = {
      status: 'idle', // idle | running | won | lost
      phase: 'house', // house | street | santa_arrived
      remainingSeconds: CONFIG.totalSeconds,
      keysFound: 0,
      kills: 0,
      hp: 100,
      doorUnlocked: false,
      player: { x: 400, y: 450, vx: 0, vy: 0, fireCooldown: 0 },
      spots: [],
      enemies: [],
      projectiles: [],
      spawnAccumulator: 0,
      lastMessage: 'Listo. Tienes 10:00 para hallar 3 llaves y despejar la calle.'
    };

    function reset() {
      state.status = 'running';
      state.phase = 'house';
      state.remainingSeconds = CONFIG.totalSeconds;
      state.keysFound = 0;
      state.kills = 0;
      state.hp = 100;
      state.doorUnlocked = false;
      state.player = { x: 400, y: 450, vx: 0, vy: 0, fireCooldown: 0 };
      state.enemies = [];
      state.projectiles = [];
      state.spawnAccumulator = 0;

      const shuffled = rngAdapter.shuffleCopy(KEY_SPOTS);
      const selectedIds = new Set(shuffled.slice(0, CONFIG.keysRequired).map((s) => s.id));
      state.spots = KEY_SPOTS.map((spot) => ({
        id: spot.id,
        label: spot.label,
        x: spot.x,
        y: spot.y,
        hasKey: selectedIds.has(spot.id),
        checked: false
      }));
      state.lastMessage = 'Busca las 3 llaves escondidas en la casa y ve a la puerta (arriba centro).';
      return getSnapshot();
    }

    function setMoveVector(dx, dy) {
      const ndx = clamp(dx, -1, 1);
      const ndy = clamp(dy, -1, 1);
      const mag = Math.hypot(ndx, ndy);
      if (mag > 1) {
        state.player.vx = ndx / mag;
        state.player.vy = ndy / mag;
      } else {
        state.player.vx = ndx;
        state.player.vy = ndy;
      }
    }

    function interact() {
      if (state.status !== 'running' || state.phase !== 'house') return false;

      // Puerta principal en (400, 35)
      const distDoor = Math.hypot(state.player.x - 400, state.player.y - 35);
      if (distDoor <= 58) {
        if (state.keysFound >= CONFIG.keysRequired) {
          state.doorUnlocked = true;
          state.phase = 'street';
          state.player.y = 430;
          state.lastMessage = '¡Puerta abierta! Elimina 150 vampiros y zombis para Santa.';
          return true;
        }
        state.lastMessage = `Puerta cerrada: necesitas ${CONFIG.keysRequired - state.keysFound} llave(s) más.`;
        return false;
      }

      for (let i = 0; i < state.spots.length; i += 1) {
        const spot = state.spots[i];
        const dist = Math.hypot(state.player.x - spot.x, state.player.y - spot.y);
        if (dist <= 48 && !spot.checked) {
          spot.checked = true;
          if (spot.hasKey) {
            state.keysFound += 1;
            state.lastMessage = `Encontraste una llave en ${spot.label} (${state.keysFound}/${CONFIG.keysRequired}).`;
          } else {
            state.lastMessage = `Revisaste ${spot.label}: vacío.`;
          }
          return true;
        }
      }
      return false;
    }

    function spawnEnemy() {
      if (state.enemies.length >= CONFIG.maxActiveEnemies) return;
      const edge = rngAdapter.randomInt(4);
      let x = 20;
      let y = 20;
      if (edge === 0) { x = rngAdapter.randomInt(CONFIG.width); y = 10; }
      else if (edge === 1) { x = CONFIG.width - 10; y = rngAdapter.randomInt(CONFIG.height); }
      else if (edge === 2) { x = rngAdapter.randomInt(CONFIG.width); y = CONFIG.height - 10; }
      else { x = 10; y = rngAdapter.randomInt(CONFIG.height); }

      const isVampire = rngAdapter.randomInt(100) < 40;
      state.enemies.push({
        type: isVampire ? 'vampire' : 'zombie',
        x,
        y,
        speed: isVampire ? 115 : 72,
        hp: isVampire ? 25 : 20,
        radius: 12
      });
    }

    function update(rawDt) {
      if (state.status !== 'running') return getSnapshot();
      const dt = clamp(rawDt, 0, CONFIG.maxDtSeconds);

      state.remainingSeconds = Math.max(0, state.remainingSeconds - dt);
      if (state.remainingSeconds <= 0) {
        state.status = 'lost';
        state.lastMessage = 'Tiempo agotado: Santa Claus no pudo llegar.';
        return getSnapshot();
      }

      state.player.x = clamp(
        state.player.x + state.player.vx * CONFIG.playerSpeed * dt,
        CONFIG.playerRadius,
        CONFIG.width - CONFIG.playerRadius
      );
      state.player.y = clamp(
        state.player.y + state.player.vy * CONFIG.playerSpeed * dt,
        CONFIG.playerRadius,
        CONFIG.height - CONFIG.playerRadius
      );

      if (state.phase === 'street') {
        state.spawnAccumulator += dt;
        if (state.spawnAccumulator >= 0.45) {
          state.spawnAccumulator = 0;
          spawnEnemy();
        }

        state.player.fireCooldown -= dt;
        if (state.player.fireCooldown <= 0 && state.enemies.length > 0) {
          const target = state.enemies[0];
          const angle = Math.atan2(target.y - state.player.y, target.x - state.player.x);
          state.projectiles.push({
            x: state.player.x,
            y: state.player.y,
            vx: Math.cos(angle) * 420,
            vy: Math.sin(angle) * 420,
            ttl: 1.2
          });
          state.player.fireCooldown = 0.25;
        }

        // Proyectiles
        for (let i = state.projectiles.length - 1; i >= 0; i -= 1) {
          const p = state.projectiles[i];
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.ttl -= dt;
          let hit = false;
          for (let j = state.enemies.length - 1; j >= 0; j -= 1) {
            const e = state.enemies[j];
            if (Math.hypot(p.x - e.x, p.y - e.y) <= e.radius + 5) {
              e.hp -= 25;
              hit = true;
              if (e.hp <= 0) {
                state.enemies.splice(j, 1);
                state.kills += 1;
              }
              break;
            }
          }
          if (hit || p.ttl <= 0) {
            state.projectiles.splice(i, 1);
          }
        }

        // Enemigos
        for (let i = state.enemies.length - 1; i >= 0; i -= 1) {
          const e = state.enemies[i];
          const angle = Math.atan2(state.player.y - e.y, state.player.x - e.x);
          e.x += Math.cos(angle) * e.speed * dt;
          e.y += Math.sin(angle) * e.speed * dt;
          if (Math.hypot(e.x - state.player.x, e.y - state.player.y) <= e.radius + CONFIG.playerRadius) {
            state.hp = Math.max(0, state.hp - 18 * dt);
            if (state.hp <= 0) {
              state.status = 'lost';
              state.lastMessage = 'Te superaron los vampiros y zombis.';
              break;
            }
          }
        }

        if (state.kills >= CONFIG.killsRequired && state.status === 'running') {
          state.phase = 'santa_arrived';
          state.status = 'won';
          state.lastMessage = '¡Victoria! Santa Claus aterrizó y salvó la ciudad.';
        }
      }

      return getSnapshot();
    }

    function getSnapshot() {
      return {
        status: state.status,
        phase: state.phase,
        remainingSeconds: state.remainingSeconds,
        keysFound: state.keysFound,
        keysRequired: CONFIG.keysRequired,
        kills: state.kills,
        killsRequired: CONFIG.killsRequired,
        hp: Math.round(state.hp),
        doorUnlocked: state.doorUnlocked,
        player: { x: state.player.x, y: state.player.y },
        spots: state.spots.map((s) => ({ ...s })),
        enemies: state.enemies.map((e) => ({ ...e })),
        projectiles: state.projectiles.map((p) => ({ ...p })),
        lastMessage: state.lastMessage
      };
    }

    return Object.freeze({
      config: CONFIG,
      reset,
      setMoveVector,
      interact,
      update,
      getSnapshot
    });
  }

  global.GameModel = Object.freeze({ createGameModel });
})(window);
(function (global) {
  'use strict';

  const SANTA_TIMEOUT_MESSAGE =
    'Por tu culpa no pudo llegar a tiempo para entregarle los regalos a los niños!!!';
  const HOME_BREACH_SECONDS = 60;

  const DEFAULT_CONFIG = {
    worldWidth: 800,
    worldHeight: 520,
    durationSeconds: 180,
    maxDt: 0.25,
    keyCount: 3,
    targetKills: 150,
    maxActiveEnemies: 32,
    playerSpeed: 190,
    bulletSpeed: 460,
    spawnInterval: 0.72,
    clockPenaltySeconds: 25,
    clockSpawnInterval: 5,
    maxPatioClocks: 30,
    shotJamInterval: 5,
    shotJamDuration: 1.8
  };

  function createDefaultSpots() {
    return [
      { id: 'tree', label: 'Árbol', x: 160, y: 140, hasKey: false, searched: false },
      { id: 'fireplace', label: 'Chimenea', x: 640, y: 140, hasKey: false, searched: false },
      { id: 'sock', label: 'Botas', x: 160, y: 390, hasKey: false, searched: false },
      { id: 'pantry', label: 'Despensa', x: 640, y: 390, hasKey: false, searched: false },
      { id: 'attic', label: 'Cómoda', x: 400, y: 120, hasKey: false, searched: false },
      { id: 'table', label: 'Mesa', x: 400, y: 410, hasKey: false, searched: false }
    ];
  }

  function createGameModel(rng) {
    const safeRng =
      rng && typeof rng.randomInt === 'function' && typeof rng.shuffleCopy === 'function'
        ? rng
        : {
            randomInt(max) {
              return Math.floor(Math.random() * max);
            },
            shuffleCopy(arr) {
              return arr.slice();
            }
          };

    const config = Object.freeze({ ...DEFAULT_CONFIG });

    const moveInput = {
      dx: 0,
      dy: 0,
      firing: false,
      aimAngle: null
    };

    const state = {
      status: 'idle', // 'idle' | 'playing' | 'victory' | 'defeat'
      phase: 'Casa', // 'Casa' | 'Patio'
      remainingSeconds: config.durationSeconds,
      keysFound: 0,
      doorOpen: false,
      doorBlinkTimer: 0,
      breachReason: null,
      hpDepleted: false,
      victoryAnimTimer: 0,
      victoryOverlayReady: false,
      kills: 0,
      targetKills: config.targetKills,
      tripleShotActive: false,
      autoShotActive: false,
      santaCrying: false,
      overlayTitle: 'Operación Nochebuena',
      overlayMessage:
        'Busca 3 llaves en la casa, abre la puerta y derrota 150 enemigos en 3 minutos.',
      lastMessage: 'Listo para comenzar. Tienes 3 minutos.',
      alertBadgeText: '',
      alertBadgeTimer: 0,
      spots: createDefaultSpots(),
      player: {
        x: 400,
        y: 260,
        hp: 100,
        aimAngle: 0,
        moving: false,
        shootCooldown: 0,
        invulnTimer: 0
      },
      clocks: [],
      clockQueue: [],
      clockSpawnTimer: 0,
      clocksSpawned: 0,
      shotJamCycleTimer: 0,
      shotJamTimer: 0,
      enemies: [],
      projectiles: [],
      spawnTimer: 0,
      elapsed: 0
    };

    function resetPatioClockQueue() {
      const candidates = [
        { x: 260, y: 130 },
        { x: 540, y: 130 },
        { x: 400, y: 260 },
        { x: 260, y: 390 },
        { x: 540, y: 390 }
      ];
      state.clockQueue = safeRng.shuffleCopy(candidates).slice(0, config.maxPatioClocks);
      state.clocks = [];
      state.clockSpawnTimer = 0;
      state.clocksSpawned = 0;
    }

    function spawnNextPatioClock() {
      if (!Array.isArray(state.clockQueue) || state.clocksSpawned >= config.maxPatioClocks) {
        return false;
      }
      const pos = state.clockQueue[state.clocksSpawned];
      if (!pos) return false;
      state.clocks.push({
        id: `clock-${state.clocksSpawned + 1}`,
        x: pos.x,
        y: pos.y,
        active: true
      });
      state.clocksSpawned += 1;
      return true;
    }

    function consumeClock(clock, source) {
      if (!clock || !clock.active || state.status !== 'playing') return false;
      clock.active = false;
      state.remainingSeconds = Math.max(0, state.remainingSeconds - config.clockPenaltySeconds);
      state.lastMessage = `¡Reloj activado (${source})! -${config.clockPenaltySeconds}s.`;
      setAlertBadge(`RELOJ -${config.clockPenaltySeconds}s`, 2.0);
      if (state.remainingSeconds <= 0) {
        triggerTimeoutDefeat();
      }
      return true;
    }

    function setAlertBadge(text, duration = 2.2) {
      state.alertBadgeText = text;
      state.alertBadgeTimer = duration;
    }

    function syncTripleShot() {
      const threshold = Math.ceil(state.targetKills * 0.5);
      if (state.kills >= threshold && !state.tripleShotActive) {
        state.tripleShotActive = true;
        state.lastMessage = '¡50% de bajas! Disparos triples activados.';
      }
    }

    function setMoveVector(dx, dy) {
      moveInput.dx = Number(dx) || 0;
      moveInput.dy = Number(dy) || 0;
      const len = Math.hypot(moveInput.dx, moveInput.dy);
      if (len > 0 && typeof moveInput.aimAngle !== 'number') {
        state.player.aimAngle = Math.atan2(moveInput.dy, moveInput.dx);
      }
    }

    function setFiring(firing, aimAngle) {
      moveInput.firing = Boolean(firing);
      if (typeof aimAngle === 'number' && Number.isFinite(aimAngle)) {
        moveInput.aimAngle = aimAngle;
        state.player.aimAngle = aimAngle;
      }
    }

    function reset() {
      moveInput.dx = 0;
      moveInput.dy = 0;
      moveInput.firing = false;
      moveInput.aimAngle = null;

      state.status = 'idle';
      state.phase = 'Casa';
      state.remainingSeconds = config.durationSeconds;
      state.keysFound = 0;
      state.doorOpen = false;
      state.doorBlinkTimer = 0;
      state.breachReason = null;
      state.hpDepleted = false;
      state.victoryAnimTimer = 0;
      state.victoryOverlayReady = false;
      state.kills = 0;
      state.tripleShotActive = false;
      state.autoShotActive = false;
      state.santaCrying = false;
      state.overlayTitle = 'Operación Nochebuena';
      state.overlayMessage =
        'Busca 3 llaves en la casa, abre la puerta y derrota 150 enemigos en 3 minutos.';
      state.lastMessage = 'Partida reiniciada. Tienes 03:00.';
      state.alertBadgeText = '';
      state.alertBadgeTimer = 0;
      state.spots = createDefaultSpots();
      hideKeys();
      state.player = {
        x: 400,
        y: 260,
        hp: 100,
        aimAngle: 0,
        moving: false,
        shootCooldown: 0,
        invulnTimer: 0
      };
      state.clocks = [];
      state.clockQueue = [];
      state.clockSpawnTimer = 0;
      state.clocksSpawned = 0;
      state.shotJamCycleTimer = 0;
      state.shotJamTimer = 0;
      state.enemies = [];
      state.projectiles = [];
      state.spawnTimer = 0;
      state.elapsed = 0;
      return getSnapshot();
    }

    function hideKeys() {
      const indices = safeRng.shuffleCopy(state.spots.map((_, i) => i));
      for (let i = 0; i < state.spots.length; i += 1) {
        state.spots[i].hasKey = false;
        state.spots[i].searched = false;
      }
      for (let i = 0; i < Math.min(config.keyCount, indices.length); i += 1) {
        state.spots[indices[i]].hasKey = true;
      }
    }

    function start() {
      reset();
      state.status = 'playing';
      state.lastMessage = '¡Busca las 3 llaves escondidas en la casa antes de 1 minuto!';
      return getSnapshot();
    }

    function triggerTimeoutDefeat() {
      state.remainingSeconds = 0;
      state.status = 'defeat';
      state.autoShotActive = false;
      state.santaCrying = true;
      state.overlayTitle = 'Santa está llorando 😢';
      state.overlayMessage = SANTA_TIMEOUT_MESSAGE;
      state.lastMessage = SANTA_TIMEOUT_MESSAGE;
      state.breachReason = 'timeout';
      state.hpDepleted = false;
    }

    function triggerHomeBreachDefeat() {
      state.status = 'defeat';
      state.autoShotActive = false;
      state.santaCrying = false;
      state.enemies = [];
      state.overlayTitle = '¡Invadieron la casa!';
      state.overlayMessage =
        'Pasó 1 minuto sin las 3 llaves: los zombis y vampiros entraron a la casa.';
      state.lastMessage = state.overlayMessage;
      state.breachReason = 'home_invasion';
      state.hpDepleted = false;
    }

    function findNearestEnemyAngle() {
      if (!state.enemies.length) return state.player.aimAngle;
      let best = state.enemies[0];
      let bestDist = Math.hypot(best.x - state.player.x, best.y - state.player.y);
      for (let i = 1; i < state.enemies.length; i += 1) {
        const e = state.enemies[i];
        const d = Math.hypot(e.x - state.player.x, e.y - state.player.y);
        if (d < bestDist) {
          best = e;
          bestDist = d;
        }
      }
      return Math.atan2(best.y - state.player.y, best.x - state.player.x);
    }

    function interact() {
      if (state.status !== 'playing') return { event: 'none', snapshot: getSnapshot() };

      if (state.phase === 'Casa') {
        for (const spot of state.spots) {
          const dist = Math.hypot(state.player.x - spot.x, state.player.y - spot.y);
          if (dist <= 56 && !spot.searched) {
            spot.searched = true;
            if (spot.hasKey) {
              state.keysFound += 1;
              if (state.keysFound >= config.keyCount) {
                state.lastMessage =
                  'Las 3 llaves han sido obtenidas. Sal de la casa antes de que invadan los enemigos!';
                setAlertBadge(state.lastMessage, 3.6);
                state.doorBlinkTimer = 4.0;
              } else {
                state.lastMessage = `Encontraste una llave en ${spot.label} (${state.keysFound}/${config.keyCount}).`;
                setAlertBadge(`LLAVE ENCONTRADA (${state.keysFound}/${config.keyCount})`, 2.2);
              }
              return { event: 'key_found', snapshot: getSnapshot() };
            }
            state.lastMessage = `Revisaste ${spot.label}: no había llave.`;
            setAlertBadge('NO HABÍA LLAVE', 2.0);
            return { event: 'empty', snapshot: getSnapshot() };
          }
        }

        const doorDist = Math.hypot(state.player.x - 755, state.player.y - 260);
        if (doorDist <= 68) {
          if (state.keysFound >= config.keyCount) {
            state.doorOpen = true;
            state.doorBlinkTimer = 0;
            state.phase = 'Patio';
            state.autoShotActive = true;
            state.shotJamCycleTimer = 0;
            state.shotJamTimer = 0;
            state.player.x = 90;
            state.player.y = 260;
            resetPatioClockQueue();
            spawnNextPatioClock();
            state.lastMessage = '¡En la calle! Escopeta en autodisparo contra zombis y vampiros.';
            return { event: 'door_unlock', snapshot: getSnapshot() };
          }
          state.lastMessage = `Puerta cerrada. Te faltan ${config.keyCount - state.keysFound} llave(s).`;
          return { event: 'locked', snapshot: getSnapshot() };
        }
      }

      return { event: 'none', snapshot: getSnapshot() };
    }

    function fireWeapon(angle) {
      if (state.status !== 'playing' || state.player.shootCooldown > 0 || state.shotJamTimer > 0) {
        return false;
      }
      const aim =
        typeof angle === 'number' && Number.isFinite(angle) ? angle : state.player.aimAngle;
      state.player.aimAngle = aim;
      state.player.shootCooldown = 0.22;

      const angles = state.tripleShotActive ? [aim - 0.18, aim, aim + 0.18] : [aim];

      for (const a of angles) {
        state.projectiles.push({
          x: state.player.x + Math.cos(a) * 20,
          y: state.player.y + Math.sin(a) * 20,
          vx: Math.cos(a) * config.bulletSpeed,
          vy: Math.sin(a) * config.bulletSpeed,
          ttl: 1.1
        });
      }
      return true;
    }

    function spawnEnemy() {
      if (state.phase === 'Casa') return;
      if (state.enemies.length >= config.maxActiveEnemies) return;

      const side = safeRng.randomInt(4);
      let x = 20;
      let y = 20;
      if (side === 0) {
        x = safeRng.randomInt(config.worldWidth);
        y = 16;
      } else if (side === 1) {
        x = config.worldWidth - 16;
        y = safeRng.randomInt(config.worldHeight);
      } else if (side === 2) {
        x = safeRng.randomInt(config.worldWidth);
        y = config.worldHeight - 16;
      } else {
        x = 16;
        y = safeRng.randomInt(config.worldHeight);
      }

      const kind = safeRng.randomInt(10) < 4 ? 'vampire' : 'zombie';
      state.enemies.push({
        kind,
        x,
        y,
        hp: kind === 'vampire' ? 35 : 25,
        speed: kind === 'vampire' ? 92 : 64,
        phase: safeRng.randomInt(360) * 0.017
      });
    }

    function update(rawDt, input) {
      const dt = Math.max(0, Math.min(config.maxDt, Number(rawDt) || 0));

      if (state.status === 'victory' && !state.victoryOverlayReady) {
        state.elapsed += dt;
        state.victoryAnimTimer = Math.max(0, state.victoryAnimTimer - dt);
        if (state.victoryAnimTimer <= 0) {
          state.victoryOverlayReady = true;
        }
        return getSnapshot();
      }

      state.elapsed += dt;

      if (state.status !== 'playing') {
        return getSnapshot();
      }

      if (state.alertBadgeTimer > 0) {
        state.alertBadgeTimer = Math.max(0, state.alertBadgeTimer - dt);
        if (state.alertBadgeTimer === 0) {
          state.alertBadgeText = '';
        }
      }

      if (state.doorBlinkTimer > 0) {
        state.doorBlinkTimer = Math.max(0, state.doorBlinkTimer - dt);
      }

      state.remainingSeconds = Math.max(0, state.remainingSeconds - dt);
      if (state.remainingSeconds <= 0) {
        triggerTimeoutDefeat();
        return getSnapshot();
      }

      if (state.phase === 'Casa') {
        state.enemies = [];
        if (state.elapsed >= HOME_BREACH_SECONDS) {
          triggerHomeBreachDefeat();
          return getSnapshot();
        }
      }

      state.player.shootCooldown = Math.max(0, state.player.shootCooldown - dt);
      state.player.invulnTimer = Math.max(0, state.player.invulnTimer - dt);

      const dir = input || moveInput;
      const dx = typeof dir.dx === 'number' ? dir.dx : moveInput.dx;
      const dy = typeof dir.dy === 'number' ? dir.dy : moveInput.dy;
      const firing = typeof dir.firing === 'boolean' ? dir.firing : moveInput.firing;
      const aimAngle = typeof dir.aimAngle === 'number' ? dir.aimAngle : moveInput.aimAngle;

      const len = Math.hypot(dx, dy);
      if (len > 0) {
        const nx = dx / len;
        const ny = dy / len;
        state.player.x = Math.max(
          28,
          Math.min(config.worldWidth - 28, state.player.x + nx * config.playerSpeed * dt)
        );
        state.player.y = Math.max(
          28,
          Math.min(config.worldHeight - 28, state.player.y + ny * config.playerSpeed * dt)
        );
        state.player.moving = true;
        if (typeof aimAngle !== 'number') {
          state.player.aimAngle = Math.atan2(ny, nx);
        }
      } else {
        state.player.moving = false;
      }

      if (typeof aimAngle === 'number' && Number.isFinite(aimAngle)) {
        state.player.aimAngle = aimAngle;
      }

      const autoFire = state.phase === 'Patio' && state.autoShotActive;
      if (autoFire) {
        state.player.aimAngle = findNearestEnemyAngle();
      }
      if (firing || autoFire) {
        fireWeapon(state.player.aimAngle);
      }

      // Proyectiles
      for (let i = state.projectiles.length - 1; i >= 0; i -= 1) {
        const b = state.projectiles[i];
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.ttl -= dt;

        let hitClock = false;
        if (state.phase === 'Patio') {
          for (const clock of state.clocks) {
            if (!clock.active) continue;
            if (Math.hypot(clock.x - b.x, clock.y - b.y) <= 22) {
              state.projectiles.splice(i, 1);
              hitClock = true;
              if (consumeClock(clock, 'disparo')) {
                return getSnapshot();
              }
              break;
            }
          }
        }
        if (hitClock) continue;

        if (
          b.ttl <= 0 ||
          b.x < 0 ||
          b.x > config.worldWidth ||
          b.y < 0 ||
          b.y > config.worldHeight
        ) {
          state.projectiles.splice(i, 1);
        }
      }

      if (state.phase === 'Patio') {
        if (state.clocksSpawned < config.maxPatioClocks) {
          state.clockSpawnTimer += dt;
          if (state.clockSpawnTimer >= config.clockSpawnInterval) {
            state.clockSpawnTimer = 0;
            spawnNextPatioClock();
          }
        }

        state.spawnTimer += dt;
        const interval = config.spawnInterval * 0.55;
        if (state.spawnTimer >= interval) {
          state.spawnTimer = 0;
          spawnEnemy();
        }

        state.shotJamCycleTimer += dt;
        if (state.shotJamTimer > 0) {
          state.shotJamTimer = Math.max(0, state.shotJamTimer - dt);
        } else if (state.shotJamCycleTimer >= config.shotJamInterval) {
          state.shotJamCycleTimer = 0;
          state.shotJamTimer = config.shotJamDuration;
          state.lastMessage = '¡Escopeta encasquillada! Reintentando...';
        }

        for (const clock of state.clocks) {
          if (!clock.active) continue;
          if (Math.hypot(clock.x - state.player.x, clock.y - state.player.y) <= 26) {
            if (consumeClock(clock, 'contacto')) return getSnapshot();
          }
        }
      }

      // Enemigos + colisiones (solo en Patio)
      if (state.phase === 'Patio') {
        for (let i = state.enemies.length - 1; i >= 0; i -= 1) {
          const e = state.enemies[i];
          const angle = Math.atan2(state.player.y - e.y, state.player.x - e.x);
          e.x += Math.cos(angle) * e.speed * dt;
          e.y += Math.sin(angle) * e.speed * dt;

          let killed = false;
          for (let j = state.projectiles.length - 1; j >= 0; j -= 1) {
            const b = state.projectiles[j];
            if (Math.hypot(e.x - b.x, e.y - b.y) <= 20) {
              state.projectiles.splice(j, 1);
              e.hp -= 25;
              if (e.hp <= 0) {
                state.enemies.splice(i, 1);
                state.kills += 1;
                syncTripleShot();
                killed = true;
                break;
              }
            }
          }
          if (killed) continue;

          if (
            Math.hypot(e.x - state.player.x, e.y - state.player.y) <= 22 &&
            state.player.invulnTimer <= 0
          ) {
            state.player.hp = Math.max(0, state.player.hp - 4);
            state.player.invulnTimer = 0.45;
            if (state.player.hp <= 0) {
              state.status = 'defeat';
              state.santaCrying = false;
              state.autoShotActive = false;
              state.overlayTitle = 'Derrota';
              state.overlayMessage = 'Los zombis y vampiros te superaron. ¡Inténtalo de nuevo!';
              state.lastMessage = 'Te quedaste sin HP.';
              state.breachReason = 'hp_zero';
              state.hpDepleted = true;
              return getSnapshot();
            }
          }
        }
      }

      if (state.kills >= state.targetKills) {
        state.status = 'victory';
        state.santaCrying = false;
        state.autoShotActive = false;
        state.enemies = [];
        state.projectiles = [];
        state.victoryAnimTimer = 3.0;
        state.victoryOverlayReady = false;
        state.overlayTitle = '¡Nochebuena salvada!';
        state.overlayMessage = 'Santa Claus llegó a tiempo para entregar todos los regalos.';
        state.lastMessage = '¡Victoria! 150/150 bajas completadas.';
      }

      return getSnapshot();
    }

    function getSnapshot() {
      return {
        homeBreachSeconds: HOME_BREACH_SECONDS,
        homeBreachRemainingSeconds: Math.max(0, HOME_BREACH_SECONDS - state.elapsed),
        alertBadge: state.alertBadgeTimer > 0 ? state.alertBadgeText : '',
        status: state.status,
        phase: state.phase,
        remainingSeconds: state.remainingSeconds,
        keysFound: state.keysFound,
        targetKeys: config.keyCount,
        doorOpen: state.doorOpen,
        doorReadyAlert: state.phase === 'Casa' && state.keysFound >= config.keyCount,
        kills: state.kills,
        targetKills: state.targetKills,
        tripleShotActive: state.tripleShotActive,
        autoShotActive: state.autoShotActive,
        santaCrying: state.santaCrying,
        overlayTitle: state.overlayTitle,
        overlayMessage: state.overlayMessage,
        lastMessage: state.lastMessage,
        spots: state.spots.map((s) => ({ ...s })),
        player: { ...state.player },
        clocks: state.clocks.map((c) => ({ ...c })),
        shotJamTimer: state.shotJamTimer,
        shotJammed: state.shotJamTimer > 0,
        enemies: state.enemies.map((e) => ({ ...e })),
        projectiles: state.projectiles.map((b) => ({ ...b })),
        elapsed: state.elapsed,
        breachReason: state.breachReason,
        hpDepleted: state.hpDepleted,
        victoryAnimTimer: state.victoryAnimTimer,
        victoryOverlayReady: state.victoryOverlayReady
      };
    }

    return {
      config,
      reset,
      start,
      interact,
      fireWeapon,
      setMoveVector,
      setFiring,
      update,
      getSnapshot
    };
  }

  global.GameModel = Object.freeze({
    createGameModel,
    SANTA_TIMEOUT_MESSAGE,
    HOME_BREACH_SECONDS
  });
})(typeof window !== 'undefined' ? window : globalThis);

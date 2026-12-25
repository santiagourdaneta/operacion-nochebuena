# Operación Nochebuena

Videojuego arcade 2D en HTML5 Canvas bajo una arquitectura MVC desacoplada sin dependencias pesadas ni bundlers, diseñado para ejecutarse de forma fluida en equipos modestos y navegadores modernos.

## Descripción del juego

**Operación Nochebuena** pone al jugador en el rol de un defensor navideño con un límite global de **3 minutos (180 s)** para evitar que la festividad colapse:

1. **Fase Casa (`Casa`):** Explora 6 puntos interactivos (*Árbol*, *Chimenea*, *Botas*, *Despensa*, *Cómoda* y *Mesa*) para reunir **3 llaves** antes de que se cumpla la ventana de invasión de **60 segundos**. Si el tiempo de contención expira sin las llaves, ocurre una invasión (`home_invasion`) con audio de horror.
2. **Fase Patio (`Patio`):** Al abrir la puerta de salida, el juego activa el autodisparo de la escopeta, oleadas de zombis y vampiros (hasta `maxActiveEnemies`), atascos periódicos del arma, **disparo triple** al alcanzar el 50 % de bajas (`75/150`) y relojes trampa que penalizan el tiempo por contacto o disparo.
3. **Cierre, audio y animación:**
   - **Victoria (`150 bajas`):** Reproduce la melodía de celebración y muestra la animación de la carroza de Santa (`drawSantaSleighVictory`) durante **3 segundos** (`victoryAnimTimer`) antes de habilitar el modal emergente (`victoryOverlayReady`).
   - **Derrota por tiempo (`timeout`):** Muestra a Santa llorando con su mensaje canónico y reproduce `playSantaCryingSad`.
   - **Derrota por HP (`hp_zero`):** Activa `hpDepleted` y `playDefeatSad`.
   - **Derrota por invasión (`home_invasion`):** Activa `breachReason = 'home_invasion'` y `playHomeBreachHorror`.

## Estructura del proyecto

```text
operacion_nochebuena/
├── index.html
├── css/
├── js/
│   ├── crypto-rng.js
│   ├── model.js
│   ├── view.js
│   ├── controller.js
│   └── audio.js
└── tests/
    └── test-runner.html

Ejecución y verificación
Para que la prueba E2E sobre <iframe> pueda acceder a contentDocument sin restricciones de origen local, sirve el proyecto mediante HTTP:

# 1. Levantar servidor local (desde la raíz del proyecto)
python -m http.server 8080

# 2. Abrir en el navegador
# Juego:  http://localhost:8080/index.html
# Pruebas: http://localhost:8080/tests/test-runner.html

Validación de calidad y formato:

npm run lint && npm run format:check

Diagramas de desarrollo de software

1. Diagrama de casos de uso

<a href="https://ibb.co/2fgvpVh"><img src="https://i.ibb.co/PfwcVXj/gemini-mermaid.png" alt="gemini-mermaid" border="0"></a>

2. Diagrama de flujo (ciclo de partida)

<a href="https://ibb.co/bjt1bbDw"><img src="https://i.ibb.co/vC91XXRy/gemini-mermaid-1.png" alt="gemini-mermaid-1" border="0"></a>

3. Diagrama de secuencia (victoria y retraso del modal)

<a href="https://ibb.co/F4cp83Ts"><img src="https://i.ibb.co/LdBK9R7Q/gemini-mermaid-2.png" alt="gemini-mermaid-2" border="0"></a>

4. Diagrama de clases / módulos

<a href="https://ibb.co/kVP9pnj4"><img src="https://i.ibb.co/gbcPG1NS/gemini-mermaid-3.png" alt="gemini-mermaid-3" border="0"></a>

5. Modelo entidad-relación / estado lógico (DER del snapshot)

<a href="https://ibb.co/XZFShyWP"><img src="https://i.ibb.co/SXVRhQ6g/gemini-mermaid-4.png" alt="gemini-mermaid-4" border="0"></a>

## Matriz de pruebas y criterios de aceptación

La suite vive en `tests/test-runner.html` y se ejecuta contra una instancia local (`http://localhost:8080/tests/test-runner.html`) para habilitar el acceso a `contentDocument` del `<iframe>`.

| Nivel | Caso / Escenario | Contrato o invariante verificado | Criterio de aceptación (PASS) |
| :--- | :--- | :--- | :--- |
| **Unitarias** | `CryptoRng.shuffleCopy` | No muta el arreglo original y conserva su longitud. | `src` intacto y `out.length === src.length`. |
| **Unitarias** | `CryptoRng.randomInt` | Rechaza límites inválidos (`<= 0`, no finitos, etc.). | Lanza `RangeError` sin devolver valores fuera de rango. |
| **Unitarias** | `GameView.formatTimer` | Formatea segundos restantes en `MM:SS` con cota inferior en `0`. | `formatTimer(180) === '03:00'` y valores negativos en `'00:00'`. |
| **Unitarias** | `GameAudio` (SRP y cierre) | Dispara osciladores con mock, respeta `mute`, degrada sin error y expone `playHomeBreachHorror`, `playDefeatSad`, `playSantaCryingSad` y `playVictoryCelebration`. | Retorna `true` con contexto `running`, `false` en mute/fallo y conecta nodos de ganancia. |
| **Integración** | `reset` y acotación de `dt` | Reinicia a `180s`, oculta `3` llaves en `spots` y limpia `breachReason`, `hpDepleted`, `victoryAnimTimer` y `victoryOverlayReady`. | `remainingSeconds === 180`, `keysFound === 0`, flags reseteados y `dt` acotado por `maxDt`. |
| **Integración** | Ciclo `Casa` -> `Patio` | Sin enemigos en `Casa`; invasión a los `60s` sin `3` llaves (`home_invasion`); `3` llaves + puerta habilitan `Patio` y `autoShotActive`. | `enemies.length === 0` en `Casa`, derrota por invasión al límite y `phase === 'Patio'` al abrir. |
| **Integración** | Combate, atascos y relojes | Autodisparo activo, atascos periódicos (`fireWeapon` devuelve `false`), triple disparo al 50 % (`75/150`) y relojes con penalización. | `tripleShotActive === true` en umbral, `shotJammed` bloquea disparo y relojes desactivan al impactar. |
| **Integración** | Balance de 150 bajas y victoria | Con evasión/movimiento en `Patio` alcanza `targetKills` y activa `victoryAnimTimer` (`3s`) antes de `victoryOverlayReady`. | `status === 'victory'`, `santaCrying === false` y modal visible tras la animación. |
| **Seguridad** | XSS vía `textContent` | Payloads como `<img src=x onerror=alert(1)>` en `lastMessage` se renderizan como texto literal. | `status-log` conserva el texto escapado sin ejecución ni mutación DOM. |
| **Seguridad** | CSP y ausencia de scripts inline | `index.html` incluye `Content-Security-Policy` (`default-src 'self'`, `object-src 'none'`) y cero `<script>` inline con cuerpo. | Meta CSP presente/válida y `inlineScripts.length === 0`. |
| **E2E** | Sandbox `<iframe>` | Carga `../index.html`, valida HUD inicial (`03:00`), ejecuta verificaciones OWASP y permite reinicio vía `#btn-restart`. | `contentDocument` accesible por HTTP, sin errores no capturados y `24/24` (o total esperado) en verde. |
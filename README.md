# Operación Nochebuena: Llaves y Colmillos

Videojuego 2D *top-down* **HTML-first, Zero-Node y 100% offline**, organizado bajo el patrón **MVC** sin recarga de página y principios **SOLID**. Combina búsqueda aleatoria de **3 llaves** dentro de una casa con una batalla contra **vampiros y zombis** en la calle bajo un temporizador global de **10:00** para que llegue Santa Claus.

## Arquitectura y módulos

- `index.html` — Estructura HTML-first, meta `Content-Security-Policy`, etiquetas SEO/Open Graph, HUD (con `#btn-mute`) y controles táctiles/teclado.
- `css/styles.css` — Diseño adaptable para móvil y escritorio.
- `js/crypto-rng.js` — SRP: barajado Fisher-Yates y enteros uniformes con `crypto.getRandomValues` (sin sesgo de módulo).
- `js/audio.js` — SRP: síntesis de efectos con Web Audio API y degradación segura (*no-op*) ante bloqueos o entornos *headless*.
- `js/model.js` — Modelo, invariantes, límites de *delta time* (`dt`), tope de enemigos activos e inyección de RNG.
- `js/view.js` — Vista en Canvas 2D y HUD seguro mediante `textContent` (sin `eval()`, `new Function()` ni interpolación HTML de datos variables).
- `js/controller.js` — Controlador MVC con inyección de dependencias, detección de eventos de audio, toggle de silencio y limpieza en `destroy()`.
- `tests/test-runner.html` — Suite en navegador (unitarias, integración, estrés, OWASP, `GameAudio` con mock/mute/fallback, control de mute y E2E en `<iframe>` con validación de CSP y ausencia de scripts *inline*).

## Calidad, seguridad y configuración

- `.prettierrc.json` — Reglas de formato.
- `eslint.config.js` — Análisis estático (prohíbe `eval`, `implied-eval` y `new Function`).
- `.gitignore` — Exclusiones de repositorio.
- `.git/hooks/pre-commit` — Gancho local previo al commit.

## Ejecutar en local y GitHub Pages

1. Sirve la carpeta con un servidor estático local (recomendado para que `tests/test-runner.html` acceda sin restricciones al `<iframe>` E2E), o abre `index.html` para jugar.
2. Abre `tests/test-runner.html` para verificar las pruebas en el navegador.
3. Para GitHub Pages: sube los archivos a `main` y activa **Settings > Pages > Deploy from a branch** (`main` / `/(root)`).
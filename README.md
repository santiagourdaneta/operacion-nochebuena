# Operación Nochebuena: Llaves y Colmillos

Videojuego 2D *top-down* autocontenido en un solo archivo (`index.html`), sin dependencias externas ni *bundlers*, pensado para jugarse tanto en **celular (controles táctiles)** como en **PC (teclado y ratón)**.

## Premisa y mecánicas

- **Temporizador global (10:00):** Un único contador corre durante toda la partida; el tiempo no se reinicia al salir de la casa.
- **Fase 1 — La casa:** Recorre las habitaciones, revisa muebles y encuentra **3 llaves** ubicadas de forma aleatoria para desbloquear la puerta principal.
- **Fase 2 — La calle nevada:** Enfrenta oleadas de zombis y vampiros con auto-disparo, esquive y objetos de apoyo (regalos/botiquines) hasta despejar la ruta para que llegue **Santa Claus**.
- **Audio sintético:** Efectos generados en el navegador mediante Web Audio API.

## Controles

- **Móvil / Tablet:** Joystick virtual izquierdo y botón de acción/interacción.
- **PC:** `WASD` o flechas para moverse; ratón / teclas de acción según corresponda en pantalla.

## Estructura

```text
.
├── index.html   # HTML, CSS, lógica del juego, controles táctiles y audio
└── README.md
# SPEC 01 — MVP jugable de Arkanoid

> **Status:** aprobado
> **Depends on:** —
> **Date:** 2026-08-18
> **Objective:** Construir un Arkanoid jugable de punta a punta (paleta, pelota, ladrillos, vidas, puntaje y persistencia de high score) usando solo HTML, CSS y JavaScript sin dependencias.

---

## Scope

**In:**

- Paleta controlable con teclado (flechas izquierda/derecha o A/D) y con el mouse (sigue la posición horizontal del cursor).
- Un único nivel fijo: grid de 5 filas x 8 columnas (40 ladrillos).
- Ladrillos con resistencia variable según la fila (1, 2 o 3 golpes).
- Pelota con rebote en paredes, paleta y ladrillos, y velocidad que aumenta gradualmente durante la partida.
- Sistema de vidas (3 vidas). Al caer la pelota por debajo de la paleta se pierde una vida y la pelota reaparece en la paleta.
- Puntaje: puntos otorgados según la resistencia del ladrillo roto.
- Pantallas de: Start (con botón "Jugar"), Playing, Game Over (al perder la última vida) y Victoria (al limpiar todos los ladrillos).
- Pausa con tecla (Escape o P) que congela el loop y muestra un overlay de pausa.
- High score persistido en `localStorage`, mostrado en las pantallas de Start, Game Over y Victoria.
- Renderizado vía DOM/CSS (elementos posicionados con `position: absolute` / `transform`), sin `<canvas>`.

**Out of scope (for future specs):**

- Power-ups al romper ladrillos.
- Múltiples niveles o progresión entre niveles.
- Niveles generados aleatoriamente.
- Multijugador.
- Versión móvil / controles táctiles.
- Tabla de high scores con múltiples entradas (solo se guarda el mejor puntaje, no un historial).
- Sonido / música.

---

## Data model

```js
// Estado global del juego
const state = {
  screen: "start", // "start" | "playing" | "paused" | "gameover" | "victory"
  lives: 3,
  score: 0,
  highScore: 0, // cargado desde localStorage al iniciar
  elapsedMs: 0, // tiempo jugado en la partida activa, usado para el aumento de velocidad
  ball: {
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    speed: 4, // px/frame, velocidad base
  },
  paddle: {
    x: 0,
    width: 100,
  },
  bricks: [
    // { row, col, hits, maxHits, alive }
  ],
};
```

Convenciones:

- Coordenadas: origen arriba-izquierda del contenedor `#game`.
- Velocidades en píxeles por frame (loop vía `requestAnimationFrame`).
- Resistencia por fila (fila 0 = arriba): filas 0-1 → `maxHits: 3` (30 pts), filas 2-3 → `maxHits: 2` (20 pts), fila 4 → `maxHits: 1` (10 pts).
- `localStorage` key: `arkanoid:highscore:v1` (string numérico).

---

## Implementation plan

1. Crear `index.html` con el esqueleto: `#game` (contenedor del área de juego), overlay `#start-screen` con botón "Jugar", enlaces a `style.css` y `script.js`. Test manual: abrir en el navegador y ver la pantalla de Start.
2. Añadir estilos base en `style.css`: dimensiones del `#game`, posicionamiento absoluto de `.paddle`, `.ball` y `.brick`, estilos de los overlays de pantalla. Test manual: con elementos de ejemplo en el HTML, se ven paleta, pelota y un ladrillo en pantalla.
3. En `script.js`, implementar la generación del grid de 40 ladrillos (5x8) con resistencia por fila y su renderizado en el DOM al pasar a `"playing"`. Test manual: al pulsar "Jugar" aparecen 40 ladrillos con 3 colores distintos según resistencia.
4. Implementar el loop principal (`requestAnimationFrame`) y el movimiento de la paleta con teclado (flechas/A-D) y mouse, limitado a los bordes del `#game`. Test manual: la paleta se mueve con teclado y sigue al mouse sin salirse del área.
5. Implementar el movimiento de la pelota y su rebote contra paredes izquierda/derecha/arriba. Test manual: la pelota rebota en los tres bordes sin salir del área.
6. Implementar la colisión pelota-paleta (rebote con ángulo según punto de impacto) y la caída de la pelota por debajo de la paleta restando una vida y reposicionando la pelota. Test manual: la pelota rebota en la paleta; si cae, se resta una vida y la pelota reaparece.
7. Implementar la colisión pelota-ladrillo: decrementar `hits`, eliminar el ladrillo al llegar a 0, sumar los puntos correspondientes a `state.score`. Test manual: golpear ladrillos de distinta resistencia resta golpes/los elimina y suma puntos visibles en pantalla.
8. Implementar el aumento gradual de velocidad de la pelota (incremento del 5% cada 10 segundos de juego activo, tope de 2x la velocidad base) y mostrar el puntaje/vidas actuales en un HUD visible durante `"playing"`. Test manual: tras ~10s la pelota se nota más rápida; el HUD refleja vidas y puntaje en tiempo real.
9. Implementar transición a `"gameover"` (0 vidas) y a `"victory"` (0 ladrillos vivos), cada una con su overlay y botón para volver a `"start"`. Test manual: perder las 3 vidas muestra Game Over; limpiar todos los ladrillos muestra Victoria.
10. Implementar pausa: tecla Escape o P alterna entre `"playing"` y `"paused"`, mostrando un overlay y deteniendo el loop de física. Test manual: pulsar Escape/P congela la pelota y paleta; pulsar de nuevo reanuda.
11. Implementar persistencia del high score en `localStorage` (`arkanoid:highscore:v1`): cargar al iniciar, comparar y guardar al llegar a Game Over o Victoria, mostrar en Start/Game Over/Victoria. Test manual: superar el high score y recargar la página muestra el nuevo valor persistido.

---

## Acceptance criteria

- [ ] El juego carga `index.html` sin errores en consola.
- [ ] La pantalla de Start muestra el botón "Jugar" y el high score actual (0 si no hay ninguno guardado).
- [ ] Pulsar "Jugar" muestra el grid de 40 ladrillos (5x8) y arranca la partida.
- [ ] La paleta se mueve con flechas izquierda/derecha, con A/D y con el mouse, sin salir del área de juego.
- [ ] La pelota rebota correctamente en paredes izquierda, derecha, arriba y en la paleta.
- [ ] Un ladrillo con `maxHits: 1` desaparece con un golpe y suma 10 puntos.
- [ ] Un ladrillo con `maxHits: 2` requiere 2 golpes para desaparecer y suma 20 puntos.
- [ ] Un ladrillo con `maxHits: 3` requiere 3 golpes para desaparecer y suma 30 puntos.
- [ ] Cuando la pelota cae por debajo de la paleta, se resta una vida y la pelota reaparece en la paleta.
- [ ] Al llegar a 0 vidas se muestra la pantalla de Game Over con el puntaje final.
- [ ] Al eliminar los 40 ladrillos se muestra la pantalla de Victoria con el puntaje final.
- [ ] Pulsar Escape o P durante `"playing"` pausa el juego (pelota y paleta se detienen) y lo muestra visualmente; pulsar de nuevo reanuda.
- [ ] La velocidad de la pelota aumenta de forma perceptible durante partidas largas (≥10s) respecto a la velocidad inicial.
- [ ] Si el puntaje final supera el high score guardado, se persiste en `localStorage` bajo la key `arkanoid:highscore:v1`.
- [ ] Recargar la página después de superar el high score muestra el nuevo valor en la pantalla de Start.
- [ ] Desde Game Over o Victoria hay un botón para volver a Start y jugar de nuevo, reseteando vidas, puntaje y ladrillos.

---

## Decisions

- **Sí:** renderizado DOM/CSS en vez de `<canvas>`. El usuario lo pidió explícitamente; para un MVP de 40 elementos estáticos + 1 paleta + 1 pelota el costo de reflow es asumible.
- **Sí:** controles de teclado y mouse simultáneos. El usuario pidió ambos para mayor accesibilidad.
- **Sí:** un solo nivel fijo (5x8, resistencia por fila). Mantiene el MVP acotado; niveles adicionales quedan fuera de alcance.
- **Sí:** sistema de 3 vidas en vez de una sola. Da una curva de juego más completa sin añadir complejidad relevante.
- **Sí:** puntaje según resistencia (10/20/30 pts). Refuerza que los ladrillos más resistentes valen más, sin necesidad de un sistema de combos.
- **Sí:** `localStorage` con key versionada `arkanoid:highscore:v1`. Permite migrar el esquema en el futuro sin romper partidas guardadas previas.
- **Sí:** solo se guarda el mejor puntaje, no un historial. Un historial completo de high scores queda fuera de alcance de este MVP.
- **Sí:** aumento de velocidad del 5% cada 10s con tope de 2x. Es una decisión de diseño concreta no especificada por el usuario más allá de "gradual"; se documenta aquí como parámetro ajustable, no como TODO.
- **No:** power-ups. El usuario los descartó explícitamente para no ampliar el alcance del MVP.
- **No:** niveles múltiples o generados aleatoriamente. Descartado para mantener el MVP acotado a un solo nivel fijo.

---

## Risks

| Riesgo                                                        | Mitigación                                                                                       |
| -------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| Rendimiento del DOM al mover paleta/pelota cada frame           | Usar `transform: translate()` en vez de animar `top`/`left` para evitar reflow costoso.            |
| `localStorage` deshabilitado (modo privado / restricciones)     | Envolver acceso en try/catch; si falla, el high score vive solo en memoria durante la sesión.       |
| Colisión pelota-paleta con ángulos extremos (pelota casi rasante) | Clampear el ángulo de rebote resultante para evitar que la pelota quede casi horizontal indefinidamente. |

---

## What is **not** in this spec

- Power-ups al romper ladrillos.
- Múltiples niveles, progresión de niveles o niveles aleatorios.
- Multijugador.
- Versión móvil / controles táctiles.
- Historial de múltiples high scores.
- Sonido / música.

Cada uno de estos, si se implementa, va en su propio spec.

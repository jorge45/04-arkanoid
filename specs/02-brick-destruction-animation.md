# SPEC 02 — Animación de destrucción de ladrillos

> **Status:** Implementado
> **Depends on:** SPEC 01
> **Date:** 2026-08-20
> **Objective:** Añadir feedback visual animado (fade+escala al destruirse, flash en golpes parciales, y screen-shake) al sistema de ladrillos existente, sin cambiar las reglas de física ni de puntaje ya definidas en SPEC 01.

---

## Scope

**In:**

- Animación CSS de fade + escala (opacity 1→0, scale 1→0.4) cuando un ladrillo llega a 0 hits, con duración ~200ms.
- Flash breve (pulso de color, ej. blanco) sobre el ladrillo en cada golpe que **no** lo destruye (hits > 0 tras el impacto), además del cambio de color por resistencia ya existente.
- Screen-shake sobre `#game` (translate oscilante de 2-4px) cada vez que un ladrillo se destruye. Si llega un nuevo trigger mientras un shake está en curso, se reinicia la animación en vez de acumularse o ignorarse.
- El ladrillo permanece colisionable (la pelota sigue rebotando contra él) durante toda la animación de destrucción; recién se remueve del array `state.bricks` y dispara el otorgamiento de puntaje y el chequeo de victoria al terminar la animación.
- El elemento DOM del ladrillo se remueve al finalizar la animación de destrucción (no antes).

**Out of scope (para futuras specs):**

- Sonido de destrucción.
- Partículas/fragmentos físicos que salen despedidos.
- Animaciones distintas según el tipo de ladrillo (todas usan la misma animación de destrucción).
- Cualquier cambio a las reglas de colisión, puntaje o victoria definidas en SPEC 01 más allá de retrasar el momento exacto en que se acreditan.

---

## Data model

Extiende el objeto de ladrillo definido en SPEC 01 (`{ row, col, hits, maxHits, alive }`) con un campo nuevo:

```js
// state.bricks[i]
{
  row,
  col,
  hits,
  maxHits,
  alive,        // true hasta que termina la animación de destrucción
  destroying,   // bool, true desde que hits llega a 0 hasta que termina la animación
}
```

Convenciones nuevas:

- `destroying` se pone en `true` en el mismo golpe en que `hits` llega a 0. `alive` se mantiene `true` durante toda la animación (el ladrillo sigue siendo colisionable) y pasa a `false` recién cuando la animación termina — momento en el que también se remueve del DOM, se acredita `state.score` y se re-evalúa la condición de victoria.
- Constantes de timing en `script.js`: `BRICK_DESTROY_ANIM_MS = 200`, `BRICK_HIT_FLASH_MS = 100`, `SCREEN_SHAKE_MS = 200`.
- Clases CSS nuevas sobre `.brick`: `.brick--destroying` (dispara fade+escala vía `@keyframes brick-destroy`) y `.brick--hit-flash` (dispara `@keyframes brick-hit-flash`, se remueve automáticamente al terminar).
- Clase CSS nueva sobre `#game`: `.game--shake` (dispara `@keyframes game-shake`), se remueve y se vuelve a agregar (reflow forzado) para reiniciar la animación si se solapan triggers.

---

## Implementation plan

1. Añadir en `style.css` los `@keyframes brick-destroy` (opacity 1→0, transform scale 1→0.4) y la clase `.brick--destroying` con `animation: brick-destroy 200ms ease-out forwards`. Test manual: aplicar la clase manualmente a un ladrillo de ejemplo en el HTML y ver que se desvanece y encoge.
2. Añadir `@keyframes brick-hit-flash` (fondo pulsa a blanco y vuelve) y la clase `.brick--hit-flash` con `animation: brick-hit-flash 100ms ease-out`. Test manual: aplicar la clase manualmente y ver el destello.
3. Añadir `@keyframes game-shake` (translate oscilante en X/Y, 2-4px, un par de ciclos) y la clase `.game--shake` sobre `#game` con `animation: game-shake 200ms ease-in-out`. Test manual: aplicar la clase manualmente al contenedor y ver la sacudida.
4. En `script.js`, en el punto donde hoy se decrementa `brick.hits` (colisión pelota-ladrillo, actualmente ~línea 341), separar los dos casos: si `hits > 0` tras decrementar, agregar `.brick--hit-flash` al elemento del ladrillo (removiéndola tras `BRICK_HIT_FLASH_MS` con `setTimeout` o al evento `animationend`); si `hits <= 0`, marcar `brick.destroying = true` y agregar `.brick--destroying` al elemento (sin remover el ladrillo del array ni del DOM todavía). Test manual: golpear un ladrillo de `maxHits: 2` una vez muestra el flash y sigue vivo; el golpe final dispara el fade+escala.
5. Implementar `triggerScreenShake()`: remueve `.game--shake` de `#game` si está presente, fuerza reflow (`el.offsetWidth`), y la vuelve a agregar. Invocarla cada vez que un ladrillo pasa a `destroying = true`. Test manual: destruir dos ladrillos con menos de 200ms de diferencia produce una sola sacudida continua, sin cortes.
6. Implementar la finalización de la destrucción: al vencer `BRICK_DESTROY_ANIM_MS` desde que `destroying` pasó a `true` (via `setTimeout` por ladrillo), poner `brick.alive = false`, remover el elemento del DOM, sumar `POINTS_BY_MAX_HITS[brick.maxHits]` a `state.score`, actualizar el HUD y re-evaluar `state.bricks.every((b) => !b.alive)` para disparar `"victory"` si corresponde. Test manual: al destruir el último ladrillo, la animación de fade se completa visualmente antes de que aparezca la pantalla de Victoria y de que el score final la incluya.
7. Ajustar la colisión pelota-ladrillo (función que recorre `state.bricks`, actualmente filtrando `if (!brick.alive) continue`) para que un ladrillo con `destroying: true` siga participando en la detección de colisión igual que uno vivo normal (no se salta), manteniendo el comportamiento físico sin cambios hasta que `alive` pase a `false`. Test manual: la pelota sigue rebotando de forma normal contra un ladrillo que está en medio de su animación de destrucción.

---

## Acceptance criteria

- [ ] Golpear un ladrillo que no llega a 0 hits muestra un flash breve (~100ms) sin afectar su `alive`/`hits` más allá del decremento normal ya definido en SPEC 01.
- [ ] Golpear un ladrillo hasta 0 hits dispara una animación de fade+escala de ~200ms antes de que el elemento desaparezca del DOM.
- [ ] Durante la animación de destrucción, la pelota sigue rebotando contra el ladrillo como si estuviera vivo (no lo atraviesa).
- [ ] El puntaje (`state.score`) y el HUD se actualizan recién cuando termina la animación de destrucción del ladrillo, no en el momento del golpe.
- [ ] La condición de victoria (0 ladrillos vivos) se evalúa después de que termina la animación del último ladrillo, no antes.
- [ ] Cada destrucción de ladrillo dispara un screen-shake visible en `#game`.
- [ ] Destruir dos o más ladrillos con menos de 200ms de diferencia produce un shake reiniciado y continuo, sin que se acumulen ni se corten abruptamente las animaciones superpuestas.
- [ ] El comportamiento de colisión, puntaje por resistencia y transición a Game Over/Victoria definidos en SPEC 01 no cambian salvo por el retraso introducido por la animación de destrucción.

---

## Decisions

- **Sí:** fade + escala vía CSS puro (sin partículas). El usuario lo eligió por ser rápido de implementar, sin dependencias y con buen impacto visual con poco código.
- **Sí:** la animación no bloquea el loop de física; corre en paralelo vía CSS mientras la pelota sigue jugando con normalidad.
- **Sí:** feedback visual también en golpes parciales (flash breve), no solo en la destrucción final.
- **Sí:** el ladrillo permanece colisionable durante toda la animación de destrucción, y el score/HUD/victoria se actualizan recién al terminar. Es una decisión explícita del usuario: prioriza que el ladrillo no "desaparezca" de golpe de la física mientras aún se ve en pantalla, aceptando el trade-off de que el puntaje se sienta con un pequeño delay (~200ms) respecto al golpe.
- **Sí:** screen-shake sobre `#game` completo (no acotado a la zona del ladrillo). Es más simple de implementar con una sola animación CSS reutilizable y da sensación de impacto general.
- **Sí:** los triggers de shake solapados reinician la animación en vez de ignorarse o acumularse, para que el efecto se sienta continuo durante rachas de destrucción rápida.
- **No:** sonido y partículas físicas. Quedan fuera de esta spec para mantenerla acotada a la animación CSS del ladrillo y el shake de pantalla.

---

## Risks

| Riesgo                                                                 | Mitigación                                                                                                   |
| ----------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| Retraso entre el golpe final y la acreditación del puntaje puede sentirse como un bug si es muy notorio | Mantener `BRICK_DESTROY_ANIM_MS` corto (200ms) para que el delay sea casi imperceptible en el HUD.           |
| Ladrillo `destroying` sigue siendo colisionable y podría generar múltiples rebotes extraños si la pelota lo roza varias veces durante la animación | Es el comportamiento AABB estándar ya usado en SPEC 01; no requiere lógica adicional, se acepta como parte del diseño elegido. |
| `setTimeout` por ladrillo destruido puede desincronizarse si el usuario pausa el juego a mitad de la animación | Fuera de alcance de esta spec resolver pausa+animación con precisión de frame; aceptable que la animación continúe en tiempo real aunque el juego esté en pausa visualmente. |

---

## What is **not** in this spec

- Sonido al destruir ladrillos.
- Partículas o fragmentos físicos despedidos.
- Animaciones distintas por tipo de ladrillo.
- Sincronización de la animación de destrucción con el estado de pausa del juego.

Cada uno de estos, si se implementa, va en su propio spec.

# SPEC 03 — Efectos de sonido de colisión

> **Status:** Implementado 
> **Depends on:** SPEC 01, SPEC 02
> **Date:** 2026-08-20
> **Objective:** Añadir sonido de rebote de la pelota contra paredes/paleta y sonido de rotura al destruirse un ladrillo, sin modificar las reglas de física, puntaje o animación ya definidas.

---

## Scope

**In:**

- Sonido `sounds/ball-bounce.mp3` al rebotar la pelota contra: paredes izquierda, derecha, arriba, y la paleta.
- Sonido `sounds/break-sound.mp3` al terminar la animación de destrucción de un ladrillo (mismo instante en que se acredita el puntaje y se remueve del DOM, ver SPEC 02).
- Volumen moderado fijo (0.5) para ambos efectos, sin control de usuario.
- Si el rebote se produce contra un ladrillo pero **no** lo destruye (hits > 0 tras el golpe), no suena nada (ni ball-bounce ni break-sound).
- Si la reproducción de audio falla (archivo faltante, política de autoplay del navegador, etc.), el juego continúa funcionando con normalidad, sin mostrar nada al usuario.
- Carpeta `sounds/` en la raíz del proyecto con los dos archivos `ball-bounce.mp3` y `break-sound.mp3`.

**Out of scope (para futuras specs):**

- Sonido en golpes a ladrillo que no lo destruyen.
- Música de fondo.
- Control de volumen/mute en el HUD.
- Sonidos para transiciones de pantalla (Start, Game Over, Victoria, Pausa) o para pérdida de vida.
- Pool de instancias de audio para permitir solapamiento sin cortes (se usa reinicio de una sola instancia por efecto).

---

## Data model

No introduce nuevas estructuras en `state`. Se añaden dos constantes en `script.js`:

```js
const SFX_VOLUME = 0.5;
const ballBounceSound = new Audio("sounds/ball-bounce.mp3");
const breakSound = new Audio("sounds/break-sound.mp3");
ballBounceSound.volume = SFX_VOLUME;
breakSound.volume = SFX_VOLUME;
```

Convenciones nuevas:

- Función helper `playSound(audio)`: reinicia `audio.currentTime = 0` y llama a `audio.play()`, envuelto en try/catch (o `.catch(() => {})` sobre la Promise que retorna `play()`) para que un fallo de reproducción no interrumpa el juego.
- Un solo objeto `Audio` reutilizado por efecto (no se crean instancias nuevas por reproducción); si se dispara de nuevo antes de terminar, se reinicia desde el inicio.

---

## Implementation plan

1. Crear la carpeta `sounds/` en la raíz del proyecto. Test manual: la carpeta existe (los archivos `.mp3` los coloca el usuario, no se generan en esta spec).
2. En `script.js`, añadir `SFX_VOLUME`, los objetos `ballBounceSound`/`breakSound` y la función `playSound(audio)` cerca de las demás constantes de configuración. Test manual: no hay errores en consola al cargar la página aunque los `.mp3` aún no existan (el `Audio` se crea sin reproducir).
3. Invocar `playSound(ballBounceSound)` en `handlePaddleCollision()` justo cuando se confirma el rebote (antes del `return true`, línea ~245 actual). Test manual: cada rebote contra la paleta reproduce el sonido.
4. Invocar `playSound(ballBounceSound)` en `updateBall()` en los tres puntos de rebote contra pared (`ball.x <= 0`, `ball.x >= maxX`, `ball.y <= 0`, líneas ~387-398 actuales). Test manual: cada rebote contra los bordes izquierdo, derecho o superior reproduce el sonido.
5. En `handleBrickCollisions()`, dentro del `setTimeout` que finaliza la destrucción del ladrillo (línea ~364-373 actual, junto con `brick.alive = false` y la acreditación de puntaje), invocar `playSound(breakSound)`. Test manual: al destruirse un ladrillo, el sonido de rotura suena en el mismo momento en que desaparece del DOM y se actualiza el HUD; golpear un ladrillo sin destruirlo (hits > 0) no reproduce ningún sonido.
6. Verificar que rebotes rápidos y consecutivos (ej. pelota rebotando entre paleta y pared en sucesión rápida) reinician el sonido sin quedar silenciados ni acumulados. Test manual: jugar una racha rápida de rebotes y confirmar que el sonido se escucha en cada uno, aunque se corte el anterior.

---

## Acceptance criteria

- [ ] La pelota reproduce `sounds/ball-bounce.mp3` al rebotar contra la pared izquierda, derecha, superior y contra la paleta.
- [ ] Golpear un ladrillo sin destruirlo (hits > 0 tras el golpe) no reproduce ningún sonido.
- [ ] Al terminar la animación de destrucción de un ladrillo (mismo instante en que se remueve del DOM y se acredita el puntaje, según SPEC 02) suena `sounds/break-sound.mp3`.
- [ ] Ambos efectos suenan a volumen moderado (0.5), sin control de usuario visible.
- [ ] Rebotes consecutivos y rápidos reinician el sonido de rebote sin generar errores en consola.
- [ ] Si los archivos `.mp3` no existen o el navegador bloquea la reproducción, el juego sigue funcionando con normalidad (sin errores no capturados ni bloqueo del loop).
- [ ] El comportamiento de física, puntaje, animación de destrucción y screen-shake definidos en SPEC 01/SPEC 02 no cambian.

---

## Decisions

- **Sí:** sonido de rebote (`ball-bounce.mp3`) cubre paredes y paleta por igual, tratados como un solo tipo de evento "rebote". Simplifica la implementación sin perder claridad para el jugador.
- **No:** sonido en golpes a ladrillo que no lo destruyen. El usuario lo descartó explícitamente para no saturar de audio los golpes parciales.
- **Sí:** `break-sound.mp3` suena al final de la animación de destrucción (no al momento del golpe), coincidiendo con el instante exacto en que el ladrillo desaparece del DOM y se acredita el puntaje. Mantiene consistencia con la decisión de SPEC 02 de retrasar la acreditación hasta el final de la animación.
- **Sí:** una sola instancia `Audio` por efecto, reiniciada con `currentTime = 0` en cada disparo, en vez de un pool de instancias. Es más simple, sin dependencias, y el corte de un sonido por otro es aceptable para este alcance.
- **Sí:** volumen fijo (0.5) sin control de usuario. Mantiene la spec acotada; un control de mute/volumen queda fuera de alcance.
- **Sí:** fallos de audio (archivo faltante, autoplay bloqueado) se silencian sin interrumpir el juego, siguiendo el mismo patrón ya usado para `localStorage` en SPEC 01.

---

## Risks

| Riesgo | Mitigación |
| --- | --- |
| Política de autoplay del navegador bloquea `audio.play()` si no hubo interacción previa del usuario | El primer sonido siempre se dispara después de que el usuario pulsa "Jugar" (interacción de click), lo cual habilita el audio en la mayoría de navegadores modernos. |
| Rebotes muy rápidos (pelota rasante contra varias superficies en el mismo frame) podrían disparar `playSound` más de una vez por frame | Aceptable: el `break-sound`/`ball-bounce` se reinicia con `currentTime = 0`, por lo que como mucho se escucha un solo sonido continuo, sin acumulación de instancias. |
| Archivos `.mp3` no provistos aún por el usuario | El código no falla si el archivo no existe (try/catch sobre `play()`); el juego es jugable en silencio hasta que se agreguen los archivos a `sounds/`. |

---

## What is **not** in this spec

- Sonido en golpes a ladrillo que no lo destruyen.
- Música de fondo.
- Control de volumen/mute en el HUD.
- Sonidos para transiciones de pantalla, pausa o pérdida de vida.
- Pool de instancias de audio para solapamiento sin cortes.

Cada uno de estos, si se implementa, va en su propio spec.

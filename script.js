// Estado global del juego
const state = {
  screen: "start", // "start" | "playing" | "paused" | "gameover" | "victory"
  lives: 3,
  score: 0,
  highScore: 0,
  elapsedMs: 0,
  ball: {
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    speed: 4,
  },
  paddle: {
    x: 0,
    width: 100,
  },
  bricks: [],
};

const ROWS = 5;
const COLS = 8;
const BRICK_WIDTH = 88;
const BRICK_HEIGHT = 24;
const BRICK_GAP = 8;
const GRID_PADDING = 16;
const GRID_TOP = 48;

const POINTS_BY_MAX_HITS = { 1: 10, 2: 20, 3: 30 };

const BRICK_DESTROY_ANIM_MS = 200;
const BRICK_HIT_FLASH_MS = 100;
const SCREEN_SHAKE_MS = 200;

const BASE_BALL_SPEED = 4;
const SPEED_INCREASE_INTERVAL_MS = 10000;
const SPEED_INCREASE_RATE = 0.05;
const MAX_SPEED_MULTIPLIER = 2;

const HIGH_SCORE_KEY = "arkanoid:highscore:v1";

const SFX_VOLUME = 0.5;
const ballBounceSound = new Audio("sounds/ball-bounce.mp3");
const breakSound = new Audio("sounds/break-sound.mp3");
ballBounceSound.volume = SFX_VOLUME;
breakSound.volume = SFX_VOLUME;

function playSound(audio) {
  audio.currentTime = 0;
  audio.play().catch(() => {});
}

function maxHitsForRow(row) {
  if (row <= 1) return 3;
  if (row <= 3) return 2;
  return 1;
}

const PADDLE_SPEED = 7; // px por frame

const gameEl = document.getElementById("game");
const startScreen = document.getElementById("start-screen");
const gameoverScreen = document.getElementById("gameover-screen");
const victoryScreen = document.getElementById("victory-screen");
const pauseScreen = document.getElementById("pause-screen");
const btnPlay = document.getElementById("btn-play");
const btnRestartGameover = document.getElementById("btn-restart-gameover");
const btnRestartVictory = document.getElementById("btn-restart-victory");
const hudLivesEl = document.getElementById("hud-lives");
const hudScoreEl = document.getElementById("hud-score");
const startHighscoreEl = document.getElementById("start-highscore");
const gameoverScoreEl = document.getElementById("gameover-score");
const gameoverHighscoreEl = document.getElementById("gameover-highscore");
const victoryScoreEl = document.getElementById("victory-score");
const victoryHighscoreEl = document.getElementById("victory-highscore");

const BALL_SIZE = 12;

const paddleEl = document.createElement("div");
paddleEl.className = "paddle";
gameEl.appendChild(paddleEl);

const ballEl = document.createElement("div");
ballEl.className = "ball";
gameEl.appendChild(ballEl);

const keysPressed = {};

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function generateBricks() {
  state.bricks = [];
  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      const maxHits = maxHitsForRow(row);
      state.bricks.push({
        row,
        col,
        hits: maxHits,
        maxHits,
        alive: true,
        destroying: false,
        el: null,
      });
    }
  }
}

function renderBricks() {
  document.querySelectorAll(".brick").forEach((el) => el.remove());

  state.bricks.forEach((brick) => {
    if (!brick.alive) return;

    const el = document.createElement("div");
    el.className = "brick";
    el.dataset.maxHits = String(brick.maxHits);
    el.dataset.row = String(brick.row);
    el.dataset.col = String(brick.col);

    const x = GRID_PADDING + brick.col * (BRICK_WIDTH + BRICK_GAP);
    const y = GRID_TOP + brick.row * (BRICK_HEIGHT + BRICK_GAP);
    el.style.transform = `translate(${x}px, ${y}px)`;

    brick.el = el;
    gameEl.appendChild(el);
  });
}

function hideAllScreens() {
  [startScreen, gameoverScreen, victoryScreen, pauseScreen].forEach((el) =>
    el.classList.add("hidden")
  );
}

function resetPaddle() {
  state.paddle.x = (gameEl.clientWidth - state.paddle.width) / 2;
  renderPaddle();
}

function resetBall() {
  state.ball.x = state.paddle.x + state.paddle.width / 2 - BALL_SIZE / 2;
  state.ball.y = gameEl.clientHeight - 40 - BALL_SIZE;
  state.ball.vx = state.ball.speed * Math.SQRT1_2;
  state.ball.vy = -state.ball.speed * Math.SQRT1_2;
  renderBall();
}

function startGame() {
  state.screen = "playing";
  state.lives = 3;
  state.score = 0;
  state.elapsedMs = 0;
  state.ball.speed = BASE_BALL_SPEED;
  lastFrameTime = null;

  hideAllScreens();
  generateBricks();
  renderBricks();
  resetPaddle();
  resetBall();
  renderHud();
}

btnPlay.addEventListener("click", startGame);
btnRestartGameover.addEventListener("click", goToStart);
btnRestartVictory.addEventListener("click", goToStart);

function togglePause() {
  if (state.screen === "playing") {
    state.screen = "paused";
    pauseScreen.classList.remove("hidden");
    lastFrameTime = null;
  } else if (state.screen === "paused") {
    state.screen = "playing";
    pauseScreen.classList.add("hidden");
    lastFrameTime = null;
  }
}

window.addEventListener("keydown", (e) => {
  if (e.key === "Escape" || e.key === "p" || e.key === "P") {
    togglePause();
    return;
  }
  keysPressed[e.key] = true;
});

window.addEventListener("keyup", (e) => {
  keysPressed[e.key] = false;
});

gameEl.addEventListener("mousemove", (e) => {
  if (state.screen !== "playing") return;
  const rect = gameEl.getBoundingClientRect();
  const mouseX = e.clientX - rect.left;
  state.paddle.x = clamp(
    mouseX - state.paddle.width / 2,
    0,
    gameEl.clientWidth - state.paddle.width
  );
});

function updatePaddleFromKeyboard() {
  let dx = 0;
  if (keysPressed["ArrowLeft"] || keysPressed["a"] || keysPressed["A"]) {
    dx -= PADDLE_SPEED;
  }
  if (keysPressed["ArrowRight"] || keysPressed["d"] || keysPressed["D"]) {
    dx += PADDLE_SPEED;
  }
  if (dx !== 0) {
    state.paddle.x = clamp(
      state.paddle.x + dx,
      0,
      gameEl.clientWidth - state.paddle.width
    );
  }
}

function renderPaddle() {
  paddleEl.style.transform = `translateX(${state.paddle.x}px)`;
}

const MAX_BOUNCE_ANGLE = (60 * Math.PI) / 180;

function paddleTop() {
  return gameEl.clientHeight - 20 - 15; // bottom:20px, height:15px (ver .paddle en style.css)
}

function handlePaddleCollision() {
  const ball = state.ball;
  const top = paddleTop();

  if (ball.vy <= 0) return false;
  if (ball.y + BALL_SIZE < top) return false;
  if (ball.x + BALL_SIZE < state.paddle.x) return false;
  if (ball.x > state.paddle.x + state.paddle.width) return false;

  const paddleCenter = state.paddle.x + state.paddle.width / 2;
  const ballCenter = ball.x + BALL_SIZE / 2;
  const relativeImpact = clamp(
    (ballCenter - paddleCenter) / (state.paddle.width / 2),
    -1,
    1
  );
  const angle = relativeImpact * MAX_BOUNCE_ANGLE;

  ball.vx = ball.speed * Math.sin(angle);
  ball.vy = -ball.speed * Math.cos(angle);
  ball.y = top - BALL_SIZE;

  playSound(ballBounceSound);

  return true;
}

function loadHighScore() {
  try {
    const raw = localStorage.getItem(HIGH_SCORE_KEY);
    state.highScore = raw ? Number(raw) : 0;
  } catch (e) {
    state.highScore = 0;
  }
}

function saveHighScoreIfNeeded() {
  if (state.score <= state.highScore) return;

  state.highScore = state.score;
  try {
    localStorage.setItem(HIGH_SCORE_KEY, String(state.highScore));
  } catch (e) {
    // localStorage no disponible (ej. modo privado); el high score
    // vive solo en memoria durante la sesión.
  }
}

function goToStart() {
  state.screen = "start";
  hideAllScreens();
  startHighscoreEl.textContent = `High score: ${state.highScore}`;
  startScreen.classList.remove("hidden");
}

function showGameOver() {
  state.screen = "gameover";
  saveHighScoreIfNeeded();
  gameoverScoreEl.textContent = `Puntaje: ${state.score}`;
  gameoverHighscoreEl.textContent = `High score: ${state.highScore}`;
  hideAllScreens();
  gameoverScreen.classList.remove("hidden");
}

function showVictory() {
  state.screen = "victory";
  saveHighScoreIfNeeded();
  victoryScoreEl.textContent = `Puntaje: ${state.score}`;
  victoryHighscoreEl.textContent = `High score: ${state.highScore}`;
  hideAllScreens();
  victoryScreen.classList.remove("hidden");
}

function loseLife() {
  state.lives -= 1;

  if (state.lives <= 0) {
    showGameOver();
    return;
  }

  resetBall();
}

function triggerScreenShake() {
  gameEl.classList.remove("game--shake");
  void gameEl.offsetWidth; // forzar reflow para reiniciar la animación
  gameEl.classList.add("game--shake");
}

function getBrickRect(brick) {
  return {
    x: GRID_PADDING + brick.col * (BRICK_WIDTH + BRICK_GAP),
    y: GRID_TOP + brick.row * (BRICK_HEIGHT + BRICK_GAP),
    width: BRICK_WIDTH,
    height: BRICK_HEIGHT,
  };
}

function ballIntersectsRect(ball, rect) {
  return (
    ball.x < rect.x + rect.width &&
    ball.x + BALL_SIZE > rect.x &&
    ball.y < rect.y + rect.height &&
    ball.y + BALL_SIZE > rect.y
  );
}

function handleBrickCollisions() {
  const ball = state.ball;

  for (const brick of state.bricks) {
    if (!brick.alive) continue;

    const rect = getBrickRect(brick);
    if (!ballIntersectsRect(ball, rect)) continue;

    const ballCenterX = ball.x + BALL_SIZE / 2;
    const ballCenterY = ball.y + BALL_SIZE / 2;
    const rectCenterX = rect.x + rect.width / 2;
    const rectCenterY = rect.y + rect.height / 2;

    const overlapX =
      rect.width / 2 + BALL_SIZE / 2 - Math.abs(ballCenterX - rectCenterX);
    const overlapY =
      rect.height / 2 + BALL_SIZE / 2 - Math.abs(ballCenterY - rectCenterY);

    if (overlapX < overlapY) {
      ball.vx = -ball.vx;
    } else {
      ball.vy = -ball.vy;
    }

    brick.hits -= 1;
    if (brick.hits > 0) {
      brick.el.classList.add("brick--hit-flash");
      setTimeout(() => {
        brick.el.classList.remove("brick--hit-flash");
      }, BRICK_HIT_FLASH_MS);
    } else {
      brick.destroying = true;
      brick.el.classList.add("brick--destroying");
      triggerScreenShake();
      setTimeout(() => {
        brick.alive = false;
        brick.el.remove();
        state.score += POINTS_BY_MAX_HITS[brick.maxHits];
        renderHud();
        playSound(breakSound);

        if (state.bricks.every((b) => !b.alive)) {
          showVictory();
        }
      }, BRICK_DESTROY_ANIM_MS);
    }

    break; // una sola colisión por frame es suficiente para este MVP
  }
}

function updateBall() {
  const ball = state.ball;
  ball.x += ball.vx;
  ball.y += ball.vy;

  const maxX = gameEl.clientWidth - BALL_SIZE;

  if (ball.x <= 0) {
    ball.x = 0;
    ball.vx = -ball.vx;
    playSound(ballBounceSound);
  } else if (ball.x >= maxX) {
    ball.x = maxX;
    ball.vx = -ball.vx;
    playSound(ballBounceSound);
  }

  if (ball.y <= 0) {
    ball.y = 0;
    ball.vy = -ball.vy;
    playSound(ballBounceSound);
  }

  handlePaddleCollision();
  handleBrickCollisions();

  if (ball.y > gameEl.clientHeight) {
    loseLife();
  }
}

function renderBall() {
  ballEl.style.transform = `translate(${state.ball.x}px, ${state.ball.y}px)`;
}

function renderHud() {
  hudLivesEl.textContent = `Vidas: ${state.lives}`;
  hudScoreEl.textContent = `Puntaje: ${state.score}`;
}

function updateBallSpeed(deltaMs) {
  state.elapsedMs += deltaMs;

  const steps = Math.floor(state.elapsedMs / SPEED_INCREASE_INTERVAL_MS);
  const multiplier = Math.min(
    MAX_SPEED_MULTIPLIER,
    1 + steps * SPEED_INCREASE_RATE
  );
  const targetSpeed = BASE_BALL_SPEED * multiplier;

  if (targetSpeed === state.ball.speed) return;

  const ball = state.ball;
  const magnitude = Math.hypot(ball.vx, ball.vy);
  if (magnitude > 0) {
    const scale = targetSpeed / magnitude;
    ball.vx *= scale;
    ball.vy *= scale;
  }
  ball.speed = targetSpeed;
}

let lastFrameTime = null;

function gameLoop(timestamp) {
  if (lastFrameTime === null) lastFrameTime = timestamp;
  const deltaMs = timestamp - lastFrameTime;
  lastFrameTime = timestamp;

  if (state.screen === "playing") {
    updatePaddleFromKeyboard();
    renderPaddle();
    updateBallSpeed(deltaMs);
    updateBall();
    renderBall();
    renderHud();
  }
  requestAnimationFrame(gameLoop);
}

loadHighScore();
startHighscoreEl.textContent = `High score: ${state.highScore}`;

requestAnimationFrame(gameLoop);

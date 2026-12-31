(() => {
  const CANVAS_SIZE = 400;
  const GRID_SIZE = 20;
  const TILE_COUNT = CANVAS_SIZE / GRID_SIZE;
  const TICK_MS = 120;
  const POINTS_PER_FOOD = 10;
  const HIGH_SCORE_KEY = "retro_snake_high_score";

  const DIRECTIONS = {
    ArrowUp: { x: 0, y: -1 },
    ArrowDown: { x: 0, y: 1 },
    ArrowLeft: { x: -1, y: 0 },
    ArrowRight: { x: 1, y: 0 },
  };

  const canvas = document.getElementById("game-canvas");
  const ctx = canvas.getContext("2d");
  const scoreEl = document.getElementById("score");
  const highScoreEl = document.getElementById("high-score");
  const finalScoreEl = document.getElementById("final-score");
  const startHintEl = document.getElementById("start-hint");
  const gameOverOverlayEl = document.getElementById("game-over-overlay");
  const gameOverTitleEl = document.getElementById("game-over-title");
  const restartBtn = document.getElementById("restart-btn");

  let snake = [];
  let direction = { x: 1, y: 0 };
  let directionQueue = [];
  let food = null;
  let score = 0;
  let highScore = loadHighScore();
  let isGameOver = false;
  let hasStarted = false;
  let gameLoopId = null;

  function loadHighScore() {
    try {
      const saved = Number.parseInt(localStorage.getItem(HIGH_SCORE_KEY), 10);
      return Number.isFinite(saved) && saved > 0 ? saved : 0;
    } catch {
      return 0;
    }
  }

  function saveHighScore(value) {
    try {
      localStorage.setItem(HIGH_SCORE_KEY, String(value));
    } catch {
      // Ignore storage errors in restricted environments. Test one
    }
  }

  function isOpposite(dirA, dirB) {
    return dirA.x === -dirB.x && dirA.y === -dirB.y;
  }

  function isSameDirection(dirA, dirB) {
    return dirA.x === dirB.x && dirA.y === dirB.y;
  }

  function updateScoreUI() {
    scoreEl.textContent = String(score);
    if (score > highScore) {
      highScore = score;
      saveHighScore(highScore);
    }
    highScoreEl.textContent = String(highScore);
  }

  function spawnFood() {
    const occupied = new Set(snake.map((segment) => `${segment.x},${segment.y}`));
    const emptyCells = [];

    for (let y = 0; y < TILE_COUNT; y += 1) {
      for (let x = 0; x < TILE_COUNT; x += 1) {
        if (!occupied.has(`${x},${y}`)) {
          emptyCells.push({ x, y });
        }
      }
    }

    if (emptyCells.length === 0) {
      return null;
    }

    const randomIndex = Math.floor(Math.random() * emptyCells.length);
    return emptyCells[randomIndex];
  }

  function stopLoop() {
    if (gameLoopId !== null) {
      clearInterval(gameLoopId);
      gameLoopId = null;
    }
  }

  function startLoop() {
    stopLoop();
    gameLoopId = setInterval(gameTick, TICK_MS);
  }

  function triggerGameOver(didWin = false) {
    isGameOver = true;
    stopLoop();
    startHintEl.classList.add("hidden");
    gameOverTitleEl.textContent = didWin ? "You Win!" : "Game Over";
    finalScoreEl.textContent = String(score);
    gameOverOverlayEl.classList.remove("hidden");
    restartBtn.focus();
  }

  function resetGame() {
    stopLoop();
    snake = [
      { x: 10, y: 10 },
      { x: 9, y: 10 },
      { x: 8, y: 10 },
    ];
    direction = { x: 1, y: 0 };
    directionQueue = [];
    score = 0;
    isGameOver = false;
    hasStarted = false;
    food = spawnFood();

    updateScoreUI();
    gameOverOverlayEl.classList.add("hidden");
    startHintEl.classList.remove("hidden");
    draw();
  }

  function gameTick() {
    if (isGameOver) {
      return;
    }

    if (directionQueue.length > 0) {
      direction = directionQueue.shift();
    }

    const head = snake[0];
    const nextHead = {
      x: head.x + direction.x,
      y: head.y + direction.y,
    };

    // Wall collision check
    if (
      nextHead.x < 0 ||
      nextHead.x >= TILE_COUNT ||
      nextHead.y < 0 ||
      nextHead.y >= TILE_COUNT
    ) {
      triggerGameOver(false);
      return;
    }

    const willEat = food !== null && nextHead.x === food.x && nextHead.y === food.y;

    // Self-collision check (tail vacates its cell unless the snake grows this tick)
    const bodyToCheck = willEat ? snake : snake.slice(0, snake.length - 1);
    const hitSelf = bodyToCheck.some(
      (segment) => segment.x === nextHead.x && segment.y === nextHead.y
    );

    if (hitSelf) {
      triggerGameOver(false);
      return;
    }

    snake.unshift(nextHead);

    if (willEat) {
      score += POINTS_PER_FOOD;
      updateScoreUI();
      food = spawnFood();
      if (food === null) {
        draw();
        triggerGameOver(true);
        return;
      }
    } else {
      snake.pop();
    }

    draw();
  }

  function drawGrid() {
    ctx.strokeStyle = "rgba(57, 255, 20, 0.06)";
    ctx.lineWidth = 1;

    for (let i = 1; i < TILE_COUNT; i += 1) {
      const pos = i * GRID_SIZE + 0.5;

      ctx.beginPath();
      ctx.moveTo(pos, 0);
      ctx.lineTo(pos, CANVAS_SIZE);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(0, pos);
      ctx.lineTo(CANVAS_SIZE, pos);
      ctx.stroke();
    }
  }

  function drawFood() {
    if (!food) {
      return;
    }

    const centerX = food.x * GRID_SIZE + GRID_SIZE / 2;
    const centerY = food.y * GRID_SIZE + GRID_SIZE / 2;
    const radius = GRID_SIZE * 0.36;

    ctx.save();
    ctx.shadowColor = "rgba(255, 59, 92, 0.85)";
    ctx.shadowBlur = 12;
    ctx.fillStyle = "#ff3b5c";
    ctx.beginPath();
    ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
    ctx.fill();

    // Subtle specular highlight for an arcade pellet look
    ctx.shadowBlur = 0;
    ctx.fillStyle = "#ffd0d8";
    ctx.beginPath();
    ctx.arc(centerX - 2.2, centerY - 2.2, radius * 0.32, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawSnakeEyes(head) {
    const x = head.x * GRID_SIZE;
    const y = head.y * GRID_SIZE;
    const eyeSize = 3;
    let eye1;
    let eye2;

    if (direction.x === 1) {
      eye1 = { x: x + GRID_SIZE - 6, y: y + 4 };
      eye2 = { x: x + GRID_SIZE - 6, y: y + GRID_SIZE - 7 };
    } else if (direction.x === -1) {
      eye1 = { x: x + 3, y: y + 4 };
      eye2 = { x: x + 3, y: y + GRID_SIZE - 7 };
    } else if (direction.y === -1) {
      eye1 = { x: x + 4, y: y + 3 };
      eye2 = { x: x + GRID_SIZE - 7, y: y + 3 };
    } else {
      eye1 = { x: x + 4, y: y + GRID_SIZE - 6 };
      eye2 = { x: x + GRID_SIZE - 7, y: y + GRID_SIZE - 6 };
    }

    ctx.fillStyle = "#061108";
    ctx.fillRect(eye1.x, eye1.y, eyeSize, eyeSize);
    ctx.fillRect(eye2.x, eye2.y, eyeSize, eyeSize);
  }

  function drawSnake() {
    snake.forEach((segment, index) => {
      const px = segment.x * GRID_SIZE + 1;
      const py = segment.y * GRID_SIZE + 1;
      const size = GRID_SIZE - 2;

      ctx.save();
      if (index === 0) {
        ctx.fillStyle = "#5dff3d";
        ctx.shadowColor = "rgba(57, 255, 20, 0.7)";
        ctx.shadowBlur = 10;
      } else {
        const fade = Math.max(0.45, 1 - index / (snake.length + 12));
        ctx.fillStyle = `rgba(57, 255, 20, ${fade.toFixed(2)})`;
        ctx.shadowColor = "rgba(57, 255, 20, 0.25)";
        ctx.shadowBlur = 4;
      }

      ctx.fillRect(px, py, size, size);
      ctx.restore();
    });

    if (snake.length > 0) {
      drawSnakeEyes(snake[0]);
    }
  }

  function draw() {
    ctx.fillStyle = "#080d09";
    ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
    drawGrid();
    drawFood();
    drawSnake();
  }

  function handleKeyDown(event) {
    const requestedDirection = DIRECTIONS[event.key];
    if (!requestedDirection) {
      return;
    }

    // Prevent default browser scrolling on arrow keys
    event.preventDefault();

    if (isGameOver) {
      return;
    }

    const referenceDirection =
      directionQueue.length > 0
        ? directionQueue[directionQueue.length - 1]
        : direction;

    if (isOpposite(requestedDirection, referenceDirection)) {
      return;
    }

    if (!hasStarted) {
      hasStarted = true;
      startHintEl.classList.add("hidden");
      if (!isSameDirection(requestedDirection, direction)) {
        directionQueue.push(requestedDirection);
      }
      gameTick();
      if (!isGameOver) {
        startLoop();
      }
      return;
    }

    if (
      !isSameDirection(requestedDirection, referenceDirection) &&
      directionQueue.length < 2
    ) {
      directionQueue.push(requestedDirection);
    }
  }

  window.addEventListener("keydown", handleKeyDown, { passive: false });
  restartBtn.addEventListener("click", resetGame);

  resetGame();
})();

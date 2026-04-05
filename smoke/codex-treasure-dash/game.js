const boardSize = 6;
const totalCells = boardSize * boardSize;
const roundSeconds = 30;

const boardElement = document.querySelector("#board");
const scoreElement = document.querySelector("#score");
const timeElement = document.querySelector("#time");
const bestElement = document.querySelector("#best");
const statusElement = document.querySelector("#status");
const startButton = document.querySelector("#start-button");
const padButtons = Array.from(document.querySelectorAll("[data-move]"));

const state = {
  playerIndex: 0,
  gemIndex: 7,
  score: 0,
  best: 0,
  timeLeft: roundSeconds,
  timerId: null,
  playing: false
};

function randomGemIndex() {
  let next = Math.floor(Math.random() * totalCells);
  while (next === state.playerIndex) {
    next = Math.floor(Math.random() * totalCells);
  }
  return next;
}

function renderBoard() {
  boardElement.innerHTML = "";

  for (let index = 0; index < totalCells; index += 1) {
    const cell = document.createElement("div");
    cell.className = "cell";
    cell.textContent = index + 1;

    if (index === state.playerIndex) {
      cell.classList.add("player");
      cell.textContent = "You";
    } else if (index === state.gemIndex) {
      cell.classList.add("gem");
      cell.textContent = "Gem";
    }

    boardElement.appendChild(cell);
  }
}

function renderHud() {
  scoreElement.textContent = String(state.score);
  timeElement.textContent = String(state.timeLeft);
  bestElement.textContent = String(state.best);
}

function syncView() {
  renderHud();
  renderBoard();
}

function endRound() {
  clearInterval(state.timerId);
  state.timerId = null;
  state.playing = false;
  state.best = Math.max(state.best, state.score);
  statusElement.textContent = `Time! You collected ${state.score} gems. Hit restart for another run.`;
  syncView();
}

function tick() {
  state.timeLeft -= 1;
  if (state.timeLeft <= 0) {
    state.timeLeft = 0;
    endRound();
    return;
  }
  renderHud();
}

function startRound() {
  if (state.timerId) {
    clearInterval(state.timerId);
  }
  state.playing = true;
  state.score = 0;
  state.timeLeft = roundSeconds;
  state.playerIndex = 0;
  state.gemIndex = randomGemIndex();
  statusElement.textContent = "Collect gems before the timer hits zero.";
  state.timerId = window.setInterval(tick, 1000);
  syncView();
}

function movePlayer(direction) {
  if (!state.playing) {
    statusElement.textContent = "Press Start / Restart before moving.";
    return;
  }

  const row = Math.floor(state.playerIndex / boardSize);
  const column = state.playerIndex % boardSize;
  let nextIndex = state.playerIndex;

  if (direction === "up" && row > 0) {
    nextIndex -= boardSize;
  }
  if (direction === "down" && row < boardSize - 1) {
    nextIndex += boardSize;
  }
  if (direction === "left" && column > 0) {
    nextIndex -= 1;
  }
  if (direction === "right" && column < boardSize - 1) {
    nextIndex += 1;
  }

  state.playerIndex = nextIndex;

  if (state.playerIndex === state.gemIndex) {
    state.score += 1;
    state.gemIndex = randomGemIndex();
    statusElement.textContent = "Nice grab. Keep going.";
  }

  syncView();
}

function onKeyDown(event) {
  const map = {
    ArrowUp: "up",
    ArrowDown: "down",
    ArrowLeft: "left",
    ArrowRight: "right",
    w: "up",
    s: "down",
    a: "left",
    d: "right"
  };

  const direction = map[event.key];
  if (!direction) {
    return;
  }

  if (event.key.startsWith("Arrow")) {
    event.preventDefault();
  }

  movePlayer(direction);
}

startButton.addEventListener("click", startRound);
window.addEventListener("keydown", onKeyDown);

for (const button of padButtons) {
  button.addEventListener("click", () => {
    movePlayer(button.dataset.move);
  });
}

syncView();

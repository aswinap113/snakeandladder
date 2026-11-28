const snakes = [
  [17, 7], [54, 34], [62, 19], [98, 79]
];
const ladders = [
  [3, 38], [24, 33], [42, 93], [72, 84]
];

const state = {
  positions: [0, 0],
  current: 0,
  turn: 1,
  rolling: false,
  gameOver: false
};

const boardGrid = document.getElementById("boardGrid");
const boardLines = document.getElementById("boardLines");
const playersLayer = document.getElementById("playersLayer");
const dice = document.getElementById("dice");
const rollButton = document.getElementById("rollButton");
const resetButton = document.getElementById("resetButton");
const logList = document.getElementById("logList");

dice.dataset.value = "1";

function buildBoard() {
  boardGrid.innerHTML = "";
  for (let visualRow = 0; visualRow < 10; visualRow++) {
    const base = 100 - visualRow * 10;
    for (let column = 0; column < 10; column++) {
      const leftToRight = visualRow % 2 === 0;
      const number = leftToRight ? base - column : base - 9 + column;
      const cell = document.createElement("div");
      cell.className = "cell";
      cell.dataset.number = String(number);
      cell.textContent = number;
      boardGrid.appendChild(cell);
    }
  }

  boardLines.innerHTML = "";
  ladders.forEach(([start, end]) => drawLadder(start, end));
  snakes.forEach(([start, end]) => drawSnake(start, end));

  ["alice", "bob"].forEach((name, index) => {
    const token = document.createElement("div");
    token.className = `game-token ${name}`;
    token.id = `token${index}`;
    token.textContent = name[0].toUpperCase();
    playersLayer.appendChild(token);
  });
  updateTokens();
}

function positionPoint(position) {
  const adjusted = position - 1;
  const rowFromBottom = Math.floor(adjusted / 10);
  const columnInRow = adjusted % 10;
  const leftToRight = rowFromBottom % 2 === 0;
  const column = leftToRight ? columnInRow : 9 - columnInRow;
  const row = 9 - rowFromBottom;
  return { x: (column + 0.5) * 10, y: (row + 0.5) * 10 };
}

function drawLadder(start, end) {
  const a = positionPoint(start);
  const b = positionPoint(end);
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const length = Math.sqrt(dx * dx + dy * dy);
  const px = -dy / length * 1.25;
  const py = dx / length * 1.25;
  let markup = `<line class="ladder-line" x1="${a.x + px}" y1="${a.y + py}" x2="${b.x + px}" y2="${b.y + py}"/>`;
  markup += `<line class="ladder-line" x1="${a.x - px}" y1="${a.y - py}" x2="${b.x - px}" y2="${b.y - py}"/>`;
  for (let i = 1; i < 7; i++) {
    const t = i / 7;
    const cx = a.x + dx * t;
    const cy = a.y + dy * t;
    markup += `<line class="ladder-rung" x1="${cx + px}" y1="${cy + py}" x2="${cx - px}" y2="${cy - py}"/>`;
  }
  boardLines.insertAdjacentHTML("beforeend", markup);
}

function drawSnake(start, end) {
  const a = positionPoint(start);
  const b = positionPoint(end);
  const mx = (a.x + b.x) / 2 + (a.y > b.y ? 5 : -5);
  const my = (a.y + b.y) / 2;
  const path = `M ${a.x} ${a.y} C ${a.x + (mx-a.x)*.2} ${a.y + 8}, ${mx} ${my - 8}, ${b.x} ${b.y}`;
  boardLines.insertAdjacentHTML("beforeend", `
    <path class="snake-shadow" d="${path}"/>
    <path class="snake-body" d="${path}"/>
    <circle class="snake-head" cx="${a.x}" cy="${a.y}" r="2.2"/>
    <circle class="snake-eye" cx="${a.x-.7}" cy="${a.y-.7}" r=".35"/>
    <circle class="snake-eye" cx="${a.x+.7}" cy="${a.y-.7}" r=".35"/>
  `);
}

function updateTokens() {
  state.positions.forEach((position, index) => {
    const token = document.getElementById(`token${index}`);
    if (position === 0) {
      token.style.left = `${8 + index * 5}%`;
      token.style.top = "96%";
    } else {
      const point = positionPoint(position);
      const sameSquare = state.positions[0] === state.positions[1] && position !== 0;
      token.classList.toggle("split-left", sameSquare && index === 0);
      token.classList.toggle("split-right", sameSquare && index === 1);
      token.style.left = `${point.x}%`;
      token.style.top = `${point.y}%`;
    }
  });

  document.getElementById("position0").textContent = state.positions[0];
  document.getElementById("position1").textContent = state.positions[1];
  document.getElementById("player0").classList.toggle("active", state.current === 0 && !state.gameOver);
  document.getElementById("player1").classList.toggle("active", state.current === 1 && !state.gameOver);
  document.getElementById("turnCount").textContent = `Turn ${state.turn}`;
}

function addLog(message, symbol = "◆") {
  const entry = document.createElement("div");
  entry.className = "log-entry";
  entry.innerHTML = `<span class="log-symbol">${symbol}</span><p>${message}</p>`;
  logList.appendChild(entry);
  logList.scrollTop = logList.scrollHeight;
}

function entityDestination(position) {
  const snake = snakes.find(([start]) => start === position);
  if (snake) return { position: snake[1], type: "snake" };
  const ladder = ladders.find(([start]) => start === position);
  if (ladder) return { position: ladder[1], type: "ladder" };
  return null;
}

async function movePlayer(from, to) {
  const step = to > from ? 1 : -1;
  for (let position = from + step; to > from ? position <= to : position >= to; position += step) {
    state.positions[state.current] = position;
    updateTokens();
    await delay(140);
  }
  state.positions[state.current] = to;
  updateTokens();
}

function delay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function rollDice() {
  if (state.rolling || state.gameOver) return;
  state.rolling = true;
  rollButton.disabled = true;

  const value = Math.floor(Math.random() * 6) + 1;
  dice.classList.add("rolling");
  let animationValue = 1;
  const animation = setInterval(() => {
    animationValue = animationValue === 6 ? 1 : animationValue + 1;
    dice.dataset.value = String(animationValue);
  }, 80);

  await delay(550);
  clearInterval(animation);
  dice.classList.remove("rolling");
  dice.dataset.value = String(value);

  const name = state.current === 0 ? "Alice" : "Bob";
  addLog(`${name} rolled a ${value}.`, "●");
  const oldPosition = state.positions[state.current];
  const waitingToEnter = oldPosition === 0;
  let newPosition = waitingToEnter ? 1 : oldPosition + value;

  if (waitingToEnter && value !== 1) {
    addLog(`${name} needs to roll a 1 to enter the board.`, "!");
  } else if (newPosition > 100) {
    addLog(`${name} needs an exact roll to reach 100.`, "!");
  } else {
    await movePlayer(oldPosition, newPosition);
    const destination = entityDestination(newPosition);
    if (destination) {
      await delay(250);
      if (destination.type === "ladder") {
        addLog(`${name} climbed the ladder to ${destination.position}!`, "↑");
      } else {
        addLog(`${name} was bitten and slid to ${destination.position}.`, "↓");
      }
      await movePlayer(newPosition, destination.position);
    }

    if (destination?.position === 100 || newPosition === 100) {
      state.gameOver = true;
      state.positions[state.current] = 100;
      updateTokens();
      document.getElementById("gameStatus").textContent = `${name} wins!`;
      addLog(`${name} reached 100 and won the game!`, "★");
      rollButton.textContent = "Game over";
      rollButton.disabled = true;
      state.rolling = false;
      return;
    }
  }

  if (value === 6 || (waitingToEnter && value === 1)) {
    document.getElementById("gameStatus").textContent = `${name} rolls again`;
    if (waitingToEnter && value === 1) {
      addLog(`${name} entered the board and gets one extra roll.`, "1");
    } else {
      addLog(`${name} rolled 6 and gets another turn.`, "6");
    }
  } else {
    state.current = state.current === 0 ? 1 : 0;
    state.turn++;
  }

  const nextName = state.current === 0 ? "Alice" : "Bob";
  document.getElementById("gameStatus").textContent = `${nextName}'s turn`;
  updateTokens();
  state.rolling = false;
  rollButton.disabled = false;
}

function resetGame() {
  state.positions = [0, 0];
  state.current = 0;
  state.turn = 1;
  state.rolling = false;
  state.gameOver = false;
  dice.dataset.value = "1";
  rollButton.innerHTML = 'Roll dice <span class="roll-arrow">→</span>';
  rollButton.disabled = false;
  document.getElementById("gameStatus").textContent = "Alice's turn";
  logList.innerHTML = '<div class="log-entry"><span class="log-symbol">◆</span><p>Game started! Alice goes first.</p></div>';
  updateTokens();
}

rollButton.addEventListener("click", rollDice);
resetButton.addEventListener("click", resetGame);

buildBoard();

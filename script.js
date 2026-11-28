const { GameBuilder, Dice, Snake, Ladder } = window.SnakeLadder;
const PLAYER_COLORS = ["#6858d9", "#ef6d62", "#329b83", "#cb8b27"];
const boardEntities = [
  new Snake(17, 7),
  new Snake(54, 34),
  new Snake(62, 19),
  new Snake(98, 79),
  new Ladder(3, 38),
  new Ladder(24, 33),
  new Ladder(42, 93),
  new Ladder(72, 84)
];

function createGame(playerNames) {
  return new GameBuilder()
    .SetBoard(100, boardEntities)
    .SetPlayers(playerNames)
    .SetDice(new Dice(1, 6))
    .Build();
}

let game = null;
let rolling = false;
let setupNames = ["Alice", "Bob"];

const setupPanel = document.getElementById("setupPanel");
const setupPlayerList = document.getElementById("setupPlayerList");
const playerLimit = document.getElementById("playerLimit");
const addPlayerButton = document.getElementById("addPlayerButton");
const startGameButton = document.getElementById("startGameButton");
const setupError = document.getElementById("setupError");
const gameLayout = document.getElementById("gameLayout");
const playerList = document.getElementById("playerList");
const boardGrid = document.getElementById("boardGrid");
const boardLines = document.getElementById("boardLines");
const playersLayer = document.getElementById("playersLayer");
const dice = document.getElementById("dice");
const rollButton = document.getElementById("rollButton");
const resetButton = document.getElementById("resetButton");
const changePlayersButton = document.getElementById("changePlayersButton");
const logList = document.getElementById("logList");

dice.dataset.value = "1";

function readSetupNames() {
  return Array.from(setupPlayerList.querySelectorAll("input")).map(input => input.value);
}

function renderSetupPlayers() {
  setupPlayerList.innerHTML = "";
  playerLimit.textContent = `${setupNames.length} / 4 players`;
  addPlayerButton.disabled = setupNames.length >= 4;

  setupNames.forEach((name, index) => {
    const row = document.createElement("div");
    row.className = "setup-player-row";

    const avatar = document.createElement("span");
    avatar.className = "setup-avatar";
    avatar.style.backgroundColor = PLAYER_COLORS[index];
    avatar.textContent = String(index + 1);

    const input = document.createElement("input");
    input.type = "text";
    input.maxLength = 20;
    input.autocomplete = "off";
    input.setAttribute("aria-label", `Player ${index + 1} name`);
    input.placeholder = `Player ${index + 1}`;
    input.value = name;

    const removeButton = document.createElement("button");
    removeButton.className = "remove-player-button";
    removeButton.type = "button";
    removeButton.textContent = "Remove";
    removeButton.setAttribute("aria-label", `Remove player ${index + 1}`);
    removeButton.disabled = setupNames.length <= 2;
    removeButton.addEventListener("click", () => {
      setupNames = readSetupNames();
      setupNames.splice(index, 1);
      renderSetupPlayers();
    });

    row.append(avatar, input, removeButton);
    setupPlayerList.appendChild(row);
  });
}

function showSetupError(message) {
  setupError.textContent = message;
  setupError.hidden = !message;
}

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
  for (const entity of game.board.GetEntities()) {
    if (entity.type === "ladder") {
      drawLadder(entity.Start(), entity.End());
    } else {
      drawSnake(entity.Start(), entity.End());
    }
  }

  playersLayer.innerHTML = "";
  playerList.innerHTML = "";
  game.players.forEach((player, index) => {
    const color = PLAYER_COLORS[index];
    const card = document.createElement("div");
    card.className = "player-card";
    card.id = `player-card-${index}`;
    card.style.setProperty("--player-color", color);

    const avatar = document.createElement("div");
    avatar.className = "avatar";
    avatar.textContent = player.Name()[0].toUpperCase();

    const info = document.createElement("div");
    info.className = "player-info";
    const name = document.createElement("strong");
    name.textContent = player.Name();
    const position = document.createElement("span");
    position.append("Position ");
    const positionValue = document.createElement("b");
    positionValue.id = `position${index}`;
    positionValue.textContent = "0";
    position.appendChild(positionValue);
    info.append(name, position);

    const activeDot = document.createElement("div");
    activeDot.className = "active-dot";
    card.append(avatar, info, activeDot);
    playerList.appendChild(card);

    const token = document.createElement("div");
    token.className = "game-token";
    token.style.setProperty("--player-color", color);
    token.id = `token${index}`;
    token.textContent = player.Name()[0].toUpperCase();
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

function setTokenPosition(player, position) {
  const index = game.players.indexOf(player);
  const token = document.getElementById(`token${index}`);
  if (position === 0) {
    token.style.left = `${8 + index * 5}%`;
    token.style.top = "96%";
    return;
  }
  const point = positionPoint(position);
  const playersOnSquare = game.players.filter(other => other === player || other.Position() === position);
  const playerOffset = [
    { x: -1.7, y: -1.7 },
    { x: 1.7, y: -1.7 },
    { x: -1.7, y: 1.7 },
    { x: 1.7, y: 1.7 }
  ][playersOnSquare.indexOf(player)] || { x: 0, y: 0 };
  token.style.left = `${point.x + playerOffset.x}%`;
  token.style.top = `${point.y + playerOffset.y}%`;
}

function updateTokens() {
  game.players.forEach((player, index) => {
    const position = player.Position();
    setTokenPosition(player, position);
    document.getElementById(`position${index}`).textContent = position;
    const card = document.getElementById(`player-card-${index}`);
    card.classList.toggle(
      "active",
      game.CurrentPlayer() === player && !game.IsOver()
    );
  });

  document.getElementById("turnCount").textContent = `Turn ${game.turn}`;
  const status = document.getElementById("gameStatus");
  status.textContent = game.winner
    ? `${game.winner.Name()} wins!`
    : `${game.CurrentPlayer().Name()}'s turn`;
}

function addLog(message, symbol = "◆") {
  const entry = document.createElement("div");
  entry.className = "log-entry";
  const marker = document.createElement("span");
  marker.className = "log-symbol";
  marker.textContent = symbol;
  const text = document.createElement("p");
  text.textContent = message;
  entry.append(marker, text);
  logList.appendChild(entry);
  logList.scrollTop = logList.scrollHeight;
}

function delay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function startGame() {
  const names = readSetupNames().map(name => name.trim());
  if (names.length < 2 || names.length > 4) {
    showSetupError("Choose between 2 and 4 players.");
    return;
  }
  if (names.some(name => name.length === 0)) {
    showSetupError("Enter a name for every player.");
    return;
  }
  if (new Set(names.map(name => name.toLocaleLowerCase())).size !== names.length) {
    showSetupError("Each player needs a different name.");
    return;
  }

  try {
    game = createGame(names);
  } catch (error) {
    console.error("Could not start the game:", error);
    showSetupError("The game could not be started. Check the player names and try again.");
    return;
  }

  setupNames = names;
  showSetupError("");
  setupPanel.classList.add("is-hidden");
  gameLayout.classList.remove("is-hidden");
  resetButton.hidden = false;
  changePlayersButton.hidden = false;
  dice.dataset.value = "1";
  rollButton.disabled = false;
  rollButton.innerHTML = 'Roll dice <span class="roll-arrow">→</span>';
  logList.innerHTML = "";
  addLog(`Game started! ${game.CurrentPlayer().Name()} goes first.`, "◆");
  buildBoard();
}

async function animateMove(player, from, to) {
  const step = to > from ? 1 : -1;
  for (let position = from + step; to > from ? position <= to : position >= to; position += step) {
    setTokenPosition(player, position);
    await delay(140);
  }
  setTokenPosition(player, to);
}

async function rollDice() {
  if (rolling || game.IsOver()) return;
  rolling = true;
  rollButton.disabled = true;
  resetButton.disabled = true;
  let animation = null;

  try {
    dice.classList.add("rolling");
    let animationValue = 1;
    animation = setInterval(() => {
      animationValue = animationValue === 6 ? 1 : animationValue + 1;
      dice.dataset.value = String(animationValue);
    }, 80);

    await delay(550);
    const result = game.Roll();
    clearInterval(animation);
    animation = null;
    dice.classList.remove("rolling");
    dice.dataset.value = String(result.value);

    for (const action of result.actions) {
      if (action.type === "move") {
        await animateMove(result.player, action.from, action.to);
      } else {
        addLog(action.message, action.symbol);
      }
    }

    updateTokens();
    if (game.IsOver()) {
      rollButton.textContent = "Game over";
      return;
    }
    if (result.extraRoll) {
      document.getElementById("gameStatus").textContent = `${result.player.Name()} rolls again`;
    }
  } catch (error) {
    console.error("Could not complete the roll:", error);
    addLog("The roll could not be completed. Please reset the game.", "!");
    document.getElementById("gameStatus").textContent = "Something went wrong";
  } finally {
    if (animation !== null) clearInterval(animation);
    dice.classList.remove("rolling");
    rolling = false;
    rollButton.disabled = game.IsOver();
    resetButton.disabled = false;
  }
}

function resetGame() {
  if (rolling) return;
  game = createGame(game.players.map(player => player.Name()));
  dice.dataset.value = "1";
  rollButton.innerHTML = 'Roll dice <span class="roll-arrow">→</span>';
  rollButton.disabled = false;
  logList.innerHTML = "";
  addLog(`Game reset. ${game.CurrentPlayer().Name()} goes first.`, "◆");
  buildBoard();
}

function changePlayers() {
  if (rolling || !game) return;
  setupNames = game.players.map(player => player.Name());
  renderSetupPlayers();
  showSetupError("");
  setupPanel.classList.remove("is-hidden");
  gameLayout.classList.add("is-hidden");
  resetButton.hidden = true;
  changePlayersButton.hidden = true;
}

addPlayerButton.addEventListener("click", () => {
  if (setupNames.length >= 4) return;
  setupNames = readSetupNames();
  setupNames.push(`Player ${setupNames.length + 1}`);
  renderSetupPlayers();
  setupPlayerList.querySelector(`input[aria-label="Player ${setupNames.length} name"]`).focus();
});
startGameButton.addEventListener("click", startGame);
rollButton.addEventListener("click", rollDice);
resetButton.addEventListener("click", resetGame);
changePlayersButton.addEventListener("click", changePlayers);

renderSetupPlayers();

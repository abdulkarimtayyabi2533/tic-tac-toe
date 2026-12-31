const cells = document.querySelectorAll(".cell");
const statusEl = document.getElementById("status");
const scoreXEl = document.getElementById("scoreX");
const scoreOEl = document.getElementById("scoreO");
const scoreDrawEl = document.getElementById("scoreDraw");
const mode2pBtn = document.getElementById("mode2p");
const modeCpuBtn = document.getElementById("modeCpu");
const difficultyEl = document.getElementById("difficulty");
const diffBtns = document.querySelectorAll(".diff-btn");
const undoBtn = document.getElementById("undo");
const statsEl = document.getElementById("stats");

const WIN_LINES = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8], // rows
  [0, 3, 6], [1, 4, 7], [2, 5, 8], // columns
  [0, 4, 8], [2, 4, 6],            // diagonals
];

let board = Array(9).fill("");
let currentPlayer = "X";
let gameOver = false;
let vsComputer = false;
let difficulty = "medium"; // easy | medium | hard
const SCORES_KEY = "tic-tac-toe-scores-v1";

// Win statistics are saved in localStorage, so scores survive a refresh
// or closing the tab. Corrupt/missing data falls back to zeroes.
function loadScores() {
  try {
    const saved = JSON.parse(localStorage.getItem(SCORES_KEY));
    const clean = (v) => (Number.isInteger(v) && v >= 0 ? v : 0);
    return { X: clean(saved?.X), O: clean(saved?.O), Draw: clean(saved?.Draw) };
  } catch {
    return { X: 0, O: 0, Draw: 0 };
  }
}

let scores = loadScores();
let moveHistory = []; // [{ index, player }] in the order moves were played
let roundResult = null; // "X" | "O" | "Draw" once the round has ended
let cpuTimer = null;

function setStatus(text) {
  statusEl.textContent = text;
}

// Every score change goes through here (win, draw, undo-after-result and
// Reset Scores), so the saved copy in localStorage always matches the
// scoreboard — a reset or an undone point never comes back after refresh.
function updateScores() {
  scoreXEl.textContent = scores.X;
  scoreOEl.textContent = scores.O;
  scoreDrawEl.textContent = scores.Draw;
  try {
    localStorage.setItem(SCORES_KEY, JSON.stringify(scores));
  } catch {
    // Storage unavailable (e.g. private mode) — scores still work in memory.
  }
  const total = scores.X + scores.O + scores.Draw;
  if (!total) {
    statsEl.textContent = "📊 No games finished yet — win statistics will appear here.";
  } else {
    const pct = (v) => Math.round((v / total) * 100);
    statsEl.textContent =
      `📊 Games played: ${total} · X wins ${pct(scores.X)}% · ` +
      `O wins ${pct(scores.O)}% · Draws ${pct(scores.Draw)}%`;
  }
}

function checkWinner() {
  for (const [a, b, c] of WIN_LINES) {
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return { player: board[a], line: [a, b, c] };
    }
  }
  return null;
}

function updateUndo() {
  undoBtn.disabled = moveHistory.length === 0;
}

function endRound(winner, line) {
  gameOver = true;
  roundResult = winner || "Draw";
  cells.forEach((cell) => (cell.disabled = true));
  if (winner) {
    line.forEach((i) => cells[i].classList.add("win"));
    scores[winner]++;
    setStatus(`Player ${winner} wins! 🎉`);
  } else {
    scores.Draw++;
    setStatus("It's a draw! 🤝");
  }
  updateScores();
  updateUndo();
}

// Keyboard play: keys 1-9 map to cells in reading order (1 = top-left,
// 5 = centre, 9 = bottom-right). Empty cells show their key number as a
// faint hint so players can see which key plays where; the hint is
// replaced by the mark when played and restored when a cell empties again.
function showHint(index) {
  const cell = cells[index];
  cell.textContent = String(index + 1);
  cell.className = "cell hint";
  cell.disabled = false;
}

function placeMark(index, player) {
  board[index] = player;
  moveHistory.push({ index, player });
  const cell = cells[index];
  cell.textContent = player;
  cell.classList.remove("hint");
  cell.classList.add(player.toLowerCase());
  cell.disabled = true;
  updateUndo();
}

// Undo the last move. In Vs Computer mode this takes back the computer's
// reply together with your move, so it is your turn again. Undo also works
// after a win/draw: the score point is returned and play can continue.
function undoMove() {
  if (!moveHistory.length) return;
  if (cpuTimer) { clearTimeout(cpuTimer); cpuTimer = null; }

  if (gameOver && roundResult) {
    scores[roundResult] = Math.max(0, scores[roundResult] - 1);
    roundResult = null;
    gameOver = false;
    cells.forEach((cell, i) => {
      cell.classList.remove("win");
      cell.disabled = board[i] !== "";
    });
    updateScores();
  }

  const removeLast = () => {
    const last = moveHistory.pop();
    board[last.index] = "";
    showHint(last.index); // number hint comes back as the cell empties
    return last;
  };

  let last = removeLast();
  // Vs Computer: if the computer just replied, also take back your move.
  if (vsComputer && last.player === "O" && moveHistory.length) {
    last = removeLast();
  }

  currentPlayer = last.player;
  if (vsComputer) {
    setStatus("Your turn (X)");
  } else {
    setStatus(`Player ${currentPlayer}'s turn`);
  }
  updateUndo();
}

function emptyCells() {
  return board.map((v, i) => (v === "" ? i : null)).filter((i) => i !== null);
}

function randomMove(empty) {
  return empty[Math.floor(Math.random() * empty.length)];
}

// Hard: minimax — the computer plays perfectly and can never lose.
function minimax(isMaximizing, depth) {
  const result = checkWinner();
  if (result?.player === "O") return 10 - depth;
  if (result?.player === "X") return depth - 10;
  const empty = emptyCells();
  if (!empty.length) return 0;

  let best = isMaximizing ? -Infinity : Infinity;
  for (const i of empty) {
    board[i] = isMaximizing ? "O" : "X";
    const score = minimax(!isMaximizing, depth + 1);
    board[i] = "";
    best = isMaximizing ? Math.max(best, score) : Math.min(best, score);
  }
  return best;
}

function bestMove() {
  let bestScore = -Infinity;
  let move = emptyCells()[0];
  for (const i of emptyCells()) {
    board[i] = "O";
    const score = minimax(false, 0);
    board[i] = "";
    if (score > bestScore) { bestScore = score; move = i; }
  }
  return move;
}

function computerMove() {
  const empty = emptyCells();

  // Easy: plays random moves, so anyone can win.
  if (difficulty === "easy") return randomMove(empty);

  // Hard: perfect minimax play — best you can get is a draw.
  if (difficulty === "hard") return bestMove();

  // Medium: win if possible, block if needed, otherwise center, corner, or any empty cell.
  for (const i of empty) {
    board[i] = "O";
    if (checkWinner()?.player === "O") { board[i] = ""; return i; }
    board[i] = "";
  }
  for (const i of empty) {
    board[i] = "X";
    if (checkWinner()?.player === "X") { board[i] = ""; return i; }
    board[i] = "";
  }
  if (board[4] === "") return 4;
  const corners = empty.filter((i) => [0, 2, 6, 8].includes(i));
  if (corners.length) return randomMove(corners);
  return randomMove(empty);
}

function handleMove(index) {
  if (gameOver || board[index] !== "") return;
  if (vsComputer && currentPlayer === "O") return; // wait for the computer

  placeMark(index, currentPlayer);
  const result = checkWinner();
  if (result) return endRound(result.player, result.line);
  if (!board.includes("")) return endRound(null);

  currentPlayer = currentPlayer === "X" ? "O" : "X";
  setStatus(vsComputer ? "Computer's turn..." : `Player ${currentPlayer}'s turn`);

  if (vsComputer && currentPlayer === "O" && !gameOver) {
    cpuTimer = setTimeout(() => {
      cpuTimer = null;
      const move = computerMove();
      placeMark(move, "O");
      const cpuResult = checkWinner();
      if (cpuResult) return endRound(cpuResult.player, cpuResult.line);
      if (!board.includes("")) return endRound(null);
      currentPlayer = "X";
      setStatus("Your turn (X)");
    }, 400);
  }
}

function startRound() {
  if (cpuTimer) { clearTimeout(cpuTimer); cpuTimer = null; }
  board = Array(9).fill("");
  currentPlayer = "X";
  gameOver = false;
  moveHistory = [];
  roundResult = null;
  updateUndo();
  cells.forEach((cell, i) => showHint(i));
  setStatus(vsComputer ? "Your turn (X)" : "Player X's turn");
}

function setMode(cpu) {
  vsComputer = cpu;
  mode2pBtn.classList.toggle("active", !cpu);
  modeCpuBtn.classList.toggle("active", cpu);
  difficultyEl.hidden = !cpu;
  startRound();
}

function setDifficulty(level) {
  difficulty = level;
  diffBtns.forEach((btn) => btn.classList.toggle("active", btn.dataset.level === level));
  startRound();
}

cells.forEach((cell) => {
  cell.addEventListener("click", () => handleMove(Number(cell.dataset.index)));
});

undoBtn.addEventListener("click", undoMove);
document.addEventListener("keydown", (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
    e.preventDefault();
    undoMove();
    return;
  }
  // Keyboard play (keys 1-9). Ignore modified keys (Ctrl/Cmd+1..9 switch
  // browser tabs) and key auto-repeat, so holding a key down cannot fire
  // repeated moves. handleMove's own guards reject occupied cells, moves
  // after game over, and moves during the computer's turn.
  if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
  if (e.key >= "1" && e.key <= "9") {
    handleMove(Number(e.key) - 1);
  }
});
document.getElementById("restart").addEventListener("click", startRound);
document.getElementById("resetScores").addEventListener("click", () => {
  scores = { X: 0, O: 0, Draw: 0 };
  updateScores();
  startRound();
});
mode2pBtn.addEventListener("click", () => setMode(false));
modeCpuBtn.addEventListener("click", () => setMode(true));
diffBtns.forEach((btn) => {
  btn.addEventListener("click", () => setDifficulty(btn.dataset.level));
});

updateScores(); // show saved win statistics from previous visits
startRound();

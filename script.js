const cells = document.querySelectorAll(".cell");
const statusEl = document.getElementById("status");
const scoreXEl = document.getElementById("scoreX");
const scoreOEl = document.getElementById("scoreO");
const scoreDrawEl = document.getElementById("scoreDraw");
const mode2pBtn = document.getElementById("mode2p");
const modeCpuBtn = document.getElementById("modeCpu");
const difficultyEl = document.getElementById("difficulty");
const diffBtns = document.querySelectorAll(".diff-btn");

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
let scores = { X: 0, O: 0, Draw: 0 };

function setStatus(text) {
  statusEl.textContent = text;
}

function updateScores() {
  scoreXEl.textContent = scores.X;
  scoreOEl.textContent = scores.O;
  scoreDrawEl.textContent = scores.Draw;
}

function checkWinner() {
  for (const [a, b, c] of WIN_LINES) {
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return { player: board[a], line: [a, b, c] };
    }
  }
  return null;
}

function endRound(winner, line) {
  gameOver = true;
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
}

function placeMark(index, player) {
  board[index] = player;
  const cell = cells[index];
  cell.textContent = player;
  cell.classList.add(player.toLowerCase());
  cell.disabled = true;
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
    setTimeout(() => {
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
  board = Array(9).fill("");
  currentPlayer = "X";
  gameOver = false;
  cells.forEach((cell) => {
    cell.textContent = "";
    cell.className = "cell";
    cell.disabled = false;
  });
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

startRound();

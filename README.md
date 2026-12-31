# Tic Tac Toe

A simple Tic Tac Toe game built with HTML, CSS, and JavaScript.

## Features

- **2 Players mode** — play with a friend on the same device
- **Vs Computer mode** — play against the computer with 3 difficulty levels:
  - **Easy** — random moves, great for beginners
  - **Medium** — tries to win and block you
  - **Hard** — perfect minimax play, it can never lose (best result is a draw)
- **Undo Move** — take back the last move (button or Ctrl+Z); in Vs Computer mode it removes the computer's reply and your move together, and it also works after a win/draw (the score point is returned)
- **Win statistics** — scores are saved in `localStorage`, so they survive a refresh or closing the tab; a stats line under the scoreboard shows total games played and X / O / draw percentages (Reset Scores and Undo after a result update the saved record too)
- **Keyboard play** — press keys **1–9** to place your mark (1 = top-left, 5 = centre, 9 = bottom-right); empty cells show their key number as a faint hint, and Ctrl+Z undoes
- Scoreboard for X, O, and draws
- Winning line highlight
- Restart round and reset scores

## How to play

Open `index.html` in any browser — no setup needed. Or play it on GitHub Pages.

Players take turns placing X and O. The first to get 3 in a row (horizontal, vertical, or diagonal) wins.

# Learn and Play Chess

[![CI](https://github.com/thaobui2004/learn-and-play-chess-in-vietnamese/actions/workflows/ci.yml/badge.svg)](https://github.com/thaobui2004/learn-and-play-chess-in-vietnamese/actions/workflows/ci.yml)

A browser app that teaches chess to Vietnamese-speaking beginners, from the first pawn move to a full game with a coach. The interface is entirely in Vietnamese.

**[Live demo](https://thaobui2004.github.io/learn-and-play-chess-in-vietnamese/)**

![A game played on the 3D board, ending in checkmate](docs/images/demo.gif)

## Features

- **13 interactive lessons:** the board, how each piece moves, capturing, check and checkmate, draws, castling, en passant and promotion.
- **8 puzzles** with hints: free pieces, forks, skewers and mates in one.
- **Play with a coach:** every move is reviewed against the engine and basic opening principles, hints are available on request, pieces in danger are circled, and a bad move can be taken back.
- **Play** against the computer at four levels, or with a friend on the same device.
- **3D wooden board** that rotates and zooms, with a top-down view and a flat fallback for devices without WebGL.
- Progress and unfinished games are saved in the browser. No account and no backend.

## Screenshots

| Home                                 | Lesson                                   |
| ------------------------------------ | ---------------------------------------- |
| ![Home screen](docs/images/home.png) | ![Knight lesson](docs/images/lesson.png) |

| Puzzle                            | Coach                                         |
| --------------------------------- | --------------------------------------------- |
| ![Puzzle](docs/images/puzzle.png) | ![Game with the coach](docs/images/coach.png) |

## Getting started

The app is plain HTML, CSS and ES modules, with no build step. You need [Node.js](https://nodejs.org) 20 or later for the dev server and tests.

```bash
git clone https://github.com/thaobui2004/learn-and-play-chess-in-vietnamese.git
cd learn-and-play-chess-in-vietnamese
npm install
npm start          # http://localhost:8000
```

## Testing

```bash
npm test                              # unit tests: rules, AI, lesson content
npx playwright install chromium       # once
npm run test:e2e                      # end-to-end tests in a real browser
npm run lint && npm run format:check
```

The move generator is verified with [perft](https://www.chessprogramming.org/Perft) counts, covering castling, en passant, promotion and pinned pieces.

## Architecture

Full technical documentation with diagrams is in [`docs/`](docs/README.md).

```
src/
├── index.html
├── styles/main.css
└── js/
    ├── main.js       entry point, connects the parts
    ├── state.js      saved progress and current screen state
    ├── engine/       chess rules: move generation and game results
    ├── ai/           evaluation, search, coach and Web Worker
    ├── board/        3D board (three.js) and flat fallback
    ├── content/      lessons and puzzles
    ├── modes/        behavior of lessons, puzzles and games
    └── ui/           side panels and DOM helpers
tests/                unit and end-to-end tests
scripts/              local static server
```

- The **engine** has no DOM dependencies, so it runs the same in the page, in a worker and in Node.
- The **computer player** uses negamax with alpha-beta pruning, quiescence search and iterative deepening. It runs in a Web Worker so the page stays responsive.
- The **coach** is rule-based: it compares your move with the engine's best one and describes captures, threats and development in Vietnamese.
- The only runtime dependencies are [three.js](https://threejs.org) and Google Fonts, both loaded from a CDN.

## Limitations

- **The app is in Vietnamese only.**
- **You cannot play over the internet.** Two people can play together only by sharing one phone or computer.
- **The computer is made for beginners.** Experienced players will find it easy, even on the hardest level.
- **The coach is not a real teacher.** It follows fixed rules, only looks a few moves ahead, and can miss clever traps. It may sometimes praise or criticise a move wrongly. You cannot ask it questions.
- **Your progress stays on one device.** It does not move to another phone or browser, and clearing your browser data erases it.
- **An internet connection is needed** to open the app and to show the 3D board.
- **The 3D board needs touch or a mouse.** It cannot be played with the keyboard alone.

## References

This project was inspired by two earlier works. Its code, artwork and 3D pieces were made for this project.

- [Learn and Play Go](https://claude.ai/artifact/SsvqVSY58CDuxBNuhaanoU): the layout of lessons, puzzles and play.
- [Opening Atlas](https://claude.ai/artifact/RJ23SmkZ6K1orkKPHZCvCv) by Andre Spencer: the look of the 3D chess board.

## License

[MIT](LICENSE) © 2026 Thao Bui

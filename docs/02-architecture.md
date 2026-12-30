# 2. Architecture

The app is a static site made of HTML, CSS and native ES modules. There is no build step and no backend.

## System context

```mermaid
flowchart LR
  User([Learner]) --> App
  subgraph Browser
    App[Web app]
    Worker[AI Web Worker]
    Store[(localStorage)]
    App <-->|messages| Worker
    App <--> Store
  end
  Pages[GitHub Pages] -->|static files| App
  CDN[jsDelivr: three.js] --> App
  Fonts[Google Fonts] --> App
```

## Layers

| Folder     | Responsibility                             | Uses the DOM     |
| ---------- | ------------------------------------------ | ---------------- |
| `engine/`  | Rules of chess                             | No               |
| `ai/`      | Evaluation, search, coach, worker          | No               |
| `content/` | Lessons and puzzles as data                | No               |
| `modes/`   | What happens in lessons, puzzles and games | No (timers only) |
| `board/`   | Drawing the board and reading taps         | Yes              |
| `ui/`      | Side panels and dialogs                    | Yes              |

## Module dependencies

```mermaid
flowchart TD
  main[main.js] --> ui[ui/]
  main --> modes[modes/]
  main --> board[board/]
  main --> ai[ai/]
  ui --> modes
  ui --> state[state.js]
  modes --> state
  modes --> ai
  board --> state
  board --> ai
  state --> content[content/]
  state --> engine[engine/]
  ai --> engine
  modes --> engine
  board --> engine
  ui --> engine
  ui --> ai
  ui --> content
  main --> state
```

`modes/` never imports `ui/` or `board/`. To redraw, it calls the hooks in `state.ui`, which `main.js` fills in at startup. This keeps the dependency graph free of cycles.

## One move in a coached game

```mermaid
sequenceDiagram
  actor L as Learner
  participant B as Board
  participant M as modes/match
  participant E as Engine
  participant W as AI worker
  participant P as Panel
  L->>B: tap piece, tap square
  B->>M: playMove(move)
  M->>E: make(move)
  M->>B: animate
  M->>W: review (moves so far, move)
  W-->>M: grade and explanation
  M->>P: show feedback
  alt grade is "bad"
    P-->>L: take back, or continue
  else
    M->>W: move (level)
    W-->>M: reply and explanation
    M->>E: make(reply)
    M->>B: animate
    M->>P: show explanation
  end
```

The worker receives the list of moves, not a board. It replays them, so it also knows the repetition history.

## Cancelling stale work

Undo, a new game or a tab change can happen while the AI is thinking. `ai/client.js` then terminates the worker, starts a new one and drops pending callbacks. `view.generation` does the same for delayed timers.

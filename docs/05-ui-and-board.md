# 5. UI and board

## State

[`state.js`](../src/js/state.js) holds two objects:

- `save`: what survives a reload, such as progress, settings and unfinished games.
- `view`: what belongs to the current screen, such as the selected square and the teacher's message.

Panels are rebuilt from state after each change. With a page this small, that is simpler than a framework.

## Turn states in a game

```mermaid
stateDiagram-v2
  [*] --> Waiting
  Waiting --> Selected: tap own piece
  Selected --> Waiting: tap elsewhere
  Selected --> Promoting: pawn reaches last rank
  Promoting --> Reviewing: piece chosen
  Selected --> Reviewing: legal move (coach)
  Selected --> Thinking: legal move (play vs computer)
  Selected --> Waiting: legal move (two players)
  Reviewing --> Paused: bad move
  Paused --> Waiting: take back
  Paused --> Thinking: continue
  Reviewing --> Thinking: acceptable move
  Thinking --> Waiting: computer replies
  Waiting --> [*]: game over
```

`view.pending` covers Reviewing and Paused, `view.thinking` covers Thinking. Taps are ignored in both.

## 3D board

[`board3d.js`](../src/js/board/board3d.js) builds the whole scene in code, so there are no model or image files.

```mermaid
flowchart TD
  Scene --> Lights[hemisphere light<br>directional light with shadows]
  Scene --> Board[frame, 64 squares, coordinate labels]
  Scene --> Pieces[one group per piece]
  Scene --> Marks[selection, targets, last move,<br>check, hints, stars, danger]
  Pieces --> Lathe[pawn, rook, bishop, queen, king:<br>lathe geometry]
  Pieces --> Extrude[knight: extruded outline]
```

- Frames are drawn only when something changes, which saves battery.
- The camera orbits the board. Its distance follows the canvas aspect ratio so the board always fits.
- Horizontal drags rotate the board; vertical swipes still scroll the page.
- Pixel ratio is capped at 2.

## Flat fallback

If WebGL or the three.js download fails, [`board2d.js`](../src/js/board/board2d.js) draws a grid of 64 buttons. It offers the same interface (`set`, `mark`, `flip`), so the rest of the app does not care which board it has. The end-to-end test uses it.

## Persistence

Stored in `localStorage` under `covua-v1`:

```js
{
  tab, lesson, puzzle,
  done: [],     // completed lesson indexes
  solved: [],   // solved puzzle indexes
  play:  { moves, human, level, friend },
  coach: { moves, human, level, friend, danger },
  autoFlip
}
```

Lessons and puzzles are identified by position in their list, so reordering them would shift saved progress.

## Accessibility and layout

- Tabs, buttons and the flat board work with a keyboard; focus is visible.
- Teacher messages and the turn banner use `role="status"`.
- The 3D canvas itself is not keyboard operable. This is a known gap.
- Below 820 px the board moves above the panel.

# 4. AI and coach

Sources: [`src/js/ai/`](../src/js/ai/).

## Evaluation

The score is material plus small placement bonuses, from the point of view of the side to move.

| Piece  | Value | Placement bonus                                   |
| ------ | ----- | ------------------------------------------------- |
| Pawn   | 100   | Advancement, more for d and e pawns               |
| Knight | 320   | Towards the centre                                |
| Bishop | 330   | Towards the centre, penalty on the back rank      |
| Rook   | 500   | Seventh rank                                      |
| Queen  | 900   | Slightly towards the centre                       |
| King   | -     | Stays back early; comes to the centre in endgames |

The endgame rule applies when the queens, rooks, bishops and knights of both sides total less than 2600.

## Search

Negamax with alpha-beta pruning. Captures are searched first, preferring a valuable victim and a cheap attacker. At the leaves a quiescence search follows captures and promotions for up to 6 more plies, so the engine does not stop in the middle of an exchange.

```mermaid
flowchart TD
  R((position)) --> A((move A<br>+30))
  R --> B((move B<br>at most -200))
  A --> A1((reply<br>+30))
  A --> A2((reply<br>+80))
  B --> B1((reply<br>-200))
  B -. pruned .-> B2((other replies))
```

In the figure, move B is already worse than move A after one reply, so its other replies are never searched.

Iterative deepening searches depth 1, then 2, and so on until a time limit. An interrupted depth is discarded and the last complete result is used.

## Difficulty levels

| Level         | Method                                                        |
| ------------- | ------------------------------------------------------------- |
| 1 (very easy) | Random move; takes some piece half of the time when it can    |
| 2 (easy)      | One-ply search with random noise of up to 140 points          |
| 3 (medium)    | Depth 2 plus quiescence, 2.5 s limit                          |
| 4 (hard)      | Up to depth 5, 2.5 s limit; picks among near-equal best moves |

The coach tab offers levels 1 to 3.

## Coach

The coach combines the search with fixed rules. It has three jobs.

### Grading your move

"Loss" is the score of the best move minus the score of yours, searched to depth 3.

```mermaid
flowchart TD
  A[your move] --> B{checkmate, draw<br>or missed mate?}
  B -- yes --> X[special message]
  B -- no --> C{loss over 90?}
  C -- yes --> BAD[bad: show a better move<br>and offer to take back]
  C -- no --> D{opening principle ignored?}
  D -- yes --> P[ok: name the principle]
  D -- no --> E{a piece left hanging?}
  E -- yes --> H[ok: warn]
  E -- no --> F{loss 30 or less?}
  F -- yes --> G[great]
  F -- no --> OK[ok: suggest a comparison]
```

A loss over 250 is called a blunder.

### Opening principles

The evaluation is too coarse to see these, so they are checked separately during the first 10 moves. Captures, checks, castling, promotions and moves that rescue an attacked piece are exempt.

- Do not bring the queen out before two minor pieces.
- Do not move the king while castling is still possible.
- Do not put a knight on the edge.
- Do not push a rook pawn without a reason.
- Do not block your own d or e pawn with a knight or bishop.

### Hints and explanations

- A **hint** takes the moves within 60 points of the best and prefers one that keeps the principles.
- After the **computer's move**, the coach first says what you should react to: check, a loose piece you can win, or a piece of yours under threat. Otherwise it explains the idea of the move.

A piece is "hanging" when capturing it, and recapturing as long as it pays, still wins material.

## Limitations

- At depth 2 to 5 the engine misses long combinations, and so does the coach.
- Repetition is detected for moves at the root of the search only.
- There is no transposition table or opening book.
- Explanations come from templates. The coach cannot answer questions.

# 3. Chess engine

Source: [`src/js/engine/game.js`](../src/js/engine/game.js).

## Board representation

The board is an array of 64 strings. Upper case is White, lower case is Black, and an empty string is an empty square.

```
      a  b  c  d  e  f  g  h
  8   0  1  2  3  4  5  6  7
  7   8  9 10 11 12 13 14 15
  6  16 17 18 19 20 21 22 23
  5  24 25 26 27 28 29 30 31
  4  32 33 34 35 36 37 38 39
  3  40 41 42 43 44 45 46 47
  2  48 49 50 51 52 53 54 55
  1  56 57 58 59 60 61 62 63
```

So `file = i & 7` and `row = i >> 3`. Sliding, knight and king rays are computed once for all 64 squares when the module loads.

Besides the board, a position holds the side to move, castling rights, the en passant square, the halfmove clock and the move number. Positions load from [FEN](https://www.chessprogramming.org/Forsyth-Edwards_Notation).

## Move generation

```mermaid
flowchart TD
  A[pseudo: moves by piece pattern] --> B{castling?}
  B -- yes --> C[squares empty, and the king not attacked<br>on its start, path or end]
  B -- no --> D
  C --> D[make the move]
  D --> E{own king attacked?}
  E -- yes --> F[discard]
  E -- no --> G[keep]
  F --> H[undo]
  G --> H
```

Testing legality by making each move is simple and handles pins, discovered checks and the rare en passant pin without special cases. It costs speed, which is acceptable at the depths this app searches.

A move is a plain object:

```js
{
  (from, to, piece, captured, promo, double, enpassant, castle);
}
```

## Make and undo

`make` changes the board in place and pushes the previous state onto a history stack. `undo` pops it. Search passes `light = true` to skip building the position key, which is only needed to detect repetition.

## Game results

`status()` checks in this order:

```mermaid
flowchart TD
  A{any legal move?} -- no --> B{in check?}
  B -- yes --> M[checkmate]
  B -- no --> S[stalemate]
  A -- yes --> C{enough material?}
  C -- no --> I[draw: material]
  C -- yes --> D{100 halfmoves without<br>capture or pawn move?}
  D -- yes --> F[draw: fifty moves]
  D -- no --> E{position seen twice before?}
  E -- yes --> R[draw: repetition]
  E -- no --> N[game continues]
```

"Insufficient material" covers king against king, and king with one bishop or knight against king. Rarer dead positions are not detected.

## Verification

[Perft](https://www.chessprogramming.org/Perft) counts every leaf of the move tree to a fixed depth and compares it with published values.

| Position        | Depth | Leaf nodes | Exercises                         |
| --------------- | ----- | ---------- | --------------------------------- |
| Start           | 4     | 197,281    | Basic movement                    |
| Kiwipete        | 3     | 97,862     | Castling, pins, captures          |
| En passant pins | 4     | 43,238     | En passant that exposes the king  |
| Promotions      | 3     | 9,467      | Promotion and castling edge cases |

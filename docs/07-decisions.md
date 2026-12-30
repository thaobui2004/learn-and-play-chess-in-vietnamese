# 7. Design decisions

## No framework and no build step

**Why:** the interface is small, and anyone can read the files as they run.
**Cost:** panels are rebuilt by hand, and there is no type checking.

## A custom chess engine

**Why:** search needs fast make and undo, and the coach needs direct access to attackers.
**Cost:** correctness is our job, which the perft tests cover.
**Alternative:** an established rules library, or Stockfish compiled to WebAssembly. Stockfish is far stronger but much larger, and it does not explain its moves in beginner terms.

## AI in a Web Worker

**Why:** search takes up to 2.5 seconds and must not freeze the page.
**Cost:** messages instead of function calls. A main-thread fallback remains for browsers without module workers.

## 3D board with a flat fallback

**Why:** a wooden 3D board is inviting, but not every device can draw it.
**Cost:** two renderers to keep in step.

## A rule-based coach

**Why:** it is free, private, works without a server and gives the same answer every time.
**Cost:** limited depth and fixed phrasing.
**Alternative:** a language model could hold a conversation, but it would need a server to protect its key, and its chess claims would have to be checked against the engine.

## Known limitations

- No online play.
- The 3D board cannot be operated by keyboard.
- Draws by insufficient material cover only the common cases.
- Deployment does not wait for CI.

## Possible next steps

1. Gate deployment on CI.
2. Validate saved data when it is loaded.
3. Add lessons on basic mates and opening play.
4. Show the coach's suggestion as an arrow on the board.
5. Add keyboard control to the 3D board.

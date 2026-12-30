# Project documentation

Technical documentation for Learn and Play Chess. For a quick introduction, see the [project README](../README.md).

```mermaid
flowchart LR
  O[1. Overview] --> A[2. Architecture]
  A --> E[3. Chess engine]
  A --> AI[4. AI and coach]
  A --> UI[5. UI and board]
  E --> Q[6. Quality and delivery]
  AI --> Q
  UI --> Q
  Q --> D[7. Design decisions]
```

| Document                                           | Read it to learn                             |
| -------------------------------------------------- | -------------------------------------------- |
| [Overview](01-overview.md)                         | What the product is, for whom, and its scope |
| [Architecture](02-architecture.md)                 | How the modules fit together                 |
| [Chess engine](03-chess-engine.md)                 | Board representation and rules               |
| [AI and coach](04-ai-and-coach.md)                 | Search, difficulty levels and move grading   |
| [UI and board](05-ui-and-board.md)                 | State, screens, 3D rendering and persistence |
| [Quality and delivery](06-quality-and-delivery.md) | Testing, CI/CD, security and privacy         |
| [Design decisions](07-decisions.md)                | Trade-offs, limitations and next steps       |

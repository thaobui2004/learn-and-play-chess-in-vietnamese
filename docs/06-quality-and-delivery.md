# 6. Quality and delivery

## Test strategy

| Level      | Location                            | Covers                                        |
| ---------- | ----------------------------------- | --------------------------------------------- |
| Unit       | `tests/unit/engine.test.js`         | Perft counts and game results                 |
| Unit       | `tests/unit/ai-and-content.test.js` | Every lesson and puzzle is solvable; AI moves |
| Unit       | `tests/unit/coach.test.js`          | Principles, hints, warnings                   |
| End to end | `tests/e2e/app.test.js`             | Lessons, puzzles, games, reload, coach        |

The end-to-end test blocks all third-party requests. It therefore runs offline and exercises the flat board. The 3D board has no automated test.

## Commands

```bash
npm test
npm run test:e2e
npm run lint
npm run format:check
```

## Pipeline

```mermaid
flowchart LR
  P[push or pull request] --> CI
  subgraph CI
    I[npm ci] --> L[lint] --> F[format check] --> U[unit tests] --> E[browser tests]
  end
  M[push to main] --> D
  subgraph D[Deploy]
    A[upload src/] --> G[GitHub Pages]
  end
```

CI and deployment are separate workflows that start independently, so a failing test does not block a deployment. Making deployment wait for CI is a sensible next step.

Deployment is skipped while the repository is private. Pages must be set to **Settings → Pages → Source: GitHub Actions**.

## Security and privacy

| Topic           | Position                                                              |
| --------------- | --------------------------------------------------------------------- |
| Secrets         | The app needs none: no API keys and no backend                        |
| Data collection | None. No cookies or analytics; progress stays in the browser          |
| Third parties   | jsDelivr and Google Fonts receive ordinary requests, including the IP |
| Injection       | Text is written as text nodes; `innerHTML` is used only for constants |
| Supply chain    | three.js is pinned to a version but loaded without an integrity hash  |

Saved data is trusted as it is read. A hand-edited or damaged entry could stop the app from loading; clearing site data fixes it.

# @dqa-ai-solutions/ui-runtime

The screen layer of the DQA runtime. The root is the kit — what a screen element must be: design
tokens, primitives, the lens over a view contract, the shell — with no framework in it. `./react`
draws it in React. Stands on `@dqa-ai-solutions/core-runtime` alone (the view contract, the value
checks), never on a server package, so a browser bundle never meets a database driver.

```bash
npm i @dqa-ai-solutions/core-runtime @dqa-ai-solutions/ui-runtime
```

| Import | What |
|---|---|
| `@dqa-ai-solutions/ui-runtime` (`/tokens`, `/primitives`, `/lens`, `/shell`) | what a screen element must be, decided from the `ViewContract` the server resolved |
| `@dqa-ai-solutions/ui-runtime/tokens.css` (`.generated`, `.dark`, `.high`) | theme stylesheets |
| `@dqa-ai-solutions/ui-runtime/react` | the React renderer (`react` is an optional peer) |

Every entry loads in a browser. ES modules only.

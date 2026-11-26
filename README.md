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
| `@dqa-ai-solutions/ui-runtime` (`/tokens`, `/primitives`, `/lens`, `/shell`) | what a screen element must be, decided from the `ViewContract` the server resolved; the theme → CSS generator |
| `@dqa-ai-solutions/ui-runtime/kit.css` | the whole kit, ready to load: tokens, base, layout and a rule for every `fos-*` class the React elements put on — default theme, with the `compact` and `roomy` densities |
| `@dqa-ai-solutions/ui-runtime/tokens.css` (`.generated`, `.dark`, `.high`) | the token variables alone |
| `@dqa-ai-solutions/ui-runtime/react` | the React renderer (`react` is an optional peer) |

Every entry loads in a browser. ES modules only.

## Styling the elements

The React elements carry class names (`fos-btn`, `fos-field`, `fos-dialog`, …) and no style of their
own. Load one stylesheet before your own:

```js
import '@dqa-ai-solutions/ui-runtime/kit.css'
```

Element defaults are zero-specificity, so anything you write afterwards wins without `!important`.

### Your own theme

`kit.css` is the default theme. For your own colours and type, generate the same stylesheet from a
theme declaration — at build time, into a file you commit:

```js
import { writeFileSync } from 'node:fs'
import { resolveTheme, formatThemeDiagnostics, DQA_THEME } from '@dqa-ai-solutions/ui-runtime/tokens'
import { emitStylesheet } from '@dqa-ai-solutions/ui-runtime/primitives'

const { theme, diagnostics, ok } = resolveTheme({ ...DQA_THEME /* your hues, fonts, … */ })
if (diagnostics.length) console.log(formatThemeDiagnostics(diagnostics))
if (!ok) process.exit(1) // a colour pair failed its contrast check
writeFileSync('src/kit.css', emitStylesheet(theme, { densities: ['compact', 'roomy'] }))
```

`resolveTheme` computes every colour from a hue and checks it for contrast against every ground it
can land on; `emitStylesheet` writes the four layers (tokens, base, layout, components) in one file.
To rename `fos-`, pass the same `prefix` to `emitStylesheet` and to `setPrefix` from `./react`.

## This repository

The source of `@dqa-ai-solutions/ui-runtime`. One package is published; the others are its parts and are bundled into it.

| Folder | | |
|---|---|---|
| `ui/ui-kit` | inside | The runtime half of a screen: token TYPES, the CSS a theme was generated into (tokens*.css), the five states every data surface must answer, action tiers, and view-models that turn a ViewContract into what to draw. |
| `ui/ui-react` | inside | The React half of a screen |
| `ui/ui-runtime` | **published** | The screen layer: the kit (tokens, primitives, the lens over a view contract, the shell) at the root and its React renderer at ./react |

Companion repositories: [core-runtime](https://github.com/DQASolutions/core-runtime) · [ontology-runtime](https://github.com/DQASolutions/ontology-runtime) · [app-runtime](https://github.com/DQASolutions/app-runtime) · [agent-runtime](https://github.com/DQASolutions/agent-runtime).

## Build from source

```sh
npm install
npm run build
npm test
npm run lint
```

This repository builds against the published `@dqa-ai-solutions/core-runtime`, `@dqa-ai-solutions/app-runtime`, installed from the registry as dev dependencies.

## License

Apache License 2.0 — see [LICENSE](LICENSE) and [NOTICE](NOTICE).

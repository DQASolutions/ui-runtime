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

## Laying out a screen

The page frame is CSS classes, not components — put them on your own elements:

| Class | On | What it does |
|---|---|---|
| `fos-app` | the root | rail on the left, work on the right; below 52rem the rail goes on top |
| `fos-rail` | the `<nav>` | the navigation column, pinned to the viewport; holds `RailItem`s |
| `fos-rail fos-rail--shell` | the `<nav>` | the dark admin rail, coloured by the theme's `shell` (`DQA_THEME` declares one) |
| `fos-main` | the `<main>` | the work area: padding and one rhythm between sections |
| `fos-page-head` | a `<header>` | title (`fos-page-title`) and, under it, an action row (`fos-actions`) |
| `fos-section` | a `<section>` | a titled block (`fos-section-title`) |
| `fos-grid` | any wrapper | cards side by side, as many as fit |
| `fos-form` | the `<form>` | one column of fields; the buttons go in `fos-form-actions` |

A wide table scrolls inside its own box (`<Table wrap>`), and a row of tabs scrolls inside itself, so
the page never scrolls sideways.

## Fields with their words

`Field`, `Select` and `Textarea` are the bare controls. Wrap one in `FieldRow` to give it a label, a
hint and an error — it ties the `<label>` to the control and names the hint and the error in
`aria-describedby`, and an `error` marks the control invalid:

```jsx
<FieldRow label="Amount" hint="In VND" error={amountError}>
  <Field name="amount" type="number" required />
</FieldRow>
```

## Icons

The kit draws no icons of its own, and `Tab`, `DialogHead`, `Toaster` and icon-only `Button`s ask for
one. Use any outline set on a 24-unit grid — Lucide, Feather, Tabler — either its React components
directly (`icon={<Plus />}`) or its paths inside `Icon`, which defaults to that grid
(`viewBox="0 0 24 24"`, no fill, a 2-unit stroke in the text colour):

```jsx
<Icon decorative><path d="M12 5v14M5 12h14" /></Icon>   // beside words
<Icon label="Close"><path d="M6 6l12 12M18 6 6 18" /></Icon>  // on its own
```

A filled glyph overrides it: `fill="currentColor" stroke="none"`.

`Icon` is sized to the text. A Lucide component draws at 24px unless told otherwise — give it
`size={18}` beside words.

## A whole screen

```jsx
import '@dqa-ai-solutions/ui-runtime/kit.css'
import { Plus, X, LayoutList, Home } from 'lucide-react'
import {
  RailItem, Button, Notice, Tabs, Tab, Table, THead, TBody, Tr, Th, Td, Badge,
  Card, CardHead, CardBody, Facts, Fact, Dialog, DialogHead, DialogBody,
  FieldRow, Field, Select, Toaster, toast,
} from '@dqa-ai-solutions/ui-runtime/react'

export function Contracts({ rows, open, setOpen }) {
  return (
    <div className="fos-app">
      <nav className="fos-rail fos-rail--shell" aria-label="Main">
        <RailItem href="/" current><Home size={18} /> Overview</RailItem>
        <RailItem href="/contracts"><LayoutList size={18} /> Contracts</RailItem>
      </nav>
      <main className="fos-main">
        <header className="fos-page-head">
          <h1 className="fos-page-title">Contracts</h1>
          <div className="fos-actions">
            <Button tier="key" onClick={() => setOpen(true)}><Plus size={18} /> New contract</Button>
          </div>
        </header>
        <Notice tone="warn">Two contracts expire this week.</Notice>
        <Tabs label="By status">
          <Tab icon={<LayoutList size={18} />} current count={rows.length}>All</Tab>
          <Tab icon={<LayoutList size={18} />} count={0}>Waiting</Tab>
        </Tabs>
        <Table wrap>
          <THead><Tr><Th>No.</Th><Th>Client</Th><Th numeric>Value</Th><Th>Status</Th></Tr></THead>
          <TBody>{rows.map((r) => (
            <Tr key={r.id}><Td>{r.id}</Td><Td>{r.client}</Td><Td numeric>{r.value}</Td>
              <Td><Badge tone={r.tone}>{r.status}</Badge></Td></Tr>
          ))}</TBody>
        </Table>
        <div className="fos-grid">
          <Card>
            <CardHead><h2 className="fos-card-title">This month</h2></CardHead>
            <CardBody><Facts><Fact name="Signed">17.5m</Fact></Facts></CardBody>
          </Card>
        </div>
      </main>
      <Dialog open={open} onClose={() => setOpen(false)}>
        <DialogHead title="New contract" closeLabel="Close" closeIcon={<X size={18} />} />
        <DialogBody>
          <form className="fos-form" onSubmit={(e) => { e.preventDefault(); setOpen(false); toast('Saved', { tone: 'done' }) }}>
            <FieldRow label="Client"><Field name="client" required /></FieldRow>
            <FieldRow label="Kind"><Select name="kind"><option>Service</option></Select></FieldRow>
            <div className="fos-form-actions">
              <Button onClick={() => setOpen(false)}>Cancel</Button>
              <Button tier="key" type="submit">Save</Button>
            </div>
          </form>
        </DialogBody>
      </Dialog>
      <Toaster label="Notifications" closeLabel="Close" closeIcon={<X size={18} />} />
    </div>
  )
}
```

A heading goes inside `CardHead` as a child: `title` on `CardHead`, `Card` or `Empty` would be the
browser's hover tooltip, so the types refuse it.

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

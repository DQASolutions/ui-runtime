// @dqa-ai-solutions/ui-runtime — the screen layer, in one import. The root is the kit: what a screen
// element must be (tokens, primitives, the lens over a view contract, the shell), with no framework.
// `./react` draws it in React (`react` is an optional peer); a Flutter renderer reads the same kit.
// Stands on the shared core only (@dqa-ai-solutions/core-runtime: the view contract, value checks) —
// never on the server's packages, so a browser never meets a driver.
export * from '@dqa-ai-solutions/ui-kit'

// Node 25+ ships an experimental global `localStorage` that is undefined unless
// `--localstorage-file` is passed. Its getter shadows the jsdom Web Storage that
// Vitest copies onto the global object, so tests saw `localStorage === undefined`.
// Re-expose jsdom's own Storage objects when a test runs in the jsdom environment.
const dom = (globalThis as { jsdom?: { window: Window } }).jsdom;
if (dom) {
  for (const key of ["localStorage", "sessionStorage"] as const) {
    Object.defineProperty(globalThis, key, {
      configurable: true,
      enumerable: true,
      get: () => dom.window[key],
    });
  }
}

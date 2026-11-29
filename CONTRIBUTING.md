# Contributing

Use a focused pull request with the problem, behavior change and evidence.
Keep UI, native process supervision and audio core responsibilities separate.

- New persisted fields need an explicit migration and upgrade test.
- A job must reach a terminal state; cancellation is not successful completion.
- Never include user audio, local paths, tokens or model weights in issues/logs.
- Do not invent progress percentages or hardware capability indicators.
- Add regression tests for failure paths, corruption and interruption.
- Format TypeScript with Prettier, Python with Ruff and Rust with rustfmt.
- Run the verification commands from README before requesting review.

A UI-only browser test cannot certify native dialogs or packaged runtimes.

## Development quick reference

| Task | Command |
| --- | --- |
| UI without Rust or Python | `cd apps/desktop && npm run demo` |
| Unit and component tests (with coverage) | `npm run coverage` |
| End-to-end and accessibility tests | `npx playwright install chromium && npm run e2e` |
| Format and lint frontend | `npm run format && npm run lint` |
| Runtime tests (with coverage) | `python -m pytest runtime/tests --cov=nexus_runtime --cov-config=runtime/pyproject.toml` |
| Lint and format runtime | `python -m ruff check runtime && python -m ruff format runtime` |
| Refresh the API reference | `python scripts/export_openapi.py` |
| Optional git hooks | `pip install pre-commit && pre-commit install` |

- Commit messages follow [Conventional Commits](https://www.conventionalcommits.org/)
  (`feat(timeline): …`, `fix(a11y): …`, `docs: …`).
- New UI text goes into both `apps/desktop/src/app/i18n/en.ts` and `pl.ts`; a test
  fails on untranslated Polish keys.
- Colours come from the tokens in `apps/desktop/src/styles/tokens.css`, never
  raw values. Check new screens in dark, light and high-contrast themes; the e2e
  suite runs axe on each theme.
- Coverage floors (frontend in `vite.config.ts`, runtime in
  `runtime/pyproject.toml`) only go up.
- New runtime routes the desktop app needs must also be added to the Rust
  proxy allowlist (`crates/nexus-supervisor/src/lib.rs`, `allowed`) with a test.

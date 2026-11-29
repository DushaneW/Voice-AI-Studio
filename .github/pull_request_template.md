## Summary

<!-- What changes and why. Link issues with "Fixes #123". -->

## Checks

- [ ] `npm run format:check && npm run lint && npm test` (apps/desktop)
- [ ] `python -m ruff check runtime && python -m pytest runtime/tests`
- [ ] `python scripts/export_openapi.py --check` if the runtime API changed
- [ ] New UI text exists in both `en.ts` and `pl.ts`
- [ ] CHANGELOG updated for user-visible changes

## Screenshots

<!-- For UI changes: `npm run demo` and the URL parameters in the README
     reproduce most screens without the native app. -->

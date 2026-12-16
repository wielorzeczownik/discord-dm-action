# Contributing

Every contribution helps, including a typo fix, a bug report, or a question about how something works. For anything bigger than a small fix, opening an issue first is a good idea, so we can agree on the approach before you spend time on it.

## Setup

```bash
git clone https://github.com/wielorzeczownik/discord-dm-action.git
cd discord-dm-action
npm ci
```

The action runs on Node 24, the version in `engines` in `package.json`.

## Checks

CI runs these on every pull request. You don't have to run them all locally, since CI will point out anything that's off:

```bash
npm run lint
npm run typecheck
npm test
npm run build
jactionlint
markdownlint-cli2 "**/*.md" "!CHANGELOG.md" "!node_modules/**"
npx prettier --check .
```

## Tests

Tests live in `tests/` and run with Vitest. `tests/run.test.ts` drives the whole action against a fake Discord, so nothing reaches the real API. Cover a new input or behavior there, and pure helpers in `tests/message.test.ts`.

## The bundle

`dist/` is not committed in pull requests. The release workflow builds it and commits it with the release, so every tag carries a fresh bundle. Run `npm run build` locally only to try the action.

## Commits and pull requests

Commits follow [Conventional Commits](https://www.conventionalcommits.org/) (`feat: ...`, `fix: ...`), because the changelog and version bumps are generated from them. Don't worry if you get the prefix wrong, it can be fixed before merging.

Smaller PRs that do one thing are easier to review.

Bugs and ideas go to [issues](https://github.com/wielorzeczownik/discord-dm-action/issues). Security problems go through [SECURITY.md](SECURITY.md).

Contributions are licensed under the [MIT License](LICENSE).

# Changesets

Each pull request that changes a published `@fieldhouse/*` package adds a changeset:

```sh
pnpm changeset
```

Pick the packages, the bump (patch, minor or major) and write one line for the changelog. Commit the generated Markdown file with the change. See "Releasing" in `docs/coding-standards.md`.

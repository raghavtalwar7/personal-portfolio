# AGENTS.md: personal portfolio

Astro static site. Content lives in `src/content/`.

## Commands
- Install: `npm ci`
- Run: `npm run dev`
- Verify: `npm run check && npm run build`

## Rules for agents
- One task = one branch = one small PR.
- `check` and `build` must pass before opening a PR.
- Never commit secrets.

## Review guidelines
- Flag claims about experience, education or project results that the content or linked sources do not support.
- Flag animations that ignore `prefers-reduced-motion`.
- Flag controls that do not work by keyboard, and horizontal overflow on phones.
- Flag any secret or token committed to the repo.

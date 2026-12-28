# Copilot instructions

Project context Copilot should apply to every session in this repository.

## Stack

- Framework: Astro (static output).
- Language: TypeScript.
- Styling: plain CSS in the base layout.

## Conventions

- Keep components small and focused.
- Prefer semantic HTML and accessible markup.
- Do not close, or add closing keywords for, the exercise walkthrough issue (issue #1) in any pull request. The exercise's GitHub Actions workflows manage that issue. When you open a pull request for app work, link only the specific app work-item issue you are implementing.

## Persistence and hydration rules

- Persist bookmarks in the browser with `localStorage`; each record contains its normalized original URL and locally generated short slug.
- Keep browser-only APIs behind a client-side boundary such as `client:load` or an Astro client `<script>`. Never access `window`, `document`, or `localStorage` during Astro frontmatter or static generation, so the static build remains browser-independent.

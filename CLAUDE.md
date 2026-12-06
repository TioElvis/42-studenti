# 42-Studenti — Project Rules

Web app for the **42 Roma** student community. UI is **100% Italian with Roman
slang (romanesco)**. Monorepo: FastAPI backend (`api/`), Next.js frontend
(`web/`), design references in `assets/`.

This is **not** the official web app of the 42 network: it is only a web app for
the 42 Roma community. Any copy that introduces the app or its community must say so.

> Follows the global rules in `~/.claude/CLAUDE.md`. Local skills in
> `.claude/skills/`: fastapi-endpoint, alembic-migration, web-theme-component,
> vendor-42api-regen.

Production: web `https://42studenti.it`, API `https://api.42studenti.it` (same-site).

## Layout

```
api/            FastAPI + async SQLAlchemy + Alembic + vendored 42 client
  vendor/42api/ editable clone of github.com/Shadowaker/42api (intra42)
  app/          routers → services → models (+ schemas, intra.py adapter)
  alembic/      migrations     tests/  pytest suite
web/            Next.js 15 App Router + TS + Tailwind v4 + shadcn-style UI
  src/app/      routes: / (Bacheca), /eventi, /club
  src/components, src/lib, src/providers
assets/         classic/hacker/classic-modern/hacker-modern/42-intra/42-intra-modern .html, rome-pixel.png (design source)
```

## Commands

```bash
# Backend (api/, port 9000)
cd api && python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt && pip install -e ./vendor/42api
cp .env.example .env                    # fill in real values
alembic upgrade head
uvicorn app.main:app --reload --port 9000
pytest

# Frontend (web/, port 3000)
cd web && pnpm install
cp .env.example .env.local              # NEXT_PUBLIC_API_URL=http://localhost:9000
pnpm dev
pnpm build && pnpm lint && pnpm typecheck
```

Never hand-edit `api/vendor/42api/src/intra42/_sync/` (generated). Edit
`_async/` and run `python vendor/42api/scripts/unasync_generate.py`.

## Conventions

- **Layering:** `routers/` (HTTP) → `services/` (rules, ownership) → `models/`
  (ORM). `schemas/` are Pydantic DTOs. The 42 API is reached only via
  `app/intra.py`. Services never import FastAPI; domain errors live in
  `services/exceptions.py`.
- **No roles.** Every user is a flat student. Authorization is ownership-only,
  enforced server-side (IDOR-safe).
- **Auth.** 42 OAuth2 code flow in `routers/auth.py`. The 42 token is used once
  for `/me` and discarded; we issue our own HS256 JWT in an httpOnly cookie.
  The frontend gates on `GET /me` (cookie is on the API origin).
  The API may be asleep (free hosting): on a network error, 502/503/504 or a
  slow `/me` the app shows `WakeScreen` and polls `GET /health` until it answers.
- **Secrets** only from env (`app/config.py`). Never hardcode; never commit `.env`.
- **Themes.** `classic`, `hacker`, `classic-modern`, `hacker-modern`, `42-intra`, `42-intra-modern` share layout and
  semantic CSS token *names*; only values swap under `[data-theme=...]` in
  `web/src/app/globals.css`. Palettes come from `assets/`.
- **Types.** TypeScript `strict` + `noUncheckedIndexedAccess`; Python type hints.

## assets/ isolation

Materiale / Archivio content lives only in the separate **private** repo
`TioElvis/42-studenti-assets` (`assets/material|archive`), set via `GITHUB_REPO`
and written/read with the server `GITHUB_WRITE_TOKEN`. This repo's `assets/` keeps
only the design references. Never read, download, clone or mirror the content
locally (agents, scripts, backend); the sibling checkout
`~/Projects/42-studenti-assets` holds only the `subject.*.txt` files. The API lists via the Git Trees API (metadata) and proxies bytes
through memory only. Contributions are direct commits to `GITHUB_BRANCH`
(no PRs); same path = update. In Materiale only the uploader (table
`content_uploads`) may replace or delete a file, with no special-user override;
a folder needs every file in it. Uploading to and deleting from the archive are
limited to `GITHUB_SPECIAL_USERS` (42 logins). All enforced server-side.

## Feature changelog (always)

Whenever a new user-facing feature is added, changed or removed, also update
BOTH `assets/archive/subject.en.md` and `assets/archive/subject.it.md` in the
private repo `~/Projects/42-studenti-assets` (the "what the app can do" overview):
edit the matching section in each, keep them in sync, commit there, and do it in
the same piece of work as the feature.

## Roadmap status

- Step 1 La Bacheca: DONE. Step 2 Eventi (official 42 Roma events, cached): DONE.
- Step 3 Club: "Prossimamente" view only (no backend CRUD).
- Step 2.1 (students propose community events): DONE, as Bacheca "sondaggi".
  Keep them separate from official 42 events.

# Arreglo

A Figma and FigJam plugin that turns pattern ideas into full song arrangements, plus the arreglo.ai landing page and its beta signup form.

- `src`, `manifest.json`: the plugin. It calls OpenAI with the user's own API key. There are no accounts or credits.
- `index.html`: the site, including the signup form
- `apps/backend`: the signup API on Vercel (`POST /v1/beta/signup`). It emails each signup and stores nothing.

The unreleased version with accounts and credits is in the git history.

## Plugin

```bash
pnpm install
pnpm build
```

In Figma desktop: Plugins → Development → Import plugin from manifest → `manifest.json`.

The OpenAI model is set in `src/core/api/openai.ts`.

## Signup backend

Vercel needs:

- `RESEND_API_KEY`: a sending-only key
- `SIGNUP_NOTIFY_EMAIL`: where signups go
- `TURNSTILE_SECRET_KEY`
- `SIGNUP_FROM_EMAIL` (optional): a sender on a domain verified in Resend. Without it, Resend's shared test sender is used, which may only deliver to the Resend account's own address.

```bash
cd apps/backend
pnpm install
pnpm dev   # reads apps/backend/.env, serves http://localhost:3000
```

## License

Commercial license, all rights reserved. See `LICENSE`.

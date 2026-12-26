# Spikey frontend

Next.js (App Router) and Tailwind CSS build of the "MVP Screens" page in the Spikey.cc Figma file.
All data comes from `Backend`, so start that first (see its README).

```bash
npm install
npm run dev     # http://localhost:3000
npm run lint
npm run build
```

- `src/app/(marketing)`: landing, features, pricing
- `src/app/(auth)`: login, signup, forgot password
- `src/app/onboarding`: setup questions
- `src/app/(app)`: the product screens and upsell dialogs
- `src/lib/api.ts`: fetch for server components; `src/lib/send.ts`: fetch from the browser
- `src/components`: shared UI; colours are in `src/app/globals.css`

`/api` is forwarded to `API_URL` (default `http://127.0.0.1:4000`). Set it before `npm run build`, because the build stores it.

Known limits are marked `shortcut:` in the code.

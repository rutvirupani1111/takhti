# Takhti

Turn any TV into a notice board you run from your phone. Notes, reminders, photos and drawings at home. Slides, a token number with a chime and the shop's own UPI QR in a shop or clinic. Nothing is installed on the TV: it only needs a web browser.

Live: https://takhti.rutvi-rupani-2024.workers.dev · Demo: https://takhti.rutvi-rupani-2024.workers.dev/demo

## How people use it

1. **Connect a TV.** Open `/tv` in the TV's browser. It shows a 6-digit code and a QR. A signed-in phone types the code (or scans the QR) and the TV joins the board. Codes last 10 minutes and work once.
2. **Home board.** Show a big message, add reminders (the TV chimes when one is due), notes, photos, draw together from several phones, and ask a question whose answer shows large on the TV.
3. **Shop board.** Slides for the menu and offers, a "Now serving" token number with Next and Call again, and a UPI QR made from the owner's own UPI ID. Money goes straight to the shop.
4. **Manage.** One owner, members invited by link, up to 10 TVs per board. Each TV picks what it shows (notes and photos, photos only, slides, token number) and its language.

English, Hindi and Gujarati throughout. The demo gives each visitor a private copy of a sample board that is deleted after 24 hours.

## How it is built

- `src/worker.js`: Cloudflare Worker with the API, sign-in and tenancy. Pages, scripts and images in `public/` are static assets and never run the Worker.
- `src/board-room.js`: one Durable Object per board. It stores the board's content and TV list in its own SQLite storage and holds the live WebSockets of TVs and phones with the hibernation API.
- `src/pair-room.js`: one Durable Object per pairing code.
- `src/hasher.js`: scrypt password hashing in a Durable Object, which has the CPU time that a free-plan Worker request does not.
- Neon Postgres for accounts, sessions, boards, members, invites, rate limits and the daily AI count. Migrations are plain SQL in `migrations/`, additive only. The Worker connects as `takhti_app`, a role that can only read and write these tables.
- `public/js/tv.js` is plain ES5 for old Tizen, webOS and Android TV browsers. It reconnects by itself after the network drops and keeps showing the last board meanwhile.
- Sign-in: email and password (scrypt), HttpOnly SameSite cookies, a custom header plus Origin check on every change, and a recovery code shown once instead of email resets.
- Ask uses Gemini. The question is passed as data, answers are short and child-safe, and each board has a daily limit. Without a key the rest of the app works as usual.

## Deploy

```
npx wrangler@4.20.0 deploy
npx wrangler@4.20.0 secret put DATABASE_URL     # Neon, role takhti_app
npx wrangler@4.20.0 secret put GEMINI_API_KEY
npx wrangler@4.20.0 secret put IP_SALT          # any long random string
```

Apply new migrations with the Neon owner role before deploying code that needs them. When changing anything in `public/js` or `public/css`, raise the version in `src/util.js` (`APP_VERSION`), `public/js/tv.js` (`VERSION`) and the `?v=` of the asset links, so phones and TVs load the new files. Open TVs reload themselves when the version changes.

## Limits per board

10 TVs, 20 people, 50 notes, 30 reminders, 30 slides, 60 photos (each made smaller on the phone first, 1.5 MB at most) and 20 questions a day.

A board can save 600 changes an hour and 4,000 a day (a demo 150 and 400), and one internet address can make about 5,000 changes a day across all boards, so no single board or visitor can use up the free plan's daily limits for everyone else.

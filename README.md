# Takhti

Turn any TV into a notice board you run from your phone. Nothing is installed on the TV: it only needs a web browser.

- Live: https://takhti.rutvi-rupani-2024.workers.dev
- Demo, no sign-up: https://takhti.rutvi-rupani-2024.workers.dev/demo

## Who it is for

- **Families.** The TV in the living room shows today's reminders, notes, family photos and a big message like "Dinner is ready". Grandparents can read it without touching a phone.
- **Shops, clinics and small restaurants.** The menu and offers as slides, a "Now serving" token number with a chime, and the shop's own UPI QR so customers pay the shop directly.
- **Any group that shares a screen**, such as a society office, a tuition class or a workshop. Every family, shop or group signs up and gets its own boards. Nothing is set up for one business.

You need a TV with a web browser (Samsung, LG, a Fire TV Stick, or a laptop plugged into the TV) and a phone. The app works in English, Hindi and Gujarati.

## What it does

**Connect a TV.** Open `/tv` in the TV's browser. It shows 6 numbers and a QR. On the phone, tap Connect a TV and type the numbers, or scan the QR. A code lasts 10 minutes and works once. The TV switches to the board by itself.

**Home board**
- A big message on the TV, from 1 minute to 4 hours or until it is removed.
- Daily reminders. The TV chimes when one is due, and anyone can mark it done for today.
- Notes in any language, with a colour and the name of who wrote it.
- Photos. The phone makes them smaller before sending, to save data.
- Drawing together from several phones at once.
- Ask: type a question such as "masala chai for 4" and a short answer shows in big letters on the TV.

**Shop board**
- Slides with a title, price and a line of text, shown in turn.
- A token number with Next, Call again and Back one. Each call plays a chime on TVs with sound on.
- A UPI QR made from the owner's own UPI ID. Money goes straight to the shop. Takhti never touches it and never sees payments.

**Each TV** picks what it shows (notes and photos, photos only, slides, or the token number), its language and whether it plays sounds. From the phone you can rename a TV, refresh it or remove it.

**People.** Each board has one owner. Family or staff join with an invite link that lasts 7 days. Members can add notes, photos and slides. Only the owner can change settings, invite people or delete the board.

**Account.** Email and password. A recovery code is shown once at sign-up and is the way back in if the password is forgotten (there are no reset emails). The account and every board it owns can be deleted at any time.

**When the internet drops**, the TV keeps showing the last board with a small red Offline sign and connects again by itself.

## How the demo works

Open `/demo` or tap Try the demo. Each visitor gets a private copy of a sample family board, with no sign-up. Nobody else can see it.

- Switch it between Home and Shop or clinic on the banner, and tap Start again to bring back the sample.
- A real TV can be connected to the demo with its code, so the demo also works for trying a TV.
- The demo shows a sample UPI QR, cannot make invite links and has 5 Ask questions a day.
- It is deleted 24 hours after it was opened. Demo boards are never written to the database: they live only in their own Durable Object.

## How it is built

Plain HTML, CSS and JavaScript with no build step and no packages, on the Cloudflare and Neon free plans.

- `public/`: the pages, scripts and images, served as static assets. They never run the Worker.
- `src/worker.js`: a Cloudflare Worker with the API, sign-in and the check that every request only reaches boards its account belongs to.
- `src/board-room.js`: one Durable Object per board, with SQLite storage for the board's content and TV list. It holds the live WebSockets of TVs and phones with the hibernation API, so idle connections do not keep it running.
- `src/pair-room.js`: one Durable Object per TV code.
- `src/hasher.js`: scrypt password hashing in a Durable Object, which has the CPU time a free-plan Worker request does not.
- `src/ai.js`: Ask, using Gemini. The question is sent as data, never as instructions, and answers are short and family-safe. Without a key, or when the free quota runs out, the rest of the app works as usual and Ask says plainly that it is not available.
- Neon Postgres, reached over its HTTPS SQL endpoint with `fetch`: accounts, sessions, boards, members, invites, rate limits and the daily Ask count. The Worker connects as `takhti_app`, a role that can only read and write these tables. Migrations are plain SQL in `migrations/`, and only ever added to.
- `public/js/tv.js` is plain ES5 for old Tizen, webOS and Android TV browsers.

Security in short: scrypt passwords, `__Host-` HttpOnly SameSite cookies, a custom header plus an Origin check on every change, exact id formats, size caps on every request body, and limits per board, per person and per internet address. Another account's board answers 404, never its content.

## Free setup for your own copy

You need Node 18 or newer, a free Cloudflare account and a free Neon project.

1. **Database.** In the Neon SQL editor, as the owner role, run `migrations/001_init.sql`. Create the app role with a long random password:
   ```sql
   CREATE ROLE takhti_app LOGIN PASSWORD 'a-long-random-password';
   ```
   Then run `migrations/002_app_role_grants.sql` and `migrations/003_cleanup_grant_and_indexes.sql`. Copy the connection string for `takhti_app`. This is `DATABASE_URL`.
2. **Address.** In `wrangler.jsonc`, set `name` and `APP_ORIGIN` to your own `workers.dev` address.
3. **Secrets.** Never put these in a file in the repo.
   ```
   npx wrangler@4.20.0 secret put DATABASE_URL     # the takhti_app connection string
   npx wrangler@4.20.0 secret put IP_SALT          # any long random string
   npx wrangler@4.20.0 secret put GEMINI_API_KEY   # optional, a free key from Google AI Studio
   ```
4. **Deploy.**
   ```
   npx wrangler@4.20.0 deploy
   ```
5. Open `/tv` on a TV and `/app` on a phone.

Apply new migrations with the Neon owner role before deploying code that needs them. When anything in `public/js` or `public/css` changes, raise the version in `src/util.js` (`APP_VERSION`), `public/js/tv.js` (`VERSION`) and the `?v=` of the asset links, so phones and TVs load the new files. Open TVs reload themselves when the version changes.

Expired sessions, old rate-limit rows and old Ask counts are cleared now and then during normal use, so no scheduled job is needed.

## Limits

Per board: 10 TVs, 20 people, 50 notes, 30 reminders, 30 slides, 60 photos (1.5 MB each at most) and 20 Ask questions a day.

A board can save 600 changes an hour and 4,000 a day (a demo 150 and 400). One internet address can spend about 5,000 points a day across all boards, where a change costs 1, a TV code 1, a photo 5, a new board 10 and a new demo 30. This stops one board or visitor from using up the free plan's daily limits for everyone else.

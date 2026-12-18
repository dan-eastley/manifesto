# Vercel setup

About 20 minutes, done once. Everything is set in the Vercel and Clerk dashboards. No code changes are needed.

## 1. Import the project
Vercel → **Add New → Project** → import this repo. Use the defaults: Framework **Next.js** and Root directory `/`.
Don't deploy yet; first add the integrations below.

## 2. Database: Neon (Vercel Marketplace)
Project → **Storage → Create Database → Neon (Postgres)** → connect it to this project for all environments.
This sets `DATABASE_URL` (the pooled URL) automatically.
Required: under the store's **Settings → Deployments configuration**, turn on **Preview** (preview branching), so each preview deployment gets its own database branch and never migrates production. See [`ENVIRONMENTS.md`](ENVIRONMENTS.md).

## 3. Auth: Clerk
Add it from **Vercel Marketplace → Clerk**, or create an app at clerk.com and copy the keys.
In the **Clerk dashboard → Configure → User & authentication**:
- **Email**: on. Sign-up with email, and **verify with email code**.
- **Sign-in with email**: use **Email verification code**.
- **Password**: **off**. Turn off phone, username and social logins too; the MVP is email code only.
- Leave bot protection on; the Welcome screen renders the `clerk-captcha` mount point.

## 4. Environment variables
Project → **Settings → Environment Variables**. Apply each one to Production, Preview and Development. Clerk keys may differ per environment once Production has its own Clerk instance (see [`ENVIRONMENTS.md`](ENVIRONMENTS.md)).

| Variable | Required | Value |
|---|---|---|
| `DATABASE_URL` | yes | Set by Neon (step 2) |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | yes | Clerk → API keys |
| `CLERK_SECRET_KEY` | yes | Clerk → API keys |
| `NEXT_PUBLIC_CLERK_SIGN_IN_URL` | yes | `/welcome` |
| `NEXT_PUBLIC_CLERK_SIGN_UP_URL` | yes | `/welcome` |
| `PUSHER_APP_ID`, `PUSHER_KEY`, `PUSHER_SECRET`, `PUSHER_CLUSTER` | optional | Pusher → Channels app → App keys |
| `NEXT_PUBLIC_PUSHER_KEY`, `NEXT_PUBLIC_PUSHER_CLUSTER` | optional | Same key and cluster as above |

Without Pusher the app still works. Partners see each other's changes when they refocus the app, but the live updates and the "is tending this" presence notice are switched off.
If you create a Pusher app, choose **Channels**. Private channels are authorised by `/api/realtime/auth`, so no other Pusher settings are needed.

## 5. Build command (runs migrations)
Project → **Settings → Build & Deployment → Build Command**:
```
npm run db:migrate && npm run build
```
This applies any pending migrations before each build. With Neon preview branching, previews migrate their own branch and never production.

## 6. Deploy
Click **Deploy**, then open the URL. You should land on **Welcome**; sign in with an email code.

## 7. Observability

- **Region**: functions run in `lhr1` (London), set in `vercel.json`, next to the Neon database.
- **Logs**: Project → **Logs**. Every server and browser error is one JSON line. Filter on `client_error` for front-end errors (uncaught errors, unhandled rejections, `console.error`, error boundaries), and `trpc_error` / `request_error` for the server. Hobby keeps logs for a short window, so export or drain them if you need history.
- **Speed Insights**: Project → **Speed Insights** → Enable once. The `<SpeedInsights />` component is already in the root layout.
- **Web Analytics**: Project → **Analytics** (see DECISIONS L-5).

## 8. Seed the demo couple (optional)
1. In Clerk → **Users → Create user**, create two users with real inboxes you control. Copy their `user_…` IDs.
2. Locally, run `vercel env pull .env`. Then add the following to `.env`:
   `SEED_MEMBER_ONE_ID`, `SEED_MEMBER_ONE_EMAIL`, `SEED_MEMBER_TWO_ID`, `SEED_MEMBER_TWO_EMAIL` (names default to Sam and Jo).
3. Run `npm run db:seed`. It is idempotent: re-running replaces the demo manifesto.
4. Sign in as either user and you'll see the Appendix A manifesto, with 8 weeks of check-in history.

## Local development
```
cp .env.example .env    # fill in DATABASE_URL + Clerk keys (a Neon dev branch is ideal)
npm install
npm run db:migrate
npm run dev             # http://localhost:3000
npm test                # services + invariants against in-process Postgres (PGlite)
```

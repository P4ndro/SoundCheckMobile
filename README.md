# Soundcheck

A mobile app for bands: one place for the songs (lyrics with chords), setlists, rehearsals and gigs, goals and the band chat.

Built with a type-safe stack end to end: an Expo (React Native) app talking to a Next.js API over a typed contract, with Postgres underneath.

<p>
  <img src="docs/screenshots/songs.jpg" width="190" alt="Songs list with status filters" />
  <img src="docs/screenshots/setlist.png" width="190" alt="A setlist with running time and song status" />
  <img src="docs/screenshots/calendar.jpg" width="190" alt="Calendar" />
  <img src="docs/screenshots/goal.jpg" width="190" alt="A setlist goal with progress" />
  <img src="docs/screenshots/chat.jpg" width="190" alt="Band chat" />
</p>

## What it does

- **Songs**: lyrics with inline chords (`[Em]like this`), status (idea, rehearsing, ready), key, tempo, tuning, favorites. Stage mode with auto-scroll, and transposing to any key.
- **Setlists**: drag to reorder, running time, export as a PDF to share.
- **Calendar**: gigs, rehearsals and meetings with RSVPs, an attached setlist and local reminders.
- **Goals**: get a setlist to ready, count things, or tick off a checklist.
- **Band chat**: replies, hearts, reminders, polls, and delivery states (sending, not sent, resend). It syncs by change number, so a device never misses or repeats a message.
- **Bands**: invite codes, owner / admin / member roles, hand over ownership, remove members.
- **Interface**: Liquid Glass surfaces on iOS 26 with a clean fallback elsewhere, and haptics.

## How it is built

```mermaid
flowchart LR
  App["Expo app<br/>React Native, TanStack Query"] -- "HTTPS, Zod-validated JSON" --> Route
  subgraph API["Next.js API (Vercel)"]
    Route["Route handler<br/>HTTP only"] --> Service["Service<br/>permissions"] --> Repo["Repository<br/>SQL"]
  end
  Repo --> DB[("Neon Postgres")]
  App -. "sign in" .-> Clerk["Clerk"]
  Route -. "verify token" .-> Clerk
  Shared["packages/shared<br/>Zod schemas and types"] --- App
  Shared --- Route
```

| Layer | Responsibility |
| --- | --- |
| Route handler | Parse and validate the request, call one service function, shape the response. One error format and no caching, in one wrapper. |
| Service | Decide who may do what, through a single permission table. Nobody outside the band gets any data: a band you are not in looks exactly like one that does not exist (404). |
| Repository | The only place with SQL. Writes that must stay consistent are one statement. |

The request and response shapes live in `packages/shared` as Zod schemas, so the app and the API cannot drift apart.

### Decisions worth knowing

- **Client-generated UUIDs** make every create idempotent. A retried request after a bad connection can never produce a duplicate.
- **Chat sync uses per-band change numbers**, handed out by the database in the same statement that writes the message. Devices ask for "everything after N", so clocks do not matter and nothing is skipped.
- **Soft deletes with tombstones**, so deletions sync to every device.
- **Ownership transfer is one SQL statement** that swaps two roles, so a band can never have two owners or none, even when requests race.
- **Writes are rate limited** per client address, counted atomically in the database so the limit holds across serverless instances.
- **Secrets stay on the server.** The app only holds public values; the dev sign-in mode refuses to start in production.
- **Cached reads**: the query cache is saved on the phone and versioned, so screens open instantly and a changed data shape never loads stale.

## Stack

TypeScript everywhere. App: Expo SDK 58, React Native, expo-router, Reanimated, TanStack Query. API: Next.js, Drizzle ORM, Zod. Database: Neon Postgres. Auth: Clerk (Google and Apple). Hosting: Vercel, with app updates through EAS Update. Monorepo with npm workspaces.

## Run it

Requirements: Node 22, a Neon database, a Clerk application.

```bash
npm install
cp apps/web/.env.example apps/web/.env       # fill in the values
cp apps/mobile/.env.example apps/mobile/.env # public values only
npm run db:migrate -w web
npm run dev -w web                            # API
npm start -w mobile                           # app, open with Expo Go
```

Optional demo data for a band called "Magistros": `npm run db:seed-songs -w web` then `npm run db:seed-demo -w web`.

## Tests and checks

```bash
npm run typecheck -w web
npm run typecheck -w mobile
npm test -w web                  # unit tests: schemas, permissions, chords, validation
```

Integration tests run against a real Postgres and prove the permission rules, chat sync, polls and ownership transfer. They are skipped unless pointed at a throwaway database branch:

```bash
TEST_DATABASE_URL="<a Neon test branch>" npm run test:integration -w web
```

Every pull request runs the typechecks and unit tests in GitHub Actions.

## Repository layout

```
apps/web         Next.js API, database schema and migrations
apps/mobile      Expo app
packages/shared  Zod schemas and types used by both
```

## Roadmap

Remote push notifications and Apple sign-in in production (need an Apple Developer account), availability polls on events, photos and audio in chat, account deletion.

# Fridge Door

Shared family to-dos, grocery lists and fridge inventory, built as one Expo app for iOS and the web. See [PRD.md](PRD.md) for the product plan.

**Status:** sign-in, households, invites and roles (M0), shopping lists (M1), to-dos (M2) and the fridge (M3, without barcode scanning or expiry alerts yet) are done.

**Live web app:** https://preetika-sharma.github.io/fridge-door/ (deployed from `main` by GitHub Actions).

## Stack

- **App:** Expo SDK 58 + Expo Router (`src/app/`), TypeScript
- **Backend:** Supabase (Postgres + Auth + Realtime), schema in `supabase/migrations/`
- **Auth (free phase):** Google + email magic link. Sign in with Apple comes in M6.

```
src/
  app/                 routes (every file is a screen)
    (tabs)/            Home, To-dos, Shopping, Fridge, Household
    sign-in.tsx        Google + email link
    auth-callback.tsx  landing page for sign-in redirects
    onboarding.tsx     create or join your first household
    join/[code].tsx    invite links
    item/[id].tsx      edit a shopping item
    fridge-item/[id].tsx  edit a fridge item (expiry, used up, tossed)
    stock-up.tsx       after shopping: move bought items into the fridge
    task/[id].tsx      edit a task (assignee, due date, repeat)
    approvals.tsx      approve kids' additions
    lists.tsx          create/rename/delete lists
    dev.tsx            dev-only screen gallery with sample data (/dev)
    invite.tsx, profile.tsx, new-household.tsx   (modals)
  components/          shared UI (rows, pills, checkboxes, date picker)
  lib/                 supabase client, auth + household state, live queries, theme
supabase/migrations/   SQL: tables, row-level security, RPCs
```

## One-time setup (all free)

### 1. Create a Supabase project
1. Sign up at [supabase.com](https://supabase.com) and create a new project (free tier).
2. Open **SQL Editor** and run each file in `supabase/migrations/` in order (0001, 0002, 0003…).

### 2. Configure auth URLs
In Supabase, go to **Authentication → URL Configuration**:
- **Site URL:** `http://localhost:8081`
- **Redirect URLs** (add each one):
  - `http://localhost:8081/**`, for the web app in development
  - `https://preetika-sharma.github.io/fridge-door/**`, for the hosted web app
  - `exp://**`, for Expo Go on your iPhone
  - `fridgedoor://**`, for future native builds

Email sign-in links work out of the box. Supabase's built-in email sender only allows a few emails per hour. That's fine for testing, but before the family starts using the app, set up a free SMTP provider (e.g., Resend) under **Authentication → Emails → SMTP**.

### 3. Turn on Google sign-in
1. In [Google Cloud Console](https://console.cloud.google.com/), create a project, then go to **APIs & Services → Credentials → Create credentials → OAuth client ID** and choose type **Web application**.
2. Under **Authorized redirect URIs**, add `https://<your-project-ref>.supabase.co/auth/v1/callback`.
3. Copy the client ID and secret into Supabase under **Authentication → Providers → Google**, and enable it.

### 4. Connect the app
```bash
cp .env.example .env
```
Fill in `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` from Supabase under **Project Settings → API**.

## Running

```bash
npm install
```

**Web:**
```bash
npm run web
```

**iPhone (Expo Go):** sign in to the same Expo account in Expo Go and on the Mac (`npx expo login`). Start the server with the Mac's network *name*, not its IP, because Supabase rejects sign-in return addresses that contain a raw IP:
```bash
REACT_NATIVE_PACKAGER_HOSTNAME="$(scutil --get LocalHostName).local" npm start
```
Then on the iPhone (same Wi-Fi), open `exp://<YourMac>.local:8081` in Safari and choose **Open in Expo Go**.

**Checks:**
```bash
npm run typecheck
```
```bash
npm run lint
```

## Hosting (GitHub Pages)

`.github/workflows/deploy-web.yml` builds the web app on every push to `main` and publishes it to GitHub Pages under `/<repo-name>/`. It reads `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` from the repo's **Settings → Secrets and variables → Actions → Variables**.

## Roles (enforced in the database)

| | Admin | Adult | Kid |
|---|---|---|---|
| See household and members | ✓ | ✓ | ✓ |
| Invite adults and kids | ✓ | ✓ | |
| Invite admins, change roles, remove members | ✓ | | |
| Rename household | ✓ | | |
| Add grocery items / tasks | ✓ | ✓ | as *pending*, until an adult approves |
| Check off grocery items | ✓ | ✓ | |
| Check off tasks | ✓ (any) | ✓ (any) | only tasks assigned to them |
| Set task priority | ✓ | ✓ | |
| Edit, delete, manage lists | ✓ | ✓ | |
| Add / edit fridge items | ✓ | ✓ | |
| Mark fridge items used up or tossed | ✓ | ✓ | ✓ (adults see it under Kid activity and can undo) |

A household always keeps at least one admin, so the last admin has to promote someone else before they can leave. Invite codes are 6 characters, single use, and expire after 7 days.

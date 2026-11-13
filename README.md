# Fridge Door

Shared family to-dos, grocery lists and fridge inventory, built as one Expo app for iOS and the web. See [PRD.md](PRD.md) for the product plan.

**Status:** M0 (foundation) is done: sign-in, households, invites, roles and members. To-dos, Grocery and Fridge are placeholder tabs for now.

## Stack

- **App:** Expo SDK 58 + Expo Router (`src/app/`), TypeScript
- **Backend:** Supabase (Postgres + Auth + Realtime), schema in `supabase/migrations/`
- **Auth (free phase):** Google + email magic link. Sign in with Apple comes in M6.

```
src/
  app/                 routes (every file is a screen)
    (tabs)/            Home, To-dos, Grocery, Fridge, Household
    sign-in.tsx        Google + email link
    auth-callback.tsx  landing page for sign-in redirects
    onboarding.tsx     create or join your first household
    join/[code].tsx    invite links
    invite.tsx, profile.tsx, new-household.tsx   (modals)
  components/          shared UI (sticky notes, buttons, forms)
  lib/                 supabase client, auth + household state, theme
supabase/migrations/   SQL: tables, row-level security, RPCs
```

## One-time setup (all free)

### 1. Create a Supabase project
1. Sign up at [supabase.com](https://supabase.com) and create a new project (free tier).
2. Open **SQL Editor**, paste the contents of `supabase/migrations/0001_foundation.sql`, and click **Run**.

### 2. Configure auth URLs
In Supabase, go to **Authentication → URL Configuration**:
- **Site URL:** `http://localhost:8081`
- **Redirect URLs** (add each one):
  - `http://localhost:8081/**`, for the web app in development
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

**iPhone:** install **Expo Go** from the App Store, then run the command below and scan the QR code with the Camera app. Your phone and Mac must be on the same Wi-Fi.
```bash
npm start
```

**Checks:**
```bash
npm run typecheck
```

## Roles (enforced in the database)

| | Admin | Adult | Kid |
|---|---|---|---|
| See household and members | ✓ | ✓ | ✓ |
| Invite adults and kids | ✓ | ✓ | |
| Invite admins, change roles, remove members | ✓ | | |
| Rename household | ✓ | | |

A household always keeps at least one admin, so the last admin has to promote someone else before they can leave. Invite codes are 6 characters, single use, and expire after 7 days.

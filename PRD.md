# Fridge Door — Product Requirements Document

**Version:** 0.1 (draft) · **Date:** 2026-11-02 · **Owner:** Preetika

## 1. Overview

Fridge Door is a shared household organizer: everything that used to live on the fridge door (chore lists, the grocery list, notes about what's in the fridge) in one app that every family member sees in real time. It runs as a native iOS app and as a web app from a single codebase.

**Rollout strategy:** built for our own family first, but architected so other families can sign up later (multi-household, real auth, no hard-coded family data).

## 2. Goals & Non-goals

### Goals (v1)
- One shared place for the family's **to-dos**, **grocery lists**, and **fridge inventory**.
- Changes appear on everyone's device within seconds.
- Kids can participate safely with limited permissions.
- Reduce food waste by surfacing items that are about to expire.
- Works on iPhone (App Store / TestFlight) and in any modern browser.

### Non-goals (v1)
- Shared calendars (planned for v2).
- Offline editing (v1 is online-only; see §8).
- Meal planning, recipes, budgeting, price tracking.
- Android-specific polish. Expo makes Android possible later, but it isn't tested in v1.
- Monetization.

## 3. Users & Roles

| Role | Who | Permissions |
|---|---|---|
| **Admin** | The person who created the household; can promote other adults to Admin | Everything an Adult can do, plus manage members, roles, and household settings, and delete the household |
| **Adult** | Parents and other grown-ups | Create, edit, and delete lists, tasks, items, and inventory; approve kid requests |
| **Kid** | Children | See shared lists; check off **tasks assigned to them**; **add** grocery items and tasks, which stay *pending* until an Adult approves them; mark fridge items **"used it up"** directly (Adults are notified and can undo); **cannot delete** anything |

- A user can belong to **multiple households** (e.g., our home and the grandparents' home) and switch between them.
- Roles are per household. Someone can be an Adult in one household and a Kid in another.
- People join by **invite link or 6-character code**. The inviter picks the role.

## 4. Platforms & Tech Stack

| Layer | Choice | Notes |
|---|---|---|
| App | **Expo (React Native) + TypeScript** | One codebase for iOS and web (React Native Web); Expo Router for navigation |
| Backend | **Supabase** | Postgres, Auth, Realtime, Edge Functions, cron |
| Auth | **Sign in with Apple, Google, and email magic link** | Apple's rules require Sign in with Apple when Google sign-in is offered |
| Security | Postgres **Row-Level Security** | Every table is scoped to household membership and role |
| Push notifications | **Expo Notifications** (APNs) | Web: in-app notifications only in v1 |
| Barcode lookup | Device camera (expo-camera) + **Open Food Facts** API | Free product database; manual entry fallback |
| Hosting (web) | Vercel or Netlify (static Expo web export) | |
| iOS distribution | TestFlight first, App Store later | Requires a paid Apple Developer account; see §4.1 |

### 4.1 Free build phase (before publishing)
We'll build and use the app at **$0** until it's ready to publish:

| | Free phase | After the $99/yr Apple Developer account |
|---|---|---|
| **Family uses it via** | The **web app** in any browser (on iPhone, "Add to Home Screen" so it opens like an app) | Native iOS app via TestFlight, then the App Store |
| **Developer testing on iPhone** | **Expo Go** (free app) on your own phone | Development builds and TestFlight |
| **Sign-in** | Google + email link | Add Sign in with Apple |
| **Notifications** | In-app notifications plus **email** (due tasks, expiry digest, kid activity summary) | Native iOS push notifications |
| **Hosting** | Supabase free tier + Vercel/Netlify free tier | Same (free tiers cover a family easily) |

All features are built in the free phase. Switching to the paid account later mostly means turning on native push and Sign in with Apple, then submitting the app. No rewrite is needed.

## 5. Features

### 5.1 Households & Onboarding
- Sign up or sign in with Apple, Google, or email link.
- First run: **create a household** (name, optional color or emoji) or **join one** with a code or link.
- Household switcher (for users in more than one household).
- Members screen: name, avatar or color, role. Admins can change roles and remove members.
- Each member has a **personal color** that is used everywhere for assignment chips and sticky notes.

### 5.2 To-dos
- **Multiple named lists** per household (e.g., "House", "Weekend", "Packing").
- Task fields: title, notes, **assignee** (one member or unassigned), **due date/time**, **recurrence**, completed by and completed at.
- **Recurrence:** daily, weekly (pick days), monthly (day of month), every N days. Completing a recurring task automatically creates the next occurrence.
- **Reminders:** push notification to the assignee at the due time (or to all Adults if the task is unassigned). Optional "remind me X before" setting.
- Views: by list; **"My tasks"** (assigned to me, across lists); **"Today / Overdue"**.
- Kid behavior: can check off tasks assigned to them. Tasks a kid creates are marked **Pending** until an Adult approves or rejects them.

#### 5.2.1 Priority *(added 2026-11-29)*
- Every task has a priority: **Urgent**, **High**, **Medium**, **Low**, or **none** (the default).
- The four levels are fixed for everyone (not customizable per household), each with its own color, shown as a colored flag on the task row.
- Set it in the task editor; quick-add stays fast (new tasks start with no priority).
- **Sort order:** due date first (overdue and soonest at the top, undated last), then priority within the same date (Urgent → Low → none), then oldest first.
- Kids see priorities but can't change them (kids can't edit tasks).

#### 5.2.2 "New for you" badge *(added 2026-11-29)*
- The **To-dos** tab in the bottom bar shows a red number badge: how many tasks assigned to me I haven't looked at yet.
- A task counts as **new for me** when it's assigned to me and I haven't opened it since, and it got there by:
  - someone else creating it with me as the assignee,
  - someone else changing an existing task's assignee to me, or
  - a repeating chore assigned to me coming back (the next occurrence after completion).
- Tasks I create for myself, or assign to myself, never count.
- **Clearing:** per task. A task stops being new when I tap it. Until then it shows a small dot in the list, so I can spot which ones are new.
- Kids get the badge too, for tasks assigned to them.
- Completed tasks never count. The badge updates live (no refresh needed).

### 5.3 Shopping Lists (originally "Grocery Lists")
- **Multiple stores / lists** per household (e.g., "Costco", "Trader Joe's", "Anywhere").
- Item fields: name, **quantity + unit** (e.g., "2 lbs"), **note** ("the organic one"), category, added by.
- **Auto-categorization by aisle** (Produce, Dairy, Meat & Seafood, Bakery, Frozen, Pantry, Snacks, Beverages, Household, Personal Care, Other). This uses a built-in keyword dictionary plus a per-household memory: if you move "oat milk" to Dairy once, it stays there.
- Items are grouped by category while shopping. Checked items move to a collapsible "In cart" section.
- Real-time sync: other people see check-offs live.
- **Autocomplete** from items the household has bought before.
- "Clear checked items" action (Adults).
- **Grocery → Fridge flow:** checking off an item (or tapping "Done shopping") shows a prompt: *"Add 6 checked items to the fridge?"* with per-item toggles and suggested expiry dates.
- Kid behavior: can add items, which show as **Pending** with a badge until an Adult approves them. Kids can't delete items or clear the list.

### 5.4 Fridge Inventory
- One inventory per household. Item fields: name, quantity, **expiry date** (optional), added date, added by, category, barcode (optional).
- **Add items three ways:** manual entry, **barcode scan** (looks up the product name and category from Open Food Facts; falls back to manual), or from the grocery list via the flow above.
- **Suggested expiry dates** based on category defaults (e.g., milk 7 days, berries 4 days), always editable.
- Sorted by soonest expiry by default. Items are color-coded: **green** (fresh), **amber** (expiring within 2 days), **red** (expired).
- **Expiry alerts:** a daily digest push at a household-chosen time (default 9am), e.g., *"3 items expire in the next 2 days: yogurt, spinach, chicken."* Sent to Adults only.
- **"Used it up"** action: removes the item and offers *"Add to grocery list?"*. "Tossed" is tracked separately (it lays groundwork for future waste stats).
- Kid behavior: kids can mark items **"used it up"** directly, with no approval needed. Each one is logged in the Adults' **Kid activity** feed with a one-tap **Undo**, and is included in a summary push to Adults (e.g., *"Maya marked 2 items used up today: milk, yogurt. Tap to review."*). Kids can't edit or delete other inventory items.

### 5.5 Approvals Inbox (Adults)
- One place for Adults to review all pending kid requests (tasks, grocery items) with approve/reject buttons.
- **Kid activity** tab: actions kids took directly (e.g., fridge items marked used up), each with an **Undo** for 7 days.
- Badge count on the tab. Optional push to Adults when a kid adds something.

### 5.6 Notifications summary
| Event | Who gets it |
|---|---|
| Task due / reminder | Assignee (all Adults if unassigned) |
| Task assigned to you | Assignee |
| Fridge expiry digest | Adults only |
| Kid request pending | Adults (can be turned off) |
| Kid activity summary (e.g., fridge items used up) | Adults, batched into one push per day (can be turned off) |

Each user can toggle every notification type in Settings.

## 6. Design Direction

**Minimal and clean with small, meaningful pops of color (Todoist-style).** *(Updated 2026-11: sticky notes dropped.)*
- Base: white/near-black backgrounds, system font, grouped lists, lots of whitespace.
- One warm accent color for buttons, check-offs, selected pills and the active tab.
- **Color is meaningful, not decorative:** due dates (red overdue, green today, orange tomorrow, purple this week), priority flags, list and aisle dots, member colors on assignments, fridge freshness (red/orange/green).
- Full light and dark mode support.
- Large tap targets and clear icons so younger kids can use it.

### Navigation (bottom tab bar)
1. **Home**: today, my tasks, shopping, expiring soon, approvals
2. **To-dos** (with the "new for you" badge)
3. **Shopping** *(renamed from Grocery, 2026-11-29: lists aren't only groceries)*
4. **Fridge**
5. **Household**: members, invites, profile, household switcher

## 7. Data Model (initial sketch)

```
profiles           (id → auth.users, display_name, avatar_url, color)
households         (id, name, emoji, color, expiry_digest_time, created_by)
memberships        (household_id, user_id, role: admin|adult|kid, joined_at)
invites            (id, household_id, code, role, created_by, expires_at, used_by)

todo_lists         (id, household_id, name, color, sort_order)
tasks              (id, list_id, household_id, title, notes, assignee_id,
                    due_at, remind_before_min, recurrence_rule, status: pending|open|done,
                    created_by, completed_by, completed_at)

grocery_lists      (id, household_id, name/store, color, sort_order)
grocery_items      (id, list_id, household_id, name, quantity, unit, note, category,
                    status: pending|open|checked, created_by, checked_by, checked_at)
category_memory    (household_id, item_name_normalized, category)

inventory_items    (id, household_id, name, quantity, unit, category, barcode,
                    expires_on, status: active|used|tossed|pending, added_by, added_at)

push_tokens        (user_id, token, platform)
notification_prefs (user_id, household_id, type, enabled)
```

All tables carry `household_id` and are protected by RLS: you can only read or write rows in households you belong to, kids' writes are limited by policy, and kids can't delete anything.

## 8. Non-functional Requirements
- **Real-time:** changes visible on other devices within about 2 seconds (Supabase Realtime).
- **Online-only v1:** a clear "You're offline" banner; recently loaded data stays visible read-only; edits are disabled while offline. *(Offline-first is a top candidate for v1.x, since grocery stores often have weak signal.)*
- **Security & privacy:** RLS on every table; no data shared across households; account deletion supported (App Store requirement).
- **Performance:** app opens to the Home dashboard in under 2 seconds on a recent iPhone.
- **Accessibility:** Dynamic Type, VoiceOver labels, sufficient color contrast. Color is never the only signal (expiry states also have text labels).

## 9. Milestones

| # | Milestone | Scope |
|---|---|---|
| M0 | Foundation | Expo project, Supabase project, schema + RLS, auth (Apple/Google/email), households, invites, roles |
| M1 | Grocery | Multiple lists, items, categories, real-time sync, kid pending flow |
| M2 | To-dos | Lists, assignment, due dates, recurrence, "My tasks", reminders (push) |
| M3 | Fridge | Inventory, expiry colors, barcode scan, grocery → fridge flow, daily digest |
| M4 | Home & polish | Sticky-note dashboard, approvals inbox, notification settings, dark mode, web layout |
| M5 | Ship to family (free) | Web deploy, family onboarding, feedback round |
| M6 | Go native (paid) | Apple Developer account, Sign in with Apple, native push, TestFlight → App Store |

### 9.1 Status and prioritized backlog *(as of 2026-11-29)*

**Shipped:** M0; M1 (as "Shopping"); M2 except reminders; M3 core (inventory, freshness colors, suggested expiry, used up/tossed, shopping → fridge, Kid activity with Undo; waiting on its database update + deploy); web deploy to GitHub Pages.

| Priority | Item | Why this order |
|---|---|---|
| **P0** | Finish M3 core: run fridge SQL, deploy | Already built; just needs to go live |
| **P1** | "New for you" badge on To-dos (§5.2.2) | Makes assigning work to each other actually useful; needs a small database change |
| **P1** | Task priority (§5.2.1) | Small, self-contained; pairs naturally with the badge work |
| **P2** | Family onboarding (Google test users, invites, email sending service) | Real use surfaces the right next fixes |
| **P2** | ~~"Delete household" for the last admin~~ ✅ Done: admins can delete a household (everything in it goes too); the only member sees Delete instead of Leave | Small gap in M0 |
| **P3** | Barcode scanning (fridge) | Nice speed-up; needs camera work on web and iPhone |
| **P3** | Daily expiry alert + due-task reminders (email for now) | Needs an email service and a scheduled job |
| **P4** | Offline-first (shopping with weak signal) | Larger change to how data syncs |
| **Later** | Shared calendar, M6 native app | Per §10 and §4.1 |

## 10. Future (v2+)
- **Shared calendar** (with Apple/Google Calendar sync)
- Offline-first sync
- Meal planning ("what can I make with what's in the fridge?")
- Waste and usage stats
- Android release; web push notifications
- Public launch: onboarding polish, App Store listing, privacy policy, possible premium tier

## 11. Decisions Log
1. **Kids and fridge:** kids can mark items "used it up" directly; Adults get a summary and can undo (§5.4).
2. **App name:** "Fridge Door" is final.
3. **Apple Developer account:** not yet. We build in a free phase first and add the account at publish time (§4.1, M6).
4. **Expiry alert recipients:** Adults only.
5. **Design:** minimal, Todoist-style color; sticky notes dropped (2026-11).
6. **"Grocery" renamed "Shopping"** in the app (2026-11-29).
7. **Task priority:** fixed 4 levels (Urgent/High/Medium/Low) + none; sorted by due date first, then priority (2026-11-29).
8. **"New for you" badge:** counts tasks assigned to me by others, reassigned to me, and repeating chores coming back; clears per task when tapped (2026-11-29).

## 12. Open Questions
None right now.

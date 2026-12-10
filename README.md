# Post Creator · Carey Creative

Build Instagram and Facebook ad mockups, then send clients a review link where they can comment, ask for changes, or approve.

A sister app to [CC OS](https://os.carey-creative.com). It has its own code and site, and signs in with CC OS accounts. It replaces the earlier Lovable "Carousel Mockup" app.

## What it does

- **Placements:** Instagram feed carousel (4:5, up to 10 slides), Instagram feed single (4:5), Instagram Stories (9:16, image or video), Instagram Reels (9:16, image or video), Facebook feed square (1:1) and Facebook feed portrait (4:5).
- **Builder:** upload and drag to reorder slides, write the copy (or have AI write 3 options from a brief), pick a CTA button, and set the handle, avatar and location. Campaign notes are private unless you choose to show them to the client.
- **Live preview** in the platform's own look, with PNG export of the current slide or a .zip of every slide.
- **Client review link** (`/p/:id`). No login is needed. Clients can approve, request changes or comment, on the whole post or on one slide. Approving or requesting changes updates the post's status.
- **My posts:** every mockup with its status (Draft, In review, Changes requested, Approved), the count of open comments, search, duplicate and delete.

Styled with the Carey Creative Design System: Satoshi, cream and ink, orange primary and indigo secondary.

## Who can use it

Post Creator signs in with **CC OS accounts**, using the same email and password. Only people with the **admin** or **team** role in CC OS get in, and they all share one library of mockups. Clients don't need an account. They only open review links (`/p/:id`).

## Run it

```bash
npm install
npm run dev
```

With no Supabase settings, the app runs in **local demo mode**. Posts and feedback are saved in this browser only, and AI copy is off.

## Set it up

1. **Database:** run `supabase/cc-os-post-creator.sql` once in the CC OS Supabase SQL editor. It adds `pc_` tables, the staff check (`pc_is_staff`, which reads CC OS `user_roles`), the review-link functions and a public `post-creator-media` storage bucket. It doesn't change any CC OS table, and it's safe to run again.
2. **Env:** copy `.env.example` to `.env`. Use the CC OS project URL and its publishable (anon) key, which is the same one the CC OS app uses.
3. **Host:** deploy to Vercel. It runs the Vite build and the `api/generate-copy` function. Set `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` and `ANTHROPIC_API_KEY` in the project settings. `vercel.json` sends every non-API path to `index.html`, so review links work.
4. **Optional Google button:** CC OS's Google sign-in goes through Lovable, which only works on the CC OS site. To offer Google here, turn on Google directly on the CC OS Supabase project, add this site to its redirect URLs, and set `VITE_ENABLE_GOOGLE=true`.

## How it connects to CC OS

- **Shared sign-in and roles:** Post Creator uses the CC OS user accounts and the admin and team roles.
- **Own tables:** everything Post Creator stores is in `pc_` tables, so it never touches CC OS data.
- **Loose client link:** `pc_posts.client_id` can hold a CC OS client id for a future client picker or a link from a CC OS task. It's not a foreign key, so neither app depends on the other.
- **Header link:** the header links back to CC OS.

## Structure

```
src/lib/formats.ts        placement specs (size, fields, chrome)
src/lib/store.ts          data layer (CC OS Supabase pc_ tables, or IndexedDB in local demo mode)
src/lib/auth.tsx          CC OS sign-in + admin/team check
src/components/previews/  Instagram feed, Instagram Stories/Reels and Facebook feed chrome
src/routes/               Home, Builder (create/edit), MyPosts, Review (client link)
api/generate-copy.ts      AI copy (Vercel function, staff-only)
supabase/                 SQL script to run in the CC OS database
```

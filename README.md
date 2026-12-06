# Post Creator · Carey Creative

Build Instagram and Facebook ad mockups, then send clients a review link where they can comment, ask for changes, or approve.

A sister app to [CC OS](https://os.carey-creative.com). It runs on its own and has its own database. It replaces the earlier Lovable "Carousel Mockup" app.

## What it does

- **Placements:** Instagram feed carousel (4:5, up to 10 slides), Instagram feed single (4:5), Instagram Stories (9:16, image or video), Instagram Reels (9:16, image or video), Facebook feed square (1:1) and Facebook feed portrait (4:5).
- **Builder:** upload and drag to reorder slides, write the copy (or have AI write 3 options from a brief), pick a CTA button, and set the handle, avatar and location. Campaign notes are private unless you choose to show them to the client.
- **Live preview** in the platform's own look, with PNG export of the current slide or a .zip of every slide.
- **Client review link** (`/p/:id`). No login is needed. Clients can approve, request changes or comment, on the whole post or on one slide. Approving or requesting changes updates the post's status.
- **My posts:** every mockup with its status (Draft, In review, Changes requested, Approved), the count of open comments, search, duplicate and delete.

Styled with the Carey Creative Design System: Satoshi, cream and ink, orange primary and indigo secondary.

## Run it

```bash
npm install
npm run dev
```

With no Supabase settings, the app runs in **local demo mode**. Posts and feedback are saved in this browser only, and AI copy is off.

## Connect a backend (Supabase)

1. Create a **new** Supabase project for this app. Keep it separate from the CC OS project.
2. Run `supabase/migrations/20261206000000_init.sql` in the SQL editor, or use `supabase db push`. It creates `posts`, `post_feedback`, the `posts_with_counts` view, the share and feedback functions, and a public `post-media` storage bucket.
3. Under Authentication → Providers, turn on **Google**. Add your site URL (and `http://localhost:5173`) to the redirect URLs.
4. Copy `.env.example` to `.env` and fill in `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
5. AI copy: `supabase functions deploy generate-copy`, then `supabase secrets set ANTHROPIC_API_KEY=...`.

## Deploy

This is a static Vite app (`npm run build` → `dist/`). Point Vercel, Netlify or Cloudflare Pages at the repo. `vercel.json` and `public/_redirects` send every path to `index.html`, so links like `/p/:id` work. Set the same `VITE_*` variables on the host.

## How it could connect to CC OS (not wired up yet)

The apps stay separate on purpose. Some options for later:

- **Link out (done):** the header links to CC OS.
- **Loose reference:** `posts.cc_os_ref` can hold a CC OS client or task id, so a CC OS task can link to `/p/:id` and the other way round. It's not a foreign key, so neither app depends on the other.
- **Read-only client list:** CC OS could expose a small read-only endpoint with client names, handles and brand colors, and the Account section could offer a client picker.
- **Status back to CC OS:** when a client approves, an edge function could call the CC OS connector to comment on the linked task.

## Structure

```
src/lib/formats.ts        placement specs (size, fields, chrome)
src/lib/store.ts          data layer (Supabase, or IndexedDB in local demo mode)
src/components/previews/  Instagram feed, Instagram Stories/Reels and Facebook feed chrome
src/routes/               Home, Builder (create/edit), MyPosts, Review (client link)
supabase/                 SQL migration and the generate-copy edge function
```

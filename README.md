# XtraReply

Fast, real-time customer support quick-reply template desk built with React 19, TypeScript, Vite, Tailwind CSS v4, GSAP, and optional Supabase Realtime sync.

> **Want to understand the code, tech stack, data flow, and file structure?** Read [ARCHITECTURE.md](./ARCHITECTURE.md).

## Key Features
- **Instant Live Publishing:** Any agent can add a template and it goes live immediately with `"Added by: <Agent Name>"`.
- **Active Customer Context Auto-Fill:** Enter customer `{Name}`, `{Order_ID}`, and `{Amount}` once per chat for 1-click auto-filled copying (`{Agent_Name}` and `{Today_Date}` fill automatically).
- **Smart Hinglish/English Intent Search:** Type natural phrases like `"parcel tuta hai"` or `"paise kab wapas"` alongside `/shortcodes` and `Ctrl+K` / `↑↓` / `Enter` keyboard speed.
- **My Favorites ⭐ vs Team Pinned:** Personal per-agent favorites alongside shared team-pinned quick replies.
- **Template Edit History:** Tracks who changed what with 1-click version restore.
- **Live Team Notice Strip:** Team Leads can broadcast instant alerts (`Warning`, `Announcement`, `Sale/Coupon`) to all agents.
- **Installable Desktop App (PWA):** Works as a standalone desktop window with offline shell & local template support.
- **Multi-Reply Combiner, Compact Side-by-Side Mode, CSV/JSON Bulk Import & JSON Backup.**

## Local Development
```bash
npm install
npm run dev
```

## Production Build
```bash
npm run build
```

## Free Deployment (Netlify or Vercel)
1. Push this repository to GitHub (or deploy `dist/` directly via Netlify Drop).
2. Configure environment variables in Netlify / Vercel:
   - `VITE_TEAM_PASSCODE` (default: `xtrareply2026`)
   - `VITE_ADMIN_PIN` (default: `2468`)
   - `VITE_SUPABASE_URL` & `VITE_SUPABASE_ANON_KEY` *(optional, for cross-device real-time sync)*

## Enable Free Multi-Agent Real-Time Sync (Supabase)
1. Create a free project on [Supabase](https://supabase.com).
2. Open **SQL Editor → New Query** and run `supabase/schema.sql`.
3. Add **Project URL** and **anon public key** from **Project Settings → API** to `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (or save them inside **Insights → Cloud Sync** as Team Lead Admin).

# XtraReply — Architecture & Developer Guide

This document explains **everything under the hood** of **XtraReply**: the tech stack, complete file structure, data flow, core workflows, database schema, animation patterns, and deployment setup—written so both learners and future developers can understand and extend the project quickly.

---

## 1. Tech Stack & Why Each Tool Was Chosen

| Layer | Technology / Package | Version (`package.json`) | Why It Is Used |
| :--- | :--- | :--- | :--- |
| **UI Framework** | React + React DOM | `^19.0.0` | Component-based reactive UI with fast memoized rendering (`useMemo`). |
| **Language** | TypeScript | `~5.7.2` | Strict type safety across templates, categories, notices, and store actions. |
| **Build Tool** | Vite + `@vitejs/plugin-react` | `^6.2.0` / `^4.3.4` | Instant Hot Module Replacement (HMR) in dev and chunked ES2020 production builds. |
| **Rollup Override** | `@rollup/wasm-node` (via `overrides`) | `4.x` | Replaces native `.node` Rollup binary with WebAssembly so `vite` & `vite build` run even on Windows machines with Application Control restrictions. |
| **Styling** | Tailwind CSS + `@tailwindcss/vite` | `^4.0.9` | Utility-first styling, zero-config Vite v4 plugin, custom typography (`Plus Jakarta Sans`, `Inter`, `JetBrains Mono`). |
| **Animations** | GSAP (`gsap`) | `^3.15.1` | Smooth entrance staggers, floating login chat bubbles, elastic error shakes, and copy micro-animations. |
| **Icons** | `lucide-react` | `^0.475.0` | Lightweight, crisp SVG icon set. |
| **Cloud Backend (Optional)** | `@supabase/supabase-js` | `^2.49.1` | PostgreSQL storage, Row Level Security (RLS), and real-time `postgres_changes` WebSocket sync across multiple agents/devices. |
| **Offline / Desktop App** | PWA (`manifest.webmanifest` + `sw.js`) | Web Standard | Lets agents install XtraReply as a standalone desktop window and use cached templates offline. |

---

## 2. Project File Structure

```text
xtrareply/
├── .env.example                    # Template for team passcodes & optional Supabase keys
├── .gitignore                      # Ignores node_modules, dist, .env files, logs
├── index.html                      # Entry HTML, Google Fonts, PWA manifest & theme-color
├── netlify.toml                    # Netlify build command + SPA redirect (/* -> /index.html)
├── vercel.json                     # Vercel SPA rewrite rule
├── package.json                    # Dependencies, scripts, and Rollup WASM override
├── tsconfig.json                   # Strict TypeScript compiler options
├── vite.config.ts                  # Vite plugins (React + Tailwind) and manual vendor chunks
├── README.md                       # Quick-start & deployment instructions
├── ARCHITECTURE.md                 # This full technical & learning guide
│
├── public/
│   ├── icon.svg                    # XtraReply vector app icon
│   ├── manifest.webmanifest        # PWA metadata (name, standalone display, icons)
│   └── sw.js                       # Production Service Worker (network-first + shell/asset cache)
│
├── supabase/
│   └── schema.sql                  # PostgreSQL tables, indexes, RLS policies, Realtime setup
│
└── src/
    ├── main.tsx                    # React root mount + production Service Worker registration
    ├── index.css                   # Tailwind import, base font rules, custom scrollbars
    ├── vite-env.d.ts               # Vite client types (`import.meta.env`)
    ├── types.ts                    # All shared TypeScript interfaces (`Template`, `Category`, etc.)
    ├── App.tsx                     # Main workspace controller, shortcuts, filters, modals, toasts
    │
    ├── data/
    │   └── seed.ts                 # Starter 8 categories & 12 Hinglish/English e-commerce templates
    │
    ├── services/
    │   ├── supabaseClient.ts       # Env + runtime Supabase config loader & passcodes
    │   └── vaultStore.ts           # Central dual-mode store (Local/BroadcastChannel <-> Supabase)
    │
    ├── utils/
    │   ├── templates.ts            # Placeholder extraction/fill, CSV parser, clipboard, date formatting
    │   └── intentSearch.ts         # Hinglish + English intent/synonym matching & tag suggestions
    │
    └── components/
        ├── BrandLogo.tsx           # Reusable XtraReply SVG badge + wordmark (light & dark variants)
        ├── WorkspaceGate.tsx       # Bright GSAP-animated login screen with mood reactions
        ├── HeaderBar.tsx           # Deep-indigo header, Zap Rank badge, frosted tabs, actions
        ├── TeamNoticeBanner.tsx    # Live dismissible alert strip + Admin broadcast modal
        ├── CustomerContextBar.tsx  # Active chat `{Name}`, `{Order_ID}`, `{Amount}` auto-fill bar
        ├── TemplateCard.tsx        # Card UI: HIN/ENG toggle, Favorite ⭐, Team Pin, History, Copy
        ├── PlaceholderFillModal.tsx# Quick Fill & Copy popup for remaining `{Variables}`
        ├── TemplateEditorModal.tsx # Create/Edit live template modal with suggested intent tags
        ├── TemplateHistoryModal.tsx# Revision viewer ("Kisne Kya Badla") + 1-click Restore
        ├── ReplyQueueBar.tsx       # Floating bottom combiner bar to merge multiple replies
        ├── AdminPinModal.tsx       # Quick Team Lead Admin PIN unlock modal
        ├── CategoriesTab.tsx       # Category directory with live counts + Add/Delete category
        ├── ImportExportTab.tsx     # CSV/JSON bulk importer + sample CSV + Full JSON backup
        └── InsightsSyncTab.tsx     # Notice editor, Most Copied, Missed Searches, Trash, Sync & PWA
```

---

## 3. System Architecture & Data Flow

XtraReply uses a **UI → Store Adapter → Dual Storage** pattern so the app works immediately out-of-the-box with zero backend setup, and upgrades seamlessly to multi-device real-time sync when Supabase credentials are provided.

```mermaid
flowchart TD
    UI["React Components (App.tsx & components/*)"] --> Store["vaultStore.ts (Singleton Observable Store)"]
    UI --> LocalPrefs["Per-Agent Browser Storage (Session, Personal Favorites ⭐)"]

    Store -->|No Supabase Keys| LocalMode["Local + Multi-Tab Mode"]
    LocalMode --> LS["localStorage (categories, templates, misses, notice)"]
    LocalMode --> BC["BroadcastChannel + storage event (Instant Multi-Tab Sync)"]

    Store -->|Supabase Keys Present| CloudMode["Supabase Live Cloud Mode"]
    CloudMode --> PG["PostgreSQL (categories, templates, search_misses, team_notices)"]
    PG -->|WebSocket postgres_changes| CloudMode
    CloudMode -->|Network Error Fallback| LocalMode
```

### How State Updates Flow:
1. Components subscribe to `vaultStore.subscribe(setVault)` inside `App.tsx`.
2. When an agent adds, edits, pins, archives, or copies a template, `vaultStore` **optimistically updates** its in-memory state and notifies all subscribers immediately (so UI stays snappy).
3. In **Local Mode**, `vaultStore` writes to `localStorage` and broadcasts a ping via `BroadcastChannel('xtrareply_local_sync_v1')` so any other open browser tab updates instantly.
4. In **Supabase Live Mode**, `vaultStore` performs the query against PostgreSQL, and Supabase Realtime pushes `postgres_changes` events to every connected agent's browser.
5. **Auto-Seeding:** If a brand-new empty Supabase database is connected for the first time, `vaultStore.reconnect()` automatically seeds `DEFAULT_CATEGORIES` and `DEFAULT_TEMPLATES` from `src/data/seed.ts`.

---

## 4. Core Workflows Explained

### A. Authentication & Roles (`WorkspaceGate.tsx`, `supabaseClient.ts`)
- Agents sign in using **Agent Name** + **Workspace Passcode** (`VITE_TEAM_PASSCODE`, default `xtrareply2026`).
- Team Leads can check **Team Lead Mode** (or click their header avatar chip later) and enter the **Admin PIN** (`VITE_ADMIN_PIN`, default `2468`).
- **Role Differences:**
  - **All Agents:** Search, copy, fill placeholders, toggle personal ⭐ favorites, pin/unpin, create new live templates (`Added by: <Name>`), edit templates (saved to history), soft-delete to Trash, create categories, bulk import/export.
  - **Team Lead (Admin):** All agent actions + **Permanent Delete** from Trash, **Delete Category**, **Mark Verified**, **Broadcast Live Team Notice**, and **Configure Runtime Supabase Keys**.

### B. Smart Intent Search (`utils/intentSearch.ts`)
When an agent types in the search bar:
1. **Direct Scoring (Priority 1):** Exact `/shortcode` (`120 pts`) → partial shortcode (`80`) → title (`60`) → tags (`45`) → category (`35`) → Hinglish/English body (`30`) → author (`20`) → multi-word AND match (`25`).
2. **Intent / Synonym Matching (Priority 2):** If direct substring search finds no match, `evaluateTemplateMatch` checks curated Hinglish/English intent clusters (e.g., `"parcel tuta hai"` triggers `Damaged / Missing Item`; `"paise kab wapas"` triggers `Refund / Payout`) and highlights the matched intent badge on the card.
3. **Missed Search Logging:** If a query (`>= 3` characters) returns `0` matches after `1.2s`, `App.tsx` logs it to `search_misses` so Team Leads can create the missing template in 1 click from the **Insights** tab.

### C. Active Customer Context & Placeholder Auto-Fill (`CustomerContextBar.tsx`, `utils/templates.ts`)
1. Agents enter `{Name}`, `{Order_ID}`, and optional `{Amount}` once in the **Active Chat Auto-Fill** bar.
2. `buildAutoContextValues` merges those fields with automatic `{Agent_Name}` and `{Today_Date}`.
3. `TemplateCard` previews the filled text live.
4. Clicking **Copy Reply**:
   - If **zero unfilled `{Variables}` remain**, the reply copies to the clipboard in **1 click** (no modal!).
   - If extra variables remain (e.g. `{Tracking_Link}` or `{Date}`), `PlaceholderFillModal` opens **pre-populated** with the context values and auto-focuses the first empty input.

### D. Personal Favorites ⭐ vs Team Pinned
- **Team Pinned (`template.is_pinned`):** Stored in the shared `templates` data so every agent sees the same pinned quick-access replies.
- **My Favorites (`favoriteIds`):** Stored per agent in `localStorage` under `xtrareply_favs_<agentname>`, so each agent maintains their own personal shortcut strip without cluttering teammates.

### E. Template Edit History (`TemplateHistoryModal.tsx`, `vaultStore.ts`)
- Whenever `vaultStore.updateTemplate` detects a change to `title`, `shortcode`, `category_id`, `body_hinglish`, or `body_english`, it snapshots the **previous state** into `template.history` (up to 10 revisions) with `edited_by` and `edited_at`.
- Pinning or incrementing `usage_count` does **not** create history entries.
- Clicking the **History** icon on any card lets agents inspect past versions and click **Restore** to revert cleanly.

### F. Live Team Notice Strip (`TeamNoticeBanner.tsx`)
- Stored in `team_notices` (`id = 'global'`) in Supabase or `xtrareply_team_notice_v1` in `localStorage`.
- Supports `warning` (amber), `info` (indigo), and `promo` (green) tones.
- Agents can dismiss a notice locally; if a Team Lead publishes an updated notice (`updated_at` changes), the banner automatically reappears for all agents.

### G. Keyboard Shortcuts (`App.tsx`)
- `/` or `Ctrl + K` / `Cmd + K` → Focus search bar from anywhere.
- `↑` / `↓` → Move selection across visible template cards.
- `Enter` (while search is focused) → Copy / Fill & Copy the selected template.
- `Esc` → Close active modal or clear search query.

### H. PWA & Offline Behavior (`public/manifest.webmanifest`, `public/sw.js`)
- Service worker registers **only in production** (`import.meta.env.PROD` in `src/main.tsx`) so development HMR is never cached unexpectedly.
- Once deployed over HTTPS and visited once online, `sw.js` caches the app shell and `/assets/*` bundles using a **network-first** strategy, allowing agents to install XtraReply as a standalone desktop window and continue searching/copying locally stored templates offline.

---

## 5. Database Schema (`supabase/schema.sql`)

1. **`categories`**: `id` (PK), `name`, `color`, `sort_order`, `created_at`
2. **`templates`**: `id` (UUID PK), `title`, `shortcode`, `category_id` (FK), `body_hinglish`, `body_english`, `tags` (`text[]`), `is_pinned`, `is_verified`, `usage_count`, `status` (`active` | `archived`), `created_by`, `updated_by`, `history` (`jsonb`), `created_at`, `updated_at`
3. **`search_misses`**: `id` (UUID PK), `query`, `searched_by`, `resolved`, `created_at`
4. **`team_notices`**: `id` (PK `'global'`), `message`, `tone` (`info` | `warning` | `promo`), `active`, `updated_by`, `updated_at`

All 4 tables have Row Level Security enabled and are added to `supabase_realtime` for instant WebSocket broadcasts.

---

## 6. GSAP Animation Notes (For Developers)

- React 19 `<StrictMode>` mounts, unmounts, and remounts effects in development.
- Always wrap GSAP animations in `gsap.context(() => { ... }, containerRef)` and return `() => ctx.revert()`.
- Prefer `gsap.fromTo(targets, { opacity: 0, ... }, { opacity: 1, ..., clearProps: 'opacity,transform' })` instead of `gsap.from()` on elements that also have CSS transitions, and guard against empty `querySelectorAll` results to prevent GSAP console warnings.

---

## 7. Local Commands & Deployment

```bash
# Install dependencies
npm install

# Run development server (http://localhost:5173/)
npm run dev

# Type-check and build production bundle into dist/
npm run build

# Preview production build locally
npm run preview
```

### Environment Variables (`.env` / Netlify / Vercel)
- `VITE_TEAM_PASSCODE` — Team workspace passcode (default: `xtrareply2026`)
- `VITE_ADMIN_PIN` — Team Lead Admin PIN (default: `2468`)
- `VITE_SUPABASE_URL` — *(Optional)* Supabase Project URL for multi-device real-time sync
- `VITE_SUPABASE_ANON_KEY` — *(Optional)* Supabase public `anon` key

# Clarity

An AI-powered second brain for capturing, organizing, and exploring your thoughts.

## Features

- **The Dump** — Zero-friction capture with AI-powered auto-categorization
- **The Map** — Visual force-directed bubble visualization of your thinking
- **The Thread** — Chronological deep-dives into any theme
- **Ask** — Chat with your own mind using RAG over your personal knowledge base
- **Profile** — AI-generated personality insights based on your captured thoughts

## Tech Stack

- **Framework:** Next.js 16 + React 19 + TypeScript
- **Styling:** Tailwind CSS 4 + shadcn/ui
- **Database:** Supabase (PostgreSQL)
- **Auth:** Clerk
- **AI:** OpenRouter (GPT-4o-mini) + Vercel AI SDK
- **Visualization:** D3-force + react-force-graph-2d

## Prerequisites

- Node.js 18+ 
- pnpm (recommended) or npm/yarn
- Git
- Supabase account
- Clerk account
- OpenRouter API key

## Quick Start

### 1. Clone and Install

**Mac/Linux:**
```bash
git clone https://github.com/AKZYP/clarity.git
cd clarity
pnpm install
```

**Windows (PowerShell):**
```powershell
git clone https://github.com/AKZYP/clarity.git
cd clarity
pnpm install
```

**Windows (CMD):**
```cmd
git clone https://github.com/AKZYP/clarity.git
cd clarity
pnpm install
```

### 2. Environment Variables

Copy `.env.local` and fill in your keys:

**Mac/Linux:**
```bash
cp .env.local.example .env.local
```

**Windows (PowerShell):**
```powershell
copy .env.local.example .env.local
```

**Windows (CMD):**
```cmd
copy .env.local.example .env.local
```

Required variables:

```env
# Supabase - Get from https://app.supabase.com/project/_/settings/api
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key

# Clerk - Get from https://dashboard.clerk.com
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=your_clerk_publishable_key
CLERK_SECRET_KEY=your_clerk_secret_key

# OpenRouter - Get from https://openrouter.ai/keys
OPENROUTER_API_KEY=your_openrouter_key
```

### 3. Database Setup

Run the schema in Supabase SQL Editor:

```sql
-- See supabase-schema.sql in this repo
```

Required tables:
- `thoughts` — Stores user thoughts
- `topics` — Stores categorized themes
- `topic_embeddings` — For future vector search
- `personalities` — Stores AI-generated user profiles

### 4. Run Development Server

```bash
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000)

## Build for Production

```bash
pnpm build
pnpm start
```

## Project Structure

```
app/
  ├── api/          # API routes (ask, categorize)
  ├── app/          # Main app views (dump, map, thread, ask, profile)
  ├── globals.css   # Tailwind styles
  ├── layout.tsx    # Root layout
  └── page.tsx      # Main page with view switcher
components/
  ├── ui/           # shadcn/ui components
  └── *.tsx         # App-specific components
lib/
  └── utils.ts      # Utility functions
supabase/
  └── schema.sql    # Database schema
```

## License

MIT

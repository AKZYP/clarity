# Clarity

> **Hackathon Project** — An AI-powered second brain that transforms scattered thoughts into organized, queryable knowledge.

## What is Clarity?

We consume more information than any generation in history, yet nothing seems to stick. Great ideas vanish after 48 hours. Notes die in scattered apps. That breakthrough insight from last Tuesday? Gone forever.

**Clarity** is a note-taking application with a twist: instead of forcing you to organize everything manually, AI does the heavy lifting. Capture thoughts frictionlessly, watch them auto-categorize into themes, explore connections visually, and even chat with your own accumulated knowledge base.

Built during a hackathon sprint, this project demonstrates practical implementation of RAG (Retrieval-Augmented Generation), dynamic data visualization, and modern full-stack architecture.

## Demo

**Live Demo:** [clarity-hackathon.vercel.app](https://clarity-hackathon.vercel.app/)  
**Video Walkthrough:** [Coming Soon]

## Key Features

### 1. The Dump — Frictionless Capture
Zero-friction input with AI-powered auto-categorization. Just type and hit enter — the system analyzes sentiment, extracts themes, and files your thought automatically.

### 2. The Map — Visual Thinking
Interactive force-directed bubble visualization using D3 physics. Every theme becomes a breathing bubble that grows as you add thoughts. Click to explore, drag to rearrange, literally *see* your thinking evolve.

### 3. The Thread — Chronological Deep-Dive
Drill into any theme to view thoughts in chronological order. Track how your ideas on "startup anxiety" or "design principles" evolved over weeks.

### 4. Ask — Chat With Your Mind
A RAG-powered chat interface that answers questions using only your captured thoughts, not the internet. "What do I keep coming back to?" — the AI analyzes your patterns and surfaces insights you'd forgotten.

### 5. Profile — AI-Generated Self-Awareness
An automatically generated personality profile based purely on your thinking patterns: traits, interests, goals, work style, and communication preferences.

## Architecture Highlights

| Challenge | Solution |
|-----------|----------|
| Real-time AI categorization | Streaming API routes with OpenRouter |
| Complex visualization | D3-force simulation + react-force-graph-2d |
| Personal data privacy | Row-level security in Supabase per-user isolation |
| RAG implementation | Context injection of user thoughts into LLM prompts |
| Auth & sessions | Clerk for seamless authentication |

## Tech Stack

- **Framework:** Next.js 16 (App Router) + React 19 + TypeScript
- **Styling:** Tailwind CSS 4 + shadcn/ui design system
- **Database:** Supabase (PostgreSQL with Row Level Security)
- **Authentication:** Clerk
- **AI:** OpenRouter API (GPT-4o-mini) + Vercel AI SDK
- **Visualization:** D3-force + react-force-graph-2d + Three.js
- **Icons:** Lucide React

## Quick Start

### Prerequisites

- Node.js 18+
- pnpm (recommended) or npm/yarn
- Git
- Accounts: Supabase, Clerk, OpenRouter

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

Fill in your API keys in `.env.local`:

```env
# Supabase - https://app.supabase.com/project/_/settings/api
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key

# Clerk - https://dashboard.clerk.com
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_...
CLERK_SECRET_KEY=sk_test_...

# OpenRouter - https://openrouter.ai/keys
OPENROUTER_API_KEY=sk-or-v1-...
```

### 3. Database Setup

Run the SQL schema from `supabase-schema.sql` in your Supabase SQL Editor.

Required tables:
- `thoughts` — User captured thoughts
- `topics` — AI-generated themes
- `personalities` — User profile insights

### 4. Start Development Server

```bash
pnpm dev
```

Visit [http://localhost:3000](http://localhost:3000)

## Project Structure

```
app/
  ├── api/
  │   ├── ask/route.ts        # RAG chat endpoint
  │   └── categorize/route.ts # AI categorization
  ├── app/
  │   ├── page.tsx            # Dump view
  │   ├── map/page.tsx        # Bubble visualization
  │   ├── thread/page.tsx     # Chronological view
  │   ├── ask/page.tsx        # Chat interface
  │   └── profile/page.tsx    # AI personality profile
  ├── layout.tsx              # Root layout
  └── globals.css             # Tailwind styles
components/
  ├── ui/                     # shadcn/ui components
  └── *.tsx                   # App-specific components
lib/
  └── utils.ts                # Utilities
supabase-schema.sql           # Database schema
```

## What I Learned

This project pushed me to integrate multiple complex systems:

- **AI Integration:** Building streaming chat interfaces with proper error handling and fallback responses
- **Data Visualization:** Implementing force-directed graphs with D3 physics in a React context
- **Database Security:** Setting up Row Level Security in Supabase to ensure users only access their own data
- **State Management:** Balancing server-side AI processing with responsive client-side UI
- **RAG Pipeline:** Building a retrieval system that answers from personal knowledge bases, not generic training data

## Future Improvements

- [ ] Vector embeddings for semantic search (currently uses full-text context)
- [ ] Mobile app with offline sync
- [ ] Browser extension for one-click capture
- [ ] Voice memo transcription and categorization
- [ ] Collaborative shared spaces

## License

MIT — Feel free to fork and build on this. If you do something cool, let me know!

---

**Questions?** Open an issue or reach out on [LinkedIn/Twitter].

# AI Code Review Assistant

Monorepo with **Next.js** frontend and **NestJS** API. Paste a GitHub PR URL to get AI-powered code reviews with bugs, suggestions, and test cases.

## Structure

```
ai-code-review/
├── apps/
│   ├── web/          # Next.js frontend (port 3000)
│   └── api/          # NestJS backend (port 3001)
├── packages/
│   └── shared/       # Shared TypeScript types
└── package.json      # npm workspaces root
```

## Setup

### 1. Install dependencies

```bash
npm install
```

### 2. Environment variables

**API** — copy and edit `apps/api/.env`:

```bash
cp apps/api/.env.example apps/api/.env
```

| Variable | Required | Description |
|----------|----------|-------------|
| `GEMINI_API_KEY` | Optional | Google AI Studio key for real reviews. Without it, demo/mock data is returned. |
| `GITHUB_TOKEN` | Optional | Increases GitHub API rate limit (5000/hr vs 60/hr). |
| `CORS_ORIGIN` | Optional | Defaults to `http://localhost:3000` |
| `PORT` | Optional | Defaults to `3001` |

**Web** — copy and edit `apps/web/.env.local`:

```bash
cp apps/web/.env.local.example apps/web/.env.local
```

### 3. Run development servers

```bash
# Terminal 1 — API
npm run dev:api

# Terminal 2 — Web
npm run dev:web
```

Open [http://localhost:3000](http://localhost:3000).

## API

```
POST /api/review
Body: { "prUrl": "https://github.com/owner/repo/pull/42" }
```

## Free tier tools

- **Gemini 2.0 Flash** — [Google AI Studio](https://aistudio.google.com/apikey) (free API key)
- **GitHub API** — free for public repos
- **Vercel** — deploy frontend (hobby tier)
- **Render / Railway** — deploy API (free tier)

## Next steps

- [ ] Add PostgreSQL for review history
- [ ] Add GitHub OAuth for private repos
- [ ] Stream AI responses (SSE)
- [ ] Export review as Markdown

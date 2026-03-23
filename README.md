# Maps Project

A local LLM-powered place discovery app. Ask a question like *"Where can I find good ramen in Tokyo?"* and get place recommendations with an embedded Google Map, directions, and place details — all powered by a locally running LLM via [Ollama](https://ollama.com).

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Monorepo | [NX](https://nx.dev) |
| Frontend | [Next.js 16](https://nextjs.org) (App Router, Turbopack) |
| Backend | [Express.js](https://expressjs.com) |
| LLM | [Ollama](https://ollama.com) — Llama 3.2 3B (runs locally) |
| Maps | [Google Maps Platform](https://developers.google.com/maps) (Places, Directions, Maps JS) |
| Styling | [Tailwind CSS v4](https://tailwindcss.com) |
| Language | TypeScript |
| Validation | [Zod](https://zod.dev) |
| Data Fetching | [TanStack React Query](https://tanstack.com/query) |

## Project Structure

```
maps-project/
├── apps/
│   ├── api/                  # Express.js backend (port 3333)
│   │   └── src/
│   │       ├── main.ts       # Server entry point
│   │       ├── app.ts        # Express app factory
│   │       ├── config/       # Validated env config (Zod)
│   │       ├── middleware/    # Helmet, CORS, rate limiter, logger, validation
│   │       ├── routes/       # /api/chat, /api/places, /api/directions
│   │       └── services/     # Ollama LLM service, Google Maps service
│   └── web/                  # Next.js frontend (port 3000)
│       └── src/
│           ├── app/          # App Router layout, page, providers
│           ├── components/   # Chat UI, Map, PlaceCard components
│           ├── hooks/        # useChat hook
│           └── lib/          # API client, UUID helper
├── libs/
│   └── shared-types/         # Shared TypeScript interfaces & Zod schemas
└── package.json
```

## Prerequisites

- **Node.js** >= 18
- **npm** >= 9
- **macOS** (tested on Mac Mini M2 Pro, 16GB RAM)
- **Ollama** — local LLM runtime
- **Google Maps API keys** — for place search, directions, and embedded maps

## Setup

### 1. Install Dependencies

```bash
cd maps-project
npm install
```

### 2. Install & Start Ollama

```bash
brew install ollama
ollama serve        # Start the Ollama server (keep this running)
```

In a separate terminal, pull the model:

```bash
ollama pull llama3.2:3b
```

> The 3B model uses ~4GB RAM, leaving plenty of headroom on 16GB machines.

### 3. Get Google Maps API Keys

1. Go to [Google Cloud Console](https://console.cloud.google.com)
2. Create a project (or use an existing one)
3. Enable these APIs:
   - **Maps JavaScript API** (for the frontend map)
   - **Places API** (for place search)
   - **Directions API** (for route directions)
4. Create **two API keys** under **APIs & Services > Credentials**:

| Key | Restriction | Used By |
|-----|------------|---------|
| Browser key | HTTP referrer: `http://localhost:3000/*` | Frontend (`apps/web/.env.local`) |
| Server key | IP restriction (your machine) | Backend (`apps/api/.env`) |

### 4. Configure Environment Variables

**Backend** — copy the example and fill in your server key:

```bash
cp apps/api/.env.example apps/api/.env
```

Edit `apps/api/.env`:

```env
PORT=3333
NODE_ENV=development
FRONTEND_URL=http://localhost:3000
GOOGLE_MAPS_SERVER_KEY=your_server_api_key_here
OLLAMA_BASE_URL=http://localhost:11434
OLLAMA_MODEL=llama3.2:3b
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX=100
CHAT_RATE_LIMIT_MAX=20
```

**Frontend** — copy the example and fill in your browser key:

```bash
cp apps/web/.env.local.example apps/web/.env.local
```

Edit `apps/web/.env.local`:

```env
NEXT_PUBLIC_API_URL=http://localhost:3333
NEXT_PUBLIC_GOOGLE_MAPS_KEY=your_browser_api_key_here
```

## Running the App

You need **three terminals** running simultaneously:

### Terminal 1 — Ollama

```bash
ollama serve
```

### Terminal 2 — API Server

```bash
npx nx serve @maps-project/api
```

The API starts at **http://localhost:3333**. Verify with:

```bash
curl http://localhost:3333/api/health
# {"status":"ok","timestamp":"..."}
```

### Terminal 3 — Web App

```bash
npx nx dev @maps-project/web
```

The web app starts at **http://localhost:3000**. Open it in your browser.

## Usage

1. Open **http://localhost:3000**
2. Type a question like:
   - *"Where can I find good ramen in Tokyo?"*
   - *"Best coffee shops near Shibuya Station"*
   - *"Where to go hiking in Bali?"*
3. The LLM recommends places, and if Google Maps keys are configured, you'll see:
   - An embedded map with pins for each place
   - Place cards with address, rating, and open/closed status
   - Links to view directions or open in Google Maps

## Building

Build all projects:

```bash
npx nx run-many -t build
```

Build individually:

```bash
npx nx build @maps-project/shared-types
npx nx build @maps-project/api
npx nx build @maps-project/web
```

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/health` | Health check |
| POST | `/api/chat` | Send a message to the LLM; returns text + map data |
| POST | `/api/places/search` | Search for places via Google Maps |
| POST | `/api/directions` | Get directions between two locations |

### Example — Chat

```bash
curl -X POST http://localhost:3333/api/chat \
  -H "Content-Type: application/json" \
  -d '{"message": "Best pizza in New York City"}'
```

### Example — Place Search

```bash
curl -X POST http://localhost:3333/api/places/search \
  -H "Content-Type: application/json" \
  -d '{"query": "ramen in Tokyo", "maxResults": 5}'
```

### Example — Directions

```bash
curl -X POST http://localhost:3333/api/directions \
  -H "Content-Type: application/json" \
  -d '{"origin": "Shibuya Station", "destination": "Tokyo Tower"}'
```

## Security (OWASP 2025 Top 10)

This project follows OWASP 2025 security best practices:

| Protection | Implementation |
|-----------|---------------|
| **Helmet** | CSP, HSTS, X-Frame-Options, X-Content-Type-Options headers |
| **CORS** | Restricted to frontend origin only (`http://localhost:3000`) |
| **Rate Limiting** | 100 requests/15min (general), 20 requests/min (chat) |
| **Input Validation** | All request bodies validated with Zod schemas |
| **Error Sanitization** | Stack traces and internal details never exposed to clients |
| **SSRF Prevention** | Ollama URL whitelisted; only allowed external hosts contacted |
| **HTML Sanitization** | User input stripped of HTML tags before reaching the LLM |
| **Structured Logging** | Pino logger with sensitive field redaction |
| **No SQL/Injection** | No database; API parameters built using `URL` constructor (no string concat) |
| **Secure Defaults** | `express.json()` body size limited to 100KB |

## Troubleshooting

### Ollama not responding

```bash
# Check if Ollama is running
curl http://localhost:11434/api/tags

# Restart Ollama
ollama serve
```

### Port already in use

```bash
# Find and kill processes on the ports
lsof -i :3333 -P -n    # API
lsof -i :3000 -P -n    # Web
lsof -i :11434 -P -n   # Ollama

kill <PID>
```

### Next.js lock file error

```bash
rm -f apps/web/.next/dev/lock
```

### Google Maps shows "REQUEST_DENIED"

Your API key is missing or incorrect. Double-check:
- The key is set in `apps/api/.env` (server key) and `apps/web/.env.local` (browser key)
- The required APIs (Places, Directions, Maps JS) are enabled in Google Cloud Console
- The key restrictions match your local environment

### NX workspace out of sync

```bash
npx nx sync
```

## Visualize the Project Graph

```bash
npx nx graph
```

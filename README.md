<div align="center">

# LaunchDesk

### Turn your idea into a complete startup blueprint — instantly.

[![Built With](https://img.shields.io/badge/Built%20With-React%20%2B%20TypeScript-14B8A6?style=for-the-badge)](https://react.dev/)
[![License](https://img.shields.io/badge/License-MIT-F59E0B?style=for-the-badge)](LICENSE)

</div>

---

## 🧠 What is LaunchDesk?

**LaunchDesk** is an AI-powered platform that transforms any startup idea into a complete, actionable business blueprint in seconds. No consultants, no expensive tools, no fluff — just instant, structured insights to help entrepreneurs move fast.

> Type your idea. Get a full business plan, market analysis, tech stack, roadmap, financial model, and a ready-to-deploy landing page.

---

## ✨ Features

| Module | Description |
|--------|-------------|
| 🎯 **Pitch Analysis** | Viability score, one-liner pitch, problem/solution, UVP, and key risks |
| 📊 **Market Research** | TAM/SAM sizing, target segments, competitor landscape, and market trends |
| 🛠️ **Product Planning** | MVP feature prioritization, revenue streams, pricing strategy, and KPIs |
| 🗺️ **Execution Roadmap** | 4-phase plan with milestones, team requirements, and funding strategy |
| 💻 **Tech Stack** | Recommended technologies, architecture overview, and third-party services |
| 💰 **Financial Model** | 3-year revenue projections, cost structure, and investor pitch points |
| 🚀 **Go-to-Market** | Launch strategy, acquisition channels, and 90-day action plan |
| 🌐 **Landing Page** | Auto-generated, downloadable HTML landing page for your startup |

---

## 🖥️ Tech Stack

- **Frontend** — React 18 + TypeScript
- **Build Tool** — Vite 6
- **Styling** — Tailwind CSS 3, neo-brutalist (Archivo + Geist), lucide-react icons
- **Animation** — anime.js storyboard (`BriefDemo.tsx`): idea typed, scanned, returned as a fanned brief
- **AI** — OpenRouter Chat Completions (model set by `OPENROUTER_MODEL`, default `openai/gpt-5.5`)
- **Deployment** — Vercel (static frontend + one serverless function)
- **Architecture** — React SPA; `api/blueprint.ts` holds the API key and prompt server-side. The results view is lazy-loaded.

### Security model

- The OpenRouter key lives only in the server environment (`OPENROUTER_API_KEY`, no `VITE_` prefix), so it is never in the browser bundle.
- The API accepts only `{ idea }`. The model, prompt and token limit are fixed on the server, so the endpoint cannot be used as a general-purpose LLM proxy.
- Requests are checked for same origin, body size and idea length (10-2000 chars), and limited to `AI_DAILY_LIMIT` (default 5) AI requests per IP per UTC day. The count is in memory, so on Vercel it is per instance and approximate.
- Provider errors are logged on the server only. The client gets a generic message.
- The AI-generated landing page renders in an `<iframe sandbox="">`, so its scripts, forms and same-origin access are all blocked.
- Text that is not a startup idea is refused with a clear message instead of getting an invented brief.
- `vercel.json` (Vercel) and `deploy/nginx-launchdesk.conf` (nginx) set the same CSP, HSTS, `nosniff`, Referrer-Policy and Permissions-Policy headers.
- **Also do this:** set a credit limit on your OpenRouter API key. It is the only hard cap on spend.

---

## 🚀 Getting Started

### Prerequisites
- Node.js 18+ to run and build the app
- Node.js 22.18+ for `npm run check:api` (it runs a `.ts` file directly)
- npm or yarn

### Run Locally

```bash
git clone https://github.com/Minhalrizvi12/launchdesk.git
cd launchdesk
npm install
cp .env.example .env.local   # then add your OPENROUTER_API_KEY
npm run dev
```

Open [http://localhost:5173/](http://localhost:5173/). `npm run dev` also serves `/api/blueprint`, so you don't need the Vercel CLI.

### Check the API's security paths

```bash
npm run check:api
```

### Deploy

Import the repo in Vercel, then set `OPENROUTER_API_KEY` (and optionally `OPENROUTER_MODEL`, `AI_DAILY_LIMIT`, `AI_MAX_CONCURRENT`) under Project → Settings → Environment Variables.

On an nginx server, include `deploy/nginx-launchdesk.conf` in the site's `server` block. It adds the security headers and a proxy timeout that fits the API keep-alive bytes.

---

## 📁 Project Structure

```text
launchdesk/
├── api/
│   └── blueprint.ts        # server: key, prompt, validation, daily AI limit
├── deploy/
│   └── nginx-launchdesk.conf  # security headers + timeout for nginx
├── scripts/
│   └── check-api.ts        # runnable security checks for the API
├── src/
│   ├── components/
│   │   ├── Landing.tsx
│   │   ├── Hero.tsx
│   │   ├── BriefDemo.tsx    # anime.js storyboard (hero + loading)
│   │   ├── Loading.tsx
│   │   ├── Output.tsx
│   │   ├── ui.tsx
│   │   └── panels/
│   │       ├── PitchPanel.tsx
│   │       ├── MarketPanel.tsx
│   │       ├── ProductPanel.tsx
│   │       ├── RoadmapPanel.tsx
│   │       ├── TechPanel.tsx
│   │       ├── FinancePanel.tsx
│   │       ├── GTMPanel.tsx
│   │       └── WebsitePanel.tsx
│   ├── lib/
│   │   └── api.ts
│   ├── types/
│   │   └── index.ts
│   ├── sections.ts          # tab list shared by hero and results
│   ├── App.tsx
│   ├── main.tsx
│   └── index.css
├── index.html
├── vercel.json              # security headers
├── vite.config.ts
└── tailwind.config.js
```

---

## 🤝 Contributing

Contributions are welcome! Feel free to open an issue or submit a pull request.

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m "Add amazing feature"`)
4. Push to the branch (`git push origin main`)
5. Open a Pull Request

---

## 📄 License

This project is licensed under the MIT License — see the [LICENSE](LICENSE) file for details.

---

<div align="center">

Made with ❤️ by [LedgerGeeks](https://ledgergeeks.io)

</div>
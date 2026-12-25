# 🌷 Grammar Garden — Cloudflare Workers + Gemini (free-tier first)

Frontend: GitHub Pages. AI backend: Cloudflare Worker. Model: Gemini Flash-Lite (availability/free quota depends on your AI Studio account).

## Deploy without installing software

1. Open https://dash.cloudflare.com/ and create a free account.
2. Open **Workers & Pages → Create → Worker**, choose a name such as `grammar-garden-ai`, and deploy a starter Worker.
3. Open **Edit code** and replace the starter code with the full contents of [worker.js](worker.js), then deploy.
4. Under Worker **Settings → Variables and Secrets**, add **Secret** named `GEMINI_API_KEY` with a key created in https://aistudio.google.com/apikey . **Never paste the key into GitHub, ChatGPT, or browser frontend.**
5. Add plain text variables `ALLOWED_ORIGIN` = `https://hhghhghhg010655555-design.github.io` and `GEMINI_MODEL` = `gemini-2.5-flash-lite`. Save/deploy.
6. Copy your Worker URL, e.g. `https://grammar-garden-ai.YOUR-SUBDOMAIN.workers.dev`.
7. Open Grammar Garden → Teacher's Room (demo) → enter **Backend API URL** → Save → refresh page. Click **✨ Tạo bài mới bằng AI**.

Alternative CLI deployment from repo: `cd cloudflare && npx wrangler deploy`; then `npx wrangler secret put GEMINI_API_KEY`.

## Important limitations
- The frontend teacher code is **not authentication**. The public AI endpoint currently checks the expected browser Origin only; this is **not secure authorization** and can be spoofed. It is suitable only for a limited private pilot. **Do not open to unrestricted student traffic** until implementing real authentication, per-user quotas, and a durable server-side rate limiter.
- Gemini may enforce free quotas, throttle requests, or change available models. A paid API plan may incur costs.
- AI-generated exercises are not guaranteed correct. Review before using for assessment.
- Global Success grade/Unit coverage and province exam matrices require curated sources; this backend does not search the web or validate official exams.
- No PDF extraction or student database is implemented.

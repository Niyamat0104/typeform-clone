# Formora frontend

Next.js 16 (App Router, TypeScript) app. See the [root README](../README.md) for setup, architecture and the API overview.

```powershell
npm install
npm run dev     # http://localhost:3000
npm run build   # production build
npm run lint
```

`/api/v1/*` is forwarded to the FastAPI backend (`BACKEND_URL`, default `http://127.0.0.1:8000`).

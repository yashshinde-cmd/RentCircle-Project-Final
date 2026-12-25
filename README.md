# RentCircle — Full-Stack Campus Rental Marketplace

**Tagline:** Rent Smart. Share More. Save Together.

This workspace combines the complete **RentCircle** React + Vite + Tailwind + Framer Motion frontend with the **Python Flask + SQLAlchemy + MySQL** REST API backend — preconfigured to run **both together with a single command** locally AND deploy seamlessly to **Vercel**.

## Run Both Backend + Frontend (One Command!)

```powershell
cd C:\Users\Administrator\.gemini\antigravity\scratch\rentcircle
npm run dev
```

*(You can also run `.\start.ps1` or double-click `start.bat` on Windows!)*

- **Frontend:** `http://localhost:5173`
- **Backend API:** `http://127.0.0.1:5000/api/health`
- Pressing **Ctrl+C** once stops both servers cleanly.
- On first local start with SQLite, sample campus data is seeded automatically.

## Publish on Vercel

See [DEPLOY_VERCEL.md](DEPLOY_VERCEL.md) for full step-by-step instructions.

- Root `vercel.json` builds `frontend/dist` and deploys `api/index.py` (Flask) under `/api/*` in a single Vercel project!
- `frontend/vercel.json` is also included if you prefer deploying frontend separately from `frontend/`.

## Backend Tests

```powershell
npm run test:backend
```

## API Docs & MySQL Setup

- REST API docs: [backend/API_DOCS.md](backend/API_DOCS.md)
- MySQL schema guide: [backend/mysql_schema.sql](backend/mysql_schema.sql)

## Demo Accounts

- **Admin Portal (`/admin/login`):** Username `YS` / Password `YS28` *(also `admin@rentcircle.edu` / `Admin@12345`)*
- **Verified Student Owner:** `ananya.sharma@kbtcoe.org` / `Student@12345`
- **Pending Verification Renter:** `arjun.mehta@kkwagh.edu.in` / `Student@12345`

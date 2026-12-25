# Publishing RentCircle on Vercel

Your project is now **100% Vercel-ready** as a single repository containing both:
- **React + Vite Frontend** (`frontend/` → built to `frontend/dist`)
- **Python Flask REST API** (`api/index.py` → served at `/api/*`)

---

## Option 1: Publish Full Stack on Vercel (Fastest — 2 Minutes)

1. **Push this project to GitHub**
   Create a new empty repository on https://github.com/new (named e.g. `rentcircle`), then run:
   ```powershell
   cd C:\Users\Administrator\.gemini\antigravity\scratch\rentcircle
   git remote add origin https://github.com/YOUR_USERNAME/rentcircle.git
   git branch -M main
   git push -u origin main
   ```

2. **Import into Vercel**
   - Go to https://vercel.com/new
   - Click **Import** next to your `rentcircle` repo
   - Keep **Root Directory** as `./` (root) — Vercel automatically reads `vercel.json`, builds `frontend/dist`, and deploys `api/index.py` as a Python Serverless Function!

3. **Set Environment Variables in Vercel → Settings → Environment Variables**
   | Variable | Recommended Value |
   |---|---|
   | `FLASK_ENV` | `production` |
   | `SECRET_KEY` | Any long random string |
   | `JWT_SECRET_KEY` | Another long random string |
   | `PAYMENT_GATEWAY_KEY_SECRET` | Another random string |
   | `DATABASE_URL` | *(Optional for demo)* Your managed MySQL URI: `mysql+pymysql://USER:PASS@HOST:3306/rentcircle?charset=utf8mb4` |
   | `SEED_ON_START` | `true` *(only on first deploy if you want sample products loaded into MySQL)* |

4. Click **Deploy**!
   - If you leave `DATABASE_URL` blank for a quick demo, Vercel automatically uses `/tmp/rentcircle_dev.db` and seeds the sample marketplace automatically so every page works immediately!
   - **Important for production:** Vercel's `/tmp` disk is temporary/ephemeral (resets on cold starts). For permanent real user data, connect a free/managed **MySQL** database (e.g., Aiven, Railway, or TiDB Serverless) via `DATABASE_URL`, and remove `SEED_ON_START` after the first deploy.

---

## Option 2: Frontend on Vercel + Backend on Render/Railway

If you prefer a dedicated always-on backend with persistent disk & MySQL:
1. Deploy `backend/` on **Render** or **Railway** with start command: `gunicorn run:app` (or `python run.py`).
2. On **Vercel**, import the repo, set **Root Directory** to `frontend` (uses `frontend/vercel.json`), and set environment variable:
   ```
   VITE_API_URL=https://YOUR-BACKEND-URL.onrender.com/api
   ```

---

## Demo Login Accounts

- **Admin Portal (`/admin/login`):** Username `YS` / Password `YS28` *(also `admin@rentcircle.edu` / `Admin@12345`)*
- **Verified Student Owner:** `ananya.sharma@kbtcoe.org` / `Student@12345`
- **Pending Verification Renter:** `arjun.mehta@kkwagh.edu.in` / `Student@12345`

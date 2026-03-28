# VideoDown

Multi-platform video downloader with free/paid tiers.

## Tech Stack

| Layer | Tech |
|---|---|
| Frontend | React 18 + TypeScript + Vite + Tailwind CSS |
| Backend | Python 3.11 + FastAPI + SQLAlchemy |
| Database | PostgreSQL (Railway) |
| Cache | Redis (Railway) |
| Payments | Stripe + PayPal |
| Hosting | Vercel (frontend) + Railway (backend) |
| CDN/DNS | Cloudflare |

## Features

- ✅ Parse video info from 1000+ platforms (yt-dlp)
- ✅ Free download up to 720p
- ✅ Free MP3 audio extraction
- 🔒 HD download (1080p/4K) — paid
- 💳 Stripe subscriptions + pay-per-use
- 💳 PayPal subscriptions + pay-per-use
- 👤 User accounts with JWT auth
- 🔄 Auto-renewal subscriptions

## Pricing

| Plan | Price | Features |
|---|---|---|
| Free | $0 | ≤720p video + audio |
| Pay Per Use | $1.99/download | HD video (no account needed) |
| Pro Monthly | $9.99/month | Unlimited HD, auto-renew |

## Quick Start

### Backend

```bash
cd backend
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env      # Fill in your keys
uvicorn app.main:app --reload
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

### API Docs

Visit `http://localhost:8000/docs` for interactive Swagger UI.

## Deployment

### Backend → Railway

1. Create a new project at [railway.app](https://railway.app)
2. Add a PostgreSQL and Redis service
3. Deploy the `backend/` folder
4. Set environment variables from `.env.example`

### Frontend → Vercel

1. Import repo at [vercel.com](https://vercel.com)
2. Set root directory to `frontend/`
3. Add env var: `VITE_API_URL=https://your-railway-app.railway.app`
4. Deploy

### Cloudflare DNS

1. Add your domain to Cloudflare
2. Point `@` / `www` → Vercel (CNAME)
3. Point `api.yourdomain.com` → Railway (CNAME) *(optional)*

## Environment Variables

See `backend/.env.example` for all required variables.

### Key variables to set:

- `SECRET_KEY` — Random 64-char string for JWT
- `DATABASE_URL` — PostgreSQL connection string (from Railway)
- `STRIPE_SECRET_KEY` — From Stripe Dashboard
- `STRIPE_MONTHLY_PRICE_ID` — Create a recurring price in Stripe
- `PAYPAL_CLIENT_ID` / `PAYPAL_CLIENT_SECRET` — From PayPal Developer
- `FRONTEND_URL` — Your Vercel deployment URL

## Stripe Setup

1. Create account at [stripe.com](https://stripe.com)
2. Create a Product → Monthly Subscription ($9.99/mo)
3. Copy the Price ID to `STRIPE_MONTHLY_PRICE_ID`
4. Set up Webhook pointing to `https://your-api.railway.app/api/payment/webhook/stripe`
5. Copy Webhook Secret to `STRIPE_WEBHOOK_SECRET`

## PayPal Setup

1. Create app at [developer.paypal.com](https://developer.paypal.com)
2. Create a Subscription Plan (monthly, $9.99)
3. Set `PAYPAL_MONTHLY_PLAN_ID` in env
4. Configure Webhook → `https://your-api.railway.app/api/payment/webhook/paypal`

## License

MIT

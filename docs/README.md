# AchatNews — News Feed Aggregation for Purchasing Teams

[![Next.js](https://img.shields.io/badge/Next.js-14-black?style=flat-square&logo=next.js)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-18-blue?style=flat-square&logo=react)](https://reactjs.org/)
[![MongoDB](https://img.shields.io/badge/MongoDB-Atlas-green?style=flat-square&logo=mongodb)](https://mongodb.com/)
[![TailwindCSS](https://img.shields.io/badge/TailwindCSS-3.0-blue?style=flat-square&logo=tailwind-css)](https://tailwindcss.com/)

> Collaborative app for successful purchasing teams. Create custom news feeds from Google News and RSS to stay ahead on suppliers, markets, and categories — then share insights with your team via email.

## 📋 Table of Contents

- [🎯 What is AchatNews?](#-what-is-achatnews)
- [✨ Core Features](#-core-features)
- [🚀 Quick Start](#-quick-start)
- [🧰 Tech Stack](#-tech-stack)
- [📚 Documentation](#-documentation)
- [🔐 Security](#-security)
- [🚢 Deployment](#-deployment)
- [🤝 Contributing](#-contributing)
- [📝 License](#-license)

## 🎯 What is AchatNews?

Stay ahead in procurement by creating custom news feeds from Google News, RSS, and hybrid sources. Monitor suppliers, track categories, and capture competitive intelligence. Share curated insights through targeted email sharing and newsletters to keep your purchasing team aligned.

**Target users**: Purchasing managers, buyers, procurement teams.

## ✨ Core Features

- **📰 News Feed Creation**: Build feeds from Google News and RSS; combine sources for complete coverage.
- **📧 Email Sharing & Collaboration**: Share individual articles, send digests/newsletters, and distribute to teams.
- **🔍 Smart Filtering**: Apply include/exclude keywords and automatic deduplication to reduce noise.

Secondary capabilities (supporting productivity):
- Collections and bookmarks
- Team management and permissions
- Analytics and KPIs

## 🚀 Quick Start

1) Clone and install
```bash
git clone https://github.com/your-org/achatnews.git
cd achatnews
npm install
```

2) Configure environment
```bash
cp .env.example .env.local
# Set MONGODB_URI and email settings (see EMAIL_CONFIG.md)
```

3) Run the app
```bash
npm run dev
# open http://localhost:3000
```

4) Create your first feed and share
- Go to `Feeds > Create`
- Choose Google News or RSS
- Add keywords and save
- Open an article and use Email Share to send to your team

### Environment variables (essentials)

| Variable | Description | Required |
|----------|-------------|----------|
| `MONGODB_URI` | MongoDB connection string | ✅ |
| `EMAIL_FROM` | From email address | ⚠️ |
| `EMAIL_SERVER_HOST` | SMTP server host | ⚠️ |
| `EMAIL_SERVER_PORT` | SMTP server port | ⚠️ |
| `EMAIL_SERVER_USER` | SMTP username | ⚠️ |
| `EMAIL_SERVER_PASSWORD` | SMTP password | ⚠️ |

See `EMAIL_CONFIG.md` for full email setup and optional variables.

## 🧰 Tech Stack

- Frontend: Next.js 14 (App Router), React 18, TailwindCSS, Radix UI
- Backend: Next.js API routes, MongoDB + Mongoose
- State: React Context + SWR
- Auth: JWT + bcrypt

## 📚 Documentation

- Core: `README.md` (this), `AI_CONTEXT.md`, `CODEBASE_GUIDE.md`
- Primary features: `GOOGLE_NEWS_README.md`, `EMAIL_SHARING_README.md`, `EMAIL_CONFIG.md`
- Secondary: Collections, Teams, Admin, Analytics docs in repository root

## 🔐 Security

- JWT auth, bcrypt password hashing (12 rounds)
- Input validation with Mongoose; rate limiting on APIs
- Role-based access for teams; audit logging in enterprise setups

## 🚢 Deployment

Vercel (recommended) or Docker/VPS. Ensure environment variables are set and email configuration is complete.

```bash
npm run build && npm start
```

## 🤝 Contributing

PRs welcome. Focus areas: feed creation UX, email sharing workflows, filtering & deduplication.

## 📝 License

MIT — see `LICENSE`.

---

Built for purchasing teams that need reliable, collaborative market intelligence.
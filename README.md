# Global Hearts — Worldwide Dating Platform

A beautiful, modern dating website connecting people across the globe. Built with Next.js 15, TypeScript, Tailwind CSS, and Prisma.

## Features

- **Global Discovery** — Meet people from 30+ countries with distance calculations
- **Smart Matching** — Gender preferences, interests, and language-based compatibility
- **Swipe Interface** — Tinder-style discover with like/pass actions
- **Real-time Chat** — Message your matches instantly
- **Profile Onboarding** — Multi-step profile setup with photos, bio, interests & languages
- **Beautiful UI** — Dark theme with rose/violet gradients, glass morphism, animations

## Quick Start

```bash
# Install dependencies
npm install

# Set up database
npm run db:push

# Seed demo users (12 profiles from around the world)
npm run db:seed

# Start on custom server (port 8080, accessible on your network)
npm run host
```

Open [http://localhost:8080](http://localhost:8080)

## Hosting Options

| Command | Server | Port | Use case |
|---------|--------|------|----------|
| `npm run dev` | Next.js dev | 3000 | Fast local development |
| `npm run host` | Custom Node server | 8080 | Development on custom port + network access |
| `npm run host:prod` | Custom Node server (production) | 8080 | Production hosting |

Change port or host in `.env`:

```
HOST=0.0.0.0
PORT=8080
```

`0.0.0.0` lets other devices on your network reach the site (e.g. phone at `http://192.168.x.x:8080`).

## Demo Account

- **Email:** demo@globalhearts.com
- **Password:** password123

## Tech Stack

- **Frontend:** Next.js 15, React 19, Tailwind CSS 4, Framer Motion
- **Backend:** Next.js API Routes, Prisma ORM
- **Database:** SQLite (easily swappable to PostgreSQL)
- **Auth:** JWT sessions with httpOnly cookies

## Project Structure

```
src/
├── app/              # Pages and API routes
│   ├── api/          # REST API endpoints
│   ├── app/          # Authenticated app pages
│   ├── login/        # Auth pages
│   └── onboarding/   # Profile setup
├── components/       # Reusable UI components
└── lib/              # Utilities, auth, database
```

## License

MIT

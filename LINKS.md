# Global Hearts — Permanent URL

## Live site (permanent)

**https://global-hearts-sage.vercel.app**

Share this link worldwide. It stays the same across updates.

Works in **190+ countries** with **10 languages** (English, Spanish, French, German, Portuguese, Japanese, Chinese, Arabic, Hindi, Swahili). Use the 🌐 language picker in the navbar.

## Demo login

- **Email:** demo@globalhearts.com
- **Password:** password123

## Local development

| Link | Use |
|------|-----|
| http://localhost:8080 | This computer (`npm run host`) |
| http://192.168.100.40:8080 | Devices on your Wi‑Fi |

## Deploy updates

```bash
npx vercel deploy --prod
```

## Database (keep it permanent)

Claim your cloud database so it is not auto-deleted:

**https://create-db.prisma.io/claim?projectID=proj_cmqev8rdh00ya04f4oioc8a8p**

Open that link and sign in with GitHub to make the database permanent (free tier).

Production uses two connection URLs on Vercel (do not swap them):

- `DATABASE_URL` → `pooled.db.prisma.io` (app traffic / login)
- `DIRECT_URL` → `db.prisma.io` (migrations only)

If login ever shows "Login failed" again, run: `node scripts/sync-vercel-db-env.mjs` then redeploy.

## Vercel dashboard

https://vercel.com/charlesnduya-pngs-projects/global-hearts

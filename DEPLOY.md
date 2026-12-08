# Deploying the AL SOLTAN preview (free tiers only)

Hard rules from the client brief: **no paid plan, no card, no billing detail, no domain purchase.**
If a provider asks for a card at any step, stop and report it.

Vercel Hobby is deliberately not used: its terms limit it to personal, non-commercial projects and
this is a commercial client site.

## Target setup

| Piece | Service | Free tier | Needs |
| --- | --- | --- | --- |
| Database | Neon (Postgres) | free project, no card | account on `eng.ramez.ragae@gmail.com` |
| App | Render (Web Service, Node) | free instance, no card | same account; deploys from a Git repo |

Both are free of charge at the time of writing. Render's free instance sleeps after idle and takes
~30-60s to wake, which is acceptable for a client preview but should be mentioned to him.

## Steps

1. **Repository.** Push this project to a Git host Render can read (GitHub is fine, account under
   `eng.ramez.ragae@gmail.com`). `.gitignore` already excludes `node_modules`, `.next`, `.data`,
   `.env*`.
2. **Database.** Create a Neon project, copy its pooled connection string
   (`postgresql://…?sslmode=require`).
3. **Render web service.**
   - Build command: `npm ci && npx next build`
   - Start command: `npx next start -p $PORT`
   - Health check path: `/`
   - Environment:
     - `DATABASE_URL` = the Neon string
     - `ADMIN_SETUP_TOKEN` = a long random string (this replaces `.data/setup-token.txt` on a host
       with no persistent disk)
     - `NEXT_PUBLIC_SITE_URL` = the Render URL
     - `NODE_VERSION` = `22`
4. **First boot.** Open `https://<service>.onrender.com/admin/setup`, paste `ADMIN_SETUP_TOKEN`,
   create the super admin (strong generated password, stored in the vault, never in the repo).
5. **Verify before sharing.** Open the URL, check the homepage in Arabic, switch to English, open a
   listing, log in to `/admin`, and only then send the link.

## Known gap

The PostgreSQL branch in `src/lib/db.ts` + `SCHEMA_POSTGRES` has **not been run against a real
Postgres yet** — everything so far ran on SQLite. The first deployment must be tested against the
live database (create a property, publish it, submit a lead) before the link goes to the client.
Local SQLite stays the reference implementation.

## Not needed for the preview

- Custom domain (brief: no domain purchase). The `*.onrender.com` URL is the preview.
- Email sending: enquiry and appointment notifications are stored in the admin; no SMTP is wired.
- Uploads on a free host have no persistent disk, so the media library stores images on the
  instance filesystem. For a durable setup, move uploads to object storage later.

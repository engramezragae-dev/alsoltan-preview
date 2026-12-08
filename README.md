# AL SOLTAN — bilingual real-estate marketplace + admin

Arabic-first (RTL) and English (LTR) property site with a full admin back office, built for
شركة السلطان للاستثمار العقاري (AL SOLTAN, New Nozha, Cairo).

## Stack

- Next.js 15 (App Router) + React 19 + TypeScript
- Data: SQLite through `node:sqlite` for local work; the same code runs on PostgreSQL when
  `DATABASE_URL` is set (see `src/lib/db.ts`, `src/lib/schema.ts`)
- No paid services, no external SaaS, fonts self-hosted in `public/fonts`

## Run locally

```bash
npm install
npx next build
npx next start -p 3000     # http://localhost:3000
```

First run creates `.data/alsoltan.db` and seeds settings, homepage sections, categories and areas.

### First admin

1. Open `/admin/setup`.
2. Paste the one-time token from `.data/setup-token.txt` (or set `ADMIN_SETUP_TOKEN`).
3. Create the super admin. The setup route closes itself once a user exists.

Roles: `super_admin`, `admin`, `property_manager`, `sales_employee` (see `src/lib/auth.ts`).

## What is in here

| Area | Route |
| --- | --- |
| Home (sections driven by `homepage_sections`) | `/` |
| Listings with filters, sort, grid/list, pagination | `/properties` |
| Listing detail, gallery, enquiry + viewing request | `/properties/[slug]` |
| About / services / contact / privacy / favourites | `/about`, `/services`, `/contact`, `/privacy`, `/favorites` |
| Admin dashboard, properties, leads, appointments, homepage CMS, media, users, settings, activity log | `/admin` |

## Demo data

The admin overview has **Add demo listings** / **Remove all demo listings**. Demo rows are
`is_demo = 1`, carry a "بيانات تجريبية / Demo" badge on the public site and in the admin, and are
removed in one action before launch. Demo images are generated placeholders in `public/demo/`.

## Content rules baked into the data

- Contact details come from settings. Confirmed ones show publicly; anything without a source is
  stored empty and flagged `needs_confirmation`, and the public site hides it.
- About text is the client's own Facebook page description, translated.
- Social-proof numbers are stored with the date they were captured.
- Maps render only when a property has coordinates.

## Tests

```bash
node scripts/e2e.mjs        # needs the server running; writes /tmp/e2e-summary.json
node scripts/shots.mjs      # screenshots into /downloads/shots
```

## Deployment

See `DEPLOY.md`.

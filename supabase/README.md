# Floral Vibe Studio dashboard

The Vercel build creates the public website and the separate `/admin` dashboard. Run `node vercel-build.mjs` followed by `node admin-test.mjs` for local build checks. Requests in the test use simulated responses. The public website keeps its bundled gallery when the database is unavailable.

## Setup

1. Use a dedicated Supabase project with confirmed email and password authentication. Apply `studio.sql` once. It creates two public tables with row level security, a private staff list and a public media bucket.
2. In Authentication → Users, create individual confirmed accounts for the approved team. Verify ownership of each address. Keep public email signups disabled if creating accounts manually. Never put passwords or admin API keys in this repository.
3. Use the SQL editor to add each verified team member to the private staff list. Substitute the actual address privately.

```sql
insert into studio_private.editors(email)
values (lower('editor@example.com')) on conflict do nothing;
```

4. Set `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` in Vercel and redeploy. Only use the public key beginning with `sb_publishable_`. The client exposes both values by design.
5. Visit `/admin`. Check a saved change after refreshing the homepage. An editor can update the site text, contacts, gallery titles, categories and visibility. Reviews display the existing curated list. New reviews go to Google Maps.

## Media and access

Use only media cleared for public display. Hidden files can still be opened by direct link. Hiding a gallery item does not remove photos used separately in the hero or story. To revoke editing, remove the email from the private staff list and revoke the user's sessions in Supabase. Each page load requires a fresh sign-in. Videos play on demand.

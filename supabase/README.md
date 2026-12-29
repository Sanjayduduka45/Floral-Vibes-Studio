# Floral Vibe Studio dashboard

The Vercel build creates the public website and the separate `/admin` dashboard. Run `node vercel-build.mjs` followed by `node admin-test.mjs` for local build checks. Requests in the test use simulated responses. The public website keeps its bundled gallery when the database is unavailable.

## Setup

1. Use a dedicated Supabase project with confirmed email and password authentication. Apply `studio.sql` then `management.sql` once. They create RLS tables, a private staff list and a private bucket.
2. In Authentication → Users, create individual confirmed accounts for the approved team. Verify ownership of each address. Keep public email signups disabled if creating accounts manually. Never put passwords or admin API keys in this repository.
3. Use the SQL editor to add each verified team member to the private staff list. Substitute the actual address privately.

```sql
insert into studio_private.editors(email)
values (lower('editor@example.com')) on conflict do nothing;
```

4. Set `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` in Vercel and redeploy. Only use the public key beginning with `sb_publishable_`. The client exposes both values by design.
5. Visit `/admin`. Check a saved change after refreshing the homepage. An editor can update the site text, contacts, gallery titles, categories and visibility. Reviews are editable copies. New reviews go to Google Maps.

## Media and access

Use only media cleared for public display. The media endpoint checks access for each request. Previously downloaded copies and originals in the public Git repository remain accessible. Uploaded media can be permanently deleted. Built-in designs can be hidden and restored. To revoke editing, remove the email from the private staff list and revoke the user's sessions in Supabase. A refresh token in session storage restores access on reload after a fresh staff check. Sign out on shared devices. Videos play on demand.

# Butwal Civic

A civic issue reporting prototype for Butwal, Nepal, aligned with UN Sustainable Development Goal 11.

## Stack
- React 18, Vite, React Router
- Supabase Auth, PostgreSQL, Storage and Realtime-ready schema
- Leaflet + OpenStreetMap
- Lucide React, custom responsive CSS

## Requirements
Node.js 18+ and npm.

## Run locally
```bash
npm install
cp .env.example .env
npm run dev
```
Open the local URL printed by Vite. Supabase credentials are required to load and submit real reports.

## Supabase setup
1. Create a Supabase project.
2. Copy the Project URL and anon/public key into `.env` as `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
3. Run `supabase/schema.sql` in the Supabase SQL Editor. The schema can be rerun safely; it creates missing objects and adds `image_data` to existing report tables.
4. Report photos are stored as base64 data URLs in the `image_data` column.
5. In Authentication settings, configure email sign-up and your preferred email confirmation settings.
6. Add `reports` to the `supabase_realtime` publication if it was not added by the migration. The schema includes a guarded attempt.
7. Restart Vite after changing `.env`.

## Create the first municipal staff account securely
1. Register a normal account through the app.
2. In Supabase SQL Editor, verify the intended account's UUID and promote it manually:
```sql
update public.profiles
set role = 'municipal_staff'
where id = 'REPLACE-WITH-VERIFIED-USER-UUID';
```
Sign out and back in after promoting the account. The **Staff dashboard** link will then appear in the header. Never expose the service-role key in frontend code. Do not provide role editing in the client. Keep SQL Editor access restricted to trusted project administrators.

## Routes
- `/` public homepage
- `/explore` public issue explorer and map
- `/report/:id` public report details
- `/login`, `/register`
- `/dashboard` citizen dashboard
- `/report/new` authenticated report form
- `/municipal`, `/municipal/reports`, `/municipal/reports/:id` staff workspace

## Deployment to Vercel
1. Push this folder to a Git repository.
2. Import the repository into Vercel; framework preset Vite.
3. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in Vercel project environment variables.
4. Deploy. Configure SPA fallback if needed; Vercel's Vite integration generally handles this automatically.

## Important implementation notes
- This is a hackathon starter implementation, not a certified municipal production service.
- Public report SELECT policy currently permits reading report rows. For a production deployment, replace direct table reads with a public view or RPC that omits `reporter_id` and any future private fields; keep private reporter data inaccessible to anon clients.
- Report image uploads use private storage paths. Generate signed URLs in the UI before rendering uploaded images in a production workflow.
- Realtime publication is prepared in SQL; subscribe to report changes only where needed and clean up subscriptions when components unmount.
- Add server-side validation, rate limiting, moderation/abuse reporting, and end-to-end tests before public launch.

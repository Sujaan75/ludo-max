# Ludo Room
## Setup
1. Create a Supabase project. Authentication > Sign In / Providers: enable anonymous sign-ins.
2. Database > Extensions: enable pg_cron. Run `supabase/schema.sql` in the SQL editor.
3. Deploy the game server: `npx supabase login`, `npx supabase link --project-ref YOUR_REF`, `npx supabase functions deploy game`
4. Put the project URL and anon (public) key in `config.js`. Never put the service-role key there; the function receives it automatically.
5. Get a free GIPHY API key (Tenor's API was shut down on 30 June 2026).

## Run locally
`npx vercel dev` with `GIPHY_API_KEY=...` in `.env.local`. Rule tests: `node test.mjs`

## Deploy
Push to GitHub, import the repo in Vercel (framework: Other, no build command), add the `GIPHY_API_KEY` environment variable, deploy.

## Rules
A 6 leaves base and gives another turn; so do captures and reaching home. Three 6s forfeit the turn. Star and start squares are safe. Home needs an exact roll. Toggles are in `rules.js` (`CFG`); redeploy the function after changes.

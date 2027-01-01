# Open Chess

A local-first browser chess app with guest sessions, saved local profiles, pass-and-play, and a random-move bot. Supabase accounts optionally sync player profiles, records, and finished-game PGNs.

## Run locally

```sh
npm install
npm run dev
```

## Supabase setup

1. Enable Email authentication in the Supabase dashboard.
2. Set the local Site URL to `http://localhost:5173` and allow both `http://localhost:5173/**` and `http://127.0.0.1:5173/**` as redirects.
3. Run [`supabase/setup.sql`](./supabase/setup.sql) in the Supabase SQL Editor. It creates the profile and game tables, enables row-level security, and adds the atomic game-recording function.
4. Create `.env.local` in the project root:

   ```text
   VITE_SUPABASE_URL=your-project-url
   VITE_SUPABASE_PUBLISHABLE_KEY=your-publishable-key
   ```

   Use only the publishable key in the browser app. Never expose the database password or a `service_role` key.
5. Restart the dev server. Sign up or log in from the app to load the cloud profile and games.

Guests and locally created profiles remain in browser storage. Signed-in accounts use Supabase Auth and Postgres. The bot selects a random legal move.

## Checks

```sh
npm test
npm run lint
npm run build
```

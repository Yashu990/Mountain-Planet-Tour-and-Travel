# Mountain-Planet-Tour-and-Travel

Treks, tours and Himalayan adventures — one project in two parts: **frontend** and **backend**.

```
frontend/
  app/   Android / iOS app   (design: frontend/app/newdegine.md)
  web/   website             (React + Vite, deployed on Vercel)
backend/ Supabase — one database, logins and bookings shared by the app and the website
```

| Folder | What it is |
| --- | --- |
| [`frontend/app/`](frontend/app/) | The Android / iOS app (React Native, Expo SDK 58, Expo Router). Run it with `cd frontend/app && npm install && npx expo start`. |
| [`frontend/web/`](frontend/web/) | The website (React + Vite + Tailwind; brought in from the MountainPlanetwebiste repo with its history). `cd frontend/web && npm install && npm run dev`. On Vercel set Root Directory to `frontend/web`. |
| [`backend/`](backend/) | Supabase backend: database tables, security rules, seed data, photo storage and Edge Functions. |
| [`frontend/app/newdegine.md`](frontend/app/newdegine.md) | The design the app follows now: red on white / pale blue-grey, charcoal text, Roboto, 4–12px corners. ([`frontend/app/degine.md`](frontend/app/degine.md) is the earlier warm cream design.) |
| [`CHECKLIST.md`](CHECKLIST.md) | What is built, what switches on with your keys, and what only you can provide. |

The app works on its own with bundled content. Connect it to the backend (see `backend/README.md`)
to get live trip data, shared Traveller Stories, trip requests emailed to the team, and accounts
that sync saved journeys.

## History

This project started from the Mountain Planet website repo. The website code was removed after its
photos, logos, trip data, Planet AI logic and Supabase SQL were moved into `frontend/app/` and `backend/`.
Two hidden malware payloads were found in that website code (`init` and `eslint.config.js`) and are
gone; if anyone ran `npm run dev`, `npm run build` or `npm run lint` in the old repo, treat that
machine as exposed and rotate its passwords and keys.

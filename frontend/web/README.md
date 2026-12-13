# Mountain Planet Nepal

React + TypeScript + Vite + Tailwind site for Mountain Planet Nepal.

```
mountain-planet/
  frontend/   the website (React + Vite): src/, public/, package.json …
  backend/    Supabase backend shared with the app: migrations, Edge Functions
  vercel.json tells Vercel to build frontend/ and serve frontend/dist
```

```bash
cd frontend
npm install
npm run dev     # local preview
npm run build   # production build (Vercel runs this)
```

Backend (from `backend/`): `npm run db:push` (database changes), `npm run functions:deploy` (Edge Functions).

## Premium redesign (29 Nov 2026)

**Brand.** Palette in `src/index.css`: white #FFFFFF, soft blue #EFF7FC, mint #EAF5EF, fresh green #39845B,
sky blue #DCEFFA, lavender #F2EEFA, charcoal #263746 (plus darker "-deep" shades for readable small text).
Headings use Fraunces, body text Plus Jakarta Sans. A faint contour-line texture (`.topo`) is the brand pattern.

**Home page** (`src/pages/Home.tsx`, sections in `src/components/home/`): five-chapter hero slider (each slide has
its own composition and colour; progress bar drives autoplay, pauses on hover/focus, respects reduced motion) →
search panel → service shortcuts → editorial destination mosaic → itinerary-led package showcase →
hotels index with image preview → homestays story → car fleet + road routes → flight route board → activities
accordion + Janakpur/Mithila spotlight → about → why choose us → traveller stories → enquiry form → footer.

**Header (latest):** the bar shows only Destinations, About and Contact, plus search, a **Menu** button and Plan your trip.
The Menu (`Header.tsx`) holds Holidays, Stays, Car Rentals, Flights (highlighted flight card), Activities, Stories, Share your
story, Saved trips and Planet AI. It is a dropdown on desktop (closes on Esc / outside click) and a slide-in drawer on phones/tablets.

**New pages:** `/flights`, `/homestays`, `/activities`, `/stays/:id` (luxury, boutique, resorts, budget, lodges).

**Search panel** (`BookingWidget.tsx`): enquiry tabs now show related *published* content (flight sectors, stay
styles, homestay regions, vehicles, road routes) — never live availability — and a clear confirmation after sending.
Optional `prefill` prop (used by `/flights?from=…&to=…`).

**Enquiry form** (`EnquiryForm.tsx`, used on Home and `/plan`): validates name and email/phone, then opens WhatsApp or
email with everything filled in and says honestly that the customer must press send.

**Company facts** live in `src/data/company.ts`. `founded`, `registration` and `memberships` are empty and hidden
until you fill them in with verified details. Flight routes, road routes and homestay regions are in `services.ts`.

**Performance:** every page except Home is loaded on demand; React and Framer Motion are split into cached chunks.

## What changed (Nov 2026)

- **Top navigation, Pinterest style** – the old left side rail is gone. Its links
  (Home, Explore, Destinations, Traveller Stories, Saved, Plan a trip, About) are now a
  pill-tab bar under the main header on tablet/desktop, and in the bottom bar on phones.
- **Traveller Stories** (`/stories`) – customers upload up to 6 photos with their name,
  country, trip, star rating and a written story. Shown as a masonry wall with a photo
  viewer, plus a "Pinned to their hearts" preview on the home page. A "Share your story"
  button is in the header, on the home page and on the stories page.
- **Security clean-up** – removed a malicious obfuscated `init` script that ran on every
  `npm run dev` / `npm run build`, and third-party session-recording / editor scripts
  that had been injected into `index.html`.

## Blue & green theme, working search (latest)

- **Colours** (`src/index.css`): white, #F4F9FC, light blue #EAF4FA, mint #EAF5EF, light green #DCEDE3,
  primary green #39845B, accent blue #3985B7, text #243746 / #667786. No cream or beige.
- **Contact details** (`src/data/tours.ts` → `CONTACT`, `SOCIAL`; `src/data/services.ts` → WhatsApp):
  mountainplanetnepal1@gmail.com · WhatsApp +977 971-7538293 · Facebook · Instagram. The website URL is no longer shown.
- **Search panel** (`src/components/BookingWidget.tsx`): six tabs with their own fields, required-field and date checks
  (no past dates, check-out after check-in, return after departure/pickup). Holiday Packages and Tours & Activities
  show real matching tours from `tours.ts`. Flights, Hotels, Homestays and Car Rentals open a request form that sends
  the exact search (destination, dates, guests…) plus the customer's name by WhatsApp or email. No fake availability.

## Travel platform update

**Editing content (no coding needed beyond changing text):** `src/data/services.ts`
- `WHATSAPP_NUMBER` – official WhatsApp (9779717538293). Used by the floating button, cards and every enquiry form.
- `PROMOTIONS` – homepage campaign banners. Set `active: false` to hide one, or `endsOn: 'YYYY-MM-DD'` to hide it
  automatically after that date. Only publish real offers.
- `PROPERTIES` – real partner hotels/homestays. Empty for now, so the Stays page shows categories and an enquiry box.
- `VEHICLES` – vehicle categories. Fill in `capacity` (e.g. 'Up to 4 passengers') once confirmed; add `img` for photos.
- Social links are in `SOCIAL` at the bottom of `src/data/tours.ts`.

**No live booking system is connected.** Flight, hotel, homestay and car searches open WhatsApp (or the email form)
with the details filled in, and say clearly that they are enquiries. Holiday-package and activity searches search the
site's own tours.

New pages: `/stays`, `/car-rentals`, `/contact`, `/faq`. New components: `HeroSlider`, `Cards`, `WhatsApp`.

## Light redesign

- **Light palette** in `src/index.css`: white `#FFFFFF`, `#F8FAF7`, soft cream `#FAF7F0`, light sage `#EAF1E9`,
  primary green `#648B70`, soft green `#A9C4AD`, light gold `#D6B978`, text `#26352D` / `#78847B`. Slightly deeper
  shades of the green, gold and secondary text are used for buttons and small text so they stay readable.
- **Logos for light backgrounds**: `public/logo-full-dark.webp`, `logo-wordmark-dark.webp`, `logo-tagline-dark.webp`
  (the same logo with dark lettering).
- Home page: white navigation, hero "Discover Nepal, Beyond the Ordinary.", search panel, destination mosaic,
  featured travel experiences, a cultural tours banner, a storytelling culture section, why travel
  with us, traveller stories, plan-your-trip section and a light footer.

## Earlier redesign (Nov 2026)

- **New brand palette** in `src/index.css` (`@theme`): Deep Forest Green `#173F35`, Dark Green `#102D26`,
  Warm Cream `#F7F5EF`, Muted Gold `#C5A46D`, Soft Sage `#DCE7DF`. Old token names (`night`, `ember`…) are
  kept, so every page uses the new colours. Headings use Playfair Display, body text DM Sans.
- **Header**: compact green bar with Home, Destinations, Tours, Experiences, About Us, Traveller Stories,
  Contact and a **Book Your Trip** button; slide-in menu on phones and tablets. The old phone bottom bar
  is replaced by the menu, and the "Ask MP" chat button now shows on phones too.
- **Home page**: hero with search panel, 9 popular destinations, featured tours (with tabs per tour type),
  Why choose us, Explore Nepal's culture, Traveller Stories, a plan-your-trip call to action and a new footer.
- **Janakpur** was added to `src/data/destinations.ts` and `src/data/placeStories.ts`. It shows
  an illustration until you add a photo: save it as `public/img/janakpur.jpg`
  (landscape, ideally 1600px+ wide) and it is used automatically.
- **Social media links**: add your profile URLs to `SOCIAL` at the bottom of `src/data/tours.ts`; the icons
  appear in the footer only for the links you fill in.
- Star ratings and review counts from `tours.ts` are no longer shown on tour cards or tour pages (they could
  not be verified). The data is still in the file if you want to show real figures again.

## Security note (again)

The obfuscated `init` script was found in the repository again, and the same hidden code had been appended
to `eslint.config.js` (pushed far off-screen with tabs). Both were removed and `package.json` no longer runs
`node init`. If this code keeps coming back, someone with write access to the repository, or a machine
used to push to it, is likely compromised: change your GitHub password, review collaborators and access
tokens, and scan the computer used for development.

## Turning on shared Traveller Stories (≈10 minutes, free)

Until this is set up, a story only shows on the device of the person who posted it.
To make uploads visible to everyone (after you approve them):

1. Create a free project at [supabase.com](https://supabase.com).
2. In Supabase open **SQL Editor → New query**, paste the contents of
   `supabase/stories.sql`, and click **Run**.
3. In Supabase open **Project Settings → API** and copy the **Project URL** and the
   **anon public** key.
4. In Vercel open your project → **Settings → Environment Variables** and add:
   - `VITE_SUPABASE_URL` = the Project URL
   - `VITE_SUPABASE_ANON_KEY` = the anon public key
5. Redeploy. New stories now arrive in Supabase **Table Editor → stories**. Tick
   **approved** on a row to publish it on the site; delete the row to reject it.

Photos are resized in the visitor's browser before upload (max ~1800px JPEG), so they
stay small and load fast.

## Backend: shared Supabase project (Nov 2026)

The website uses the **same Supabase project as the Mountain Planet app** (backend in `backend/`:
migrations + Edge Functions). One set of customer accounts, saved trips, stories, enquiries, bookings, stays and partners.

Settings: `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (publishable key) in `frontend/.env.production` / `frontend/.env.local`.
Never put the secret / service_role key in the website.

| Website | Supabase |
| --- | --- |
| Log in, sign up, forgot / reset password, profile | Supabase Auth + `profiles` |
| Saved trips (synced with the app) | `saved_trips` |
| Traveller stories + photos | `stories` + `story-photos` bucket |
| Plan a Trip form, package / activity requests | Edge Function `submit-enquiry` → `enquiries` |
| Hotel / homestay / car / flight requests | Edge Function `create-booking` → `bookings` |
| Hotels & homestays “Book online”, `/book/:slug` | `stays`, `stay_rooms`, `quote_stay`, `request_stay_booking` |
| My bookings: accept price, pay, cancel | `accept_booking`, `cancel_booking`, Edge Function `create-payment` |
| Delete account | Edge Function `delete-account` |

Code: `frontend/src/lib/supabase.ts` (client), `frontend/src/lib/auth.tsx` (accounts), `frontend/src/lib/backend.ts`, `frontend/src/lib/partner.ts` (partner portal), `frontend/src/lib/admin.ts` (staff panel), `frontend/src/lib/stories.ts`.

Supabase setup needed once:
1. Deploy the Edge Functions from `backend/`: `npm run functions:deploy` (and `npm run db:push` for database changes).
2. Authentication → URL Configuration → Redirect URLs: add the website, e.g. `https://your-site.vercel.app/**`, so
   confirmation and password-reset emails can open the website.
3. Website payments: set `WEBSITE_ORIGINS` (comma separated website addresses) in the functions' secrets, using the
   updated `create-payment` function.

# Mehfooz: build plan

Tareekh: 25 December 2026. Kaam hone par "Status" aur phase ke checkbox update karte jayein.

## 1. Kya bana rahe hain

Ek hi responsive web app, jo phone par PWA ke taur par install hoti hai. Native mobile app nahi banegi. Design ki "App" screens (390px) isi website ka phone layout hain.

| Hissa | Kis ke liye | Screens |
|---|---|---|
| Landing page | Sab | SiteHome |
| Web app + PWA | Donor aur family | Home, Request, Search, Track, Alert, Check, Profile |
| Console | Blood bank ka staff | Overview, Live map, Donors |
| Backend | Sab ke peeche | API, donors se baari baari poochne wala engine, push alerts |

### Status

| Cheez | Halat |
|---|---|
| Monorepo, Next.js 16, Express 5, TypeScript | Ho gaya |
| Design tokens, white-label config, shared components | Ho gaya |
| Design ki tamam screens: app, landing, console (phone + desktop) | Ho gayin, asli data par |
| Backend base: env, DB client, Supabase client, `/api/health`, error handler | Ho gaya |
| Database, tables, RLS | Ho gaya |
| Super admin, staff login, Team, Settings (`docs/SCREENS.md`) | Ho gaya. Chalane ke liye sahi `SUPABASE_SECRET_KEY` chahiye |
| Donor/family login, engine (rounds, haan/na, dobara search), seed data | Ho gaya |
| Asli SMS, push, PWA, domain se branding, deploy | Baqi |

## 2. Architecture

```
Phone (PWA) / Desktop browser
          |  HTTPS, ek hi domain
     Caddy (reverse proxy, har client ke domain ka SSL)
          |-- /api/*  --> Express  :4000 --> Supabase (Postgres + Auth)
          |                  |-- engine: har 2 second due requests dekhta hai
          |                  '-- web push --> donor ka phone
          '-- baqi sab --> Next.js :3000
```

**Ek hi domain kyun:** login cookie httpOnly reh sakti hai, CORS ka masla nahi aata, aur frontend ko kisi env ki zaroorat nahi parti. Development mein Next.js ka rewrite `/api/*` ko `localhost:4000` par bhejega.

### Stack

| Kaam | Choice | Wajah |
|---|---|---|
| Frontend | Next.js 16, React 19, Tailwind v4 | Pehle se laga hai |
| Live data | SWR, har 3 second refresh | Phone background mein jaye to khud rukta aur wapas aane par khud chalta hai. WebSocket se kam kaam |
| Backend | Express 5, TypeScript, Zod (input check) | Pehle se laga hai |
| Database | Supabase Postgres, Prisma 8 | Types aur transactions, zaroorat par row lock |
| Migrations | Prisma, `backend/migrations/` | Schema git mein rahe |
| Login | Supabase Auth, Express ke zariye | Phone OTP aur staff password dono deta hai. Password Supabase rakhta hai, session hamari `sessions` table mein taa ke foran band ho sake |
| Rounds ka timer | Database mein `next_round_at` column + backend loop | Server restart ho to bhi request nahi bhoolti. Redis ya alag queue nahi chahiye |
| Alerts | Web Push (`web-push` + VAPID keys) | Muft, native app ke baghair |
| PWA | Next.js ka `app/manifest.ts` + apna chhota service worker | Next 16 ke docs ka tareeqa, extra library nahi |
| Map | Pehle design wala drawn map, baad mein MapLibre + OpenFreeMap | Pehle version mein map par time na lage |
| Hosting | Ek server (VPS): Caddy + Next + Express | Engine ko hamesha chalta server chahiye, serverless par nahi chalega |

## 3. PWA: kya chalega, kya nahi

| Cheez | Android | iPhone |
|---|---|---|
| Home screen par install | Haan | Haan, Share > Add to Home Screen se |
| Push alert | Haan, browser mein bhi | Sirf install karne ke baad, iOS 16.4+ |
| App band ho to alert | Haan | Haan |
| Background mein live GPS | Nahi | Nahi |

Is ka plan par asar:

1. **"14 min" live GPS nahi hoga.** Donor ke "I'm coming" dabane par faasle se arrival time nikalega aur countdown chalega. Pohanchne ki tasdeeq staff karega.
2. **iPhone par pehle install, phir login.** iPhone par installed app ka login Safari se alag hota hai. Ulta karein to donor ko OTP do dafa karna parega.
3. **Push ki guarantee nahi hoti** (battery saver, net band). Is liye service worker alert milte hi backend ko batayega. Khabar na aaye to SMS backup ya staff ki call.
4. Net na ho to app ka shell aur "You're offline" dikhega. Offline request nahi bhej sakte.

## 4. Frontend

### Routes

Landing `/` par aayegi, is liye maujooda Home `/home` par jayegi. PWA `/home` se khulegi.

| Route | Screen | Login |
|---|---|---|
| `/` | Landing (static, SEO) | Nahi |
| `/home` | Home | Nahi, login ho to apni group ki alert |
| `/request` | Request form | Submit par phone OTP |
| `/requests/[id]` | Search, phir donor milte hi Track | Sirf request wala |
| `/alerts` | Meri alerts | Donor |
| `/alerts/[id]` | Alert: haan ya na | Donor |
| `/check` | Can I donate today? | Nahi, jawab save nahi hote |
| `/profile` | Profile | Donor |
| `/join`, `/login` | Donor registration, aur sab ka login | Nahi |
| `/dashboard`, `/map`, `/donors`, `/team`, `/settings` | Staff portal | Staff |
| `/admin` | Super admin | Super admin |

Code teen route groups mein: `(site)`, `(app)`, `(console)`. Har ek ka apna layout.

### White-label

`config/client.ts` ki jagah client ka data domain se aayega (`GET /api/client`). Naam, logo, accent aur PWA ka naam/icon isi se banenge. Components mein kuch nahi badlega, wo pehle hi CSS variables par hain.

### Jo design mein nahi hai

Ye states asal app mein aayengi. Inhein maujooda style mein hi banayenge:

- Login/OTP kisi draft mein nahi. "Become a donor" sirf purane Draft 3 mein hai.
- Notification ki ijazat aur iPhone install ke steps.
- Alert: "kisi aur ne haan kar di", ya request cancel ho gayi.
- Search: koi donor nahi mila, staff call kar raha hai.
- Track: 2 ya zyada units, yani ek se zyada donors.
- Loading, error, offline, aur khaali lists.
- Landing aur console ka phone layout (design sirf 1440px par hai).
- Text mein "he/his" ki jagah donor ka naam, kyun ke donor koi bhi ho sakta hai.

## 5. Backend

### Tables

Har table mein `client_id`, taa ke ek blood bank ka data doosre ko kabhi na dikhe.

| Table | Kya rakhti hai |
|---|---|
| `clients`, `client_domains` | Naam, logo, accent, sender name, phone, domains |
| `alert_rules` | Har urgency ke donors per round, waqfa, staff call ka time |
| `hospitals` | Naam, lat/lng |
| `staff` | User, role (admin / staff) |
| `donors` | User, naam, group, max km, alerts on/off, aakhri donation |
| `donor_areas` | Ghar aur kaam ka ilaqa, lat/lng |
| `push_subscriptions` | Donor ke har phone ka push address |
| `requests` | Group, units, hospital, urgency, phone, status, round, `next_round_at`, `needs_staff` |
| `alerts` | Kis donor se poocha, round, faasla, delivered, jawab, ETA, arrived |
| `request_events` | Timeline (console ka log aur Play) |
| `calls` | Staff ki calls ka nateeja |
| `donations` | Donation ki tareekh, hospital, istemal hui ya nahi |

Request ka status: `searching` > `found` > `arrived` > `closed`, ya `cancelled`.
Alert ka status: `asked` > `accepted` / `declined` / `stood_down`, phir `arrived` / `backed_out` / `no_show`.

### Engine (asal product yehi hai)

1. Request aate hi pehla round foran.
2. Donors chunna: same group, alerts on, donor ki apni max km ke andar, haal hi mein donate nahi kiya, had se zyada nahi poocha gaya, kisi aur request par nahi ja raha. Sab se qareeb pehle.
3. Daira 5, phir 10, phir 15 km. Ek daire mein log poore na hon to usi waqt agla daira.
4. Waqfa poora aur jawab nahi: agla round. Purane round wala donor phir bhi haan kar sakta hai.
5. "I'm coming" atomic hai: ek hi SQL update jagah check bhi karta hai aur bharta bhi. Do donors ek jagah nahi le sakte.
6. Units poore: baqi sab ko "stand down" ka push.
7. Donor mana kar de ya ETA + grace tak na pohanche: search dobara shuru.
8. Staff ka time aa jaye ya donors khatam hon: `needs_staff`, console mein "Needs you".

| Urgency | Donors per round | Agla round | Staff call |
|---|---|---|---|
| Now | 10 | 1 min | 3 min |
| Today | 5 | 5 min | 20 min |
| Later (Planned) | 3 | 30 min | 2 ghante |

Ye design ke andazay hain. Code mein nahi, `alert_rules` mein rahenge. Do numbers design mein nahi hain aur blood bank se poochne hain: do donations ke darmiyan kitne din, aur donor se zyada se zyada kitni dafa poochein.

### API

| Endpoint | Kaam |
|---|---|
| `GET /api/client` | Domain se branding, hospitals, cities |
| `POST /api/auth/otp`, `/verify`, `/staff`, `/logout`, `GET /api/me` | Login |
| `GET /api/home` | Meri group ki alert, qareebi requests |
| `POST /api/requests`, `GET /api/requests/:id`, `POST .../cancel` | Family |
| `POST /api/donors`, `PATCH /api/donors/me` | Registration, settings |
| `GET /api/alerts`, `GET /api/alerts/:id`, `POST .../accept`, `.../decline`, `.../back-out`, `.../delivered` | Donor |
| `GET /api/push/key`, `POST` / `DELETE /api/push/subscriptions` | Push |
| `GET /api/console/overview`, `/requests/:id`, `/donors`, `/requests/:id/call-list` | Console |
| `POST /api/console/requests/:id/calls`, `.../arrived`, `.../cancel` | Staff ke kaam |

### Security

- Login token httpOnly, SameSite cookie mein. JavaScript usay nahi parh sakta.
- Login ke liye har request par alag Supabase client. Shared admin client par login karne se us ki pehchan us user ki ho jati hai.
- Har query mein `client_id`. Is ka alag test: client A ka staff client B ka data mange to 404.
- Sab tables par RLS on, bina policy ke, taa ke Supabase ki public API se kuch na nikle.
- Donor ka phone family ko API se bhi nahi jayega, sirf staff ko.
- OTP aur request par rate limit. Ek phone se ek waqt mein ek active request. Staff jhooti request cancel kar sakta hai.
- Test results kahin save ya show nahi honge.
- Naye env: `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`, baad mein SMS ki key. Sab `backend/.env` mein.

## 6. Phases

Har phase ke aakhir mein: build + lint pass, design ke screenshots se comparison, phir aap ka review.

### Phase 0: Safai
- [ ] Ab tak ka kaam commit
- [x] Home ko `/` se `/home` par, route groups, nav links
- [ ] Aap: `DATABASE_URL` aur `SUPABASE_SECRET_KEY` `backend/.env` mein

### Phase 1: App screens (mock data)
- [x] Request, Search, Track (abhi `/request/search` aur `/request/track`, asli data par `/requests/[id]`)
- [x] Alert, Check, Profile
- **Mukammal jab:** Home se Request, Search, Track tak click kar ke jaya ja sake, phone aur desktop dono par.

### Phase 2: Landing page
- [x] SiteHome desktop + phone layout, SEO tags
- **Mukammal jab:** buttons sahi jagah le jayein aur 390px par kuch na toote.

### Phase 3: Database aur login
- [x] Migrations, RLS
- [x] Super admin portal, staff login, invite links, Team, Settings
- [x] Seed data (Karachi ke hospitals, farzi donors)
- [ ] Domain se client pehchanna (landing aur donor app ki branding)
- [x] Phone OTP, `/join`, `/login` (OTP abhi development mein backend terminal mein chhapta hai; SMS provider Phase 6 mein)
- **Mukammal jab:** naya donor register ho kar apna profile dekhe aur badle.

### Phase 4: Engine aur asli data
- [x] Rounds, atomic accept, stand down, dobara search
- [x] App screens mock se asli API par
- [x] Tests: `backend/test/requests.test.ts`
- **Mukammal jab:** do browsers mein family request kare, donor haan kare, aur family ko foran dikhe.

### Phase 5: PWA aur push

Tafseeli plan: `docs/NOTIFICATIONS.md`.

- [ ] Manifest, icons, service worker, install aur ijazat ki screens
- [ ] Alert, stand down aur delivered ka push
- **Mukammal jab:** asli Android aur iPhone par, app band ho tab bhi, alert aaye. Is ke liye HTTPS chahiye, to staging deploy isi phase mein hoga.

### Phase 6: Console
- [x] Overview, Live map (asli Karachi map), Donors aur call list: UI
- [x] In screens ko asli data se jorna
- [x] "Arrived" aur call ka nateeja
- **Mukammal jab:** staff "Needs you" se call kar ke request poori kar sake.

### Phase 7: Launch
- [ ] Production server, domain, SSL, backup, error logging
- [ ] Asli SMS OTP, test numbers hatana
- [ ] Ek blood bank ke sath pilot

### Baad mein (pehle version mein nahi)
- Urdu voice request. Tab tak "Say it in Urdu" button chhupa rahega, taa ke jhoota feature na dikhe.
- SMS backup alerts, donors ko wapas invite, Reports, Setup screen, QR sign-up, Urdu interface.

## 7. Jo aap ko karna ya tay karna hai

| Kya | Kab tak | Mera mashwara |
|---|---|---|
| `.env` mein sahi `SUPABASE_SECRET_KEY` (`sb_secret_...`) | Abhi | Chat mein na bhejein. Phir `npm run admin:create -w backend` |
| SMS provider (OTP ke liye) | Abhi se shuru | Vendors sender name ki manzoori ka waqt kuch din se kuch hafte batate hain. Tab tak Supabase ke test numbers par kaam chalega |
| Server aur domain | Phase 5 se pehle | Ek VPS kaafi hai |
| Pilot blood bank | Phase 4 tak | Alert rules, donation ka waqfa, aur staff ka asal tareeqa unhi se pakka hoga |
| Same group ya compatible group bhi? | Pilot se pehle | Shuru mein sirf same group, jaisa design mein hai. Baqi faisla blood bank ka |

## 8. Bare khatre

| Khatra | Bachao |
|---|---|
| Donor ko push na mile | Delivered check, staff call list, baad mein SMS |
| iPhone par install na karein | Join ke waqt seedhe steps, warna staff call list mein rahein |
| Jhooti requests | OTP, rate limit, staff cancel |
| Shuru mein donors kam | Blood bank ki maujooda donor list se shuruat |
| SMS ki manzoori mein der | Aaj hi apply karein, sab se lamba intezar yehi hai |

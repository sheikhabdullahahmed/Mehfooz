# Notifications ka plan

Halat: **manzoori ka intezar, code shuru nahi hua.**

## Faisla: Web Push, Firebase nahi

App ek website hai jo phone par install hoti hai. Web Push us par seedha chalta hai: muft, koi account nahi, app band ho tab bhi alert. Firebase native app (Play Store / App Store) ke liye chahiye hoga, agar kabhi banayi.

## Kis ko, kab, kya

| # | Kis ko | Kab | Alert | Dabane par |
|---|---|---|---|---|
| 1 | Donor | Us ke group ki request, us ka round aaya | "O− needed now. Indus Hospital, 2.8 km" | `/alerts` |
| 2 | Donor | Units poore ho gaye ya request cancel | "Someone is on the way. You can stand down." | `/home` |
| 3 | Staff | Request ko staff ki zaroorat (3 min tak koi nahi mila) | "O− at Indus needs you" | `/donors` |
| 4 | Staff | Donor ne haan kaha, ya haan keh kar nahi aa raha | "Bilal is coming, about 12 minutes" | `/map` |

- Alert mein mareez ya family ka naam aur phone kabhi nahi: lock screen koi bhi dekh sakta hai.
- Alert bank ke `senderName` se jata hai, Mehfooz ke naam se nahi.
- Donor ki apni hadein lagu rahengi: alerts off, kitni door, mahine mein kitni dafa.

## Kaam kaise karega

1. Staff "Turn on alerts" dabata hai, phir browser ijazat maangta hai. Page khulte hi khud nahi poochna: ek dafa "Block" ho jaye to dobara poocha nahi ja sakta.
2. Browser is phone ka ek push address deta hai, jo backend `push_subscriptions` mein rakhta hai.
3. Kuch hone par backend us address par alert bhejta hai. Service worker app band hone par bhi dikhata hai.
4. Service worker backend ko batata hai ke alert dikh gaya (delivered). Khabar na aaye to staff call karega, baad mein SMS.
5. Address purana ho jaye (404 / 410) to backend use mita deta hai.
6. Logout par ya access band hone par us phone ka address bhi mit jata hai.

## Kya banega

**Database:** `PushSubscription`: `endpoint` (unique), `p256dh`, `auth`, aur `staffId` ya `donorId` mein se ek, `bloodBankId`, `lastSeenAt`. `@@rls` ke sath, migration se.

**Backend:** `web-push` package. `src/lib/push.ts` (bhejna aur purane address mitana), console ke routes: `GET /push/key`, `POST` / `DELETE /push/subscriptions`, `POST /push/test`. Endpoint sirf https aur jani pehchani push services ka qabool ho, warna koi hamare server se kahin bhi request karwa sakta hai (SSRF).

**Frontend:** `public/sw.js`, `app/manifest.ts` aur icons, Settings mein "Alerts on this phone" card: on / off / blocked / iPhone par pehle install ke steps, aur "Send a test alert".

**Env (`backend/.env`):** `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`. Frontend public key backend se leta hai, us ki koi env file nahi.

## Tarteeb

| Qadam | Kya milega | Kis cheez ka intezar |
|---|---|---|
| A. Staff ka test alert | Settings se button, computer aur phone par asli alert | Kuch nahi, abhi ho sakta hai |
| B. Asli phones par test | Android aur iPhone, app band ho tab bhi | HTTPS wala domain |
| C. Staff ke asli alerts (3, 4) | "Needs you" khud aaye | Requests aur engine (Phase 4) |
| D. Donor ke alerts (1, 2) | Asal product | Donor login (SMS provider) aur engine |

## Aap ko kya karna hai

1. **Qadam A:** ek command se VAPID keys banana aur `backend/.env` mein lagana, sath contact email. Command qadam A ke sath milegi.
2. **Qadam B:** server aur domain. iPhone par iOS 16.4+ aur Share > Add to Home Screen zaroori.
3. **Qadam D:** SMS provider.

VAPID keys ek dafa ban jayein to badalni nahi: badalne par har phone ko dobara alerts on karne parenge.

## Khatre

| Khatra | Bachao |
|---|---|
| Phone battery saver mein ho ya net band ho | Delivered check, phir staff ki call |
| User "Block" kar de | Pehle hamara button, phir browser ka sawal. Block par theek karne ke steps |
| Mare hue addresses jama hon | 404 / 410 par mitana |
| Zyada alerts se log band kar dein | Mahine ki had, sirf apna group |

## Mukammal kab

- Tests: doosre bank ka staff alert na paye, access band ho to alert band, purana address mit jaye, ghalat endpoint radd ho.
- Asli Android aur iPhone par, app band ho tab bhi, alert aaye.

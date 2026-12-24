# Kaunsi screen kya hai

Pehchan: browser ke address ka pehla hissa aur tab ka title dekhein. Portals mein naam ke neeche "Staff portal" ya "Super admin" bhi likha hota hai.

| Address | Hissa | Tab title |
|---|---|---|
| sirf `/` | Landing page | Mehfooz: one request... |
| `/home`, `/request`, `/alerts`, `/check`, `/profile` | Donor aur family ki app | ... \| Mehfooz |
| `/dashboard`, `/map`, `/donors`, `/requests/new`, `/team`, `/settings` | Blood bank ka portal | ... \| Staff portal |
| `/admin...` | Super admin (hamari team) | ... \| Super admin |

## Kaun kya kar sakta hai

| Kaun | Login | Kya karta hai |
|---|---|---|
| Super admin | `/login` | Blood bank banata, rokta, us ke admin ko link deta hai. Donors ke naam aur phone nahi dekhta |
| Blood bank ka admin | `/login` | Portal ka sab kuch, sath Team aur Settings badalna |
| Blood bank ka staff | `/login` | Searches, map, donors ko calls. Settings sirf dekh sakta hai |
| Donor | `/join` (phone par code) | Alert par haan ya na, profile |
| Family | `/join` (phone par code, donor form chhor sakta hai) | Khoon ki request, donor ka intezar |

## Flow

1. Super admin `/admin/banks/new` par blood bank banata hai. System us ke admin ke liye ek link deta hai.
2. Link admin ko bheja jata hai (abhi copy kar ke). 3 din chalta hai, sirf ek dafa.
3. Admin link khol kar password banata hai aur apne portal mein pohanch jata hai, apne bank ke naam aur rang ke sath.
4. Admin Team mein apna staff add karta hai: wahi link wala tareeqa.
5. Password bhool jayein to admin "Reset password" se naya link deta hai. Super admin ka password `npm run admin:create -w backend` se badalta hai.

## Tamam screens

Asli = database se. Farzi donors sirf `npm run seed -w backend` se aate hain (phone `0399...`), aur `npm run seed -w backend -- --remove` se mit jate hain.

| Address | Kya kaam karti hai | Data |
|---|---|---|
| `/` | Product ka taaruf, request aur donor banne ke buttons | Misaal ki tasveerein (naam nahi) |
| `/home` | Donor ka pehla page: meri group ki zaroorat, qareebi requests | Asli |
| `/request` | Family khoon ki request bharti hai | Asli |
| `/request/search` | Donors se baari baari poocha ja raha hai | Asli |
| `/request/track` | Donor aa raha hai, kitni der mein | Asli |
| `/alerts` | Donor ko alert: aa raha hoon ya nahi | Asli |
| `/check` | Kya main aaj khoon de sakta hoon, 3 sawal | Jawab save nahi hote |
| `/profile` | Donor ka record (donations, dobara kab, calls), alerts on/off, kitni door tak, sign out | Asli |
| `/join` | Donor aur family ka login: phone, 6 hindson ka code, naye donor ka form (naam, group, ilaqa) | Asli |
| `/set-password` | Invite ya reset link yahan khulta hai | Asli |
| `/login` | Staff aur super admin, dono ka login | Asli |
| `/dashboard` | Overview: chalti searches aur jahan staff ki zaroorat hai | Asli |
| `/map` | Chalti requests map par: kis se poocha, kaun aa raha hai, "Has arrived", "Blood given" | Asli |
| `/donors` | Donors ki call list, call ka nateeja, naya donor add karna | Asli |
| `/requests/new` | Counter ya phone par aayi family ki request staff bharta hai | Asli |
| `/team` | Staff add karna, access band karna, naya link (avatar ke menu mein) | Asli |
| `/settings` | Naam, phone, rang, alert ka waqt (avatar ke menu mein) | Asli |
| `/admin` | Tamam blood banks | Asli |
| `/admin/banks/new` | Naya blood bank aur us ka pehla admin | Asli |
| `/admin/banks/[id]` | Ek blood bank: kaun login kar sakta hai, account rokna | Asli |

# Vithkuqi___ · depoja live

Kjo depo është faqja publike: https://vithkuqi.com (Cloudflare) dhe pasqyra https://nelo1231.github.io/vithkuqi-live/.
Çdo commit te `main` del live pas rreth një minute. Gjithçka këtu është publike.

Kjo depo është edhe burimi i kodit. Mos e mbishkruaj me ndërtimin e vjetër lokal (`_burime/ndert_dist.py`): ai nuk i ka ndryshimet e bëra këtu.

## Përmbajtja: `assets/js/data.js`

Rreshti i parë është koment, pastaj `window.VK_DATA = { … };` me JSON të vlefshëm, UTF-8, me thonjëza të dyfishta dhe paragrafë si `\n`.

| Fusha | Përmbajtja |
|---|---|
| `news` | Lajmet: `id`, `title`, `summary`, `body`, `date`, `image`, `publishAt` |
| `articles` | Artikujt e gjatë |
| `figures` | Figurat e shquara: `short`, `bio`, `quote` |
| `books`, `materials`, `media`, `churches`, `forum`, `promos` | Seksionet e tjera të faqes |
| `routeEdits` | Rrugët dhe shtigjet me emër të hartës. Krijohen nga paneli: Harta → Rrugë & shtigje |
| `settings` | Tekstet kryesore të faqes |
| `ig.ov["<id>"]` | Korrigjimi i një postimi nga `data/postime.json`: `customTitle`, `caption`, `citimi`, `category`, `date` |
| `ig.del` | Lista e `id`-ve të postimeve që fshihen nga faqja |

1. Para çdo ndryshimi lexo versionin e fundit nga `main`. Ruaj gjithçka që nuk po ndryshon.
2. Pas ndryshimit vendos `"_published"` me kohën aktuale në milisekonda (si `Date.now()`). Pa këtë, pajisjet e hapura nuk e shohin ndryshimin.
3. Mos ndrysho `id`-të ekzistuese. Për një element të ri përdor një `id` të ri e të veçantë, p.sh. `n-20261217-rruga`.
4. Mos e ndrysho emrin e një zëri pa nevojë: adresa e tij (`/figurat/naum-veqilharxhi`) del nga emri.
5. Fotot e reja vendosi te `assets/uploads/<emri>.webp` (ose `.jpg`), deri në 1600 px, dhe lidhi me shtegun relativ.
6. Datat, emrat dhe ngjarjet duhet të kenë burim. Te `data/koha.js` çdo ngjarje ka citimin dhe burimin e vet.
7. Kontrollo që `data.js` lexohet si JSON pas `window.VK_DATA =` para se ta dërgosh.

## Kodi

- "Postimet e ditës" (`sot.js`) është seksioni i parë pas kreut; pas tij vijnë butonat, pastaj "Bardhezi dhe me ngjyra" dhe arkivi. Një postim qëndron aty 24 orë nga `publishAt` ose `publishedAt`, pastaj kalon vetë në arkiv. Kutia "Posto sot" (`sot-admin.js`) ruan me të njëjtat kontrolle si formulari (`V.posting`) dhe e kthen videon në MP4 pa të dhënat e vendndodhjes. Fotot e tjera të një postimi ruhen te `photos:[{image, caption}]`.
- Te `/fiset`, "Udhëtimi i brezave" (`fiset.js`) mban në qendër djalin e parëlindur; kur s'ka djem, vajzën e parëlindur. Gjinia vjen vetëm nga fusha "Gjinia", kurrë nga emri. Viti që mungon përdoret vetëm për vendin në vizatim dhe nuk shfaqet.
- Ndrysho skedarët burimorë te `assets/js/` dhe `assets/css/`, kurrë `*.bundle.js` ose `*.bundle.css`. Pastaj ekzekuto `node cloudflare/bashko.mjs`: bashkon bundle-t dhe vendos versionet `?v=k-…` në faqe dhe te `sw.js`.
- Biblioteka të rënda (3D, PDF, galeria, kërkimi) ngarkohen vetëm kur duhen, nga `assets/vendor/`. Lista e skedarëve të vonuar shkruhet te `data-skedare="…"` në HTML. Asnjë skript nuk merret nga një CDN: CSP-ja e ndalon.
- Adresat vijnë nga `assets/js/adresat.js` (`VKAdresa`). Titujt, përshkrimet, kopertinat për ndarje, `sitemap.xml` dhe ridrejtimet i jep Worker-i: `cloudflare/faqe.mjs`.
- Paleta e parazgjedhur është te `assets/js/paleta-init.js` dhe `assets/css/paleta.css`. Fotoja e ballinës është te `assets/js/pamja.js`; kopjet e saj sipas ekranit nisin te `assets/js/nisja.js`, ndaj ndryshohen bashkë, dhe maska e qiellit te `assets/js/drita.js`.
- Ngjyrat e ndërfaqes shkruhen `var(--vk-remap-<hex>,#<hex>)`: vlera e dytë është paleta "Pyll", ndërsa `paleta.css` jep vlerën për secilën paletë tjetër, me të njëjtin ndriçim. Një ngjyrë e re shtohet te të pesë blloqet. Blloqet `iris`, `rose`, `amber` dhe `mint` dalin te `paletat.bundle.css`, që shkarkohet vetëm kur zgjidhet njëra prej tyre.
- Pozicioni i fotove te kartat ruhet te `settings.photoPositions` (`assets/js/photo-position.js`) dhe del me publikimin e zakonshëm, bashkë me çdo ndryshim tjetër. Nuk ka më një publikim të veçantë vetëm për prerjet.
- Skedarët e panelit (`admin*.js`, `*-admin.js`) nuk hyjnë në bundle-t e vizitorëve.
- Kur paneli fsheh një zë, fotot e tij dhe kopjet e tyre te `assets/foto/` dalin nga depoja publike (`depo-admin.js`, sipas tabelës `data/fotot.js`). Mos krijo kopje të tjera të fotove jashtë kësaj tabele: do të mbeteshin të hapura.
- Një tekst i ri i ndërfaqes merr edhe rreshtin e vet «shqip|anglisht» te `assets/js/gjuha-en.js`; kur ndryshon teksti shqip, ndrysho edhe atë rresht.

| Kur ndryshon | Ekzekuto te `prova/` (një herë: `npm ci`) |
|---|---|
| një foto e përhershme te `assets/` ose `media/` | `node fotot.mjs <dosja me media/> reja` (madhësitë WebP te `assets/foto/`, origjinalet mbeten; një foto mbi 580 KB merr edhe kopjen që shfaqet në ndarje) |
| `data/koha.js` | `node koha.mjs` (kontrollon citimet dhe burimet) |
| atlasi, lartësitë ose rrugët e hartës | `node relievi.mjs` |
| versioni i një biblioteke te `package.json` | `node vendor.mjs` |

## Para se të dërgosh kod

```
cd prova
npm ci
npm run kontrollo      # bundle-t, sekretet, HTML-ja, lidhjet
npx playwright test    # kompjuter dhe telefon
```

Mediat lexohen nga depoja; në një kopje pa to vendos `VK_MEDIA=<dosja me media/>`.

## Rregulla

1. Mos shkruaj kurrë tokena, fjalëkalime, numra telefoni ose të dhëna private. Kjo depo është publike.
2. Një commit për çdo ndryshim, me mesazh shqip që thotë çfarë ndryshoi. Mos përdor `push --force`.
3. Para se të shkruash, merr `main`: mund të ketë ndryshuar paneli, Codex, Claude Code ose Antigravity.

## Paneli nga telefoni ose kompjuteri

Hap https://vithkuqi.com/#admin dhe hyr me një token GitHub fine-grained me leje "Contents: Read and write" për `vithkuqi-live` dhe, që zërat e fshehur të ruhen privatisht, edhe për `vithkuqi-privat`. Nuk ka më kuti për ta zgjedhur: paneli e provon vetë arkivin. Paneli shkruan te i njëjti `data.js`. Nëse dikush tjetër (një agjent ose një pajisje tjetër) ka publikuar ndërkohë, paneli e ndal publikimin dhe kërkon rifreskim, që të mos fshihet ndryshimi i tij.

- Me të dyja depot, zërat e fshehur, të skeduluar ose të një seksioni të mbyllur dalin nga `data.js` dhe ruhen te arkivi. `_vault` dhe `_withheld` i shkruan paneli: mos i ndrysho me dorë.
- Vetëm me `vithkuqi-live`, çdo zë redaktohet dhe publikohet njësoj. Një zë i fshehur që ishte tashmë live mbetet te `data.js` me shenjën e vet (faqja nuk e shfaq, por depoja është publike), ndërsa një zë i ri i fshehur mbetet vetëm në atë pajisje.

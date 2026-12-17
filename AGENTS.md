# Vithkuqi___ · depoja live

Kjo depo është faqja publike në GitHub Pages: https://nelo1231.github.io/vithkuqi-live/
Çdo commit te `main` del live pas rreth një minute. Gjithçka këtu është publike.

Faqja ndërtohet nga një kopje lokale private me `_burime/ndert_dist.py`. Ndërtimi i radhës mbishkruan çdo skedar këtu, përveç `assets/js/data.js`, `assets/uploads/` dhe `kishat/`, të cilat i merr mbrapsht. Prandaj agjentët ndryshojnë vetëm këto.

## Çfarë mund të ndryshosh

Vetëm `assets/js/data.js`. Rreshti i parë është koment, pastaj `window.VK_DATA = { … };` me JSON të vlefshëm, UTF-8, me thonjëza të dyfishta dhe paragrafë si `\n`.

| Fusha | Përmbajtja |
|---|---|
| `news` | Lajmet: `id`, `title`, `summary`, `body`, `date`, `image`, `publishAt` |
| `articles` | Artikujt e gjatë |
| `figures` | Figurat e shquara: `short`, `bio`, `quote` |
| `books`, `materials`, `media`, `churches`, `forum`, `promos` | Seksionet e tjera të faqes |
| `settings` | Tekstet kryesore të faqes |
| `ig.ov["<id>"]` | Korrigjimi i një postimi nga `data/postime.json`: `customTitle`, `caption`, `citimi`, `category`, `date` |
| `ig.del` | Lista e `id`-ve të postimeve që fshihen nga faqja |

## Rregulla

1. Para çdo ndryshimi lexo versionin e fundit të `assets/js/data.js` nga `main`. Ruaj gjithçka që nuk po ndryshon.
2. Pas ndryshimit vendos `"_published"` me kohën aktuale në milisekonda (si `Date.now()`). Pa këtë, ndërtimi lokal nuk e merr ndryshimin dhe ai humbet.
3. Mos ndrysho `id`-të ekzistuese. Për një element të ri përdor një `id` të ri e të veçantë, p.sh. `n-20261217-rruga`.
4. Mos e ndrysho `data/postime.json`, `data/*.json`, `data/redaksia/`, kodin (`*.js`, `*.css`, `*.html`) apo `sw.js`. Ato rigjenerohen nga kopja lokale.
5. Fotot e reja vendosi te `assets/uploads/<emri>.webp` (ose `.jpg`), deri në 1600 px, dhe lidhi me shtegun relativ.
6. Mos shkruaj kurrë tokena, fjalëkalime, numra telefoni ose të dhëna private. Kjo depo është publike.
7. Një commit për çdo ndryshim, me mesazh shqip që thotë çfarë ndryshoi.
8. Kontrollo që `data.js` lexohet si JSON pas `window.VK_DATA =` para se ta dërgosh.

## Paneli nga telefoni ose kompjuteri

Hap faqen live me `#admin` në fund të adresës dhe hyr me një token GitHub fine-grained, vetëm për `vithkuqi-live`, me leje "Contents: Read and write". Paneli shkruan te i njëjti `data.js`. Nëse dikush tjetër (një agjent ose një pajisje tjetër) ka publikuar ndërkohë, paneli e ndal publikimin dhe kërkon rifreskim, që të mos fshihet ndryshimi i tij.

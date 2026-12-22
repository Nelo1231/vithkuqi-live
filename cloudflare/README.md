# Vithkuqi___ në Cloudflare Workers

1. Te Workers & Pages lidh vetëm Nelo1231/vithkuqi-live, dega main. Përdor Worker me emrin `vithkuqi`, rrënjën e depos, Node 22 ose më të ri, komandën e ndërtimit `node cloudflare/prepare.mjs` dhe komandën e publikimit `npx wrangler@4 deploy`. Përdor një kopje të pastër për çdo ndërtim. Lëri të çaktivizuara publikimet nga degë të tjera.
2. Për kontroll automatik çdo pesë minuta krijo një hapësirë Workers KV dhe vendos ID e saj te variablat e ndërtimit si `IG_FEED_ID`. Rindërto Worker pas ndryshimit. Pa KV arkivi kërkon postimet kur hapet, me cache deri në 180 sekonda.
3. Në Meta for Developers përdor Instagram API with Instagram Login për llogarinë profesionale @vithkuqi___ dhe lejen `instagram_business_basic`. Autorizo llogarinë. Vendos tokenin afatgjatë vetëm si sekret të Worker me emrin `IG_TOKEN`. Rinovoje para skadimit.
4. Te variablat e Worker vendos `IG_SINCE` si datë UTC të fillimit, p.sh. `2026-12-22T00:00:00Z`. Zgjidh datën pas importit të fundit. Përjashto postimet e padëshiruara me `IG_HIDDEN` duke ndarë kodet me presje. Mos ruaj kredenciale në GitHub.
5. Kontrollo te adresa e Worker që një postim i ri del tek Arkivi me të gjitha fotot ose videot. Kontrollo ekzekutimet Cron te Workers Logs. Nëse Meta nuk përgjigjet shfaqet arkivi statik. Sinkronizimi përdor adresat e medias së Instagramit. Nuk krijon kopje të përhershme. Faqja GitHub Pages vazhdon të shërbejë arkivin statik.
6. Përditëso datën e fillimit vetëm pasi të kesh arkivuar në Git materialet më të vjetra që do të mbash. Leximi kufizohet në 10 faqe të API për ekzekutim. Forumi mbetet i fikur.

[Workers Builds](https://developers.cloudflare.com/workers/ci-cd/builds/) · [Instagram Login](https://developers.facebook.com/docs/instagram-platform/instagram-api-with-instagram-login/) · [Sekretet](https://developers.cloudflare.com/workers/configuration/secrets/)

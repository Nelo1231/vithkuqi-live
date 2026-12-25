/* Tekstet e ndërfaqes në anglisht: "shqip|anglisht", një për rresht. gjuha.js e ngarkon këtë skedar vetëm kur zgjidhet anglishtja.
   Përmbajtja e redaksisë (titujt, historikët, postimet) nuk shkruhet këtu: atë e përkthen shërbimi. */
window.VKEnglish = {
  // Tekstet me numra: rregulli dhe forma anglisht.
  rules:[
    [/^(\d+) (?:vende të dëshmuara|vend i dëshmuar) deri më (\d+)\. Harta bazë është e sotme\. Prek një pikë për dëshminë\.$/, (_, n, y) => `${n} documented ${n === '1' ? 'place' : 'places'} up to ${y}. The base map is today's. Tap a point for the evidence.`], [/^Deri më (\d+)$/, 'Up to $1'],
    [/^(\d+) rezultate?$/, (_, n) => n + (n === '1' ? ' result' : ' results')], [/^(\d+) (?:zë|zëra)$/, (_, n) => n + (n === '1' ? ' item' : ' items')],
    [/^(\d+) nga (\d+)$/, '$1 of $2'], [/^Faqja (\d+)( \/ \d+)?$/, 'Page $1$2'], [/^Pjesa (\d+)$/, 'Part $1'], [/^Galeria · (\d+)$/, 'Gallery · $1'], [/^Nga arkivi · (\d+)$/, 'From the archive · $1'],
    [/^Shiko më shumë · (\d+)$/, 'Show more · $1'], [/^Të gjitha ngjarjet · (\d+)$/, 'All events · $1'], [/^(\d+) ditë më parë$/, (_, n) => n + (n === '1' ? ' day ago' : ' days ago')], [/^(\d+) min lexim$/, '$1 min read'],
    [/^(\d+) vendbanime$/, '$1 settlements'], [/^(\d+) vende · pozicione të përafërta$/, '$1 places · approximate positions'], [/^(\d+) vende · zmadho$/, '$1 places · zoom in'], [/^(\d+) \/ (\d+) vende$/, '$1 / $2 places'],
    [/^(\d+) (?:eksponat|eksponate)$/, (_, n) => n + (n === '1' ? ' exhibit' : ' exhibits')], [/^Tur virtual · (\d+) sall(?:ë|a)$/, (_, n) => 'Virtual tour · ' + n + (n === '1' ? ' room' : ' rooms')], [/^✦ Shfleto 3D · (\d+) f\.$/, '✦ 3D book · $1 pp.'],
    // Postimet e ditës: ora, dita dhe numri i fotove.
    [/^(Sot|Dje|Nesër), (\d\d:\d\d)$/, (_, day, hour) => ({Sot:'Today', Dje:'Yesterday', Nesër:'Tomorrow'})[day] + ', ' + hour], [/^(\d+) foto$/, '$1 photos'], [/^(\d+) postime?$/, (_, n) => n + (n === '1' ? ' post' : ' posts')],
    [/^(e (?:diel|hënë|martë|mërkurë|enjte|premte|shtunë)), (\d+) (janar|shkurt|mars|prill|maj|qershor|korrik|gusht|shtator|tetor|nëntor|dhjetor)$/, (_, day, n, month) => ({'e diel':'Sunday', 'e hënë':'Monday', 'e martë':'Tuesday', 'e mërkurë':'Wednesday', 'e enjte':'Thursday', 'e premte':'Friday', 'e shtunë':'Saturday'})[day] + ', ' + n + ' ' +
      ({janar:'January', shkurt:'February', mars:'March', prill:'April', maj:'May', qershor:'June', korrik:'July', gusht:'August', shtator:'September', tetor:'October', nëntor:'November', dhjetor:'December'})[month]]
  ],
  words:new Map(`Arkivi|Archive
Libra dhe artikuj|Books and articles
Muzeu digjital|Digital museum
Fjalori|Dictionary
Diaspora|Diaspora
Postimet e ditës|Today's posts
Vithkuqi në kohë|Vithkuq through time
Muzika e Vithkuqit|Music of Vithkuq
Foto|Photos
Video dhe Reels|Videos and Reels
Kishat 3D|Churches in 3D
Postera & broshura|Posters & brochures
Postera dhe broshura|Posters and brochures
Fiset Vithkuqare|Families of Vithkuq
Alfabeti i Vithkuqit|The Vithkuqi alphabet
Figurat e shquara|Notable people
Agoraja e Vithkuqit|Vithkuq Agora
Investime|Investments
Promovim|Local products
Cilësimet|Settings
Pamja|Appearance
☀ E çelët|☀ Light
☾ E errët|☾ Dark
◐ Auto|◐ Auto
Ngjyra e faqes|Page colour
Pyll|Forest
Osum|Osum river
Vjollcë|Violet
Trëndafil|Rose
Qelibar|Amber
Mente|Mint
Efektet e motit|Weather effects
Aktiv|On
Fikur|Off
Instalo aplikacionin|Install the app
Administrimi|Administration
Navigimi kryesor|Main navigation
Koka e faqes|Page header
Të gjitha faqet|All pages
Fundi i faqes|Page footer
Faqet e librit|Book pages
Veprimet e pamjes|View actions
Poster + Broshurë|Poster + Brochure
Menyja|Menu
Moti në Vithkuq|Weather in Vithkuq
Moti në Vithkuq…|Weather in Vithkuq…
Fik efektet|Turn effects off
Kategoritë e hartës|Map categories
Koleksionet e Vithkuqit|Vithkuq collections
Fjalori i Vithkuqit|Dictionary of Vithkuq
Vithkuqarët në botë|People of Vithkuq around the world
Krahaso fotografitë|Compare photographs
Kronika, foto dhe video|Stories, photos and videos
Histori dhe kulturë|History and culture
Kishat & monumentet|Churches & monuments
Materiale|Documents
Panteoni|Pantheon
Komuniteti|Community
Trashëgimia|Heritage
Arkivi i|The archive of
Alfabeti i|The alphabet of
Figurat e shquara të|Notable people of
Vithkuqit|Vithkuq
të Vithkuqit|of Vithkuq
Hyr brenda|Step inside
kishave|the churches
Libra dhe|Books and
artikuj|articles
Postera &|Posters &
broshura|brochures
Prodhuar & ofruar në|Made & offered in
Ndërtojmë|Building
bashkë|together
të nesërmen|our tomorrow
Kërko në arkiv|Search the archive
Kërko në arkiv…|Search the archive…
Të gjitha temat|All topics
Tema|Topic
Shfaq më pak ↑|Show less ↑
Shfaq më pak|Show less
Shiko më shumë|Show more
Shiko më shumë · Arkivi|Show more · Archive
Shiko më shumë · Libra dhe artikuj|Show more · Books and articles
Shiko më shumë · Kishat 3D|Show more · Churches in 3D
Shiko më shumë · Postera & broshura|Show more · Posters & brochures
Shiko më shumë · Figurat e shquara|Show more · Notable people
Shiko më shumë · Investime|Show more · Investments
Shiko më shumë · Promovim|Show more · Local products
Intervistë me autorin ↗|Interview with the author ↗
Lexo për vëllimin e dytë ↗|Read about the second volume ↗
Lexo në Albanica ↗|Read in Albanica ↗
Vëllimi i parë për fshatin, botuar në Tiranë nga shoqata «Naum Veqilharxhi». Teksti i plotë mungon në arkiv.|The first volume about the village, published in Tirana by the “Naum Veqilharxhi” association. The full text is missing from the archive.
Në intervistën e vitit 2009, Kurtiqi tregon si i mblodhi dëshmitë për vendlindjen. Teksti i plotë mungon në arkiv.|In the 2009 interview, Kurtiqi explains how he gathered testimonies about his birthplace. The full text is missing from the archive.
Dokumente të viteve 1820–1822, me një shtojcë të përgatitur nga Bardhyl Demiraj.|Documents from 1820–1822, with an appendix prepared by Bardhyl Demiraj.
Studim për tekstet në gjuhën arumune të ruajtura në kodik.|A study of the Aromanian texts preserved in the codex.
Prezantime interaktive 3D: arkitekturë, afreske, histori. Kliko dhe eksploro.|Interactive 3D presentations: architecture, frescoes, history. Click and explore.
Në vitin 1844 Naum Veqilharxhi, me prejardhje nga Vithkuqi, botoi|In 1844 Naum Veqilharxhi, whose family came from Vithkuq, published the
Ëvetarin|Ëvetar
— abetaren e parë të shqipes me një alfabet të krijuar posaçërisht për të. Sot ky shkrim është pjesë e standardit Unicode. Prek shkronjat.|— the first Albanian primer, with an alphabet created especially for the language. Today the script is part of the Unicode standard. Tap the letters.
Shkruaj me alfabetin e Vithkuqit|Write in the Vithkuqi alphabet
Shkruaj emrin tënd ose një fjali dhe zbulo si duket me shkronjat e Naum Veqilharxhit.|Type your name or a sentence and see it in Naum Veqilharxhi's letters.
Emri ose teksti yt|Your name or text
Shkruaj këtu…|Type here…
Kopjo shkrimin|Copy the text
Shkarko JPG|Download JPG
Fotografia ruan shkronjat plotësuese. Kopjimi si tekst përdor format historike, sepse këto katër shkronja nuk kanë kode Unicode më vete.|The picture keeps the additional letters. Copying as text uses the historical forms, because these four letters have no Unicode codes of their own.
Zgjidh një shkronjë|Choose a letter
Shkronja plotësuese|Additional letters
Shkronjë plotësuese|Additional letter
Variant i B-së|Variant of B
Variant i H-së|Variant of H
Pas G-së formonte Gj|After G it formed Gj
Pasuesja|Next
E mëparshmja|Previous
Tjetra|Next
Njerëz të lindur në Vithkuq, familje me rrënjë këtu dhe figura që i shërbyen fshatit.|People born in Vithkuq, families with roots here and those who served the village.
Kërko emrin ose mbiemrin|Search by name or surname
Kërko një figurë|Search for a person
Filtro sipas periudhës|Filter by period
Studiues|Scholars
Arkitekt|Architects
Rilindas|National Awakening
Art & Kulturë|Art & culture
Klerik|Clergy
Filantrop|Philanthropists
Shenjtor|Saints
Forum|Forum
Pyetje|Questions
Debate|Debates
Debat|Debate
Thirrje|Calls
Hap një temë të re|Open a new topic
Bëj një pyetje|Ask a question
Nis një debat|Start a debate
Publiko një thirrje|Publish a call
Emri yt|Your name
Titulli|Title
Shkruaj…|Write…
Publiko|Publish
Dërgo|Send
Shkruaj përgjigjen…|Write your reply…
Shkruaj komentin…|Write your comment…
PRO|FOR
KUNDËR|AGAINST
Ende asgjë këtu — bëhu i pari!|Nothing here yet — be the first!
Thirrje të hapura për investim dhe pasqyrim transparent i çdo leku të mbledhur.|Open calls for investment and a transparent record of every lek raised.
Pasqyra e investimeve|Investment overview
mbledhur gjithsej|raised in total
objektivi i përbashkët|shared target
thirrje aktive|active calls
projekte të përfunduara|completed projects
projekt i përfunduar|completed project
Asnjë thirrje për investim ende.|No calls for investment yet.
Asnjë lëvizje ende.|No entries yet.
Asnjë promovim ende.|Nothing promoted yet.
Data|Date
Projekti|Project
Përshkrimi|Description
Shuma|Amount
Bilanci|Balance
Kontribuo|Contribute
Shpërndaje|Share
Shpërndaj|Share
Shiko|View
Telefono|Call
Ke një biznes, produkt apo shtëpi pritjeje?|Do you have a business, a product or a guesthouse?
Promovoje falas te komuniteti i Vithkuqit.|Promote it for free to the Vithkuq community.
Na shkruaj në Instagram|Write to us on Instagram
Komuniteti online i Vithkuqit.|The online community of Vithkuq.
Na ndiq|Follow us
Mjete të shpejta|Quick tools
Në krye të faqes|Back to top
Mbyll|Close
ℹ Historia|ℹ History
⤢ Ekran i plotë|⤢ Full screen
⛶ Ekran i plotë|⛶ Full screen
Ekran i plotë|Full screen
1844 · Origjinali|1844 · The original
Ëvetari — Abetarja e parë e shqipes|Ëvetari — The first Albanian primer
📖 Libër 3D|📖 3D book
↕ Rrjedhë|↕ Scroll
📜 Parathënia|📜 Preface
📜 Parathënia e Naumit|📜 Naum's preface
📖 Shfleto Ëvetarin (1844)|📖 Leaf through the Ëvetar (1844)
📖 Shfleto Ëvetarin origjinal (1844)|📖 Leaf through the original Ëvetar (1844)
📖 Shfleto si libër real|📖 Leaf through as a real book
🔍 Zmadho|🔍 Zoom in
Zmadho|Zoom in
Zvogëlo|Zoom out
Zmadho faqen në rezolucion të plotë|View the page in full resolution
Zmadho faqen|Enlarge the page
Zmadho foton|Enlarge the photo
Mbyll zmadhimin|Close the enlarged view
Mbyll tekstin|Close the text
Faqja e mëparshme|Previous page
Faqja tjetër|Next page
Shfleto faqet|Browse the pages
Faqet|Pages
‹ Para|‹ Back
Tjetra ›|Next ›
📖 Teksti|📖 Text
📖 Lexo|📖 Read
📖 Lexo & shiko|📖 Read & view
Lexo & shiko →|Read & view →
Shkarko PDF|Download PDF
Shkarko broshurën|Download the brochure
Shkarko broshurën (PDF)|Download the brochure (PDF)
Lexo / Shkarko|Read / Download
Lexo artikullin|Read the article
Lexo studimin në PDF|Read the study in PDF
Fletëpalosje|Leaflet
Broshurë|Brochure
Dokument|Document
Dokumenti|Document
Postera|Posters
Studim|Study
Studime|Studies
Referenca|References
Libër|Book
Artikull|Article
Botimi origjinal|Original edition
Të lidhura|Related
Burime|Sources
Kreditë|Credits
Shkronja më të vogla|Smaller letters
Shkronja më të mëdha|Larger letters
Përkthim automatik nga shqipja|Automatic translation from Albanian
Teksti nuk është i disponueshëm në këtë gjuhë.|The text is not available in this language.
Duke hapur dokumentin…|Opening the document…
Duke përgatitur tekstin…|Preparing the text…
Dokumenti nuk është ngarkuar ende.|The document has not been uploaded yet.
Dokumenti nuk u hap. Kontrollo lidhjen me internetin.|The document did not open. Check your internet connection.
Provo sërish|Try again
Prek faqen për ta zmadhuar · prek sërish për ta kthyer.|Tap the page to enlarge it · tap again to go back.
Teksti nuk u gjet.|The text was not found.
Nuk ka pamje.|No preview available.
Po hapet libri…|Opening the book…
Po ngarkohet…|Loading…
Libri nuk u hap. Kontrollo skedarin PDF dhe lidhjen me internetin.|The book did not open. Check the PDF file and your internet connection.
Ky libër nuk është i disponueshëm.|This book is not available.
Ky postim nuk është i disponueshëm.|This post is not available.
Asnjë artikull ende.|No articles yet.
Asnjë kishë ende.|No churches yet.
Asnjë libër ende.|No books yet.
Nuk ka përputhje. Provo një emër ose kategori tjetër.|No matches. Try another name or category.
Nuk ka rezultate.|No results.
Asnjë rezultat. Provo një emër tjetër.|No results. Try another name.
Asnjë rezultat. Provo të ndryshosh filtrat.|No results. Try changing the filters.
Nuk ka kronika.|No stories.
Së shpejti|Coming soon
I padisponueshëm|Unavailable
Muzeu digjital · Së shpejti|Digital museum · Coming soon
Agoraja e Vithkuqit · I padisponueshëm|Vithkuq Agora · Unavailable
← Kreu|← Home
Nga|From
Deri|To
Renditja|Sort order
Renditja fillestare|Default order
Më të rejat|Newest first
Më të vjetrat|Oldest first
Pastro filtrat|Clear filters
Kërko këtu…|Search here…
Viti|Year
Lloji|Type
Kërkimi në faqe|Site search
Kërko në faqe|Search the site
Kërko emra, vende, libra…|Search names, places, books…
Filtro sipas llojit|Filter by type
Shfaq të tjera|Show more
Faqe|Pages
Figura|People
Figurë|Person
Vende|Places
Lajme|News
Muzikë|Music
Muzeu|Museum
Kisha 3D|Churches in 3D
Agoraja|Agora
Po përgatitet kërkimi…|Preparing the search…
Kërkimi nuk u hap. Provo sërish.|The search did not open. Try again.
Kërkimi nuk u ngarkua. Kontrollo lidhjen dhe provo sërish.|The search did not load. Check your connection and try again.
Zgjidh një lloj ose shkruaj një emër, vend a temë.|Choose a type or enter a name, place or topic.
Zgjidh një lloj ose shkruaj një emër, vend a temë. Më të rejat në arkiv:|Choose a type or enter a name, place or topic. Latest in the archive:
Mos e kishe fjalën për:|Did you mean:
Provo një fjalë më të shkurtër ose shkruaje pa theksa. Mund të shfletosh edhe sipas llojit.|Try a shorter word or leave out the accents. You can also browse by type.
Dokumente historike|Historical documents
Festa e tradita|Feasts and traditions
Figura e kulturë|People and culture
Foto historike|Historical photos
Harta e botime|Maps and publications
Ikona e afreske|Icons and frescoes
Kisha e manastire|Churches and monasteries
Kisha dhe manastire|Churches and monasteries
Peizazhe|Landscapes
Vende e monumente|Places and monuments
Njoftim|Notice
Kronikë|Story
Albume|Albums
Filtro albumin|Filter the album
Nga jashtë|Exterior
Afreske|Frescoes
Ikonostase|Iconostases
Kremtime|Celebrations
Të tjera|Other
Origjinale · 1930|Originals · 1930
Të ngjyrosura · 1930|Colourised · 1930
Arkivi i Mios · 1930–35|Mio archive · 1930–35
Shpërndaj postimin|Share the post
Luaj videon|Play the video
Shkarko videon|Download the video
Shiko në Instagram|View on Instagram
Hap në Instagram ↗|Open in Instagram ↗
Fotot|Photos
Galeria e fotove|Photo gallery
Fotoja e mëparshme|Previous photo
Fotoja tjetër|Next photo
Fotoja nuk u ngarkua.|The photo did not load.
Burimi ↗|Source ↗
Galeria nuk u ngarkua. Kontrollo lidhjen dhe provo sërish.|The gallery did not load. Check your connection and try again.
Fotoja tjetër e postimit|Next photo in the post
Fotoja e mëparshme e postimit|Previous photo in the post
Videoja tjetër e postimit|Next video in the post
Videoja e mëparshme e postimit|Previous video in the post
Bardhezi|Black and white
Me ngjyra|In colour
Bardhezi dhe me ngjyra|Black and white and in colour
ARKIVI I VANGJUSH MIOS · 1930|VANGJUSH MIO ARCHIVE · 1930
VITHKUQI · BARDHEZI / ME NGJYRA|VITHKUQ · BLACK AND WHITE / IN COLOUR
Grekasi nga lëmi i Kolacit|Grekas from Kolaci's threshing floor
Grekasi nga lëmi i Kolacit · Bardhezi|Grekas from Kolaci's threshing floor · Black and white
Grekasi nga lëmi i Kolacit · Me ngjyra|Grekas from Kolaci's threshing floor · In colour
Grekasi nga spitali|Grekas from the hospital
Saraqi dhe Dukasi nga Miçuçi|Saraq and Dukas from Miçuç
Saraqi nga Miçuçi|Saraq from Miçuç
Tërhiq vijën për të krahasuar dy pamjet.|Drag the line to compare the two views.
Çifti i mëparshëm|Previous pair
Çifti tjetër|Next pair
Koha dhe kujtesa|Time and memory
Kronologjia|Timeline
Kalendari|Calendar
Kujtesa gojore|Oral memory
Kujtesë|Memory
Të gjitha periudhat|All periods
Të gjithë muajt|All months
Periudha|Period
Vithkuqi në kohë, në hartë 3D|Vithkuq through time, on a 3D map
Festë|Feast
Përvjetor|Anniversary
Ngjarje|Event
Botim|Publication
Krishtlindje|Christmas
Viti i Ri|New Year
Theofania|Epiphany
Festë e fshatit|Village feast
Kronologjia nuk u ngarkua. Kontrollo lidhjen dhe rifresko faqen.|The timeline did not load. Check your connection and refresh the page.
Mbishkrime, kodikë, libra dhe dëshmi. Çdo datë ka citimin dhe burimin e vet.|Inscriptions, codices, books and testimonies. Every date has its own quotation and source.
Shkrimi dhe librat|Writing and books
Fshati|The village
Filtro ngjarjet|Filter the events
Ngjarja e mëparshme|Previous event
Ngjarja tjetër|Next event
Asnjë ngjarje në këtë grup.|No events in this group.
Historiku i vendit|History of the place
Biografia|Biography
Biografia ↗|Biography ↗
Artikulli|Article
Libri|Book
Afër, në vijë ajrore|Nearby, as the crow flies
Para erës sonë|BC
Boshti kohor|Time axis
Zvogëlo boshtin kohor|Zoom out the time axis
Zmadho boshtin kohor|Zoom in the time axis
Harta 3D e Vithkuqit|3D map of Vithkuq
Vend në hartë|Place on the map
Mbaj Ctrl dhe rrotullo rrotën e miut për ta zmadhuar|Hold Ctrl and scroll to zoom in
Mbaj ⌘ dhe rrotullo për ta zmadhuar|Hold ⌘ and scroll to zoom in
Lëvize hartën me dy gishta|Move the map with two fingers
Tërhiq për ta rrotulluar, kliko për nga veriu|Drag to rotate, click to face north
Kuotat: Mapzen · Vijat: © OpenStreetMap · Vendet janë orientuese|Elevation: Mapzen · Lines: © OpenStreetMap · Positions are indicative
Të gjitha vendet|All places
Çdo vend|Any place
Vendi|Place
Koleksioni|Collection
Të gjitha koleksionet|All collections
Çdo periudhë|Any period
Deri më 1799|Up to 1799
Pas vitit 1944|After 1944
Kërko në muze|Search the museum
Kërko emër, dokument ose fjalë në tekst…|Search a name, document or word in the text…
Kërko emër, nr. inventari ose ekspozitë…|Search a name, inventory no. or exhibition…
Nuk ka materiale për këto filtra.|There is nothing for these filters.
Ekspozita|Exhibition
Dhomat e muzeut|Museum rooms
Shiko në hartë ↗|View on map ↗
Shkruaj me alfabetin e Naumit|Write in Naum's alphabet
Shkruaj një emër…|Type a name…
Abetarja ↗|The primer ↗
Transliterim sipas tabelës së koleksionit.|Transliteration follows the collection's table.
Shkrimi u kopjua|The text was copied
Kopjo shkrimin e përzgjedhur|Copy the selected text
Kërko në fjalor|Search the dictionary
Kërko fjalën ose kuptimin…|Search a word or its meaning…
Fjalë të përdorura në dëshmitë e Vithkuqit. Përzgjidh një fjalë për shembullin dhe burimin.|Words used in testimonies from Vithkuq. Choose a word to see the example and the source.
Nuk u gjet asnjë fjalë.|No word was found.
Kërko një qytet ose emër|Search for a city or name
Kërko qytet, emër ose shoqatë…|Search a city, name or association…
Harta e kontributeve|Map of contributions
Tur virtual|Virtual tour
Mbyll turin|Close the tour
Kthehu në muze|Back to the museum
Sallat e muzeut|Museum rooms
Salla tjetër|Next room
Salla e mëparshme|Previous room
Në përgatitje|In preparation
Turi 3D nuk u hap. Kontrollo lidhjen dhe mbështetjen për WebGL në shfletues.|The 3D tour did not open. Check your connection and the browser's WebGL support.
Audio|Audio
Luaj|Play
Ndalo|Stop
Pauzë|Pause
Vazhdo|Resume
Rinis|Restart
Nisu|Start
Kërko në muzikë|Search the music
Nuk u gjet asnjë këngë.|No song was found.
Aktivizo zërin|Turn sound on
Fik zërin|Mute
Leximi i fundit|Last reading
Borë|Snow
Shi|Rain
Stuhi|Storm
Mjegull|Fog
Kthjellët|Clear
Vranët|Overcast
Me re|Cloudy
Natë e kthjellët|Clear night
Kryesisht kthjellët|Mostly clear
Pjesërisht me re|Partly cloudy
Moti në Vithkuq nuk u ngarkua|The weather in Vithkuq did not load
Moti në Vithkuq nuk u ngarkua|The weather in Vithkuq did not load
Kopjo lidhjen|Copy the link
Kopjo tekstin|Copy the text
U kopjua|Copied
U kopjua.|Copied.
U kopjua. Hape Messenger dhe ngjite në bisedë.|Copied. Open Messenger and paste it into the chat.
Hap Messenger|Open Messenger
Hap Instagram|Open Instagram
Më shumë|More
Zgjidh aplikacionin në menynë e pajisjes.|Choose the app in your device's menu.
Zgjidh aplikacionin dhe destinacionin nga menyja e pajisjes.|Choose the app and destination in your device's menu.
Postim · 4∶5|Post · 4∶5
Po përgatitet kartolina…|Preparing the card…
Shpërndaj kartolinën|Share the card
Kopjo kartolinën|Copy the card
Kartolina u kopjua.|The card was copied.
Kartolina nuk u krijua. Provo ndarjen si tekst.|The card was not created. Try sharing it as text.
Pajisja nuk e pranoi ndarjen. Provo kopjimin.|Your device did not accept the share. Try copying instead.
Materiali ende nuk është publik.|This item is not public yet.
Shpërndarja nuk u ngarkua.|Sharing did not load.
Kjo foto nuk mund të shkarkohet këtu.|This photo cannot be downloaded here.
↓ Shkarko videon|↓ Download the video
↓ Shkarko foton me logo|↓ Download the photo with the logo
Leximi pa internet nuk u aktivizua.|Offline reading was not activated.
Njësia administrative|Administrative unit
Fshati Vithkuq|Vithkuq village
Hyr në fshat|Enter the village
Kthehu në faqen kryesore|Back to the home page
Kërko emrin e një vendi|Search for a place name
Kërko në hartë|Search the map
Rikthe pamjen|Reset the view
Reliev|Relief
Satelit|Satellite
Reliev 3D|3D relief
Satelit 3D|3D satellite
Shkarko pikat · GeoJSON ↓|Download the points · GeoJSON ↓
Muzeu i Vithkuqit ↗|Museum of Vithkuq ↗
Muzeu i vendit ↗|Museum of this place ↗
Pemët familjare ↗|Family trees ↗
Koha & turet|Time & tours
Koha dhe turet|Time and tours
Vendet & filtrat|Places & filters
Mbyll filtrat|Close the filters
Fshih komandat|Hide the controls
Shfaq komandat|Show the controls
Veriu lart|North up
Këndi|Tilt
Këndi i kamerës|Camera tilt
⟳ Rrotullo|⟳ Rotate
Njësia administrative · kufi orientues|Administrative unit · indicative boundary
Fshati · kufiri i paverifikuar|Village · unverified boundary
Vithkuqi në fotografi|Vithkuq in photographs
Dikur dhe sot|Then and now
Dikur dhe sot ↔|Then and now ↔
Dikur|Then
Sot|Now
Pamja e re|New view
Pamja e vjetër|Old view
Krahaso dy foto nga pajisja|Compare two photos from your device
Zgjidh dy foto. Qëndrojnë në këtë dritare dhe nuk publikohen.|Choose two photos. They stay in this window and are not published.
Rrëshqit për të krahasuar pamjet|Slide to compare the views
Atlasi i Vithkuqit · Harta interaktive · Vithkuqi___|Atlas of Vithkuq · Interactive map · Vithkuqi___
Historia|History
Turet 3D|3D tours
Drita|Light
Mbyll panelin|Close the panel
Viti i dokumentimit|Year documented
Lëviz në kohë për të parë vendet e dokumentuara.|Move through time to see the documented places.
Krahaso fotot e lagjeve ↔|Compare photos of the neighbourhoods ↔
Fluturim mbi fshat|Flight over the village
Shëtitje në lagje|Walk through the neighbourhoods
Ndiq një tur 3D në relievin e Vithkuqit.|Follow a 3D tour of Vithkuq's terrain.
Pozicioni i turit|Tour position
Ora|Time
Drita dhe moti aktual|Current light and weather
Pranverë|Spring
Verë|Summer
Vjeshtë|Autumn
Dimër|Winter
Simulim i dritës dhe i stinëve në relievin 3D.|Simulation of light and seasons on the 3D terrain.
Lagje|Neighbourhood
Lagje aktuale|Current neighbourhood
Lagje e vjetër|Old neighbourhood
Kishë|Church
Manastir|Monastery
Krua|Spring
Urë|Bridge
Ura|Bridge
Toponim|Place name
Objekt|Landmark
Objekte|Landmarks
Hidrocentral|Hydropower plant
Hidrocentrale|Hydropower plants
Fshat|Village
Burime / kroje|Springs
Përrenj|Streams
Përrua|Stream
Lumenj|Rivers
Lumë|River
Liqene|Lakes
Liqen|Lake
Rezervuarë|Reservoirs
Rezervuar|Reservoir
Shtigje|Trails
Shteg|Trail
Të vjetra|Old
Aktuale|Current
Të dyja|Both
Pa klasifikuar|Unclassified
Lagje · Të vjetra|Neighbourhoods · Old
Lagje · Aktuale|Neighbourhoods · Current
Ura · Të vjetra|Bridges · Old
Ura · Pa klasifikuar|Bridges · Unclassified
Ura · Të dyja|Bridges · Both
Historike dhe aktuale|Historical and current
E dokumentuar historikisht|Historically documented
Historiku|History
Historiku ende nuk është plotësuar.|The history has not been written yet.
Historiku dhe fotot →|History and photos →
Fotografi|Photographs
Nuk ka ende fotografi të kësaj lagjeje.|There are no photographs of this neighbourhood yet.
Lexo historinë ↗|Read the history ↗
Rruga deri këtu|Route to this place
Rruga deri këtu →|Route to this place →
Shih në 2D →|View in 2D →
Ec në 3D|Walk in 3D
Shkarko GPX|Download GPX
Qendra e fshatit|Village centre
Vendndodhja ime|My location
Po kërkoj vendndodhjen…|Finding your location…
Asnjë vend. Provo një emër tjetër.|No places. Try another name.
Nuk ka ende vende të shënuara për këtë periudhë.|No places are marked for this period yet.
Sateliti nuk u ngarkua. Po shfaqet relievi lokal.|The satellite view did not load. Showing the local relief.
Po hapet pamja 3D…|Opening the 3D view…
Pamja 3D nuk u ngarkua. Kontrollo lidhjen dhe provo sërish.|The 3D view did not load. Check your connection and try again.
Për pamjen 3D nevojitet WebGL. Harta vazhdon në 2D.|The 3D view needs WebGL. The map continues in 2D.
Shfletuesi nuk lejoi ekranin e plotë.|The browser did not allow full screen.
Dokumenti origjinal është në shqip. Teksti më poshtë përkthehet automatikisht.|The original document is in Albanian. The text below is translated automatically.
Ky dokument nuk ka tekst të lexueshëm (është vetëm imazh).|This document has no readable text (it is an image only).
Kërko në dokument|Search the document
Pamja e dokumentit|Document view
Asnjë gjetje|No matches
Po kërkoj…|Searching…
Hap lidhjen|Open the link
Lexo parathënien|Read the preface
📜 Lexo parathënien|📜 Read the preface
Lexo parathënien e plotë|Read the full preface
📜 Lexo parathënien e plotë|📜 Read the full preface
Prezantimi do të shtohet së shpejti.|The presentation will be added soon.
Postera dhe fletëpalosje të kishave do të shtohen së shpejti.|Posters and brochures of the churches will be added soon.
Lidhja e librit do të shtohet së shpejti.|The link to the book will be added soon.
Tema nuk u dërgua. Provo sërish.|The topic was not sent. Try again.
Përgjigjja nuk u dërgua. Provo sërish.|The reply was not sent. Try again.
Për shkronjat plotësuese, përdor shkarkimin JPG.|For the additional letters, use the JPG download.
Fotografia nuk u krijua. Provo sërish pasi të ngarkohet alfabeti.|The picture was not created. Try again once the alphabet has loaded.
Nuk u përgatit skedari. Përdor lidhjen me kopertinë ose provo sërish.|The file was not prepared. Use the link with a cover or try again.`.split('\n').map(line => line.split('|')))
};

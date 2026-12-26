/* Arkivi muzikor i Vithkuqit — vetem regjistrimet e ndara te dhena nga administratori. */
(()=>{
 "use strict";
 const d=window.VK_DATA;
 if(!d||!d.settings||!Array.isArray(d.music))return;
 // Nisma fillestare: respekton cdo publikim ose fshehje te mevonshme te adminit.
 if(d.settings.section_muzika!=="Së shpejti"||d.music.length!==0)return;
 d.music=[
 {
  "id": "vk-arkiv-muzike-01",
  "title": "Unë te porta ti tek vija",
  "artist": "Vladimir Godanji dhe Koço Qirjo",
  "year": "",
  "description": "",
  "audio": "media/muzika/vithkuqi-01.mp3",
  "video": "",
  "cover": "",
  "visibility": "Publikuar",
  "publishedAt": "2026-12-26T15:02:24.551Z"
 },
 {
  "id": "vk-arkiv-muzike-02",
  "title": "Gështenj' e papjekur",
  "artist": "Koço Qirjo",
  "year": "",
  "description": "",
  "audio": "media/muzika/vithkuqi-02.mp3",
  "video": "",
  "cover": "",
  "visibility": "Publikuar",
  "publishedAt": "2026-12-26T15:02:24.551Z"
 },
 {
  "id": "vk-arkiv-muzike-03",
  "title": "Djalka në dyqan",
  "artist": "Sotiraq Tona dhe Koço Qirjo",
  "year": "",
  "description": "",
  "audio": "media/muzika/vithkuqi-03.mp3",
  "video": "",
  "cover": "",
  "visibility": "Publikuar",
  "publishedAt": "2026-12-26T15:02:24.551Z"
 },
 {
  "id": "vk-arkiv-muzike-04",
  "title": "Lozin dy të bukura",
  "artist": "Sotiraq Tona dhe Koço Qirjo",
  "year": "",
  "description": "",
  "audio": "media/muzika/vithkuqi-04.mp3",
  "video": "",
  "cover": "",
  "visibility": "Publikuar",
  "publishedAt": "2026-12-26T15:02:24.551Z"
 },
 {
  "id": "vk-arkiv-muzike-05",
  "title": "Kënga e bariut",
  "artist": "Viktor Xheka dhe Koço Qirjo",
  "year": "",
  "description": "",
  "audio": "media/muzika/vithkuqi-05.mp3",
  "video": "",
  "cover": "",
  "visibility": "Publikuar",
  "publishedAt": "2026-12-26T15:02:24.551Z"
 },
 {
  "id": "vk-arkiv-muzike-06",
  "title": "Kënga e Naum Vithkuqarit",
  "artist": "Koço Qirjo dhe Robert Shore",
  "year": "",
  "description": "",
  "audio": "media/muzika/vithkuqi-06.mp3",
  "video": "",
  "cover": "",
  "visibility": "Publikuar",
  "publishedAt": "2026-12-26T15:02:24.551Z"
 },
 {
  "id": "vk-arkiv-muzike-08",
  "title": "Zbresin guguçet nga bregu",
  "artist": "Grupi i Vithkuqit",
  "year": "",
  "description": "",
  "audio": "media/muzika/vithkuqi-08.mp3",
  "video": "",
  "cover": "",
  "visibility": "Publikuar",
  "publishedAt": "2026-12-26T15:02:24.551Z"
 },
 {
  "id": "vk-arkiv-muzike-09",
  "title": "Mora tatëpjetën",
  "artist": "Mira Demko dhe Koço Qirjo",
  "year": "",
  "description": "",
  "audio": "media/muzika/vithkuqi-09.mp3",
  "video": "",
  "cover": "",
  "visibility": "Publikuar",
  "publishedAt": "2026-12-26T15:02:24.551Z"
 },
 {
  "id": "vk-arkiv-muzike-10",
  "title": "Të erdha me hënë",
  "artist": "Robert Shore dhe Koço Qirjo",
  "year": "",
  "description": "",
  "audio": "media/muzika/vithkuqi-10.mp3",
  "video": "",
  "cover": "",
  "visibility": "Publikuar",
  "publishedAt": "2026-12-26T15:02:24.551Z"
 },
 {
  "id": "vk-arkiv-muzike-11",
  "title": "Instrumentale 01",
  "artist": "Nasi Strati",
  "year": "",
  "description": "",
  "audio": "media/muzika/vithkuqi-11.mp3",
  "video": "",
  "cover": "",
  "visibility": "Publikuar",
  "publishedAt": "2026-12-26T15:02:24.551Z"
 },
 {
  "id": "vk-arkiv-muzike-12",
  "title": "Pa titull 01",
  "artist": "Nasi Strati dhe grupi i Vithkuqit",
  "year": "",
  "description": "",
  "audio": "media/muzika/vithkuqi-12.mp3",
  "video": "",
  "cover": "",
  "visibility": "Publikuar",
  "publishedAt": "2026-12-26T15:02:24.551Z"
 },
 {
  "id": "vk-arkiv-muzike-13",
  "title": "Pa titull 02",
  "artist": "Nasi Strati dhe grupi i Vithkuqit",
  "year": "",
  "description": "",
  "audio": "media/muzika/vithkuqi-13.mp3",
  "video": "",
  "cover": "",
  "visibility": "Publikuar",
  "publishedAt": "2026-12-26T15:02:24.551Z"
 },
 {
  "id": "vk-arkiv-muzike-14",
  "title": "Pa titull 03",
  "artist": "Nasi Strati dhe grupi i Vithkuqit",
  "year": "",
  "description": "",
  "audio": "media/muzika/vithkuqi-14.mp3",
  "video": "",
  "cover": "",
  "visibility": "Publikuar",
  "publishedAt": "2026-12-26T15:02:24.551Z"
 },
 {
  "id": "vk-arkiv-muzike-15",
  "title": "Pa titull 04",
  "artist": "Nasi Strati dhe grupi i Vithkuqit",
  "year": "",
  "description": "",
  "audio": "media/muzika/vithkuqi-15.mp3",
  "video": "",
  "cover": "",
  "visibility": "Publikuar",
  "publishedAt": "2026-12-26T15:02:24.551Z"
 },
 {
  "id": "vk-arkiv-muzike-16",
  "title": "Instrumentale 02",
  "artist": "Nasi Strati",
  "year": "",
  "description": "",
  "audio": "media/muzika/vithkuqi-16.mp3",
  "video": "",
  "cover": "",
  "visibility": "Publikuar",
  "publishedAt": "2026-12-26T15:02:24.551Z"
 },
 {
  "id": "vk-arkiv-muzike-17",
  "title": "Instrumentale 03",
  "artist": "Nasi Strati",
  "year": "",
  "description": "",
  "audio": "media/muzika/vithkuqi-17.mp3",
  "video": "",
  "cover": "",
  "visibility": "Publikuar",
  "publishedAt": "2026-12-26T15:02:24.551Z"
 },
 {
  "id": "vk-arkiv-muzike-18",
  "title": "Instrumentale 04",
  "artist": "Nasi Strati",
  "year": "",
  "description": "",
  "audio": "media/muzika/vithkuqi-18.mp3",
  "video": "",
  "cover": "",
  "visibility": "Publikuar",
  "publishedAt": "2026-12-26T15:02:24.551Z"
 },
 {
  "id": "vk-arkiv-muzike-19",
  "title": "Instrumentale 05",
  "artist": "Nasi Strati",
  "year": "",
  "description": "",
  "audio": "media/muzika/vithkuqi-19.mp3",
  "video": "",
  "cover": "",
  "visibility": "Publikuar",
  "publishedAt": "2026-12-26T15:02:24.551Z"
 },
 {
  "id": "vk-arkiv-muzike-20",
  "title": "Instrumentale 06",
  "artist": "Nasi Strati",
  "year": "",
  "description": "",
  "audio": "media/muzika/vithkuqi-20.mp3",
  "video": "",
  "cover": "",
  "visibility": "Publikuar",
  "publishedAt": "2026-12-26T15:02:24.551Z"
 },
 {
  "id": "vk-arkiv-muzike-21",
  "title": "Instrumentale 07",
  "artist": "Nasi Strati",
  "year": "",
  "description": "",
  "audio": "media/muzika/vithkuqi-21.mp3",
  "video": "",
  "cover": "",
  "visibility": "Publikuar",
  "publishedAt": "2026-12-26T15:02:24.551Z"
 },
 {
  "id": "vk-arkiv-muzike-22",
  "title": "Pa titull 05",
  "artist": "Nasi Strati dhe grupi i Vithkuqit",
  "year": "",
  "description": "",
  "audio": "media/muzika/vithkuqi-22.mp3",
  "video": "",
  "cover": "",
  "visibility": "Publikuar",
  "publishedAt": "2026-12-26T15:02:24.551Z"
 },
 {
  "id": "vk-arkiv-muzike-23",
  "title": "Pa titull 06",
  "artist": "Nasi Strati dhe grupi i Vithkuqit",
  "year": "",
  "description": "",
  "audio": "media/muzika/vithkuqi-23.mp3",
  "video": "",
  "cover": "",
  "visibility": "Publikuar",
  "publishedAt": "2026-12-26T15:02:24.551Z"
 },
 {
  "id": "vk-arkiv-muzike-24",
  "title": "Pa titull 07",
  "artist": "Nasi Strati dhe grupi i Vithkuqit",
  "year": "",
  "description": "",
  "audio": "media/muzika/vithkuqi-24.mp3",
  "video": "",
  "cover": "",
  "visibility": "Publikuar",
  "publishedAt": "2026-12-26T15:02:24.551Z"
 },
 {
  "id": "vk-arkiv-muzike-25",
  "title": "Pa titull 08",
  "artist": "Nasi Strati dhe grupi i Vithkuqit",
  "year": "",
  "description": "",
  "audio": "media/muzika/vithkuqi-25.mp3",
  "video": "",
  "cover": "",
  "visibility": "Publikuar",
  "publishedAt": "2026-12-26T15:02:24.551Z"
 }
];
 d.settings.section_muzika="Publikuar";
})();

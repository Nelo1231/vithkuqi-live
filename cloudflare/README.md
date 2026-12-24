# Vithkuqi___ në Cloudflare Workers

Faqja kanonike është [vithkuqi.com](https://vithkuqi.com/). [Adresa e mëparshme Workers](https://www.vithkuqi.workers.dev/) mbetet e disponueshme për lidhjet e vjetra. Burimi i publikimit është dega `main` e `Nelo1231/vithkuqi-live`. Ndryshimet nga paneli shfaqen pas komandës **Ruaj & Publiko** dhe përfundimit të ndërtimit në Cloudflare.

## Cilësimet e Workers Builds

- Worker `www`, dega `main`, rrënja e depos
- Ndërtimi me `node cloudflare/prepare.mjs`
- Publikimi me `npx wrangler@4 deploy`
- Node.js 22 ose më i ri, me një kopje të pastër të Git për çdo ndërtim

Përgatitja ndan videot pa rikodim. Vetëm skedarët publikë nga Git kopjohen në `.cf-public`. Mos e shto këtë dosje ose tokenët në Git. Instagrami nuk është i lidhur dhe postimet shtohen manualisht. Forumi mbetet i fikur.

[Dokumentacioni i Workers Builds](https://developers.cloudflare.com/workers/ci-cd/builds/)

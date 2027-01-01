# The Motorsport Lab

Webbplatsen themotorsportlab.com: oberoende internationell sourcing och förmedling av fordon. Statiska sidor, självhostade typsnitt och två små serverfunktioner för formulär. Inga tredjepartstjänster i webbläsaren.

## Innan publicering
`site/company.json` innehåller allt som måste bekräftas: företagsnamn, organisationsnummer, postadress, godkänd Privacy Policy och godkända Terms. Startsidans foto är taget av Patrick Decker (Unsplash-licens), vilket anges i Terms. Garagebilden i Discretion by Principle är en datorgenererad scen, gjord för The Motorsport Lab, och anges också i Terms. Förhandsvisningar byggs alltid, men den publika versionen stoppas tills allt är ifyllt. `npm run check` visar vad som återstår. Sätt `registrationNumber` till `false` om numret inte ska visas.

## Ändra innehåll
| Vad | Var |
|---|---|
| Texter på sidorna | `site/pages.mjs` |
| Privacy Policy och Terms | `site/content/` |
| Sidhuvud, sidfot och återkommande delar | `site/lib.mjs` |
| Färger, typografi och avstånd | `site/static/assets/site.css` |
| Öppningsanimationen | `site/static/assets/intro.js` och avsnittet Opening i `site.css` |
| Övriga animationer | `site/static/assets/motion.js` och avsnitten Headlamp och Motion i `site.css` |
| Bilder | `site/static/assets/img/` (bredderna 640, 960, 1280 och största, i avif och webp) |
| Gamla adresser | `netlify.toml` |

## Animationer
Strålkastaren på startsidan, ljuset över signaturen, linjen vid de sju stegen, rubriker rad för rad, tunna linjer som ritas, bilddjup, sidövertoning, mobilmenyn och knapparna. Hastigheterna står i `site.css`.

- En rubrik som ska stiga fram får attributet `data-rise`. Ljuset över signaturen styrs av `data-gleam`.
- Utan JavaScript, och för besökare som har bett om reducerad rörelse, visas allt direkt och stilla.
- Bilddjup och sidövertoning sköts av webbläsaren själv. Äldre webbläsare visar stilla bilder och vanliga sidbyten.

## Diskretion och villkor i texterna
- Sidan visar aldrig genomförda affärer, kunder, kundlistor, belopp, omdömen eller bilder från uppdrag.
- Förmedlingsarvodet betalas bara efter ett genomfört förvärv. Resor och oberoende besiktningar avtalas separat i förväg. Köpeskillingen hanteras aldrig, och transport ingår inte.
- Databasen beskrivs som stöd för research om fordon, aldrig som ett register över personer. Vad den faktiskt innehåller ska stå korrekt i Privacy Policy.

`npm test` stoppar bygget om villkoren försvinner eller om äldre formuleringar kommer tillbaka.

## Förfrågningar
Formuläret på `/private-enquiries` sparar förfrågan i Netlify Blobs och mejlar den till daniel@themotorsportlab.com. Besökaren får en bekräftelse först när Microsoft 365 har tagit emot mejlet. Förfrågningar kan läsas och raderas på `/admin`, där det också finns en knapp för testmejl.

Mejlens utseende och text finns i `netlify/lib/email.mjs`. Bilden överst i kundmejlet är inbakad i `netlify/lib/email-images.mjs`.

Miljövariabler i Netlify: `ADMIN_PASSWORD`, `MS_TENANT_ID`, `MS_CLIENT_ID`, `MS_CLIENT_SECRET` och valfritt `MS_SENDER` (postlådan som skickar, annars daniel@themotorsportlab.com). `SMTP_USER`, `SMTP_PASS`, `SMTP_HOST`, `SMTP_PORT` och `ENQUIRY_NOTIFY` från Porkbun och variablerna för Stripe används inte längre.

### Mejl genom Microsoft 365
All mejl från webbplatsen skickas i `netlify/lib/graph.mjs` med Microsoft Graph och OAuth 2.0. En egen app i Entra har programbehörigheten Mail.Send och ingen annan. Den kan inte läsa mejl. Behörigheten kan begränsas till en postlåda med RBAC for Applications i Exchange Online, och då ska Mail.Send i Entra tas bort.

- Klienthemligheten har ett slutdatum. När den går ut slutar mejlen att skickas, men förfrågningarna sparas och syns i admin. Byt den i god tid.
- Loggen i Netlify visar `mail accepted` eller `mail failed` med referensnumret och Microsofts felkod. Den innehåller aldrig adresser, text eller hemligheter.
- `mail accepted` betyder att Exchange Online har tagit emot mejlet. Studsar det senare kommer studsen till postlådan som skickade.

TML Broker-appen och dess databas är helt separata och får aldrig kopplas till det här projektet.

## Statistik
`/admin#statistik` visar besökare, tid per besök, länder, sidor och de senaste besöken. Koden finns i `netlify/lib/visits.mjs` och `site/static/assets/visit.js`.

- Inga kakor och inget sparas i besökarens enhet. IP-adressen sparas aldrig. Den används bara tillsammans med en slumpnyckel som byts varje dag för att hålla ihop ett besök.
- `visits-nightly` körs varje natt: den tar bort nycklar och koder för dagar som är avslutade, och statistik som är äldre än tolv månader.
- Robotar, förhandsvisningar, webbläsare som skickar Do Not Track eller Global Privacy Control och den webbläsare som är inloggad i admin räknas inte.
- Ändras det som sparas måste även Privacy Policy ändras.

## Tidigare webbplats
Mediasajten med webbshop finns i grenen `archive/media-studio-2026-12`. Order, prenumeranter och tidigare förfrågningar ligger orörda i Netlify Blobs. `/withdraw` finns kvar för kunder som köpt i webbshoppen och har ångerrätt.

## För utvecklare
`npm run dev` bygger och visar sidan på http://localhost:8888 utan att skicka mejl. `npm test` kör testerna, som också körs före varje bygge i Netlify.

Typsnitt: Bodoni Moda och DM Sans, SIL Open Font License. Bilderna på Our Services och About: Mickael Le Rouzic, CC BY 2.0.

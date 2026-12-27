# The Motorsport Lab

Webbplats med filmer från YouTube, en studiobutik med Stripe-betalning i 8 valutor och en adminpanel som fungerar i mobilen.

## Adminpanelen: themotorsportlab.com/admin
Logga in med lösenordet i `ADMIN_PASSWORD`. Där kan du:

- **Filmer:** Lägga till en film genom att klistra in YouTube-länken (Shorts fungerar också). Du kan ändra titel, kategori och ordning, och ladda upp en egen omslagsbild. Filmer utan länk visas inte på sidan.
- **Tjänster och priser:** Ändra namn, text, bild och typ (kortbetalning, månadspris eller offert). Priserna anges per valuta, och knappen ”Räkna från EUR” fyller i alla valutor åt dig.
- **Kampanjer:** Lägg en rea på hela sortimentet, med namn, procent och datum. En banderoll visas då på sidan. Här skapar du också rabattkoder, med procent, datum och maxantal användningar.
- **Rea per tjänst:** Under Tjänster anger du procent och datum. Om både rea och kampanj gäller räknas den största rabatten, och en rabattkod dras utöver det.
- **Kategorier:** Under varje tjänst anger du vilka kategorier den visas i, till exempel `Sim racing, Graphics`. Skriv ett nytt namn för att skapa en ny kategori. Länka direkt till en kategori med till exempel `/shop.html#sim-racing`.
- **Undanta från kampanjer:** Slå på reglaget på en tjänst som alltid ska säljas till ordinarie pris. Tjänstens egen rea och rabattkoder gäller ändå.
- **Priser** kan ha decimaler, till exempel 99,90.
- **Inställningar:** Ändra e-postadress, sociala länkar, texter och växelkurser.

Ändringar syns på sidan så fort du tryckt på **Spara**. Kassan tar alltid exakt de priser som är sparade.

- **Förfrågningar:** Läs, besvara och ta bort projektförfrågningar från kontaktformuläret. De mejlas också till info@.

- **Bokningar:** Se, bekräfta och avboka samtal och tävlingsdatum. Här ställer du också in veckans tider, framförhållning, spärrade dagar och möteslänk.

## Bokningskalendern: themotorsportlab.com/book
- **Samtal** (20 minuter, kostnadsfritt) är avstängda tills du slår på dem under Bokningar. Kontrollera tiderna först. Tiderna anges i svensk tid och visas i besökarens egen tidszon.
- **Tävlingsdatum** är förfrågningar tills du bekräftar dem. Bekräftade datum spärras för andra.
- Kunden får ett mejl med kalenderfil och en länk för att avboka. Du får ett mejl till info@.
- Kalendern är inte kopplad till Google eller Outlook. Spärra dagar du är upptagen i adminpanelen.
- Bokningar tas bort automatiskt efter ett år.

## Visuell identitet
Namnet är oförändrat. Logotypen är tre sektorstaplar som bildar ett M, en stapel per division. Färger: `#0e0f12`, `#f4f5f2` och lila `#7a2ef0`. Typsnitt: Archivo (`public/assets/fonts`, fri licens). Färgerna ligger överst i `public/assets/site.css`.

## Sidorna och divisionerna
Sidorna byggs från `site/data.mjs` (divisioner, tjänster, tillgänglighet, bildkrediter) och `site/build.mjs` (sidornas uppbyggnad och texter). Ändra inte HTML-filerna i `public/` direkt, utom `admin.html`.

- **Ny tjänst eller ny status:** ändra listan `services` i `site/data.mjs`. Status är `now` (Available now), `ask` (By agreement) eller `dev` (In development).
- **Ny division:** lägg till ett block i `DIVISIONS` och bilderna `public/assets/img/<id>-960.webp` och `-2000.webp`. Meny, sidfot, egen sida och sitemap följer med. Lägg till ett formulärval i `FORM_SERVICES` och en sektion på startsidan.
- Kör sedan `npm run build` och `npm test`, och spara de ändrade filerna i git.
- `npm run dev` visar sidan lokalt på http://localhost:8888 utan riktiga betalningar eller mejl.

## Inställningar i Netlify (Project configuration → Environment variables)
| Variabel | Värde |
|---|---|
| `ADMIN_PASSWORD` | Ditt adminlösenord, minst 10 tecken |
| `STRIPE_MODE` | `test` (byt till `live` när du ska ta riktiga betalningar) |
| `STRIPE_SECRET_KEY` | `sk_test_…` från Stripe → Developers → API keys |
| `STRIPE_PUBLISHABLE_KEY` | `pk_test_…` |
| `STRIPE_WEBHOOK_SECRET` | Valfritt: `whsec_…` om du lägger till en webhook (se nedan) |
| `TAX_MODE` | `none`, eller `automatic` om du använder Stripe Tax |

Efter en ändring: öppna **Deploys** och välj **Trigger deploy**.

## Stripe-webhook (valfritt)
Sidan frågar Stripe direkt om en betalning har gått igenom, så webhooken behövs inte. Den gör att betalningar registreras även om kunden stänger fönstret direkt efter köpet.
1. Gå till Stripe och välj **Developers**, **Webhooks** och **Add endpoint**.
2. Fyll i URL:en `https://DIN-ADRESS/api/webhook`.
3. Välj händelserna `checkout.session.completed` och `checkout.session.async_payment_succeeded`.
4. Kopiera **Signing secret** och lägg in den som `STRIPE_WEBHOOK_SECRET`.

Testkort: `4242 4242 4242 4242`. Kort som nekas: `4000 0000 0000 0002`.

## Innan du tar riktiga betalningar
- **Moms:** Kontrollera den med din revisor eller Skatteverket. Priserna hanteras som priser inklusive moms.
- **Kvitton:** Slå på e-postkvitton i Stripe under **Settings**, **Customer emails**.
- **Liveläge:** Byt till live-nycklar, skapa en ny webhook i live-läge och sätt `STRIPE_MODE=live`.

## För utvecklare
`npm test` kör testerna. Innehållet sparas i Netlify Blobs, med `public/content.json` som startinnehåll. Ändringar i `content.json` når därför inte den publicerade sidan.
Nya tjänster och frågor som ska läggas till via en deploy skrivs som en ny omgång i `netlify/lib/additions.mjs`. Varje omgång läggs in en gång och skriver aldrig över det som sparats i admin.
Serverkoden ligger i `netlify/lib/`, och funktionerna i `netlify/functions/` är tunna skal runt den.

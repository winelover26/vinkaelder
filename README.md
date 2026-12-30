# Min Vin 🍷

En iPhone-app til at holde styr på vinen derhjemme: hvad du har på lager, hvornår den er købt, hvad den kostede, hvornår den blev drukket, og hvor god den var (1–5 stjerner).

Bygget med **Expo (React Native)** og **TypeScript**, med AI som udviklingspartner.

## Funktioner

- Fanerne **Kælder**, **Drukket** og **Indsigt**, med søgning i vinene
- Nøgletal under Indsigt: flasker og forskellige vine på lager og drukket, værdi på lager, gennemsnitlige stjerner og flasker pr. land og område
- Tilføj, redigér og slet, med "Fortryd"
- Flere flasker af samme vin: "Køb flere" lægger nye flasker oven i, med egen pris og dato
- "Drik" trækker flasker fra lageret, og du giver stjerner
- Alle data gemmes **lokalt på telefonen** (SQLite), så appen virker uden net og uden login
- **Frivilligt login** (skjult indtil videre, slås til med `LOGIN_ENABLED` i `src/cloud.ts`) med Apple, Google eller en kode på mail: vinene gemmes på kontoen og kan hentes på en ny telefon
- Kun når du scanner en etiket, sendes billedet til scan-serveren og videre til Claude (Anthropic)
- **Etiket-scanning med AI** (kræver scan-serveren i `supabase/`): tag et billede af etiketten, så udfyldes navn, producent, årgang, drue, land og område automatisk

## Kom i gang (Windows)

Du skal bruge [Node.js LTS](https://nodejs.org), [Visual Studio Code](https://code.visualstudio.com), [Git](https://git-scm.com/download/win) og appen **Expo Go** på din iPhone.

```bash
git clone https://github.com/winelover26/vinkaelder.git
cd vinkaelder
npm install
npx expo start
```

Scan QR-koden med iPhonens kamera. Så åbner appen i Expo Go. Pc og telefon skal være på samme wifi.

## Sprog

Appen følger telefonens sprog og findes på dansk og engelsk. Alle andre sprog får engelsk. Valutaen følger telefonens region.

Sådan tilføjes et sprog, fx tysk:

1. Kopiér `src/i18n/en.ts` til `src/i18n/de.ts`, og oversæt teksterne. TypeScript melder fejl, hvis en tekst mangler.
2. Tilføj `de` i `translations` i `src/i18n/index.ts`.
3. Kopiér `languages/en.json` til `languages/de.json` (kameratilladelsen), og oversæt den.
4. Tilføj `de` under `locales` og `supportedLocales` i `app.json`.

## Projektstruktur

```
App.tsx                    Hovedskærm: nøgletal, faner, søgning og liste
src/db.ts                  Database (SQLite): opret, hent, gem, slet
src/types.ts               Datatyper og beregning af lager og værdi
src/cloud.ts               Login og forbindelsen til skyen (Supabase)
src/sync.ts                Synkronisering: den nyeste udgave af en vin vinder
src/useAccount.ts          Hvem er logget ind, og hvornår der synkroniseres
src/i18n/                  Sprogfiler og valg af sprog
src/format.ts              Datoer og priser i telefonens format
src/countries.ts           Vinlande med koder, og opdeling af "område, land"
src/catalog.ts             Sender fakta om scannede vine til den fælles vindatabase
src/ai.ts                  Etiket-scanning (kalder en server, der skjuler API-nøglen)
supabase/                  Scan-server og database (Supabase, Frankfurt), se supabase/README.md
server/                    Tidligere scan-server (Cloudflare Worker)
src/components/WineCard    Kort for en flaske
src/components/WineForm    Formular til ny eller redigeret vin
src/components/Stars       Stjernevurdering
```

## Køreplan

- [x] Version 1: lokal vinliste med stjerner, priser og datoer
- [x] Version 2: AI-scanning af etiketter via en lille server
- [ ] Login og vine gemt på kontoen: bygget, men skjult, til det er sat op (se opsætning i supabase/README.md)
- [ ] Version 3: app-ikon, skærmbilleder og udgivelse på App Store

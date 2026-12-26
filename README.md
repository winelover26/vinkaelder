# Vinkælder 🍷

En iPhone-app til at holde styr på vinen derhjemme: hvad du har på lager, hvornår den er købt, hvad den kostede, hvornår den blev drukket, og hvor god den var (1–5 stjerner).

Bygget med **Expo (React Native)** og **TypeScript**, med AI som udviklingspartner.

## Funktioner

- Fanerne **Kælder**, **Drukket** og **Indsigt**, med søgning i vinene
- Nøgletal under Indsigt: antal flasker, værdi på lager, antal drukne og gennemsnitlige stjerner
- Tilføj, redigér og slet, med "Fortryd"
- Flere flasker af samme vin: "Køb flere" lægger nye flasker oven i, med egen pris og dato
- "Drik" trækker flasker fra lageret, og du giver stjerner
- Alle data gemmes **lokalt på telefonen** (SQLite). Der er ingen login. Kun når du scanner en etiket, sendes billedet til scan-serveren og videre til Claude (Anthropic)
- **Etiket-scanning med AI** (kræver scan-serveren i `server/`): tag et billede af etiketten, så udfyldes navn, producent, årgang, drue og region automatisk

## Kom i gang (Windows)

Du skal bruge [Node.js LTS](https://nodejs.org), [Visual Studio Code](https://code.visualstudio.com), [Git](https://git-scm.com/download/win) og appen **Expo Go** på din iPhone.

```bash
git clone https://github.com/winelover26/vinkaelder.git
cd vinkaelder
npm install
npx expo start
```

Scan QR-koden med iPhonens kamera. Så åbner appen i Expo Go. Pc og telefon skal være på samme wifi.

## Projektstruktur

```
App.tsx                    Hovedskærm: nøgletal, faner, søgning og liste
src/db.ts                  Database (SQLite): opret, hent, gem, slet
src/types.ts               Datatyper og hjælpefunktioner til datoer og kroner
src/ai.ts                  Etiket-scanning (kalder en server, der skjuler API-nøglen)
server/                    Scan-server (Cloudflare Worker), se server/README.md
src/components/WineCard    Kort for en flaske
src/components/WineForm    Formular til ny eller redigeret vin
src/components/Stars       Stjernevurdering
```

## Køreplan

- [x] Version 1: lokal vinliste med stjerner, priser og datoer
- [x] Version 2: AI-scanning af etiketter via en lille server
- [ ] Version 3: app-ikon, skærmbilleder og udgivelse på App Store

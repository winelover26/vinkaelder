# Scan-server til Vinkælder

En lille Cloudflare Worker, der tager imod et foto af en vinetiket, spørger Claude og sender felterne tilbage som JSON. API-nøglen ligger kun her, aldrig i appen.

## Udgiv (Windows, PowerShell)

```powershell
cd server
npm.cmd install
npx.cmd wrangler login
npx.cmd wrangler deploy
npx.cmd wrangler secret put ANTHROPIC_API_KEY
```

Kopiér adressen fra `deploy` (`https://vinkaelder-scan.<dit-navn>.workers.dev`) til filen `.env` i projektets rodmappe:

```
EXPO_PUBLIC_SCAN_URL=https://vinkaelder-scan.<dit-navn>.workers.dev
```

Genstart derefter `npx.cmd expo start`.

## Kør lokalt

Kopiér `.dev.vars.example` til `.dev.vars`, indsæt nøglen, og kør `npm.cmd run dev`.

## Beskyttelse

- Højst ca. 10 scanninger i minuttet pr. IP-adresse, kun JPEG og højst ca. 4,5 MB pr. billede.
- Adressen kan findes i appen og er ikke hemmelig. Sæt derfor også en månedlig forbrugsgrænse i Claude Console.

# Server på Supabase

Serveren har tre opgaver: at aflæse etiketter, at samle fakta om scannede vine i en fælles vindatabase og at gemme vine for brugere, der er logget ind.

## Etiket-scanning

Funktionen `scan` tager imod et foto af en vinetiket, spørger Claude og sender felterne tilbage. Den kører i Frankfurt (`eu-central-1`): appen beder om regionen, og funktionen afviser andre regioner. Selve AI-behandlingen sker hos Anthropic, som ikke tilbyder behandling kun i EU.

## Fælles vindatabase

Når en bruger gemmer en scannet vin, sender appen navn, producent, årgang, type, drue, land og område til funktionen `save-wine`, som lægger dem i tabellen `wine_catalog`. Hver årgang og hver forskellig udgave får sin egen række, og `confirmations` tæller, hvor mange gange den er bekræftet. Der gemmes aldrig, hvem der har scannet vinen. Se den i Supabase under **Table Editor → wine_catalog**.

Appen slår endnu ikke op i databasen. Næste trin er at genkende vinen på stregkoden, før AI bruges.

## Udgiv (Windows, PowerShell)

1. Opret et projekt på [supabase.com](https://supabase.com) i regionen **Central EU (Frankfurt)**. Regionen kan ikke ændres bagefter.
2. Læg nøglen til Claude ind under **Edge Functions → Secrets** med navnet `ANTHROPIC_API_KEY`.
3. Kør fra projektets rodmappe:

```powershell
npx.cmd supabase login
npx.cmd supabase link --project-ref DIT-PROJEKT
npx.cmd supabase db push --remote
npx.cmd supabase functions deploy scan --use-api
npx.cmd supabase functions deploy delete-account --use-api
npx.cmd supabase functions deploy save-wine --use-api
```

4. Kopiér `.env.example` til `.env`, indsæt projektets adresse og den offentlige nøgle (`sb_publishable_…`), og genstart Expo.

## Login

Login er skjult i appen, indtil trinnene herunder er klaret. Sæt derefter `LOGIN_ENABLED` til `true` i `src/cloud.ts`, sæt `"usesAppleSignIn": true` under `ios` og fjern `"./plugins/withoutAppleSignIn"` under `plugins` i `app.json`, og byg en ny version. Afsnittene om konto og login skal også tilbage i privatlivspolitikken. De ligger i commit `c6cc3dd`.

Tabellen `wines` oprettes af `db push`. Resten sættes op i [Supabase](https://supabase.com/dashboard):

**Alle:** Tilføj `dk.winelover26.vinkaelder://login` under **Authentication → URL Configuration → Redirect URLs**.

**Apple**
1. Slå Apple til under **Authentication → Providers**, og skriv `dk.winelover26.vinkaelder` i **Client IDs**. OAuth-nøglen skal ikke udfyldes. Tilføj også `host.exp.Exponent`, mens der testes i Expo Go, og fjern den igen før udgivelse.
2. Opret en nøgle med **Sign in with Apple** på [developer.apple.com](https://developer.apple.com/account/resources/authkeys/list). Filen kan kun hentes én gang.
3. Læg `APPLE_TEAM_ID`, `APPLE_KEY_ID` og `APPLE_PRIVATE_KEY` (hele indholdet af filen) under **Edge Functions → Secrets**. De bruges til at fjerne appens adgang hos Apple, når en konto slettes.

**Google**
1. Opret en OAuth-klient af typen **Web application** i [Google Cloud](https://console.cloud.google.com/auth/clients) med adressen `https://DIT-PROJEKT.supabase.co/auth/v1/callback`.
2. Slå Google til under **Authentication → Providers**, og indsæt klientens id og hemmelighed.

**Mail**
1. Skriv koden ind i begge skabeloner, **Magic link or OTP** og **Confirm sign up**, under **Authentication → Emails**, og fjern linket: `<p>Din kode til Min Vin / Your code for Min Vin: <strong>{{ .Token }}</strong></p>`
2. Sæt en mailtjeneste op under **SMTP Settings**. Supabases egen sender kun til projektets medlemmer og højst to mails i timen.

## Beskyttelse

- Databasen sørger for, at en bruger kun kan læse og ændre sine egne vine (row level security).

- Højst 10 scanninger i minuttet pr. IP-adresse og 500 i døgnet i alt. IP-adressen gemmes kun som en hash og slettes efter ca. to dage, næste gang nogen scanner.
- `sb_publishable_…` må gerne ligge i appen. `sb_secret_…` og `ANTHROPIC_API_KEY` må aldrig.
- Gratisprojekter hos Supabase sættes på pause efter en uge uden aktivitet.

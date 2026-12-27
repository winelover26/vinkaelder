# Scan-server på Supabase

Funktionen `scan` tager imod et foto af en vinetiket, spørger Claude og sender felterne tilbage. Den kører i Frankfurt (`eu-central-1`): appen beder om regionen, og funktionen afviser andre regioner. Selve AI-behandlingen sker hos Anthropic, som ikke tilbyder behandling kun i EU.

## Udgiv (Windows, PowerShell)

1. Opret et projekt på [supabase.com](https://supabase.com) i regionen **Central EU (Frankfurt)**. Regionen kan ikke ændres bagefter.
2. Læg nøglen til Claude ind under **Edge Functions → Secrets** med navnet `ANTHROPIC_API_KEY`.
3. Kør fra projektets rodmappe:

```powershell
npx.cmd supabase login
npx.cmd supabase link --project-ref DIT-PROJEKT
npx.cmd supabase db push --remote
npx.cmd supabase functions deploy scan --use-api
```

4. Kopiér `.env.example` til `.env`, indsæt projektets adresse og den offentlige nøgle (`sb_publishable_…`), og genstart Expo.

## Beskyttelse

- Højst 10 scanninger i minuttet pr. IP-adresse og 500 i døgnet i alt. IP-adressen gemmes kun som en hash og slettes efter ca. to dage, næste gang nogen scanner.
- `sb_publishable_…` må gerne ligge i appen. `sb_secret_…` og `ANTHROPIC_API_KEY` må aldrig.
- Gratisprojekter hos Supabase sættes på pause efter en uge uden aktivitet.

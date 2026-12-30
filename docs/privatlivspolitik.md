# Privatlivspolitik for Min Vin

> **UDKAST.** Få teksten gennemgået, før den offentliggøres. Slet denne boks bagefter.

Senest opdateret: 30. december 2026

Min Vin er en app til at holde styr på din vin. Der er ingen brugerkonti i appen. Den indeholder hverken reklamer, sporing eller statistikværktøjer.

## Hvem er ansvarlig?

Line Nordli  
showmeskive@gmail.com

## Det, der bliver på din telefon

De vine, du gemmer, ligger i en database på din telefon: navn, producent, årgang, type, drue, land, område, antal flasker, priser, datoer, stjerner og noter. Vi modtager ikke disse oplysninger, bortset fra fakta om de vine, du scanner (se [Den fælles vindatabase](#den-fælles-vindatabase)).

Oplysningerne kan indgå i din egen sikkerhedskopi af telefonen, fx i iCloud. Den styrer du i telefonens indstillinger.

## Når du scanner en etiket

Scanning er frivillig, og appen beder om dit samtykke, før den sender det første billede. Samtykket gælder også den fælles vindatabase nedenfor. Du kan altid udfylde felterne selv. Når du tager et billede for at scanne en etiket, sker der dette:

1. Appen laver en mindre kopi af billedet og sender den over en krypteret forbindelse til vores server sammen med appens sprog (fx "da").
2. Serveren sender billedet videre til AI-tjenesten Claude fra Anthropic, som aflæser etiketten.
3. Svaret (navn, producent, årgang, type, drue, land og område) sendes tilbage til appen.

Vores server gemmer ikke billedet. Svaret gemmes kun, hvis du selv gemmer vinen, som beskrevet herunder. Dine gemte vine, priser og noter bliver ikke sendt til AI-tjenesten.

Tag kun billeder af etiketten, og undgå, at personer eller private oplysninger kommer med.

Appen kan have midlertidige kopier af billedet liggende på telefonen. De forsvinder senest, når du sletter appen.

### Den fælles vindatabase

Når du gemmer en vin, du har scannet, sender appen vinens navn, producent, årgang, type, drue, land og område samt appens sprog til vores server, sådan som felterne ser ud, når du gemmer. Oplysningerne lægges i en fælles vindatabase, så appen senere kan genkende vinen uden at bruge AI.

Vi gemmer datoen og hvor mange gange vinen er bekræftet, men ikke hvem der har scannet den. Pris, antal, stjerner og noter kommer ikke med. Skriv derfor ikke private oplysninger i de syv felter. Fordi oplysningerne ikke er knyttet til dig, kan vi ikke finde og slette dem for den enkelte bruger.

### IP-adresse

Serveren modtager din IP-adresse, som det sker ved al trafik på internettet. For at forhindre misbrug tæller vi antallet af scanninger og vine, der sendes til vindatabasen. Vi gemmer ikke selve IP-adressen i tælleren, men en kode, der er beregnet ud fra den (en hash), sammen med tidspunkt og antal. Koder, der er mere end to dage gamle, slettes, næste gang nogen scanner eller gemmer en scannet vin.

Vores serverleverandør kan desuden føre tekniske driftslogge, som kan indeholde IP-adresse og tidspunkt. Supabase oplyser, at de gemmes i 1 til 7 dage, afhængigt af abonnementet.

## Kameraet

Appen bruger kun kameraet, når du selv vælger at scanne. Du kan slå adgangen fra under Indstillinger på telefonen. Resten af appen virker stadig.

## Hvem behandler oplysningerne for os?

| Leverandør | Opgave | Sted |
|---|---|---|
| Supabase | Fælles vindatabase, server og tæller | Frankfurt, Tyskland |
| Anthropic | AI-aflæsning af billedet | Kan ske uden for EU, herunder i USA |

Anthropic oplyser, at data fra deres API som udgangspunkt slettes inden for 30 dage og ikke bruges til at træne modeller, medmindre kunden har givet tilladelse. Data kan gemmes længere, hvis loven kræver det, eller hvis indholdet markeres som muligt misbrug. Læs mere hos [Anthropic](https://privacy.claude.com/en/articles/7996866-how-long-do-you-store-my-organization-s-data).

Overførsel til lande uden for EU sker på grundlag af EU-Kommissionens standardkontrakter, som indgår i databehandleraftalerne med Supabase og Anthropic.

Vi sælger ikke dine oplysninger og deler dem ikke med andre end de nævnte leverandører, medmindre loven kræver det.

## Retsgrundlag

- **Scanning og vindatabase:** Vi behandler billedet og sender fakta om vinen til vindatabasen på grundlag af dit samtykke (GDPR artikel 6, stk. 1, litra a). Du kan altid trække det tilbage i appen under Indsigt → Privatliv. Det ændrer ikke på lovligheden af de scanninger, du allerede har lavet.
- **Tælling af scanninger:** Vi har en legitim interesse i at beskytte tjenesten mod misbrug (GDPR artikel 6, stk. 1, litra f).

## Sletning

- Du kan slette vine enkeltvis i appen.
- Sletter du appen, slettes dens data på telefonen. En eventuel sikkerhedskopi skal du slette særskilt.

## Dine rettigheder

Du har ret til at få indsigt i, rettet eller slettet oplysninger om dig, til at få behandlingen begrænset, til at gøre indsigelse og i nogle tilfælde til at få dine oplysninger udleveret. Skriv til showmeskive@gmail.com. Scanninger er ikke knyttet til dig, så vi kan normalt ikke finde frem til, hvilke der er dine.

Du kan klage til [Datatilsynet](https://www.datatilsynet.dk).

## Ændringer

Hvis appen begynder at behandle oplysninger på en ny måde, opdaterer vi denne side og datoen øverst.

# Privatlivspolitik for Min Vin

> **UDKAST.** Udfyld felterne i [kantede parenteser], og få teksten gennemgået, før den offentliggøres. Slet denne boks bagefter.

Senest opdateret: [dato]

Min Vin er en app til at holde styr på din vin. Du skal ikke oprette en konto, og appen indeholder hverken reklamer, sporing eller statistikværktøjer.

## Hvem er ansvarlig?

[Navn eller virksomhedsnavn og evt. CVR-nr.]
[Adresse]
[E-mail]

## Det, der bliver på din telefon

De vine, du gemmer, ligger i en database på din telefon: navn, producent, årgang, type, drue, område, antal flasker, priser, datoer, stjerner og noter. Vi modtager ikke disse oplysninger og kan ikke se dem.

Oplysningerne kan indgå i din egen sikkerhedskopi af telefonen, fx i iCloud. Den styrer du i telefonens indstillinger.

## Når du scanner en etiket

Scanning er frivillig, og appen beder om dit samtykke, før den sender det første billede. Du kan altid udfylde felterne selv. Når du tager et billede for at scanne en etiket, sker der dette:

1. Appen laver en mindre kopi af billedet og sender den over en krypteret forbindelse til vores server sammen med appens sprog (fx "da").
2. Serveren sender billedet videre til AI-tjenesten Claude fra Anthropic, som aflæser etiketten.
3. Svaret (navn, producent, årgang, type, drue og område) sendes tilbage til appen.

Vores server gemmer ikke billedet eller svaret. Dine gemte vine, priser og noter bliver ikke sendt med.

Tag kun billeder af etiketten, og undgå, at personer eller private oplysninger kommer med.

Appen kan have midlertidige kopier af billedet liggende på telefonen. De forsvinder senest, når du sletter appen.

### IP-adresse

Serveren modtager din IP-adresse, som det sker ved al trafik på internettet. For at forhindre misbrug tæller vi antallet af scanninger. Vi gemmer ikke selve IP-adressen i tælleren, men en kode, der er beregnet ud fra den (en hash), sammen med tidspunkt og antal. Koder, der er mere end to dage gamle, slettes, næste gang nogen bruger scanningen.

Vores serverleverandør kan desuden føre tekniske driftslogge, som kan indeholde IP-adresse og tidspunkt. [Tjek i Supabase, hvad der logges, og hvor længe det gemmes.]

## Kameraet

Appen bruger kun kameraet, når du selv vælger at scanne. Du kan slå adgangen fra under Indstillinger på telefonen. Resten af appen virker stadig.

## Hvem behandler oplysningerne for os?

| Leverandør | Opgave | Sted |
|---|---|---|
| Supabase | Server og tæller | Frankfurt, Tyskland |
| Anthropic | AI-aflæsning af billedet | Kan ske uden for EU, herunder i USA |

Anthropic oplyser, at data fra deres API som udgangspunkt slettes inden for 30 dage og ikke bruges til at træne modeller, medmindre kunden har givet tilladelse. Data kan gemmes længere, hvis loven kræver det, eller hvis indholdet markeres som muligt misbrug. Læs mere hos [Anthropic](https://privacy.claude.com/en/articles/7996866-how-long-do-you-store-my-organization-s-data).

Overførsel til lande uden for EU sker på grundlag af [fx EU-Kommissionens standardkontrakter. Bekræft i databehandleraftalerne med Supabase og Anthropic].

Vi sælger ikke dine oplysninger og deler dem ikke med andre end de nævnte leverandører, medmindre loven kræver det.

## Retsgrundlag

- **Scanning af billedet:** Vi behandler billedet på grundlag af dit samtykke (GDPR artikel 6, stk. 1, litra a). Du kan altid trække det tilbage i appen under Indsigt → Privatliv. Det ændrer ikke på lovligheden af de scanninger, du allerede har lavet.
- **Tælling af scanninger:** Vi har en legitim interesse i at beskytte tjenesten mod misbrug (GDPR artikel 6, stk. 1, litra f).

## Sletning

- Du kan slette vine enkeltvis i appen.
- Sletter du appen, slettes dens data på telefonen. En eventuel sikkerhedskopi skal du slette særskilt.

## Dine rettigheder

Du har ret til at få indsigt i, rettet eller slettet oplysninger om dig, til at få behandlingen begrænset, til at gøre indsigelse og i nogle tilfælde til at få dine oplysninger udleveret. Skriv til [e-mail]. Da appen ikke har brugerkonti, kan vi normalt ikke finde frem til, hvilke scanninger der er dine.

Du kan klage til [Datatilsynet](https://www.datatilsynet.dk).

## Ændringer

Hvis appen begynder at behandle oplysninger på en ny måde, opdaterer vi denne side og datoen øverst.

# Privacy Policy for Min Vin

> **DRAFT.** English version of [privatlivspolitik.md](privatlivspolitik.md). Fill in the [bracketed fields] and have the text reviewed before publishing. Then delete this box.

Last updated: [date]

Min Vin is an app for keeping track of your wine. You do not need an account, and the app contains no ads, tracking or analytics tools.

## Who is responsible?

[Name or company name and company registration number, if any]
[Address]
[Email]

## What stays on your phone

The wines you save are stored in a database on your phone: name, producer, vintage, type, grape, region, number of bottles, prices, dates, stars and notes. We do not receive this information and cannot see it.

It may be included in your own backup of the phone, for example in iCloud. You control that in your phone's settings.

## When you scan a label

Scanning is optional, and the app asks for your consent before it sends the first photo. You can always fill in the fields yourself. When you take a photo to scan a label:

1. The app makes a smaller copy of the photo and sends it over an encrypted connection to our server, together with the app's language (for example "en").
2. The server passes the photo on to the AI service Claude by Anthropic, which reads the label.
3. The answer (name, producer, vintage, type, grape and region) is sent back to the app.

Our server does not store the photo or the answer. Your saved wines, prices and notes are not sent.

Only take photos of the label, and avoid including people or private information.

The app may keep temporary copies of the photo on your phone. They are removed at the latest when you delete the app.

### IP address

The server receives your IP address, as with all internet traffic. To prevent misuse, we count the number of scans. The counter does not store the IP address itself but a code calculated from it (a hash), together with the time and the count. Codes more than two days old are deleted the next time anyone uses scanning.

Our server provider may also keep technical logs, which may contain IP address and time. [Check in Supabase what is logged and for how long.]

## The camera

The app only uses the camera when you choose to scan. You can turn off access in your phone's settings. The rest of the app still works.

## Who processes the data for us?

| Provider | Task | Location |
|---|---|---|
| Supabase | Server and counter | Frankfurt, Germany |
| Anthropic | AI reading of the photo | May take place outside the EU, including in the USA |

Anthropic states that data from its API is, as a rule, deleted within 30 days and is not used to train models unless the customer has given permission. Data may be kept longer if required by law or if the content is flagged as possible misuse. Read more at [Anthropic](https://privacy.claude.com/en/articles/7996866-how-long-do-you-store-my-organization-s-data).

Transfers to countries outside the EU are based on [e.g. the European Commission's Standard Contractual Clauses. Confirm in the data processing agreements with Supabase and Anthropic].

We do not sell your data, and we do not share it with anyone other than the providers above unless required by law.

## Legal basis

- **Scanning the photo:** We process the photo on the basis of your consent (GDPR Article 6(1)(a)). You can withdraw it at any time in the app under Insights → Privacy. This does not affect the lawfulness of scans you have already made.
- **Counting scans:** We have a legitimate interest in protecting the service from misuse (GDPR Article 6(1)(f)).

## Deletion

- You can delete individual wines in the app.
- If you delete the app, its data on the phone is deleted. Any backup must be deleted separately.

## Your rights

You have the right to access, correct or delete data about you, to have the processing restricted, to object and, in some cases, to receive your data. Write to [email]. As the app has no user accounts, we normally cannot tell which scans are yours.

You can complain to the Danish Data Protection Agency, [Datatilsynet](https://www.datatilsynet.dk/english).

## Changes

If the app starts processing data in a new way, we will update this page and the date at the top.

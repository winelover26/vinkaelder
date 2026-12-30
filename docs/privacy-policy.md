# Privacy Policy for Min Vin

> **DRAFT.** English version of [privatlivspolitik.md](privatlivspolitik.md). Fill in the [bracketed fields] and have the text reviewed before publishing. Then delete this box.

Last updated: [date]

Min Vin is an app for keeping track of your wine. You can use it without an account. The app contains no ads, tracking or analytics tools.

## Who is responsible?

[Name or company name and company registration number, if any]
[Address]
[Email]

## What stays on your phone

The wines you save are stored in a database on your phone: name, producer, vintage, type, grape, region, number of bottles, prices, dates, stars and notes. As long as you are not logged in, we do not receive this information, except for facts about the wines you scan (see [The shared wine database](#the-shared-wine-database)).

It may be included in your own backup of the phone, for example in iCloud. You control that in your phone's settings.

## When you create an account

Logging in is optional. You can use Apple, Google or a code sent to your email. When you are logged in, we store the following on our server in Frankfurt:

- **Your account:** your email address (with Apple you can choose to hide it), a user ID, the login method you use, and the times your account was created and used to log in. If you use Google, we also receive the name and profile picture address that Google sends.
- **Your wines:** the same information that is on your phone, including prices, stars and notes. It is stored so you can get it back on a new phone.

Other users cannot see your wines. The information is not encrypted in a way that prevents us, as operators, from having technical access, but we only use it to run the service.

If you log out, your wines remain both on your phone and in your account.

## When you scan a label

Scanning is optional, and the app asks for your consent before it sends the first photo. The consent also covers the shared wine database below. You can always fill in the fields yourself. When you take a photo to scan a label:

1. The app makes a smaller copy of the photo and sends it over an encrypted connection to our server, together with the app's language (for example "en").
2. The server passes the photo on to the AI service Claude by Anthropic, which reads the label.
3. The answer (name, producer, vintage, type, grape and region) is sent back to the app.

Our server does not store the photo. The answer is only stored if you save the wine, as described below. Your saved wines, prices and notes are not sent to the AI service.

Only take photos of the label, and avoid including people or private information.

The app may keep temporary copies of the photo on your phone. They are removed at the latest when you delete the app.

### The shared wine database

When you save a wine you have scanned, the app sends the wine's name, producer, vintage, type, grape and region, together with the app's language, to our server, as the fields look when you save. The information is added to a shared wine database, so the app can later recognise the wine without using AI.

We store the date and how many times the wine has been confirmed, but not who scanned it. Price, quantity, stars and notes are not included. Please do not write private information in the six fields. Because the information is not linked to you, we cannot find and delete it for an individual user.

### IP address

The server receives your IP address, as with all internet traffic. To prevent misuse, we count the number of scans and wines sent to the wine database. The counter does not store the IP address itself but a code calculated from it (a hash), together with the time and the count. Codes more than two days old are deleted the next time anyone scans or saves a scanned wine.

Our server provider may also keep technical logs, which may contain IP address and time. [Check in Supabase what is logged and for how long.]

## The camera

The app only uses the camera when you choose to scan. You can turn off access in your phone's settings. The rest of the app still works.

## Who processes the data for us?

| Provider | Task | Location |
|---|---|---|
| Supabase | Login, saved wines, shared wine database, server and counter | Frankfurt, Germany |
| [Email service] | Sends login codes to your email | [Location] |
| Anthropic | AI reading of the photo | May take place outside the EU, including in the USA |

Anthropic states that data from its API is, as a rule, deleted within 30 days and is not used to train models unless the customer has given permission. Data may be kept longer if required by law or if the content is flagged as possible misuse. Read more at [Anthropic](https://privacy.claude.com/en/articles/7996866-how-long-do-you-store-my-organization-s-data).

Transfers to countries outside the EU are based on [e.g. the European Commission's Standard Contractual Clauses. Confirm in the data processing agreements with Supabase and Anthropic].

If you choose to log in with Apple or Google, they process your login under their own privacy policies.

We do not sell your data, and we do not share it with anyone other than the providers above unless required by law.

## Legal basis

- **Account and saved wines:** We process the information to provide the service you have asked for (GDPR Article 6(1)(b)).
- **Scanning and wine database:** We process the photo and send facts about the wine to the wine database on the basis of your consent (GDPR Article 6(1)(a)). You can withdraw it at any time in the app under Insights → Privacy. This does not affect the lawfulness of scans you have already made.
- **Counting scans:** We have a legitimate interest in protecting the service from misuse (GDPR Article 6(1)(f)).

## Deletion

- You can delete individual wines in the app. If you are logged in, their content is also deleted from the server at the next sync. A random ID and the time remain, so your other phones are told as well.
- You can delete your account in the app under Insights → Account → Delete account. The account and all wines saved to it are then deleted from the server. The wines on your phone remain. [Check in Supabase whether backups exist and how long they are kept.]
- If you delete the app, its data on the phone is deleted, but your account is not. Any backup must be deleted separately.

## Your rights

You have the right to access, correct or delete data about you, to have the processing restricted, to object and, in some cases, to receive your data. Write to [email]. Scans are not linked to your account, so we normally cannot tell which ones are yours.

You can complain to the Danish Data Protection Agency, [Datatilsynet](https://www.datatilsynet.dk/english).

## Changes

If the app starts processing data in a new way, we will update this page and the date at the top.

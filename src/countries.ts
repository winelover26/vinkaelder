/**
 * Lande, der laver vin. Vinen gemmer kun koden (ISO 3166, fx "IT"), så landet er det samme
 * på alle sprog og kan bruges til søgning, filtre og statistik.
 * Nyt sprog i appen: tilføj en kolonne med navne her.
 */
const NAMES = {
  AL: ['Albanien', 'Albania'],
  AM: ['Armenien', 'Armenia'],
  AR: ['Argentina', 'Argentina'],
  AT: ['Østrig', 'Austria'],
  AU: ['Australien', 'Australia'],
  AZ: ['Aserbajdsjan', 'Azerbaijan'],
  BA: ['Bosnien-Hercegovina', 'Bosnia and Herzegovina'],
  BE: ['Belgien', 'Belgium'],
  BG: ['Bulgarien', 'Bulgaria'],
  BO: ['Bolivia', 'Bolivia'],
  BR: ['Brasilien', 'Brazil'],
  CA: ['Canada', 'Canada'],
  CH: ['Schweiz', 'Switzerland'],
  CL: ['Chile', 'Chile'],
  CN: ['Kina', 'China'],
  CY: ['Cypern', 'Cyprus'],
  CZ: ['Tjekkiet', 'Czechia'],
  DE: ['Tyskland', 'Germany'],
  DK: ['Danmark', 'Denmark'],
  DZ: ['Algeriet', 'Algeria'],
  EE: ['Estland', 'Estonia'],
  EG: ['Egypten', 'Egypt'],
  ES: ['Spanien', 'Spain'],
  FI: ['Finland', 'Finland'],
  FR: ['Frankrig', 'France'],
  GB: ['Storbritannien', 'United Kingdom'],
  GE: ['Georgien', 'Georgia'],
  GR: ['Grækenland', 'Greece'],
  HR: ['Kroatien', 'Croatia'],
  HU: ['Ungarn', 'Hungary'],
  IE: ['Irland', 'Ireland'],
  IL: ['Israel', 'Israel'],
  IN: ['Indien', 'India'],
  IT: ['Italien', 'Italy'],
  JO: ['Jordan', 'Jordan'],
  JP: ['Japan', 'Japan'],
  KZ: ['Kasakhstan', 'Kazakhstan'],
  LB: ['Libanon', 'Lebanon'],
  LI: ['Liechtenstein', 'Liechtenstein'],
  LT: ['Litauen', 'Lithuania'],
  LU: ['Luxembourg', 'Luxembourg'],
  LV: ['Letland', 'Latvia'],
  MA: ['Marokko', 'Morocco'],
  MD: ['Moldova', 'Moldova'],
  ME: ['Montenegro', 'Montenegro'],
  MK: ['Nordmakedonien', 'North Macedonia'],
  MT: ['Malta', 'Malta'],
  MX: ['Mexico', 'Mexico'],
  NL: ['Holland', 'Netherlands'],
  NO: ['Norge', 'Norway'],
  NZ: ['New Zealand', 'New Zealand'],
  PE: ['Peru', 'Peru'],
  PL: ['Polen', 'Poland'],
  PS: ['Palæstina', 'Palestine'],
  PT: ['Portugal', 'Portugal'],
  RO: ['Rumænien', 'Romania'],
  RS: ['Serbien', 'Serbia'],
  RU: ['Rusland', 'Russia'],
  SE: ['Sverige', 'Sweden'],
  SI: ['Slovenien', 'Slovenia'],
  SK: ['Slovakiet', 'Slovakia'],
  SY: ['Syrien', 'Syria'],
  TH: ['Thailand', 'Thailand'],
  TN: ['Tunesien', 'Tunisia'],
  TR: ['Tyrkiet', 'Turkey'],
  UA: ['Ukraine', 'Ukraine'],
  US: ['USA', 'USA'],
  UY: ['Uruguay', 'Uruguay'],
  XK: ['Kosovo', 'Kosovo'],
  ZA: ['Sydafrika', 'South Africa'],
} as const satisfies Record<string, readonly [da: string, en: string]>;

/** Andre måder at skrive landene på, også på vinens eget sprog. */
const ALIASES: Record<string, CountryCode> = {
  italia: 'IT', españa: 'ES', espana: 'ES', deutschland: 'DE', österreich: 'AT', hellas: 'GR', magyarország: 'HU',
  suisse: 'CH', svizzera: 'CH', hrvatska: 'HR', slovenija: 'SI', sakartvelo: 'GE', chile: 'CL',
  'united states': 'US', 'united states of america': 'US', 'u.s.a.': 'US', amerika: 'US',
  england: 'GB', uk: 'GB', 'great britain': 'GB', nederlandene: 'NL', 'the netherlands': 'NL', 'czech republic': 'CZ',
  türkiye: 'TR', 'bosnien-herzegovina': 'BA',
};

/** Kendte vinområder, der kun kan ligge i ét land. Områder, som flere lande har, må ikke stå her. */
const REGIONS: Partial<Record<CountryCode, string>> = {
  IT: 'piemonte, piedmont, toscana, tuscany, veneto, sicilia, sicilien, sicily, puglia, apulien, abruzzo, umbria, umbrien, friuli, lombardia, lombardiet, sardegna, sardinien, campania, marche, alto adige, südtirol, barolo, barbaresco, chianti, chianti classico, valpolicella, brunello di montalcino, bolgheri, franciacorta, soave, etna, langhe',
  FR: 'bordeaux, bourgogne, burgundy, champagne, alsace, loire, rhône, rhone, côtes du rhône, provence, languedoc, roussillon, languedoc-roussillon, beaujolais, jura, savoie, chablis, sancerre, pouilly-fumé, châteauneuf-du-pape, sauternes, saint-émilion, saint-emilion, pomerol, médoc, pauillac, margaux, corsica, korsika',
  ES: 'rioja, ribera del duero, priorat, rías baixas, rias baixas, rueda, penedès, penedes, jerez, navarra, toro, jumilla, catalonien, catalunya, castilla y león, castilla-la mancha, bierzo, montsant',
  PT: 'douro, alentejo, dão, vinho verde, bairrada, madeira',
  DE: 'mosel, rheingau, pfalz, rheinhessen, nahe, baden, franken, württemberg, ahr',
  AT: 'wachau, kamptal, kremstal, burgenland, steiermark, niederösterreich, weinviertel',
  US: 'napa valley, napa, sonoma, californien, california, oregon, willamette valley, washington state, paso robles',
  AU: 'barossa, barossa valley, mclaren vale, hunter valley, yarra valley, margaret river, coonawarra, clare valley, eden valley',
  NZ: 'marlborough, central otago, hawke\'s bay, martinborough',
  ZA: 'stellenbosch, swartland, paarl, franschhoek, western cape, walker bay',
  AR: 'mendoza, salta, uco valley, valle de uco',
  CL: 'maipo, maipo valley, colchagua, colchagua valley, casablanca valley, maule, aconcagua',
  HU: 'tokaj, eger, villány',
  GR: 'santorini, nemea, naoussa',
};

export type CountryCode = keyof typeof NAMES;

export const COUNTRY_CODES = Object.keys(NAMES) as CountryCode[];

/** Koden, hvis vi kender landet, ellers tom. */
export function cleanCountry(code: unknown): CountryCode | '' {
  const upper = typeof code === 'string' ? code.trim().toUpperCase() : '';
  return Object.hasOwn(NAMES, upper) ? (upper as CountryCode) : '';
}

export function countryNameIn(language: string, code: CountryCode | ''): string {
  return code ? NAMES[code][language === 'da' ? 0 : 1] : '';
}

/** Landets flag som emoji. Et flag er landekoden skrevet med særlige bogstaver, så det fylder ingenting i appen. */
export const countryFlag = (code: CountryCode | '') =>
  String.fromCodePoint(...[...code].map((letter) => 0x1f1e6 + letter.charCodeAt(0) - 65));

/** Landets navn på alle appens sprog, så man kan søge på både "Italien" og "Italy". */
export const countrySearchText = (code: CountryCode | '') => (code ? NAMES[code].join(' ') : '');

const BY_NAME = new Map<string, CountryCode>([
  ...Object.entries(ALIASES),
  ...COUNTRY_CODES.flatMap((code) => NAMES[code].map((name) => [name.toLowerCase(), code] as const)),
]);

const BY_REGION = new Map(
  Object.entries(REGIONS).flatMap(([code, list]) => list.split(', ').map((name) => [name, code as CountryCode] as const)),
);

const findCountry = (name: string) => BY_NAME.get(name.trim().toLowerCase());

/**
 * Deler "Piemonte, Italien" eller "Italien, Piemonte" i område og land.
 * Står landet der ikke, findes det ud fra kendte vinområder: "Barolo" giver Italien, og teksten bliver stående.
 * Er vi i tvivl, bliver teksten, som den er, uden land.
 */
export function splitRegion(text: string): { country: CountryCode | ''; region: string } {
  const whole = text.trim();
  const unchanged = { country: '' as const, region: whole };

  const parts = whole.split(/\s*[,;/·|]\s*|\s+[-–]\s+/).filter(Boolean);
  const found = new Set(parts.map(findCountry).filter((c) => c != null));
  if (found.size > 1) return unchanged;
  if (found.size === 1) {
    return { country: [...found][0], region: parts.filter((p) => !findCountry(p)).join(', ') };
  }

  // Uden komma: "Piemonte Italien" eller "New Zealand Marlborough"
  const words = whole.split(/\s+/);
  for (let n = Math.min(4, words.length - 1); n > 0; n--) {
    const last = findCountry(words.slice(-n).join(' '));
    const first = findCountry(words.slice(0, n).join(' '));
    if (last && first && last !== first) return unchanged;
    if (last) return { country: last, region: words.slice(0, -n).join(' ').replace(/[,;]$/, '') };
    if (first) return { country: first, region: words.slice(n).join(' ') };
  }

  const byRegion = new Set(parts.map((p) => BY_REGION.get(p.toLowerCase())).filter((c) => c != null));
  return byRegion.size === 1 ? { country: [...byRegion][0], region: whole } : unchanged;
}

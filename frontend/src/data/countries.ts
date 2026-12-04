// ISO 3166-1 country codes. Names come from the browser (Intl.DisplayNames), so they follow the user's language.
const AFRICA = 'DZ AO BJ BW BF BI CV CM CF TD KM CG CD CI DJ EG GQ ER SZ ET GA GM GH GN GW KE LS LR LY MG MW ML MR MU MA MZ NA NE NG RW ST SN SC SL SO ZA SS SD TZ TG TN UG ZM ZW'.split(' ')
const OTHERS = 'AF AL AD AG AR AM AU AT AZ BS BH BD BB BY BE BZ BT BO BA BR BN BG KH CA CL CN CO CR HR CU CY CZ DK DM DO EC SV EE FJ FI FR GE DE GR GD GT GY HT HN HU IS IN ID IR IQ IE IL IT JM JP JO KZ KI KW KG LA LV LB LI LT LU MY MV MT MH MX FM MD MC MN ME MM NR NP NL NZ NI KP MK NO OM PK PW PS PA PG PY PE PH PL PT QA RO RU KN LC VC WS SM SA RS SG SK SI SB KR ES LK SR SE CH SY TW TJ TH TL TO TT TR TM TV UA AE GB US UY UZ VU VA VE VN YE'.split(' ')

export interface Country { code: string; name: string }

function named(codes: string[]): Country[] {
  let names: Intl.DisplayNames | null = null
  try {
    names = new Intl.DisplayNames(['en'], { type: 'region' })
  } catch {
    /* old browser: fall back to the code */
  }
  return codes.map((code) => ({ code, name: names?.of(code) ?? code })).sort((a, b) => a.name.localeCompare(b.name))
}

/** African countries first (Biko Radio's audience), then the rest of the world. */
export const COUNTRY_GROUPS: { label: string; countries: Country[] }[] = [
  { label: 'Africa', countries: named(AFRICA) },
  { label: 'Rest of the world', countries: named(OTHERS) },
]

export const countryName = (code: string) => COUNTRY_GROUPS.flatMap((g) => g.countries).find((c) => c.code === code)?.name ?? ''

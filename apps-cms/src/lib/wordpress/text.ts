/** Text tidy-up for imported WordPress copy. Wording is kept; only casing, spacing and decorative glyphs change. */
const KEEP = new Set('CCTV GPS ECU ECUs UPS IP NVR NVRs DVR DVRs KES USD GIS ONVIF PSIA AIM IG RIM HR ICT ISO BIM EV HEV LAN WAN PTZ KCSE EEPROM OBD OBD-II ADAS AI CRM PVC LED AC DC HV RFID GSM SMS SIM VMS PIR ATS AVR AMF HSE NCA EPRA FAQ PDF DIY KNLS ERP EDMS ERMS ECM SOP KPI PPE CAD PCB SMD MCB ELV BCM TPMS DTC DTCs II III IV VHS RAID HDD SSD DNS DHCP NAT VLAN CBD VIP TV USB FRP IMEI CPU RAM ROM HVAC BMS NFPA KEBS NITA TVET KRA VAT'.split(' '))
const FIXED: Record<string, string> = { poe: 'PoE', kenvision: 'Kenvision', techniks: 'Techniks', archicad: 'ArchiCAD', kenya: 'Kenya', kenyan: 'Kenyan', nairobi: 'Nairobi', kahawa: 'Kahawa', sukari: 'Sukari', thika: 'Thika', comap: 'ComAp', inteligen: 'InteliGen', tom: 'Tom', jerry: 'Jerry', 'x-mas': 'X-mas', xmas: 'Xmas', kshs: 'KSh', ksh: 'KSh', january: 'January', february: 'February', april: 'April', june: 'June', july: 'July', august: 'August', september: 'September', october: 'October', november: 'November', december: 'December', monday: 'Monday', friday: 'Friday', i: 'I', africa: 'Africa', microsoft: 'Microsoft', english: 'English', whatsapp: 'WhatsApp', facebook: 'Facebook', youtube: 'YouTube' }
const MATH = /[\u{1D400}-\u{1D7FF}]/u

/** Bold/italic "font generator" letters are unreadable to screen readers and search engines. */
export const hasStyledGlyphs = (value: string) => MATH.test(value)
export const plainGlyphs = (value: string) => value.replace(/[\u{1D400}-\u{1D7FF}]+/gu, (x) => x.normalize('NFKC'))
export const squash = (value: string) => plainGlyphs(value).replace(/[\u200b-\u200d\u2060\ufeff\ufe0f\ufffc]/g, '').replace(/[\s\u00a0]+/g, ' ').trim()

export const isShouting = (value: string) => {
  const letters = value.replace(/[^\p{L}]/gu, '')
  if (letters.length < 5) return false
  // Strings made only of acronyms (CCTV, ECU) are not shouting.
  if (value.split(/[^\p{L}-]+/u).filter(Boolean).every((w) => KEEP.has(w))) return false
  return letters.replace(/[^\p{Lu}]/gu, '').length > letters.length * 0.72
}
export function calmCase(value: string): string {
  if (!isShouting(value)) return value
  let start = true
  return value.replace(/\p{L}[\p{L}\p{N}'’-]*|[.!?:]+\s|[^\p{L}]/gu, (token) => {
    if (!/^\p{L}/u.test(token)) {
      if (/^[.!?:]+\s/.test(token)) start = true
      return token
    }
    const bare = token.replace(/['’]s$/i, '')
    const lower = token.toLowerCase()
    let out = lower
    if (KEEP.has(bare)) out = bare + token.slice(bare.length).toLowerCase()
    else if (FIXED[bare.toLowerCase()]) out = FIXED[bare.toLowerCase()] + token.slice(bare.length).toLowerCase()
    else if (/^\p{Lu}\p{Ll}/u.test(token)) out = token
    else if (token.includes('-')) out = token.split('-').map((part) => KEEP.has(part) ? part : FIXED[part.toLowerCase()] || part.toLowerCase()).join('-')
    if (start) out = out.charAt(0).toUpperCase() + out.slice(1)
    start = false
    return out
  })
}
const entities = (value: string) => value.replace(/&amp;/g, '&').replace(/&#0?39;|&rsquo;|&#8217;/g, '’').replace(/&quot;/g, '"').replace(/&#8211;|&ndash;/g, '–').replace(/&nbsp;/g, ' ')
/** "Training-  2026" becomes "Training – 2026", shouting becomes sentence case, stray punctuation is removed. */
export function tidyTitle(value: string): string {
  const months = 'Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec|JAN|YR|Part|2\\d{3}'
  const out = squash(entities(entities(value)))
    .replace(/:\s*[-–]\s*/g, ': ')
    .replace(/\s+[-–_]+\s*(?=\S)|(?<=\S)[-–_]+\s+(?=\S)/g, ' – ')
    .replace(new RegExp(`(\\p{L})[-–](?=(?:${months}))`, 'gu'), '$1 – ')
    .replace(/\s+([,.!?:;])/g, '$1')
    .replace(/,(?=\p{L}|\d{4})/gu, ', ')
    .replace(/!{2,}/g, '!')
    .replace(/\.{4,}/g, '… ')
    .replace(/TrainingTraining/g, 'Training')
    .replace(/^YR\s?(20\d\d(?:[-/]\d)?):\s*(.+)$/i, '$2 – $1')
    .replace(/Skills Training Skills\b/g, 'Skills Training')
    // Typing slips such as "SKills" and "DIagnostics".
    .replace(/\b(\p{Lu})(\p{Lu})(?=\p{Ll}{4,}\b)/gu, (_, a, b) => a + b.toLowerCase())
    .replace(/\)(?=\p{L}{2})/gu, ') ')
    .replace(/\s–\s(20\d\d)\s+\p{Lu}$/u, ' – $1')
    .replace(/(\d)\s+(?:-\s*)(\d)/g, '$1–$2')
    .replace(/\s+\/(?=\p{L})/gu, '/')
    .replace(/@(?=\p{L})/gu, '@ ')
    .replace(/:(?=\p{Lu}\p{Ll})/gu, ': ')
    .replace(/\s{2,}/g, ' ')
    .replace(/[\s\-–|,@]+$/, '')
    .replace(/\s\([^)]*$/, '')
    .trim()
  const calm = calmCase(out)
  if (calm !== out) return calm
  // Only part of the title is in capitals ("CCTV SURVEILLANCE 101: Video motion detection").
  return out.replace(/\p{Lu}{2,}(?:\s+(?:&\s+)?\p{Lu}{2,}){1,}/gu, (run) => titleCase(calmCase(run)))
}
const SMALL = new Set('a an and as at by for from in into of on or over the to with'.split(' '))
export const titleCase = (value: string) => value.split(' ').map((word, i) => (i && SMALL.has(word) ? word : word.replace(/^([("'“]?)(\p{Ll})/u, (_, a, b) => a + b.toUpperCase()).replace(/-(\p{Ll})(?=\p{L}{2})/gu, (_, a) => '-' + a.toUpperCase()))).join(' ')
export const clip = (value: string, max: number) => {
  if (value.length <= max) return value
  const sentence = value.slice(0, max).match(/^[\s\S]*[.!?](?=\s|$)/)?.[0]
  if (sentence && sentence.length > max * 0.4) return sentence.trim()
  return value.slice(0, max).replace(/[\s,;:–-]+\S*$/, '') + '…'
}

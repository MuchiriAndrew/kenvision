/**
 * Gets the CMS ready for launch:
 *   tsx src/prepare-launch.ts [--apply]
 * - creates a bookable intake for every upcoming event with a single KES price, and links the two
 * - fills empty course, intake and page fields, and replaces the original placeholder text and pictures
 * Safe to run again. Anything an editor has written is left alone.
 */
import 'dotenv/config'
import { getPayload } from 'payload'
import config from './payload.config'

const apply = process.argv.includes('--apply')
const payload = await getPayload({ config })
const context = { skipRevalidation: true }
const cms = payload as any
const all = (collection: string, where?: any, select?: any): Promise<any[]> => cms.find({ collection, where, select, pagination: false, depth: 0, overrideAccess: true }).then((x: any) => x.docs as any[])
const log = { descriptions: [] as string[], courses: [] as string[], intakesCreated: [] as string[], intakesFilled: 0, linked: 0, skipped: [] as string[], pages: [] as string[] }

type Subject = { key: string; match: RegExp; category: string; image: string; alt: string; summary: string; outcomes: string[]; audience?: string; requirements?: string; code?: string; seats?: number }
const SECURITY = 'Security Systems', AUTO = 'Automotive', POWER = 'Electrical & Power', ICT = 'ICT & Technical', PRO = 'Professional & Management'
/** Condensed from the course outlines published on the original website. The first match wins. */
const subjects: Subject[] = [
  { key: 'integrated', match: /integrated facilit/i, category: SECURITY, code: 'IFS', image: '/wp-content/uploads/2020/01/marketable-technical-skills.jpg', alt: 'Technician connecting cables in a network cabinet',
    summary: 'Learn to install the systems that protect a building as one job: IP cameras, access control, intruder alarms and electric fencing.',
    outcomes: ['Install and manage IP-based CCTV', 'Install biometric and card access control', 'Install a GSM-controlled intruder alarm', 'Build and maintain an electric fence'], audience: 'Aspiring security technicians, IT staff moving into physical security, property managers and security system administrators.' },
  { key: 'total', match: /total property/i, category: SECURITY, image: '/wp-content/uploads/2020/08/INTEGRATED-SECURITY-SYSTEM.jpg', alt: 'Plan of a building with cameras, alarms and access control',
    summary: 'A multi-skills programme covering five property protection systems: CCTV, access control, intruder alarms, electric fencing and fire detection.',
    outcomes: ['Install CCTV over IP and set up its network', 'Install card and biometric access control', 'Install a GSM-controlled intruder alarm', 'Build an electric fence', 'Install and test fire detection'] },
  { key: 'control', match: /control room|system operator/i, category: SECURITY, code: 'C-RM', image: '/wp-content/uploads/2025/03/jimeng-2025-06-13-110-A-Kenyan-control-room-supervisor-and-two-men-and-two-women-all-Kenyan-CCTV-Co-e1749840418262.jpeg', alt: 'Operators watching screens in a CCTV control room',
    summary: 'Learn to run a CCTV control room: operating the equipment, watching effectively, and handling and recording incidents properly.',
    outcomes: ['Carry out the roles and duties of a control room operator', 'Operate CCTV and other control room equipment', 'Use surveillance techniques', 'Recognise different types of incident and respond to them', 'Work within codes of practice and the relevant law'] },
  { key: 'design', match: /cctv architecture|comprehensive cctv/i, category: SECURITY, code: 'CCTVD', image: '/wp-content/uploads/2023/06/278635435_5038262996260708_2033315584768609358_n.jpg', alt: 'Trainees working on CCTV design on their laptops',
    summary: 'Design a CCTV system from the site survey onwards, then install, configure and maintain it.',
    outcomes: ['Explain how analogue, IP and wireless CCTV systems work', 'Design camera placement, coverage and storage for a site', 'Choose the right lens and camera for each position', 'Install and configure cameras and recorders', 'Connect the system to an IP network', 'Find and fix common faults'] },
  { key: 'ip', match: /cctv/i, category: SECURITY, code: 'CCTVI', image: '/wp-content/uploads/2021/10/8b5fd33bdb683967c76db9fd53ce1351_3.jpeg', alt: 'Trainer showing two trainees how to mount a CCTV camera',
    summary: 'Install IP cameras and recorders, and build the basic network that carries their pictures.',
    outcomes: ['Choose network cameras and other equipment', 'Understand LANs, Ethernet and power over Ethernet', 'Design a small network for IP video', 'Work out bandwidth and storage', 'Set up video management and recording'] },
  { key: 'biometric', match: /biometric|access control/i, category: SECURITY, code: 'BAC', image: '/wp-content/uploads/2021/04/IMG_20201223_132625_4.jpg', alt: 'Trainee wiring a door access reader',
    summary: 'Install, wire and program card, keypad and fingerprint access control, from a single door to a networked system.',
    outcomes: ['Carry out a site survey to the client’s requirements', 'Choose locks, power supplies and door hardware', 'Install standalone and networked access control', 'Program access control software, cards and keypads', 'Test the system and trace faults'], audience: 'IT technicians, security installers, electricians, facility managers and anyone looking to move into physical security.', requirements: 'No previous experience is needed. Some background in electrical or electronics work helps.' },
  { key: 'fire', match: /fire detection/i, category: SECURITY, image: '/wp-content/uploads/2020/03/IMG_20200303_151717_1.jpg', alt: 'Trainees working on a fire alarm panel',
    summary: 'Install, test and maintain conventional and addressable fire alarm systems.',
    outcomes: ['Identify the parts of a fire alarm system and what each does', 'Install, test and maintain conventional and addressable systems', 'Choose between automatic detectors and manual call points', 'Tell fire alarm categories and grades apart', 'Work with the other trades on a fire alarm installation'], audience: 'Electricians and technicians, fire safety professionals, building maintenance staff, security installers and construction supervisors.' },
  { key: 'intruder', match: /intruder|burglar/i, category: SECURITY, code: 'IAL', image: '/wp-content/uploads/2020/04/alarm-system-2-scaled.jpg', alt: 'Wiring inside an intruder alarm control panel',
    summary: 'Plan, wire, program and service intruder alarms, with practical work on detectors, sounders and control panels.',
    outcomes: ['Wire series, end-of-line and fully supervised alarm loops', 'Install motion sensors, door contacts and panic buttons', 'Use a meter and read resistor colour codes', 'Program an alarm panel', 'Follow good practice when installing and servicing alarms'] },
  { key: 'fence', match: /electric fenc/i, category: SECURITY, code: 'PEF', image: '/wp-content/uploads/2017/08/SAM_7854.jpg', alt: 'Trainee fixing insulators to an electric fence post',
    summary: 'Plan, build and maintain an electric security fence, from the energiser and earthing to testing and fault-finding.',
    outcomes: ['Explain how an electric fence works and identify its parts', 'Plan and design a fence for a site', 'Install the fence, energiser and earthing safely', 'Maintain a fence and trace common faults', 'Prepare a quotation and work plan'], audience: 'Installers and technicians, building contractors, project and security managers, engineers, sales staff and anyone planning to start an electric fence business.' },
  { key: 'caralarm', match: /car alarm|car tracker|gps tracker/i, category: AUTO, code: 'CAGT', image: '/wp-content/uploads/2025/04/jimeng-2025-05-02-727-kenyan-technicians-Car-alarm-installers-working-through-the-alarm-wiring-syste-e1747652563868.jpeg', alt: 'Two technicians wiring an alarm inside a car door',
    summary: 'Install, configure and troubleshoot car alarms, engine immobilisers and GPS trackers.',
    outcomes: ['Understand how vehicle security systems work', 'Install and configure alarms, immobilisers and trackers', 'Link GPS tracking with alarms and remote immobilisation', 'Diagnose and fix common faults', 'Follow industry good practice'], audience: 'Automotive technicians, security installers, fleet managers and anyone planning a vehicle security business.' },
  { key: 'carkey', match: /car key|key programming/i, category: AUTO, code: 'CKP', image: '/wp-content/uploads/2025/05/jimeng-2025-05-23-50-3-Kenyan-KENVISION-TECHNIKS-TRAINERS-Car-Key-technIciams-wearing-branded-overal-e1748408228126.jpeg', alt: 'Technicians programming a car key inside a vehicle',
    summary: 'Cut, clone and program car keys and fobs, and learn how vehicle locks and immobilisers work.',
    outcomes: ['Identify types of car key and how each system works', 'Use key cutting machines, key programmers and cloning tools', 'Duplicate mechanical keys, transponder keys and remote fobs', 'Program keys on board and through diagnostics', 'Open a vehicle when no key is available'], audience: 'Locksmiths, automotive technicians and anyone who wants to offer key services.' },
  { key: 'ecu', match: /\becu\b|remapping/i, category: AUTO, image: '/wp-content/uploads/2025/06/jimeng-2025-06-18-167-ECU-Tuning-Performance-Economy-Practical-Activities_-Dyno-simulation-if--e1750264551272.jpeg', alt: 'Technician using tuning equipment beside a car',
    summary: 'Read, program and remap engine control units through hands-on sessions on the bench and on vehicles.',
    outcomes: ['Explain what an ECU does and how its memory is organised', 'Connect to vehicles and read live data', 'Read an ECU on board and on the bench', 'Edit and manage ECU files, including checksums', 'Log data and judge engine performance'], audience: 'Automotive technicians, ECU tuners and programmers, engineers and technical college students.', requirements: 'A basic understanding of engines, sensors and actuators, and everyday computer skills. Bring a laptop you have administrator rights on.' },
  { key: 'autobasic', match: /basic auto electrics/i, category: AUTO, image: '/wp-content/uploads/2025/03/A-Nigerian-technician-testing-a-car-engine-controller-4-e1747206979983.jpeg', alt: 'Technician testing an engine controller',
    summary: 'Build a working knowledge of vehicle electrics, sensors and computer systems, then use it to diagnose faults.',
    outcomes: ['Measure volts, amps and ohms, and apply Ohm’s law', 'Work with series and parallel circuits and earths', 'Explain what sensors and actuators do', 'Understand fault codes, live data and CAN bus', 'Trace open and short circuits'], audience: 'Technicians, mechanics, auto electricians, engineering students and car enthusiasts.' },
  { key: 'engine', match: /engine (?:component )?diagnos|engine diagnostic|car diagnostics/i, category: AUTO, image: '/wp-content/uploads/2025/05/jimeng-2025-05-02-749-kenyan-technicians-diagnosing-a-car-engine-system-via-ECU-using-portable-diagn-e1747987999830.jpeg', alt: 'Two technicians using a diagnostic tool on a car engine',
    summary: 'Find engine faults methodically using scan tools, multimeters and oscilloscopes.',
    outcomes: ['Explain how an engine and its key components work', 'Use OBD-II scanners, multimeters and oscilloscopes', 'Read trouble codes and live data', 'Diagnose fuel, ignition, compression and emission problems', 'Follow a logical fault-finding process'], audience: 'Automotive technicians, mechanics who want stronger diagnostic skills, vocational students and car enthusiasts.' },
  { key: 'audio', match: /car audio/i, category: AUTO, image: '/wp-content/uploads/2023/02/car-audio-SYSTEM-REPAIR.webp', alt: 'Touchscreen audio unit in a car dashboard', summary: 'Install and service car audio systems.', outcomes: [] },
  { key: 'autoelec', match: /electrical systems/i, category: AUTO, image: '/wp-content/uploads/2026/07/Trainees-in-an-auto-electrics-class.png', alt: 'Trainees working on the electrics of a car',
    summary: 'Understand, test, repair and maintain modern vehicle electrical systems, with most of the time spent in the workshop.',
    outcomes: ['Apply basic electrical theory to a vehicle', 'Measure voltage, current and resistance', 'Read wiring diagrams, symbols and colour codes', 'Find voltage drops, short circuits and battery drains', 'Repair and maintain vehicle wiring safely'], audience: 'Automotive technicians, mechanics, apprentices, electrical technicians and auto engineering students.' },
  { key: 'sync', match: /synchroni/i, category: POWER, image: '/wp-content/uploads/2026/09/Trainees-in-session2.jpg', alt: 'Trainees at a generator control panel',
    summary: 'Synchronise generators with the ComAp InteliGen 4 200 controller and run them alongside a UPS.',
    outcomes: ['Set up and configure the ComAp InteliGen 4 200', 'Synchronise generators and share load', 'Integrate generators with a UPS', 'Diagnose faults and maintain the installation'], audience: 'Power system engineers, maintenance technicians, facility managers and technical sales staff.' },
  { key: 'generator', match: /generator/i, category: POWER, image: '/wp-content/uploads/2023/05/IMG_20231024_114937_236-scaled.jpg', alt: 'Trainee servicing a diesel generator',
    summary: 'Install, operate, service and repair diesel standby generators.',
    outcomes: ['Explain how a diesel engine and its systems work', 'Identify generator components, excitation and voltage regulation', 'Operate a generator safely', 'Carry out maintenance and repairs'], audience: 'Technicians, engineers, electrical freelancers, entrepreneurs and students who work with generators.' },
  { key: 'electricity', match: /basic electricity/i, category: POWER, image: '/wp-content/uploads/2026/01/Basic-electricity-01.jpg', alt: 'Trainees going through a wiring plan with their trainer',
    summary: 'The electrical knowledge that people in other trades need to work safely and solve simple problems.',
    outcomes: ['Explain voltage, current, resistance and power', 'Follow safe working practices', 'Use a digital multimeter accurately', 'Read basic schematics and wiring diagrams', 'Build and troubleshoot simple circuits'], audience: 'Maintenance technicians, facility managers, machine operators, plumbers, air-conditioning technicians and engineers from other fields.' },
  { key: 'fibre', match: /fib(?:re|er) optic/i, category: ICT, code: 'FO', seats: 10, image: '/wp-content/uploads/2025/05/jimeng-2025-05-13-913-fibre-optic_-Hands-on-training-in-kenya-e1747927397863.jpeg', alt: 'Trainees joining fibre optic cable outdoors',
    summary: 'Install, join, test and repair fibre optic cable.',
    outcomes: ['Understand how fibre optic links work', 'Prepare, join and terminate cable', 'Test a link and find faults', 'Maintain and repair a fibre network'], audience: 'Telecom technicians, network installers, IT staff, electrical engineers, maintenance teams and students.', requirements: 'No fibre experience is needed. A basic understanding of networking helps.' },
  { key: 'phone', match: /mobile phone/i, category: ICT, code: 'MPR', image: '/wp-content/uploads/2025/02/Mobile-phone-repair-class-in-Kenya-with12.png', alt: 'Trainees repairing mobile phones at a workbench',
    summary: 'Diagnose and repair mobile phone hardware and software faults, from assembly to circuit board work.',
    outcomes: ['Identify the parts of a phone and take it apart safely', 'Use the correct repair tools', 'Test, solder and replace components on the circuit board', 'Fix software faults', 'Diagnose a faulty phone step by step'], audience: 'Aspiring phone technicians, IT students and anyone planning to open a repair business.', requirements: 'Trainees should be over 18. Contact the training team about the school certificate requirement.' },
  { key: 'politicalpa', match: /political personal assistant/i, category: PRO, code: 'PPA', seats: 20, image: '/wp-content/uploads/2026/09/grok-image-3ec040e2-d00b-4174-8f7b-cda4cb0e3951.jpg', alt: 'Personal assistant managing a crowd outside an MP’s office',
    summary: 'Prepare to support a political leader through a campaign: managing time, access, events, crises and confidential information.',
    outcomes: ['Manage a demanding campaign schedule', 'Filter and prioritise access to your principal', 'Handle crises and protect reputation', 'Coordinate rallies, meetings and travel', 'Keep documents and information confidential'], audience: 'Personal assistants, chiefs of staff, executive assistants and confidential secretaries supporting political candidates and their campaign offices.' },
  { key: 'speaking', match: /public speaking/i, category: PRO, image: '/wp-content/uploads/2025/03/Gemini_Generated_Image_bymujlbymujlbymu-scaled.png', alt: 'Speaker presenting to a seated audience',
    summary: 'Speak clearly and confidently to any audience, whatever your starting level.',
    outcomes: ['Control your breathing, pace and body language', 'Speak clearly and hold attention', 'Read different kinds of audience and adapt', 'Manage the fear of speaking in public'], audience: 'Beginners, intermediate and advanced speakers.' },
  { key: 'assistant', match: /secretar|administrative assistant|personal assistant/i, category: PRO, image: '/wp-content/uploads/2025/04/Executive-Administrative-Assistant-working-with-middle-aged-female-boss-in-the-Digital-Age-in-africa.-2-e1744753468966.png', alt: 'Executive assistant working with colleagues at a desk',
    summary: 'Digital tools, communication and organisation skills for personal assistants and secretaries.',
    outcomes: ['Use digital office and file-sharing tools', 'Manage calendars, priorities and deadlines', 'Write and communicate professionally', 'Automate repetitive tasks', 'Work well with different kinds of manager'] },
  { key: 'supervisory', match: /supervis/i, category: PRO, image: '/wp-content/uploads/2015/07/SAM_6581.jpg', alt: 'Participants at a Kenvision seminar',
    summary: 'Practical leadership and team skills for current and future supervisors.',
    outcomes: ['Apply supervisory skills at work', 'Motivate a team', 'Build good working relationships', 'Lead proactively', 'Write an action plan to keep improving'], audience: 'Supervisors, team leaders and people preparing for management.' },
  { key: 'accounting', match: /accounting records/i, category: PRO, image: '/wp-content/uploads/2016/09/what-records.jpg', alt: 'Stacks of paper records',
    summary: 'Manage financial records so that they support good control, accountability and audit.',
    outcomes: ['Explain why good records matter to financial management', 'Identify the records each financial process creates', 'Manage records held on paper and electronically', 'Understand integrated financial management systems'] },
  { key: 'document', match: /document control/i, category: PRO, image: '/wp-content/uploads/2016/09/legal-file-retention.jpeg', alt: 'Filing cabinets with open drawers',
    summary: 'Set up and run a document control system that keeps information correct, traceable and easy to find.',
    outcomes: ['Explain the principles of document control', 'Make documents traceable and ready for audit', 'Compare your practice with best practice', 'Improve your current system'], audience: 'Beginners and experienced professionals who handle controlled documents.' },
  { key: 'archicad', match: /archicad/i, category: ICT, image: '/wp-content/uploads/2017/12/ramp-1-824x668.jpg', alt: 'Building model made in ArchiCAD',
    summary: 'Produce building models and construction drawings in ArchiCAD.', outcomes: [], audience: 'Professionals in construction, engineering and architecture who want a better understanding of BIM and ArchiCAD.' },
  { key: 'facilities', match: /facilities & property/i, category: PRO, image: '/wp-content/uploads/2025/06/jimeng-2025-06-25-823-supervisiong-a-cleaning-session-in-a-busy-office-park-in-Kigali-Rwanda-e1750882472141.jpeg', alt: 'Manager supervising a grounds team at an office park',
    summary: 'Manage buildings, assets and facilities teams to balance cost, safety and performance.',
    outcomes: ['Set up and run a facilities department', 'Plan maintenance and manage assets', 'Meet safety, energy and environmental rules', 'Use technology in smart buildings'], audience: 'Facilities, property, estate and operations managers, maintenance engineers and building owners.' },
  { key: 'fimm', match: /fimm|facilities infrastructure/i, category: PRO, image: '/wp-content/uploads/2019/05/infrastructure-4-824x618.jpg', alt: 'Facilities staff at work in an office',
    summary: 'Practical maintenance skills for people who look after buildings and equipment.',
    outcomes: ['Carry out basic carpentry, painting, electrical and plumbing work', 'Plan preventive maintenance', 'Manage energy, heating and ventilation', 'Maintain sites, structures and mobile equipment'] },
]
const subjectOf = (title: string) => subjects.find((x) => x.match.test(title))
const file = new Map<string, number>((await all('legacy-assets', { path: { in: subjects.map((x) => x.image).concat('/wp-content/uploads/2017/08/IMG_20170216_181022.jpg', '/wp-content/uploads/2020/02/fire-control-panel.jpg') } })).map((x: any) => [x.path, Number(x.file)]))
const picture = (path: string) => { const id = file.get(path); if (!id) throw Error(`Picture not in the CMS: ${path}`); return id }
const media = new Map<number, any>((await all('media', { id: { in: [...file.values()] } }, { alt: true, filename: true })).map((x: any) => [Number(x.id), x]))
// The three stock pictures every course started with.
const stock = new Set((await all('media', { filename: { in: ['make-v4-hdr-intake-ecu.jpg', 'make-v4-hdr-schedule.jpg'] } }, { filename: true })).map((x: any) => Number(x.id)))

for (const s of subjects) {
  const found = media.get(picture(s.image))
  // Imported descriptions were often a file name.
  if (found && (!found.alt || /\.\w{3,4}$|_|\d{4}|^\S+$/.test(found.alt))) { log.descriptions.push(found.alt || '(none)'); if (apply) await cms.update({ collection: 'media', id: found.id, data: { alt: s.alt }, overrideAccess: true, context }) }
}

// --- Courses ---------------------------------------------------------------------------------
const generic = (text?: string) => !text || /is a practical programme in|training, delivered in person by Kenvision Techniks\.$/i.test(text)
let courses = await all('courses')
for (const course of courses) {
  const s = subjectOf(course.title)
  if (!s) { log.skipped.push(`course: ${course.title}`); continue }
  const data: any = {}
  if (generic(course.summary)) { data.summary = s.summary; if (course.category !== s.category) data.category = s.category }
  if (!course.outcomes?.length && s.outcomes.length) data.outcomes = s.outcomes.map((outcome) => ({ outcome }))
  // The ECU picture really does show an ECU, so the main ECU course keeps it.
  if ((!course.image || stock.has(Number(course.image))) && course.slug !== 'practical-ecu-programming-remapping' && !(s.key === 'ecu' && course.id === 10)) data.image = picture(s.image)
  if (!Object.keys(data).length) continue
  log.courses.push(`${course.title} > ${s.key}${data.category ? ` (${course.category} > ${data.category})` : ''}`)
  if (apply) await cms.update({ collection: 'courses', id: course.id, data, overrideAccess: true, context })
}
if (!courses.some((x) => /political/i.test(x.title))) {
  const s = subjects.find((x) => x.key === 'politicalpa')!
  log.courses.push('new: Political Personal Assistant Training')
  if (apply) courses.push(await cms.create({ collection: 'courses', data: { title: 'Political Personal Assistant Training', slug: 'political-personal-assistant', category: s.category, summary: s.summary, outcomes: s.outcomes.map((outcome) => ({ outcome })), image: picture(s.image), active: true }, overrideAccess: true, context }))
}
/** The shortest-numbered course on a subject is the one the published schedule already uses. */
const courseFor = (s: Subject) => courses.filter((x) => subjectOf(x.title) === s || (s.key === 'politicalpa' && /political/i.test(x.title))).sort((a, b) => a.id - b.id)[0]

// --- Intakes ---------------------------------------------------------------------------------
const zone = 'Africa/Nairobi', DAY = 86400000
const day = (value: string) => new Date(value).toLocaleDateString('en-CA', { timeZone: zone })
const clock = (value: string) => new Date(value).toLocaleTimeString('en-GB', { timeZone: zone, hour: '2-digit', minute: '2-digit' })
const hours = (from: string, to: string) => clock(from) === '00:00' || clock(to) === '23:59' ? undefined : `${clock(from)} – ${clock(to)} EAT`
const length = (from: string, to: string) => {
  const span = Math.round((Date.parse(day(to)) - Date.parse(day(from))) / DAY) + 1
  if (span > 19) return `${Math.ceil(span / 7)} weeks`
  let days = 0
  for (let i = 0; i < span; i++) { const d = new Date(Date.parse(day(from)) + i * DAY).getUTCDay(); if (d && d < 6) days++ }
  return `${days} days`
}
const venue = (value = '') => /sunstar/i.test(value) ? 'Sunstar Hotel, Garden Estate' : /beam/i.test(value) ? 'Beam Auto' : /dasu/i.test(value) ? 'Dasu Tech, Kamulu' : 'Talent Centre, Kahawa Sukari'
const intakes = await all('intakes')
const events = (await all('legacy-content', { and: [{ template: { equals: 'event' } }, { published: { equals: true } }, { 'details.startsAt': { greater_than: new Date().toISOString() } }] }, { title: true, path: true, details: true })).sort((a: any, b: any) => a.details.startsAt.localeCompare(b.details.startsAt))
const codes = new Set(intakes.map((x) => x.code)), slugs = new Set(intakes.map((x) => x.slug))

for (const event of events) {
  const d = event.details, fee = /^KES ([\d,]+)$/.exec(d.fee || '')
  if (d.intake) continue
  if (!fee) { if (/KES/.test(d.fee || '')) log.skipped.push(`event with two prices: ${event.title} (${d.fee})`); continue }
  const s = subjectOf(event.title), course = s && courseFor(s), amount = Number(fee[1]!.replace(/,/g, ''))
  if (!s?.code || (!course && apply)) { log.skipped.push(`event: ${event.title}`); continue }
  // An intake on the same day and subject at another price needs a decision, not a second booking page.
  const clash = intakes.find((x) => x.published && x.startsAt && day(x.startsAt) === day(d.startsAt) && subjectOf(x.name) === s)
  if (clash) { log.skipped.push(`event ${event.path} differs from intake ${clash.code}: ${d.fee} against ${clash.currency} ${clash.fee}`); continue }
  const [year, month, date] = day(d.startsAt).split('-') as [string, string, string]
  let code = `${s.code}-${year.slice(2)}/${month}`
  if (codes.has(code)) code += `-${date}`
  const slug = code.toLowerCase().replace(/[^a-z0-9]+/g, '-')
  if (codes.has(code) || slugs.has(slug)) { log.skipped.push(`code in use: ${code}`); continue }
  codes.add(code); slugs.add(slug)
  // Registration normally closes at the end of the day, five days ahead; for a class starting sooner, the evening before.
  const start = Date.parse(`${day(d.startsAt)}T00:00:00+03:00`), usual = start - 4 * DAY - 60000
  const registrationDeadline = new Date(usual > Date.now() ? usual : start - 60000).toISOString()
  const place = venue(d.venue)
  const data = { name: event.title, slug, code, startsAt: d.startsAt, endsAt: d.endsAt, registrationDeadline, category: s.category, venue: place, hours: hours(d.startsAt, d.endsAt), duration: length(d.startsAt, d.endsAt), overview: s.summary, audience: s.audience, requirements: s.requirements, fee: amount, currency: 'KES', seatLimit: s.seats || 5, status: 'open', courses: course ? [course.id] : [], published: true }
  log.intakesCreated.push(`${code} | ${day(d.startsAt)} to ${day(d.endsAt)} | ${data.duration} | ${data.hours} | KES ${amount} | closes ${day(registrationDeadline)} | ${data.seatLimit} places | ${place} | ${event.title}`)
  if (apply) {
    const saved = await cms.create({ collection: 'intakes', data, overrideAccess: true, context })
    await cms.update({ collection: 'legacy-content', id: event.id, data: { details: { ...d, intake: saved.id } }, depth: 0, overrideAccess: true, context })
    log.linked++
  }
}
// The original schedule carried names, dates and fees only.
for (const intake of intakes.filter((x) => x.published && x.startsAt && x.code)) {
  const s = subjectOf(intake.name)
  if (!s) continue
  const twin = events.find((x: any) => Number(x.details.intake) === intake.id) || events.find((x: any) => day(x.details.startsAt) === day(intake.startsAt) && subjectOf(x.title) === s)
  const data: any = {}
  if (generic(intake.overview)) data.overview = s.summary
  if (!intake.audience && s.audience) data.audience = s.audience
  if (!intake.requirements && s.requirements) data.requirements = s.requirements
  if (!intake.duration && intake.endsAt) data.duration = length(intake.startsAt, intake.endsAt)
  if (!intake.hours && twin) data.hours = hours(twin.details.startsAt, twin.details.endsAt)
  if (/to be confirmed/i.test(intake.venue || '') && twin?.details.venue) data.venue = venue(twin.details.venue)
  for (const key of Object.keys(data)) if (data[key] === undefined) delete data[key]
  if (!Object.keys(data).length) continue
  log.intakesFilled++
  if (apply) await cms.update({ collection: 'intakes', id: intake.id, data, overrideAccess: true, context })
}

// --- Pages -----------------------------------------------------------------------------------
const rich = (text: string) => ({ root: { type: 'root', indent: 0, version: 1, format: '', direction: 'ltr', children: text.split('\n').map((line) => ({ type: 'paragraph', indent: 0, version: 1, format: '', direction: 'ltr', children: [{ mode: 'normal', text: line, type: 'text', detail: 0, format: 0, style: '', version: 1 }] })) } })
const plain = (value: any): string => typeof value === 'string' ? value : Array.isArray(value) ? value.map(plain).join(' ') : value ? String(value.text || '') + plain(value.children || value.root?.children || []) : ''
const photo = (key: string) => picture(subjects.find((x) => x.key === key)!.image)
const workshop = Number((await all('media', { filename: { equals: 'make-v4-about-workshop.jpg' } }))[0]?.id)
const serviceText: Record<string, { body: string; image?: number }> = {
  'CCTV & control rooms': { body: 'Camera systems planned around your site, with recording, remote viewing and full control rooms.' },
  'Access control & biometrics': { body: 'Card, keypad and fingerprint readers, electric locks and time attendance for one door or a whole building.', image: photo('biometric') },
  'Fire detection & alarms': { body: 'Smoke and heat detectors, call points, sounders and control panels, installed, tested and maintained.', image: picture('/wp-content/uploads/2020/02/fire-control-panel.jpg') },
  'Intrusion & perimeter protection': { body: 'Intruder alarms with motion sensors, door contacts, panic buttons and sirens.' },
  'Electric fencing': { body: 'Electric fences for walls and perimeters, with the energiser, earthing and warning signs done properly.' },
  'Generators, synchronisation & UPS': { body: 'Standby generators, synchronising panels and UPS systems, with servicing and repairs.', image: photo('sync') },
}
const disciplineText: Record<string, { body: string; image: number }> = {
  [SECURITY]: { body: 'CCTV, access control, intruder and fire alarms, and electric fencing.', image: photo('design') },
  [AUTO]: { body: 'Auto electrics, engine diagnostics, ECU programming, car keys, alarms and trackers.', image: photo('autoelec') },
  [POWER]: { body: 'Generators, synchronisation, UPS systems and basic electricity.', image: photo('generator') },
  [ICT]: { body: 'Fibre optic installation and mobile phone repair.', image: photo('fibre') },
  [PRO]: { body: 'Public speaking, executive assistance, supervision and facilities management.', image: photo('speaking') },
}
const stepText: Record<string, [RegExp, string]> = {
  'Apply and pay': [/follow the M-Pesa instructions/i, 'Apply online, then pay by M-Pesa.'],
  'Get your portal login': [/After staff confirm payment/i, 'Once your payment is confirmed, we email you a link to set your password.'],
}
const policyText: Record<string, [RegExp, string]> = {
  'Registration': [/submit your details before its registration deadline/i, 'Choose an intake and send your details before registration closes. The dates, fee and places left are shown on each intake page.'],
  'Payment confirmation': [/Submitting a code does not confirm payment/i, 'The full fee is paid before training starts. Pay by M-Pesa, either from a prompt on your phone or with the Paybill and account number shown for your booking. Your place is confirmed once the payment has been received and matched to your booking.\nFor fees shown in US dollars, contact the training team for payment details.'],
  'Changes, cancellations and refunds': [/pending client approval/i, 'If you change your mind, you can ask for a refund within 14 days. This does not apply to a course you have already started. Once a refund is approved, allow 2 to 30 days for the money to reach you, depending on how you paid.\nTo change or cancel a booking, contact the training team with your application reference. The full terms and conditions are linked at the bottom of this page.'],
}
for (const page of await all('content-pages')) {
  const sections = structuredClone(page.sections || []), before = JSON.stringify(sections)
  for (const b of sections) {
    if (page.slug === 'services' && b.blockType === 'cardGrid') for (const card of b.cards || []) {
      const s = serviceText[card.title]
      if (!s) continue
      if (!card.body || /^Discuss design, installation and maintenance/.test(card.body)) card.body = s.body
      if (!card.image && s.image) card.image = s.image
    }
    if (page.slug === 'home' && b.blockType === 'disciplines') for (const item of b.items || []) {
      const s = disciplineText[item.title]
      if (!s) continue
      item.body ||= s.body
      if (!item.image || stock.has(Number(item.image))) item.image = s.image
    }
    if (page.slug === 'home' && b.blockType === 'steps') for (const item of b.items || []) { const s = stepText[item.title]; if (s?.[0].test(item.body || '')) item.body = s[1] }
    if (page.slug === 'corporate' && b.blockType === 'cardGrid') for (const card of b.cards || []) if (Number(card.image) === workshop) {
      if (card.title === 'Join a scheduled intake') card.image = photo('fire')
      if (card.title === 'A dedicated session') card.image = picture('/wp-content/uploads/2017/08/IMG_20170216_181022.jpg')
    }
    if (page.slug === 'about' && b.blockType === 'split' && Number(b.image) === workshop) b.image = photo('ip')
    if (page.slug === 'policies') {
      if (b.blockType === 'hero' && /client approval/i.test(b.lead || '')) b.lead = 'How booking, payment, attendance and refunds work.'
      if (b.blockType === 'policySections') {
        for (const item of b.items || []) { const s = policyText[item.title]; if (s?.[0].test(plain(item.body))) { item.body = rich(s[1]); if (item.title === 'Payment confirmation') item.title = 'Payment' } }
        if (!(b.items || []).some((x: any) => x.title === 'Attendance')) b.items.splice(2, 0, { title: 'Attendance', body: rich('You are expected to attend and take part in all theory and practical sessions. Gaps in attendance can end your training without a refund.') })
      }
      if (b.blockType === 'faq') for (const item of b.items || []) if (/^After staff confirm your payment/.test(plain(item.answer))) item.answer = rich('Once your payment is confirmed, we email you a single-use link to set your password.')
    }
  }
  if (JSON.stringify(sections) === before) continue
  log.pages.push(page.slug)
  if (apply) await cms.update({ collection: 'content-pages', id: page.id, data: { sections, _status: 'published' }, overrideAccess: true, context })
}
const settings = await cms.findGlobal({ slug: 'site-settings', depth: 0, overrideAccess: true }), change: any = {}
if (!(settings.legalLinks || []).some((x: any) => /terms-and-conditions\/$/.test(x.url))) change.legalLinks = [...(settings.legalLinks || []), { label: 'Terms and conditions', url: '/home-page/you-are-here/terms-and-conditions/' }, { label: 'Privacy statement', url: '/home-page/you-are-here/terms-and-conditions/privacy-statement/' }]
// Without a recipient nobody is told about a new booking.
if (!settings.emailSettings?.staffNotificationEmails?.length && settings.trainingEmail) change.emailSettings = { ...settings.emailSettings, staffNotificationEmails: [{ email: settings.trainingEmail }] }
if (Object.keys(change).length) { log.pages.push('site settings'); if (apply) await cms.updateGlobal({ slug: 'site-settings', data: change, overrideAccess: true, context }) }

console.log(JSON.stringify({ apply, ...log }, null, 1))
await payload.destroy()
process.exit(0)

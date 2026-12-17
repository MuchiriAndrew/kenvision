/**
 * Turns old WordPress/classic-editor markup into a small set of semantic blocks.
 * Layout tables, floats, inline colours, spacer tags and pasted editor markup are discarded; copy, links and media stay.
 */
import { JSDOM } from 'jsdom'
import { calmCase, hasStyledGlyphs, isShouting, plainGlyphs, squash } from './text'

const shared = new JSDOM('').window.document.implementation

export type Inline = { text: string; bold?: boolean; italic?: boolean; href?: string } | { br: true }
export type Image = { src: string; alt: string; caption?: string; align?: 'left' | 'right'; width?: number }
export type ListItem = { inline: Inline[]; children: List[] }
export type List = { type: 'list'; ordered: boolean; start?: number; items: ListItem[] }
export type Cell = { header: boolean; inline: Inline[]; image?: Image }
export type Block =
  | { type: 'p'; inline: Inline[] }
  | { type: 'h'; level: number; inline: Inline[] }
  | { type: 'quote'; inline: Inline[] }
  | { type: 'image'; image: Image }
  | { type: 'gallery'; images: Image[] }
  | { type: 'video'; src: string }
  | { type: 'embed'; provider: 'youtube' | 'vimeo'; id: string }
  | { type: 'table'; rows: Cell[][] }
  | List

export interface Context {
  title: string
  /** Resolves a source image path to a usable one, or null when the file no longer exists. */
  image: (src: string) => string | null
  /** Resolves a link to its final URL, or null to keep the words but drop a dead link. */
  link: (href: string) => string | null
  featured?: string
}
export interface Result { blocks: Block[]; dropped: { images: string[]; links: string[] } }

type Format = { bold?: boolean; italic?: boolean; href?: string }
const isText = (x: Inline): x is Exclude<Inline, { br: true }> => 'text' in x
export const textOf = (inline: Inline[]) => inline.map((x) => (isText(x) ? x.text : '\n')).join('')
export const blockText = (block: Block): string => {
  if (block.type === 'p' || block.type === 'h' || block.type === 'quote') return textOf(block.inline)
  if (block.type === 'list') return block.items.map((i) => [textOf(i.inline), ...i.children.map(blockText)].join('\n')).join('\n')
  if (block.type === 'table') return block.rows.map((r) => r.map((c) => textOf(c.inline)).join(' | ')).join('\n')
  return ''
}
const key = (value: string) => squash(value).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '')
const BULLET = /^\s*(?:[•●▪◦‣⁃·*✓✔✅☑➢➤►▶→»]|[-–ü](?=\s))\s*/u
const NUMBER = /^\s*(\d{1,2})[.)]\s+/
const FACT = /^\(?(?:mon(?:day)?\s*[-–]\s*\w|(?:venue|date|dates|fee|fees|cost|time|duration|location|when|where|mode of|class(?:es)? run|discount|limited)\b)/i
/** Offer lines pasted between sections; the offer itself is shown once as a badge next to the fee. */
const PROMO = /^\(?\s*(?:don['’]?t pay kes|pay kes \S+ less|discount fee)/i
/** Directions to the old site's booking form; the page has its own booking button. */
const BOOKING = /^(?:to (?:book|pay for) this (?:training|course)\b.{0,60}(?:site|link)\s*:?|click here to book this course)$/i
const REQUIREMENTS = /^requirements to join our/i
const OUTLINE_NUMBER = /^\s*(\d{1,2})(?:[.)]\s*|\s+)(?=\p{Lu})/u
const INLINE = new Set(['A', 'STRONG', 'B', 'EM', 'I', 'SPAN', 'FONT', 'U', 'SMALL', 'BIG', 'SUP', 'SUB', 'CODE', 'MARK', 'ABBR', 'TIME', 'LABEL', 'CITE', 'S', 'DEL', 'INS', 'Q'])
const SKIP = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'SVG', 'BUTTON', 'INPUT', 'FORM', 'HR', 'TEMPLATE', 'SELECT', 'TEXTAREA', 'CANVAS', 'OBJECT', 'EMBED'])

/** Collapses whitespace, joins equal runs and trims the edges. */
function clean(inline: Inline[]): Inline[] {
  const out: Inline[] = []
  for (const node of inline) {
    if (!isText(node)) {
      const last = out[out.length - 1]
      if (last && isText(last)) last.text = last.text.replace(/\s+$/, '')
      out.push(node)
      continue
    }
    const bold = node.bold || undefined
    const text = plainGlyphs(node.text).replace(/\*\*/g, '').replace(/[\u200b-\u200d\u2060\ufeff]/g, '').replace(/[\s\u00a0]+/g, ' ')
    if (!text) continue
    const last = out[out.length - 1]
    if (last && isText(last) && (last.bold === bold && last.italic === node.italic && last.href === node.href || !text.trim())) last.text = (last.text + text).replace(/ {2,}/g, ' ')
    else if (last && isText(last) && !last.text.trim()) { out.pop(); out.push({ ...node, bold, text: (last.text + text).replace(/ {2,}/g, ' ') }) }
    else out.push({ ...node, bold, text: last && (!isText(last) || / $/.test(last.text)) ? text.replace(/^ /, '') : text })
  }
  const blank = (x?: Inline) => Boolean(x && (!isText(x) || !x.text.trim()))
  while (blank(out[0])) out.shift()
  while (blank(out[out.length - 1])) out.pop()
  const first = out[0], last = out[out.length - 1]
  if (first && isText(first)) first.text = first.text.replace(/^\s+/, '')
  if (last && isText(last)) last.text = last.text.replace(/\s+$/, '')
  return out.filter((x) => !isText(x) || x.text)
}
const lines = (inline: Inline[]): Inline[][] => {
  const out: Inline[][] = [[]]
  for (const x of inline) if (isText(x)) out[out.length - 1].push(x); else out.push([])
  return out.map(clean).filter((x) => x.length)
}
const plainHeading = (inline: Inline[]): Inline[] => clean(inline.map((x) => (isText(x) ? { text: x.text, href: x.href } : { text: ' ' })))
const strip = (inline: Inline[], pattern: RegExp): Inline[] => {
  const copy = inline.map((x) => ({ ...x })) as Inline[]
  const first = copy.find(isText)
  if (!first) return copy
  if (pattern.test(first.text)) first.text = first.text.replace(pattern, '')
  return clean(copy)
}
const allBold = (inline: Inline[]) => { const t = inline.filter(isText).filter((x) => /[\p{L}\p{N}]/u.test(x.text)); return t.length > 0 && t.every((x) => x.bold) }

export function normalizeWordPress(source: string, context: Context): Result {
  const dropped = { images: [] as string[], links: [] as string[] }
  // The old theme floated an image through the middle of this notice and scrambled two of its sentences.
  const repaired = source
    // Template placeholders the author never filled in.
    .replace(/\[Your (?:Company|Business) Name\]/gi, 'Kenvision Techniks')
    .replace(/<!--[\s\S]*?-->/g, '')
    // A caption belongs to its picture, and goes with it when the picture no longer exists.
    .replace(/\[caption([^\]]*)\]([\s\S]*?)\[\/caption\]/gi, (_, attributes, inner) => {
      const img = inner.match(/(?:<a\b[^>]*>\s*)?<img\b[^>]*>(?:\s*<\/a>)?/i)?.[0]
      return img ? `<figure class="${attributes.match(/align(?:left|right)/)?.[0] || ''}">${img}<figcaption>${inner.replace(img, '').replace(/<[^>]+>/g, ' ')}</figcaption></figure>` : inner
    })
    .replace(/\[(?:em_|learn_press_|sample_long_desc|infographic|flagallery|download|\/?caption|\/?vc_|\/?gallery|su_|tribe_)[^\]]*\]/gi, '')
    // A table shortcode was once pasted inside a link's href.
    .replace(/<a href="https?:\/\/&lt;div class=\s*"?[^>]*>/gi, '')
    .replace(/<a\b[^>]*href="[^"]*<(?:div|table)[\s\S]*?(?=<(?:div class="legacy-table-scroll"|table)\b)/gi, '')
    .replace(/<section class="legacy-source-details">[\s\S]*?<\/section>/gi, '')
  const document = shared.createHTMLDocument('')
  document.body.innerHTML = repaired
  let blocks: Block[] = []

  const image = (element: Element, caption?: string): Image | null => {
    const raw = element.getAttribute('src') || ''
    if (/s\.w\.org\/images\/core\/emoji/.test(raw)) return null
    const src = context.image(raw)
    if (!src) { if (raw) dropped.images.push(raw); return null }
    const classes = `${element.getAttribute('class') || ''} ${element.closest('figure')?.getAttribute('class') || ''}`
    const width = Number(element.getAttribute('width')) || undefined
    const alt = squash(element.getAttribute('alt') || '')
    return { src, alt: /^(?:img|sam|dsc|image|vid)[\W_]*\d/i.test(alt) ? '' : alt, caption: caption || undefined, width, align: /alignright/.test(classes) ? 'right' : /alignleft/.test(classes) ? 'left' : undefined }
  }
  const embedOf = (url: string): Block | null => {
    const youtube = url.match(/(?:youtube(?:-nocookie)?\.com\/(?:embed\/|watch\?(?:[^#]*&)?v=|shorts\/)|youtu\.be\/)([\w-]{11})/)
    if (youtube) return { type: 'embed', provider: 'youtube', id: youtube[1] }
    const vimeo = url.match(/vimeo\.com\/(?:video\/)?(\d{6,})/)
    return vimeo ? { type: 'embed', provider: 'vimeo', id: vimeo[1] } : null
  }

  function walk(parent: Node, out: Block[], inherited: Format = {}) {
    let buffer: Array<Inline | { media: Block }> = []
    const isMedia = (x: unknown): x is { media: Block } => Boolean(x && typeof x === 'object' && 'media' in x)
    const spoken = (x: unknown) => Boolean(x && typeof x === 'object' && 'text' in x && (x as any).text.trim())
    const flush = () => {
      let run: Inline[] = []
      const close = () => { for (const part of splitParagraphs(run)) out.push({ type: 'p', inline: part }); run = [] }
      buffer.forEach((x, i) => {
        if (!isMedia(x)) { run.push(x); return }
        // A picture floated inside a sentence goes above that paragraph instead of cutting it in two.
        let before = i - 1, after = i + 1
        while (isMedia(buffer[before]) || buffer[before] && 'text' in buffer[before] && !spoken(buffer[before])) before--
        while (isMedia(buffer[after]) || buffer[after] && 'text' in buffer[after] && !spoken(buffer[after])) after++
        const left = buffer[before] as any, right = buffer[after] as any
        if (spoken(left) && spoken(right) && !(/[.!?:]["”)]?\s*$/.test(left.text) && /^\s*[^\p{Ll}]/u.test(right.text))) {
          const parts = splitParagraphs(run)
          if (parts.length > 1) {
            let start = run.length, breaks = 0
            for (let j = run.length - 1; j >= 0; j--) { if ('br' in run[j]) { if (++breaks >= 2) { start = j + 2; break } } else if (spoken(run[j])) breaks = 0 }
            const tail = run.slice(start)
            run = run.slice(0, start); close(); out.push(x.media); run = tail
          } else out.push(x.media)
          return
        }
        close(); out.push(x.media)
      })
      close()
      buffer = []
    }
    const visit = (node: Node, format: Format) => {
      if (node.nodeType === 3) {
        const value = node.nodeValue || ''
        // Same rule WordPress applied on display: blank line = paragraph, single newline = line break.
        const styled = hasStyledGlyphs(value)
        value.split(/(\r?\n[ \t\u00a0]*\r?\n\s*|\r?\n)/).forEach((part) => {
          if (/^\r?\n[ \t\u00a0]*\r?\n/.test(part)) buffer.push({ br: true }, { br: true })
          else if (/^\r?\n$/.test(part)) { const last = buffer[buffer.length - 1]; if (!classic) buffer.push({ text: ' ', ...format }); else if (!last || isMedia(last) || isText(last)) buffer.push({ br: true }) }
          else if (part) {
            if (!styled) buffer.push({ text: part, ...format })
            else for (const run of part.match(/[\u{1D400}-\u{1D7FF}]+(?:[\s\p{P}]+[\u{1D400}-\u{1D7FF}]+)*[)\]:]*|[^\u{1D400}-\u{1D7FF}]+/gu) || []) buffer.push({ text: run, ...format, ...(hasStyledGlyphs(run) ? { bold: true } : {}) })
          }
        })
        return
      }
      if (node.nodeType !== 1) return
      const element = node as Element, tag = element.tagName
      if (SKIP.has(tag)) { if (tag === 'HR') flush(); return }
      if (tag === 'BR') { buffer.push({ br: true }); return }
      if (tag === 'IMG') { const found = image(element); if (found) buffer.push({ media: { type: 'image', image: found } }); return }
      if (tag === 'IFRAME') { flush(); const found = embedOf(element.getAttribute('src') || ''); if (found) out.push(found); return }
      if (tag === 'VIDEO' || tag === 'AUDIO') {
        flush()
        const raw = element.getAttribute('src') || element.querySelector('source')?.getAttribute('src') || '', src = raw && context.image(raw)
        if (src) out.push({ type: 'video', src }); else if (raw) dropped.images.push(raw)
        return
      }
      if (tag === 'A') {
        const raw = (element.getAttribute('href') || '').trim(), embedded = embedOf(raw)
        if (embedded && !element.querySelector('img') && /^https?:/.test(squash(element.textContent || ''))) { flush(); out.push(embedded); return }
        const isFile = /\.(?:jpe?g|png|gif|webp)(?:\?.*)?$/i.test(raw)
        const href = !raw || raw.startsWith('#') || isFile && element.querySelector('img') ? null : context.link(raw)
        if (raw && !raw.startsWith('#') && !href && !isFile) dropped.links.push(raw)
        element.childNodes.forEach((child) => visit(child, { ...format, href: href || undefined }))
        return
      }
      if (INLINE.has(tag)) {
        const style = element.getAttribute('style') || ''
        const next = { ...format, bold: format.bold || tag === 'STRONG' || tag === 'B' || /font-weight:\s*(?:bold|[6-9]00)/i.test(style) || undefined, italic: format.italic || tag === 'EM' || tag === 'I' || tag === 'CITE' || undefined }
        element.childNodes.forEach((child) => visit(child, next))
        return
      }
      if (tag === 'FIGURE' && element.querySelectorAll('img').length === 1 && !element.querySelector('table, iframe, video')) {
        const found = image(element.querySelector('img')!, squash(element.querySelector('figcaption')?.textContent || ''))
        if (found) buffer.push({ media: { type: 'image', image: found } })
        return
      }
      flush()
      if (/^H[1-6]$/.test(tag)) { heading(element, Number(tag[1]), out); return }
      if (tag === 'UL' || tag === 'OL') { list(element, out); return }
      if (tag === 'TABLE') { table(element, out); return }
      if (tag === 'FIGURE') {
        const images = [...element.querySelectorAll('img')]
        if (images.length) {
          const isGallery = images.length > 1
          const found = images.map((img) => image(img, squash(img.closest('figure')?.querySelector(':scope > figcaption')?.textContent || ''))).filter((x): x is Image => Boolean(x))
          if (isGallery && found.length > 1) out.push({ type: 'gallery', images: found })
          else found.forEach((x) => out.push({ type: 'image', image: x }))
          return
        }
      }
      if (tag === 'BLOCKQUOTE') {
        const inner: Block[] = []
        walk(element, inner, format)
        // Lists, images and long passages were indented with blockquotes; only real quotations stay quotes.
        if (inner.length <= 2 && inner.every((b) => b.type === 'p') && inner.map(blockText).join(' ').length < 420) inner.forEach((b) => b.type === 'p' && out.push({ type: 'quote', inline: b.inline }))
        else out.push(...inner)
        return
      }
      if (tag === 'DL') { element.childNodes.forEach((child) => visit(child, format)); flush(); return }
      if (tag === 'DT') { walk(element, out, { ...format, bold: true }); return }
      walk(element, out, format)
    }
    parent.childNodes.forEach((child) => visit(child, inherited))
    flush()
  }
  function splitParagraphs(buffer: Inline[]): Inline[][] {
    const parts: Inline[][] = [[]]
    let breaks = 0
    for (const node of buffer) {
      if (!isText(node)) { breaks++; continue }
      if (!node.text.trim() && breaks) continue
      if (breaks >= 2) parts.push([])
      else if (breaks === 1) parts[parts.length - 1].push({ br: true })
      breaks = 0
      parts[parts.length - 1].push({ ...node })
    }
    return parts.map(clean).filter((x) => textOf(x).trim())
  }
  function heading(element: Element, level: number, out: Block[]) {
    const inner: Block[] = []
    walk(element, inner)
    const texts = inner.filter((b) => b.type === 'p') as Array<Extract<Block, { type: 'p' }>>
    // Authors used heading tags for whole paragraphs and wrapped images in them.
    for (const block of inner) {
      if (block.type !== 'p') { out.push(block); continue }
      const value = squash(textOf(block.inline)), parts = lines(block.inline)
      if (texts.length > 2 || value.length > 110 || (value.length > 70 && /[.;]$/.test(value)) || FACT.test(value) || /^https?:/.test(value) || parts.length > 2) out.push({ type: 'p', inline: block.inline })
      else out.push({ type: 'h', level: level === 1 ? 2 : level, inline: plainHeading(block.inline) })
    }
  }
  function list(element: Element, out: Block[]) {
    const media: Block[] = []
    const build = (node: Element): List => {
      const items: ListItem[] = []
      node.childNodes.forEach((child) => {
        if (child.nodeType !== 1) return
        const li = child as Element
        if (li.tagName === 'UL' || li.tagName === 'OL') { const nested = build(li); if (items.length) items[items.length - 1].children.push(nested); else items.push(...nested.items); return }
        if (li.tagName !== 'LI') return
        const inner: Block[] = [], children: List[] = []
        const copy = li.cloneNode(true) as Element
        ;[...copy.children].filter((x) => x.tagName === 'UL' || x.tagName === 'OL').forEach((x) => { children.push(build(x)); x.remove() })
        walk(copy, inner)
        const inline: Inline[] = []
        for (const block of inner) {
          if (block.type === 'p' || block.type === 'h' || block.type === 'quote') { if (inline.length) inline.push({ br: true }); inline.push(...block.inline) }
          else if (block.type === 'list') children.push(block)
          else media.push(block)
        }
        const kept = lines(inline).filter((l) => !PROMO.test(textOf(l)))
        const text = strip(kept.flatMap((l, i) => (i ? [{ br: true } as Inline, ...l] : l)), BULLET), kids = children.filter((x) => x.items.length)
        // An item that only holds another list is an indentation artefact.
        if (!textOf(text).trim()) { kids.forEach((k) => items.length ? items[items.length - 1].children.push(k) : items.push(...k.items)); return }
        items.push({ inline: text, children: kids })
      })
      return { type: 'list', ordered: node.tagName === 'OL', start: Number(node.getAttribute('start')) || undefined, items }
    }
    const result = build(element)
    if (result.items.length) {
      // A one-item "list" holding a long passage is just a paragraph.
      if (result.items.length === 1 && !result.items[0].children.length && textOf(result.items[0].inline).length > 220) out.push({ type: 'p', inline: result.items[0].inline })
      else out.push(result)
    }
    out.push(...media)
  }
  function table(element: Element, out: Block[]) {
    const rows = [...element.querySelectorAll('tr')].filter((row) => row.closest('table') === element).map((row) => [...row.children].filter((c) => /^T[DH]$/.test(c.tagName)))
    const filled = rows.filter((r) => r.length), width = Math.max(0, ...filled.map((r) => r.length))
    const cellTexts = filled.flat().map((c) => squash(c.textContent || ''))
    const isData = width > 1 && filled.length > 1 && cellTexts.every((t) => t.length < 320) && cellTexts.filter((t) => t).length >= cellTexts.length * 0.35 && !element.querySelector('table, iframe, h1, h2, h3')
    if (!isData) { filled.flat().forEach((cell) => walk(cell, out)); return }
    const hasHead = Boolean(element.querySelector('th'))
    let data = filled.map((row, r) => row.map((cell): Cell => {
      const inner: Block[] = []
      walk(cell, inner)
      const inline: Inline[] = []
      let picture: Image | undefined
      for (const block of inner) {
        if (block.type === 'image') picture ||= block.image
        else if (block.type === 'list') block.items.forEach((i) => { if (inline.length) inline.push({ br: true }); inline.push(...i.inline) })
        else if ('inline' in block) { if (inline.length) inline.push({ br: true }); inline.push(...block.inline) }
      }
      const header = cell.tagName === 'TH' || !hasHead && r === 0
      const value = clean(inline)
      return { header, inline: header ? plainHeading(value).map((x) => (isText(x) ? { ...x, text: tidyHeader(x.text) } : x)) : value, image: picture }
    }))
    const empty = (c?: Cell) => !c || !textOf(c.inline).trim() && !c.image
    const keep = Array.from({ length: width }, (_, i) => data.slice(1).some((r) => !empty(r[i])))
    data = data.map((r) => Array.from({ length: width }, (_, i) => r[i] || { header: false, inline: [] }).filter((_, i) => keep[i])).filter((r) => r.some((c) => !empty(c)))
    // The old schedule tables have rows for courses that were never filled in.
    data = data.filter((r, i) => i === 0 || r.filter((c) => textOf(c.inline).trim()).length > 1)
    if (data.length > 1) out.push({ type: 'table', rows: data })
  }
  const tidyHeader = (value: string) => {
    const text = calmCase(squash(value))
    return ({ 'cost link': 'Fee', 'enroll now': 'Book', theme: '' } as Record<string, string>)[text.toLowerCase()] ?? text
  }

  // Block-editor content already marks its paragraphs; classic content relies on raw newlines.
  const classic = !/<!-- wp:/.test(source) && !/wp-block-/.test(source)
  walk(document.body, blocks)
  blocks = blocks.flatMap(openOutline).map((b): Block => (b.type === 'h' && BULLET.test(textOf(b.inline)) ? { type: 'p', inline: b.inline } : b)).flatMap(bareAddresses)

  blocks = blocks.flatMap((block): Block[] => {
    if (block.type !== 'p') return [block]
    const parts = lines(block.inline)
    const out: Block[] = []
    let rest = parts.map((l) => strip(l, /^\s*["'“]?\s*\/?>\s*/)).filter((l) => l.length && !/^[/"'>\s]*(?:target|rel)=|^↗$/.test(textOf(l)) && !PROMO.test(textOf(l)) && !/^(?:save|share|tweet|pin it)$/i.test(textOf(l)))
    // A pasted address on its own line becomes a player or a short link.
    if (rest.length === 1 && /^https?:\/\/\S+$/.test(textOf(rest[0]))) {
      const url = textOf(rest[0]), found = embedOf(url), target = found ? null : context.link(url)
      if (found) return [found]
      return target ? [{ type: 'p', inline: [{ text: /facebook\.com.*video/.test(url) ? 'Watch the video on Facebook' : target.startsWith('/') ? 'Read more' : new URL(target).hostname.replace(/^www\./, ''), href: target }] }] : []
    }
    // "<strong>Venue</strong><br>Text" is a heading followed by its text.
    if (rest.length > 1 && (allBold(rest[0]) || rest[0].every((x) => isText(x) && x.italic)) && !allBold(rest.slice(1).flat())) {
      const value = squash(textOf(rest[0]))
      if (value.length < 90 && !/[.,]$/.test(value) && !FACT.test(value) && !BULLET.test(value)) { out.push({ type: 'h', level: 3, inline: plainHeading(rest[0]) }); rest = rest.slice(1) }
    }
    const bulleted = rest.filter((l) => BULLET.test(textOf(l))).length
    if (bulleted >= 2 && bulleted >= rest.length - 1) {
      const first = BULLET.test(textOf(rest[0])) ? [] : [rest[0]]
      first.forEach((l) => out.push({ type: 'p', inline: l }))
      out.push({ type: 'list', ordered: false, items: rest.slice(first.length).map((l) => ({ inline: strip(l, BULLET), children: [] })) })
      return out
    }
    const numbered = rest.filter((l) => NUMBER.test(textOf(l))).length
    if (numbered >= 2 && numbered === rest.length && !rest.every(allBold)) { out.push({ type: 'list', ordered: true, start: Number(textOf(rest[0]).match(NUMBER)![1]), items: rest.map((l) => ({ inline: strip(l, NUMBER), children: [] })) }); return out }
    if (rest.length) out.push({ type: 'p', inline: rest.flatMap((l, i) => (i ? [{ br: true } as Inline, ...l] : l)) })
    return out
  })
  // Bold-only short lines were used as headings.
  blocks = blocks.map((block) => {
    if (block.type !== 'p' || !allBold(block.inline) || block.inline.some((x) => !isText(x))) return block
    const value = squash(textOf(block.inline))
    if (value.length < 3 || value.length > 90 || /[.,;!]$/.test(value) && !/\?$/.test(value) || FACT.test(value) || block.inline.some((x) => isText(x) && x.href) || BULLET.test(value)) return block
    return { type: 'h', level: 3, inline: plainHeading(block.inline) } as Block
  })
  // Unformatted section labels ("Registration & Contact") followed by their text.
  blocks = blocks.map((block, i) => {
    if (block.type !== 'p' || block.inline.length !== 1) return block
    const value = squash(textOf(block.inline)), tokens = value.split(' '), next = blocks[i + 1], previous = blocks[i - 1]
    if (tokens.length < 2 || tokens.length > 8 || value.length > 60 || /[.,;:!?)]$|https?:|@|\d{3}/.test(value) || FACT.test(value) || BULLET.test(value) || NUMBER.test(value) || (block.inline[0] as any).href) return block
    const major = tokens.filter((t) => t.length > 3)
    if (!major.length || !major.every((t) => /^[\p{Lu}(]/u.test(t)) || !next || !previous || ['image', 'gallery', 'embed', 'video', 'h'].includes(previous.type)) return block
    if (next.type === 'list' || next.type === 'p' && textOf(next.inline).length > Math.max(60, value.length * 2)) return { type: 'h', level: 3, inline: plainHeading(block.inline) } as Block
    return block
  })
  blocks = rejoin(blocks)
  blocks = groupLists(blocks)
  blocks = rejoin(groupMedia(blocks))
  blocks = tidyHeadings(blocks)
  blocks = moveRequirements(blocks)
  blocks = blocks.filter((b, i) => {
    if (b.type !== 'p') return true
    // "Click on the following link:" with nothing after it, and lines holding only a comma or full stop.
    const next = blocks[i + 1], linked = (x?: Block) => Boolean(x && ('inline' in x && x.inline.some((y) => isText(y) && y.href) || x.type === 'embed' || x.type === 'video'))
    if (!linked(b) && !linked(next)) {
      const text = textOf(b.inline), kept = text.replace(/(?:[^.!?\n]*\bclick on the following link\b[^.!?\n]*:?\s*)+$/i, '')
      if (kept !== text) { let room = kept.trimEnd().length; b.inline = clean(b.inline.flatMap((x): Inline[] => { if (!isText(x)) { const keep = room > 0; room -= 1; return keep ? [x] : [] } const part = x.text.slice(0, Math.max(0, room)); room -= x.text.length; return part ? [{ ...x, text: part }] : [] })) }
    }
    return /[\p{L}\p{N}]/u.test(textOf(b.inline))
  }).map((b): Block => (b.type === 'p' && /^[.,;]\s+\S/.test(textOf(b.inline)) ? { type: 'p', inline: strip(b.inline, /^[.,;]\s+/) } : b))
  // A closing line set as a heading has nothing to introduce.
  const end = blocks[blocks.length - 1]
  if (end?.type === 'h') blocks[blocks.length - 1] = { type: 'p', inline: end.inline.map((x) => (isText(x) ? { ...x, bold: true } : x)) }
  return { blocks: blocks.map(tidyList).map(unbold).map(polish).flatMap(nameLinks).flatMap(splitWall), dropped }

  /** An address or video code typed on its own line becomes a link or a player. */
  function bareAddresses(block: Block): Block[] {
    if (block.type !== 'p') return [block]
    const parts = lines(block.inline)
    if (!parts.some((l) => /^(?:\/[\w-]\S*|(?=\S*\d)(?=\S*[a-z])(?=\S*[A-Z])[\w-]{11})$/.test(textOf(l)))) return [block]
    const out: Block[] = []
    for (const line of parts) {
      const value = textOf(line), last = out[out.length - 1]
      let inline = line
      if (/^(?=\S*\d)(?=\S*[a-z])(?=\S*[A-Z])[\w-]{11}$/.test(value)) { out.push({ type: 'embed', provider: 'youtube', id: value }); continue }
      if (/^\/[\w-]\S*$/.test(value)) {
        if (/\.(?:mp4|webm|mov)$/i.test(value)) { const src = context.image(value); if (src) out.push({ type: 'video', src }); else dropped.images.push(value); continue }
        const target = context.link(value)
        if (!target) continue
        inline = [{ text: target, href: target }]
      }
      if (last?.type === 'p' && inline === line) last.inline.push({ br: true }, ...inline); else out.push({ type: 'p', inline: [...inline] })
    }
    return out
  }
  /** A whole page pasted into one list item, or an outline typed with line breaks, becomes headings, text and lists. */
  function openOutline(block: Block): Block[] {
    if (block.type === 'list') {
      if (!block.items.some((i) => lines(i.inline).length >= 8 && lines(i.inline).filter((l) => isShouting(textOf(l))).length >= 2)) return [block]
      return block.items.flatMap((i): Block[] => [...outline(lines(i.inline)), ...i.children])
    }
    if (block.type !== 'p') return [block]
    const parts = lines(block.inline)
    const marked = parts.filter((l) => OUTLINE_NUMBER.test(textOf(l))).length
    return parts.length >= 6 && marked >= 3 && marked < parts.length || parts.length >= 6 && marked === parts.length && !NUMBER.test(textOf(parts[0])) ? outline(parts) : [block]
  }
  function outline(parts: Inline[][]): Block[] {
    const out: Block[] = []
    const item = (ordered: boolean, inline: Inline[], start?: number) => {
      const last = out[out.length - 1]
      if (last?.type === 'list' && last.ordered === ordered && (!ordered || start !== 1)) last.items.push({ inline, children: [] })
      else out.push({ type: 'list', ordered, start, items: [{ inline, children: [] }] })
    }
    for (const line of parts) {
      const value = squash(textOf(line))
      if (BOOKING.test(value)) continue
      const number = value.match(OUTLINE_NUMBER)
      if (number) item(true, strip(line, OUTLINE_NUMBER), Number(number[1]))
      else if (/^\s*[-–]\S/.test(value) || BULLET.test(value)) item(false, strip(line, /^\s*(?:[-–]|[•●▪◦‣⁃·*])\s*/u))
      else if (/^[A-H]\.\s/.test(value) && value.length < 80) out.push({ type: 'h', level: 3, inline: plainHeading(line) })
      else if (isShouting(value) && value.length < 70) out.push({ type: 'h', level: 2, inline: plainHeading(line) })
      else out.push({ type: 'p', inline: line })
    }
    return out
  }
  /** Sentences that were split by a picture or a stray blank line are put back together. */
  function rejoin(input: Block[]): Block[] {
    const out: Block[] = []
    for (const block of input) {
      let at = out.length - 1
      while (at >= 0 && ['image', 'gallery'].includes(out[at].type)) at--
      const open = out[at]
      if (block.type === 'p' && open?.type === 'p' && /^(?:\p{Ll}{2}|[a-z]\s)/u.test(textOf(block.inline).trim()) && /[\p{Ll},]\s*$/u.test(textOf(open.inline)) && textOf(open.inline).length > 40) {
        const joined: Block = { type: 'p', inline: clean([...open.inline, ...(/^[b-z]\s/.test(textOf(block.inline).trim()) ? [] : [{ text: ' ' }]), ...block.inline]) }
        out.splice(at, 1); out.push(joined)
      } else out.push(block)
    }
    return out
  }
  function groupLists(input: Block[]): Block[] {
    const out: Block[] = []
    for (let i = 0; i < input.length; i++) {
      const run = (test: (b: Block) => boolean) => { let j = i; while (j < input.length && test(input[j])) j++; return input.slice(i, j) as Array<Extract<Block, { type: 'p' }>> }
      const bullets = run((b) => b.type === 'p' && BULLET.test(textOf(b.inline)))
      if (bullets.length > 1) { out.push({ type: 'list', ordered: false, items: bullets.map((b) => ({ inline: strip(b.inline, BULLET), children: [] })) }); i += bullets.length - 1; continue }
      const numbers = run((b) => b.type === 'p' && NUMBER.test(textOf(b.inline)))
      if (numbers.length > 1) { out.push({ type: 'list', ordered: true, start: Number(textOf(numbers[0].inline).match(NUMBER)![1]), items: numbers.map((b) => ({ inline: strip(b.inline, NUMBER), children: [] })) }); i += numbers.length - 1; continue }
      const block = input[i], previous = out[out.length - 1]
      // Three or more short lines straight under a heading read as a list.
      if (block.type === 'p' && (previous?.type === 'h' || previous?.type === 'p' && /:\s*$/.test(textOf(previous.inline)))) {
        const parts = lines(block.inline)
        if (parts.length >= 3 && parts.every((l) => { const t = textOf(l); return t.length < 260 && !/^[^:]{2,18}:/.test(t) && !/^(?:http|www\.|\+?\d{3})/.test(t) }) && parts.filter((l) => textOf(l).length < 190).length >= parts.length * 0.7) { out.push({ type: 'list', ordered: false, items: parts.map((l) => ({ inline: l, children: [] })) }); continue }
      }
      // Long lines separated by single breaks are paragraphs; short ones (addresses, contacts) stay together.
      if (block.type === 'p') { const parts = lines(block.inline); if (parts.length > 1 && parts.some((l) => textOf(l).length > 90)) {
        const joined: Inline[][] = []
        for (const l of parts) { const last = joined[joined.length - 1]; if (last && /[\p{Ll},]\s*$/u.test(textOf(last)) && /^\p{Ll}{2}/u.test(textOf(l).trim())) joined[joined.length - 1] = clean([...last, { text: ' ' }, ...l]); else joined.push(l) }
        joined.forEach((l) => out.push({ type: 'p', inline: l })); continue
      } }
      if (block.type === 'p' && BULLET.test(textOf(block.inline)) && !/^\s*[-–*]/.test(textOf(block.inline))) { out.push({ type: 'p', inline: strip(block.inline, BULLET) }); continue }
      if (block.type === 'list' && previous?.type === 'list' && previous.ordered === block.ordered && !block.ordered && previous.items.length === 1 && !previous.items[0].children.length) { previous.items.push(...block.items); continue }
      out.push(block)
    }
    return out
  }
  function groupMedia(input: Block[]): Block[] {
    // Resized or edited copies of one photo count as the same photo.
    const base = (src: string) => src.replace(/(?:-e\d{10,13}|-\d{2,4}x\d{2,4})+(?=\.\w+$)/, '')
    const seen = new Set<string>(context.featured ? [base(context.featured)] : [])
    const out: Block[] = []
    for (const block of input) {
      if (block.type === 'image') {
        if (seen.has(base(block.image.src))) continue
        seen.add(base(block.image.src))
        const last = out[out.length - 1]
        if (last?.type === 'gallery') last.images.push(block.image)
        else if (last?.type === 'image') out[out.length - 1] = { type: 'gallery', images: [last.image, block.image] }
        else out.push({ ...block, image: { ...block.image } })
      } else if (block.type === 'gallery') {
        const images = block.images.filter((x) => !seen.has(base(x.src)) && seen.add(base(x.src)))
        const last = out[out.length - 1]
        if (last?.type === 'gallery') last.images.push(...images)
        else if (images.length > 1) out.push({ type: 'gallery', images })
        else if (images.length) out.push({ type: 'image', image: images[0] })
      } else if (block.type === 'embed' || block.type === 'video') {
        const id = block.type === 'embed' ? block.id : block.src
        if (!seen.has(id)) { seen.add(id); out.push(block) }
      } else {
        // An italic line directly after a picture was its caption.
        const last = out[out.length - 1]
        if (block.type === 'p' && last?.type === 'image' && !last.image.caption && block.inline.every((x) => isText(x) && x.italic && !x.href) && textOf(block.inline).length < 180) { last.image.caption = squash(textOf(block.inline)); continue }
        out.push(block)
      }
    }
    return out
  }
  function tidyHeadings(input: Block[]): Block[] {
    const seen = new Set<string>()
    let out: Block[] = []
    for (const block of input) {
      if (block.type === 'h') {
        block.inline = strip(block.inline, /^\s*["'“]?\s*\/?>\s*/)
        const value = squash(textOf(block.inline)), id = key(value)
        if (PROMO.test(value) || BOOKING.test(value)) continue
        if (!id || id.length < 2) continue
        // Page title repeated inside the copy.
        if (id === key(context.title) || out.length < 3 && id.length > 14 && key(context.title).startsWith(id)) continue
        block.inline = block.inline.map((x) => (isText(x) ? { ...x, text: x.text } : x))
        const only = block.inline.length === 1 && isText(block.inline[0]) ? block.inline[0] : null
        if (only) only.text = calmCase(only.text).replace(/\s*[:–-]+\s*$/, '').replace(/!{2,}/g, '!')
        else if (isShouting(value)) block.inline = block.inline.map((x) => (isText(x) ? { ...x, text: calmCase(x.text) } : x))
      }
      if (block.type === 'p' && BOOKING.test(squash(textOf(block.inline)))) continue
      if (block.type === 'table') { const id = key(blockText(block)); if (seen.has(id)) continue; seen.add(id) }
      // The same promotion line was pasted between every section.
      if ((block.type === 'p' || block.type === 'h') && FACT.test(textOf(block.inline)) || block.type === 'p' && /\bKES\b|discount|offer/i.test(textOf(block.inline)) && textOf(block.inline).length < 120) {
        const id = key(blockText(block))
        if (seen.has(id)) continue
        seen.add(id)
      }
      if (block.type === 'p' && isShouting(textOf(block.inline)) && textOf(block.inline).length > 12) block.inline = block.inline.map((x) => (isText(x) ? { ...x, text: calmCase(x.text) } : x))
      out.push(block)
    }
    // Drop headings that introduce nothing.
    out = out.filter((block, i) => block.type !== 'h' || i < out.length - 1)
    for (let i = out.length - 2; i >= 0; i--) {
      const block = out[i], next = out[i + 1]
      if (block.type === 'h' && next?.type === 'h' && next.level <= block.level) { if (textOf(block.inline).length > 60) out[i] = { type: 'p', inline: block.inline }; else if (next.level === block.level) next.level = Math.min(4, next.level + 1) }
    }
    // Re-base levels: sections start at h2 and never skip a level.
    const used = [...new Set(out.filter((b) => b.type === 'h').map((b) => (b as any).level as number))].sort()
    const map = new Map(used.map((level, i) => [level, Math.min(4, i + 2)]))
    out.forEach((b) => { if (b.type === 'h') b.level = map.get(b.level)! })
    // Numbered sections are siblings whatever tag each one was given.
    const numbered = out.filter((b) => b.type === 'h' && /^\d{1,2}[.)]\s/.test(textOf(b.inline))) as any[]
    if (numbered.length > 2) { const level = Math.min(...numbered.map((b) => b.level)); numbered.forEach((b) => { b.level = level }) }
    let previous = 1
    out.forEach((b) => { if (b.type === 'h') { b.level = Math.min(b.level, previous + 1); previous = b.level } })
    return out
  }
  /** Joining requirements were pasted above the course description in a layout table; they belong at the end. */
  function moveRequirements(input: Block[]): Block[] {
    const body: Block[] = [], sets: Inline[][][] = []
    for (let i = 0; i < input.length; i++) {
      const block = input[i]
      const title = (block.type === 'p' || block.type === 'h') && REQUIREMENTS.test(squash(textOf(block.inline)))
      if (!title && !(i < 4 && isRequirement(block))) { body.push(block); continue }
      const found: Inline[][] = [], kept: Block[] = []
      let j = title ? i + 1 : i
      // Photos placed beside the notice stay where they are.
      for (; j < input.length; j++) {
        const next = input[j]
        if (['image', 'gallery', 'video', 'embed'].includes(next.type)) kept.push(next)
        else if ('inline' in next && /^(?:as a trainee|book now)\s*:?$/i.test(squash(textOf(next.inline)))) continue
        else if (isRequirement(next)) { if (next.type === 'list') next.items.forEach((x) => found.push(x.inline)); else if ('inline' in next) found.push(...lines(next.inline)) }
        else break
      }
      body.push(...kept)
      if (found.length) sets.push(found.map((x) => strip(x, /^\s*\d{1,2}[.)]\s*/)))
      i = j - 1
    }
    if (!sets.length) return body
    return [...body, { type: 'h', level: 2, inline: [{ text: 'Requirements to join as a trainee' }] }, ...sets.map((items): List => ({ type: 'list', ordered: true, items: mend(items).map((inline) => ({ inline, children: [] })) }))]
  }
  function isRequirement(block: Block) {
    const text = blockText(block)
    return (block.type === 'list' || block.type === 'p' || block.type === 'h') && text.length < 900 && /specific qualifications|full fee payment|^\s*(?:\d[.)]\s*)?ability to attend|minimum qualification is|proof of basic electrical|^\s*science subject, or/i.test(text)
  }
  /** The end of the first requirement had slipped to the end of the third: "…and at least one" / "… sessions. Science subject, or…". */
  function mend(items: Inline[][]): Inline[][] {
    const open = items.findIndex((x) => /at least one\s*$/i.test(textOf(x)))
    const from = items.findIndex((x, i) => i !== open && /(?:^|[.]\s*)science subject, or/i.test(textOf(x)))
    if (open < 0 || from < 0) return items
    const text = textOf(items[from]), at = text.search(/science subject, or/i)
    const result = items.map((x) => x)
    result[open] = [{ text: `${textOf(items[open]).trim()} ${text.charAt(at).toLowerCase()}${text.slice(at + 1)}` }]
    result[from] = clean([{ text: text.slice(0, at) }])
    return result.filter((x) => x.length)
  }
  /** Sentences that ran together, raw slugs used as headings, and colons left on headings. */
  function polish(block: Block): Block {
    if (!('inline' in block)) return block
    const inline = block.inline.map((x, i, all) => {
      const before = all[i - 1]
      return isText(x) && before && isText(before) && /\p{Ll}{2}[.!?]$/u.test(before.text) && /^\p{Lu}/u.test(x.text) ? { ...x, text: ' ' + x.text } : x
    })
    if (block.type !== 'h') return { ...block, inline }
    const value = textOf(inline).trim()
    if (/^[a-z0-9]+(?:-[a-z0-9]+){3,}$/i.test(value)) { const words = value.replace(/^yr-?\d{4}-/i, '').replace(/-/g, ' '); return { ...block, inline: [{ ...(inline[0] as any), text: words.charAt(0).toUpperCase() + words.slice(1) }] } }
    const last = inline[inline.length - 1]
    if (last && isText(last)) inline[inline.length - 1] = { ...last, text: last.text.replace(/\s*:\s*$/, '') }
    return { ...block, inline }
  }
  /** Pasted addresses become a player or a readable link. */
  function nameLinks(block: Block): Block[] {
    if (block.type !== 'p') return [block]
    const only = squash(textOf(block.inline)), found = /^https?:\/\/\S+$/.test(only) ? embedOf(only) : null
    if (found) return [found]
    return [{ ...block, inline: block.inline.map((x) => (isText(x) && x.href && /^https?:\/\/\S+$/.test(x.text.trim()) && x.text.trim().length > 40 ? { ...x, text: /facebook\.com.*video/.test(x.text) ? 'Watch the video on Facebook' : /facebook\.com/.test(x.text) ? 'Kenvision on Facebook' : new URL(x.text.trim()).hostname.replace(/^www\./, '') } : x)).flatMap((x, i, all) => (i && isText(x) && x.href && isText(all[i - 1]) && (all[i - 1] as any).href && (all[i - 1] as any).href !== x.href ? [{ text: '  ·  ' }, x] : [x])) }]
  }
  /** Screen-filling paragraphs are divided between sentences; no words change. */
  function splitWall(block: Block): Block[] {
    if (block.type !== 'p' || textOf(block.inline).length < 850) return [block]
    const out: Block[] = []
    let current: Inline[] = [], size = 0
    for (const part of block.inline) {
      if (!isText(part)) { current.push(part); continue }
      for (const sentence of part.text.replace(/(\p{Ll}{2}[.!?])(?=\p{Lu}\p{Ll}|\p{Lu}{3})/gu, '$1 ').split(/(?<=\p{Ll}[.!?]\s)(?=\p{Lu})/u)) {
        if (size > 420 && /[.!?]\s*$/.test(textOf(current))) { out.push({ type: 'p', inline: clean(current) }); current = []; size = 0 }
        current.push({ ...part, text: sentence }); size += sentence.length
      }
    }
    if (current.length) out.push({ type: 'p', inline: clean(current) })
    return out
  }
  /** Markers typed by hand inside real list items: "3. 3. Safety", "-Module 4", "one• two". */
  function tidyList<T extends Block>(block: T): T {
    if (block.type !== 'list') return block
    const items = block.items.flatMap((item) => {
      const children = item.children.map(tidyList)
      let inline = item.inline.map((x) => ({ ...x })) as Inline[]
      // The marker may be split over several differently formatted runs.
      let marker = (textOf(inline).match(block.ordered ? /^\s*\d{1,2}[.)]\s*(?=\p{L})/u : /^\s*[-–•]\s*(?=\p{L})/u)?.[0] || '').length
      for (const x of inline) { if (!marker || !isText(x)) break; const cut = Math.min(marker, x.text.length); x.text = x.text.slice(cut); marker -= cut }
      inline = clean(inline)
      const only = inline.length === 1 && isText(inline[0]) && !inline[0].href ? inline[0] : null
      const parts = only ? only.text.split(/\s*[•●▪]\s*/).filter(Boolean) : []
      return parts.length > 1 ? parts.map((text, i) => ({ inline: [{ ...only!, text }], children: i === parts.length - 1 ? children : [] })) : [{ inline, children }]
    })
    return { ...block, items }
  }
  /** Whole paragraphs or list items in bold carry no emphasis. */
  function unbold(block: Block): Block {
    if (block.type === 'p' && allBold(block.inline) && textOf(block.inline).length > 140) return { ...block, inline: clean(block.inline.map((x) => (isText(x) ? { ...x, bold: undefined } : x))) }
    if (block.type === 'list' && block.items.length > 2 && block.items.every((i) => allBold(i.inline) && !i.children.length)) return { ...block, items: block.items.map((i) => ({ ...i, inline: clean(i.inline.map((x) => (isText(x) ? { ...x, bold: undefined } : x))) })) }
    return block
  }
}

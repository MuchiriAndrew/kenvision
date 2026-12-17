/** Block list → Payload rich text, and Payload rich text → the HTML the website shows. */
import type { Block, Cell, Image, Inline, List } from './normalize'

const base = { version: 1, format: '' as const, indent: 0, direction: 'ltr' as const }
const textNode = (text: string, format = 0) => ({ type: 'text', version: 1, text, format, detail: 0, mode: 'normal', style: '' })
const objectId = () => [...crypto.getRandomValues(new Uint8Array(12))].map((x) => x.toString(16).padStart(2, '0')).join('')

export function toLexical(blocks: Block[], mediaId: (src: string) => number | undefined) {
  const inline = (nodes: Inline[]): any[] => {
    const out: any[] = []
    for (const node of nodes) {
      if (!('text' in node)) { out.push({ type: 'linebreak', version: 1 }); continue }
      const text = textNode(node.text, (node.bold ? 1 : 0) | (node.italic ? 2 : 0))
      if (!node.href) { out.push(text); continue }
      const last = out[out.length - 1]
      if (last?.type === 'link' && last.fields.url === node.href) last.children.push(text)
      else out.push({ ...base, type: 'link', version: 3, id: objectId(), fields: { linkType: 'custom', url: node.href, newTab: /^https?:/.test(node.href) }, children: [text] })
    }
    return out
  }
  const paragraph = (children: any[]) => ({ ...base, type: 'paragraph', textFormat: 0, textStyle: '', children })
  const upload = (image: Image) => {
    const id = mediaId(image.src)
    return id ? { type: 'upload', version: 3, format: '', id: objectId(), relationTo: 'media', value: id, fields: { caption: image.caption || null, align: image.align || 'center', small: Boolean(image.width && image.width < 260) } } : null
  }
  const list = (value: List, indent = 0): any => {
    const children: any[] = []
    let count = value.start || 1
    for (const item of value.items) {
      children.push({ ...base, type: 'listitem', indent, value: count++, children: inline(item.inline) })
      for (const child of item.children) children.push({ ...base, type: 'listitem', indent, value: count, children: [list(child, indent + 1)] })
    }
    return { ...base, type: 'list', listType: value.ordered ? 'number' : 'bullet', tag: value.ordered ? 'ol' : 'ul', start: value.start || 1, children }
  }
  const cell = (value: Cell) => {
    const picture = value.image && upload(value.image), content = inline(value.inline)
    return { ...base, type: 'tablecell', backgroundColor: null, colSpan: 1, rowSpan: 1, headerState: value.header ? 1 : 0, children: [...(picture ? [picture] : []), ...(content.length || !picture ? [paragraph(content)] : [])] }
  }
  const block = (fields: Record<string, unknown>) => ({ type: 'block', version: 2, format: '', fields: { id: objectId(), blockName: '', ...fields } })
  const children = blocks.flatMap((b): any[] => {
    switch (b.type) {
      case 'p': return [paragraph(inline(b.inline))]
      case 'h': return [{ ...base, type: 'heading', tag: `h${b.level}`, children: inline(b.inline) }]
      case 'quote': return [{ ...base, type: 'quote', children: inline(b.inline) }]
      case 'list': return [list(b)]
      case 'image': { const node = upload(b.image); return node ? [node] : [] }
      case 'gallery': { const images = b.images.map((x) => ({ id: objectId(), image: mediaId(x.src), caption: x.caption || null })).filter((x) => x.image); return images.length ? [block({ blockType: 'gallery', images })] : [] }
      case 'video': { const id = mediaId(b.src); return id ? [block({ blockType: 'videoFile', file: id })] : [] }
      case 'embed': return [block({ blockType: 'videoEmbed', url: b.provider === 'youtube' ? `https://www.youtube.com/watch?v=${b.id}` : `https://vimeo.com/${b.id}` })]
      case 'table': return [{ ...base, type: 'table', colWidths: [], children: b.rows.map((row) => ({ ...base, type: 'tablerow', children: row.map(cell) })) }]
    }
  })
  return { root: { ...base, type: 'root', children: children.length ? children : [paragraph([])] } }
}

const escape = (value: unknown) => String(value ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const relationId = (value: any) => Number(value && typeof value === 'object' ? value.id : value) || undefined
export const slugify = (value: string) => value.toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '').slice(0, 70)

/** Every media document the rich text refers to, so the caller can load them in one query. */
export function mediaIds(state: any): number[] {
  const ids = new Set<number>()
  const visit = (node: any) => {
    if (node?.type === 'upload') ids.add(relationId(node.value)!)
    if (node?.type === 'block') { (node.fields.images || []).forEach((x: any) => ids.add(relationId(x.image)!)); if (node.fields.file) ids.add(relationId(node.fields.file)!) }
    node?.children?.forEach(visit)
  }
  visit(state?.root)
  ids.delete(undefined as any)
  return [...ids]
}
export function lexicalToHtml(state: any, documents: Map<number, any>): string {
  // File addresses are stored without the CMS domain, so pages survive a change of domain.
  const local = (url?: string) => url?.replace(/^https?:\/\/[^/]+(?=\/api\/media\/)/, '')
  const media = new Map([...documents].map(([id, doc]) => [id, { ...doc, url: local(doc.url), sizes: Object.fromEntries(Object.entries(doc.sizes || {}).map(([name, size]: any) => [name, { ...size, url: local(size?.url) }])) }]))
  const used = new Map<string, number>()
  const plain = (node: any): string => node.text ?? (node.type === 'linebreak' ? ' ' : (node.children || []).map(plain).join(''))
  const picture = (doc: any, sizes: string, alt = '') => {
    if (!doc?.url) return ''
    // Only uncropped renditions are used: cropping cut people off in workshop photos.
    const candidates = ['small', 'content'].map((name) => doc.sizes?.[name]).filter((x) => x?.url && x.width)
    const best = candidates[candidates.length - 1] || doc
    const srcset = candidates.length > 1 ? ` srcset="${escape(candidates.map((x) => `${x.url} ${x.width}w`).join(', '))}" sizes="${sizes}"` : ''
    // Camera and phone file names say nothing to a screen reader.
    const described = alt || (/\p{L}{3,}[\s\S]*\s\p{L}{3,}/u.test(doc.alt || '') && !/^(?:img|sam|dsc|vid|whatsapp image|screenshot)[\s_\d-]/i.test(doc.alt) ? doc.alt : '')
    return `<img src="${escape(best.url)}" alt="${escape(described)}" width="${best.width || ''}" height="${best.height || ''}" loading="lazy"${srcset}>`
  }
  const figure = (doc: any, caption: string | null, className: string, sizes: string) => doc?.url ? `<figure class="${className}">${picture(doc, sizes, caption || '')}${caption ? `<figcaption>${escape(caption)}</figcaption>` : ''}</figure>` : ''
  const all = (nodes: any[] = [], context = '') => nodes.map((n) => render(n, context)).join('')
  const render = (node: any, context = ''): string => {
    switch (node.type) {
      case 'text': { let out = escape(node.text); if (node.format & 16) out = `<code>${out}</code>`; if (node.format & 8) out = `<u>${out}</u>`; if (node.format & 4) out = `<s>${out}</s>`; if (node.format & 2) out = `<em>${out}</em>`; if (node.format & 1) out = `<strong>${out}</strong>`; return out }
      case 'linebreak': return '<br>'
      case 'tab': return ' '
      case 'paragraph': { const inner = all(node.children); return inner.trim() ? `<p>${inner}</p>` : '' }
      case 'heading': { const text = plain(node), slug = slugify(text) || 'section', seen = used.get(slug) || 0; used.set(slug, seen + 1); const tag = node.tag === 'h1' ? 'h2' : node.tag; return text.trim() ? `<${tag} id="${seen ? `${slug}-${seen + 1}` : slug}">${all(node.children)}</${tag}>` : '' }
      case 'quote': return `<blockquote><p>${all(node.children)}</p></blockquote>`
      case 'horizontalrule': return '<hr>'
      case 'link': case 'autolink': {
        const doc = node.fields?.doc?.value, url = node.fields?.linkType === 'internal' ? (doc?.path || (doc?.slug ? `/${doc.slug}` : '')) : node.fields?.url
        const inner = all(node.children)
        return url ? `<a href="${escape(url)}"${node.fields?.newTab ? ' target="_blank" rel="noopener noreferrer"' : ''}>${inner}</a>` : inner
      }
      case 'list': {
        // Rich text keeps nested lists in their own item; put them back inside the item they belong to.
        const items: string[] = []
        for (const item of node.children || []) {
          const nested = item.children?.length && item.children.every((c: any) => c.type === 'list')
          if (nested && items.length) items[items.length - 1] += all(item.children)
          else items.push(all(item.children))
        }
        return `<${node.tag}${node.tag === 'ol' && node.start > 1 ? ` start="${Number(node.start)}"` : ''}>${items.map((x) => `<li>${x}</li>`).join('')}</${node.tag}>`
      }
      case 'upload': {
        const doc = media.get(relationId(node.value)!), caption = node.fields?.caption || null
        if (context === 'cell') return doc?.url ? picture({ ...doc, url: doc.sizes?.thumb?.url || doc.url }, '96px') : ''
        if (doc && !String(doc.mimeType).startsWith('image/')) return `<p><a href="${escape(doc.url)}">${escape(caption || doc.filename)}</a></p>`
        const shape = doc && doc.height > doc.width * 1.05 ? ' is-portrait' : ''
        return figure(doc, caption, `media media-${node.fields?.align || 'center'}${shape}${node.fields?.small ? ' is-small' : ''}`, '(max-width: 800px) 100vw, 760px')
      }
      case 'block': {
        const fields = node.fields || {}
        if (fields.blockType === 'gallery') { const images = (fields.images || []).map((x: any) => figure(media.get(relationId(x.image)!), x.caption, 'gallery-item', '(max-width: 600px) 50vw, 360px')).filter(Boolean); return images.length ? `<div class="gallery gallery-${Math.min(images.length, 4)}">${images.join('')}</div>` : '' }
        if (fields.blockType === 'videoFile') { const doc = media.get(relationId(fields.file)!); return doc?.url ? `<figure class="video"><video controls preload="metadata" src="${escape(doc.url)}"></video>${fields.caption ? `<figcaption>${escape(fields.caption)}</figcaption>` : ''}</figure>` : '' }
        if (fields.blockType === 'videoEmbed') {
          const url = String(fields.url || ''), youtube = url.match(/(?:v=|youtu\.be\/|embed\/|shorts\/)([\w-]{11})/)?.[1], vimeo = url.match(/vimeo\.com\/(?:video\/)?(\d+)/)?.[1]
          const src = youtube ? `https://www.youtube-nocookie.com/embed/${youtube}` : vimeo ? `https://player.vimeo.com/video/${vimeo}` : ''
          return src ? `<figure class="video"><iframe title="${escape(fields.caption || 'Kenvision training video')}" src="${src}" loading="lazy" allowfullscreen></iframe>${fields.caption ? `<figcaption>${escape(fields.caption)}</figcaption>` : ''}</figure>` : ''
        }
        return ''
      }
      case 'table': {
        const rows: any[] = node.children || [], head = rows[0]?.children?.every((c: any) => c.headerState > 0) ? rows[0] : null
        const labels = head ? head.children.map((c: any) => plain(c).trim()) : []
        const cells = (row: any, tag?: string) => row.children.map((c: any, i: number) => { const name = tag || (c.headerState > 0 ? 'th' : 'td'); return `<${name}${name === 'td' && labels[i] ? ` data-label="${escape(labels[i])}"` : ''}${c.colSpan > 1 ? ` colspan="${c.colSpan}"` : ''}${c.rowSpan > 1 ? ` rowspan="${c.rowSpan}"` : ''}>${all(c.children, 'cell').replace(/^<p>([\s\S]*)<\/p>$/, (m, x) => (x.includes('<p>') ? m : x))}</${name}>` }).join('')
        return `<div class="table-scroll" tabindex="0" role="region" aria-label="Table, scroll sideways for more columns"><table>${head ? `<thead><tr>${cells(head, 'th')}</tr></thead>` : ''}<tbody>${rows.slice(head ? 1 : 0).map((r) => `<tr>${cells(r)}</tr>`).join('')}</tbody></table></div>`
      }
      default: return all(node.children)
    }
  }
  return all(state?.root?.children)
}

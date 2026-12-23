/** Plain paragraphs to and from the editor's own format. */
export const richToText = (value: any): string => {
  const words = (node: any): string =>
    node.type === 'linebreak' ? '\n' : typeof node.text === 'string' ? node.text : (node.children || []).map(words).join('')
  return (value?.root?.children || []).map(words).join('\n\n').trim()
}
export const textToRich = (text: string) => {
  const paragraphs = text.trim().split(/\n{2,}/).filter(Boolean)
  if (!paragraphs.length) return null
  const shared = { direction: 'ltr' as const, format: '' as const, indent: 0, version: 1 }
  return {
    root: {
      ...shared,
      type: 'root',
      children: paragraphs.map((paragraph) => ({
        ...shared,
        type: 'paragraph',
        textFormat: 0,
        children: paragraph.split('\n').flatMap((line, index) => [
          ...(index ? [{ type: 'linebreak', version: 1 }] : []),
          { type: 'text', text: line, detail: 0, format: 0, mode: 'normal', style: '', version: 1 },
        ]),
      })),
    },
  }
}

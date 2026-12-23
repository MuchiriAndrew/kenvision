/** The website's menus, as `menuConfiguration` in the settings holds them. Every tab edits this one copy. */
export type MenuItem = {
  label: string
  href?: string
  kind?: string
  children?: MenuItem[]
  foot?: { label: string; href: string }[]
}
export type MenuConfiguration = {
  nav?: MenuItem[]
  cta?: { label?: string; href?: string }
  top?: { map?: string; email?: string; phone?: string; social?: [string, string][] }
  footer?: { label: string; url: string }[]
  videos?: [string, string][]
  products?: [string, string][]
  address?: string
}
/** Pages on this site, whole web links, and email or phone links. Never a script. */
export const safeLink = (value: unknown) =>
  typeof value === 'string' &&
  (value === '' || value === '#' || /^(\/(?!\/)|https?:\/\/|mailto:|tel:|#)/i.test(value)) &&
  !/[\s\\]/.test(value.trim())

/** What is wrong with a menu, in words staff can act on. The website depends on this shape. */
export const menuProblem = (value: unknown): string | undefined => {
  if (value == null) return undefined
  if (typeof value !== 'object' || Array.isArray(value)) return 'The code must start with { and end with }'
  const menu = value as any
  const items = (list: any, depth: number): string | undefined => {
    if (list == null) return undefined
    if (!Array.isArray(list)) return 'Each list of menu items must be inside [ and ]'
    if (depth > 3 && list.length) return 'The menu can only be three levels deep'
    for (const item of list) {
      if (!item || typeof item.label !== 'string' || !item.label.trim()) return 'Every menu item needs a name'
      if (!safeLink(item.href ?? '')) return `Check the link of “${item.label}”. Start it with / or https://`
      for (const foot of item.foot || [])
        if (!foot?.label || !safeLink(foot.href)) return `Check the links at the bottom of “${item.label}”`
      const problem = items(item.children, depth + 1)
      if (problem) return problem
    }
  }
  const pairs = (list: any, name: string) =>
    list == null ||
    (Array.isArray(list) &&
      list.every((pair) => Array.isArray(pair) && typeof pair[0] === 'string' && pair[0] && safeLink(pair[1])))
      ? undefined
      : `Check the links under ${name}`
  if (menu.nav != null && !Array.isArray(menu.nav)) return 'Each list of menu items must be inside [ and ]'
  return (
    items(menu.nav, 1) ||
    (menu.cta && !safeLink(menu.cta.href ?? '') ? 'Check the page the menu button opens' : undefined) ||
    (menu.top != null && (typeof menu.top !== 'object' || Array.isArray(menu.top)) ? 'Check the part called top' : undefined) ||
    pairs(menu.top?.social, 'Social') ||
    pairs(menu.videos, 'Training videos') ||
    pairs(menu.products, 'Featured courses') ||
    (menu.footer != null &&
    !(Array.isArray(menu.footer) && menu.footer.every((x: any) => x?.label && safeLink(x.url)))
      ? 'Check the links under Explore Kenvision'
      : undefined)
  )
}

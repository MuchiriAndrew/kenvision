/** Public media from the supplied Make export, resolved through the CMS. */
export default defineEventHandler(async (event): Promise<Record<string, any>> => {
  const params = new URLSearchParams({ 'where[sourceUrl][contains]': 'MjP5EKkNvtpRrMzjFl7jil#asset=', limit: '100', depth: '0' })
  const result = await publicCms(event, `/api/media?${params}`)
  return Object.fromEntries((result.docs || []).map((media: any) => [decodeURIComponent(new URL(media.sourceUrl).hash.slice(7)), media]))
})

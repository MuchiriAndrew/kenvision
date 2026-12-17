/** The published course page that belongs to an intake, so the booking page can link to the full outline. */
export default defineEventHandler(async (event) => {
  const intake = String(getQuery(event).intake || '')
  if (!/^\d{1,9}$/.test(intake)) throw createError({ statusCode: 400, statusMessage: 'Invalid intake' })
  try { return { path: (await listLegacy(event, { 'where[details.intake][equals]': intake, limit: 1 })).docs?.[0]?.path || null } }
  catch { return { path: null } }
})

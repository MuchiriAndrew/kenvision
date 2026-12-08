export default defineEventHandler(async (event) => {
  const token = getCookie(event, 'kv_session')
  clearPortalSession(event)
  if (token) { try { await $fetch<any>(`${payloadOrigin(event)}/api/users/logout`, { method:'POST', headers:{ authorization:`JWT ${token}`, ...formHeaders(event) } }) } catch {} }
  return { success:true }
})

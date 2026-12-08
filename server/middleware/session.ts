export default defineEventHandler(async (event) => {
  const path = getRequestURL(event).pathname
  if (path === '/portal' || path.startsWith('/portal/')) {
    try {
      const session = await requirePayloadSession(event)
      event.context.user = session.user
    } catch {
      return sendRedirect(event, `/login?next=${encodeURIComponent(path)}`, 302)
    }
  }
  if (path.startsWith('/api/portal/') || path === '/api/auth/me' || path === '/api/auth/change-password') {
    const session = await requirePayloadSession(event)
    event.context.user = session.user
  }
})

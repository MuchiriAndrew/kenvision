import type { PayloadRequest } from 'payload'

/** A small JSON endpoint. Mistakes come back as 400s with a sentence that staff can act on. */
export const actionEndpoint =
  (action: (req: PayloadRequest, body: any) => Promise<any>) => async (req: PayloadRequest) => {
    try {
      const body = req.json ? await req.json().catch(() => ({})) : {}
      return Response.json(await action(req, body || {}))
    } catch (error: any) {
      const status = error.status >= 400 && error.status < 500 ? error.status : 400
      if (!error.status) req.payload.logger.error({ err: error, msg: 'A CMS action failed' })
      // Anything unplanned may name tables or files, which is nobody's business.
      const message = error.status ? error.message : 'That did not work. Try again, or tell the developer.'
      return Response.json({ error: message }, { status })
    }
  }

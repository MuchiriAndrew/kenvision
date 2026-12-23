import { APIError, type PayloadRequest } from 'payload'
import { isStaff } from '../access/roles'
import { validEmail } from './words'
export { validEmail }
export const trustedForm = (req: PayloadRequest) => Boolean(process.env.CMS_FORM_SECRET && req.headers.get('x-kenvision-form-secret') === process.env.CMS_FORM_SECRET)
export const requireTrustedForm = (req:PayloadRequest) => {
 if (isStaff(req.user) || trustedForm(req)) return
 // Local API calls are made by seed/acceptance code with overrideAccess. Public HTTP never skips this guard.
 if (req.payloadAPI === 'local') return
 throw new APIError('Submit this form through the Kenvision website.',403)
}
export const publicText = (value:unknown,max:number) => typeof value==='string'?value.trim().slice(0,max):''
export const safeApplication = (doc:any,settings:any) => ({reference:doc.reference,status:doc.status,intake:doc.intake,paymentInstructions:settings.paymentInstructions||{},name:doc.applicantName,fee:doc.intake?.fee,currency:doc.intake?.currency,tumiziEnabled:Boolean(process.env.TUMIZI_API_KEY),traineeCount:doc.traineeCount||1})

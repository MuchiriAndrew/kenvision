import type { AdminViewServerProps } from 'payload'
import React from 'react'
import { isSuper } from '../../../access/roles'
import { richToText } from '../../../lib/richtext'
import { one } from '../list/Table'
import { Screen } from '../ui/Screen'
import { SettingsForm } from './SettingsForm'

/** STAFF-4: super admins only. */
export const Settings = (props: AdminViewServerProps) => (
  <Screen allowed={isSuper} props={props}>
    {async (req) => {
      const cms = req.payload as any
      const [settings, redirects, files] = await Promise.all([
        cms.findGlobal({ slug: 'site-settings', depth: 1, overrideAccess: false, user: req.user, req }),
        cms.find({ collection: 'redirects', sort: 'from', pagination: false, depth: 1, overrideAccess: false, user: req.user, req }),
        cms.count({ collection: 'legacy-assets', overrideAccess: true, req }),
      ])
      const photo = (value: any) =>
        value && typeof value === 'object'
          ? { id: value.id, name: value.filename || value.alt, url: value.sizes?.thumb?.url || value.url }
          : null
      const pay = settings.paymentInstructions || {}
      const mail = settings.emailSettings || {}
      const seo = settings.defaultSeo || {}
      const bar = settings.announcementBar || {}
      const links = (list: any) => (list || []).map((item: any) => [item.label || '', item.url || ''])
      return (
        <SettingsForm
          files={files.totalDocs}
          redirects={redirects.docs.map((item: any) => ({
            id: item.id,
            from: item.from,
            to: item.to?.url || (item.to?.reference?.value?.slug ? `/${item.to.reference.value.slug}` : ''),
          }))}
          saved={{
            brandName: settings.brandName || '',
            address: settings.address || '',
            contactEmail: settings.contactEmail || '',
            phone: settings.phone || '',
            trainingEmail: settings.trainingEmail || '',
            trainingPhone: settings.trainingPhone || '',
            logo: photo(settings.logo),
            logoLight: photo(settings.logoLight),
            menu: settings.menuConfiguration || {},
            footerText: settings.footerText || '',
            copyrightText: settings.copyrightText || '',
            columns: (settings.footerColumns || []).map((column: any) => ({ title: column.title || '', links: links(column.links) })),
            legal: links(settings.legalLinks),
            socialHandle: settings.socialHandle || '',
            barOn: Boolean(bar.enabled),
            barText: bar.text || '',
            barLink: bar.link || '',
            mpesaType: pay.mpesaType || 'phone',
            mpesaNumber: pay.mpesaNumber || '',
            mpesaName: pay.mpesaAccountName || '',
            mpesaHint: pay.accountReferenceHint || '',
            paymentHours: String(pay.confirmationWindowHours ?? 24),
            instructions: richToText(pay.instructionsRichText),
            fromName: mail.fromName || '',
            fromEmail: mail.fromEmail || '',
            replyTo: mail.replyTo || '',
            staffEmails: (mail.staffNotificationEmails || []).map((item: any) => item.email).join(', '),
            applicationHours: String(settings.timeLimits?.applicationHours ?? 24),
            enquiryHours: String(settings.timeLimits?.enquiryHours ?? 48),
            seoTitle: seo.title || '',
            seoText: seo.description || '',
            seoPhoto: photo(seo.shareImage),
            redirectFrom: '',
            redirectTo: '',
          }}
          site={(process.env.SITE_URL || 'http://localhost:3000').replace(/^https?:\/\//, '')}
          start={one((props.searchParams as any)?.tab)}
        />
      )
    }}
  </Screen>
)

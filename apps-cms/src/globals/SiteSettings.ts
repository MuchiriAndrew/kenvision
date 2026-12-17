import type { GlobalConfig } from 'payload'
import { hasRole, isRole } from '../access/roles'

export const SiteSettings: GlobalConfig = {
  slug: 'site-settings',
  access: { read: () => true, update: hasRole('admin', 'editor', 'finance') },
  fields: [
    {name:'onlineCollectionsEnabled',type:'checkbox',virtual:true,admin:{hidden:true},hooks:{afterRead:[()=>Boolean(process.env.TUMIZI_API_KEY && process.env.TUMIZI_WEBHOOK_SECRET && process.env.TUMIZI_WALLET_ID)]}},
    {
      name: 'paymentInstructions',
      type: 'group',
      access: { update: ({ req }) => isRole(req.user, 'admin', 'finance') },
      fields: [
        {
          name: 'mpesaType',
          type: 'select',
          options: ['till', 'paybill', 'phone'],
          defaultValue: 'phone',
        },
        { name: 'mpesaNumber', type: 'text' },
        { name: 'mpesaAccountName', type: 'text' },
        { name: 'accountReferenceHint', type: 'text' },
        { name: 'instructionsRichText', type: 'richText' },
        { name: 'confirmationWindowHours', type: 'number', defaultValue: 24 },
      ],
    },
    {
      name: 'emailSettings',
      type: 'group',
      fields: [
        { name: 'fromName', type: 'text' },
        { name: 'fromEmail', type: 'email' },
        {
          name: 'staffNotificationEmails',
          dbName: 'staff_emails',
          type: 'array',
          fields: [{ name: 'email', type: 'email', required: true }],
        },
        { name: 'replyTo', type: 'email' },
      ],
    },
    {
      name: 'announcementBar',
      type: 'group',
      fields: [
        { name: 'text', type: 'text' },
        { name: 'link', type: 'text' },
        { name: 'enabled', type: 'checkbox' },
      ],
    },
    {
      name: 'footerColumns',
      type: 'array',
      fields: [
        { name: 'title', type: 'text' },
        {
          name: 'links',
          type: 'array',
          fields: [
            { name: 'label', type: 'text' },
            { name: 'url', type: 'text' },
          ],
        },
      ],
    },
    {
      name: 'legalLinks',
      type: 'array',
      fields: [
        { name: 'label', type: 'text' },
        { name: 'url', type: 'text' },
      ],
    },
    { name: 'brandName', type: 'text', required: true, defaultValue: 'Kenvision Techniks' },
    { name: 'logo', type: 'upload', relationTo: 'media' },
    { name: 'logoLight', type: 'upload', relationTo: 'media' },
    {
      name: 'navigation',
      type: 'array',
      fields: [
        { name: 'label', type: 'text', required: true },
        { name: 'url', type: 'text', required: true },
      ],
    },
    { name: 'contactEmail', type: 'email' },
    { name: 'phone', type: 'text' },
    { name: 'trainingEmail', type: 'email' },
    { name: 'trainingPhone', type: 'text' },
    { name: 'address', type: 'textarea' },
    { name: 'socialHandle', type: 'text' },
    { name: 'copyrightText', type: 'text' },
    {
      name: 'socialLinks',
      type: 'array',
      fields: [
        { name: 'label', type: 'text' },
        { name: 'url', type: 'text' },
      ],
    },
    { name: 'footerText', type: 'textarea' },
    {
      name: 'defaultSeo',
      type: 'group',
      fields: [
        { name: 'title', type: 'text' },
        { name: 'description', type: 'textarea' },
        { name: 'shareImage', type: 'upload', relationTo: 'media' },
      ],
    },
  ],
}

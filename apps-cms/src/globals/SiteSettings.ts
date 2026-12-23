import type { GlobalConfig } from 'payload'
import { superOnly } from '../access/roles'
import { amount, email, needed, staffField } from '../lib/fields'
import { menuProblem } from '../lib/menu'

export const SiteSettings: GlobalConfig = {
  slug: 'site-settings',
  label: 'Website settings',
  // Edited in the Website settings page (components/admin/settings).
  admin: { hidden: true },
  // STAFF-4.
  access: { read: () => true, update: superOnly },
  hooks: {
    beforeChange: [
      // The top of the website reads these from the menu and the footer from here. One edit changes both.
      ({ data, originalDoc }) => {
        const menu = data.menuConfiguration ?? originalDoc?.menuConfiguration
        if (!menu) return data
        const next = structuredClone(menu)
        const changed = (name: string) => name in data && data[name] !== originalDoc?.[name]
        if (changed('contactEmail') && next.top) next.top.email = data.contactEmail
        if (changed('phone') && next.top) next.top.phone = data.phone
        if (changed('address') && 'address' in next) next.address = data.address
        data.menuConfiguration = next
        return data
      },
    ],
  },
  fields: [
    {name:'menuConfiguration',label:'Desktop, mobile and footer menus',type:'json',validate:(value:unknown)=>menuProblem(value)||true},
    {name:'onlineCollectionsEnabled',type:'checkbox',virtual:true,admin:{hidden:true},hooks:{afterRead:[()=>Boolean(process.env.TUMIZI_API_KEY && process.env.TUMIZI_WEBHOOK_SECRET && process.env.TUMIZI_WALLET_ID)]}},
    {
      name: 'paymentInstructions',
      type: 'group',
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
        { name: 'confirmationWindowHours', type: 'number', label: 'Hours to confirm a payment', defaultValue: 24, ...amount('Enter the number of hours', { example: '24', min: 1 }) },
      ],
    },
    {
      name: 'timeLimits',
      type: 'group',
      fields: [
        { name: 'applicationHours', type: 'number', label: 'New applications', defaultValue: 24, ...amount('Enter the number of hours', { example: '24', min: 1 }) },
        { name: 'enquiryHours', type: 'number', label: 'New enquiries', defaultValue: 48, ...amount('Enter the number of hours', { example: '48', min: 1 }) },
      ],
    },
    {
      name: 'emailSettings',
      type: 'group',
      // Staff addresses are nobody else's business. The rest of these settings are public.
      access: { read: staffField },
      fields: [
        { name: 'fromName', type: 'text' },
        { name: 'fromEmail', type: 'email', ...email() },
        {
          name: 'staffNotificationEmails',
          dbName: 'staff_emails',
          type: 'array',
          fields: [{ name: 'email', type: 'email', required: true, ...email('Add an email address') }],
        },
        { name: 'replyTo', type: 'email', ...email() },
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
    { name: 'brandName', type: 'text', label: 'Business name', required: true, defaultValue: 'Kenvision Techniks', ...needed('Add the business name') },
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
    { name: 'contactEmail', type: 'email', label: 'Main email', ...email('Add the main email') },
    { name: 'phone', type: 'text', label: 'Main phone', ...needed('Add the main phone number') },
    { name: 'trainingEmail', type: 'email', label: 'Training email', ...email() },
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

import { APIError, type CollectionConfig } from 'payload'
import { nobody, superOnly } from '../access/roles'

/**
 * LOG-1 and LOG-2. Written by the server (lib/history.ts) and never changed afterwards.
 * The hooks refuse even code that skips access control.
 */
export const ChangeHistory: CollectionConfig = {
  slug: 'change-history',
  labels: { singular: 'Change', plural: 'Change history' },
  admin: { hidden: true, useAsTitle: 'action' },
  access: { read: superOnly, create: nobody, update: nobody, delete: nobody },
  hooks: {
    beforeOperation: [
      ({ args, operation }) => {
        if (operation === 'update' || operation === 'updateByID' || operation === 'delete' || operation === 'deleteByID')
          throw new APIError('The change history can’t be changed or deleted.', 403)
        return args
      },
    ],
  },
  indexes: [{ fields: ['recordCollection', 'recordId'] }],
  fields: [
    { name: 'action', type: 'text', required: true },
    {
      name: 'kind',
      type: 'select',
      defaultValue: 'change',
      options: ['create', 'change', 'status', 'email', 'archive', 'delete', 'invitation', 'access'],
    },
    { name: 'section', type: 'text', required: true, index: true },
    { name: 'who', type: 'relationship', relationTo: 'users' },
    { name: 'whoName', type: 'text', required: true },
    { name: 'recordCollection', type: 'text' },
    { name: 'recordId', type: 'text' },
    { name: 'recordTitle', type: 'text' },
    { name: 'changes', type: 'json' },
  ],
}

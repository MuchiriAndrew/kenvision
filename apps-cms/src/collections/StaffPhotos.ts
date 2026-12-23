import path from 'node:path'
import { APIError, type CollectionConfig } from 'payload'
import { nobody, staff } from '../access/roles'

export const PHOTO_LIMIT = 5 * 1024 * 1024
/** UI-3: profile photos. Only staff can open them, so they are not in the public media. */
export const StaffPhotos: CollectionConfig = {
  slug: 'staff-photos',
  admin: { hidden: true },
  access: { read: staff, create: staff, update: nobody, delete: nobody },
  upload: {
    staticDir: path.resolve(process.cwd(), 'private-files/staff'),
    // The small copy is made as WebP. People themselves add a JPG or PNG.
    mimeTypes: ['image/jpeg', 'image/png', 'image/webp'],
    imageSizes: [{ name: 'small', width: 160, height: 160, formatOptions: { format: 'webp' } }],
  },
  hooks: {
    beforeOperation: [
      ({ args, operation }) => {
        if (operation === 'create' && args.req?.file && args.req.file.size > PHOTO_LIMIT)
          throw new APIError('Choose a photo up to 5 MB', 400)
        return args
      },
    ],
  },
  fields: [],
}

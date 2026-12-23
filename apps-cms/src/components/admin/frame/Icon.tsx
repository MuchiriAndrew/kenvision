import React from 'react'

// Paths from docs/cms-redesign/design/icons.json. 24 by 24 box, 1.7 stroke.
const paths = {
  reports: 'M3 20h18M6 20v-7M12 20V5M18 20v-11',
  dashboard: 'M4 4h7v7H4zM13 4h7v4h-7zM13 11h7v9h-7zM4 14h7v6H4z',
  applications: 'M6 3h8l5 5v13H6zM14 3v5h5M9 13h7M9 17h5',
  payments: 'M3 6h18v12H3zM3 10h18M7 15h4',
  enquiries: 'M3 5h18v14H3zM3 7l9 6 9-6',
  courses: 'M4 5c3-1 6-1 8 1 2-2 5-2 8-1v13c-3-1-6-1-8 1-2-2-5-2-8-1zM12 6v13',
  intakes: 'M4 6h16v14H4zM4 10h16M8 3v5M16 3v5',
  enrolments: 'M6 4h12v17H6zM9 2.5h6v3H9zM9 13l2 2 4-4',
  students:
    'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 20c0-3.5 3-5.5 7-5.5s7 2 7 5.5M16 3.5a4 4 0 0 1 0 7M18.5 15c2 .8 3.5 2.5 3.5 5',
  resources: 'M3 6h6l2 2h10v11H3z',
  certificates:
    'M12 14a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM9 13.5L7.5 21l4.5-2.5 4.5 2.5L15 13.5',
  announcements: 'M4 10v4h3l8 5V5l-8 5zM18.5 9a4 4 0 0 1 0 6',
  pages: 'M4 4h16v16H4zM4 9h16M9 9v11',
  articles: 'M5 5h14M5 10h14M5 15h9M5 20h6',
  media: 'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15.5 9h.01',
  testimonials: 'M4 5h16v11h-8l-5 4v-4H4zM8 9h8M8 12h5',
  clients: 'M4 20V6l8-3v17M12 9h8v11M2 20h20M8 8v.01M8 12v.01M8 16v.01M16 13v.01M16 16v.01',
  team: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM5 20c0-3.5 3-5.5 7-5.5s7 2 7 5.5',
  settings: 'M4 7h9M17 7h3M15 5v4M4 17h3M11 17h9M9 15v4',
  staff: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6zM9 12l2 2 4-4',
  history: 'M12 8v4l3 2M5 5v4h4M5.5 9a8 8 0 1 1-1.3 5',
  sun: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M19 5l-1.5 1.5M6.5 17.5L5 19',
  moon: 'M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z',
  chevron: 'M6 9l6 6 6-6',
  logout: 'M10 4H5v16h5M15 8l4 4-4 4M19 12H9',
  menu: 'M4 7h16M4 12h16M4 17h16',
  bell: 'M6 10a6 6 0 0 1 12 0c0 5 2 6 2 7H4c0-1 2-2 2-7zM10 20h4',
  search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM16 16l4 4',
  yes: 'M5 12l5 5 9-10',
  no: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z',
  up: 'M6 15l6-6 6 6',
  left: 'M15 6l-6 6 6 6',
  right: 'M9 6l6 6-6 6',
} as const

export type IconName = keyof typeof paths

export const Icon = ({ name, size = 21 }: { name: IconName; size?: number }) => (
  <svg
    aria-hidden="true"
    className="kv-icon"
    width={size}
    height={size}
    viewBox="0 0 24 24"
  >
    <path d={paths[name]} />
  </svg>
)
